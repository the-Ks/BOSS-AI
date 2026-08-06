import tempfile
import unittest
from pathlib import Path

from boss_automation.config import AutomationConfig
from boss_automation.playwright_runner import PageContractError, PlaywrightRunner


class FakePage:
    def __init__(self, url):
        self.url = url


class FakeContext:
    def __init__(self, *pages):
        self.pages = list(pages)


class FakeBrowser:
    def __init__(self, *contexts):
        self.contexts = list(contexts)


class BrowserConnectionTests(unittest.TestCase):
    def _runner(self, directory):
        return PlaywrightRunner(AutomationConfig(), Path(directory))

    def test_selects_the_unique_boss_tab(self):
        with tempfile.TemporaryDirectory() as directory:
            runner = self._runner(directory)
            boss_page = FakePage("https://www.zhipin.com/web/geek/job")
            browser = FakeBrowser(FakeContext(FakePage("about:blank"), boss_page))
            self.assertIs(runner._select_boss_page(browser), boss_page)

    def test_multiple_boss_tabs_stop_instead_of_guessing(self):
        with tempfile.TemporaryDirectory() as directory:
            runner = self._runner(directory)
            browser = FakeBrowser(
                FakeContext(
                    FakePage("https://www.zhipin.com/web/geek/job"),
                    FakePage("https://zhipin.com/web/geek/chat"),
                )
            )
            with self.assertRaises(PageContractError):
                runner._select_boss_page(browser)

    def test_missing_boss_tab_stops(self):
        with tempfile.TemporaryDirectory() as directory:
            runner = self._runner(directory)
            browser = FakeBrowser(FakeContext(FakePage("https://example.com")))
            with self.assertRaises(PageContractError):
                runner._select_boss_page(browser)


if __name__ == "__main__":
    unittest.main()
