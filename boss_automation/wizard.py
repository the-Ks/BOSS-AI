"""Interactive local configuration wizard."""

from pathlib import Path
from typing import Callable, List

from .config import (
    AutomationConfig,
    ConfigError,
    DEFAULT_FOLLOW_UP,
    DEFAULT_GREETING,
    DEFAULT_RESUME_REQUEST,
    JobSearchConfig,
    LimitsConfig,
    save_config,
)


def _ask(prompt: str, default: str = "", input_fn: Callable[[str], str] = input) -> str:
    suffix = " [%s]" % default if default else ""
    value = input_fn(prompt + suffix + ": ").strip()
    return value or default


def _ask_int(prompt: str, default: int, input_fn: Callable[[str], str]) -> int:
    raw = _ask(prompt, str(default), input_fn)
    try:
        return int(raw)
    except ValueError as exc:
        raise ConfigError("请输入整数：%s" % prompt) from exc


def _ask_yes_no(prompt: str, default: bool, input_fn: Callable[[str], str]) -> bool:
    default_text = "Y" if default else "N"
    value = _ask(prompt + " (Y/N)", default_text, input_fn).casefold()
    if value in {"y", "yes", "是"}:
        return True
    if value in {"n", "no", "否"}:
        return False
    raise ConfigError("请输入 Y 或 N：%s" % prompt)


def run_wizard(output_path: Path, input_fn: Callable[[str], str] = input) -> AutomationConfig:
    print("BOSS 直聘自动化配置向导")
    print("登录后由程序自动设置 BOSS 的岗位、城市和系统筛选，再读取详情弹窗做工作关键词匹配。")
    query = _ask("招聘岗位/搜索词", "后端", input_fn)
    city = _ask("城市（可留空）", "", input_fn)
    system_filters = {
        "education": _ask("院校筛选", "不限", input_fn),
        "activity": _ask("活跃度筛选", "不限", input_fn),
        "recent_viewed": _ask("近期没有看过", "不限", input_fn),
        "resume_exchange": _ask("是否与同事交换简历", "不限", input_fn),
        "major": _ask("专业筛选", "不限", input_fn),
        "job_hopping": _ask("跳槽频率", "不限", input_fn),
        "experience": _ask("经验要求", "不限", input_fn),
    }
    raw_keywords = _ask("详情关键词（逗号分隔，例如 python,java）", "python,java", input_fn)
    keywords: List[str] = [item.strip() for item in raw_keywords.replace("，", ",").split(",") if item.strip()]
    mode = _ask("匹配模式 any=任意一个，all=全部", "any", input_fn).casefold()
    greeting = _ask("打招呼信息", DEFAULT_GREETING, input_fn)
    resume_request = _ask("申请简历信息", DEFAULT_RESUME_REQUEST, input_fn)
    follow_up = _ask("下载简历后的信息", DEFAULT_FOLLOW_UP, input_fn)
    max_greetings = _ask_int("本次最多打招呼人数", 10, input_fn)
    max_requests = _ask_int("本次最多申请简历人数", 10, input_fn)
    max_downloads = _ask_int("本次最多下载简历人数", 10, input_fn)
    cooldown = _ask_int("每次动作间隔秒数", 3, input_fn)
    dry_run = _ask_yes_no("是否先使用演练模式（不发送）", True, input_fn)

    config = AutomationConfig(job_search=JobSearchConfig(query=query, city=city))
    config.system_filters = system_filters
    config.profile_keywords = keywords
    config.keyword_mode = mode
    config.greeting_message = greeting
    config.resume_request_message = resume_request
    config.follow_up_message = follow_up
    config.limits = LimitsConfig(
        max_greetings_per_run=max_greetings,
        max_resume_requests_per_run=max_requests,
        max_downloads_per_run=max_downloads,
        cooldown_seconds=cooldown,
    )
    config.safety.dry_run = dry_run
    config.validate()
    save_config(config, output_path)
    print("配置已保存：%s" % output_path)
    return config
