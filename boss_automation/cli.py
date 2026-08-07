"""Command line entry points."""

import argparse
from pathlib import Path
import sys

from .authorization import REAL_SEND_NOT_AUTHORIZED_M2B, RealSendNotAuthorized
from .config import ConfigError, load_config
from .dashboard import DashboardError, serve_dashboard
from .playwright_runner import PlaywrightRunner, RunnerError
from .wizard import run_wizard


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="BOSS 直聘候选人沟通与简历流程自动化")
    subparsers = parser.add_subparsers(dest="command", required=True)

    configure = subparsers.add_parser("configure", help="交互式创建本地配置")
    configure.add_argument("--output", type=Path, default=Path("config.json"))

    dashboard = subparsers.add_parser("dashboard", help="启动本地可视化招聘工作台")
    dashboard.add_argument("--config", type=Path, default=Path("config.json"))
    dashboard.add_argument("--host", default="127.0.0.1")
    dashboard.add_argument("--port", type=int, default=8765)

    for command, help_text in (
        ("run", "打开推荐牛人列表，读取详情弹窗并匹配关键词"),
        ("poll", "扫描沟通列表，处理回复、简历申请和已同意简历下载"),
    ):
        item = subparsers.add_parser(command, help=help_text)
        item.add_argument("--config", type=Path, default=Path("config.json"))
        item.add_argument(
            "--send",
            action="store_true",
            help="明确允许发送消息/申请简历/下载后的后续消息；默认只演练",
        )
    return parser


def main(argv=None) -> int:
    args = build_parser().parse_args(argv)
    if args.command == "configure":
        run_wizard(args.output)
        return 0
    if args.command == "dashboard":
        try:
            serve_dashboard(Path.cwd(), args.config, args.host, args.port)
            return 0
        except DashboardError as exc:
            print("面板未启动：%s" % exc, file=sys.stderr)
            return 2
    try:
        if args.send:
            print("未运行：%s" % REAL_SEND_NOT_AUTHORIZED_M2B, file=sys.stderr)
            return 2
        config = load_config(args.config)
        phase = "greet" if args.command == "run" else "poll"
        stats = PlaywrightRunner(config, Path.cwd()).run(phase)
        print(
            "完成：检查 %s，关键词命中 %s，打招呼 %s，申请简历 %s，下载 %s，后续消息 %s"
            % (
                stats.inspected,
                stats.keyword_matches,
                stats.greetings_sent,
                stats.resume_requests_sent,
                stats.downloads,
                stats.follow_ups_sent,
            )
        )
        return 0
    except (ConfigError, RunnerError, RealSendNotAuthorized) as exc:
        print("未运行：%s" % exc, file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
