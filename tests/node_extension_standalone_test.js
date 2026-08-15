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

function anonymousCounts(overrides = {}) {
  return {
    recommend_list_root_count: 0,
    card_item_count: 0,
    loaded_card_count: 0,
    hidden_or_placeholder_count: 0,
    ...overrides,
  };
}

function field(value, state = "PRESENT") {
  const hasValue = Array.isArray(value) ? value.length > 0 : String(value || "").trim() !== "";
  return { state: hasValue ? state : "MISSING", value, reason_code: hasValue ? "OK" : "FIELD_NOT_VISIBLE" };
}

function makeProfile(id, index, overrides = {}) {
  const jobStatus = field(overrides.jobStatus || "离职-随时到岗");
  const workExperiences = field(overrides.work || [`最近公司${index + 1} · 后端`]);
  const educationExperiences = field(overrides.edu || [`某大学${index + 1} · 计算机`]);
  const fields = {
    age: field(overrides.age === false ? "" : (overrides.age || "28岁")),
    work_years: field(overrides.workYears === false ? "" : (overrides.workYears || "5年")),
    education: field(overrides.education === false ? "" : (overrides.education || "本科")),
    job_search_status: jobStatus,
    job_status: jobStatus,
    expected_city: field(overrides.city === false ? "" : (overrides.city || "深圳")),
    expected_position: field(overrides.position === false ? "" : (overrides.position || "后端工程师")),
    expected_salary: field(overrides.salary === false ? "" : (overrides.salary || "20-30K")),
    expectation_summary: field(overrides.expectation || "深圳 后端工程师 20-30K"),
    advantage_summary: field(overrides.advantage || "熟悉 Python…", overrides.advantageState || "TRUNCATED_OR_PARTIAL"),
    skill_tags: field(overrides.tags || ["Python"]),
    work_experiences: workExperiences,
    education_experiences: educationExperiences,
    recent_work_summary: workExperiences,
    education_summary: educationExperiences,
  };
  return {
    schema_version: "candidate_list_loaded_profile.v2",
    session_candidate_key: `session-candidate-${id}`,
    session_candidate_key_source: "session_salted_platform_hint",
    display_name: field(overrides.name || `候选人${index + 1}`),
    fields,
    prescreen_status: "NOT_RUN",
    raw_platform_id_exported: false,
    storage_exported: false,
    log_exported: false,
  };
}

function listResponse(count = 2, options = {}) {
  const start = Number(options.start || 0);
  const ids = Array.isArray(options.ids) ? options.ids : Array.from({ length: count }, (_unused, index) => String(start + index + 1).padStart(3, "0"));
  const profiles = ids.map((id, index) => makeProfile(id, start + index, (options.profileOverrides && options.profileOverrides[id]) || {}));
  const hidden = Number(options.hidden_or_placeholder_count || 0);
  return {
    ok: true,
    candidate_list: {
      ok: true,
      schema_version: "candidate_list_loaded_profiles.v2",
      captured_at: "2026-08-15T00:00:00.000Z",
      source: "CURRENT_LOADED_CANDIDATE_LIST",
      loaded_candidate_count: profiles.length,
      batch_loaded_count: profiles.length + hidden,
      batch_valid_count: profiles.length,
      new_candidate_count: 0,
      updated_candidate_count: 0,
      duplicate_candidate_count: 0,
      session_total_count: profiles.length,
      profiles,
      status: "RESULT_READY",
      reason_code: "OK",
      failure_stage: "",
      anonymous_counts: anonymousCounts({
        recommend_list_root_count: 1,
        card_item_count: profiles.length + hidden,
        loaded_card_count: profiles.length,
        hidden_or_placeholder_count: hidden,
      }),
      values_storage_scope: "content_response_to_background_volatile_to_side_panel",
      writes_storage: false,
      writes_logs: false,
      writes_reports: false,
      writes_network: false,
      ai_prescreen_run: false,
      real_action_performed: false,
    },
  };
}

