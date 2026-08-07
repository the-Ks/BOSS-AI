import json
import gc
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from boss_automation.config import from_dict
from boss_automation.extension_protocol import (
    REQUEST_SCHEMA_VERSION,
    RESULT_SCHEMA_VERSION,
    screen_extension_request,
)
from boss_automation.m1_screening import AIProviderResponse, FakeAIProvider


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
                "fit_score": 88 if self.decision == "PASS" else 40,
                "reason": "static extension protocol result",
                "highlights": ["visible profile matched"],
                "risks": [],
            },
            response_model=self.model_identifier,
            requested_model=self.model_identifier,
        )


def config_for(directory):
    return from_dict(
        {
            "profile_keywords": ["python"],
            "storage": {"m1_screening_db": str(Path(directory) / "runtime" / "m1_screening.sqlite3")},
            "m1_screening": {
                "enabled": True,
                "job_key": "job-python-backend-001",
                "screening_policy_version": "policy-v1",
                "prompt_version": "prompt-v1",
                "hard_filters": {
                    "locations": ["Shenzhen"],
                    "min_education": "Bachelor",
                    "min_experience_years": 3,
                    "max_experience_years": 10,
                    "expected_title_keywords": ["Python"],
                    "salary_min_k": 10,
                    "salary_max_k": 30,
                },
                "job_requirements": {"title": "Senior Python Backend Engineer"},
                "ai_provider": {"provider": "fake", "model_identifier": "fake-model-v1"},
            },
        }
    )


def request_payload(**overrides):
    payload = {
        "schema_version": REQUEST_SCHEMA_VERSION,
        "request_id": "ext-request-1",
        "page_source_kind": "boss_candidate_list",
        "job_key": "job-python-backend-001",
        "screening_policy_version": "policy-v1",
        "extension_candidate_id": "popup-row-1",
        "platform_candidate_id": "raw-platform-id-001",
        "visible_fields": {
            "platform": "boss",
            "display_name": "Masked Candidate",
            "current_title": "Python Backend Engineer",
            "expected_title": "Senior Python Engineer",
            "location": "Shenzhen",
            "education": "Bachelor",
            "experience_years": 6,
            "salary_expectation": "15-25K",
            "visible_experience_summary": "Visible profile summary with Python and API design.",
            "visible_skills": ["Python", "FastAPI"],
            "activity_status": "active today",
            "source_page": "https://www.zhipin.com/web/geek/recommend",
            "extension_candidate_id": "must_not_enter_profile",
            "raw_visible_fields": "must_not_enter_profile",
            "age_or_age_range": "must_not_enter_ai",
        },
    }
    payload.update(overrides)
    return payload


class ExtensionProtocolTests(unittest.TestCase):
    def test_ready_to_greet_result_comes_only_from_python_m1_state(self):
        with tempfile.TemporaryDirectory() as directory:
            provider = StaticAIProvider("PASS")
            result = screen_extension_request(
                request_payload(),
                config_for(directory),
                Path(directory),
                ai_provider=provider,
            )

            self.assertEqual(result["schema_version"], RESULT_SCHEMA_VERSION)
            self.assertEqual(result["current_state"], "ready_to_greet")
            self.assertTrue(result["preview_allowed"])
            self.assertFalse(result["simulation_preview_allowed"])
            self.assertEqual(provider.call_count, 1)
            request = provider.requests[0]
            self.assertNotIn("extension_candidate_id", request)
            self.assertNotIn("platform_candidate_id", request)
            self.assertNotIn("age_or_age_range", request)
            self.assertNotIn("raw_visible_fields", request)
            self.assertNotIn("raw-platform-id-001", json.dumps(result, ensure_ascii=False))

            db_path = Path(directory) / "runtime" / "m1_screening.sqlite3"
            with closing(sqlite3.connect(db_path)) as connection:
                stored = connection.execute("SELECT profile_json FROM m1_screenings").fetchone()[0]
            self.assertNotIn("raw-platform-id-001", stored)
            self.assertNotIn("popup-row-1", stored)
            gc.collect()

    def test_incomplete_contract_fails_closed_without_ai(self):
        with tempfile.TemporaryDirectory() as directory:
            provider = StaticAIProvider("PASS")
            payload = request_payload(visible_fields={"current_title": "Python Backend Engineer"})
            result = screen_extension_request(
                payload,
                config_for(directory),
                Path(directory),
                ai_provider=provider,
            )

            self.assertEqual(result["error_code"], "CONTRACT_INCOMPLETE")
            self.assertFalse(result["preview_allowed"])
            self.assertEqual(provider.call_count, 0)

    def test_fake_ai_pass_remains_simulation_without_normal_preview(self):
        with tempfile.TemporaryDirectory() as directory:
            provider = FakeAIProvider(decision="PASS")
            result = screen_extension_request(
                request_payload(request_id="ext-request-fake"),
                config_for(directory),
                Path(directory),
                ai_provider=provider,
            )

            self.assertEqual(result["current_state"], "ai_simulation")
            self.assertFalse(result["preview_allowed"])
            self.assertTrue(result["simulation_preview_allowed"])

    def test_hard_filter_fail_blocks_preview_and_skips_ai(self):
        with tempfile.TemporaryDirectory() as directory:
            provider = StaticAIProvider("PASS")
            visible = dict(request_payload()["visible_fields"])
            visible["location"] = "Shanghai"
            result = screen_extension_request(
                request_payload(visible_fields=visible),
                config_for(directory),
                Path(directory),
                ai_provider=provider,
            )

            self.assertEqual(result["current_state"], "hard_filter_failed")
            self.assertFalse(result["preview_allowed"])
            self.assertEqual(provider.call_count, 0)

    def test_invalid_schema_or_provider_configuration_fails_closed(self):
        with tempfile.TemporaryDirectory() as directory:
            config = config_for(directory)
            bad_schema = screen_extension_request(
                request_payload(schema_version="bad"),
                config,
                Path(directory),
                ai_provider=StaticAIProvider("PASS"),
            )
            self.assertEqual(bad_schema["error_code"], "EXTENSION_PROTOCOL_ERROR")
            self.assertFalse(bad_schema["preview_allowed"])

            no_provider = screen_extension_request(request_payload(), config, Path(directory))
            self.assertIn("PROTOCOL", no_provider["error_code"])
            self.assertFalse(no_provider["preview_allowed"])


if __name__ == "__main__":
    unittest.main()
