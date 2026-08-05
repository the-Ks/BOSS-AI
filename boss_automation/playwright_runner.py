"""Playwright adapter for the BOSS recommendation and conversation workflow.

The selectors are deliberately centralized and conservative. If the visible page
does not match the expected controls, the runner stops instead of guessing.
"""

from dataclasses import dataclass
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import time
from typing import Any, Optional

from .config import AutomationConfig, resolve_path
from .keywords import match_keywords
from .risk import detect_risk
from .state import CandidateRecord, CandidateStage, StateStore


class RunnerError(RuntimeError):
    """Base error for a safely stopped run."""


class RiskControlStop(RunnerError):
    """The page showed a platform risk-control signal."""


class PageContractError(RunnerError):
    """The page did not expose an unambiguous control or detail panel."""


@dataclass
class RunStats:
    inspected: int = 0
    keyword_matches: int = 0
    greetings_sent: int = 0
    resume_requests_sent: int = 0
    downloads: int = 0
    follow_ups_sent: int = 0


class PlaywrightRunner:
    GREETING_RE = re.compile(r"^打招呼$")
    RESUME_REQUEST_RE = re.compile(r"申请简历|交换简历|请求简历|索要简历")
    DOWNLOAD_RE = re.compile(r"下载简历|查看简历|简历已同意|同意交换")
    SEND_RE = re.compile(r"^发送$|^确定$|发送消息")

    def __init__(self, config: AutomationConfig, project_dir: Path):
        self.config = config
        self.project_dir = project_dir
        self.state = StateStore(resolve_path(project_dir, config.storage.state_file))
        self.download_dir = resolve_path(project_dir, config.storage.download_dir)
        self.download_dir.mkdir(parents=True, exist_ok=True)

    def run(self, phase: str) -> RunStats:
        if phase not in {"greet", "poll"}:
            raise ValueError("phase 必须是 greet 或 poll")
        try:
            return self._run_browser(phase)
        except (RiskControlStop, PageContractError) as exc:
            self._write_stop_report(str(exc), phase)
            print("已停止：%s" % exc)
            return RunStats()

    def _run_browser(self, phase: str) -> RunStats:
        try:
            from playwright.sync_api import sync_playwright
        except ImportError as exc:
            raise RunnerError(
                "未安装 Playwright。请先执行：python -m pip install -e . && python -m playwright install chromium"
            ) from exc

        profile_dir = resolve_path(self.project_dir, self.config.browser.user_data_dir)
        profile_dir.mkdir(parents=True, exist_ok=True)
        stats = RunStats()
        with sync_playwright() as playwright:
            context = playwright.chromium.launch_persistent_context(
                user_data_dir=str(profile_dir),
                headless=False,
                accept_downloads=True,
            )
            try:
                page = context.pages[0] if context.pages else context.new_page()
                page.goto(self.config.boss_url, wait_until="domcontentloaded", timeout=30000)
                self._check_risk(page)
                if self.config.safety.require_manual_login:
                    input("请在打开的浏览器中完成 BOSS 登录并进入目标页面，完成后按回车继续：")
                self._check_risk(page)
                if phase == "greet":
                    input(
                        "请在 BOSS 页面应用系统初筛：岗位=%s，城市=%s；确认已进入推荐/最新牛人列表后按回车："
                        % (self.config.job_search.query, self.config.job_search.city or "不限")
                    )
                    return self._greet_phase(page, stats)
                return self._poll_phase(page, stats)
            finally:
                context.close()

    def _greet_phase(self, page: Any, stats: RunStats) -> RunStats:
        buttons = self._greeting_buttons(page)
        if buttons.count() == 0:
            raise PageContractError("当前页面没有找到可确认的“打招呼”按钮，请确认已进入推荐牛人列表")
        limit = self.config.limits.max_greetings_per_run
        for index in range(min(buttons.count(), limit)):
            buttons = self._greeting_buttons(page)
            if index >= buttons.count():
                break
            button = buttons.nth(index)
            if not button.is_visible():
                continue
            card = self._candidate_card(button)
            card_text = self._text(card)
            candidate_id = self._candidate_id(card, card_text)
            display_name = self._display_name(card_text)
            record = self.state.get_or_create(candidate_id, display_name)
            if record.stage != CandidateStage.DISCOVERED:
                continue
            stats.inspected += 1
            card.click(timeout=5000)
            detail_text = self._detail_text(page)
            self._check_risk(page, include_body=False)
            result = match_keywords(
                detail_text,
                self.config.profile_keywords,
                self.config.keyword_mode,
            )
            record.matched_keywords = result.matched
            self.state.save()
            if not result.passed:
                print("跳过候选人 %s：详情未匹配关键词" % candidate_id[:12])
                self._close_detail(page)
                continue
            stats.keyword_matches += 1
            if self.config.safety.dry_run:
                print("演练匹配候选人 %s：%s" % (candidate_id[:12], ", ".join(result.matched)))
            else:
                self._send_greeting(page)
                self.state.transition(
                    candidate_id,
                    CandidateStage.GREETING_SENT,
                    display_name=display_name,
                    matched_keywords=result.matched,
                )
                self.state.save()
                stats.greetings_sent += 1
                print("已发送打招呼给候选人 %s" % candidate_id[:12])
                time.sleep(self.config.limits.cooldown_seconds)
            self._close_detail(page)
        return stats

    def _poll_phase(self, page: Any, stats: RunStats) -> RunStats:
        print("请把浏览器切换到 BOSS 的沟通/聊天列表，确认后按回车继续。")
        input()
        self._check_risk(page)
        records = (
            self.state.by_stage(CandidateStage.GREETING_SENT)
            + self.state.by_stage(CandidateStage.REPLIED)
            + self.state.by_stage(CandidateStage.RESUME_REQUESTED)
            + self.state.by_stage(CandidateStage.RESUME_DOWNLOADED)
        )
        if not records:
            print("没有等待回复或等待简历的候选人。")
            return stats
        for record in records:
            if not record.display_name:
                continue
            candidate = page.get_by_text(record.display_name, exact=True).first
            if candidate.count() == 0 or not candidate.is_visible():
                continue
            candidate.click(timeout=5000)
            self._detail_text(page)
            self._check_risk(page, include_body=False)
            if record.stage in {CandidateStage.GREETING_SENT, CandidateStage.REPLIED}:
                request_button = self._visible_action_button(page, self.RESUME_REQUEST_RE)
                if request_button is None:
                    self._close_detail(page)
                    continue
                if stats.resume_requests_sent >= self.config.limits.max_resume_requests_per_run:
                    self._close_detail(page)
                    break
                if self.config.safety.dry_run:
                    print("演练申请简历：候选人 %s 已出现可交换简历控件" % record.candidate_id[:12])
                else:
                    if record.stage == CandidateStage.GREETING_SENT:
                        self.state.transition(record.candidate_id, CandidateStage.REPLIED)
                        self.state.save()
                    self._send_action_message(page, request_button, self.config.resume_request_message)
                    self.state.transition(record.candidate_id, CandidateStage.RESUME_REQUESTED)
                    self.state.save()
                    stats.resume_requests_sent += 1
                    time.sleep(self.config.limits.cooldown_seconds)
            elif record.stage == CandidateStage.RESUME_REQUESTED:
                download_button = self._visible_action_button(page, self.DOWNLOAD_RE)
                if download_button is None:
                    self._close_detail(page)
                    continue
                if stats.downloads >= self.config.limits.max_downloads_per_run:
                    self._close_detail(page)
                    break
                if self.config.safety.dry_run:
                    print("演练发现可下载简历：候选人 %s" % record.candidate_id[:12])
                else:
                    resume_path = self._download_resume(page, download_button, record)
                    self.state.transition(record.candidate_id, CandidateStage.RESUME_ACCEPTED)
                    self.state.transition(
                        record.candidate_id,
                        CandidateStage.RESUME_DOWNLOADED,
                        resume_path=str(resume_path),
                    )
                    self.state.save()
                    stats.downloads += 1
                    self._send_follow_up(page)
                    self.state.transition(record.candidate_id, CandidateStage.FOLLOW_UP_SENT)
                    self.state.save()
                    stats.follow_ups_sent += 1
            elif record.stage == CandidateStage.RESUME_DOWNLOADED:
                if self.config.safety.dry_run:
                    print("演练发送下载后的后续消息：候选人 %s" % record.candidate_id[:12])
                else:
                    self._send_follow_up(page)
                    self.state.transition(record.candidate_id, CandidateStage.FOLLOW_UP_SENT)
                    self.state.save()
                    stats.follow_ups_sent += 1
            self._close_detail(page)
        return stats

    def _greeting_buttons(self, page: Any) -> Any:
        return page.locator("button:visible").filter(has_text=self.GREETING_RE)

    def _candidate_card(self, button: Any) -> Any:
        ancestor = button.locator("xpath=..")
        for _ in range(8):
            text = self._text(ancestor)
            if 60 <= len(text) <= 2500 and re.search(r"期望|优势|工作|经历|年|本科|大专", text):
                return ancestor
            ancestor = ancestor.locator("xpath=..")
        raise PageContractError("找不到“打招呼”按钮对应的候选人卡片")

    def _detail_text(self, page: Any) -> str:
        selectors = (
            '[role="dialog"]:visible',
            '[aria-modal="true"]:visible',
            '[class*="drawer"]:visible',
            '[class*="modal"]:visible',
            '[class*="dialog"]:visible',
            '[class*="detail"]:visible',
            '[class*="resume"]:visible',
        )
        for selector in selectors:
            regions = page.locator(selector)
            for index in range(regions.count()):
                region = regions.nth(index)
                text = self._text(region)
                if len(text) >= 80 and self._has_detail_action(region):
                    return text
        raise PageContractError("已点击候选人，但没有找到明确的详情弹窗区域")

    def _has_detail_action(self, region: Any) -> bool:
        actions = (
            self.GREETING_RE,
            self.RESUME_REQUEST_RE,
            self.DOWNLOAD_RE,
        )
        for pattern in actions:
            if region.locator("button:visible").filter(has_text=pattern).count():
                return True
        return False

    def _visible_action_button(self, page: Any, pattern: re.Pattern) -> Optional[Any]:
        buttons = page.locator("button:visible").filter(has_text=pattern)
        for index in range(buttons.count() - 1, -1, -1):
            button = buttons.nth(index)
            if button.is_visible():
                return button
        return None

    def _send_greeting(self, page: Any) -> None:
        button = self._visible_action_button(page, self.GREETING_RE)
        if button is None:
            raise PageContractError("详情弹窗中没有明确的“打招呼”按钮")
        button.click(timeout=5000)
        self._check_risk(page, include_body=False)
        self._fill_and_send(page, self.config.greeting_message)

    def _send_action_message(self, page: Any, action_button: Any, message: str) -> None:
        action_button.click(timeout=5000)
        self._check_risk(page, include_body=False)
        textboxes = page.locator('textarea:visible, input[type="text"]:visible, [contenteditable="true"]:visible')
        if textboxes.count() == 0:
            # Some BOSS controls are a direct one-click request. The request button itself
            # is the platform action; no extra text is sent in that variant.
            return
        self._fill_and_send(page, message)

    def _fill_and_send(self, page: Any, message: str) -> None:
        textboxes = page.locator('textarea:visible, input[type="text"]:visible, [contenteditable="true"]:visible')
        if textboxes.count() == 0:
            raise PageContractError("动作后没有找到可填写消息的输入框")
        textbox = textboxes.last
        textbox.fill(message)
        send_button = self._visible_action_button(page, self.SEND_RE)
        if send_button is None:
            raise PageContractError("消息输入框存在，但没有找到明确的“发送/确定”按钮")
        send_button.click(timeout=5000)

    def _send_follow_up(self, page: Any) -> None:
        self._fill_and_send(page, self.config.follow_up_message)

    def _download_resume(self, page: Any, button: Any, record: CandidateRecord) -> Path:
        try:
            with page.expect_download(timeout=10000) as download_info:
                button.click(timeout=5000)
            download = download_info.value
            self._check_risk(page, include_body=False)
        except Exception as exc:
            raise PageContractError("出现下载简历控件，但未捕获到实际下载；已停止") from exc
        suggested = Path(download.suggested_filename or "resume.pdf").name
        safe_name = re.sub(r"[^0-9A-Za-z一-龥._-]+", "_", suggested).strip("._") or "resume.pdf"
        target = self.download_dir / (record.candidate_id[:12] + "-" + safe_name)
        download.save_as(str(target))
        return target

    def _close_detail(self, page: Any) -> None:
        close_buttons = page.locator('[aria-label="关闭"]:visible, button:visible').filter(has_text=re.compile(r"关闭|×|取消"))
        if close_buttons.count():
            close_buttons.last.click(timeout=2000)
            return
        page.keyboard.press("Escape")

    def _check_risk(self, page: Any, include_body: bool = True) -> None:
        texts = []
        if include_body:
            texts.append(self._text(page.locator("body")))
        for selector in (
            '[role="alert"]:visible',
            '[role="alertdialog"]:visible',
            '[class*="toast"]:visible',
            '[class*="captcha"]:visible',
            '[class*="verify"]:visible',
            'iframe[title*="验证"]:visible',
        ):
            regions = page.locator(selector)
            for index in range(regions.count()):
                texts.append(self._text(regions.nth(index)))
        text = "\n".join(texts)
        reason = detect_risk(text)
        if reason and self.config.safety.stop_on_risk:
            raise RiskControlStop("检测到 BOSS 风控信号：%s" % reason)

    @staticmethod
    def _text(locator: Any) -> str:
        try:
            return locator.inner_text(timeout=2000).strip()
        except Exception:
            return ""

    @staticmethod
    def _candidate_id(card: Any, text: str) -> str:
        data_id = card.get_attribute("data-id")
        if data_id:
            return data_id
        digest = hashlib.sha256(" ".join(text.split()).encode("utf-8")).hexdigest()
        return "card-" + digest[:20]

    @staticmethod
    def _display_name(text: str) -> str:
        for line in text.splitlines():
            value = line.strip()
            if value and len(value) <= 30 and not re.search(r"在线|刚刚|年|本科|大专|期望|优势", value):
                return value
        return ""

    def _write_stop_report(self, reason: str, phase: str) -> None:
        report_path = self.project_dir / "runtime" / "stop_report.json"
        report_path.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            "stopped_at": datetime.now(timezone.utc).isoformat(),
            "phase": phase,
            "reason": reason,
            "action": "已停止，等待用户决定是否继续",
        }
        report_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
