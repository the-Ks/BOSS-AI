"""Conservative first-slice runner for the ordinary-browser extension bridge.

The extension mode intentionally supports only a dry-run of the greet phase in
this slice. The page is allowed to inspect visible DOM and report controls, but
this runner does not send a message or request a resume yet.
"""

from datetime import datetime, timezone
import json
import os
from pathlib import Path
from threading import Event
from typing import Any, Callable, Dict, Optional

from .config import ALLOWED_SYSTEM_FILTERS, AutomationConfig, resolve_path
from .keywords import match_keywords
from .m1_screening import (
    AIProviderConfigurationError,
    CandidateVisibleProfile,
    FakeAIProvider,
    HardFilterCriteria,
    JobScreeningPolicy,
    M1ScreeningService,
    OpenAICompatibleProvider,
    ScreeningState,
    ScreeningStore,
)
from .playwright_runner import (
    PageContractError,
    RiskControlStop,
    RunStats,
    StopRequested,
)


CommandSender = Callable[[str, Dict[str, Any]], Dict[str, Any]]


class ExtensionRunner:
    """Run the safe, dry-run portion of the workflow through the extension."""

    def __init__(
        self,
        config: AutomationConfig,
        project_dir: Path,
        *,
        send_command: CommandSender,
        wait_for_login: Optional[Callable[[], None]] = None,
        stop_event: Optional[Event] = None,
        on_event: Optional[Callable[[str, str], None]] = None,
        m1_ai_provider: Optional[Any] = None,
    ):
        self.config = config
        self.project_dir = project_dir
        self.send_command = send_command
        self.wait_for_login = wait_for_login
        self.stop_event = stop_event
        self.on_event = on_event
        self._m1_ai_provider = m1_ai_provider
        self._m1_service: Optional[M1ScreeningService] = None

    def run(self, phase: str) -> RunStats:
        if phase != "greet":
            raise PageContractError("普通浏览器扩展当前只支持初筛与打招呼演练")
        if not self.config.safety.dry_run:
            raise PageContractError("普通浏览器扩展当前只支持演练模式，真实发送尚未开放")
        try:
            stats = self._run_greet_dry_run()
        except StopRequested as exc:
            self._write_stop_report(str(exc), phase)
            self._emit("stopped", str(exc))
            return RunStats()
        except (RiskControlStop, PageContractError) as exc:
            self._write_stop_report(str(exc), phase)
            self._emit("risk_stopped", str(exc))
            return RunStats()
        else:
            self._emit("completed", "扩展演练完成")
            return stats

    def _run_greet_dry_run(self) -> RunStats:
        stats = RunStats()
        self._check_stopped()
        self._emit("waiting_login", "请确认当前 BOSS 标签页已登录，然后点击面板“已完成登录”")
        if self.wait_for_login is not None:
            self.wait_for_login()
        self._check_stopped()

        self._emit("login_confirmed", "登录确认，扩展开始接管当前 BOSS 标签页")
        self._emit("applying_filters", "正在通过扩展自动设置岗位、城市和系统筛选")
        self._command(
            "prepare_recommendations",
            {
                "job_search": {
                    "query": self.config.job_search.query.strip(),
                    "city": self.config.job_search.city.strip(),
                },
                "system_filters": {
                    ALLOWED_SYSTEM_FILTERS[key]: value
                    for key, value in self.config.system_filters.items()
                    if value.strip() and value.strip() != "不限"
                },
            },
        )
        self._emit("filters_applied", "系统筛选已提交，正在读取候选人列表")

        limit = self.config.limits.max_greetings_per_run
        if limit <= 0:
            return stats
        candidates = self._command(
            "list_candidates",
            {"limit": limit},
        ).get("candidates")
        if not isinstance(candidates, list) or not candidates:
            raise PageContractError("扩展未找到可确认的候选人列表或“打招呼”按钮")

        for candidate in candidates[:limit]:
            self._check_stopped()
            if not isinstance(candidate, dict) or not str(candidate.get("candidate_id", "")):
                raise PageContractError("扩展返回了无法识别的候选人编号，已停止")
            candidate_id = str(candidate["candidate_id"])
            display_name = str(candidate.get("display_name", ""))
            stats.inspected += 1
            self._emit("candidate_inspected", "已打开候选人详情，准备匹配关键词")
            inspected = self._command("inspect_candidate", {"candidate_id": candidate_id})
            detail_text = inspected.get("detail_text")
            if not isinstance(detail_text, str) or len(detail_text.strip()) < 20:
                raise PageContractError("候选人详情文本不足，已停止避免误判")
            if self.config.m1_screening.enabled:
                screening = self._screen_visible_candidate(candidate, inspected, detail_text)
                if screening.state != ScreeningState.READY_TO_GREET:
                    self._emit(
                        "candidate_skipped",
                        "M1筛选未进入 READY_TO_GREET：%s" % screening.state.value,
                    )
                    self._close_detail()
                    continue

                stats.keyword_matches += 1
                self._emit("keyword_match", "M1筛选通过，候选人进入 READY_TO_GREET")
                self._emit(
                    "greeting_preview",
                    "演练：%s已进入 READY_TO_GREET（真实发送尚未开放）" % (display_name or candidate_id[:12]),
                )
                self._close_detail()
                continue

            result = match_keywords(
                detail_text,
                self.config.profile_keywords,
                self.config.keyword_mode,
            )
            if not result.passed:
                self._emit("candidate_skipped", "候选人详情未命中用户配置关键词")
                self._close_detail()
                continue

            stats.keyword_matches += 1
            self._emit("keyword_match", "候选人详情命中关键词：%s" % ", ".join(result.matched))
            self._emit(
                "greeting_preview",
                "演练：将向%s打招呼（真实发送尚未开放）" % (display_name or candidate_id[:12]),
            )
            self._close_detail()
        return stats

    def _close_detail(self) -> None:
        self._command("close_detail", {})

    def _screen_visible_candidate(
        self,
        candidate: Dict[str, Any],
        inspected: Dict[str, Any],
        detail_text: str,
    ):
        try:
            profile = CandidateVisibleProfile.from_visible_fields(
                _candidate_visible_fields(candidate, inspected, detail_text)
            )
        except ValueError as exc:
            raise PageContractError("候选人可见资料不足，无法生成安全候选人键：%s" % exc) from exc
        return self._m1_screening_service().screen(profile, _policy_from_config(self.config))

    def _m1_screening_service(self) -> M1ScreeningService:
        if self._m1_service is None:
            store_path = resolve_path(self.project_dir, self.config.storage.m1_screening_db)
            provider = self._m1_ai_provider or _provider_from_config(self.config)
            self._m1_service = M1ScreeningService(
                ScreeningStore(store_path),
                provider,
            )
        return self._m1_service

    def _command(self, action: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        self._check_stopped()
        result = self.send_command(action, payload)
        if not isinstance(result, dict):
            raise PageContractError("扩展返回了无效结果，已停止")
        return result

    def _check_stopped(self) -> None:
        if self.stop_event is not None and self.stop_event.is_set():
            raise StopRequested("用户已停止任务")

    def _emit(self, event: str, message: str = "") -> None:
        if self.on_event is not None:
            self.on_event(event, message)

    def _write_stop_report(self, reason: str, phase: str) -> None:
        report_path = self.project_dir / "runtime" / "stop_report.json"
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(
            json.dumps(
                {
                    "stopped_at": datetime.now(timezone.utc).isoformat(),
                    "phase": phase,
                    "reason": reason,
                    "action": "已停止，等待用户决定是否继续",
                },
                ensure_ascii=False,
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )


def _policy_from_config(config: AutomationConfig) -> JobScreeningPolicy:
    screening = config.m1_screening
    filters = screening.hard_filters
    return JobScreeningPolicy(
        job_key=screening.job_key,
        screening_policy_version=screening.screening_policy_version,
        prompt_version=screening.prompt_version,
        model_identifier=screening.ai_provider.model_identifier,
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
        raise AIProviderConfigurationError("M1 AI provider is not configured for production")
    names = provider.openai_compatible_env
    env = {
        "AI_BASE_URL": os.environ.get(names.get("base_url", "AI_BASE_URL"), ""),
        "AI_API_KEY": os.environ.get(names.get("api_key", "AI_API_KEY"), ""),
        "AI_MODEL": os.environ.get(names.get("model", "AI_MODEL"), ""),
    }
    resolved = OpenAICompatibleProvider.from_env(env)
    configured_model = config.m1_screening.ai_provider.model_identifier.strip()
    if configured_model not in {"", "unconfigured-model"} and configured_model != resolved.model_identifier:
        raise AIProviderConfigurationError("Configured model_identifier does not match resolved AI_MODEL")
    return resolved


def _candidate_visible_fields(
    candidate: Dict[str, Any],
    inspected: Dict[str, Any],
    detail_text: str,
) -> Dict[str, Any]:
    fields: Dict[str, Any] = {
        "platform": "boss",
        "display_name": inspected.get("display_name") or candidate.get("display_name") or "",
        "visible_experience_summary": detail_text,
        "source_page": inspected.get("source_page") or candidate.get("source_page") or "UNKNOWN",
    }
    if inspected.get("contract_status"):
        fields["contract_status"] = inspected.get("contract_status")
    if inspected.get("contract_version"):
        fields["contract_version"] = inspected.get("contract_version")
    for key in (
        "platform_candidate_id",
        "current_title",
        "expected_title",
        "location",
        "education",
        "experience_years",
        "salary_expectation",
        "age_or_age_range",
        "visible_skills",
        "activity_status",
        "captured_at",
    ):
        value = inspected.get(key, candidate.get(key))
        if value not in (None, ""):
            fields[key] = value
    return fields
