const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "../browser_extension");
const settings = require(path.join(root, "settings_schema.js"));
const runtime = require(path.join(root, "runtime_state.js"));
const audit = require(path.join(root, "audit_log.js"));
const tabs = require(path.join(root, "tab_controller.js"));
const protocol = require(path.join(root, "message_protocol.js"));
const adapter = require(path.join(root, "screening_adapter.js"));

async function main() {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  assert.equal(manifest.side_panel.default_path, "side_panel.html");
  assert(!manifest.action.default_popup);
  assert.deepEqual(manifest.host_permissions, ["https://*.zhipin.com/*"]);
  assert(!manifest.permissions.includes("cookies"));
  assert(!manifest.permissions.includes("history"));
  assert(!manifest.permissions.includes("webRequest"));

  const productionFiles = [
    "manifest.json",
    "background.js",
    "content.js",
    "side_panel.html",
    "side_panel.js",
    "side_panel.css",
    "settings_schema.js",
    "runtime_state.js",
    "audit_log.js",
    "tab_controller.js",
    "message_protocol.js",
    "screening_adapter.js",
    "calibration_evidence.js",
  ];
  for (const file of productionFiles) {
    const source = fs.readFileSync(path.join(root, file), "utf8");
    assert(!source.includes("127.0.0.1"), `${file} must not contain loopback address`);
    assert(!source.includes("localhost"), `${file} must not contain localhost`);
    assert(!source.includes("8765"), `${file} must not contain local panel port`);
  }

  const migrated = settings.migrateSettings({
    schema_version: settings.SCHEMA_VERSION,
    panel_url: "ignored legacy",
    csrf_token: "ignored legacy",
    job_profile: { job_key: "job-1", title: "Backend" },
  });
  assert.equal(migrated.ok, true);
  assert.deepEqual(migrated.migrated_legacy_fields.sort(), ["csrf_token", "panel_url"]);
  assert(!Object.prototype.hasOwnProperty.call(migrated.settings, "panel_url"));

  const badUnknown = settings.validateSettings({
    schema_version: settings.SCHEMA_VERSION,
    job_profile: { job_key: "job-1", unexpected: true },
  });
  assert.equal(badUnknown.ok, false);
  assert(badUnknown.errors.some((item) => item.includes("unknown job_profile field")));

  const badEnums = settings.validateSettings({
    schema_version: settings.SCHEMA_VERSION,
    automation_preferences: { mode: "real_send", allow_real_greeting: true },
    ai_connection: { state: "real-provider" },
    screening_policy: { age_screening_enabled: true },
  });
  assert.equal(badEnums.ok, false);
  assert(badEnums.errors.includes("allow_real_greeting is not authorized before M2-B"));
  assert(badEnums.errors.includes("age_screening_enabled is frozen and must remain false"));

  const normalized = settings.normalizeSettings({
    schema_version: settings.SCHEMA_VERSION,
    job_profile: { must_have: Array.from({ length: 40 }, (_, index) => `skill-${index}`) },
  });
  assert.equal(normalized.job_profile.must_have.length, 20);

  const state = runtime.defaultRuntimeState();
  assert.equal(state.stage_status, "M2_A2_EVIDENCE_COLLECTION_READY");
  assert.equal(state.calibration_status.selector_status, "CALIBRATION_EVIDENCE_INSUFFICIENT");
  assert.equal(state.calibration_status.next_required_status, "WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS");
  assert.equal(state.screening_engine.state, "NOT_MIGRATED");
  assert.equal(state.screening_engine.reason, "SCREENING_ENGINE_NOT_MIGRATED");
  assert.equal(state.permissions.real_greeting_allowed, false);

  const logs = Array.from({ length: 130 }, (_, index) => audit.appendLog([], "info", `event-${index}`, "phone 13800000000 token=abc")[0])
    .reduce((items, item) => audit.appendLog(items, "info", item.event, item.message), []);
  assert(logs.length <= audit.MAX_LOGS);
  assert(!JSON.stringify(logs).includes("13800000000"));
  assert(!JSON.stringify(logs).includes("token=abc"));

  assert.equal(tabs.isAllowedBossUrl("https://www.zhipin.com/"), true);
  assert.equal(tabs.isAllowedBossUrl("https://www.zhipin.com/web/geek/recommend"), true);
  assert.equal(tabs.isAllowedBossUrl("javascript:alert(1)"), false);
  assert.equal(tabs.isAllowedBossUrl("data:text/plain,hello"), false);
  assert.equal(tabs.isAllowedBossUrl("file:///tmp/a"), false);
  assert.equal(tabs.isAllowedBossUrl("https://evil.example/"), false);

  const calls = [];
  const mockChromeReuse = {
    tabs: {
      async query() {
        calls.push("query");
        return [
          { id: 9, windowId: 1, url: "https://www.zhipin.com/other", title: "later" },
          { id: 2, windowId: 1, url: "https://www.zhipin.com/", title: "first" },
        ];
      },
      async update(id, options) {
        calls.push(`update:${id}:${options.active}`);
        return { id, windowId: 1, url: "https://www.zhipin.com/", title: "first" };
      },
      async create() {
        throw new Error("must not create duplicate");
      },
    },
    windows: { async update() {} },
  };
  const reused = await tabs.openOrReuseBossTab(mockChromeReuse);
  assert.equal(reused.action, "reused");
  assert.equal(reused.tab.tab_id, 2);
  assert.deepEqual(calls.slice(0, 2), ["query", "update:2:true"]);

  const mockChromeCreate = {
    tabs: {
      async query() { return []; },
      async update() { throw new Error("must not update missing tab"); },
      async create(options) {
        assert.equal(options.url, tabs.DEFAULT_BOSS_URL);
        return { id: 7, windowId: 3, url: options.url, title: "BOSS" };
      },
    },
  };
  const created = await tabs.openOrReuseBossTab(mockChromeCreate);
  assert.equal(created.action, "created");
  assert.equal(created.scanned, false);

  assert.equal(protocol.validateMessage(protocol.makeMessage("GET_STATUS", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage({ schema_version: "bad", type: "GET_STATUS", sender: "side_panel" }).ok, false);
  assert.equal(protocol.validateMessage(protocol.makeMessage("GET_STATUS", "unknown")).ok, false);

  assert.equal(adapter.currentStatus().state, "NOT_MIGRATED");
  assert.equal(adapter.startAutoScreening().ok, false);
  assert.equal(adapter.canProduceGreetingReadyState(), false);

  const sampleSet = await require(path.join(root, "calibration_evidence.js")).addReportToSampleSet(null, {
    schema_version: "dom_calibration_report.v1",
    page_origin: "https://www.zhipin.com",
    path_template: "/web/chat/recommend",
    page_kind: "candidate_list",
    candidate_card_count: 1,
    candidate_card_selector_candidates: [{ expression: "dl.menu-geeksearch", match_count: 1, frozen: false }],
    greeting_control: { selector_candidates: [{ expression: "a", match_count: 21, frozen: false }], count: 1 },
    real_selector_frozen: false,
    calibration_evidence_obtained: false,
    privacy_validation_result: { ok: true, blocked_categories: [] },
  });
  assert.equal(sampleSet.ok, true);
  assert.equal(sampleSet.summary.evidence_status, "CALIBRATION_EVIDENCE_INSUFFICIENT");
  assert.equal(sampleSet.summary.next_required_status, "WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
