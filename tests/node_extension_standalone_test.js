const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "../browser_extension");
const protocol = require(path.join(root, "message_protocol.js"));

const ALLOWED_TAB = Object.freeze({ id: 7, windowId: 2, url: "https://www.zhipin.com/web/chat/recommend", title: "BOSS" });

function readExtensionFile(name) {
  return fs.readFileSync(path.join(root, name), "utf8");
}

function listResponse(count = 2) {
  const profiles = [];
  for (let index = 0; index < count; index += 1) {
    profiles.push({
      schema_version: "candidate_list_visible_profile.v1",
      session_candidate_key: `session-candidate-${String(index + 1).padStart(3, "0")}`,
      session_candidate_key_source: "session_ordinal",
      display_name: { state: "PRESENT", value: `候选人${index + 1}`, reason_code: "OK" },
      fields: {
        age: { state: "PRESENT", value: "28岁", reason_code: "OK" },
        work_years: { state: "PRESENT", value: "5年", reason_code: "OK" },
        education: { state: "PRESENT", value: "本科", reason_code: "OK" },
        job_status: { state: "PRESENT", value: "离职-随时到岗", reason_code: "OK" },
        activity_status: { state: "PRESENT", value: "今日活跃", reason_code: "OK" },
        expected_city: { state: "PRESENT", value: "深圳", reason_code: "OK" },
        expected_position: { state: "PRESENT", value: "后端工程师", reason_code: "OK" },
        expected_salary: { state: "PRESENT", value: "20-30K", reason_code: "OK" },
        advantage_summary: { state: "TRUNCATED_OR_PARTIAL", value: "熟悉 Python…", reason_code: "OK" },
        skill_tags: { state: "PRESENT", value: ["Python"], reason_code: "OK" },
        recent_work_summary: { state: "PRESENT", value: ["最近公司 · 后端"], reason_code: "OK" },
        education_summary: { state: "PRESENT", value: ["某大学 · 计算机"], reason_code: "OK" },
      },
      prescreen_status: "NOT_RUN",
      raw_platform_id_exported: false,
      storage_exported: false,
      log_exported: false,
    });
  }
  return {
    ok: true,
    candidate_list: {
      ok: true,
      schema_version: "candidate_list_visible_profiles.v1",
      captured_at: "2026-08-15T00:00:00.000Z",
      source: "CURRENT_VISIBLE_CANDIDATE_LIST",
      visible_candidate_count: profiles.length,
      profiles,
      writes_storage: false,
      writes_logs: false,
      writes_reports: false,
      writes_network: false,
      ai_prescreen_run: false,
      real_action_performed: false,
    },
  };
}

function readinessResponse(overrides = {}) {
  return {
    ok: true,
    readiness: {
      schema_version: "readonly_readiness.v1",
      content_bridge_version: "m2a-content-bridge-list-card-v1",
      supported_frame_ready: true,
      supported_candidate_list_reader: true,
      ...overrides,
    },
  };
}

