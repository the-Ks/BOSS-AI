import tempfile
import unittest
from pathlib import Path
from threading import Thread
import time
import json

from boss_automation.config import AutomationConfig, from_dict
from boss_automation.dashboard import AutomationManager, DashboardError
from boss_automation.extension_runner import ExtensionRunner
from boss_automation.m1_screening import AIProviderResponse, FakeAIProvider
from boss_automation.playwright_runner import PageContractError


def m1_config(directory):
    return from_dict(
        {
            "profile_keywords": ["legacy-keyword"],
            "storage": {"m1_screening_db": str(Path(directory) / "runtime" / "m1_screening.sqlite3")},
            "m1_screening": {
                "enabled": True,
                "job_key": "job-python-backend-001",
                "screening_policy_version": "policy-v1",
                "prompt_version": "m1-visible-profile-v1",
                "hard_filters": {
                    "locations": ["Shenzhen"],
                    "min_education": "Bachelor",
                    "min_experience_years": 3,
                    "max_experience_years": 10,
                    "expected_title_keywords": ["Python"],
                    "salary_min_k": 10,
                    "salary_max_k": 30,
                },
                "job_requirements": {
                    "title": "Senior Python Backend Engineer",
                    "must_have": ["Python", "API design"],
                },
                "ai_provider": {
                    "provider": "fake",
                    "model_identifier": "fake-model-v1",
                },
            },
        }
    )


def m1_command(calls, **overrides):
    def command(action, payload):
        calls.append((action, payload))
        if action == "prepare_recommendations":
            return {"candidate_count": 1}
        if action == "list_candidates":
            return {"candidates": [{"candidate_id": "card-local-1", "display_name": "甲"}]}
        if action == "inspect_candidate":
            data = {
                "candidate_id": payload["candidate_id"],
                "display_name": "甲",
                "current_title": "Python Backend Engineer",
                "expected_title": "Senior Python Engineer",
                "location": "Shenzhen",
                "education": "Bachelor",
                "experience_years": 6,
                "salary_expectation": "15-25K",
                "visible_experience_summary": "Visible BOSS detail: Python, FastAPI, API design, and data services.",
                "visible_skills": ["Python", "FastAPI"],
                "activity_status": "active today",
                "source_page": "https://user:example@www.zhipin.com/web/geek/recommend?debug=1#frag",
                "detail_text": "Visible BOSS detail: Python, FastAPI, API design, and data services.",
            }
            data.update(overrides)
            return data
        if action == "close_detail":
            return {"closed": True}
        raise AssertionError(action)

    return command


class StaticAIProvider:
    provider_identity = "test-static-provider"
    model_identifier = "test-static-model-v1"
    is_simulation = False

    def __init__(self, decision="PASS"):
        self.decision = decision
        self.call_count = 0
        self.requests = []

    def screen(self, profile, policy, hard_filter):
        self.call_count += 1
        self.requests.append(profile.to_ai_payload())
        return AIProviderResponse(
            {
                "decision": self.decision,
                "fit_score": 88 if self.decision == "PASS" else 50,
                "reason": "Static provider decision",
                "highlights": ["visible profile matched"],
                "risks": [],
            },
            response_model=self.model_identifier,
            requested_model=self.model_identifier,
        )


