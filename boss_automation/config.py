"""Configuration loading and validation for the recruiter workflow."""

from dataclasses import asdict, dataclass, field
import json
from pathlib import Path
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse


DEFAULT_GREETING = "你好，能看一下简历吗亲"
DEFAULT_RESUME_REQUEST = "方便交换一下简历吗？"
DEFAULT_FOLLOW_UP = "简历通过后会再来联系的亲"

ALLOWED_SYSTEM_FILTERS = {
    "education": "院校",
    "activity": "活跃度[单选]",
    "recent_viewed": "近期没有看过",
    "resume_exchange": "是否与同事交换简历",
    "major": "专业",
    "job_hopping": "跳槽频率[单选]",
    "experience": "经验要求",
}
BLOCKED_SYSTEM_FILTERS = {"age", "gender", "民族", "性别", "年龄"}


class ConfigError(ValueError):
    """Raised when a local configuration is unsafe or incomplete."""


@dataclass
class JobSearchConfig:
    query: str = "后端"
    city: str = ""
    system_filter_note: str = ""


@dataclass
class LimitsConfig:
    max_greetings_per_run: int = 10
    max_resume_requests_per_run: int = 10
    max_downloads_per_run: int = 10
    cooldown_seconds: int = 3


@dataclass
class BrowserConfig:
    headless: bool = False
    user_data_dir: str = "runtime/browser-profile"
    connection_mode: str = "managed"
    cdp_endpoint: str = "http://127.0.0.1:9222"


@dataclass
class StorageConfig:
    state_file: str = "runtime/state.json"
    download_dir: str = "runtime/resumes"
    log_file: str = "runtime/automation.log"
    m1_screening_db: str = "runtime/m1_screening.sqlite3"


@dataclass
class SafetyConfig:
    dry_run: bool = True
    stop_on_risk: bool = True
    require_manual_login: bool = True


@dataclass
class M1HardFiltersConfig:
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


@dataclass
class M1AIProviderConfig:
    provider: str = "unconfigured"
    model_identifier: str = "unconfigured-model"
    openai_compatible_env: Dict[str, str] = field(
        default_factory=lambda: {
            "base_url": "AI_BASE_URL",
            "api_key": "AI_API_KEY",
            "model": "AI_MODEL",
        }
    )


@dataclass
class M1ScreeningConfig:
    enabled: bool = False
    screening_policy_version: str = "m1-policy-v1"
    prompt_version: str = "m1-visible-profile-v1"
    job_key: str = "UNKNOWN"
    hard_filters: M1HardFiltersConfig = field(default_factory=M1HardFiltersConfig)
    job_requirements: Dict[str, Any] = field(default_factory=dict)
    ai_provider: M1AIProviderConfig = field(default_factory=M1AIProviderConfig)


