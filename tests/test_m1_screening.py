import tempfile
import threading
import unittest
from pathlib import Path

from boss_automation.m1_screening import (
    AIProviderResponse,
    AIProviderConfigurationError,
    CandidateVisibleProfile,
    FakeAIProvider,
    HardFilterCriteria,
    HardFilterStatus,
    JobScreeningPolicy,
    M1ScreeningService,
    OpenAICompatibleProvider,
    ScreeningState,
    ScreeningStore,
    evaluate_hard_filter,
    screening_cache_key,
)


def matching_profile(**overrides):
    data = {
        "platform_candidate_id": "boss-candidate-1",
        "display_name": "Candidate A",
        "current_title": "Python Backend Engineer",
        "expected_title": "Senior Python Engineer",
        "location": "Shenzhen",
        "education": "Bachelor",
        "experience_years": 6,
        "salary_expectation": "15-25K",
        "age_or_age_range": "28",
        "visible_experience_summary": "6 years with Python, FastAPI, and data platforms",
        "visible_skills": ["Python", "FastAPI", "MySQL"],
        "activity_status": "active today",
        "source_page": "https://www.zhipin.com/web/chat/recommend",
    }
    data.update(overrides)
    return CandidateVisibleProfile.from_visible_fields(data)


def matching_policy(**overrides):
    criteria = HardFilterCriteria(
        locations=["Shenzhen"],
        min_education="Bachelor",
        min_experience_years=3,
        max_experience_years=10,
        expected_title_keywords=["Python"],
        salary_min_k=10,
        salary_max_k=30,
    )
    data = {
        "job_key": "job-python-backend-001",
        "screening_policy_version": "policy-v1",
        "prompt_version": "m1-visible-profile-v1",
        "model_identifier": "test-static-model-v1",
        "provider_identity": "test-static-provider",
        "criteria": criteria,
        "job_requirements": {
            "title": "Senior Python Engineer",
            "must_have": ["Python", "FastAPI"],
        },
    }
    data.update(overrides)
    return JobScreeningPolicy(**data)


class StaticAIProvider:
    provider_identity = "test-static-provider"
    model_identifier = "test-static-model-v1"
    is_simulation = False

    def __init__(
        self,
        decision="PASS",
        payload=None,
        exception=None,
        response_model=None,
        model_identifier=None,
        provider_identity=None,
    ):
        self.decision = decision
        self.payload = payload
        self.exception = exception
        self.model_identifier = model_identifier or self.model_identifier
        self.provider_identity = provider_identity or self.provider_identity
        self.response_model = response_model if response_model is not None else self.model_identifier
        self.call_count = 0
        self.requests = []

    def screen(self, profile, policy, hard_filter):
        self.call_count += 1
        self.requests.append(profile.to_ai_payload())
        if self.exception:
            raise self.exception
        payload = self.payload or {
            "decision": self.decision,
            "fit_score": 88 if self.decision == "PASS" else 50,
            "reason": "Static provider decision",
            "highlights": ["visible profile matched"],
            "risks": [],
        }
        return AIProviderResponse(payload, response_model=self.response_model, requested_model=self.model_identifier)


def service_with(provider):
    directory = tempfile.TemporaryDirectory()
    store = ScreeningStore(Path(directory.name) / "screening.sqlite3")
    service = M1ScreeningService(store, provider)
    return directory, service