function failedListResponse(reasonCode = "RECOMMEND_LIST_CARD_NOT_FOUND", failureStage = "CARD_DISCOVERY", counts = {}) {
  return {
    ok: false,
    error_code: reasonCode,
    candidate_list: {
      ok: false,
      schema_version: "candidate_list_loaded_profiles.v2",
      captured_at: "2026-08-15T00:00:00.000Z",
      source: "CURRENT_LOADED_CANDIDATE_LIST",
      loaded_candidate_count: 0,
      batch_loaded_count: 0,
      batch_valid_count: 0,
      new_candidate_count: 0,
      updated_candidate_count: 0,
      duplicate_candidate_count: 0,
      session_total_count: 0,
      profiles: [],
      status: "FAILED",
      reason_code: reasonCode,
      failure_stage: failureStage,
      anonymous_counts: anonymousCounts(counts),
      values_storage_scope: "content_response_to_background_volatile_to_side_panel",
      writes_storage: false,
      writes_logs: false,
      writes_reports: false,
      writes_network: false,
      ai_prescreen_run: false,
      real_action_performed: false,
    },
  };
}

function emptyListResponse() {
  return {
    ok: true,
    candidate_list: {
      ok: true,
      schema_version: "candidate_list_loaded_profiles.v2",
      captured_at: "2026-08-15T00:00:00.000Z",
      source: "CURRENT_LOADED_CANDIDATE_LIST",
      loaded_candidate_count: 0,
      batch_loaded_count: 0,
      batch_valid_count: 0,
      new_candidate_count: 0,
      updated_candidate_count: 0,
      duplicate_candidate_count: 0,
      session_total_count: 0,
      profiles: [],
      status: "EMPTY_LIST",
      reason_code: "EMPTY_LIST",
      failure_stage: "",
      anonymous_counts: anonymousCounts(),
      values_storage_scope: "content_response_to_background_volatile_to_side_panel",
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

function idleCandidateList() {
  return {
    schema_version: "candidate_list_loaded_profiles.v2",
    profiles: [],
    loaded_candidate_count: 0,
    status: "IDLE",
    reason_code: "NOT_READ",
    failure_stage: "",
    anonymous_counts: anonymousCounts(),
  };
}

function panelStatusResponse(candidateList = idleCandidateList(), summary = null) {
  return {
    ok: true,
    settings: {},
    runtime: { phase: "M2-A.4", runtime_state: "IDLE", page_status: {}, route_status: {} },
    candidate_list: candidateList,
    candidate_list_summary: summary || {
      status: candidateList.status || "IDLE",
      reason_code: candidateList.reason_code || "NOT_READ",
      failure_stage: candidateList.failure_stage || "",
      loaded_candidate_count: candidateList.loaded_candidate_count || 0,
      batch_loaded_count: candidateList.batch_loaded_count || 0,
      batch_valid_count: candidateList.batch_valid_count || 0,
      new_candidate_count: candidateList.new_candidate_count || 0,
      updated_candidate_count: candidateList.updated_candidate_count || 0,
      duplicate_candidate_count: candidateList.duplicate_candidate_count || 0,
      session_total_count: candidateList.session_total_count || candidateList.loaded_candidate_count || 0,
      anonymous_counts: candidateList.anonymous_counts || anonymousCounts(),
    },
    logs: [],
  };
}

function loadSidePanelHarness(responses) {
  const ids = [
    "phaseLine", "phaseHint", "runtimeBadge", "routeSummary", "pageStatus", "listReadStatus", "sessionCandidateCount", "aiPrescreenStatus", "realActionStatus",
    "jobKey", "jobTitle", "locations", "titleKeywords", "mustHave", "saveSettings", "openBoss", "candidateListStatus", "readCurrentCandidateListCards",
    "clearCandidateListCards", "batchLoadedCount", "batchNewCount", "batchUpdatedCount", "candidateListSummary", "candidateListFieldIssues", "candidateCards", "startScreening", "pause", "resume", "clearLogs", "logs",
  ];
  const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
  const sent = [];
  const pendingResponses = responses.slice();
  const documentMock = {
    getElementById(id) { return elements.get(id) || new FakeElement(id); },
    createElement() { return new FakeElement(); },
  };
  const chromeMock = {
    runtime: {
      lastError: null,
      sendMessage(message, cb) {
        sent.push(message);
        const response = pendingResponses.shift() || { ok: false, error_code: "NO_RESPONSE" };
        if (response && typeof response.then === "function") response.then(cb);
        else cb(response);
      },
    },
  };
  const context = vm.createContext({ console, document: documentMock, chrome: chromeMock, setTimeout, clearTimeout });
  context.globalThis = context;
  ["settings_schema.js", "runtime_state.js", "message_protocol.js", "ui_text_zh_cn.js", "side_panel.js"].forEach((file) => vm.runInContext(readExtensionFile(file), context, { filename: file }));
  return { elements, sent };
}

async function sidePanelClickFlow() {
  const ids = [
    "phaseLine", "phaseHint", "runtimeBadge", "routeSummary", "pageStatus", "listReadStatus", "sessionCandidateCount", "aiPrescreenStatus", "realActionStatus",
    "jobKey", "jobTitle", "locations", "titleKeywords", "mustHave", "saveSettings", "openBoss", "candidateListStatus", "readCurrentCandidateListCards",
    "clearCandidateListCards", "batchLoadedCount", "batchNewCount", "batchUpdatedCount", "candidateListSummary", "candidateListFieldIssues", "candidateCards", "startScreening", "pause", "resume", "clearLogs", "logs",
  ];
  const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
  const sent = [];
  const firstList = {
    ...listResponse(15).candidate_list,
    new_candidate_count: 15,
    updated_candidate_count: 0,
    duplicate_candidate_count: 0,
    session_total_count: 15,
  };
  const firstSummary = {
    status: "RESULT_READY",
    reason_code: "OK",
    loaded_candidate_count: 15,
    batch_loaded_count: 15,
    batch_valid_count: 15,
    new_candidate_count: 15,
    updated_candidate_count: 0,
    duplicate_candidate_count: 0,
    session_total_count: 15,
    missing_or_partial_field_count: 15,
  };
  const secondList = {
    ...listResponse(25).candidate_list,
    new_candidate_count: 10,
    updated_candidate_count: 15,
    duplicate_candidate_count: 15,
    session_total_count: 25,
  };
  const secondSummary = {
    status: "RESULT_READY",
    reason_code: "OK",
    loaded_candidate_count: 25,
    batch_loaded_count: 25,
    batch_valid_count: 25,
    new_candidate_count: 10,
    updated_candidate_count: 15,
    duplicate_candidate_count: 15,
    session_total_count: 25,
    missing_or_partial_field_count: 25,
  };
  const responses = [
    panelStatusResponse(),
    { ok: true, candidate_list: firstList, candidate_list_summary: firstSummary },
    panelStatusResponse(firstList, firstSummary),
    { ok: true, candidate_list: secondList, candidate_list_summary: secondSummary },
    panelStatusResponse(secondList, secondSummary),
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
  assert.equal(elements.get("candidateListSummary").textContent, "15");
  assert.equal(elements.get("candidateCards").children.length, 15);
  await elements.get("readCurrentCandidateListCards").click();
  assert.equal(sent.map((item) => item.type).join(","), "GET_STATUS,READ_CURRENT_CANDIDATE_LIST_CARDS,GET_STATUS,READ_CURRENT_CANDIDATE_LIST_CARDS,GET_STATUS");
  assert.equal(elements.get("batchLoadedCount").textContent, "25");
  assert.equal(elements.get("batchNewCount").textContent, "10");
  assert.equal(elements.get("batchUpdatedCount").textContent, "15");
  assert.equal(elements.get("candidateListSummary").textContent, "25");
  assert.equal(elements.get("sessionCandidateCount").textContent, "25");
  assert.equal(elements.get("candidateCards").children.length, 25);
  assert(!JSON.stringify(sent).includes("候选人1"));
}

async function sidePanelDoubleClickFlow() {
  const ids = [
    "phaseLine", "phaseHint", "runtimeBadge", "routeSummary", "pageStatus", "listReadStatus", "sessionCandidateCount", "aiPrescreenStatus", "realActionStatus",
    "jobKey", "jobTitle", "locations", "titleKeywords", "mustHave", "saveSettings", "openBoss", "candidateListStatus", "readCurrentCandidateListCards",
    "clearCandidateListCards", "batchLoadedCount", "batchNewCount", "batchUpdatedCount", "candidateListSummary", "candidateListFieldIssues", "candidateCards", "startScreening", "pause", "resume", "clearLogs", "logs",
  ];
  const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
  const sent = [];
  let resolveRead;
  const readResponse = new Promise((resolve) => { resolveRead = resolve; });
  const responses = [
    panelStatusResponse(),
    readResponse,
    panelStatusResponse(listResponse(1).candidate_list, { status: "RESULT_READY", reason_code: "OK", loaded_candidate_count: 1, missing_or_partial_field_count: 0 }),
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
  resolveRead({ ok: true, ...listResponse(1), candidate_list_summary: { status: "RESULT_READY", reason_code: "OK", loaded_candidate_count: 1, missing_or_partial_field_count: 0 } });
  await firstClick;
}

async function sidePanelFailureFlow() {
  const failure = failedListResponse("RECOMMEND_LIST_CARD_NOT_FOUND", "CARD_DISCOVERY", {
    recommend_list_root_count: 1,
    card_item_count: 0,
  }).candidate_list;
  const { elements, sent } = loadSidePanelHarness([
    panelStatusResponse(),
    { ok: false, error_code: "RECOMMEND_LIST_CARD_NOT_FOUND", candidate_list: failure, candidate_list_summary: panelStatusResponse(failure).candidate_list_summary },
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await elements.get("readCurrentCandidateListCards").click();
  assert.equal(sent.map((item) => item.type).join(","), "GET_STATUS,READ_CURRENT_CANDIDATE_LIST_CARDS");
  assert.equal(elements.get("candidateListSummary").textContent, "0");
  assert(elements.get("candidateListStatus").textContent.includes("读取失败"));
  assert(elements.get("candidateCards").children[0].textContent.includes("CARD_DISCOVERY"));
  assert(elements.get("candidateCards").children[0].textContent.includes("推荐列表中未找到已确认的候选人卡片"));
  assert(!elements.get("candidateCards").children[0].textContent.includes("尚无本次候选人列表"));
}

async function sidePanelEmptyListFlow() {
  const empty = emptyListResponse().candidate_list;
  const summary = panelStatusResponse(empty).candidate_list_summary;
  const { elements, sent } = loadSidePanelHarness([
    panelStatusResponse(),
    { ok: true, candidate_list: empty, candidate_list_summary: summary },
    panelStatusResponse(empty, summary),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await elements.get("readCurrentCandidateListCards").click();
  assert.equal(sent.map((item) => item.type).join(","), "GET_STATUS,READ_CURRENT_CANDIDATE_LIST_CARDS,GET_STATUS");
  assert.equal(elements.get("candidateListSummary").textContent, "0");
  assert.equal(elements.get("candidateListStatus").textContent, "当前页面明确为空列表。");
  assert.equal(elements.get("candidateCards").children[0].textContent, "当前页面明确为空列表。");
}

function contentPreservesReaderReason() {
  const listeners = [];
  const failure = failedListResponse("RECOMMEND_LIST_CARD_NOT_FOUND", "CARD_DISCOVERY", { recommend_list_root_count: 1 }).candidate_list;
  const windowMock = {
    location: { protocol: "https:", hostname: "www.zhipin.com", origin: "https://www.zhipin.com" },
    BossListCardReader: {
      readLoadedCandidateListCards() {
        return failure;
      },
    },
  };
  windowMock.self = windowMock;
  windowMock.top = windowMock;
  const documentMock = {
    readyState: "complete",
    title: "BOSS",
    querySelector(selector) { return selector === "#recommend-list" ? {} : null; },
  };
  const chromeMock = {
    runtime: {
      onMessage: { addListener(fn) { listeners.push(fn); } },
    },
  };
  const context = vm.createContext({ console, window: windowMock, document: documentMock, chrome: chromeMock });
  context.globalThis = context;
  vm.runInContext(readExtensionFile("content.js"), context, { filename: "content.js" });
  let response;
  const keepOpen = listeners[0](protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "background", { request_id: "content-failure" }), {}, (value) => { response = value; });
  assert.equal(keepOpen, false);
  assert.equal(response.ok, false);
  assert.equal(response.error_code, "RECOMMEND_LIST_CARD_NOT_FOUND");
  assert.equal(response.candidate_list.failure_stage, "CARD_DISCOVERY");
}

function contentFrameWithoutListRootDoesNotAnswerRead() {
  const listeners = [];
  const topWindow = {};
  const windowMock = {
    location: { protocol: "https:", hostname: "www.zhipin.com", origin: "https://www.zhipin.com" },
    BossListCardReader: {
      readLoadedCandidateListCards() {
        throw new Error("reader must not run in a frame without #recommend-list");
      },
    },
  };
  windowMock.self = windowMock;
  windowMock.top = topWindow;
  const documentMock = {
    readyState: "complete",
    title: "BOSS",
    querySelector() { return null; },
  };
  const chromeMock = { runtime: { onMessage: { addListener(fn) { listeners.push(fn); } } } };
  const context = vm.createContext({ console, window: windowMock, document: documentMock, chrome: chromeMock });
  context.globalThis = context;
  vm.runInContext(readExtensionFile("content.js"), context, { filename: "content.js" });
  let response;
  const keepOpen = listeners[0](protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "background", { request_id: "wrong-frame" }), {}, (value) => { response = value; });
  assert.equal(keepOpen, false);
  assert.equal(response, undefined);
}

function contentRootIframeCanAnswerRead() {
  const listeners = [];
  const topWindow = {};
  const payload = listResponse(1).candidate_list;
  const windowMock = {
    location: { protocol: "https:", hostname: "www.zhipin.com", origin: "https://www.zhipin.com" },
    BossListCardReader: {
      readLoadedCandidateListCards() {
        return payload;
      },
    },
  };
  windowMock.self = windowMock;
  windowMock.top = topWindow;
  const documentMock = {
    readyState: "complete",
    title: "BOSS",
    querySelector(selector) { return selector === "#recommend-list" ? {} : null; },
  };
  const chromeMock = { runtime: { onMessage: { addListener(fn) { listeners.push(fn); } } } };
  const context = vm.createContext({ console, window: windowMock, document: documentMock, chrome: chromeMock });
  context.globalThis = context;
  vm.runInContext(readExtensionFile("content.js"), context, { filename: "content.js" });
  let response;
  const keepOpen = listeners[0](protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "background", { request_id: "root-iframe" }), {}, (value) => { response = value; });
  assert.equal(keepOpen, false);
  assert.equal(response.ok, true);
  assert.equal(response.candidate_list.loaded_candidate_count, 1);
  assert.equal(response.page_identity.is_top_frame, false);
  assert.equal(response.page_identity.has_recommend_list_root, true);
}

async function main() {
  const manifest = JSON.parse(readExtensionFile("manifest.json"));
  assert.deepEqual(manifest.permissions.sort(), ["sidePanel", "storage", "tabs"].sort());
  assert.equal(manifest.host_permissions.length, 1);
  assert.equal(manifest.host_permissions[0], "https://*.zhipin.com/*");
  assert.equal(manifest.content_scripts.length, 1);
  assert.deepEqual(manifest.content_scripts[0].js, ["message_protocol.js", "list_card_reader.js", "content.js"]);
  assert.equal(manifest.content_scripts[0].all_frames, true);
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
  assert.equal(response.candidate_list.loaded_candidate_count, 2);
  assert.equal(response.candidate_list_summary.status, "RESULT_READY");
  assert.equal(bg.sentMessages.map((item) => item.message.type).join(","), "READINESS_PROBE,READ_CURRENT_CANDIDATE_LIST_CARDS");
  const storedText = JSON.stringify(bg.storage);
  assert(!storedText.includes("候选人1"));
  assert(!storedText.includes("Python"));

  const mergeBg = loadBackground({ sendHandlers: [readinessResponse(), listResponse(15), readinessResponse(), listResponse(25)] });
  const mergeFirst = await sendBackground(mergeBg.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "merge-1" }));
  assert.equal(mergeFirst.ok, true);
  assert.equal(mergeFirst.candidate_list.session_total_count, 15);
  assert.equal(mergeFirst.candidate_list.new_candidate_count, 15);
  assert.equal(mergeFirst.candidate_list.updated_candidate_count, 0);
  const mergeSecond = await sendBackground(mergeBg.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "merge-2" }));
  assert.equal(mergeSecond.ok, true);
  assert.equal(mergeSecond.candidate_list.batch_loaded_count, 25);
  assert.equal(mergeSecond.candidate_list.batch_valid_count, 25);
  assert.equal(mergeSecond.candidate_list.new_candidate_count, 10);
  assert.equal(mergeSecond.candidate_list.updated_candidate_count, 15);
  assert.equal(mergeSecond.candidate_list.duplicate_candidate_count, 15);
  assert.equal(mergeSecond.candidate_list.session_total_count, 25);
  assert.equal(new Set(mergeSecond.candidate_list.profiles.map((profile) => profile.session_candidate_key)).size, 25);
  const firstSessionSeed = mergeBg.sentMessages[1].message.payload.session_seed;
  const secondSessionSeed = mergeBg.sentMessages[3].message.payload.session_seed;
  assert(firstSessionSeed);
  assert.equal(firstSessionSeed, secondSessionSeed);
  assert.notEqual(firstSessionSeed, "merge-1");

  const updateBg = loadBackground({ sendHandlers: [
    readinessResponse(),
    listResponse(1, { ids: ["001"] }),
    readinessResponse(),
    listResponse(1, { ids: ["001"], profileOverrides: { "001": { city: false, salary: false, position: "架构师", advantage: "更新后的优势", advantageState: "PRESENT" } } }),
  ] });
  await sendBackground(updateBg.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "update-1" }));
  const updateSecond = await sendBackground(updateBg.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "update-2" }));
  const mergedProfile = updateSecond.candidate_list.profiles[0];
  assert.equal(updateSecond.candidate_list.session_total_count, 1);
  assert.equal(updateSecond.candidate_list.duplicate_candidate_count, 1);
  assert.equal(mergedProfile.fields.expected_city.value, "深圳");
  assert.equal(mergedProfile.fields.expected_salary.value, "20-30K");
  assert.equal(mergedProfile.fields.expected_position.value, "架构师");
  assert.equal(mergedProfile.fields.advantage_summary.value, "更新后的优势");

  const preserveBg = loadBackground({ sendHandlers: [readinessResponse(), listResponse(2), readinessResponse(), failedListResponse("MESSAGE_TIMEOUT", "BACKGROUND")] });
  await sendBackground(preserveBg.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "preserve-1" }));
  const preservedFailure = await sendBackground(preserveBg.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "preserve-2" }));
  assert.equal(preservedFailure.ok, false);
  assert.equal(preservedFailure.candidate_list.status, "FAILED");
  assert.equal(preservedFailure.candidate_list.profiles.length, 2);
  assert.equal(preservedFailure.candidate_list.session_total_count, 2);

  const clearAfterSuccess = await sendBackground(mergeBg.listeners.message[0], protocol.makeMessage("CLEAR_CANDIDATE_LIST_CARDS", "side_panel"));
  assert.equal(clearAfterSuccess.candidate_list.session_total_count, 0);
  assert.equal(clearAfterSuccess.candidate_list.profiles.length, 0);

  const otherTab = { id: 8, windowId: 2, url: "https://www.zhipin.com/web/chat/recommend?tab=other", title: "BOSS" };
  const tabScoped = loadBackground({
    queryResponses: [[ALLOWED_TAB], [ALLOWED_TAB], [ALLOWED_TAB], [otherTab], [otherTab], [otherTab]],
    sendHandlers: [readinessResponse(), listResponse(1, { ids: ["001"] }), readinessResponse(), listResponse(1, { ids: ["002"] })],
  });
  await sendBackground(tabScoped.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "tab-1" }));
  const tabScopedSecond = await sendBackground(tabScoped.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "tab-2" }));
  assert.equal(tabScopedSecond.candidate_list.session_total_count, 1);
  assert.equal(tabScopedSecond.candidate_list.profiles[0].session_candidate_key, "session-candidate-002");

  const bad = loadBackground({ sendHandlers: [readinessResponse(), { ok: true, candidate_list: { schema_version: "bad", profiles: [] } }] });
  const badResponse = await sendBackground(bad.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "bad" }));
  assert.equal(badResponse.ok, false);
  assert.equal(badResponse.error_code, "LIST_CARD_SCHEMA_INVALID");

  const failed = loadBackground({ sendHandlers: [readinessResponse(), failedListResponse("RECOMMEND_LIST_CARD_NOT_FOUND", "CARD_DISCOVERY")] });
  const failedResponse = await sendBackground(failed.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "failed" }));
  assert.equal(failedResponse.ok, false);
  assert.equal(failedResponse.error_code, "RECOMMEND_LIST_CARD_NOT_FOUND");
  assert.equal(failedResponse.candidate_list.status, "FAILED");
  assert.equal(failedResponse.candidate_list_summary.failure_stage, "CARD_DISCOVERY");

  const empty = loadBackground({ sendHandlers: [readinessResponse(), emptyListResponse()] });
  const emptyResponse = await sendBackground(empty.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "empty" }));
  assert.equal(emptyResponse.ok, true);
  assert.equal(emptyResponse.candidate_list.status, "EMPTY_LIST");
  assert.equal(emptyResponse.candidate_list.loaded_candidate_count, 0);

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
  assert.equal(lastErrorResponse.error_code, "RECOMMEND_LIST_ROOT_NOT_FOUND");
  assert.equal(lastErrorResponse.candidate_list.failure_stage, "CARD_DISCOVERY");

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
  await sidePanelFailureFlow();
  await sidePanelEmptyListFlow();
  contentPreservesReaderReason();
  contentFrameWithoutListRootDoesNotAnswerRead();
  contentRootIframeCanAnswerRead();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