class ExtensionRunnerTests(unittest.TestCase):
    def test_dry_run_matches_details_without_sending(self):
        with tempfile.TemporaryDirectory() as directory:
            config = AutomationConfig(profile_keywords=["python", "java"], keyword_mode="any")
            calls = []

            def command(action, payload):
                calls.append((action, payload))
                if action == "prepare_recommendations":
                    return {"candidate_count": 2}
                if action == "list_candidates":
                    return {
                        "candidates": [
                            {"candidate_id": "card-1", "display_name": "甲"},
                            {"candidate_id": "card-2", "display_name": "乙"},
                        ]
                    }
                if action == "inspect_candidate":
                    return {
                        "detail_text": "候选人详情：Python、FastAPI 项目经历",
                    } if payload["candidate_id"] == "card-1" else {
                        "detail_text": "候选人详情：产品运营和市场活动经历，未包含技术关键词",
                    }
                if action == "close_detail":
                    return {"closed": True}
                raise AssertionError(action)

            events = []
            stats = ExtensionRunner(
                config,
                Path(directory),
                send_command=command,
                wait_for_login=lambda: None,
                on_event=lambda event, message: events.append((event, message)),
            ).run("greet")

            self.assertEqual(stats.inspected, 2)
            self.assertEqual(stats.keyword_matches, 1)
            self.assertNotIn("send_greeting", [action for action, _payload in calls])
            self.assertIn("greeting_preview", [event for event, _message in events])

    def test_extension_live_and_poll_are_blocked(self):
        with tempfile.TemporaryDirectory() as directory:
            config = AutomationConfig()
            config.safety.dry_run = False
            runner = ExtensionRunner(config, Path(directory), send_command=lambda *_args: {})
            with self.assertRaises(PageContractError):
                runner.run("greet")
            config.safety.dry_run = True
            with self.assertRaises(PageContractError):
                runner.run("poll")

    def test_m1_enabled_runner_screens_visible_profile_before_greeting_preview(self):
        with tempfile.TemporaryDirectory() as directory:
            provider = StaticAIProvider(decision="PASS")
            calls = []
            events = []

            stats = ExtensionRunner(
                m1_config(directory),
                Path(directory),
                send_command=m1_command(calls, platform_candidate_id="boss-candidate-fixture-1"),
                wait_for_login=lambda: None,
                on_event=lambda event, message: events.append((event, message)),
                m1_ai_provider=provider,
            ).run("greet")

            self.assertEqual(provider.call_count, 1)
            self.assertEqual(stats.keyword_matches, 1)
            self.assertNotIn("send_greeting", [action for action, _payload in calls])
            self.assertIn("greeting_preview", [event for event, _message in events])
            request = provider.requests[0]
            self.assertEqual(
                set(request),
                {
                    "current_title",
                    "expected_title",
                    "location",
                    "education",
                    "experience_years",
                    "salary_expectation",
                    "visible_experience_summary",
                    "visible_skills",
                },
            )
            self.assertNotIn("candidate_key_source", request)
            self.assertNotIn("source_page", request)
            self.assertNotIn("age_or_age_range", request)
            self.assertNotIn("raw_visible_fields", request)
            self.assertNotIn("extension_candidate_id", request)

    def test_m1_runner_fake_ai_pass_does_not_preview_greeting(self):
        with tempfile.TemporaryDirectory() as directory:
            provider = FakeAIProvider(decision="PASS")
            events = []

            stats = ExtensionRunner(
                m1_config(directory),
                Path(directory),
                send_command=m1_command([], platform_candidate_id="boss-candidate-fixture-1"),
                wait_for_login=lambda: None,
                on_event=lambda event, message: events.append((event, message)),
                m1_ai_provider=provider,
            ).run("greet")

            self.assertEqual(provider.call_count, 1)
            self.assertEqual(stats.keyword_matches, 0)
            self.assertIn("candidate_skipped", [event for event, _message in events])
            self.assertNotIn("greeting_preview", [event for event, _message in events])

    def test_m1_hard_filter_fail_skips_ai_and_preview(self):
        with tempfile.TemporaryDirectory() as directory:
            provider = FakeAIProvider(decision="PASS")
            events = []

            stats = ExtensionRunner(
                m1_config(directory),
                Path(directory),
                send_command=m1_command([], location="Shanghai"),
                wait_for_login=lambda: None,
                on_event=lambda event, message: events.append((event, message)),
                m1_ai_provider=provider,
            ).run("greet")

            self.assertEqual(provider.call_count, 0)
            self.assertEqual(stats.keyword_matches, 0)
            self.assertIn("candidate_skipped", [event for event, _message in events])
            self.assertNotIn("greeting_preview", [event for event, _message in events])

    def test_m1_runner_reuses_persisted_ai_cache_between_runs(self):
        with tempfile.TemporaryDirectory() as directory:
            provider = FakeAIProvider(decision="PASS")
            config = m1_config(directory)

            for _index in range(2):
                ExtensionRunner(
                    config,
                    Path(directory),
                    send_command=m1_command([]),
                    wait_for_login=lambda: None,
                    m1_ai_provider=provider,
                ).run("greet")

            self.assertEqual(provider.call_count, 1)


