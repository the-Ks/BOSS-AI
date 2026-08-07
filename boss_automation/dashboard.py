"""Local-only dashboard and task controller for the BOSS workflow."""

from collections import deque
from datetime import datetime, timezone
import json
from pathlib import Path
import secrets
from threading import Condition, Event, RLock, Thread
import time
from typing import Any, Dict, Optional
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from .authorization import REAL_SEND_NOT_AUTHORIZED_M2B
from .config import AutomationConfig, ConfigError, from_dict, load_config, resolve_path, save_config
from .extension_protocol import screen_extension_request
from .extension_runner import ExtensionRunner
from .playwright_runner import PageContractError, PlaywrightRunner, RunStats


class DashboardError(ValueError):
    """Raised for an invalid local dashboard operation."""


def _timestamp() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


class AutomationManager:
    """Thread-safe bridge between HTTP actions and the Playwright runner."""

    def __init__(self, project_dir: Path, config_path: Path):
        self.project_dir = project_dir
        self.config_path = resolve_path(project_dir, str(config_path))
        self._lock = RLock()
        self._thread: Optional[Thread] = None
        self._login_event = Event()
        self._poll_event = Event()
        self._stop_event = Event()
        self._logs = deque(maxlen=200)
        self._raw_config: Dict[str, Any] = {}
        self._config = self._load_or_default()
        self._status = "idle"
        self._phase = ""
        self._step = "等待开始"
        self._error = ""
        self._started_at = ""
        self._finished_at = ""
        self._stats = RunStats()
        self._runtime_dry_run = True
        self._extension = {
            "tab_id": None,
            "window_id": None,
            "host": "",
            "last_seen": "",
        }
        self._extension_last_seen = 0.0
        self._extension_condition = Condition(self._lock)
        self._extension_commands = deque()
        self._extension_inflight = None
        self._extension_results = {}
        self._extension_command_number = 0
        self._extension_direct_running = False
        self._extension_stop_requested = False
        self.csrf_token = secrets.token_urlsafe(32)

    def _load_or_default(self) -> AutomationConfig:
        if self.config_path.exists():
            raw = json.loads(self.config_path.read_text(encoding="utf-8"))
            if not isinstance(raw, dict):
                raise ConfigError("配置根节点必须是对象")
        else:
            raw = AutomationConfig().to_dict()
        self._raw_config = dict(raw)
        return from_dict(raw)

    def get_config(self) -> Dict[str, Any]:
        with self._lock:
            return _deep_merge(self._raw_config, self._config.to_dict())

    def save_config(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        merged = _deep_merge(self._raw_config, payload)
        config = from_dict(merged)
        with self._lock:
            if self._is_running_locked():
                raise DashboardError("任务运行中，不能修改配置")
            raw_to_save = _deep_merge(merged, config.to_dict())
            self.config_path.parent.mkdir(parents=True, exist_ok=True)
            self.config_path.write_text(
                json.dumps(raw_to_save, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )
            self._config = config
            self._raw_config = raw_to_save
            self._log_locked("config", "配置已保存")
            return self.get_config()

    def start(self, phase: str, allow_send: bool = False) -> None:
        if phase not in {"greet", "poll"}:
            raise DashboardError("phase 必须是 greet 或 poll")
        if allow_send:
            raise DashboardError(REAL_SEND_NOT_AUTHORIZED_M2B)
        with self._lock:
            if self._is_running_locked():
                raise DashboardError("已有任务正在运行")
            config = self._load_or_default()
            if config.browser.connection_mode == "extension":
                raise DashboardError("扩展模式请在浏览器插件弹窗中点击“开始演练”")
            if phase == "greet" and not config.m1_screening.enabled:
                raise DashboardError("M1_SCREENING_REQUIRED")
            config.safety.dry_run = True
            self._runtime_dry_run = config.safety.dry_run
            self._login_event.clear()
            self._poll_event.clear()
            self._stop_event.clear()
            self._phase = phase
            self._status = "starting"
            self._step = "正在启动浏览器"
            self._error = ""
            self._started_at = _timestamp()
            self._finished_at = ""
            self._stats = RunStats()
            self._logs.clear()
            self._log_locked("start", "任务已启动（%s）" % ("真实发送" if allow_send else "演练模式"))
            self._thread = Thread(target=self._worker, args=(phase, config), daemon=True)
            self._thread.start()

    def stop(self) -> None:
        with self._lock:
            if not self._is_running_locked():
                return
            self._status = "stopping"
            self._step = "正在停止任务"
            self._log_locked("stop", "收到停止请求")
            self._stop_event.set()
            self._login_event.set()
            self._poll_event.set()
            self._extension_condition.notify_all()
            if self._extension_direct_running:
                self._extension_stop_requested = True
                return

    def confirm_login(self) -> None:
        with self._lock:
            if self._status != "waiting_login":
                raise DashboardError("当前没有等待登录确认")
            self._login_event.set()
            self._log_locked("login", "已确认登录完成")

    def confirm_poll_page(self) -> None:
        with self._lock:
            if self._status != "waiting_poll_page":
                raise DashboardError("当前没有等待沟通列表确认")
            self._poll_event.set()
            self._log_locked("poll", "已确认进入沟通列表")

    def get_status(self) -> Dict[str, Any]:
        with self._lock:
            return {
                "status": self._status,
                "phase": self._phase,
                "step": self._step,
                "error": self._error,
                "started_at": self._started_at,
                "finished_at": self._finished_at,
                "running": self._is_running_locked(),
                "dry_run": self._runtime_dry_run,
                "stats": _stats_dict(self._stats),
                "logs": list(self._logs),
                "can_confirm_login": self._status == "waiting_login",
                "can_confirm_poll": self._status == "waiting_poll_page",
                "extension": self._extension_status_locked(),
            }

    def start_extension_direct(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        with self._lock:
            if self._is_running_locked():
                raise DashboardError("已有任务正在运行")
            config = self._load_or_default()
            if config.browser.connection_mode != "extension":
                raise DashboardError("请先把浏览器模式切换为“连接当前浏览器（扩展）”")
            self._validate_extension_tab_locked(payload.get("tab_id"))
            self._extension_direct_running = True
            self._extension_stop_requested = False
            self._phase = "greet"
            self._status = "starting"
            self._step = "插件将在当前 BOSS 页面执行演练"
            self._error = ""
            self._started_at = _timestamp()
            self._finished_at = ""
            self._runtime_dry_run = True
            self._stats = RunStats()
            self._logs.clear()
            self._log_locked("start", "插件已启动页面内演练")
            return {"ok": True}

    def extension_direct_event(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        event = payload.get("event")
        message = str(payload.get("message", "")).strip()
        allowed = {
            "applying_filters",
            "filters_applied",
            "candidate_inspected",
            "candidate_skipped",
            "keyword_match",
            "greeting_preview",
            "completed",
            "risk_stopped",
            "stopped",
        }
        if event not in allowed:
            raise DashboardError("插件返回了不支持的任务事件")
        if len(message) > 500:
            raise DashboardError("插件任务事件过长")
        with self._lock:
            self._validate_extension_tab_id_locked(payload.get("tab_id"))
            if not self._extension_direct_running and event not in {"stopped", "risk_stopped"}:
                raise DashboardError("当前没有正在运行的插件演练")
            self._on_runner_event(str(event), message)
            if event in {"completed", "risk_stopped", "stopped"}:
                self._extension_direct_running = False
                self._extension_stop_requested = False
                self._finished_at = _timestamp()
                if event in {"risk_stopped", "stopped"}:
                    self._write_stop_report(message or "插件页面演练已停止", self._phase or "greet")
            return {"ok": True}

    def extension_direct_control(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        with self._lock:
            self._validate_extension_tab_id_locked(payload.get("tab_id"))
            return {"stop_requested": self._extension_stop_requested}

    def extension_dom_probe(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        data = payload.get("data")
        if not isinstance(data, dict):
            raise DashboardError("扩展未提供有效的页面控件摘要")
        encoded = json.dumps(data, ensure_ascii=False)
        if len(encoded.encode("utf-8")) > 256 * 1024:
            raise DashboardError("页面控件摘要过大，已拒绝保存")
        with self._lock:
            self._validate_extension_tab_locked(payload.get("tab_id"))
            probe_path = self.project_dir / "runtime" / "dom_probe.json"
            probe_path.parent.mkdir(parents=True, exist_ok=True)
            probe_path.write_text(
                json.dumps(
                    {
                        "saved_at": _timestamp(),
                        "tab_id": self._extension.get("tab_id"),
                        "host": self._extension.get("host"),
                        "data": data,
                    },
                    ensure_ascii=False,
                    indent=2,
                )
                + "\n",
                encoding="utf-8",
            )
            self._log_locked("dom_probe", "已保存页面控件采集摘要：runtime/dom_probe.json")
            return {"ok": True, "path": "runtime/dom_probe.json"}

    def extension_screen_candidate(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        request = payload.get("request")
        if not isinstance(request, dict):
            raise DashboardError("扩展未提供有效的 M1 dry-run 请求")
        encoded = json.dumps(request, ensure_ascii=False)
        if len(encoded.encode("utf-8")) > 64 * 1024:
            raise DashboardError("M1 dry-run 请求过大，已拒绝")
        with self._lock:
            self._validate_extension_tab_locked(payload.get("tab_id"))
            config = self._load_or_default()
        return screen_extension_request(request, config, self.project_dir)

    def attach_extension(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        tab_id = payload.get("tab_id")
        window_id = payload.get("window_id")
        url = str(payload.get("url", ""))
        if isinstance(tab_id, bool) or not isinstance(tab_id, int) or tab_id < 0:
            raise DashboardError("扩展未提供有效的标签页编号")
        if isinstance(window_id, bool) or not isinstance(window_id, int) or window_id < 0:
            raise DashboardError("扩展未提供有效的窗口编号")
        host = _host(url)
        if not _is_boss_host(host, _host(self._config.boss_url)):
            raise DashboardError("扩展选中的标签页不是 BOSS 直聘页面")
        with self._lock:
            now = _timestamp()
            self._extension = {
                "tab_id": tab_id,
                "window_id": window_id,
                "host": host,
                "last_seen": now,
            }
            self._extension_last_seen = time.monotonic()
            self._log_locked("extension", "已连接当前浏览器中的 BOSS 标签页")
            return self._extension_status_locked()

    def heartbeat_extension(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        tab_id = payload.get("tab_id")
        with self._lock:
            if tab_id != self._extension.get("tab_id"):
                raise DashboardError("扩展标签页未登记，请先重新检测当前浏览器")
            self._extension["last_seen"] = _timestamp()
            self._extension_last_seen = time.monotonic()
            return self._extension_status_locked()

    def detach_extension(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        with self._lock:
            if payload.get("tab_id") == self._extension.get("tab_id"):
                self._extension = {"tab_id": None, "window_id": None, "host": "", "last_seen": ""}
                self._extension_last_seen = 0.0
                self._log_locked("extension", "当前浏览器 BOSS 标签页已断开")
                self._extension_condition.notify_all()
            return self._extension_status_locked()

    def extension_next_command(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        tab_id = payload.get("tab_id")
        with self._lock:
            self._validate_extension_tab_locked(tab_id)
            if self._extension_inflight is None and self._extension_commands:
                self._extension_inflight = self._extension_commands.popleft()
            return {"command": self._extension_inflight}

    def extension_command_result(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        command_id = payload.get("command_id")
        if not isinstance(command_id, str) or not command_id:
            raise DashboardError("扩展未提供有效的命令编号")
        with self._lock:
            self._validate_extension_tab_locked(payload.get("tab_id"))
            if not self._extension_inflight or self._extension_inflight.get("id") != command_id:
                raise DashboardError("扩展返回了未知或已完成的命令")
            self._extension_results[command_id] = dict(payload)
            self._extension_inflight = None
            self._extension_condition.notify_all()
            return {"ok": True}

    def _worker(self, phase: str, config: AutomationConfig) -> None:
        runner_class = ExtensionRunner if config.browser.connection_mode == "extension" else PlaywrightRunner
        runner_kwargs = {
            "wait_for_login": self._wait_for_login,
            "stop_event": self._stop_event,
            "on_event": self._on_runner_event,
        }
        if runner_class is ExtensionRunner:
            runner_kwargs["send_command"] = self._send_extension_command
        else:
            runner_kwargs["wait_for_poll"] = self._wait_for_poll
        runner = runner_class(config, self.project_dir, **runner_kwargs)
        try:
            stats = runner.run(phase)
        except Exception as exc:  # boundary for a background worker
            with self._lock:
                self._status = "error"
                self._step = "任务异常停止"
                self._error = str(exc)
                self._log_locked("error", str(exc))
        else:
            with self._lock:
                self._stats = stats
                if self._status not in {"risk_stopped", "stopped"}:
                    self._status = "completed"
                    self._step = "任务完成"
                self._finished_at = _timestamp()
        finally:
            with self._lock:
                self._thread = None

    def _send_extension_command(self, action: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        with self._extension_condition:
            if not self._extension_status_locked()["connected"]:
                raise PageContractError("扩展连接已失效，请重新检测当前 BOSS 标签页")
            self._extension_command_number += 1
            command_id = "cmd-%s" % self._extension_command_number
            command = {"id": command_id, "action": action, "payload": payload}
            self._extension_commands.append(command)
            self._extension_condition.notify_all()
            deadline = time.monotonic() + 45
            while True:
                result = self._extension_results.pop(command_id, None)
                if result is not None:
                    if not result.get("ok", False):
                        message = str(result.get("error", "扩展页面动作失败"))
                        if result.get("kind") == "risk":
                            from .playwright_runner import RiskControlStop

                            raise RiskControlStop(message)
                        raise PageContractError(message)
                    data = result.get("data", {})
                    if not isinstance(data, dict):
                        raise PageContractError("扩展返回了无效的页面动作结果")
                    return data
                if self._stop_event.is_set():
                    raise PageContractError("用户已停止任务")
                if not self._extension_status_locked()["connected"]:
                    raise PageContractError("扩展连接已失效，请重新检测当前 BOSS 标签页")
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    raise PageContractError("扩展页面动作在 45 秒内没有返回结果，已停止")
                self._extension_condition.wait(min(0.2, remaining))

    def _validate_extension_tab_locked(self, tab_id: Any) -> None:
        self._validate_extension_tab_id_locked(tab_id)
        if not self._extension_status_locked()["connected"]:
            raise DashboardError("扩展连接已失效，请重新检测当前 BOSS 标签页")

    def _validate_extension_tab_id_locked(self, tab_id: Any) -> None:
        if tab_id != self._extension.get("tab_id"):
            raise DashboardError("扩展标签页未登记，请先重新检测当前浏览器")

    def _wait_for_login(self) -> None:
        with self._lock:
            self._status = "waiting_login"
            self._step = "等待在浏览器中完成 BOSS 登录"
            self._log_locked("login", "浏览器已打开，请完成登录后点击面板按钮")
        self._wait_event(self._login_event)

    def _wait_for_poll(self) -> None:
        with self._lock:
            self._status = "waiting_poll_page"
            self._step = "等待进入 BOSS 沟通列表"
            self._log_locked("poll", "请在浏览器中打开沟通列表后点击面板按钮")
        self._wait_event(self._poll_event)

    def _wait_event(self, event: Event) -> None:
        while not event.wait(0.2):
            if self._stop_event.is_set():
                return

    def _on_runner_event(self, event: str, message: str) -> None:
        with self._lock:
            if event == "waiting_login":
                self._status = "waiting_login"
                self._step = message
            elif event == "login_confirmed":
                self._status = "filtering"
                self._step = message
            elif event == "applying_filters":
                self._status = "filtering"
                self._step = message
            elif event == "filters_applied":
                self._status = "scanning"
                self._step = message
            elif event == "waiting_poll_page":
                self._status = "waiting_poll_page"
                self._step = message
            elif event == "candidate_inspected":
                self._step = message
                self._stats.inspected += 1
            elif event == "candidate_skipped":
                self._step = message
            elif event == "keyword_match":
                self._step = message
                self._stats.keyword_matches += 1
            elif event == "greeting_preview":
                self._step = message
            elif event == "greeting_sent":
                self._step = message
                self._stats.greetings_sent += 1
            elif event == "resume_request_sent":
                self._step = message
                self._stats.resume_requests_sent += 1
            elif event == "resume_downloaded":
                self._step = message
                self._stats.downloads += 1
            elif event == "follow_up_sent":
                self._step = message
                self._stats.follow_ups_sent += 1
            elif event == "risk_stopped":
                self._status = "risk_stopped"
                self._step = "已因风控或页面异常停止"
                self._error = message
            elif event == "stopped":
                self._status = "stopped"
                self._step = "任务已停止"
                self._error = message
            elif event == "completed":
                self._status = "completed"
                self._step = message
            self._log_locked(event, message)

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

    def _is_running_locked(self) -> bool:
        return (self._thread is not None and self._thread.is_alive()) or self._extension_direct_running

    def _extension_status_locked(self) -> Dict[str, Any]:
        connected = bool(
            self._extension.get("tab_id") is not None
            # The MV3 alarm that wakes a sleeping extension may run every 30s;
            # keep a small margin so a task is not rejected between heartbeats.
            and time.monotonic() - self._extension_last_seen < 45
        )
        return {
            "connected": connected,
            "tab_id": self._extension.get("tab_id") if connected else None,
            "window_id": self._extension.get("window_id") if connected else None,
            "host": self._extension.get("host") if connected else "",
            "last_seen": self._extension.get("last_seen") if connected else "",
        }

    def _log_locked(self, kind: str, message: str) -> None:
        self._logs.append({"time": _timestamp(), "kind": kind, "message": message})


class DashboardHandler(BaseHTTPRequestHandler):
    manager: AutomationManager
    dashboard_html: Path

    def do_GET(self) -> None:  # noqa: N802 - stdlib HTTP API name
        if not self._request_host_allowed() or not self._origin_allowed():
            self._send_json(403, {"error": "FORBIDDEN_LOCAL_DASHBOARD_REQUEST"})
            return
        parsed = urlparse(self.path)
        route = parsed.path
        if route == "/":
            self._send_file()
        elif route == "/api/config":
            self._send_json(200, self.manager.get_config())
        elif route == "/api/status":
            self._send_json(200, self.manager.get_status())
        elif route == "/api/extension/status":
            self._send_json(200, self.manager.get_status()["extension"])
        elif route == "/api/extension/token":
            if not self._is_extension_origin():
                self._send_json(403, {"error": "仅允许浏览器扩展访问此接口"})
                return
            self._send_json(200, {"csrf_token": self.manager.csrf_token})
        elif route == "/api/extension/next":
            if not self._is_extension_origin():
                self._send_json(403, {"error": "仅允许浏览器扩展访问此接口"})
                return
            values = parse_qs(parsed.query).get("tab_id", [])
            if len(values) != 1:
                self._send_json(400, {"error": "缺少有效的 tab_id"})
                return
            try:
                tab_id = int(values[0])
            except ValueError:
                self._send_json(400, {"error": "tab_id 必须是整数"})
                return
            try:
                self._send_json(200, self.manager.extension_next_command({"tab_id": tab_id}))
            except (DashboardError, ValueError) as exc:
                self._send_json(400, {"error": str(exc)})
        elif route == "/api/extension/direct-control":
            if not self._is_extension_origin():
                self._send_json(403, {"error": "仅允许浏览器扩展访问此接口"})
                return
            values = parse_qs(parsed.query).get("tab_id", [])
            if len(values) != 1:
                self._send_json(400, {"error": "缺少有效的 tab_id"})
                return
            try:
                tab_id = int(values[0])
                self._send_json(200, self.manager.extension_direct_control({"tab_id": tab_id}))
            except (DashboardError, ValueError) as exc:
                self._send_json(400, {"error": str(exc)})
        else:
            self._send_json(404, {"error": "not found"})

    def do_OPTIONS(self) -> None:  # noqa: N802 - stdlib HTTP API name
        if not self._request_host_allowed() or not self._origin_allowed():
            self.send_response(403)
            self.end_headers()
            return
        route = urlparse(self.path).path
        if not route.startswith("/api/extension/") or not self._is_extension_origin():
            self.send_response(403)
            self.end_headers()
            return
        self.send_response(204)
        self._send_cors_headers()
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self) -> None:  # noqa: N802 - stdlib HTTP API name
        route = urlparse(self.path).path
        try:
            if not self._request_host_allowed() or not self._origin_allowed():
                self._send_json(403, {"error": "FORBIDDEN_LOCAL_DASHBOARD_REQUEST"})
                return
            if not self._has_valid_csrf_token():
                self._send_json(403, {"error": "CSRF_TOKEN_REQUIRED"})
                return
            if route.startswith("/api/extension/") and not self._is_extension_origin():
                self._send_json(403, {"error": "仅允许浏览器扩展访问此接口"})
                return
            payload = self._read_json()
            if route == "/api/config":
                result = self.manager.save_config(payload)
            elif route == "/api/start":
                self.manager.start(str(payload.get("phase", "greet")), bool(payload.get("allow_send", False)))
                result = {"ok": True}
            elif route == "/api/stop":
                self.manager.stop()
                result = {"ok": True}
            elif route == "/api/login-confirm":
                self.manager.confirm_login()
                result = {"ok": True}
            elif route == "/api/poll-confirm":
                self.manager.confirm_poll_page()
                result = {"ok": True}
            elif route == "/api/extension/attach":
                result = self.manager.attach_extension(payload)
            elif route == "/api/extension/heartbeat":
                result = self.manager.heartbeat_extension(payload)
            elif route == "/api/extension/detach":
                result = self.manager.detach_extension(payload)
            elif route == "/api/extension/result":
                result = self.manager.extension_command_result(payload)
            elif route == "/api/extension/direct-start":
                result = self.manager.start_extension_direct(payload)
            elif route == "/api/extension/direct-event":
                result = self.manager.extension_direct_event(payload)
            elif route == "/api/extension/dom-probe":
                result = self.manager.extension_dom_probe(payload)
            elif route == "/api/extension/screen-candidate":
                result = self.manager.extension_screen_candidate(payload)
            else:
                self._send_json(404, {"error": "not found"})
                return
            self._send_json(200, result)
        except (DashboardError, ConfigError, ValueError) as exc:
            self._send_json(400, {"error": str(exc)})
        except Exception as exc:  # boundary for an HTTP request
            self._send_json(500, {"error": str(exc)})

    def log_message(self, format: str, *args: Any) -> None:
        return

    def _read_json(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0"))
        if length > 512 * 1024:
            raise DashboardError("请求体过大")
        raw = self.rfile.read(length) if length else b"{}"
        value = json.loads(raw.decode("utf-8"))
        if not isinstance(value, dict):
            raise DashboardError("请求必须是 JSON 对象")
        return value

    def _send_file(self) -> None:
        content = self.dashboard_html.read_text(encoding="utf-8").replace(
            "__CSRF_TOKEN__",
            self.manager.csrf_token,
        ).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(content)

    def _send_json(self, status: int, value: Dict[str, Any]) -> None:
        content = json.dumps(value, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self._send_cors_headers()
        self.end_headers()
        self.wfile.write(content)

    def _is_extension_origin(self) -> bool:
        return self.headers.get("Origin", "").startswith(("chrome-extension://", "moz-extension://"))

    def _request_host_allowed(self) -> bool:
        raw = self.headers.get("Host", "").lower()
        if raw.startswith("["):
            host = raw.split("]", 1)[0].strip("[]")
        else:
            host = raw.split(":", 1)[0]
        return host in {"127.0.0.1", "localhost", "::1"}

    def _origin_allowed(self) -> bool:
        origin = self.headers.get("Origin", "")
        if not origin:
            return True
        if self._is_extension_origin():
            return True
        parsed = urlparse(origin)
        host = (parsed.hostname or "").lower()
        return parsed.scheme in {"http", "https"} and host in {"127.0.0.1", "localhost", "::1"}

    def _has_valid_csrf_token(self) -> bool:
        return secrets.compare_digest(
            self.headers.get("X-CSRF-Token", ""),
            self.manager.csrf_token,
        )

    def _send_cors_headers(self) -> None:
        origin = self.headers.get("Origin", "")
        if self._is_extension_origin():
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")


def _stats_dict(stats: RunStats) -> Dict[str, int]:
    return {
        "inspected": stats.inspected,
        "keyword_matches": stats.keyword_matches,
        "greetings_sent": stats.greetings_sent,
        "resume_requests_sent": stats.resume_requests_sent,
        "downloads": stats.downloads,
        "follow_ups_sent": stats.follow_ups_sent,
    }


def _deep_merge(base: Dict[str, Any], override: Dict[str, Any]) -> Dict[str, Any]:
    result = json.loads(json.dumps(base, ensure_ascii=False))
    for key, value in override.items():
        if isinstance(value, dict) and isinstance(result.get(key), dict):
            result[key] = _deep_merge(result[key], value)
        else:
            result[key] = value
    return result


def _host(value: str) -> str:
    try:
        return (urlparse(value).hostname or "").lower()
    except ValueError:
        return ""


def _is_boss_host(host: str, boss_host: str) -> bool:
    normalized_host = host[4:] if host.startswith("www.") else host
    normalized_boss = boss_host[4:] if boss_host.startswith("www.") else boss_host
    return bool(
        normalized_host
        and normalized_boss
        and (normalized_host == normalized_boss or normalized_host.endswith("." + normalized_boss))
    )


def serve_dashboard(project_dir: Path, config_path: Path, host: str = "127.0.0.1", port: int = 8765) -> None:
    if host not in {"127.0.0.1", "localhost"}:
        raise DashboardError("面板只允许监听本机地址")
    manager = AutomationManager(project_dir, config_path)
    handler = type("BoundDashboardHandler", (DashboardHandler,), {})
    handler.manager = manager
    handler.dashboard_html = Path(__file__).with_name("dashboard.html")
    server = ThreadingHTTPServer((host, port), handler)
    print("BOSS 招聘工作台：http://%s:%s" % (host, port))
    try:
        server.serve_forever()
    finally:
        server.server_close()
