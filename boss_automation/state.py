"""Durable, conservative candidate workflow state."""

from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from enum import Enum
import json
from pathlib import Path
import os
import tempfile
from typing import Dict, List, Optional


class CandidateStage(str, Enum):
    DISCOVERED = "discovered"
    GREETING_SENT = "greeting_sent"
    REPLIED = "replied"
    RESUME_REQUESTED = "resume_requested"
    RESUME_ACCEPTED = "resume_accepted"
    RESUME_DOWNLOADED = "resume_downloaded"
    FOLLOW_UP_SENT = "follow_up_sent"


class StateTransitionError(ValueError):
    """Raised when the platform workflow would be skipped or reordered."""


@dataclass
class CandidateRecord:
    candidate_id: str
    display_name: str = ""
    stage: CandidateStage = CandidateStage.DISCOVERED
    matched_keywords: List[str] = field(default_factory=list)
    resume_path: str = ""
    last_error: str = ""
    updated_at: str = ""


_ALLOWED: Dict[CandidateStage, CandidateStage] = {
    CandidateStage.DISCOVERED: CandidateStage.GREETING_SENT,
    CandidateStage.GREETING_SENT: CandidateStage.REPLIED,
    CandidateStage.REPLIED: CandidateStage.RESUME_REQUESTED,
    CandidateStage.RESUME_REQUESTED: CandidateStage.RESUME_ACCEPTED,
    CandidateStage.RESUME_ACCEPTED: CandidateStage.RESUME_DOWNLOADED,
    CandidateStage.RESUME_DOWNLOADED: CandidateStage.FOLLOW_UP_SENT,
}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


class StateStore:
    def __init__(self, path: Path):
        self.path = path
        self.records: Dict[str, CandidateRecord] = {}
        self._load()

    def _load(self) -> None:
        if not self.path.exists():
            return
        raw = json.loads(self.path.read_text(encoding="utf-8"))
        for candidate_id, value in raw.get("candidates", {}).items():
            value = dict(value)
            value["stage"] = CandidateStage(value.get("stage", CandidateStage.DISCOVERED.value))
            self.records[candidate_id] = CandidateRecord(**value)

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            "version": 1,
            "updated_at": _now(),
            "candidates": {key: _serialize(record) for key, record in self.records.items()},
        }
        fd, temporary_name = tempfile.mkstemp(prefix="state-", suffix=".json", dir=str(self.path.parent))
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                json.dump(payload, handle, ensure_ascii=False, indent=2)
                handle.write("\n")
            os.replace(temporary_name, self.path)
        finally:
            if os.path.exists(temporary_name):
                os.unlink(temporary_name)

    def get_or_create(self, candidate_id: str, display_name: str = "") -> CandidateRecord:
        record = self.records.get(candidate_id)
        if record is None:
            record = CandidateRecord(candidate_id=candidate_id, display_name=display_name, updated_at=_now())
            self.records[candidate_id] = record
        elif display_name and not record.display_name:
            record.display_name = display_name
        return record

    def transition(
        self,
        candidate_id: str,
        target: CandidateStage,
        *,
        display_name: str = "",
        matched_keywords: Optional[List[str]] = None,
        resume_path: str = "",
    ) -> CandidateRecord:
        record = self.get_or_create(candidate_id, display_name)
        expected = _ALLOWED.get(record.stage)
        if expected != target:
            raise StateTransitionError(
                "候选人 %s 不能从 %s 进入 %s；必须按平台交流顺序推进"
                % (candidate_id, record.stage.value, target.value)
            )
        record.stage = target
        if matched_keywords is not None:
            record.matched_keywords = list(matched_keywords)
        if resume_path:
            record.resume_path = resume_path
        record.updated_at = _now()
        return record

    def by_stage(self, stage: CandidateStage) -> List[CandidateRecord]:
        return [record for record in self.records.values() if record.stage == stage]


def _serialize(record: CandidateRecord) -> Dict[str, object]:
    value = asdict(record)
    value["stage"] = record.stage.value
    return value
