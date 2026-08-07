import tempfile
import unittest
from pathlib import Path
from http.server import ThreadingHTTPServer
from threading import Thread
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import json

from boss_automation.dashboard import AutomationManager, DashboardError, DashboardHandler


class DashboardManagerTests(unittest.TestCase):
    def test_default_config_can_be_saved_without_starting_browser(self):
        with tempfile.TemporaryDirectory() as directory:
            project_dir = Path(directory)
            manager = AutomationManager(project_dir, Path("config.json"))
            payload = manager.get_config()
            payload["job_search"]["query"] = "Python 后端"
            payload["system_filters"]["experience"] = "3-5年"
            saved = manager.save_config(payload)
            self.assertEqual(saved["job_search"]["query"], "Python 后端")
            self.assertTrue((project_dir / "config.json").exists())

    def test_extension_attachment_tracks_only_tab_metadata(self):
        with tempfile.TemporaryDirectory() as directory:
            manager = AutomationManager(Path(directory), Path("config.json"))
            attached = manager.attach_extension(
                {"tab_id": 17, "window_id": 3, "url": "https://www.zhipin.com/web/geek/job"}
            )
            self.assertTrue(attached["connected"])
            self.assertEqual(attached["tab_id"], 17)
            self.assertEqual(attached["host"], "www.zhipin.com")
            status = manager.heartbeat_extension({"tab_id": 17})
            self.assertTrue(status["connected"])
            detached = manager.detach_extension({"tab_id": 17})
            self.assertFalse(detached["connected"])

    def test_extension_attachment_rejects_non_boss_url(self):
        with tempfile.TemporaryDirectory() as directory:
            manager = AutomationManager(Path(directory), Path("config.json"))
            with self.assertRaises(DashboardError):
                manager.attach_extension(
                    {"tab_id": 17, "window_id": 3, "url": "https://example.com"}
                )

    def test_non_loopback_host_is_rejected_before_server_start(self):
        with self.assertRaises(DashboardError):
            from boss_automation.dashboard import serve_dashboard

            serve_dashboard(Path.cwd(), Path("config.json"), host="0.0.0.0", port=0)

    def test_local_http_routes_serve_panel_and_status(self):
        with tempfile.TemporaryDirectory() as directory:
            project_dir = Path(directory)
            manager = AutomationManager(project_dir, Path("config.json"))
            handler = type("TestDashboardHandler", (DashboardHandler,), {})
            handler.manager = manager
            handler.dashboard_html = Path(__file__).parents[1] / "boss_automation" / "dashboard.html"
            server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
            thread = Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                base = "http://127.0.0.1:%s" % server.server_address[1]
                with urlopen(base + "/", timeout=3) as response:
                    html = response.read().decode("utf-8")
                with urlopen(base + "/api/status", timeout=3) as response:
                    status = json.loads(response.read().decode("utf-8"))
                self.assertIn("BOSS 招聘工作台", html)
                self.assertIn("回复演练", html)
                self.assertIn('start(false, "poll")', html)
                self.assertIn("existing_cdp", html)
                self.assertIn("cdpEndpoint", html)
                self.assertIn("extension", html)
                self.assertIn("refreshExtension", html)
                self.assertEqual(status["status"], "idle")
                token_request = Request(
                    base + "/api/extension/token",
                    headers={"Origin": "chrome-extension://test"},
                    method="GET",
                )
                with urlopen(token_request, timeout=3) as response:
                    csrf_token = json.loads(response.read().decode("utf-8"))["csrf_token"]
                attach = Request(
                    base + "/api/extension/attach",
                    data=json.dumps(
                        {"tab_id": 17, "window_id": 3, "url": "https://www.zhipin.com/web/geek/job"}
                    ).encode("utf-8"),
                    headers={
                        "Content-Type": "application/json",
                        "Origin": "chrome-extension://test",
                        "X-CSRF-Token": csrf_token,
                    },
                    method="POST",
                )
                with urlopen(attach, timeout=3) as response:
                    self.assertEqual(response.headers["Access-Control-Allow-Origin"], "chrome-extension://test")
                    self.assertTrue(json.loads(response.read().decode("utf-8"))["connected"])
                blocked = Request(
                    base + "/api/extension/attach",
                    data=b"{}",
                    headers={"Content-Type": "application/json", "Origin": "https://example.com"},
                    method="POST",
                )
                with self.assertRaises(HTTPError) as error:
                    urlopen(blocked, timeout=3)
                self.assertEqual(error.exception.code, 403)
            finally:
                server.shutdown()
                server.server_close()


if __name__ == "__main__":
    unittest.main()
