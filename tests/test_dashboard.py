import tempfile
import unittest
from pathlib import Path
from http.server import ThreadingHTTPServer
from threading import Thread
from urllib.request import urlopen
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
                self.assertEqual(status["status"], "idle")
            finally:
                server.shutdown()
                server.server_close()


if __name__ == "__main__":
    unittest.main()
