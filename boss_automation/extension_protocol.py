"""Versioned extension-to-M1 dry-run protocol.

The extension may submit only structured, pre-resume visible fields. This module
keeps extension-local IDs out of AI input and stable candidate identity.
"""

from __future__ import annotations

from dataclasses import asdict
import hashlib
from pathlib import Path
from typing import Any, Dict, Mapping, Optional

from .config import AutomationConfig, resolve_path
from .m1_screening import (
    CandidateVisibleProfile,
    HardFilterCriteria,
    JobScreeningPolicy,
    M1ScreeningService,
    OpenAICompatibleProvider,
    ScreeningState,
    ScreeningStore,
)


REQUEST_SCHEMA_VERSION = "extension_screening_request.v1"
RESULT_SCHEMA_VERSION = "extension_screening_result.v1"
ALLOWED_VISIBLE_FIELDS = {
    "platform",
    "display_name",
    "current_title",
    "expected_title",
    "location",
    "education",
    "experience_years",
    "salary_expectation",
    "visible_experience_summary",
    "visible_skills",
    "activity_status",
    "source_page",
    "captured_at",
}
REQUIRED_VISIBLE_FIELDS = {
    "current_title",
    "expected_title",
    "location",
    "education",
    "experience_years",
    "salary_expectation",
    "visible_experience_summary",
}


class ExtensionProtocolError(ValueError):
    """Raised when the extension protocol request is invalid."""


def fail_closed_result(request_id: str, error_code: str, message: str) -> Dict[str, Any]:
    return {
        "schema_version": RESULT_SCHEMA_VERSION,
        "request_id": str(request_id or "")[:80],
        "candidate_key_source": "UNKNOWN",
        "candidate_key_confidence": "UNKNOWN",
        "hard_filter_result": "NEEDS_REVIEW",
        "hard_filter_reasons": [{"reason_code": error_code, "message": message[:300]}],
        "ai_decision": "",
        "fit_score": None,
        "reason": message[:500],
        "highlights": [],
        "risks": [],
        "cache_hit": False,
        "screening_record_id": "",
        "current_state": "blocked",
        "preview_allowed": False,
        "simulation_preview_allowed": False,
        "error_code": error_code,
    }


def screen_extension_request(
    payload: Mapping[str, Any],
    config: AutomationConfig,
    project_dir: Path,
    *,
    ai_provider: Optional[Any] = None,
) -> Dict[str, Any]:
    request_id = _request_id(payload)
    try:
        request = validate_extension_screening_request(payload, config)
        if not config.m1_screening.enabled:
            return fail_closed_result(request_id, "M1_SCREENING_REQUIRED", "M1 screening is not enabled")
        missing = [
            field
            for field in sorted(REQUIRED_VISIBLE_FIELDS)
            if request["visible_fields"].get(field) in ("", None, [])
        ]
        if missing:
            return fail_closed_result(
                request_id,
                "CONTRACT_INCOMPLETE",
                "Extension visible fields are incomplete: %s" % ", ".join(missing),
            )
        provider = ai_provider if ai_provider is not None else _provider_from_config(config)
        profile = CandidateVisibleProfile.from_visible_fields(_profile_fields_from_request(request))
        result = M1ScreeningService(
            ScreeningStore(resolve_path(project_dir, config.storage.m1_screening_db)),
            provider,
        ).screen(profile, _policy_from_config(config, provider))
        return _result_to_extension_response(request_id, profile, result)
    except Exception as exc:
        return fail_closed_result(request_id, _error_code(exc), str(exc))


def validate_extension_screening_request(payload: Mapping[str, Any], config: AutomationConfig) -> Dict[str, Any]:
    if not isinstance(payload, Mapping):
        raise ExtensionProtocolError("extension screening request must be a JSON object")
    if payload.get("schema_version") != REQUEST_SCHEMA_VERSION:
        raise ExtensionProtocolError("unsupported extension screening request schema")
    request_id = _limited(payload.get("request_id"), 80)
    if not request_id:
        raise ExtensionProtocolError("request_id is required")
    job_key = _limited(payload.get("job_key"), 120)
    if job_key != config.m1_screening.job_key:
        raise ExtensionProtocolError("job_key does not match local M1 config")
    policy_version = _limited(payload.get("screening_policy_version"), 120)
    if policy_version != config.m1_screening.screening_policy_version:
        raise ExtensionProtocolError("screening_policy_version does not match local M1 config")
    extension_candidate_id = _limited(payload.get("extension_candidate_id"), 120)
    if not extension_candidate_id:
        raise ExtensionProtocolError("extension_candidate_id is required for local message correlation")
    visible = payload.get("visible_fields")
    if not isinstance(visible, Mapping):
        raise ExtensionProtocolError("visible_fields must be an object")
    clean_visible: Dict[str, Any] = {}
    for key, value in visible.items():
        if key not in ALLOWED_VISIBLE_FIELDS:
            continue
        if isinstance(value, list):
            clean_visible[key] = [_limited(item, 120) for item in value[:20] if _limited(item, 120)]
        elif isinstance(value, int) and not isinstance(value, bool):
            clean_visible[key] = value
        elif value is not None:
            clean_visible[key] = _limited(
                value,
                4000 if key == "visible_experience_summary" else 240,
            )
    return {
        "request_id": request_id,
        "page_source_kind": _limited(payload.get("page_source_kind"), 80) or "boss_candidate_list",
        "job_key": job_key,
        "screening_policy_version": policy_version,
        "extension_candidate_id": extension_candidate_id,
        "visible_fields": clean_visible,
        "platform_candidate_id": _limited(payload.get("platform_candidate_id"), 240),
    }


