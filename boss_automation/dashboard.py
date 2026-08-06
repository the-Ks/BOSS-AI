"""Local-only dashboard and task controller for the BOSS workflow."""

from collections import deque
from datetime import datetime, timezone
import json
from pathlib import Path
from threading import Event, RLock, Thread
import time
from typing import Any, Dict, Optional
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

from .config import AutomationConfig, ConfigError, from_dict, load_config, resolve_path, save_config
from .playwright_runner import PlaywrightRunner, RunStats, RunnerError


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

    def _load_or_default(self) -> AutomationConfig:
        if self.config_path.exists():
            return load_config(self.config_path)
        return AutomationConfig()

    def get_config(self) -> Dict[str, Any]:
        with self._lock:
            return self._config.to_dict()

    def save_config(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        config = from_dict(payload)
        with self._lock:
            if self._is_running_locked():
                raise DashboardError("任务运行中，不能修改配置")
            save_config(config, self.config_path)
            self._config = config
            self._log_locked("config", "配置已保存")
            return config.to_dict()

    def start(self, phase: str, allow_send: bool = False) -> None:
        if phase not in {"greet", "poll"}:
            raise DashboardError("phase 必须是 greet 或 poll")
        with self._lock:
            if self._is_running_locked():
                raise DashboardError("已有任务正在运行")
            config = self._load_or_default()
            if config.browser.connection_mode == "extension":
                raise DashboardError("浏览器扩展已连接，但扩展任务适配器尚未启用；当前先完成标签页检测")
            config.safety.dry_run = not allow_send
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
            return self._extension_status_locked()

    def _worker(self, phase: str, config: AutomationConfig) -> None:
        runner = PlaywrightRunner(
            config,
            self.project_dir,
            wait_for_login=self._wait_for_login,
            wait_for_poll=self._wait_for_poll,
            stop_event=self._stop_event,
            on_event=self._on_runner_event,
        )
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
            elif event == "keyword_match":
                self._step = message
                self._stats.keyword_matches += 1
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
                self._step = message
            self._log_locked(event, message)

    def _is_running_locked(self) -> bool:
        return self._thread is not None and self._thread.is_alive()

    def _extension_status_locked(self) -> Dict[str, Any]:
        connected = bool(
            self._extension.get("tab_id") is not None
            and time.monotonic() - self._extension_last_seen < 15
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
        route = urlparse(self.path).path
        if route == "/":
            self._send_file()
        elif route == "/api/config":
            self._send_json(200, self.manager.get_config())
        elif route == "/api/status":
            self._send_json(200, self.manager.get_status())
        elif route == "/api/extension/status":
            self._send_json(200, self.manager.get_status()["extension"])
        else:
            self._send_json(404, {"error": "not found"})

    def do_OPTIONS(self) -> None:  # noqa: N802 - stdlib HTTP API name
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
        content = self.dashboard_html.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def _send_json(self, status: int, value: Dict[str, Any]) -> None:
        content = json.dumps(value, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self._send_cors_headers()
        self.end_headers()
        self.wfile.write(content)

    def _is_extension_origin(self) -> bool:
        return self.headers.get("Origin", "").startswith(("chrome-extension://", "moz-extension://"))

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
