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
            "ui_text_zh_cn.js",
            "list_card_reader.js",
        ]
        for name in production_files:
            source = (self.root / name).read_text(encoding="utf-8")
            self.assertNotIn("READY_TO_GREET", source)
            self.assertNotIn("ready_to_greet", source)

    def test_no_fit_score_or_keyword_pass_logic_in_extension_shell(self):
        for name in ("background.js", "content.js", "side_panel.js", "screening_adapter.js", "list_card_reader.js"):
            source = (self.root / name).read_text(encoding="utf-8")
            self.assertNotIn("fit_score", source)
            self.assertNotIn("keyword_mode", source)
            self.assertNotIn("profile_keywords", source)
            self.assertNotIn("matched.length", source)

    def test_deleted_diagnostic_routes_are_not_referenced_by_extension_shell(self):
        deleted_route_terms = (
            "dom_calibration",
            "calibration_evidence",
            "render_source_probe",
            "captureVisibleTab",
            "CAPTURE_GRAPHICAL",
            "CAPTURE_CURRENT_CANVAS_FRAME",
            "START_GRAPHICAL_DETAIL_REGION_SELECTION",
            "READ_CURRENT_VISIBLE_CANDIDATE_FIELDS",
            "EXPORT_REDACTED",
        )
        production_files = [
            "manifest.json",
            "background.js",
            "content.js",
            "side_panel.html",
            "side_panel.js",
            "message_protocol.js",
        ]
        for name in production_files:
            source = (self.root / name).read_text(encoding="utf-8")
            for term in deleted_route_terms:
                self.assertNotIn(term, source, f"{name} still references {term}")
        runtime_source = (self.root / "runtime_state.js").read_text(encoding="utf-8")
        self.assertIn("ABANDONED_BY_PRODUCT_DECISION", runtime_source)
        self.assertNotIn("READ_CURRENT_VISIBLE_CANDIDATE_FIELDS", runtime_source)
        self.assertNotIn("CAPTURE_CURRENT_CANVAS_FRAME", runtime_source)


if __name__ == "__main__":
    unittest.main()