@dataclass
class AutomationConfig:
    boss_url: str = "https://www.zhipin.com/"
    job_search: JobSearchConfig = field(default_factory=JobSearchConfig)
    system_filters: Dict[str, str] = field(default_factory=dict)
    profile_keywords: List[str] = field(default_factory=lambda: ["python", "java"])
    keyword_mode: str = "any"
    greeting_message: str = DEFAULT_GREETING
    resume_request_message: str = DEFAULT_RESUME_REQUEST
    follow_up_message: str = DEFAULT_FOLLOW_UP
    limits: LimitsConfig = field(default_factory=LimitsConfig)
    browser: BrowserConfig = field(default_factory=BrowserConfig)
    storage: StorageConfig = field(default_factory=StorageConfig)
    safety: SafetyConfig = field(default_factory=SafetyConfig)
    m1_screening: M1ScreeningConfig = field(default_factory=M1ScreeningConfig)

    def validate(self) -> None:
        self.profile_keywords = _clean_keywords(self.profile_keywords)
        if not self.profile_keywords:
            raise ConfigError("profile_keywords 不能为空")
        if self.keyword_mode not in {"any", "all"}:
            raise ConfigError("keyword_mode 必须是 any 或 all")
        for key, value in self.system_filters.items():
            if key in BLOCKED_SYSTEM_FILTERS:
                raise ConfigError("不支持使用年龄、性别或民族作为自动筛选条件")
            if key not in ALLOWED_SYSTEM_FILTERS:
                raise ConfigError("不支持的系统筛选项：%s" % key)
            if not str(value).strip():
                raise ConfigError("系统筛选项不能为空：%s" % key)
        if not self.boss_url.startswith(("https://", "http://")):
            raise ConfigError("boss_url 必须是 http(s) 地址")
        if not self.greeting_message.strip():
            raise ConfigError("greeting_message 不能为空")
        if not self.resume_request_message.strip():
            raise ConfigError("resume_request_message 不能为空")
        if not self.follow_up_message.strip():
            raise ConfigError("follow_up_message 不能为空")
        for name in (
            "max_greetings_per_run",
            "max_resume_requests_per_run",
            "max_downloads_per_run",
        ):
            if getattr(self.limits, name) < 0:
                raise ConfigError("%s 不能小于 0" % name)
        if self.limits.cooldown_seconds < 1:
            raise ConfigError("cooldown_seconds 至少为 1 秒")
        if self.browser.headless:
            raise ConfigError("为避免误操作和方便人工登录，headless 必须为 false")
        if self.browser.connection_mode not in {"managed", "existing_cdp", "extension"}:
            raise ConfigError("browser.connection_mode 必须是 managed、existing_cdp 或 extension")
        if self.browser.connection_mode == "existing_cdp":
            _validate_cdp_endpoint(self.browser.cdp_endpoint)
        if not self.safety.stop_on_risk:
            raise ConfigError("stop_on_risk=false is not allowed before M2-B")
        self._validate_m1_screening()

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)

    def _validate_m1_screening(self) -> None:
        screening = self.m1_screening
        if screening.ai_provider.provider not in {"unconfigured", "openai_compatible", "fake"}:
            raise ConfigError("m1_screening.ai_provider.provider 必须是 unconfigured、fake 或 openai_compatible")
        if not screening.ai_provider.model_identifier.strip():
            raise ConfigError("m1_screening.ai_provider.model_identifier 不能为空")
        if screening.enabled and not screening.job_key.strip():
            raise ConfigError("m1_screening.job_key 不能为空")
        if screening.enabled and screening.job_key == "UNKNOWN":
            raise ConfigError("m1_screening.job_key 必须使用项目内部稳定岗位键，不能是 UNKNOWN")
        filters = screening.hard_filters
        if filters.min_experience_years is not None and filters.min_experience_years < 0:
            raise ConfigError("m1_screening.hard_filters.min_experience_years 不能小于 0")
        if filters.max_experience_years is not None and filters.max_experience_years < 0:
            raise ConfigError("m1_screening.hard_filters.max_experience_years 不能小于 0")
        if (
            filters.min_experience_years is not None
            and filters.max_experience_years is not None
            and filters.min_experience_years > filters.max_experience_years
        ):
            raise ConfigError("m1_screening.hard_filters 工作年限范围无效")
        if (
            filters.allow_age_screening
            or filters.age_min is not None
            or filters.age_max is not None
        ):
            raise ConfigError("m1_screening.hard_filters 年龄自动筛选已冻结，不能配置")
        if (
            filters.salary_min_k is not None
            and filters.salary_max_k is not None
            and filters.salary_min_k > filters.salary_max_k
        ):
            raise ConfigError("m1_screening.hard_filters 薪资范围无效")


def _clean_keywords(raw: Any) -> List[str]:
    if not isinstance(raw, list):
        raise ConfigError("profile_keywords 必须是数组")
    result: List[str] = []
    for item in raw:
        value = str(item).strip()
        if value and value.casefold() not in {x.casefold() for x in result}:
            result.append(value)
    return result


def _clean_string_list(raw: Any) -> List[str]:
    if raw is None:
        return []
    if not isinstance(raw, list):
        raise ConfigError("M1 列表配置项必须是数组")
    result: List[str] = []
    for item in raw:
        value = str(item).strip()
        if value and value.casefold() not in {x.casefold() for x in result}:
            result.append(value)
    return result


def _optional_int(value: Any) -> Optional[int]:
    if value in (None, ""):
        return None
    if isinstance(value, bool):
        raise ConfigError("M1 数值配置项不能是布尔值")
    try:
        return int(value)
    except (TypeError, ValueError) as exc:
        raise ConfigError("M1 数值配置项必须是整数或 null") from exc


def _bool_value(value: Any, field_name: str) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        normalized = value.strip().lower()
        if normalized in {"true", "1", "yes", "y"}:
            return True
        if normalized in {"false", "0", "no", "n"}:
            return False
    raise ConfigError("%s 必须是布尔值" % field_name)


