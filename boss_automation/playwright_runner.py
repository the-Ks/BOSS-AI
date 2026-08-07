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
from threading import Event
from typing import Any, Callable, Optional
from urllib.parse import urlparse

from .authorization import require_real_send_authorized
from .config import ALLOWED_SYSTEM_FILTERS, AutomationConfig, resolve_path
from .keywords import match_keywords
from .risk import detect_risk
from .state import CandidateRecord, CandidateStage, StateStore


class RunnerError(RuntimeError):
    """Base error for a safely stopped run."""


class RiskControlStop(RunnerError):
    """The page showed a platform risk-control signal."""


class PageContractError(RunnerError):
    """The page did not expose an unambiguous control or detail panel."""


class StopRequested(RunnerError):
    """The local operator requested a safe stop."""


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

    def __init__(
        self,
        config: AutomationConfig,
        project_dir: Path,
        *,
        wait_for_login: Optional[Callable[[], None]] = None,
        wait_for_poll: Optional[Callable[[], None]] = None,
        stop_event: Optional[Event] = None,
        on_event: Optional[Callable[[str, str], None]] = None,
    ):
        self.config = config
        self.project_dir = project_dir
        self.wait_for_login = wait_for_login
        self.wait_for_poll = wait_for_poll
        self.stop_event = stop_event
        self.on_event = on_event
        self.state = StateStore(resolve_path(project_dir, config.storage.state_file))
        self.download_dir = resolve_path(project_dir, config.storage.download_dir)
        self.download_dir.mkdir(parents=True, exist_ok=True)

    def run(self, phase: str) -> RunStats:
        if phase not in {"greet", "poll"}:
            raise ValueError("phase 必须是 greet 或 poll")
        if not self.config.safety.dry_run:
            require_real_send_authorized(phase=phase)
        try:
            return self._run_browser(phase)
        except StopRequested as exc:
            self._write_stop_report(str(exc), phase)
            self._emit("stopped", str(exc))
            print("已停止：%s" % exc)
            return RunStats()
        except (RiskControlStop, PageContractError) as exc:
            self._write_stop_report(str(exc), phase)
            self._emit("risk_stopped", str(exc))
            print("已停止：%s" % exc)
            return RunStats()
        else:
            self._emit("completed", "任务完成")

    def _run_browser(self, phase: str) -> RunStats:
        try:
            from playwright.sync_api import sync_playwright
        except ImportError as exc:
            raise RunnerError(
                "未安装 Playwright。请先执行：python -m pip install -e . && python -m playwright install chromium"
            ) from exc

        stats = RunStats()
        with sync_playwright() as playwright:
            if self.config.browser.connection_mode == "existing_cdp":
                browser = self._connect_existing_browser(playwright)
                page = self._select_boss_page(browser)
                self._emit("browser_connected", "已连接现有浏览器并选中 BOSS 标签页")
                return self._run_page(page, phase, stats)

            profile_dir = resolve_path(self.project_dir, self.config.browser.user_data_dir)
            profile_dir.mkdir(parents=True, exist_ok=True)
            context = playwright.chromium.launch_persistent_context(
                user_data_dir=str(profile_dir),
                headless=False,
                accept_downloads=True,
            )
            try:
                page = context.pages[0] if context.pages else context.new_page()
                self._emit("browser_opened", "浏览器已打开")
                page.goto(self.config.boss_url, wait_until="domcontentloaded", timeout=30000)
                return self._run_page(page, phase, stats)
            finally:
                context.close()

    def _run_page(self, page: Any, phase: str, stats: RunStats) -> RunStats:
        self._check_risk(page)
        self._wait_for_login()
        self._check_risk(page)
        if phase == "greet":
            self._emit("applying_filters", "正在自动设置岗位、城市和系统筛选")
            self._prepare_recommendation_page(page)
            self._emit("filters_applied", "系统筛选已提交，正在等待候选人列表")
            return self._greet_phase(page, stats)
        self._emit("waiting_poll_page", "等待进入沟通列表")
        return self._poll_phase(page, stats)

    def _connect_existing_browser(self, playwright: Any) -> Any:
        try:
            return playwright.chromium.connect_over_cdp(self.config.browser.cdp_endpoint)
        except Exception as exc:
            raise PageContractError(
                "无法连接已打开浏览器。请确认浏览器以本机 CDP 端口启动，且地址为 %s"
                % self.config.browser.cdp_endpoint
            ) from exc

    def _select_boss_page(self, browser: Any) -> Any:
        pages = []
        for context in browser.contexts:
            pages.extend(context.pages)
        matching = [page for page in pages if self._is_boss_page(page)]
        if not matching:
            raise PageContractError(
                "已连接浏览器，但没有找到 BOSS 直聘标签页；请先打开 %s"
                % self.config.boss_url
            )
        if len(matching) > 1:
            raise PageContractError(
                "已连接浏览器，但检测到多个 BOSS 直聘标签页；请只保留一个后重试"
            )
        return matching[0]

    def _is_boss_page(self, page: Any) -> bool:
        try:
            page_host = self._without_www(urlparse(page.url).hostname or "")
            boss_host = self._without_www(urlparse(self.config.boss_url).hostname or "")
        except Exception:
            return False
        return bool(page_host and boss_host and (page_host == boss_host or page_host.endswith("." + boss_host)))

    @staticmethod
    def _without_www(host: str) -> str:
        host = host.lower()
        return host[4:] if host.startswith("www.") else host

    def _wait_for_login(self) -> None:
        if not self.config.safety.require_manual_login:
            return
        self._emit("waiting_login", "请在浏览器中完成 BOSS 登录")
        if self.wait_for_login is not None:
            self.wait_for_login()
        else:
            input("请在打开的浏览器中完成 BOSS 登录，完成后按回车让程序接管：")
        self._check_stopped()
        self._emit("login_confirmed", "登录确认，程序开始接管")

    def _wait_for_poll(self) -> None:
        if self.wait_for_poll is not None:
            self.wait_for_poll()
        else:
            input("请切换到 BOSS 沟通/聊天列表，完成后按回车继续：")
        self._check_stopped()

    def _emit(self, event: str, message: str = "") -> None:
        if self.on_event is not None:
            self.on_event(event, message)

    def _check_stopped(self) -> None:
        if self.stop_event is not None and self.stop_event.is_set():
            raise StopRequested("用户已停止任务")

    def _prepare_recommendation_page(self, page: Any) -> None:
        """Set the search scope and platform filters without user clicks."""
        self._check_stopped()
        self._set_search_scope(page)
        self._open_filter_panel(page)
        for key, value in self.config.system_filters.items():
            if value.strip() and value.strip() != "不限":
                self._set_filter_option(page, ALLOWED_SYSTEM_FILTERS[key], value)
        self._submit_filter_panel(page)
        self._wait_for_recommendations(page)

    def _set_search_scope(self, page: Any) -> None:
        if self.config.job_search.query.strip():
            self._set_scope_control(page, self.config.job_search.query.strip(), 0, "岗位/搜索词")
        if self.config.job_search.city.strip():
            self._set_scope_control(page, self.config.job_search.city.strip(), 1, "城市")

    def _set_scope_control(self, page: Any, value: str, index: int, label: str) -> None:
        controls = page.locator(
            '[role="combobox"]:visible, [aria-haspopup="listbox"]:visible, button:visible'
        )
        candidates = []
        for position in range(controls.count()):
            control = controls.nth(position)
            text = self._text(control)
            placeholder = control.get_attribute("placeholder") or ""
            aria_label = control.get_attribute("aria-label") or ""
            if label.startswith("岗位") and re.search(r"职位|岗位|搜索|关键词", text + placeholder + aria_label):
                candidates.append(control)
            elif label == "城市" and re.search(r"城市|地区", text + placeholder + aria_label):
                candidates.append(control)
        if not candidates and index < controls.count():
            candidates = [controls.nth(index)]
        if len(candidates) != 1:
            raise PageContractError("无法唯一定位 BOSS 的%s控件，已停止避免误选" % label)
        control = candidates[0]
        control.click(timeout=5000)
        inputs = page.locator('input:visible')
        if inputs.count():
            editor = inputs.last
            editor.fill(value)
            editor.press("Enter")
        else:
            option = self._find_visible_option(page, value)
            if option is None:
                raise PageContractError("打开%s控件后没有找到选项：%s" % (label, value))
            option.click(timeout=5000)
        page.wait_for_timeout(500)

    def _open_filter_panel(self, page: Any) -> None:
        controls = page.locator('button:visible, [role="button"]:visible').filter(
            has_text=re.compile(r"^筛选$")
        )
        if controls.count() != 1:
            raise PageContractError("无法唯一定位 BOSS 的“筛选”按钮，已停止避免误操作")
        controls.click(timeout=5000)
        page.wait_for_timeout(300)
        if not self._visible_text_exists(page, re.compile(r"筛选条件|确定|应用")):
            raise PageContractError("点击“筛选”后没有出现筛选面板")

    def _set_filter_option(self, page: Any, label: str, value: str) -> None:
        labels = page.get_by_text(label, exact=True)
        for position in range(labels.count()):
            label_node = labels.nth(position)
            if not label_node.is_visible():
                continue
            row = label_node.locator("xpath=..")
            for _ in range(5):
                option = row.get_by_text(value, exact=True)
                if option.count() and option.last.is_visible():
                    option.last.click(timeout=5000)
                    return
                row = row.locator("xpath=..")
        raise PageContractError("筛选面板中找不到“%s=%s”，已停止避免设置错误条件" % (label, value))

    def _submit_filter_panel(self, page: Any) -> None:
        confirm = page.locator('button:visible, [role="button"]:visible').filter(
            has_text=re.compile(r"^确定$")
        )
        apply = page.locator('button:visible, [role="button"]:visible').filter(
            has_text=re.compile(r"^应用$")
        )
        target = confirm.last if confirm.count() else apply.last if apply.count() else None
        if target is None:
            raise PageContractError("筛选面板中没有找到“确定/应用”按钮")
        target.click(timeout=5000)

    def _wait_for_recommendations(self, page: Any) -> None:
        for _ in range(20):
            self._check_stopped()
            self._check_risk(page)
            if self._greeting_buttons(page).count():
                return
            page.wait_for_timeout(500)
        raise PageContractError("系统筛选完成后没有出现候选人列表或“打招呼”按钮")

    def _find_visible_option(self, page: Any, value: str) -> Optional[Any]:
        pattern = re.compile(re.escape(value), re.IGNORECASE)
        for selector in ('[role="option"]:visible', '[role="menuitem"]:visible', 'li:visible'):
            options = page.locator(selector).filter(has_text=pattern)
            if options.count():
                return options.last
        options = page.get_by_text(pattern)
        for position in range(options.count() - 1, -1, -1):
            if options.nth(position).is_visible():
                return options.nth(position)
        return None

    def _visible_text_exists(self, page: Any, pattern: re.Pattern) -> bool:
        matches = page.get_by_text(pattern)
        for position in range(matches.count()):
            if matches.nth(position).is_visible():
                return True
        return False

    def _greet_phase(self, page: Any, stats: RunStats) -> RunStats:
        buttons = self._greeting_buttons(page)
        if buttons.count() == 0:
            raise PageContractError("当前页面没有找到可确认的“打招呼”按钮，请确认已进入推荐牛人列表")
        limit = self.config.limits.max_greetings_per_run
        for index in range(min(buttons.count(), limit)):
            self._check_stopped()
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
            self._emit("candidate_inspected", "已打开候选人详情")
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
            self._emit("keyword_match", "候选人详情命中关键词")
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
                self._emit("greeting_sent", "已发送打招呼")
                print("已发送打招呼给候选人 %s" % candidate_id[:12])
                time.sleep(self.config.limits.cooldown_seconds)
            self._close_detail(page)
        return stats

    def _poll_phase(self, page: Any, stats: RunStats) -> RunStats:
        self._wait_for_poll()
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
            self._check_stopped()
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
                    self._emit("resume_request_sent", "已申请交换简历")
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
                    self._emit("resume_downloaded", "已下载简历")
                    self._send_follow_up(page)
                    self.state.transition(record.candidate_id, CandidateStage.FOLLOW_UP_SENT)
                    self.state.save()
                    stats.follow_ups_sent += 1
                    self._emit("follow_up_sent", "已发送下载后的后续消息")
            elif record.stage == CandidateStage.RESUME_DOWNLOADED:
                if self.config.safety.dry_run:
                    print("演练发送下载后的后续消息：候选人 %s" % record.candidate_id[:12])
                else:
                    self._send_follow_up(page)
                    self.state.transition(record.candidate_id, CandidateStage.FOLLOW_UP_SENT)
                    self.state.save()
                    stats.follow_ups_sent += 1
                    self._emit("follow_up_sent", "已发送下载后的后续消息")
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
        require_real_send_authorized(phase="greet")
        button = self._visible_action_button(page, self.GREETING_RE)
        if button is None:
            raise PageContractError("详情弹窗中没有明确的“打招呼”按钮")
        button.click(timeout=5000)
        self._check_risk(page, include_body=False)
        self._fill_and_send(page, self.config.greeting_message)

    def _send_action_message(self, page: Any, action_button: Any, message: str) -> None:
        require_real_send_authorized(phase="poll")
        action_button.click(timeout=5000)
        self._check_risk(page, include_body=False)
        textboxes = page.locator('textarea:visible, input[type="text"]:visible, [contenteditable="true"]:visible')
        if textboxes.count() == 0:
            # Some BOSS controls are a direct one-click request. The request button itself
            # is the platform action; no extra text is sent in that variant.
            return
        self._fill_and_send(page, message)

    def _fill_and_send(self, page: Any, message: str) -> None:
        require_real_send_authorized(phase="message")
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
        require_real_send_authorized(phase="poll")
        self._fill_and_send(page, self.config.follow_up_message)

    def _download_resume(self, page: Any, button: Any, record: CandidateRecord) -> Path:
        require_real_send_authorized(phase="poll")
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
