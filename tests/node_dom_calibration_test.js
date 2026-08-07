const assert = require("assert");
const fs = require("fs");
const path = require("path");

const calibration = require("../browser_extension/dom_calibration.js");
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
  assert.equal(report.schema_version, "dom_calibration_report.v1");
  assert.equal(report.page_kind, "candidate_list");
  assert.equal(report.path_template, "/web/geek/recommend/{numeric_id}");
  assert.equal(report.real_selector_frozen, false);
  assert.equal(report.selector_status, "WAITING_FOR_MANUAL_CALIBRATION_EXPORT");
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
