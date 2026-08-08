import unittest
from pathlib import Path


class StandaloneExtensionStaticTests(unittest.TestCase):
    root = Path(__file__).parents[1] / "browser_extension"

    def test_extension_cannot_emit_ready_to_greet_from_production_js(self):
        production_files = [
            "background.js",
            "content.js",
            "side_panel.js",
            "runtime_state.js",
            "screening_adapter.js",
            "calibration_evidence.js",
            "ui_text_zh_cn.js",
        ]
        for name in production_files:
            source = (self.root / name).read_text(encoding="utf-8")
            self.assertNotIn("READY_TO_GREET", source)
            self.assertNotIn("ready_to_greet", source)

    def test_no_fit_score_or_keyword_pass_logic_in_extension_shell(self):
        for name in ("background.js", "content.js", "side_panel.js", "screening_adapter.js"):
            source = (self.root / name).read_text(encoding="utf-8")
            self.assertNotIn("fit_score", source)
            self.assertNotIn("keyword_mode", source)
            self.assertNotIn("profile_keywords", source)
            self.assertNotIn("matched.length", source)


if __name__ == "__main__":
    unittest.main()
