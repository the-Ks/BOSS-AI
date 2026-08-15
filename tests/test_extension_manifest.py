import json
import unittest
from pathlib import Path


class ExtensionManifestTests(unittest.TestCase):
    root = Path(__file__).parents[1] / "browser_extension"

    def test_manifest_v3_uses_side_panel_without_loopback_permission(self):
        manifest = json.loads((self.root / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["manifest_version"], 3)
        self.assertEqual(manifest["name"], "BOSS AI 初筛助手")
        self.assertIn("tabs", manifest["permissions"])
        self.assertIn("storage", manifest["permissions"])
        self.assertIn("sidePanel", manifest["permissions"])
        self.assertNotIn("cookies", manifest["permissions"])
        self.assertNotIn("history", manifest["permissions"])
        self.assertNotIn("webRequest", manifest["permissions"])
        self.assertNotIn("<all_urls>", manifest["host_permissions"])
        self.assertEqual(manifest["host_permissions"], ["https://*.zhipin.com/*"])
        self.assertNotIn("default_popup", manifest["action"])
        self.assertEqual(manifest["side_panel"]["default_path"], "side_panel.html")
        self.assertTrue((self.root / manifest["background"]["service_worker"]).exists())
        self.assertTrue((self.root / manifest["side_panel"]["default_path"]).exists())
        self.assertEqual(manifest["content_scripts"][0]["js"], ["render_source_probe_main.js"])
        self.assertEqual(manifest["content_scripts"][0]["run_at"], "document_start")
        self.assertEqual(manifest["content_scripts"][0].get("world"), "MAIN")
        self.assertFalse(manifest["content_scripts"][0].get("all_frames"))
        self.assertEqual(manifest["content_scripts"][1]["js"], ["message_protocol.js", "render_source_probe_bridge.js"])
        self.assertEqual(manifest["content_scripts"][1]["run_at"], "document_start")
        self.assertFalse(manifest["content_scripts"][1].get("all_frames"))
        self.assertTrue(manifest["content_scripts"][2].get("all_frames"))
        self.assertEqual(manifest["content_scripts"][2]["js"], ["dom_calibration.js", "content.js"])

    def test_background_has_side_panel_state_and_no_local_panel_bridge(self):
        source = (self.root / "background.js").read_text(encoding="utf-8")
        runtime_source = (self.root / "runtime_state.js").read_text(encoding="utf-8")
        self.assertIn("chrome.sidePanel.setPanelBehavior", source)
        self.assertIn("openPanelOnActionClick", source)
        self.assertIn("OPEN_OR_REUSE_BOSS_PAGE", source)
        self.assertIn("READONLY_SCAN", source)
        self.assertIn("SCREENING_ENGINE_NOT_MIGRATED", runtime_source)
        self.assertIn("M2_A2_CURRENT_VISIBLE_CANDIDATE_LIST_READY", runtime_source)
        self.assertIn("CALIBRATION_EVIDENCE_INSUFFICIENT", runtime_source)
        self.assertIn("WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST", runtime_source)
        self.assertIn("COUNT_ONLY", runtime_source)
        self.assertIn("NOT_REQUIRED_FOR_CANDIDATE_LIST", runtime_source)
        for forbidden in (
            "PANEL_URL",
            "/api/extension/attach",
            "/api/extension/next",
            "/api/extension/result",
            "/api/extension/direct-start",
            "/api/extension/direct-event",
            "/api/extension/screen-candidate",
            "fetch(",
            "XMLHttpRequest",
            "WebSocket",
            "EventSource",
        ):
            self.assertNotIn(forbidden, source)

    def test_side_panel_is_formal_ui_without_local_panel_text(self):
        html = (self.root / "side_panel.html").read_text(encoding="utf-8")
        js = (self.root / "side_panel.js").read_text(encoding="utf-8")
        css = (self.root / "side_panel.css").read_text(encoding="utf-8")
        ui_text = (self.root / "ui_text_zh_cn.js").read_text(encoding="utf-8")
        combined = "\n".join([html, js, css])
        self.assertIn("BOSS AI 初筛助手", html)
        self.assertIn("当前阶段：真实页面校准", html)
        self.assertIn("等待当前可见候选人列表手动复验", html)
        self.assertIn("当前岗位－候选人列表", html)
        self.assertNotIn("当前岗位－推荐列表", html)
        self.assertNotIn("当前岗位－最新列表", html)
        self.assertIn("仅统计候选人卡片", html)
        self.assertIn("列表页无需提取", html)
        self.assertIn("打开或复用 BOSS 页面", html)
        self.assertIn("只读扫描", html)
        self.assertIn("导出脱敏报告", html)
        self.assertIn("文件格式：JSON", html)
        self.assertIn("查看技术详情", html)
        self.assertIn("ui_text_zh_cn.js", html)
        self.assertIn("SCREENING_ENGINE_NOT_MIGRATED", ui_text)
        for raw_visible in (
            "BOSS AI First Screening",
            "SCREENING_ENGINE_NOT_MIGRATED",
            "M2_A2_CURRENT_VISIBLE_CANDIDATE_LIST_READY",
            "CALIBRATION_EVIDENCE_INSUFFICIENT",
            "WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST",
            "real_selector_frozen = false",
            "real_candidate_card_selector",
            "real_greeting_control_selector",
            "M2-A.1R",
        ):
            self.assertNotIn(raw_visible, html)
        self.assertNotIn("innerHTML", js)
        for forbidden in ("连接本地面板", "打开本地面板", "本地面板未连接", "127.0.0.1:8765", "Python 健康检查"):
            self.assertNotIn(forbidden, combined)

    def test_chinese_display_layer_is_loaded_after_protocol_modules(self):
        html = (self.root / "side_panel.html").read_text(encoding="utf-8")
        self.assertLess(html.index("message_protocol.js"), html.index("ui_text_zh_cn.js"))
        self.assertLess(html.index("ui_text_zh_cn.js"), html.index("side_panel.js"))
        self.assertIn("<details id=\"technicalDetails\">", html)
        self.assertNotIn(" open>", html)

    def test_content_script_is_readonly_production_entry(self):
        source = (self.root / "content.js").read_text(encoding="utf-8")
        self.assertIn("READONLY_SCAN", source)
        self.assertIn("BossDomCalibration.scanDomCalibration", source)
        self.assertIn("PAGE_IDENTITY", source)
        for forbidden in (
            ".click(",
            ".focus(",
            ".blur(",
            ".submit(",
            ".scrollIntoView(",
            "KeyboardEvent",
            "MouseEvent",
            "TouchEvent",
            "boss_direct_start",
            "boss_direct_stop",
            "boss_task_command",
            "prepare_recommendations",
            "inspect_candidate",
            "send_greeting",
            "chrome.cookies",
            "localStorage",
            "sessionStorage",
        ):
            self.assertNotIn(forbidden, source)

    def test_browser_extension_production_files_have_no_loopback_strings(self):
        production_files = [
            "manifest.json",
            "background.js",
            "content.js",
            "side_panel.html",
            "side_panel.js",
            "side_panel.css",
            "settings_schema.js",
            "runtime_state.js",
            "audit_log.js",
            "tab_controller.js",
            "message_protocol.js",
            "render_source_probe_main.js",
            "render_source_probe_bridge.js",
            "screening_adapter.js",
            "calibration_evidence.js",
            "ui_text_zh_cn.js",
        ]
        for name in production_files:
            source = (self.root / name).read_text(encoding="utf-8")
            for forbidden in ("127.0.0.1", "localhost", "8765"):
                self.assertNotIn(forbidden, source, f"{name} contains {forbidden}")


if __name__ == "__main__":
    unittest.main()
