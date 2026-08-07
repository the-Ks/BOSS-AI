"""M1 AI-first screening primitives.

This module deliberately stops at READY_TO_GREET. It never sends a greeting,
requests a resume, downloads files, or touches a live BOSS page.
"""

from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from enum import Enum
import hashlib
import json
import os
import re
import sqlite3
import threading
import time
from pathlib import Path
from typing import Any, Dict, Iterable, List, Mapping, Optional, Tuple
from urllib import request as urlrequest
from urllib.error import URLError
from urllib.parse import urlsplit, urlunsplit


PLATFORM = "boss"
PROMPT_VERSION_DEFAULT = "m1-visible-profile-v1"
POLICY_VERSION_DEFAULT = "m1-policy-v1"

_BANNED_FIELD_RE = re.compile(
    r"(cookie|token|authorization|password|secret|phone|mobile|tel|email|wechat|weixin|contact|resume|pdf)",
    re.IGNORECASE,
)
_EMAIL_RE = re.compile(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", re.IGNORECASE)
_CN_MOBILE_RE = re.compile(r"(?<!\d)(?:\+?86[-\s]?)?1[3-9]\d{9}(?!\d)")
_AUTH_VALUE_RE = re.compile(
    r"\b(cookie|token|authorization|bearer|api[_-]?key|secret)\b\s*[:=]\s*([^\s,;]+)",
    re.IGNORECASE,
)


class ScreeningState(str, Enum):
    DISCOVERED = "discovered"
    HARD_FILTER_FAILED = "hard_filter_failed"
    HARD_FILTER_REVIEW = "hard_filter_review"
    HARD_FILTER_PASSED = "hard_filter_passed"
    AI_PENDING = "ai_pending"
    AI_PASSED = "ai_passed"
    AI_REJECTED = "ai_rejected"
    AI_REVIEW = "ai_review"
    AI_ERROR = "ai_error"
    READY_TO_GREET = "ready_to_greet"


class HardFilterStatus(str, Enum):
    PASS = "PASS"
    FAIL = "FAIL"
    NEEDS_REVIEW = "NEEDS_REVIEW"


@dataclass(frozen=True)
class Reason:
    reason_code: str
    message: str


@dataclass(frozen=True)
class HardFilterResult:
    status: HardFilterStatus
    reasons: List[Reason] = field(default_factory=list)


@dataclass(frozen=True)
class HardFilterCriteria:
    locations: List[str] = field(default_factory=list)
    min_education: str = ""
    min_experience_years: Optional[int] = None
    max_experience_years: Optional[int] = None
    expected_title_keywords: List[str] = field(default_factory=list)
    salary_min_k: Optional[int] = None
    salary_max_k: Optional[int] = None
    age_min: Optional[int] = None
    age_max: Optional[int] = None
    allow_age_screening: bool = False


@dataclass(frozen=True)
class JobScreeningPolicy:
    job_key: str
    screening_policy_version: str = POLICY_VERSION_DEFAULT
    prompt_version: str = PROMPT_VERSION_DEFAULT
    model_identifier: str = "unconfigured-model"
    criteria: HardFilterCriteria = field(default_factory=HardFilterCriteria)
    job_requirements: Dict[str, Any] = field(default_factory=dict)

    def __post_init__(self) -> None:
        if not str(self.job_key).strip():
            raise ValueError("job_key cannot be empty")


@dataclass(frozen=True)
class CandidateVisibleProfile:
    candidate_key: str
    candidate_key_source: str
    platform: str = PLATFORM
    display_name: str = ""
    current_title: str = ""
    expected_title: str = ""
    location: str = ""
    education: str = ""
    experience_years: Optional[int] = None
    salary_expectation: str = ""
    age_or_age_range: str = ""
    visible_experience_summary: str = ""
    visible_skills: List[str] = field(default_factory=list)
    activity_status: str = ""
    source_page: str = "UNKNOWN"
    captured_at: str = ""
    raw_visible_fields: Dict[str, Any] = field(default_factory=dict)

    @classmethod
    def from_visible_fields(cls, raw: Mapping[str, Any]) -> "CandidateVisibleProfile":
        cleaned = _sanitize_visible_fields(raw)
        platform = _clean_text(cleaned.get("platform") or PLATFORM) or PLATFORM
        captured_at = _clean_text(cleaned.get("captured_at")) or _now()
        source_page = _safe_source_page(cleaned.get("source_page")) or "UNKNOWN"
        platform_id = _clean_text(cleaned.get("platform_candidate_id"))

        if platform_id:
            candidate_key = "%s:%s" % (platform, platform_id)
            candidate_key_source = "platform_id"
        else:
            fingerprint_payload = _fingerprint_payload(cleaned, platform)
            _ensure_not_name_only(fingerprint_payload)
            candidate_key = "fp-" + _sha256_json(fingerprint_payload)
            candidate_key_source = "fallback_fingerprint"

        visible_experience_summary = _clean_text(
            cleaned.get("visible_experience_summary") or cleaned.get("detail_text")
        )
        return cls(
            candidate_key=candidate_key,
            candidate_key_source=candidate_key_source,
            platform=platform,
            display_name=_clean_text(cleaned.get("display_name")),
            current_title=_clean_text(cleaned.get("current_title")),
            expected_title=_clean_text(cleaned.get("expected_title")),
            location=_clean_text(cleaned.get("location")),
            education=_clean_text(cleaned.get("education")),
            experience_years=_optional_int(cleaned.get("experience_years")),
            salary_expectation=_clean_text(cleaned.get("salary_expectation")),
            age_or_age_range=_clean_text(cleaned.get("age_or_age_range")),
            visible_experience_summary=visible_experience_summary,
            visible_skills=_clean_list(cleaned.get("visible_skills")),
            activity_status=_clean_text(cleaned.get("activity_status")),
            source_page=source_page,
            captured_at=captured_at,
            raw_visible_fields=_normalize_raw_visible_fields(cleaned),
        )

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)

    def snapshot_payload(self) -> Dict[str, Any]:
        payload = self.to_dict()
        payload.pop("captured_at", None)
        payload.pop("source_page", None)
        raw = payload.get("raw_visible_fields")
        if isinstance(raw, dict):
            raw = dict(raw)
            raw.pop("captured_at", None)
            raw.pop("source_page", None)
            payload["raw_visible_fields"] = raw
        return payload

    def snapshot_hash(self) -> str:
        return _sha256_json(self.snapshot_payload())

    def to_ai_input(self) -> Dict[str, Any]:
        value = self.to_dict()
        value["raw_visible_fields"] = _sanitize_visible_fields(value.get("raw_visible_fields", {}))
        return value


