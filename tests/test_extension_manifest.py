import json
import unittest
from pathlib import Path


class ExtensionManifestTests(unittest.TestCase):
    root = Path(__file__).parents[1] / "browser_extension"

    def test_manifest_v3_has_narrow_permissions_and_required_files(self):
        manifest = json.loads((self.root / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["manifest_version"], 3)
        self.assertIn("tabs", manifest["permissions"])
        self.assertIn("alarms", manifest["permissions"])
        self.assertNotIn("cookies", manifest["permissions"])
        self.assertNotIn("storage", manifest["permissions"])
        self.assertIn("https://*.zhipin.com/*", manifest["host_permissions"])
        self.assertIn("http://127.0.0.1:8765/*", manifest["host_permissions"])
        self.assertTrue((self.root / manifest["background"]["service_worker"]).exists())
        self.assertTrue((self.root / manifest["action"]["default_popup"]).exists())
        self.assertTrue(manifest["content_scripts"][0].get("all_frames"))

    def test_background_uses_local_attach_endpoint(self):
        source = (self.root / "background.js").read_text(encoding="utf-8")
        self.assertIn("/api/extension/attach", source)
        self.assertIn("/api/extension/next", source)
        self.assertIn("/api/extension/result", source)
        self.assertIn("/api/extension/direct-start", source)
        self.assertIn("/api/extension/direct-event", source)
        self.assertIn("/api/extension/dom-probe", source)
        self.assertIn("chrome.tabs.query", source)
        self.assertIn("zhipin.com", source)
        self.assertIn("restoreAttachment", source)
        self.assertIn("sendHeartbeat", source)
        self.assertIn("boss-bridge-sync", source)
        self.assertIn("directEventChain", source)

    def test_popup_restores_status_when_reopened(self):
        source = (self.root / "popup.js").read_text(encoding="utf-8")
        self.assertIn('type: "extension_status"', source)
        self.assertIn("refreshStatus();", source)
        self.assertIn("关闭弹窗后连接仍会保持", source)
        self.assertIn("start_direct_dry_run", source)
        self.assertIn("stop_direct_run", source)
        self.assertIn("probe_boss_page", source)
        html = (self.root / "popup.html").read_text(encoding="utf-8")
        self.assertIn("采集页面控件", html)

    def test_content_script_exposes_only_the_first_dry_run_actions(self):
        source = (self.root / "content.js").read_text(encoding="utf-8")
        for action in ("prepare_recommendations", "list_candidates", "inspect_candidate", "close_detail", "probe_page"):
            self.assertIn(action, source)
        for action in ("boss_direct_start", "boss_direct_stop", "boss_direct_event", "boss_dom_probe"):
            self.assertIn(action, source)
        self.assertIn('close.textContent = "关闭"', source)
        self.assertIn('directOverlay = null', source)
        self.assertIn("intersectsViewport", source)
        self.assertIn("isAutomationOverlayElement", source)
        self.assertIn("!isAutomationOverlayElement(element)", source)
        self.assertNotIn("const text = textOf(document.body);", source)
        self.assertNotIn("send_greeting", source)
        self.assertNotIn("chrome.cookies", source)


if __name__ == "__main__":
    unittest.main()