class M1ScreeningTests(unittest.TestCase):
    def test_hard_filter_fail_skips_ai_and_records_reason(self):
        directory, service = service_with(StaticAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider

        result = service.screen(matching_profile(location="Shanghai"), matching_policy())

        self.assertEqual(provider.call_count, 0)
        self.assertEqual(result.hard_filter.status, HardFilterStatus.FAIL)
        self.assertEqual(result.state, ScreeningState.HARD_FILTER_FAILED)
        self.assertIn("location_mismatch", [reason.reason_code for reason in result.hard_filter.reasons])

    def test_hard_filter_review_skips_ai_when_required_field_is_missing(self):
        directory, service = service_with(StaticAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider

        result = service.screen(matching_profile(education=""), matching_policy())

        self.assertEqual(provider.call_count, 0)
        self.assertEqual(result.hard_filter.status, HardFilterStatus.NEEDS_REVIEW)
        self.assertEqual(result.state, ScreeningState.HARD_FILTER_REVIEW)
        self.assertIn("education_unknown", [reason.reason_code for reason in result.hard_filter.reasons])

    def test_hard_filter_parses_ranges_conservatively(self):
        criteria = HardFilterCriteria(
            locations=["Shenzhen"],
            min_education="Bachelor",
            min_experience_years=3,
            max_experience_years=5,
            expected_title_keywords=["Python"],
            salary_min_k=15,
            salary_max_k=20,
        )
        exact = evaluate_hard_filter(
            matching_profile(experience_years="3-5年", salary_expectation="15-20K"),
            criteria,
        )
        partial = evaluate_hard_filter(
            matching_profile(experience_years="3年以上", salary_expectation="20K以上"),
            criteria,
        )

        self.assertEqual(exact.status, HardFilterStatus.PASS)
        self.assertEqual(partial.status, HardFilterStatus.NEEDS_REVIEW)
        self.assertIn("experience_range_partial", [reason.reason_code for reason in partial.reasons])
        self.assertIn("salary_range_partial", [reason.reason_code for reason in partial.reasons])

    def test_unknown_education_and_unitless_salary_need_review(self):
        result = evaluate_hard_filter(
            matching_profile(education="Mystery credential", salary_expectation="15-20"),
            matching_policy().criteria,
        )

        self.assertEqual(result.status, HardFilterStatus.NEEDS_REVIEW)
        self.assertIn("education_unknown", [reason.reason_code for reason in result.reasons])
        self.assertIn("salary_unknown", [reason.reason_code for reason in result.reasons])

    def test_hard_filter_pass_calls_ai_once_and_ready_to_greet(self):
        directory, service = service_with(StaticAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider

        result = service.screen(matching_profile(), matching_policy())

        self.assertEqual(provider.call_count, 1)
        self.assertEqual(result.hard_filter.status, HardFilterStatus.PASS)
        self.assertEqual(result.ai_result.decision, "PASS")
        self.assertEqual(result.state, ScreeningState.READY_TO_GREET)
        self.assertIn(ScreeningState.AI_PASSED, [entry.state for entry in result.state_history])

    def test_same_candidate_job_snapshot_and_versions_reuse_ai_cache(self):
        directory, service = service_with(StaticAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider
        profile = matching_profile()
        policy = matching_policy()

        first = service.screen(profile, policy)
        second = service.screen(profile, policy)

        self.assertEqual(provider.call_count, 1)
        self.assertFalse(first.reused_cache)
        self.assertTrue(second.reused_cache)
        self.assertEqual(second.state, ScreeningState.READY_TO_GREET)

    def test_existing_ai_pending_record_is_not_retried(self):
        directory, service = service_with(StaticAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider
        profile = matching_profile()
        policy = matching_policy()
        hard_filter = evaluate_hard_filter(profile, policy.criteria)
        service.store.save(
            cache_key=screening_cache_key(profile, policy),
            profile=profile,
            policy=policy,
            state=ScreeningState.AI_PENDING,
            hard_filter=hard_filter,
            ai_result=None,
            ai_error="",
            history=[],
        )

        result = service.screen(profile, policy)

        self.assertEqual(provider.call_count, 0)
        self.assertTrue(result.reused_cache)
        self.assertEqual(result.state, ScreeningState.AI_PENDING)

    def test_database_claim_prevents_second_ai_owner(self):
        with tempfile.TemporaryDirectory() as directory:
            store = ScreeningStore(Path(directory) / "screening.sqlite3")
            profile = matching_profile()
            policy = matching_policy()
            hard_filter = evaluate_hard_filter(profile, policy.criteria)
            history = []

            first, first_claimed = store.claim_ai_pending(
                cache_key=screening_cache_key(profile, policy),
                profile=profile,
                policy=policy,
                hard_filter=hard_filter,
                history=history,
            )
            second, second_claimed = store.claim_ai_pending(
                cache_key=screening_cache_key(profile, policy),
                profile=profile,
                policy=policy,
                hard_filter=hard_filter,
                history=history,
            )

            self.assertTrue(first_claimed)
            self.assertFalse(second_claimed)
            self.assertFalse(first.reused_cache)
            self.assertTrue(second.reused_cache)
            self.assertEqual(second.state, ScreeningState.AI_PENDING)

    def test_different_job_allows_independent_ai_screening(self):
        directory, service = service_with(StaticAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider
        profile = matching_profile()

        service.screen(profile, matching_policy(job_key="job-python-backend-001"))
        service.screen(profile, matching_policy(job_key="job-python-backend-002"))

        self.assertEqual(provider.call_count, 2)

    def test_candidate_snapshot_change_allows_new_ai_screening(self):
        directory, service = service_with(StaticAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider
        policy = matching_policy()

        service.screen(matching_profile(), policy)
        service.screen(matching_profile(visible_skills=["Python", "FastAPI", "PostgreSQL", "Redis"]), policy)

        self.assertEqual(provider.call_count, 2)

    def test_policy_or_prompt_version_change_allows_new_ai_screening(self):
        directory, service = service_with(StaticAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider
        profile = matching_profile()

        service.screen(profile, matching_policy(screening_policy_version="policy-v1"))
        service.screen(profile, matching_policy(screening_policy_version="policy-v2"))
        service.screen(profile, matching_policy(prompt_version="m1-visible-profile-v2"))

        self.assertEqual(provider.call_count, 3)

    def test_hard_filter_and_job_requirements_change_allow_new_screening(self):
        directory, service = service_with(StaticAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider
        profile = matching_profile()
        criteria = HardFilterCriteria(
            locations=["Shenzhen"],
            min_education="Bachelor",
            min_experience_years=3,
            max_experience_years=10,
            expected_title_keywords=["Python", "Engineer"],
            salary_min_k=10,
            salary_max_k=30,
        )

        service.screen(profile, matching_policy())
        service.screen(profile, matching_policy(criteria=criteria))
        service.screen(
            profile,
            matching_policy(job_requirements={"title": "Senior Python Engineer", "must_have": ["Python", "Redis"]}),
        )

        self.assertEqual(provider.call_count, 3)

    def test_resolved_model_identity_change_allows_new_screening(self):
        with tempfile.TemporaryDirectory() as directory:
            store = ScreeningStore(Path(directory) / "screening.sqlite3")
            profile = matching_profile()
            policy = matching_policy()
            first_provider = StaticAIProvider(model_identifier="model-v1")
            second_provider = StaticAIProvider(model_identifier="model-v2")

            first = M1ScreeningService(store, first_provider).screen(profile, policy)
            second = M1ScreeningService(store, second_provider).screen(profile, policy)

            self.assertEqual(first_provider.call_count, 1)
            self.assertEqual(second_provider.call_count, 1)
            self.assertNotEqual(first.cache_key, second.cache_key)

    def test_fake_ai_pass_is_simulation_and_not_ready_to_greet(self):
        directory, service = service_with(FakeAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)

        result = service.screen(matching_profile(), matching_policy())

        self.assertEqual(service.ai_provider.call_count, 1)
        self.assertEqual(result.state, ScreeningState.AI_SIMULATION)
        self.assertFalse(result.preview_allowed)
        self.assertTrue(result.simulation_preview_allowed)
        self.assertEqual(result.simulated_decision, "PASS")

    def test_ai_reject_and_review_do_not_become_ready_to_greet(self):
        for decision, expected_state in [
            ("REJECT", ScreeningState.AI_REJECTED),
            ("REVIEW", ScreeningState.AI_REVIEW),
        ]:
            directory, service = service_with(StaticAIProvider(decision=decision))
            self.addCleanup(directory.cleanup)
            result = service.screen(matching_profile(platform_candidate_id="id-" + decision), matching_policy())
            self.assertEqual(result.state, expected_state)
            self.assertNotEqual(result.state, ScreeningState.READY_TO_GREET)

    def test_ai_timeout_exception_and_invalid_payload_never_default_to_pass(self):
        cases = [
            StaticAIProvider(exception=TimeoutError("timeout")),
            StaticAIProvider(payload="{bad json"),
            StaticAIProvider(payload={"decision": "PASS", "fit_score": 101}),
            StaticAIProvider(payload={"decision": "PASS", "fit_score": 80, "reason": "ok"}),
            StaticAIProvider(payload={"decision": "MAYBE", "fit_score": 80, "reason": "bad", "highlights": [], "risks": []}),
            StaticAIProvider(payload={"decision": "PASS", "fit_score": 80.5, "reason": "bad", "highlights": [], "risks": []}),
            StaticAIProvider(payload={"decision": "PASS", "fit_score": True, "reason": "bad", "highlights": [], "risks": []}),
            StaticAIProvider(payload={"decision": "PASS", "fit_score": "80", "reason": "bad", "highlights": [], "risks": []}),
            StaticAIProvider(payload={"decision": "PASS", "fit_score": 80, "reason": "bad", "highlights": [], "risks": [], "model": "remote"}),
        ]
        for index, provider in enumerate(cases):
            directory, service = service_with(provider)
            self.addCleanup(directory.cleanup)
            result = service.screen(
                matching_profile(platform_candidate_id="bad-ai-%s" % index),
                matching_policy(),
            )
            self.assertEqual(result.state, ScreeningState.AI_ERROR)
            self.assertIsNone(result.ai_result)

    def test_response_model_mismatch_enters_ai_error(self):
        directory, service = service_with(StaticAIProvider(decision="PASS", response_model="unexpected-model"))
        self.addCleanup(directory.cleanup)

        result = service.screen(matching_profile(), matching_policy())

        self.assertEqual(result.state, ScreeningState.AI_ERROR)
        self.assertIn("response model", result.ai_error)

    def test_manual_retry_approval_is_required_before_ai_error_retry(self):
        provider = StaticAIProvider(exception=RuntimeError("temporary failure"))
        directory, service = service_with(provider)
        self.addCleanup(directory.cleanup)
        profile = matching_profile()
        policy = matching_policy()

        failed = service.screen(profile, policy)
        unchanged = service.screen(profile, policy)
        self.assertEqual(provider.call_count, 1)
        self.assertEqual(failed.state, ScreeningState.AI_ERROR)
        self.assertEqual(unchanged.state, ScreeningState.AI_ERROR)

        approved = service.store.approve_retry(failed.cache_key, "operator approved one retry")
        provider.exception = None
        retried = service.screen(profile, policy)

        self.assertEqual(provider.call_count, 2)
        self.assertEqual(approved.recovery_status, "retry_approved")
        self.assertEqual(retried.state, ScreeningState.READY_TO_GREET)
        self.assertEqual(retried.attempt_count, 2)

    def test_fallback_fingerprint_is_stable_and_not_name_only(self):
        first = matching_profile(platform_candidate_id="", display_name="Same Name", current_title="Python Engineer")
        second = matching_profile(platform_candidate_id="", display_name="Same Name", current_title="Java Engineer")
        repeated = matching_profile(platform_candidate_id="", display_name="Same Name", current_title="Python Engineer")

        self.assertEqual(first.candidate_key_source, "fallback_fingerprint")
        self.assertEqual(first.candidate_key, repeated.candidate_key)
        self.assertNotEqual(first.candidate_key, second.candidate_key)

    def test_fallback_fingerprint_requires_non_name_identity_fields(self):
        with self.assertRaises(ValueError):
            CandidateVisibleProfile.from_visible_fields({"display_name": "Name Only"})

    def test_fallback_fingerprint_source_cannot_be_overridden(self):
        profile = matching_profile(platform_candidate_id="", candidate_key_source="platform_id")

        self.assertEqual(profile.candidate_key_source, "fallback_fingerprint")

    def test_age_is_local_only_and_does_not_affect_ai_input_or_fingerprint(self):
        first = matching_profile(platform_candidate_id="", age_or_age_range="22")
        second = matching_profile(platform_candidate_id="", age_or_age_range="45")
        provider = StaticAIProvider(decision="PASS")
        directory, service = service_with(provider)
        self.addCleanup(directory.cleanup)

        service.screen(matching_profile(age_or_age_range="AGE_FIELD_SHOULD_NOT_LEAK"), matching_policy())

        self.assertEqual(first.candidate_key, second.candidate_key)
        self.assertEqual(first.snapshot_hash(), second.snapshot_hash())
        self.assertNotIn("AGE_FIELD_SHOULD_NOT_LEAK", repr(provider.requests[0]))

    def test_source_page_is_sanitized_and_snapshot_ignores_capture_metadata(self):
        first = matching_profile(
            source_page="https://user:example@www.zhipin.com/web/geek/recommend?debug=1#frag",
            captured_at="2026-08-07T01:00:00Z",
        )
        second = matching_profile(
            source_page="https://www.zhipin.com/web/geek/recommend?debug=2",
            captured_at="2026-08-07T02:00:00Z",
        )

        self.assertEqual(first.source_page, "https://www.zhipin.com/web/geek/recommend")
        self.assertEqual(first.snapshot_hash(), second.snapshot_hash())

    def test_concurrent_duplicate_submission_calls_fake_ai_once(self):
        directory, service = service_with(StaticAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider
        profile = matching_profile()
        policy = matching_policy()
        results = []

        def run():
            results.append(service.screen(profile, policy))

        threads = [threading.Thread(target=run), threading.Thread(target=run)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout=2)

        self.assertEqual(provider.call_count, 1)
        self.assertEqual(len(results), 2)
        self.assertTrue(all(result.state == ScreeningState.READY_TO_GREET for result in results))

    def test_ai_input_excludes_resume_contact_and_authentication_data(self):
        provider = StaticAIProvider(decision="PASS")
        directory, service = service_with(provider)
        self.addCleanup(directory.cleanup)
        profile = matching_profile(
            phone="13800000000",
            email="candidate@example.com",
            cookie="TEST_COOKIE_VALUE_SHOULD_NOT_LEAK",
            token="TEST_TOKEN_VALUE_SHOULD_NOT_LEAK",
            full_resume_text="full resume must not enter AI input",
            downloaded_pdf_text="PDF resume must not enter AI input",
            visible_experience_summary="Reach me at 13900001111 or visible@example.com token:abc123",
        )

        service.screen(profile, matching_policy())
        request = provider.requests[0]
        serialized = repr(request)

        self.assertNotIn("13800000000", serialized)
        self.assertNotIn("13900001111", serialized)
        self.assertNotIn("candidate@example.com", serialized)
        self.assertNotIn("visible@example.com", serialized)
        self.assertNotIn("TEST_COOKIE_VALUE_SHOULD_NOT_LEAK", serialized)
        self.assertNotIn("TEST_TOKEN_VALUE_SHOULD_NOT_LEAK", serialized)
        self.assertNotIn("abc123", serialized)
        self.assertNotIn("full resume", serialized)
        self.assertNotIn("PDF resume", serialized)

    def test_unconfigured_real_provider_does_not_start_network_request(self):
        with self.assertRaises(AIProviderConfigurationError):
            OpenAICompatibleProvider.from_env({})


if __name__ == "__main__":
    unittest.main()