@dataclass(frozen=True)
class AIResult:
    decision: str
    fit_score: int
    reason: str
    highlights: List[str]
    risks: List[str]
    model: str
    prompt_version: str

    @classmethod
    def from_payload(cls, payload: Any) -> "AIResult":
        if isinstance(payload, str):
            try:
                payload = json.loads(payload)
            except json.JSONDecodeError as exc:
                raise ValueError("AI response is not valid JSON") from exc
        if not isinstance(payload, dict):
            raise ValueError("AI response must be a JSON object")

        required = ["decision", "fit_score", "reason", "highlights", "risks", "model", "prompt_version"]
        missing = [key for key in required if key not in payload]
        if missing:
            raise ValueError("AI response missing fields: %s" % ", ".join(missing))

        decision = str(payload["decision"]).strip().upper()
        if decision not in {"PASS", "REJECT", "REVIEW"}:
            raise ValueError("AI decision must be PASS, REJECT, or REVIEW")

        score = payload["fit_score"]
        if not isinstance(score, (int, float)) or isinstance(score, bool) or not 0 <= score <= 100:
            raise ValueError("AI fit_score must be between 0 and 100")
        if not isinstance(payload["reason"], str):
            raise ValueError("AI reason must be a string")

        highlights = _require_string_list(payload["highlights"], "highlights")
        risks = _require_string_list(payload["risks"], "risks")
        model = str(payload["model"]).strip()
        prompt_version = str(payload["prompt_version"]).strip()
        if not model or not prompt_version:
            raise ValueError("AI model and prompt_version cannot be empty")

        return cls(
            decision=decision,
            fit_score=int(score),
            reason=payload["reason"],
            highlights=highlights,
            risks=risks,
            model=model,
            prompt_version=prompt_version,
        )

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


class AIProviderError(RuntimeError):
    """Raised when an AI provider cannot produce a trusted structured result."""


class AIProviderConfigurationError(AIProviderError):
    """Raised when a real provider is not locally configured."""


