import json
import re
import unittest
from pathlib import Path


class ExtensionManifestTests(unittest.TestCase):
    root = Path(__file__).parents[1] / "browser_extension"

    def test_manifest_v3_uses_side_panel_and_list_card_reader_only(self):
        manifest = json.loads((self.root / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["manifest_version"], 3)
        self.assertEqual(manifest["name"], "BOSS AI 筛选助手")
        self.assertEqual(sorted(manifest["permissions"]), ["sidePanel", "storage", "tabs"])
        self.assertEqual(manifest["host_permissions"], [
            "https://*.zhipin.com/*",
            "https://api.deepseek.com/*",
            "https://api.openai.com/*",
            "https://api.moonshot.cn/*",
            "https://open.bigmodel.cn/*",
            "https://dashscope.aliyuncs.com/*",
        ])
        self.assertEqual(manifest["optional_host_permissions"], ["https://*/*"])
        self.assertNotIn("<all_urls>", manifest["host_permissions"])
        for forbidden in ("activeTab", "cookies", "debugger", "downloads", "history", "scripting", "webRequest", "alarms"):
            self.assertNotIn(forbidden, manifest["permissions"])
        self.assertNotIn("default_popup", manifest["action"])
        self.assertEqual(manifest["side_panel"]["default_path"], "side_panel.html")
        self.assertTrue((self.root / manifest["background"]["service_worker"]).exists())
        self.assertTrue((self.root / manifest["side_panel"]["default_path"]).exists())
        self.assertEqual(len(manifest["content_scripts"]), 1)
        content_script = manifest["content_scripts"][0]
        self.assertEqual(content_script["matches"], ["https://*.zhipin.com/*"])
        self.assertEqual(content_script["js"], ["message_protocol.js", "list_card_reader.js", "content.js"])
        self.assertEqual(content_script["run_at"], "document_idle")
        self.assertTrue(content_script.get("all_frames"))
        manifest_text = json.dumps(manifest)
        for forbidden in ("render_source_probe", "dom_calibration", "calibration_evidence", "canvas", "captureVisibleTab"):
            self.assertNotIn(forbidden, manifest_text)

    def test_background_has_list_card_pipeline_and_no_deleted_route_sessions(self):
        source = (self.root / "background.js").read_text(encoding="utf-8")
        runtime_source = (self.root / "runtime_state.js").read_text(encoding="utf-8")
        self.assertIn("chrome.sidePanel.setPanelBehavior", source)
        self.assertIn("openPanelOnActionClick", source)
        self.assertIn("queryActiveAllowedBossTab", source)
        self.assertIn("READ_CURRENT_CANDIDATE_LIST_CARDS", source)
        self.assertNotIn("OPEN_OR_REUSE_BOSS_PAGE", source)
        self.assertNotIn("openOrReuseBossPage", source)
        self.assertIn("memoryCandidateList", source)
        self.assertIn("candidateListReadInFlight", source)
        self.assertIn("candidate_list_loaded_profiles.v2", source)
        self.assertIn("M2_A6_DEEPSEEK_AI_PRESCREEN_READY", runtime_source)
        self.assertIn("LIST_CARD_FIRST_SCREENING_THEN_FULL_RESUME_FINAL_SCREENING", runtime_source)
        self.assertIn("ABANDONED_BY_PRODUCT_DECISION", runtime_source)
        self.assertIn("AI_PROVIDER_NOT_CONFIGURED", runtime_source)
        for forbidden in (
            "READONLY_SCAN",
            "READ_CURRENT_VISIBLE_CANDIDATE_FIELDS",
            "PAIRED_",
            "ARM_RENDER_SOURCE_PROBE",
            "CAPTURE_GRAPHICAL",
            "CAPTURE_CURRENT_CANVAS_FRAME",
            "captureVisibleTab",
            "canvasCapture",
            "graphical",
            "PANEL_URL",
            "/api/extension/attach",
            "/api/extension/next",
            "/api/extension/result",
            "/api/extension/direct-start",
            "/api/extension/direct-event",
            "/api/extension/screen-candidate",
            "XMLHttpRequest",
            "WebSocket",
            "EventSource",
        ):
            self.assertNotIn(forbidden, source)

    def test_side_panel_is_list_card_first_ui_without_obsolete_controls(self):
        html = (self.root / "side_panel.html").read_text(encoding="utf-8")
        js = (self.root / "side_panel.js").read_text(encoding="utf-8")
        css = (self.root / "side_panel.css").read_text(encoding="utf-8")
        ui_text = (self.root / "ui_text_zh_cn.js").read_text(encoding="utf-8")
        combined = "\n".join([html, js, css, ui_text])
        self.assertIn("BOSS AI 筛选助手", html)
        self.assertIn('<details id="configDetails" class="section config-details">', html)
        self.assertIn("读取/追加", html)
        self.assertIn('id="clearCandidateListCards"', html)
        self.assertIn("候选人", html)
        self.assertIn('id="groupRecommended"', html)
        self.assertIn('id="groupNotRecommended"', html)
        self.assertIn('id="groupPending"', html)
        self.assertIn('id="groupFailed"', html)
        self.assertIn('id="startScreening" disabled', html)
        self.assertIn('id="openDeepseekKeyTutorial"', html)
        self.assertIn('id="keywordMatchRule"', html)
        self.assertIn("命中任意 1 个", html)
        self.assertIn("MATCH_AT_LEAST_TWO", html)
        self.assertIn("MATCH_ALL", html)
        self.assertIn('<details id="jobConfigDetails"', html)
        self.assertIn('<details id="deepseekConfigDetails"', html)
        self.assertNotIn("打开或复用", html)
        self.assertNotIn('id="jobKey"', html)
        self.assertNotIn("aiStatsDetails", html)
        self.assertNotIn("keywordMatchedCount", combined)
        self.assertNotIn("当前阶段：", html)
        self.assertNotIn("运行状态：", html)
        self.assertNotIn("M2-B 未授权", html)
        self.assertNotIn("初筛", combined)
        self.assertIn("AI_PRESCREEN_NOT_RUN", ui_text)
        self.assertNotIn("innerHTML", js)
        self.assertNotIn("confidence", combined)
        self.assertNotIn("NEEDS_REVIEW", combined)
        self.assertIn("profile-two-column", css)
        self.assertNotIn("活跃状态", combined)
        self.assertNotIn("activity_status", combined)
        for forbidden in (
            "真实页面校准",
            "只读扫描",
            "导出脱敏报告",
            "paired",
            "selector",
            "Canvas 简历采集",
            "截取当前屏",
            "无截图渲染源验证",
            "候选人详情字段",
            "读取当前候选人详情",
            "连接本地面板",
            "打开本地面板",
            "本地面板未连接",
            "127.0.0.1:8765",
            "Python 健康检查",
        ):
            self.assertNotIn(forbidden, combined)

    def test_deepseek_key_tutorial_uses_local_redacted_assets(self):
        tutorial = (self.root / "deepseek_key_tutorial.html").read_text(encoding="utf-8")
        asset_dir = self.root / "assets" / "deepseek-key-tutorial"
        expected_assets = [
            "01-open-api-platform.png",
            "02-login-platform-redacted.png",
            "03-check-balance-redacted.png",
            "04-recharge-redacted.png",
            "05-open-api-keys.png",
            "06-create-api-key.png",
            "07-name-api-key.png",
            "08-copy-api-key-redacted.png",
            "09-save-key-in-extension.png",
        ]
        self.assertTrue((self.root / "deepseek_key_tutorial.html").exists())
        self.assertEqual(tutorial.count('<li class="tutorial-step">'), 9)
        for filename in expected_assets:
            self.assertTrue((asset_dir / filename).is_file(), filename)
            self.assertGreater((asset_dir / filename).stat().st_size, 0, filename)
            self.assertIn(f'assets/deepseek-key-tutorial/{filename}', tutorial)
        self.assertNotRegex(
            tutorial,
            re.compile(r'<img[^>]+(?:https?://|data:image)', re.IGNORECASE),
        )
        self.assertNotIn("<script", tutorial.lower())
        for forbidden in ("chrome.storage", "runtime.sendMessage", "fetch(", "XMLHttpRequest", "sk-"):
            self.assertNotIn(forbidden, tutorial)
        self.assertIn("可选：仅在账户余额不足时需要", tutorial)
        self.assertIn("只在创建成功时显示一次", tutorial)
        self.assertIn("本设备", tutorial)
        self.assertIn("本次会话", tutorial)
        self.assertIn("https://platform.deepseek.com/api_keys", tutorial)
        self.assertIn("DeepSeek 官方网站", tutorial)
        external_links = re.findall(r'<a\s+href="(https?://[^"]+)"[^>]*>', tutorial)
        self.assertEqual(external_links[-1], "https://www.deepseek.com/")
        self.assertNotIn("https://api-docs.deepseek.com/", tutorial)
        for anchor in re.findall(r'<a\s+href="https?://[^"]+"[^>]*>', tutorial):
            self.assertIn('target="_blank"', anchor)
            self.assertIn('rel="noopener noreferrer"', anchor)
        for image_tag in re.findall(r'<img\s+[^>]+>', tutorial):
            self.assertIn('loading="lazy"', image_tag)
            self.assertRegex(image_tag, r'alt="[^"]+"')
        self.assertFalse(any(path.name.startswith("codex-clipboard") for path in asset_dir.iterdir()))

    def test_chinese_display_layer_is_loaded_after_protocol_modules(self):
        html = (self.root / "side_panel.html").read_text(encoding="utf-8")
        self.assertLess(html.index("message_protocol.js"), html.index("ui_text_zh_cn.js"))
        self.assertLess(html.index("ui_text_zh_cn.js"), html.index("side_panel.js"))
        self.assertNotIn("<details id=\"technicalDetails\">", html)
        self.assertNotIn(" open>", html)

    def test_content_script_is_readonly_list_card_entry(self):
        source = (self.root / "content.js").read_text(encoding="utf-8")
        self.assertIn("READ_CURRENT_CANDIDATE_LIST_CARDS", source)
        self.assertIn("BossListCardReader.readLoadedCandidateListCards", source)
        self.assertIn("PAGE_IDENTITY", source)
        self.assertIn("READINESS_PROBE", source)
        for forbidden in (
            "READONLY_SCAN",
            "BossDomCalibration",
            "READ_CURRENT_VISIBLE_CANDIDATE_FIELDS",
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
            "list_card_reader.js",
            "side_panel.html",
            "side_panel.js",
            "side_panel.css",
            "settings_schema.js",
            "runtime_state.js",
            "audit_log.js",
            "message_protocol.js",
            "screening_adapter.js",
            "ui_text_zh_cn.js",
        ]
        for name in production_files:
            source = (self.root / name).read_text(encoding="utf-8")
            for forbidden in ("127.0.0.1", "localhost", "8765"):
                self.assertNotIn(forbidden, source, f"{name} contains {forbidden}")


if __name__ == "__main__":
    unittest.main()