class ExtensionCommandBridgeTests(unittest.TestCase):
    def test_command_is_delivered_once_and_result_reaches_worker(self):
        with tempfile.TemporaryDirectory() as directory:
            manager = AutomationManager(Path(directory), Path("config.json"))
            manager.attach_extension(
                {"tab_id": 17, "window_id": 3, "url": "https://www.zhipin.com/web/geek/job"}
            )
            result = []

            def worker():
                result.append(manager._send_extension_command("ping", {"safe": True}))

            thread = Thread(target=worker)
            thread.start()
            command = None
            for _ in range(30):
                command = manager.extension_next_command({"tab_id": 17})["command"]
                if command:
                    break
                time.sleep(0.01)
            self.assertIsNotNone(command)
            self.assertEqual(manager.extension_next_command({"tab_id": 17})["command"]["id"], command["id"])
            manager.extension_command_result(
                {"tab_id": 17, "command_id": command["id"], "ok": True, "data": {"done": True}}
            )
            thread.join(timeout=1)
            self.assertFalse(thread.is_alive())
            self.assertEqual(result, [{"done": True}])

    def test_extension_start_requires_connection_and_dry_run(self):
        with tempfile.TemporaryDirectory() as directory:
            manager = AutomationManager(Path(directory), Path("config.json"))
            config = manager.get_config()
            config["browser"]["connection_mode"] = "extension"
            manager.save_config(config)
            with self.assertRaises(DashboardError):
                manager.start("greet", allow_send=False)
            manager.attach_extension(
                {"tab_id": 17, "window_id": 3, "url": "https://www.zhipin.com/web/geek/job"}
            )
            with self.assertRaises(DashboardError):
                manager.start("greet", allow_send=True)

    def test_direct_plugin_events_update_dashboard_without_worker_thread(self):
        with tempfile.TemporaryDirectory() as directory:
            manager = AutomationManager(Path(directory), Path("config.json"))
            config = manager.get_config()
            config["browser"]["connection_mode"] = "extension"
            manager.save_config(config)
            manager.attach_extension(
                {"tab_id": 17, "window_id": 3, "url": "https://www.zhipin.com/web/geek/job"}
            )
            manager.start_extension_direct({"tab_id": 17})
            manager.extension_direct_event(
                {"tab_id": 17, "event": "candidate_inspected", "message": "正在检查候选人详情"}
            )
            manager.extension_direct_event(
                {"tab_id": 17, "event": "keyword_match", "message": "详情命中关键词：python"}
            )
            manager.extension_direct_event(
                {"tab_id": 17, "event": "completed", "message": "插件页面演练完成"}
            )
            status = manager.get_status()
            self.assertFalse(status["running"])
            self.assertEqual(status["status"], "completed")
            self.assertEqual(status["stats"]["inspected"], 1)
            self.assertEqual(status["stats"]["keyword_matches"], 1)

    def test_direct_plugin_stop_is_reported_to_extension(self):
        with tempfile.TemporaryDirectory() as directory:
            manager = AutomationManager(Path(directory), Path("config.json"))
            config = manager.get_config()
            config["browser"]["connection_mode"] = "extension"
            manager.save_config(config)
            manager.attach_extension(
                {"tab_id": 17, "window_id": 3, "url": "https://www.zhipin.com/web/geek/job"}
            )
            manager.start_extension_direct({"tab_id": 17})
            manager.stop()
            self.assertTrue(manager.extension_direct_control({"tab_id": 17})["stop_requested"])
            manager.extension_direct_event(
                {"tab_id": 17, "event": "stopped", "message": "用户已停止页面演练"}
            )
            self.assertEqual(manager.get_status()["status"], "stopped")

    def test_direct_plugin_risk_writes_stop_report(self):
        with tempfile.TemporaryDirectory() as directory:
            manager = AutomationManager(Path(directory), Path("config.json"))
            config = manager.get_config()
            config["browser"]["connection_mode"] = "extension"
            manager.save_config(config)
            manager.attach_extension(
                {"tab_id": 17, "window_id": 3, "url": "https://www.zhipin.com/web/geek/job"}
            )
            manager.start_extension_direct({"tab_id": 17})
            manager.extension_direct_event(
                {"tab_id": 17, "event": "risk_stopped", "message": "检测到验证码"}
            )
            report = json.loads((Path(directory) / "runtime" / "stop_report.json").read_text(encoding="utf-8"))
            self.assertEqual(report["phase"], "greet")
            self.assertEqual(report["reason"], "检测到验证码")

    def test_dom_probe_is_saved_without_widening_extension_state(self):
        with tempfile.TemporaryDirectory() as directory:
            manager = AutomationManager(Path(directory), Path("config.json"))
            manager.attach_extension(
                {"tab_id": 17, "window_id": 3, "url": "https://www.zhipin.com/web/geek/job"}
            )
            result = manager.extension_dom_probe(
                {
                    "tab_id": 17,
                    "data": {
                        "page": {"host": "www.zhipin.com", "pathname": "/web/geek/job"},
                        "controls": [{"text": "筛选", "path": "button"}],
                    },
                }
            )
            self.assertEqual(result["path"], "runtime/dom_probe.json")
            probe = json.loads((Path(directory) / "runtime" / "dom_probe.json").read_text(encoding="utf-8"))
            self.assertEqual(probe["tab_id"], 17)
            self.assertEqual(probe["data"]["controls"][0]["text"], "筛选")


if __name__ == "__main__":
    unittest.main()