def from_dict(raw: Dict[str, Any]) -> AutomationConfig:
    job = raw.get("job_search", {}) or {}
    limits = raw.get("limits", {}) or {}
    browser = raw.get("browser", {}) or {}
    storage = raw.get("storage", {}) or {}
    safety = raw.get("safety", {}) or {}
    m1 = raw.get("m1_screening", {}) or {}
    m1_filters = m1.get("hard_filters", {}) or {}
    m1_provider = m1.get("ai_provider", {}) or {}
    m1_provider_env = m1_provider.get("openai_compatible_env", {}) or {}
    config = AutomationConfig(
        boss_url=str(raw.get("boss_url", "https://www.zhipin.com/")),
        job_search=JobSearchConfig(
            query=str(job.get("query", "后端")),
            city=str(job.get("city", "")),
            system_filter_note=str(job.get("system_filter_note", "")),
        ),
        system_filters={
            str(key): str(value)
            for key, value in (raw.get("system_filters", {}) or {}).items()
        },
        profile_keywords=raw.get("profile_keywords", ["python", "java"]),
        keyword_mode=str(raw.get("keyword_mode", "any")),
        greeting_message=str(raw.get("greeting_message", DEFAULT_GREETING)),
        resume_request_message=str(raw.get("resume_request_message", DEFAULT_RESUME_REQUEST)),
        follow_up_message=str(raw.get("follow_up_message", DEFAULT_FOLLOW_UP)),
        limits=LimitsConfig(
            max_greetings_per_run=int(limits.get("max_greetings_per_run", 10)),
            max_resume_requests_per_run=int(limits.get("max_resume_requests_per_run", 10)),
            max_downloads_per_run=int(limits.get("max_downloads_per_run", 10)),
            cooldown_seconds=int(limits.get("cooldown_seconds", 3)),
        ),
        browser=BrowserConfig(
            headless=_bool_value(browser.get("headless", False), "browser.headless"),
            user_data_dir=str(browser.get("user_data_dir", "runtime/browser-profile")),
            connection_mode=str(browser.get("connection_mode", "managed")),
            cdp_endpoint=str(browser.get("cdp_endpoint", "http://127.0.0.1:9222")),
        ),
        storage=StorageConfig(
            state_file=str(storage.get("state_file", "runtime/state.json")),
            download_dir=str(storage.get("download_dir", "runtime/resumes")),
            log_file=str(storage.get("log_file", "runtime/automation.log")),
            m1_screening_db=str(storage.get("m1_screening_db", "runtime/m1_screening.sqlite3")),
        ),
        safety=SafetyConfig(
            dry_run=_bool_value(safety.get("dry_run", True), "safety.dry_run"),
            stop_on_risk=_bool_value(safety.get("stop_on_risk", True), "safety.stop_on_risk"),
            require_manual_login=_bool_value(safety.get("require_manual_login", True), "safety.require_manual_login"),
        ),
        m1_screening=M1ScreeningConfig(
            enabled=_bool_value(m1.get("enabled", False), "m1_screening.enabled"),
            screening_policy_version=str(m1.get("screening_policy_version", "m1-policy-v1")),
            prompt_version=str(m1.get("prompt_version", "m1-visible-profile-v1")),
            job_key=str(m1.get("job_key", "UNKNOWN")),
            hard_filters=M1HardFiltersConfig(
                locations=_clean_string_list(m1_filters.get("locations", [])),
                min_education=str(m1_filters.get("min_education", "")),
                min_experience_years=_optional_int(m1_filters.get("min_experience_years")),
                max_experience_years=_optional_int(m1_filters.get("max_experience_years")),
                expected_title_keywords=_clean_string_list(m1_filters.get("expected_title_keywords", [])),
                salary_min_k=_optional_int(m1_filters.get("salary_min_k")),
                salary_max_k=_optional_int(m1_filters.get("salary_max_k")),
                age_min=_optional_int(m1_filters.get("age_min")),
                age_max=_optional_int(m1_filters.get("age_max")),
                allow_age_screening=_bool_value(
                    m1_filters.get("allow_age_screening", False),
                    "m1_screening.hard_filters.allow_age_screening",
                ),
            ),
            job_requirements=dict(m1.get("job_requirements", {}) or {}),
            ai_provider=M1AIProviderConfig(
                provider=str(m1_provider.get("provider", "unconfigured")),
                model_identifier=str(m1_provider.get("model_identifier", "unconfigured-model")),
                openai_compatible_env={
                    "base_url": str(m1_provider_env.get("base_url", "AI_BASE_URL")),
                    "api_key": str(m1_provider_env.get("api_key", "AI_API_KEY")),
                    "model": str(m1_provider_env.get("model", "AI_MODEL")),
                },
            ),
        ),
    )
    config.validate()
    return config


def load_config(path: Path) -> AutomationConfig:
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError as exc:
        raise ConfigError("找不到配置文件：%s；请先运行 configure" % path) from exc
    except json.JSONDecodeError as exc:
        raise ConfigError("配置文件不是有效 JSON：%s" % exc) from exc
    if not isinstance(raw, dict):
        raise ConfigError("配置根节点必须是对象")
    return from_dict(raw)


def save_config(config: AutomationConfig, path: Path) -> None:
    config.validate()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(config.to_dict(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def _validate_cdp_endpoint(value: str) -> None:
    try:
        parsed = urlparse(value)
        port = parsed.port
    except ValueError as exc:
        raise ConfigError("browser.cdp_endpoint 端口无效") from exc
    if parsed.scheme not in {"http", "https"}:
        raise ConfigError("browser.cdp_endpoint 必须使用 http(s)")
    if parsed.hostname not in {"127.0.0.1", "localhost", "::1"}:
        raise ConfigError("browser.cdp_endpoint 只允许连接本机调试地址")
    if port is None or not 1 <= port <= 65535:
        raise ConfigError("browser.cdp_endpoint 必须包含有效端口")
    if parsed.username or parsed.password or parsed.path not in {"", "/"} or parsed.query or parsed.fragment:
        raise ConfigError("browser.cdp_endpoint 不得包含账号、路径、查询参数或片段")


def resolve_path(base_dir: Path, value: str) -> Path:
    path = Path(value)
    return path if path.is_absolute() else base_dir / path