class FakeAIProvider:
    """Deterministic provider for automated tests."""

    def __init__(
        self,
        *,
        decision: str = "PASS",
        payload: Optional[Dict[str, Any]] = None,
        raw_response: Optional[str] = None,
        exception: Optional[BaseException] = None,
        delay_seconds: float = 0.0,
        model_identifier: str = "fake-model-v1",
    ):
        self.decision = decision
        self.payload = payload
        self.raw_response = raw_response
        self.exception = exception
        self.delay_seconds = delay_seconds
        self.model_identifier = model_identifier
        self.call_count = 0
        self.requests: List[Dict[str, Any]] = []
        self._lock = threading.Lock()

    def screen(
        self,
        profile: CandidateVisibleProfile,
        policy: JobScreeningPolicy,
        hard_filter: HardFilterResult,
    ) -> Any:
        with self._lock:
            self.call_count += 1
            self.requests.append(_ai_request_payload(profile, policy, hard_filter))
        if self.delay_seconds:
            time.sleep(self.delay_seconds)
        if self.exception is not None:
            raise self.exception
        if self.raw_response is not None:
            return self.raw_response
        if self.payload is not None:
            return dict(self.payload)
        return {
            "decision": self.decision,
            "fit_score": 88 if self.decision == "PASS" else 50,
            "reason": "Fake provider decision: %s" % self.decision,
            "highlights": ["visible profile matched"],
            "risks": [] if self.decision == "PASS" else ["requires review"],
            "model": self.model_identifier,
            "prompt_version": policy.prompt_version,
        }


class OpenAICompatibleProvider:
    """OpenAI-compatible provider read from local environment only."""

    def __init__(self, *, base_url: str, api_key: str, model: str, timeout_seconds: float = 30.0):
        if not base_url or not api_key or not model:
            raise AIProviderConfigurationError("AI_BASE_URL, AI_API_KEY, and AI_MODEL are required")
        self.base_url = base_url.rstrip("/")
        self._api_key = api_key
        self.model_identifier = model
        self.timeout_seconds = timeout_seconds

    @classmethod
    def from_env(cls, env: Optional[Mapping[str, str]] = None) -> "OpenAICompatibleProvider":
        source = os.environ if env is None else env
        base_url = str(source.get("AI_BASE_URL", "")).strip()
        api_key = str(source.get("AI_API_KEY", "")).strip()
        model = str(source.get("AI_MODEL", "")).strip()
        if not base_url or not api_key or not model:
            raise AIProviderConfigurationError(
                "AI_BASE_URL, AI_API_KEY, or AI_MODEL is not configured; no real AI request will be made"
            )
        return cls(base_url=base_url, api_key=api_key, model=model)

    def screen(
        self,
        profile: CandidateVisibleProfile,
        policy: JobScreeningPolicy,
        hard_filter: HardFilterResult,
    ) -> Any:
        payload = {
            "model": self.model_identifier,
            "messages": [
                {
                    "role": "system",
                    "content": "Return strict JSON for recruiter screening. Do not include secrets.",
                },
                {
                    "role": "user",
                    "content": json.dumps(_ai_request_payload(profile, policy, hard_filter), ensure_ascii=False),
                },
            ],
            "temperature": 0,
        }
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        req = urlrequest.Request(
            self.base_url + "/chat/completions",
            data=body,
            headers={
                "Content-Type": "application/json",
                "Authorization": "Bearer " + self._api_key,
            },
            method="POST",
        )
        try:
            with urlrequest.urlopen(req, timeout=self.timeout_seconds) as response:
                data = json.loads(response.read().decode("utf-8"))
        except (URLError, TimeoutError, OSError, json.JSONDecodeError) as exc:
            raise AIProviderError("AI provider request failed") from exc
        try:
            content = data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as exc:
            raise AIProviderError("AI provider response did not match OpenAI-compatible format") from exc
        return content


@dataclass(frozen=True)
class StateHistoryEntry:
    state: ScreeningState
    changed_at: str
    reason: str


@dataclass(frozen=True)
class M1ScreeningResult:
    cache_key: str
    candidate_key: str
    job_key: str
    candidate_snapshot_hash: str
    state: ScreeningState
    hard_filter: HardFilterResult
    ai_result: Optional[AIResult]
    ai_error: str = ""
    reused_cache: bool = False
    state_history: List[StateHistoryEntry] = field(default_factory=list)


