import unittest

from boss_automation.keywords import match_keywords


class KeywordMatchTests(unittest.TestCase):
    def test_any_mode_matches_case_insensitively(self):
        result = match_keywords("熟练使用 Python 和 Flask", ["python", "java"], "any")
        self.assertEqual(result.matched, ["python"])
        self.assertTrue(result.passed)

    def test_all_mode_requires_every_keyword(self):
        result = match_keywords("Python 后端开发", ["python", "java"], "all")
        self.assertEqual(result.matched, ["python"])
        self.assertEqual(result.missing, ["java"])
        self.assertFalse(result.passed)

    def test_empty_text_does_not_match(self):
        result = match_keywords("", ["python"], "any")
        self.assertFalse(result.passed)


if __name__ == "__main__":
    unittest.main()
