import tempfile
import unittest
from pathlib import Path

from boss_automation.config import load_config
from boss_automation.wizard import run_wizard


class WizardTests(unittest.TestCase):
    def test_wizard_writes_user_selected_keywords_and_messages(self):
        answers = iter([
            "后端",
            "临沂",
            "不限",
            "不限",
            "不限",
            "不限",
            "不限",
            "不限",
            "不限",
            "python,java",
            "any",
            "",
            "申请简历",
            "后续联系",
            "2",
            "2",
            "2",
            "1",
            "y",
        ])
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "config.json"
            run_wizard(output, input_fn=lambda _prompt: next(answers))
            config = load_config(output)
            self.assertEqual(config.job_search.city, "临沂")
            self.assertEqual(config.profile_keywords, ["python", "java"])
            self.assertEqual(config.greeting_message, "你好，能看一下简历吗亲")
            self.assertTrue(config.safety.dry_run)


if __name__ == "__main__":
    unittest.main()