function loadBackground(options = {}) {
  const listeners = { message: [], installed: [], startup: [], tabsActivated: [], tabsUpdated: [], tabsRemoved: [] };
  const storage = { local: {}, session: {} };
  function area(bucket) {
    return {
      get(keys, cb) {
        const out = {};
        (Array.isArray(keys) ? keys : [keys]).forEach((key) => { if (Object.prototype.hasOwnProperty.call(bucket, key)) out[key] = bucket[key]; });
        cb(out);
      },
      set(values, cb) { Object.assign(bucket, values || {}); if (cb) cb(); },
    };
  }
  const sentMessages = [];
  const queryResponses = Array.isArray(options.queryResponses) ? options.queryResponses.slice() : [];
  const sendHandlers = Array.isArray(options.sendHandlers) ? options.sendHandlers.slice() : [];
  const chromeMock = {
    storage: { local: area(storage.local), session: area(storage.session) },
    runtime: {
      lastError: null,
      onMessage: { addListener(fn) { listeners.message.push(fn); } },
      onInstalled: { addListener(fn) { listeners.installed.push(fn); } },
      onStartup: { addListener(fn) { listeners.startup.push(fn); } },
    },
    sidePanel: { setPanelBehavior() { return Promise.resolve(); } },
    tabs: {
      onActivated: { addListener(fn) { listeners.tabsActivated.push(fn); } },
      onUpdated: { addListener(fn) { listeners.tabsUpdated.push(fn); } },
      onRemoved: { addListener(fn) { listeners.tabsRemoved.push(fn); } },
      query: async () => (queryResponses.length ? queryResponses.shift() : [ALLOWED_TAB]),
      update: async (_tabId, _payload) => ALLOWED_TAB,
      create: async () => ALLOWED_TAB,
      sendMessage(tabId, message, _options, callback) {
        sentMessages.push({ tabId, message });
        const handler = sendHandlers.length ? sendHandlers.shift() : { ok: false, error_code: "NO_HANDLER" };
        const finish = (value) => callback(value && Object.prototype.hasOwnProperty.call(value, "response") ? value.response : value);
        if (handler && handler.lastError) {
          chromeMock.runtime.lastError = { message: handler.lastError };
          finish(handler.response || null);
          chromeMock.runtime.lastError = null;
          return;
        }
        if (typeof handler === "function") {
          const result = handler({ tabId, message, storage, sentMessages });
          if (result && typeof result.then === "function") result.then(finish);
          else finish(result);
        } else {
          finish(handler);
        }
      },
    },
  };
  assert.equal(chromeMock.tabs.captureVisibleTab, undefined);
  const context = vm.createContext({ console, chrome: chromeMock, TextEncoder, setTimeout, clearTimeout, URL });
  context.globalThis = context;
  context.importScripts = (...files) => files.forEach((file) => vm.runInContext(readExtensionFile(file), context, { filename: file }));
  vm.runInContext(readExtensionFile("background.js"), context, { filename: "background.js" });
  return { context, listeners, storage, sentMessages };
}

function sendBackground(listener, message) {
  return new Promise((resolve) => {
    const keepOpen = listener(message, {}, resolve);
    assert.equal(keepOpen, true);
  });
}

class FakeElement {
  constructor(id = "") {
    this.id = id;
    this.value = "";
    this._textContent = "";
    this.disabled = false;
    this.className = "";
    this.children = [];
    this.listeners = {};
  }
  get textContent() { return this._textContent; }
  set textContent(value) {
    this._textContent = String(value || "");
    this.children = [];
  }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  async click() { if (this.listeners.click) await this.listeners.click({ type: "click" }); }
  appendChild(child) { this.children.push(child); return child; }
}

