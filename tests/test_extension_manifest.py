import json
import unittest
from pathlib import Path


class ExtensionManifestTests(unittest.TestCase):
    root = Path(__file__).parents[1] / "browser_extension"

    def test_manifest_v3_has_narrow_permissions_and_required_files(self):
        manifest = json.loads((self.root / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["manifest_version"], 3)
        self.assertIn("tabs", manifest["permissions"])
        self.assertNotIn("cookies", manifest["permissions"])
        self.assertNotIn("storage", manifest["permissions"])
        self.assertIn("https://*.zhipin.com/*", manifest["host_permissions"])
        self.assertIn("http://127.0.0.1:8765/*", manifest["host_permissions"])
        self.assertTrue((self.root / manifest["background"]["service_worker"]).exists())
        self.assertTrue((self.root / manifest["action"]["default_popup"]).exists())

    def test_background_uses_local_attach_endpoint(self):
        source = (self.root / "background.js").read_text(encoding="utf-8")
        self.assertIn("/api/extension/attach", source)
        self.assertIn("chrome.tabs.query", source)
        self.assertIn("zhipin.com", source)


if __name__ == "__main__":
    unittest.main()
