import tempfile
import unittest
from pathlib import Path

from boss_automation.state import CandidateStage, StateStore, StateTransitionError


class StateStoreTests(unittest.TestCase):
    def test_resume_request_requires_reply_transition(self):
        with tempfile.TemporaryDirectory() as directory:
            store = StateStore(Path(directory) / "state.json")
            store.get_or_create("candidate-1", "候选人")
            store.transition("candidate-1", CandidateStage.GREETING_SENT)
            with self.assertRaises(StateTransitionError):
                store.transition("candidate-1", CandidateStage.RESUME_REQUESTED)
            store.transition("candidate-1", CandidateStage.REPLIED)
            store.transition("candidate-1", CandidateStage.RESUME_REQUESTED)
            store.save()
            loaded = StateStore(Path(directory) / "state.json")
            self.assertEqual(loaded.records["candidate-1"].stage, CandidateStage.RESUME_REQUESTED)

    def test_download_requires_acceptance(self):
        with tempfile.TemporaryDirectory() as directory:
            store = StateStore(Path(directory) / "state.json")
            store.get_or_create("candidate-2")
            store.transition("candidate-2", CandidateStage.GREETING_SENT)
            store.transition("candidate-2", CandidateStage.REPLIED)
            store.transition("candidate-2", CandidateStage.RESUME_REQUESTED)
            with self.assertRaises(StateTransitionError):
                store.transition("candidate-2", CandidateStage.RESUME_DOWNLOADED)


if __name__ == "__main__":
    unittest.main()