async function sidePanelClickFlow() {
  const ids = [
    "phaseLine", "phaseHint", "runtimeBadge", "routeSummary", "pageStatus", "listReadStatus", "visibleCandidateCount", "aiPrescreenStatus", "realActionStatus",
    "jobKey", "jobTitle", "locations", "titleKeywords", "mustHave", "saveSettings", "openBoss", "candidateListStatus", "readCurrentCandidateListCards",
    "clearCandidateListCards", "candidateListSummary", "candidateListFieldIssues", "candidateCards", "startScreening", "pause", "resume", "clearLogs", "logs",
  ];
  const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
  const sent = [];
  const responses = [
    { ok: true, settings: {}, runtime: { phase: "M2-A.4", runtime_state: "IDLE", page_status: {}, route_status: {} }, candidate_list: { schema_version: "candidate_list_visible_profiles.v1", profiles: [] }, candidate_list_summary: { status: "EMPTY", reason_code: "NOT_READ", visible_candidate_count: 0 }, logs: [] },
    { ok: true, ...listResponse(2), candidate_list_summary: { status: "READY", reason_code: "OK", visible_candidate_count: 2, missing_or_partial_field_count: 1 } },
    { ok: true, settings: {}, runtime: { phase: "M2-A.4", runtime_state: "IDLE", page_status: {}, route_status: {} }, candidate_list: listResponse(2).candidate_list, candidate_list_summary: { status: "READY", reason_code: "OK", visible_candidate_count: 2, missing_or_partial_field_count: 1 }, logs: [] },
  ];
  const documentMock = {
    getElementById(id) { return elements.get(id) || new FakeElement(id); },
    createElement() { return new FakeElement(); },
  };
  const chromeMock = {
    runtime: {
      lastError: null,
      sendMessage(message, cb) { sent.push(message); cb(responses.shift() || { ok: false, error_code: "NO_RESPONSE" }); },
    },
  };
  const context = vm.createContext({ console, document: documentMock, chrome: chromeMock, setTimeout, clearTimeout });
  context.globalThis = context;
  ["settings_schema.js", "runtime_state.js", "message_protocol.js", "ui_text_zh_cn.js", "side_panel.js"].forEach((file) => vm.runInContext(readExtensionFile(file), context, { filename: file }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  await elements.get("readCurrentCandidateListCards").click();
  assert.equal(sent.map((item) => item.type).join(","), "GET_STATUS,READ_CURRENT_CANDIDATE_LIST_CARDS,GET_STATUS");
  assert.equal(elements.get("candidateListSummary").textContent, "2");
  assert.equal(elements.get("candidateCards").children.length, 2);
  assert(!JSON.stringify(sent).includes("候选人1"));
}


async function sidePanelDoubleClickFlow() {
  const ids = [
    "phaseLine", "phaseHint", "runtimeBadge", "routeSummary", "pageStatus", "listReadStatus", "visibleCandidateCount", "aiPrescreenStatus", "realActionStatus",
    "jobKey", "jobTitle", "locations", "titleKeywords", "mustHave", "saveSettings", "openBoss", "candidateListStatus", "readCurrentCandidateListCards",
    "clearCandidateListCards", "candidateListSummary", "candidateListFieldIssues", "candidateCards", "startScreening", "pause", "resume", "clearLogs", "logs",
  ];
  const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
  const sent = [];
  let resolveRead;
  const readResponse = new Promise((resolve) => { resolveRead = resolve; });
  const responses = [
    { ok: true, settings: {}, runtime: { phase: "M2-A.4", runtime_state: "IDLE", page_status: {}, route_status: {} }, candidate_list: { schema_version: "candidate_list_visible_profiles.v1", profiles: [] }, candidate_list_summary: { status: "EMPTY", reason_code: "NOT_READ", visible_candidate_count: 0 }, logs: [] },
    readResponse,
    { ok: true, settings: {}, runtime: { phase: "M2-A.4", runtime_state: "IDLE", page_status: {}, route_status: {} }, candidate_list: listResponse(1).candidate_list, candidate_list_summary: { status: "READY", reason_code: "OK", visible_candidate_count: 1, missing_or_partial_field_count: 0 }, logs: [] },
  ];
  const documentMock = {
    getElementById(id) { return elements.get(id) || new FakeElement(id); },
    createElement() { return new FakeElement(); },
  };
  const chromeMock = {
    runtime: {
      lastError: null,
      sendMessage(message, cb) {
        sent.push(message);
        const response = responses.shift() || { ok: false, error_code: "NO_RESPONSE" };
        if (response && typeof response.then === "function") response.then(cb);
        else cb(response);
      },
    },
  };
  const context = vm.createContext({ console, document: documentMock, chrome: chromeMock, setTimeout, clearTimeout });
  context.globalThis = context;
  ["settings_schema.js", "runtime_state.js", "message_protocol.js", "ui_text_zh_cn.js", "side_panel.js"].forEach((file) => vm.runInContext(readExtensionFile(file), context, { filename: file }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  const firstClick = elements.get("readCurrentCandidateListCards").click();
  await elements.get("readCurrentCandidateListCards").click();
  assert.equal(sent.filter((item) => item.type === "READ_CURRENT_CANDIDATE_LIST_CARDS").length, 1);
  resolveRead({ ok: true, ...listResponse(1), candidate_list_summary: { status: "READY", reason_code: "OK", visible_candidate_count: 1, missing_or_partial_field_count: 0 } });
  await firstClick;
}
async function main() {
  const manifest = JSON.parse(readExtensionFile("manifest.json"));
  assert.deepEqual(manifest.permissions.sort(), ["sidePanel", "storage", "tabs"].sort());
  assert.equal(manifest.host_permissions.length, 1);
  assert.equal(manifest.host_permissions[0], "https://*.zhipin.com/*");
  assert.equal(manifest.content_scripts.length, 1);
  assert.deepEqual(manifest.content_scripts[0].js, ["message_protocol.js", "list_card_reader.js", "content.js"]);
  assert.equal(manifest.content_scripts[0].all_frames, false);
  assert(!JSON.stringify(manifest).includes("activeTab"));
  assert(!JSON.stringify(manifest).includes("render_source_probe"));

  assert.equal(protocol.validateMessage(protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("CLEAR_CANDIDATE_LIST_CARDS", "side_panel")).ok, true);
  ["READONLY_SCAN", "READ_CURRENT_VISIBLE_CANDIDATE_FIELDS", "CAPTURE_CURRENT_CANVAS_FRAME", "START_GRAPHICAL_DETAIL_REGION_SELECTION", "ARM_RENDER_SOURCE_PROBE"].forEach((type) => {
    assert.equal(protocol.validateMessage(protocol.makeMessage(type, "side_panel")).ok, false, `${type} must be removed`);
  });

  const bg = loadBackground({ sendHandlers: [readinessResponse(), listResponse(2)] });
  const response = await sendBackground(bg.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "list-1" }));
  assert.equal(response.ok, true);
  assert.equal(response.candidate_list.visible_candidate_count, 2);
  assert.equal(bg.sentMessages.map((item) => item.message.type).join(","), "READINESS_PROBE,READ_CURRENT_CANDIDATE_LIST_CARDS");
  const storedText = JSON.stringify(bg.storage);
  assert(!storedText.includes("候选人1"));
  assert(!storedText.includes("Python"));

  const bad = loadBackground({ sendHandlers: [readinessResponse(), { ok: true, candidate_list: { schema_version: "bad", profiles: [] } }] });
  const badResponse = await sendBackground(bad.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "bad" }));
  assert.equal(badResponse.ok, false);
  assert.equal(badResponse.error_code, "LIST_CARD_SCHEMA_INVALID");

  let release;
  const pending = new Promise((resolve) => { release = resolve; });
  const concurrent = loadBackground({ sendHandlers: [readinessResponse(), () => pending] });
  const first = sendBackground(concurrent.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "slow" }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  const second = await sendBackground(concurrent.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "second" }));
  assert.equal(second.ok, false);
  assert.equal(second.error_code, "LIST_CARD_READ_ALREADY_IN_PROGRESS");
  release(listResponse(1));
  assert.equal((await first).ok, true);


  const lastErrorBg = loadBackground({ sendHandlers: [readinessResponse(), { lastError: "port closed" }] });
  const lastErrorResponse = await sendBackground(lastErrorBg.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "last-error" }));
  assert.equal(lastErrorResponse.ok, false);
  assert.equal(lastErrorResponse.error_code, "MESSAGE_PORT_CLOSED");

  const changedTab = { ...ALLOWED_TAB, url: "https://www.zhipin.com/web/chat/other" };
  const tabSwitchBg = loadBackground({ queryResponses: [[ALLOWED_TAB], [changedTab]], sendHandlers: [readinessResponse()] });
  const tabSwitchResponse = await sendBackground(tabSwitchBg.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "tab-switch" }));
  assert.equal(tabSwitchResponse.ok, false);
  assert.equal(tabSwitchResponse.error_code, "ACTIVE_TAB_CHANGED");

  let releaseAfterClear;
  const delayed = new Promise((resolve) => { releaseAfterClear = resolve; });
  const clearBg = loadBackground({ sendHandlers: [readinessResponse(), () => delayed] });
  const staleFirst = sendBackground(clearBg.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "clear-slow" }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  const clearResponse = await sendBackground(clearBg.listeners.message[0], protocol.makeMessage("CLEAR_CANDIDATE_LIST_CARDS", "side_panel"));
  assert.equal(clearResponse.ok, true);
  assert.equal(clearResponse.candidate_list.reason_code, "CLEARED");
  releaseAfterClear(listResponse(1));
  const staleResponse = await staleFirst;
  assert.equal(staleResponse.ok, false);
  assert.equal(staleResponse.error_code, "STALE_LIST_CARD_RESPONSE_IGNORED");
  await sidePanelClickFlow();
  await sidePanelDoubleClickFlow();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
