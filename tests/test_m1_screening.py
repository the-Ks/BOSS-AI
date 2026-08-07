import tempfile
import threading
import unittest
from pathlib import Path

from boss_automation.m1_screening import (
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
        age_min=22,
        age_max=40,
        allow_age_screening=True,
    )
    data = {
        "job_key": "job-python-backend-001",
        "screening_policy_version": "policy-v1",
        "prompt_version": "m1-visible-profile-v1",
        "model_identifier": "fake-model-v1",
        "criteria": criteria,
        "job_requirements": {
            "title": "Senior Python Engineer",
            "must_have": ["Python", "FastAPI"],
        },
    }
    data.update(overrides)
    return JobScreeningPolicy(**data)


def service_with(provider):
    directory = tempfile.TemporaryDirectory()
    store = ScreeningStore(Path(directory.name) / "screening.sqlite3")
    service = M1ScreeningService(store, provider)
    return directory, service


class M1ScreeningTests(unittest.TestCase):
    def test_hard_filter_fail_skips_ai_and_records_reason(self):
        directory, service = service_with(FakeAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider

        result = service.screen(matching_profile(location="Shanghai"), matching_policy())

        self.assertEqual(provider.call_count, 0)
        self.assertEqual(result.hard_filter.status, HardFilterStatus.FAIL)
        self.assertEqual(result.state, ScreeningState.HARD_FILTER_FAILED)
        self.assertIn("location_mismatch", [reason.reason_code for reason in result.hard_filter.reasons])

    def test_hard_filter_review_skips_ai_when_required_field_is_missing(self):
        directory, service = service_with(FakeAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider

        result = service.screen(matching_profile(education=""), matching_policy())

        self.assertEqual(provider.call_count, 0)
        self.assertEqual(result.hard_filter.status, HardFilterStatus.NEEDS_REVIEW)
        self.assertEqual(result.state, ScreeningState.HARD_FILTER_REVIEW)
        self.assertIn("education_unknown", [reason.reason_code for reason in result.hard_filter.reasons])

    def test_hard_filter_pass_calls_ai_once_and_ready_to_greet(self):
        directory, service = service_with(FakeAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider

        result = service.screen(matching_profile(), matching_policy())

        self.assertEqual(provider.call_count, 1)
        self.assertEqual(result.hard_filter.status, HardFilterStatus.PASS)
        self.assertEqual(result.ai_result.decision, "PASS")
        self.assertEqual(result.state, ScreeningState.READY_TO_GREET)
        self.assertIn(ScreeningState.AI_PASSED, [entry.state for entry in result.state_history])

    def test_same_candidate_job_snapshot_and_versions_reuse_ai_cache(self):
        directory, service = service_with(FakeAIProvider(decision="PASS"))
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
        directory, service = service_with(FakeAIProvider(decision="PASS"))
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
        directory, service = service_with(FakeAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider
        profile = matching_profile()

        service.screen(profile, matching_policy(job_key="job-python-backend-001"))
        service.screen(profile, matching_policy(job_key="job-python-backend-002"))

        self.assertEqual(provider.call_count, 2)

    def test_candidate_snapshot_change_allows_new_ai_screening(self):
        directory, service = service_with(FakeAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider
        policy = matching_policy()

        service.screen(matching_profile(), policy)
        service.screen(matching_profile(visible_skills=["Python", "FastAPI", "PostgreSQL", "Redis"]), policy)

        self.assertEqual(provider.call_count, 2)

    def test_policy_or_prompt_version_change_allows_new_ai_screening(self):
        directory, service = service_with(FakeAIProvider(decision="PASS"))
        self.addCleanup(directory.cleanup)
        provider = service.ai_provider
        profile = matching_profile()

        service.screen(profile, matching_policy(screening_policy_version="policy-v1"))
        service.screen(profile, matching_policy(screening_policy_version="policy-v2"))
        service.screen(profile, matching_policy(prompt_version="m1-visible-profile-v2"))

        self.assertEqual(provider.call_count, 3)

    def test_ai_reject_and_review_do_not_become_ready_to_greet(self):
        for decision, expected_state in [
            ("REJECT", ScreeningState.AI_REJECTED),
            ("REVIEW", ScreeningState.AI_REVIEW),
        ]:
            directory, service = service_with(FakeAIProvider(decision=decision))
            self.addCleanup(directory.cleanup)
            result = service.screen(matching_profile(platform_candidate_id="id-" + decision), matching_policy())
            self.assertEqual(result.state, expected_state)
            self.assertNotEqual(result.state, ScreeningState.READY_TO_GREET)

    def test_ai_timeout_exception_and_invalid_payload_never_default_to_pass(self):
        cases = [
            FakeAIProvider(exception=TimeoutError("timeout")),
            FakeAIProvider(raw_response="{bad json"),
            FakeAIProvider(payload={"decision": "PASS", "fit_score": 101}),
            FakeAIProvider(payload={"decision": "PASS", "fit_score": 80, "reason": "ok"}),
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
        directory, service = service_with(FakeAIProvider(decision="PASS", delay_seconds=0.05))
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
        provider = FakeAIProvider(decision="PASS")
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
