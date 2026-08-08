const assert = require("assert");
const fs = require("fs");
const path = require("path");

const calibration = require("../browser_extension/dom_calibration.js");
const evidence = require("../browser_extension/calibration_evidence.js");
const protocol = require("../browser_extension/screening_protocol.js");

async function main() {
  const scannerSource = fs.readFileSync(path.join(__dirname, "../browser_extension/dom_calibration.js"), "utf8");
  [".click(", ".focus(", ".blur(", ".submit(", ".scrollIntoView(", ".dispatchEvent(", "KeyboardEvent", "MouseEvent", "TouchEvent", ".innerHTML", ".innerText"].forEach((needle) => {
    assert(!scannerSource.includes(needle), `readonly scanner must not use ${needle}`);
  });
  assert(!/window\.open\s*\(/.test(scannerSource));
  assert(!/history\.(pushState|replaceState|go|back|forward)\s*\(/.test(scannerSource));

  calibration._test.resetSessionForTests("fixed-test-secret");
  const selector = {
    selector_type: "attribute",
    expression: "article[data-candidate-id]",
    match_count: 1,
    unique: true,
    field_source: "candidate_card_boundary",
    stability_judgement: "CANDIDATE_STABLE_ATTRIBUTE_NAME_ONLY",
    evidence: "anonymous fixture",
    contains_suspected_dynamic_value: false,
    confidence: "MEDIUM",
    unknown_reason: "WAITING_FOR_MANUAL_CALIBRATION_EXPORT",
    frozen: false,
  };
  const snapshot = {
    href: "https://www.zhipin.com/web/geek/recommend/123456789?token=raw-token#candidate-1",
    title: "BOSS anonymous fixture",
    page_kind: "candidate_list",
    frames: [{ index: 0, same_origin: true, safely_accessible: true }],
    platform_id_attribute_name: "data-candidate-id",
    platform_id_value_format: "OPAQUE_TOKEN",
    cards: [{
      selector,
      platform_id: "raw-platform-id-001",
      fields: {
        display_name: "Fixture Name",
        current_title: "Python Backend Engineer",
        expected_title: "Senior Backend Engineer",
        location: "Shenzhen",
        education: "Bachelor",
        experience_years: "3-5 years",
        salary_expectation: "15-25K",
        age_or_age_range: "32 years old",
        visible_experience_summary: "Contact phone 13800000000 email fixture@example.com wx:fixturewx should be typed only",
        visible_skills: "Python",
        activity_status: "active today",
      },
      sources: { education: "text", salary_expectation: "text" },
    }],
    greeting_controls: [{ selector, visible: true, disabled: false }],
  };
  const report = await calibration.buildCalibrationReport(snapshot, { captured_at: "2026-08-07T00:00:00Z" });
  const serialized = JSON.stringify(report);
  assert.equal(report.schema_version, "dom_calibration_report.v2");
  assert.equal(report.source_report_schema_version, "dom_calibration_report.v1");
  assert.equal(report.phase_status, "M2_A2_EVIDENCE_COLLECTION_READY");
  assert.equal(report.evidence_status, "CALIBRATION_EVIDENCE_INSUFFICIENT");
  assert.equal(report.page_kind, "candidate_list");
  assert.equal(report.path_template, "/web/geek/recommend/{numeric_id}");
  assert.equal(report.real_selector_frozen, false);
  assert.equal(report.evidence_collection_ready, true);
  assert.equal(report.selector_status, "CALIBRATION_EVIDENCE_INSUFFICIENT");
  assert.equal(report.candidate_card_evidence.status, "CALIBRATION_EVIDENCE_INSUFFICIENT");
  assert.equal(report.greeting_control_evidence.relative_to_card_required, true);
  assert.equal(report.greeting_control_evidence.frozen, false);
  assert.equal(report.page_classifier_evidence.path_or_title_alone_sufficient, false);
  assert.equal(report.privacy_validation_result.ok, true);
  assert(report.platform_id.hashed_samples.length === 1);
  assert(!serialized.includes("raw-platform-id-001"));
  assert(!serialized.includes("fixed-test-secret"));
  assert(!serialized.includes("13800000000"));
  assert(!serialized.includes("fixture@example.com"));
  assert(!serialized.includes("32 years old"));
  assert(!serialized.includes("?token="));
  assert(!serialized.includes("#candidate"));
  assert(!serialized.includes("Contact phone"));

  const second = await calibration.buildCalibrationReport(snapshot, { captured_at: "2026-08-07T00:00:01Z" });
  assert.equal(second.platform_id.stable_across_repeated_scan, true);

  const badReport = { schema_version: "dom_calibration_report.v1", full_card_text: "phone 13800000000" };
  const badPrivacy = calibration.validateReportPrivacy(badReport);
  assert.equal(badPrivacy.ok, false);
  assert(badPrivacy.blocked_categories.includes("phone"));

  const strictRejected = evidence.validateCalibrationReportInput({
    schema_version: "dom_calibration_report.v1",
    page_origin: "https://www.zhipin.com",
    path_template: "/web/chat/recommend",
    page_kind: "candidate_list",
    candidate_card_count: 2,
    unexpected: true,
    privacy_validation_result: { ok: true, blocked_categories: [] },
  });
  assert.equal(strictRejected.ok, false);
  assert.equal(strictRejected.error_code, "CALIBRATION_REPORT_REJECTED");

  const overlongRejected = evidence.validateCalibrationReportInput({
    schema_version: "dom_calibration_report.v1",
    page_origin: "https://www.zhipin.com",
    path_template: "/web/chat/recommend",
    page_kind: "candidate_list",
    candidate_card_count: 2,
    title_type: "x".repeat(900),
    privacy_validation_result: { ok: true, blocked_categories: [] },
  });
  assert.equal(overlongRejected.ok, false);

  const hugeArrayRejected = evidence.validateCalibrationReportInput({
    schema_version: "dom_calibration_report.v1",
    page_origin: "https://www.zhipin.com",
    path_template: "/web/chat/recommend",
    page_kind: "candidate_list",
    candidate_card_count: 2,
    frames: Array.from({ length: 90 }, (_, index) => ({ index })),
    privacy_validation_result: { ok: true, blocked_categories: [] },
  });
  assert.equal(hugeArrayRejected.ok, false);

  const privacyRejected = evidence.validateCalibrationReportInput({
    schema_version: "dom_calibration_report.v1",
    page_origin: "https://www.zhipin.com",
    path_template: "/web/chat/recommend",
    page_kind: "candidate_list",
    candidate_card_count: 2,
    title_type: "phone 13800000000",
    privacy_validation_result: { ok: true, blocked_categories: [] },
  });
  assert.equal(privacyRejected.ok, false);
  assert.equal(privacyRejected.error_code, "PRIVACY_VALIDATION_FAILED");

  const stateClassReport = {
    schema_version: "dom_calibration_report.v1",
    captured_at: "2026-08-07T00:00:00Z",
    page_origin: "https://www.zhipin.com",
    path_template: "/web/chat/recommend",
    page_kind: "candidate_list",
    title_type: "BOSS_RECRUITING_TITLE",
    frame_count: 1,
    frames: [{ index: 0, same_origin: true, safely_accessible: true }],
    candidate_card_count: 2,
    candidate_card_selector_candidates: [
      { expression: "dl.menu-geeksearch", match_count: 1, global_match_count: 1, frame_match_count: 1, frame_index: 0, frozen: false },
      { expression: "dl.menu-geek-manage", match_count: 1, global_match_count: 1, frame_match_count: 1, frame_index: 0, frozen: false },
    ],
    fields: {},
    platform_id: {
      attribute_name: "UNKNOWN",
      exists: false,
      value_format: "UNKNOWN",
      hashed_samples: [],
      stable_across_repeated_scan: false,
    },
    greeting_control: {
      selector_candidates: [{ expression: "a", match_count: 21, global_match_count: 21, frame_match_count: 21, within_card_match_count: 1, frame_index: 0, frozen: false }],
      count: 2,
      visible_count: 2,
      disabled_count: 0,
    },
    selector_status: "WAITING_FOR_MANUAL_CALIBRATION_EXPORT",
    real_selector_frozen: false,
    calibration_evidence_obtained: false,
    privacy_rules: [],
    filtered_fields: [],
    unknowns: [
      "real_candidate_card_selector",
      "real_platform_id_attribute",
      "real_greeting_control_selector",
      "real_field_selectors",
      "real_page_kind_classifier",
    ],
    scanner_version: "anonymous-v1-fixture",
    privacy_validation_result: { ok: true, blocked_categories: [] },
  };

  const firstSample = await evidence.addReportToSampleSet(null, stateClassReport);
  assert.equal(firstSample.ok, true);
  assert.equal(firstSample.duplicate, false);
  assert.equal(firstSample.summary.independent_sample_count, 1);
  assert.equal(firstSample.summary.real_selector_frozen, false);
  assert.equal(firstSample.summary.card_boundary_evidence_status, "SINGLE_SAMPLE_INSUFFICIENT");
  assert.equal(firstSample.summary.greeting_control_evidence_status, "GENERIC_ANCHOR_REJECTED");
  assert.equal(firstSample.sample.generic_anchor_rejected, true);
  assert.deepEqual(firstSample.sample.card_selector_expressions, ["dl.menu-geeksearch", "dl.menu-geek-manage"]);

  const duplicateSample = await evidence.addReportToSampleSet(firstSample.sample_set, {
    ...stateClassReport,
    captured_at: "2026-08-07T00:00:01Z",
  });
  assert.equal(duplicateSample.ok, true);
  assert.equal(duplicateSample.duplicate, true);
  assert.equal(duplicateSample.summary.independent_sample_count, 1);
  assert.equal(duplicateSample.summary.duplicate_sample_count, 1);

  const pathOnly = await evidence.normalizeReportToSample({
    ...stateClassReport,
    candidate_card_count: 0,
    candidate_card_selector_candidates: [],
    greeting_control: { selector_candidates: [], count: 0, visible_count: 0, disabled_count: 0 },
  });
  assert.equal(pathOnly.ok, true);
  assert.equal(pathOnly.sample.page_classifier_status, "PATH_OR_TITLE_ONLY_INSUFFICIENT");

  assert.equal(evidence._test.genericAnchorRejected(stateClassReport), true);

  const request = protocol.buildScreeningRequest({
    job_key: "job-python-backend-001",
    screening_policy_version: "policy-v1",
    extension_candidate_id: "popup-row-1",
    platform_candidate_id: "raw-platform-id-001",
    visible_fields: {
      current_title: "Python Backend Engineer",
      raw_visible_fields: "must drop",
      age_or_age_range: "must drop",
      extension_candidate_id: "must drop",
    },
  });
  assert.equal(request.schema_version, "extension_screening_request.v1");
  assert.equal(request.extension_candidate_id, "popup-row-1");
  assert.equal(request.visible_fields.current_title, "Python Backend Engineer");
  assert(!Object.prototype.hasOwnProperty.call(request.visible_fields, "raw_visible_fields"));
  assert(!Object.prototype.hasOwnProperty.call(request.visible_fields, "age_or_age_range"));
  assert(!Object.prototype.hasOwnProperty.call(request.visible_fields, "extension_candidate_id"));

  const blocked = protocol.normalizeScreeningResult({
    schema_version: "extension_screening_result.v1",
    request_id: "req-1",
    current_state: "ai_rejected",
    preview_allowed: true,
    fit_score: 100,
  });
  assert.equal(blocked.preview_allowed, false);
  assert.equal(blocked.error_code, "RUNNER_PREVIEW_CONTRACT_VIOLATION");

  const ready = protocol.normalizeScreeningResult({
    schema_version: "extension_screening_result.v1",
    request_id: "req-2",
    current_state: "ready_to_greet",
    preview_allowed: true,
    simulation_preview_allowed: false,
    fit_score: 88,
  });
  assert.equal(ready.preview_allowed, true);
  assert.equal(ready.send_action_available, false);

  const simulation = protocol.normalizeScreeningResult({
    schema_version: "extension_screening_result.v1",
    request_id: "req-3",
    current_state: "ai_simulation",
    preview_allowed: false,
    simulation_preview_allowed: true,
  });
  assert.equal(simulation.preview_allowed, false);
  assert.equal(simulation.simulation_preview_allowed, true);

  const fixture = fs.readFileSync(path.join(__dirname, "fixtures/m2a_anonymous_candidate_list.html"), "utf8");
  assert(fixture.includes("data-candidate-id"));
  assert(!/1[3-9]\d{9}/.test(fixture));
  assert(!/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(fixture));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
