import subprocess
import unittest
from pathlib import Path


class ListCardReaderNodeTests(unittest.TestCase):
    def test_list_card_reader_privacy_and_protocol_contracts(self):
        script = Path(__file__).with_name("node_list_card_reader_test.js")
        result = subprocess.run(
            ["node", str(script)],
            cwd=Path(__file__).parents[1],
            text=True,
            capture_output=True,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


if __name__ == "__main__":
    unittest.main()