def _profile_fields_from_request(request: Mapping[str, Any]) -> Dict[str, Any]:
    fields = dict(request["visible_fields"])
    fields["platform"] = fields.get("platform") or "boss"
    fields["source_page"] = fields.get("source_page") or "UNKNOWN"
    if request.get("platform_candidate_id"):
        fields["platform_candidate_id"] = "ext-platform-sha256:" + hashlib.sha256(
            str(request["platform_candidate_id"]).encode("utf-8")
        ).hexdigest()
    return fields


def _result_to_extension_response(
    request_id: str,
    profile: CandidateVisibleProfile,
    result: Any,
) -> Dict[str, Any]:
    ai_result = result.ai_result
    state = result.state
    preview_allowed = bool(result.preview_allowed and state == ScreeningState.READY_TO_GREET)
    simulation_preview_allowed = bool(
        result.simulation_preview_allowed and state == ScreeningState.AI_SIMULATION
    )
    return {
        "schema_version": RESULT_SCHEMA_VERSION,
        "request_id": request_id,
        "candidate_key_source": profile.candidate_key_source,
        "candidate_key_confidence": profile.candidate_key_confidence,
        "hard_filter_result": result.hard_filter.status.value,
        "hard_filter_reasons": [asdict(reason) for reason in result.hard_filter.reasons],
        "ai_decision": ai_result.decision if ai_result else "",
        "fit_score": ai_result.fit_score if ai_result else None,
        "reason": ai_result.reason if ai_result else (result.ai_error or ""),
        "highlights": list(ai_result.highlights) if ai_result else [],
        "risks": list(ai_result.risks) if ai_result else [],
        "cache_hit": bool(result.reused_cache),
        "screening_record_id": result.cache_key,
        "current_state": state.value,
        "preview_allowed": preview_allowed,
        "simulation_preview_allowed": simulation_preview_allowed,
        "error_code": "AI_ERROR" if state == ScreeningState.AI_ERROR else "",
    }


def _policy_from_config(config: AutomationConfig, provider: Any) -> JobScreeningPolicy:
    screening = config.m1_screening
    filters = screening.hard_filters
    return JobScreeningPolicy(
        job_key=screening.job_key,
        screening_policy_version=screening.screening_policy_version,
        prompt_version=screening.prompt_version,
        model_identifier=getattr(provider, "model_identifier", screening.ai_provider.model_identifier),
        provider_identity=getattr(provider, "provider_identity", screening.ai_provider.provider),
        criteria=HardFilterCriteria(
            locations=list(filters.locations),
            min_education=filters.min_education,
            min_experience_years=filters.min_experience_years,
            max_experience_years=filters.max_experience_years,
            expected_title_keywords=list(filters.expected_title_keywords),
            salary_min_k=filters.salary_min_k,
            salary_max_k=filters.salary_max_k,
            age_min=filters.age_min,
            age_max=filters.age_max,
            allow_age_screening=filters.allow_age_screening,
        ),
        job_requirements=dict(screening.job_requirements),
    )


def _provider_from_config(config: AutomationConfig) -> Any:
    provider = config.m1_screening.ai_provider
    if provider.provider in {"unconfigured", "fake"}:
        raise ExtensionProtocolError("M1 AI provider is not configured for extension dry-run")
    names = provider.openai_compatible_env
    env = {
        "AI_BASE_URL": __import__("os").environ.get(names.get("base_url", "AI_BASE_URL"), ""),
        "AI_API_KEY": __import__("os").environ.get(names.get("api_key", "AI_API_KEY"), ""),
        "AI_MODEL": __import__("os").environ.get(names.get("model", "AI_MODEL"), ""),
    }
    return OpenAICompatibleProvider.from_env(env)


def _request_id(payload: Mapping[str, Any]) -> str:
    if isinstance(payload, Mapping):
        return _limited(payload.get("request_id") or (payload.get("request") or {}).get("request_id"), 80)
    return ""


def _limited(value: Any, limit: int) -> str:
    text = " ".join(str(value or "").split())
    return text[:limit]


def _error_code(exc: Exception) -> str:
    if isinstance(exc, ExtensionProtocolError):
        return "EXTENSION_PROTOCOL_ERROR"
    return exc.__class__.__name__.upper()
