import json
import tempfile
import unittest
from pathlib import Path

from boss_automation.config import ConfigError, from_dict, load_config
from boss_automation.risk import detect_risk


class ConfigAndRiskTests(unittest.TestCase):
    def test_default_messages_and_dry_run(self):
        config = from_dict({"profile_keywords": ["Python"]})
        self.assertEqual(config.greeting_message, "你好，能看一下简历吗亲")
        self.assertTrue(config.safety.dry_run)

    def test_headless_is_rejected(self):
        with self.assertRaises(ConfigError):
            from_dict({"profile_keywords": ["python"], "browser": {"headless": True}})

    def test_existing_cdp_mode_accepts_local_endpoint(self):
        config = from_dict(
            {
                "profile_keywords": ["python"],
                "browser": {
                    "connection_mode": "existing_cdp",
                    "cdp_endpoint": "http://127.0.0.1:9222",
                },
            }
        )
        self.assertEqual(config.browser.connection_mode, "existing_cdp")

    def test_existing_cdp_mode_rejects_non_loopback_endpoint(self):
        with self.assertRaises(ConfigError):
            from_dict(
                {
                    "profile_keywords": ["python"],
                    "browser": {
                        "connection_mode": "existing_cdp",
                        "cdp_endpoint": "http://example.com:9222",
                    },
                }
            )

    def test_sensitive_system_filter_is_rejected(self):
        with self.assertRaises(ConfigError):
            from_dict({"profile_keywords": ["python"], "system_filters": {"age": "25-35"}})

    def test_supported_system_filter_is_loaded(self):
        config = from_dict(
            {"profile_keywords": ["python"], "system_filters": {"experience": "3-5年"}}
        )
        self.assertEqual(config.system_filters["experience"], "3-5年")

    def test_risk_signals_are_detected(self):
        self.assertEqual(detect_risk("操作过于频繁，请稍后再试"), "访问频繁")
        self.assertEqual(detect_risk("请完成验证码"), "验证码")
        self.assertIsNone(detect_risk("候选人熟悉 Python 和 Java"))

    def test_config_round_trip(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "config.json"
            path.write_text(json.dumps({"profile_keywords": ["python"]}), encoding="utf-8")
            config = load_config(path)
            self.assertEqual(config.profile_keywords, ["python"])


if __name__ == "__main__":
    unittest.main()