class ScreeningStore:
    def __init__(self, path: Path):
        self.path = path
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(str(self.path), timeout=30.0)
        connection.row_factory = sqlite3.Row
        return connection

    def _init_db(self) -> None:
        with self._connect() as connection:
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS m1_screenings (
                    cache_key TEXT PRIMARY KEY,
                    candidate_key TEXT NOT NULL,
                    job_key TEXT NOT NULL,
                    candidate_snapshot_hash TEXT NOT NULL,
                    screening_policy_version TEXT NOT NULL,
                    prompt_version TEXT NOT NULL,
                    model_identifier TEXT NOT NULL,
                    state TEXT NOT NULL,
                    hard_filter_status TEXT NOT NULL,
                    hard_filter_reasons_json TEXT NOT NULL,
                    ai_result_json TEXT,
                    ai_error TEXT NOT NULL DEFAULT '',
                    profile_json TEXT NOT NULL,
                    job_requirements_json TEXT NOT NULL,
                    state_history_json TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )
            connection.execute("CREATE INDEX IF NOT EXISTS idx_m1_candidate_job ON m1_screenings(candidate_key, job_key)")

    def load(self, cache_key: str) -> Optional[M1ScreeningResult]:
        with self._connect() as connection:
            row = connection.execute("SELECT * FROM m1_screenings WHERE cache_key = ?", (cache_key,)).fetchone()
        return _row_to_result(row, reused_cache=True) if row else None

    def save(
        self,
        *,
        cache_key: str,
        profile: CandidateVisibleProfile,
        policy: JobScreeningPolicy,
        state: ScreeningState,
        hard_filter: HardFilterResult,
        ai_result: Optional[AIResult],
        ai_error: str,
        history: List[StateHistoryEntry],
    ) -> M1ScreeningResult:
        values = _record_values(
            cache_key=cache_key,
            profile=profile,
            policy=policy,
            state=state,
            hard_filter=hard_filter,
            ai_result=ai_result,
            ai_error=ai_error,
            history=history,
        )
        with self._connect() as connection:
            connection.execute(
                """
                INSERT INTO m1_screenings (
                    cache_key, candidate_key, job_key, candidate_snapshot_hash,
                    screening_policy_version, prompt_version, model_identifier,
                    state, hard_filter_status, hard_filter_reasons_json,
                    ai_result_json, ai_error, profile_json, job_requirements_json,
                    state_history_json, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(cache_key) DO UPDATE SET
                    state = excluded.state,
                    hard_filter_status = excluded.hard_filter_status,
                    hard_filter_reasons_json = excluded.hard_filter_reasons_json,
                    ai_result_json = excluded.ai_result_json,
                    ai_error = excluded.ai_error,
                    profile_json = excluded.profile_json,
                    job_requirements_json = excluded.job_requirements_json,
                    state_history_json = excluded.state_history_json,
                    updated_at = excluded.updated_at
                """,
                values,
            )
        return _result_from_values(values, hard_filter=hard_filter, ai_result=ai_result, ai_error=ai_error, history=history)

    def claim_ai_pending(
        self,
        *,
        cache_key: str,
        profile: CandidateVisibleProfile,
        policy: JobScreeningPolicy,
        hard_filter: HardFilterResult,
        history: List[StateHistoryEntry],
    ) -> Tuple[M1ScreeningResult, bool]:
        values = _record_values(
            cache_key=cache_key,
            profile=profile,
            policy=policy,
            state=ScreeningState.AI_PENDING,
            hard_filter=hard_filter,
            ai_result=None,
            ai_error="",
            history=history,
        )
        connection = self._connect()
        try:
            connection.execute("BEGIN IMMEDIATE")
            row = connection.execute("SELECT * FROM m1_screenings WHERE cache_key = ?", (cache_key,)).fetchone()
            if row is not None:
                connection.commit()
                return _row_to_result(row, reused_cache=True), False
            connection.execute(
                """
                INSERT INTO m1_screenings (
                    cache_key, candidate_key, job_key, candidate_snapshot_hash,
                    screening_policy_version, prompt_version, model_identifier,
                    state, hard_filter_status, hard_filter_reasons_json,
                    ai_result_json, ai_error, profile_json, job_requirements_json,
                    state_history_json, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                values,
            )
            connection.commit()
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.close()
        return _result_from_values(values, hard_filter=hard_filter, ai_result=None, ai_error="", history=history), True


_LOCKS_GUARD = threading.Lock()
_KEY_LOCKS: Dict[Tuple[str, str], threading.Lock] = {}


class M1ScreeningService:
    def __init__(self, store: ScreeningStore, ai_provider: Any):
        self.store = store
        self.ai_provider = ai_provider

    def screen(self, profile: CandidateVisibleProfile, policy: JobScreeningPolicy) -> M1ScreeningResult:
        cache_key = screening_cache_key(profile, policy)
        lock = _lock_for(str(self.store.path), cache_key)
        with lock:
            existing = self.store.load(cache_key)
            if existing is not None:
                return existing

            hard_filter = evaluate_hard_filter(profile, policy.criteria)
            history = [_history(ScreeningState.DISCOVERED, "Candidate visible profile normalized")]
            if hard_filter.status == HardFilterStatus.FAIL:
                history.append(_history(ScreeningState.HARD_FILTER_FAILED, _reason_summary(hard_filter)))
                return self.store.save(
                    cache_key=cache_key,
                    profile=profile,
                    policy=policy,
                    state=ScreeningState.HARD_FILTER_FAILED,
                    hard_filter=hard_filter,
                    ai_result=None,
                    ai_error="",
                    history=history,
                )
            if hard_filter.status == HardFilterStatus.NEEDS_REVIEW:
                history.append(_history(ScreeningState.HARD_FILTER_REVIEW, _reason_summary(hard_filter)))
                return self.store.save(
                    cache_key=cache_key,
                    profile=profile,
                    policy=policy,
                    state=ScreeningState.HARD_FILTER_REVIEW,
                    hard_filter=hard_filter,
                    ai_result=None,
                    ai_error="",
                    history=history,
                )

            history.append(_history(ScreeningState.HARD_FILTER_PASSED, "Deterministic hard filters passed"))
            history.append(_history(ScreeningState.AI_PENDING, "AI pending state persisted before provider call"))
            pending, claimed = self.store.claim_ai_pending(
                cache_key=cache_key,
                profile=profile,
                policy=policy,
                hard_filter=hard_filter,
                history=history,
            )
            if not claimed:
                return pending
            try:
                payload = self.ai_provider.screen(profile, policy, hard_filter)
                ai_result = AIResult.from_payload(payload)
            except Exception as exc:
                history.append(_history(ScreeningState.AI_ERROR, str(exc)))
                return self.store.save(
                    cache_key=cache_key,
                    profile=profile,
                    policy=policy,
                    state=ScreeningState.AI_ERROR,
                    hard_filter=hard_filter,
                    ai_result=None,
                    ai_error=str(exc),
                    history=history,
                )

            if ai_result.decision == "PASS":
                history.append(_history(ScreeningState.AI_PASSED, ai_result.reason))
                history.append(_history(ScreeningState.READY_TO_GREET, "AI passed; M1 stops before any greeting"))
                state = ScreeningState.READY_TO_GREET
            elif ai_result.decision == "REJECT":
                history.append(_history(ScreeningState.AI_REJECTED, ai_result.reason))
                state = ScreeningState.AI_REJECTED
            else:
                history.append(_history(ScreeningState.AI_REVIEW, ai_result.reason))
                state = ScreeningState.AI_REVIEW
            return self.store.save(
                cache_key=cache_key,
                profile=profile,
                policy=policy,
                state=state,
                hard_filter=hard_filter,
                ai_result=ai_result,
                ai_error="",
                history=history,
            )


def screening_cache_key(profile: CandidateVisibleProfile, policy: JobScreeningPolicy) -> str:
    return _sha256_json(
        {
            "candidate_key": profile.candidate_key,
            "job_key": policy.job_key,
            "candidate_snapshot_hash": profile.snapshot_hash(),
            "screening_policy_version": policy.screening_policy_version,
            "prompt_version": policy.prompt_version,
            "model_identifier": policy.model_identifier,
        }
    )


def evaluate_hard_filter(profile: CandidateVisibleProfile, criteria: HardFilterCriteria) -> HardFilterResult:
    fail: List[Reason] = []
    review: List[Reason] = []

    if criteria.locations:
        if not profile.location:
            review.append(Reason("location_unknown", "Candidate location is missing; cannot assume it matches"))
        elif not any(_contains(profile.location, item) or _contains(item, profile.location) for item in criteria.locations):
            fail.append(Reason("location_mismatch", "Candidate location does not match configured work locations"))

    if criteria.min_education:
        if not profile.education:
            review.append(Reason("education_unknown", "Candidate education is missing; cannot assume it matches"))
        elif _education_rank(profile.education) < _education_rank(criteria.min_education):
            fail.append(Reason("education_below_minimum", "Candidate education is below the configured minimum"))

    if criteria.min_experience_years is not None or criteria.max_experience_years is not None:
        years = profile.experience_years
        if years is None:
            review.append(Reason("experience_unknown", "Candidate experience is missing; cannot assume it matches"))
        else:
            if criteria.min_experience_years is not None and years < criteria.min_experience_years:
                fail.append(Reason("experience_below_minimum", "Candidate experience is below the configured minimum"))
            if criteria.max_experience_years is not None and years > criteria.max_experience_years:
                fail.append(Reason("experience_above_maximum", "Candidate experience is above the configured maximum"))

    if criteria.expected_title_keywords:
        title = " ".join([profile.expected_title, profile.current_title]).strip()
        if not title:
            review.append(Reason("expected_title_unknown", "Candidate title is missing; cannot assume it matches"))
        elif not any(_contains(title, keyword) for keyword in criteria.expected_title_keywords):
            fail.append(Reason("expected_title_mismatch", "Candidate title does not match configured keywords"))

    if criteria.salary_min_k is not None or criteria.salary_max_k is not None:
        salary = _parse_k_range(profile.salary_expectation)
        if salary is None:
            review.append(Reason("salary_unknown", "Candidate salary expectation is missing or cannot be parsed"))
        else:
            low, high = salary
            if criteria.salary_min_k is not None and high < criteria.salary_min_k:
                fail.append(Reason("salary_below_range", "Candidate salary expectation is below the configured range"))
            if criteria.salary_max_k is not None and low > criteria.salary_max_k:
                fail.append(Reason("salary_above_range", "Candidate salary expectation is above the configured range"))

    if criteria.allow_age_screening and (criteria.age_min is not None or criteria.age_max is not None):
        age_range = _parse_age_range(profile.age_or_age_range)
        if age_range is None:
            review.append(Reason("age_unknown", "Age screening is enabled, but visible age is missing or unparseable"))
        else:
            low, high = age_range
            if criteria.age_min is not None and high < criteria.age_min:
                fail.append(Reason("age_below_range", "Candidate age is below the configured range"))
            if criteria.age_max is not None and low > criteria.age_max:
                fail.append(Reason("age_above_range", "Candidate age is above the configured range"))

    if fail:
        return HardFilterResult(HardFilterStatus.FAIL, fail + review)
    if review:
        return HardFilterResult(HardFilterStatus.NEEDS_REVIEW, review)
    return HardFilterResult(HardFilterStatus.PASS, [])


def _sanitize_visible_fields(raw: Mapping[str, Any]) -> Dict[str, Any]:
    cleaned: Dict[str, Any] = {}
    for key, value in dict(raw).items():
        key_text = str(key).strip()
        if not key_text or _BANNED_FIELD_RE.search(key_text):
            continue
        if key_text == "source_page":
            cleaned[key_text] = _safe_source_page(value)
            continue
        cleaned[key_text] = _sanitize_value(value)
    return cleaned


def _normalize_raw_visible_fields(cleaned: Mapping[str, Any]) -> Dict[str, Any]:
    normalized = dict(cleaned)
    if "source_page" in normalized:
        normalized["source_page"] = _safe_source_page(normalized.get("source_page")) or "UNKNOWN"
    return normalized


def _safe_source_page(value: Any) -> str:
    text = _clean_text(value)
    if not text:
        return ""
    try:
        parts = urlsplit(text)
    except ValueError:
        return text
    if not parts.scheme or not parts.netloc:
        return text
    host = parts.hostname or ""
    if parts.port:
        host = "%s:%s" % (host, parts.port)
    return urlunsplit((parts.scheme, host, parts.path, "", ""))


def _sanitize_value(value: Any) -> Any:
    if isinstance(value, Mapping):
        return _sanitize_visible_fields(value)
    if isinstance(value, list):
        return [_sanitize_value(item) for item in value]
    if isinstance(value, tuple):
        return [_sanitize_value(item) for item in value]
    if isinstance(value, str):
        return _redact_sensitive_text(value)
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return value
    if value is None or isinstance(value, bool):
        return value
    return _redact_sensitive_text(value)


def _redact_sensitive_text(value: Any) -> str:
    text = _clean_text(value)
    text = _EMAIL_RE.sub("[REDACTED_EMAIL]", text)
    text = _CN_MOBILE_RE.sub("[REDACTED_PHONE]", text)
    return _AUTH_VALUE_RE.sub(lambda match: "%s=[REDACTED_SECRET]" % match.group(1), text)


def _ai_request_payload(
    profile: CandidateVisibleProfile,
    policy: JobScreeningPolicy,
    hard_filter: HardFilterResult,
) -> Dict[str, Any]:
    return {
        "candidate_visible_profile": profile.to_ai_input(),
        "job": {
            "job_key": policy.job_key,
            "requirements": policy.job_requirements,
        },
        "hard_filter": {
            "status": hard_filter.status.value,
            "reasons": [asdict(reason) for reason in hard_filter.reasons],
        },
        "prompt_version": policy.prompt_version,
    }


def _fingerprint_payload(raw: Mapping[str, Any], platform: str) -> Dict[str, Any]:
    return {
        "platform": platform,
        "display_name": _clean_text(raw.get("display_name")),
        "current_title": _clean_text(raw.get("current_title")),
        "expected_title": _clean_text(raw.get("expected_title")),
        "location": _clean_text(raw.get("location")),
        "education": _clean_text(raw.get("education")),
        "experience_years": _optional_int(raw.get("experience_years")),
        "salary_expectation": _clean_text(raw.get("salary_expectation")),
        "age_or_age_range": _clean_text(raw.get("age_or_age_range")),
        "visible_experience_summary": _clean_text(
            raw.get("visible_experience_summary") or raw.get("detail_text")
        ),
        "visible_skills": _clean_list(raw.get("visible_skills")),
        "activity_status": _clean_text(raw.get("activity_status")),
    }


def _ensure_not_name_only(payload: Mapping[str, Any]) -> None:
    non_name_values = [
        value
        for key, value in payload.items()
        if key not in {"platform", "display_name"} and value not in ("", None, [])
    ]
    if not non_name_values:
        raise ValueError("fallback candidate key requires non-name visible identity fields")


def _clean_text(value: Any) -> str:
    return re.sub(r"\s+", " ", str(value or "")).strip()


def _clean_list(value: Any) -> List[str]:
    if value is None:
        return []
    if isinstance(value, str):
        parts: Iterable[Any] = re.split("[,\\s\\uFF0C\\u3001]+", value)
    elif isinstance(value, Iterable):
        parts = value
    else:
        parts = [value]
    result: List[str] = []
    for item in parts:
        text = _clean_text(item)
        if text and text.casefold() not in {existing.casefold() for existing in result}:
            result.append(text)
    return result


def _optional_int(value: Any) -> Optional[int]:
    if value is None or value == "":
        return None
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return int(value)
    match = re.search(r"\d+", str(value))
    return int(match.group(0)) if match else None


def _parse_k_range(value: str) -> Optional[Tuple[int, int]]:
    text = _clean_text(value).upper()
    if not text:
        return None
    numbers = [int(item) for item in re.findall(r"\d+", text)]
    if not numbers:
        return None
    if len(numbers) == 1:
        return numbers[0], numbers[0]
    return min(numbers[0], numbers[1]), max(numbers[0], numbers[1])


def _parse_age_range(value: str) -> Optional[Tuple[int, int]]:
    text = _clean_text(value)
    if not text:
        return None
    numbers = [int(item) for item in re.findall(r"\d+", text)]
    if not numbers:
        return None
    if len(numbers) == 1:
        return numbers[0], numbers[0]
    return min(numbers[0], numbers[1]), max(numbers[0], numbers[1])


def _education_rank(value: str) -> int:
    text = _clean_text(value).casefold()
    ranks = {
        "high school": 1,
        "secondary": 1,
        "vocational": 1,
        "\u9ad8\u4e2d": 1,
        "\u4e2d\u4e13": 1,
        "junior college": 2,
        "associate": 2,
        "\u5927\u4e13": 2,
        "\u4e13\u79d1": 2,
        "bachelor": 3,
        "undergraduate": 3,
        "\u672c\u79d1": 3,
        "\u5b66\u58eb": 3,
        "master": 4,
        "\u7855\u58eb": 4,
        "\u7814\u7a76\u751f": 4,
        "doctor": 5,
        "phd": 5,
        "\u535a\u58eb": 5,
    }
    for key, rank in ranks.items():
        if key.casefold() in text:
            return rank
    return 0


def _contains(value: str, expected: str) -> bool:
    return _clean_text(expected).casefold() in _clean_text(value).casefold()


def _sha256_json(payload: Any) -> str:
    encoded = json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def _require_string_list(value: Any, field_name: str) -> List[str]:
    if not isinstance(value, list):
        raise ValueError("AI %s must be a list" % field_name)
    result = []
    for item in value:
        if not isinstance(item, str):
            raise ValueError("AI %s can only contain strings" % field_name)
        result.append(item)
    return result


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _history(state: ScreeningState, reason: str) -> StateHistoryEntry:
    return StateHistoryEntry(state=state, changed_at=_now(), reason=reason)


def _history_to_dict(entry: StateHistoryEntry) -> Dict[str, str]:
    return {"state": entry.state.value, "changed_at": entry.changed_at, "reason": entry.reason}


def _reason_summary(result: HardFilterResult) -> str:
    return "; ".join("%s:%s" % (reason.reason_code, reason.message) for reason in result.reasons)


def _record_values(
    *,
    cache_key: str,
    profile: CandidateVisibleProfile,
    policy: JobScreeningPolicy,
    state: ScreeningState,
    hard_filter: HardFilterResult,
    ai_result: Optional[AIResult],
    ai_error: str,
    history: List[StateHistoryEntry],
) -> Tuple[Any, ...]:
    now = _now()
    ai_json = json.dumps(ai_result.to_dict(), ensure_ascii=False) if ai_result else None
    return (
        cache_key,
        profile.candidate_key,
        policy.job_key,
        profile.snapshot_hash(),
        policy.screening_policy_version,
        policy.prompt_version,
        policy.model_identifier,
        state.value,
        hard_filter.status.value,
        json.dumps([asdict(reason) for reason in hard_filter.reasons], ensure_ascii=False),
        ai_json,
        ai_error,
        json.dumps(profile.to_ai_input(), ensure_ascii=False),
        json.dumps(policy.job_requirements, ensure_ascii=False, sort_keys=True),
        json.dumps([_history_to_dict(entry) for entry in history], ensure_ascii=False),
        now,
        now,
    )


def _result_from_values(
    values: Tuple[Any, ...],
    *,
    hard_filter: HardFilterResult,
    ai_result: Optional[AIResult],
    ai_error: str,
    history: List[StateHistoryEntry],
) -> M1ScreeningResult:
    return M1ScreeningResult(
        cache_key=values[0],
        candidate_key=values[1],
        job_key=values[2],
        candidate_snapshot_hash=values[3],
        state=ScreeningState(values[7]),
        hard_filter=hard_filter,
        ai_result=ai_result,
        ai_error=ai_error,
        reused_cache=False,
        state_history=list(history),
    )


def _row_to_result(row: sqlite3.Row, *, reused_cache: bool) -> M1ScreeningResult:
    reasons = [
        Reason(reason_code=str(item.get("reason_code", "")), message=str(item.get("message", "")))
        for item in json.loads(row["hard_filter_reasons_json"] or "[]")
    ]
    ai_result = AIResult.from_payload(json.loads(row["ai_result_json"])) if row["ai_result_json"] else None
    history = [
        StateHistoryEntry(
            state=ScreeningState(item["state"]),
            changed_at=str(item.get("changed_at", "")),
            reason=str(item.get("reason", "")),
        )
        for item in json.loads(row["state_history_json"] or "[]")
    ]
    return M1ScreeningResult(
        cache_key=row["cache_key"],
        candidate_key=row["candidate_key"],
        job_key=row["job_key"],
        candidate_snapshot_hash=row["candidate_snapshot_hash"],
        state=ScreeningState(row["state"]),
        hard_filter=HardFilterResult(HardFilterStatus(row["hard_filter_status"]), reasons),
        ai_result=ai_result,
        ai_error=row["ai_error"] or "",
        reused_cache=reused_cache,
        state_history=history,
    )


def _lock_for(path: str, cache_key: str) -> threading.Lock:
    identity = (path, cache_key)
    with _LOCKS_GUARD:
        lock = _KEY_LOCKS.get(identity)
        if lock is None:
            lock = threading.Lock()
            _KEY_LOCKS[identity] = lock
        return lock
