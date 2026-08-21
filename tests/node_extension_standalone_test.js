const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "../browser_extension");
const protocol = require(path.join(root, "message_protocol.js"));
const aiPrescreen = require(path.join(root, "ai_prescreen.js"));
const settingsSchema = require(path.join(root, "settings_schema.js"));

const ALLOWED_TAB = Object.freeze({ id: 7, windowId: 2, url: "https://www.zhipin.com/web/chat/recommend", title: "BOSS" });
const AI_RESULT_SCHEMA = "candidate_list_ai_prescreen_result.v4";

function aiResultItem(sessionCandidateId, overrides = {}) {
  const decision = Object.prototype.hasOwnProperty.call(overrides, "decision")
    ? overrides.decision
    : "RECOMMEND_CONTACT";
  const base = {
    session_candidate_id: sessionCandidateId,
    decision,
    match_score: decision === "CLEAR_MISMATCH" ? 25 : 72,
    reason_tags: decision === "CLEAR_MISMATCH" ? ["条件不匹配"] : ["岗位方向匹配"],
    reason: decision === "CLEAR_MISMATCH" ? "存在明确职业条件冲突。" : "当前资料与岗位方向相关，建议结合评分安排沟通优先级。",
    evidence: ["匹配：Python"],
    communication_directions: ["围绕已展示的相关经历了解实际职责和产出"],
    confirmation_points: ["确认目标关键词对应能力的实际使用深度"],
  };
  return { ...base, ...overrides };
}

function aiResultEnvelope(results, schema = AI_RESULT_SCHEMA) {
  return { schema, results };
}

function readExtensionFile(name) {
  return fs.readFileSync(path.join(root, name), "utf8");
}

function anonymousCounts(overrides = {}) {
  return {
    recommend_list_root_count: 0,
    candidate_list_root_count: 0,
    candidate_list_container_count: 0,
    active_list_candidate_count: 0,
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
      source_list_type: options.source_list_type || "RECOMMEND",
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

function failedListResponse(reasonCode = "CURRENT_CANDIDATE_CARD_NOT_FOUND", failureStage = "CARD_DISCOVERY", counts = {}) {
  return {
    ok: false,
    error_code: reasonCode,
    candidate_list: {
      ok: false,
      schema_version: "candidate_list_loaded_profiles.v2",
      captured_at: "2026-08-15T00:00:00.000Z",
      source: "CURRENT_LOADED_CANDIDATE_LIST",
      source_list_type: "UNKNOWN_ACTIVE_LIST",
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

function extensionSettings(overrides = {}) {
  return {
    schema_version: "extension_settings.v1",
    job_profile: {
      job_key: "job-python-rag",
      title: "Python 工程师",
      must_have: overrides.mustHave || ["熟悉 Python、FastAPI、RAG，能独立交付后端服务。"],
      nice_to_have: [],
    },
    screening_policy: {
      policy_version: "m2a5-test-policy",
      locations: [],
      min_education: "",
      min_experience_years: null,
      max_experience_years: null,
      expected_title_keywords: Object.prototype.hasOwnProperty.call(overrides, "keywords") ? overrides.keywords : ["Python", "RAG"],
      keyword_match_rule: overrides.keywordRule || "MATCH_ANY_ONE",
      salary_min_k: null,
      salary_max_k: null,
      age_screening_enabled: false,
    },
    automation_preferences: {
      mode: "dry_run_only",
      allow_automatic_screening: false,
      allow_real_greeting: false,
    },
    ai_connection: {
      state: "unconfigured",
      adapter_boundary: "AI_CONNECTION_NOT_CONFIGURED",
      endpoint_label: "",
      model_label: "",
    },
    privacy_preferences: {
      list_card_values_volatile_only: true,
      show_candidate_display_name_in_panel: true,
    },
    ui_preferences: {
      language: "zh-CN",
      show_privacy_notice: true,
    },
  };
}

function makeCapturingProvider(overrides = {}) {
  const calls = [];
  return {
    configured: true,
    provider_id: overrides.providerId || "standalone-fake-ai",
    calls,
    async prescreen(payload) {
      calls.push(payload);
      if (overrides.throwError) throw new Error(overrides.throwError);
      if (Object.prototype.hasOwnProperty.call(overrides, "response")) return overrides.response;
      return aiResultEnvelope(payload.candidates.map((candidate) => aiResultItem(candidate.session_candidate_id, {
        decision: overrides.decision || "RECOMMEND_CONTACT",
        match_score: Number.isInteger(overrides.match_score) ? overrides.match_score : (overrides.decision === "CLEAR_MISMATCH" ? 25 : 72),
        reason_tags: overrides.reason_tags || (overrides.decision === "CLEAR_MISMATCH" ? ["条件不匹配"] : ["关键词匹配"]),
        reason: "命中目标关键词，未发现明确职业条件冲突。",
        evidence: candidate.matched_keywords.slice(0, 2),
      })));
    },
  };
}

function sidePanelIds() {
  return [
    "deepseekMissingBanner", "openDeepseekConfig", "actionFeedback", "configDetails", "jobConfigDetails", "deepseekConfigDetails", "candidateListStatus", "candidateCollectionSummary", "aiActionHint",
    "jobProfileSelect", "jobProfileName", "persistJobProfile", "toggleJobProfileStorageHint", "jobProfileStorageHint", "newJobProfile", "deleteJobProfile", "optimizeJobRequirements", "jobRequirementsFeedback", "jobRequirementsDraftPanel", "jobRequirementsDraft", "applyJobRequirementsDraft", "discardJobRequirementsDraft",
    "unsavedJobProfileDialog", "saveAndSwitchJobProfile", "discardAndSwitchJobProfile", "cancelSwitchJobProfile",
    "jobTitle", "locations", "titleKeywords", "toggleKeywordRulePanel", "keywordRulePanel", "keywordMatchRule", "keywordRuleHint", "mustHave", "saveSettings",
    "deepseekApiKey", "deepseekStorageModeSelect", "aiProviderSelect", "aiEndpoint", "aiModel", "aiProviderUrlHint", "saveDeepseekApiKey", "clearDeepseekApiKey", "openDeepseekKeyTutorial", "deepseekProviderIndicator", "deepseekProviderStatus",
    "readCurrentCandidateListCards", "startScreening", "clearCandidateListCards",
    "groupRecommended", "groupNotRecommended", "groupPending", "groupFailed",
    "candidateNavigationTop", "previousCandidateTop", "candidatePositionTop", "nextCandidateTop", "candidateCards", "candidateNavigationBottom", "previousCandidateBottom", "candidatePositionBottom", "nextCandidateBottom",
    "keywordAiStatus", "aiProgressStatus",
  ];
}

function loadBackground(options = {}) {
  const listeners = { message: [], installed: [], startup: [], tabsActivated: [], tabsUpdated: [], tabsRemoved: [] };
  const storage = {
    local: { ...(options.localStorage || {}) },
    session: { ...(options.sessionStorage || {}) },
    sync: { ...(options.syncStorage || {}) },
  };
  const accessLevels = { local: [], session: [], sync: [] };
  if (options.settings) storage.local["extension_settings.v1"] = options.settings;
  function area(bucket, name) {
    return {
      get(keys, cb) {
        const out = {};
        (Array.isArray(keys) ? keys : [keys]).forEach((key) => { if (Object.prototype.hasOwnProperty.call(bucket, key)) out[key] = bucket[key]; });
        cb(out);
      },
      set(values, cb) { Object.assign(bucket, values || {}); if (cb) cb(); },
      remove(keys, cb) {
        (Array.isArray(keys) ? keys : [keys]).forEach((key) => { delete bucket[key]; });
        if (cb) cb();
      },
      setAccessLevel(payload) {
        accessLevels[name].push(payload && payload.accessLevel);
        return Promise.resolve();
      },
    };
  }
  const sentMessages = [];
  const runtimeMessages = [];
  const createdTabs = [];
  const queryResponses = Array.isArray(options.queryResponses) ? options.queryResponses.slice() : [];
  const sendHandlers = Array.isArray(options.sendHandlers) ? options.sendHandlers.slice() : [];
  const chromeMock = {
    storage: { local: area(storage.local, "local"), session: area(storage.session, "session"), sync: area(storage.sync, "sync") },
    runtime: {
      id: "unit-extension-id",
      lastError: null,
      getURL: (file) => `chrome-extension://unit-extension-id/${file}`,
      sendMessage(message, callback) { runtimeMessages.push(message); if (typeof callback === "function") callback(); },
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
      create: async (payload) => { createdTabs.push(payload); return { ...ALLOWED_TAB, ...payload }; },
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
  const context = vm.createContext({ console, chrome: chromeMock, TextEncoder, setTimeout, clearTimeout, URL, fetch: options.fetchImpl });
  context.globalThis = context;
  context.importScripts = (...files) => files.forEach((file) => vm.runInContext(readExtensionFile(file), context, { filename: file }));
  vm.runInContext(readExtensionFile("background.js"), context, { filename: "background.js" });
  if (options.aiProvider) context.__BossAIPrescreenProvider = options.aiProvider;
  return { context, listeners, storage, accessLevels, sentMessages, runtimeMessages, createdTabs };
}

function sendBackground(listener, message, sender = {}) {
  return new Promise((resolve) => {
    const keepOpen = listener(message, sender, resolve);
    assert.equal(keepOpen, true);
  });
}

class FakeElement {
  constructor(id = "", tagName = "div") {
    this.id = id;
    this.tagName = tagName;
    this.value = "";
    this._textContent = "";
    this.disabled = false;
    this.hidden = false;
    this.checked = false;
    this.className = "";
    this.children = [];
    this.listeners = {};
    this.attributes = {};
    this.open = false;
    this.options = id === "keywordMatchRule"
      ? ["MATCH_ANY_ONE", "MATCH_AT_LEAST_TWO", "MATCH_ALL"].map((value) => ({ value, disabled: false }))
      : undefined;
  }
  get textContent() { return this._textContent; }
  set textContent(value) {
    this._textContent = String(value || "");
    this.children = [];
  }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return Object.prototype.hasOwnProperty.call(this.attributes, name) ? this.attributes[name] : null; }
  async click() { if (this.listeners.click) await this.listeners.click({ type: "click" }); }
  appendChild(child) { this.children.push(child); return child; }
  showModal() { this.open = true; }
  close() { this.open = false; }
  focus() { this.focused = true; }
}

function elementTreeText(element) {
  if (!element) return "";
  return [element.textContent || "", ...(element.children || []).map(elementTreeText)].join(" ");
}

function findElement(element, predicate) {
  if (!element) return null;
  if (predicate(element)) return element;
  for (const child of element.children || []) {
    const found = findElement(child, predicate);
    if (found) return found;
  }
  return null;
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

function deepSeekStatus(configured = true, overrides = {}) {
  const mode = overrides.storage_mode || (configured ? "DEVICE" : "NOT_CONFIGURED");
  return {
    provider: "DeepSeek",
    configured,
    status: configured ? (mode === "SESSION" ? "CONFIGURED_SESSION" : "CONFIGURED_DEVICE") : "NOT_CONFIGURED",
    storage_mode: mode,
    key_is_returned: false,
    model: "deepseek-v4-flash",
    ...overrides,
  };
}

function providerStatus(providerId = "openai", configured = true, overrides = {}) {
  const catalog = require(path.join(root, "provider_catalog.js"));
  const config = catalog.normalizeProviderConfig({ provider_id: providerId, ...overrides });
  const mode = overrides.storage_mode || (configured ? "DEVICE" : "NOT_CONFIGURED");
  return {
    provider: config.provider_name,
    provider_id: config.provider_id,
    provider_kind: config.provider_kind,
    configured,
    status: configured ? (mode === "SESSION" ? "CONFIGURED_SESSION" : "CONFIGURED_DEVICE") : "NOT_CONFIGURED",
    storage_mode: mode,
    key_is_returned: false,
    model: config.model,
    model_identifier: config.model,
    endpoint: config.endpoint,
    origin_pattern: config.origin_pattern,
    ...overrides,
  };
}

function panelStatusResponse(candidateList = idleCandidateList(), summary = null, options = {}) {
  return {
    ok: true,
    settings: options.settings || {},
    job_profiles: options.job_profiles || [],
    active_job_profile_key: options.active_job_profile_key || "",
    active_job_storage_mode: options.active_job_storage_mode || "",
    runtime: { phase: "M2-A.6", runtime_state: "IDLE", page_status: {}, route_status: {} },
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
    ai_prescreen: options.aiPrescreen || aiPrescreen.emptyState("NOT_RUN"),
    ai_provider: options.aiProvider || options.deepseekProvider || deepSeekStatus(false),
    ai_providers: options.aiProviders || [],
    deepseek_provider: options.deepseekProvider || deepSeekStatus(false),
    logs: [],
  };
}

function loadSidePanelHarness(responses, options = {}) {
  const ids = sidePanelIds();
  const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
  elements.get("keywordMatchRule").value = "MATCH_ANY_ONE";
  elements.get("deepseekStorageModeSelect").value = "DEVICE";
  const sent = [];
  const runtimeListeners = [];
  const pendingResponses = responses.slice();
  const documentMock = {
    getElementById(id) { return elements.get(id) || new FakeElement(id); },
    createElement(tagName) { return new FakeElement("", tagName || "div"); },
  };
  const permissionState = options.permissionState || null;
  let permissionsMock = null;
  if (permissionState) {
    permissionState.containsCalls = permissionState.containsCalls || [];
    permissionState.requestCalls = permissionState.requestCalls || [];
    permissionsMock = {
      contains(details, callback) {
        permissionState.containsCalls.push(details);
        const result = typeof permissionState.containsResult === "function"
          ? permissionState.containsResult(details)
          : permissionState.containsResult !== false;
        callback(result);
      },
      request(details, callback) {
        permissionState.requestCalls.push(details);
        const result = typeof permissionState.requestResult === "function"
          ? permissionState.requestResult(details)
          : permissionState.requestResult !== false;
        callback(result);
      },
    };
  }
  const chromeMock = {
    runtime: {
      lastError: null,
      onMessage: { addListener(fn) { runtimeListeners.push(fn); } },
      sendMessage(message, cb) {
        sent.push(message);
        const response = pendingResponses.shift() || { ok: false, error_code: "NO_RESPONSE" };
        if (response && typeof response.then === "function") response.then(cb);
        else cb(response);
      },
    },
  };
  if (permissionsMock) chromeMock.permissions = permissionsMock;
  const context = vm.createContext({
    console,
    document: documentMock,
    chrome: chromeMock,
    TextEncoder,
    URL,
    setTimeout,
    clearTimeout,
    window: { confirm: typeof options.confirm === "function" ? options.confirm : () => true },
  });
  context.globalThis = context;
  ["provider_catalog.js", "settings_schema.js", "runtime_state.js", "message_protocol.js", "ui_text_zh_cn.js", "side_panel.js"].forEach((file) => vm.runInContext(readExtensionFile(file), context, { filename: file }));
  return { elements, sent, runtimeListeners, permissionState };
}

async function sidePanelClickFlow() {
  const ids = sidePanelIds();
  const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
  const sent = [];
  const firstList = {
    ...listResponse(46).candidate_list,
    new_candidate_count: 46,
    updated_candidate_count: 0,
    duplicate_candidate_count: 0,
    session_total_count: 46,
  };
  const firstSummary = {
    status: "RESULT_READY",
    reason_code: "OK",
    loaded_candidate_count: 46,
    batch_loaded_count: 46,
    batch_valid_count: 46,
    new_candidate_count: 46,
    updated_candidate_count: 0,
    duplicate_candidate_count: 0,
    session_total_count: 46,
    missing_or_partial_field_count: 46,
  };
  const secondList = {
    ...listResponse(50).candidate_list,
    new_candidate_count: 4,
    updated_candidate_count: 46,
    duplicate_candidate_count: 46,
    session_total_count: 50,
  };
  const secondSummary = {
    status: "RESULT_READY",
    reason_code: "OK",
    loaded_candidate_count: 50,
    batch_loaded_count: 50,
    batch_valid_count: 50,
    new_candidate_count: 4,
    updated_candidate_count: 46,
    duplicate_candidate_count: 46,
    session_total_count: 50,
    missing_or_partial_field_count: 50,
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
    createElement(tagName) { return new FakeElement("", tagName || "div"); },
  };
  const chromeMock = {
    runtime: {
      lastError: null,
      sendMessage(message, cb) { sent.push(message); cb(responses.shift() || { ok: false, error_code: "NO_RESPONSE" }); },
    },
  };
  const context = vm.createContext({ console, document: documentMock, chrome: chromeMock, setTimeout, clearTimeout, URL });
  context.globalThis = context;
  ["provider_catalog.js", "settings_schema.js", "runtime_state.js", "message_protocol.js", "ui_text_zh_cn.js", "side_panel.js"].forEach((file) => vm.runInContext(readExtensionFile(file), context, { filename: file }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  await elements.get("readCurrentCandidateListCards").click();
  assert.equal(elements.get("candidateCollectionSummary").textContent, "已收集 46 位 · 本次新增 46 · 更新 0 · 缺失/截断 46");
  assert.equal(elements.get("candidateCards").children.length, 1);
  assert.equal(elements.get("candidatePositionTop").textContent, "待筛选 · 第 1 / 46 位 · 总计 46 位");
  assert.equal(elements.get("candidatePositionBottom").textContent, "待筛选 · 第 1 / 46 位 · 总计 46 位");
  assert.equal(elements.get("previousCandidateTop").disabled, true);
  assert.equal(elements.get("nextCandidateTop").disabled, false);
  const messageCountBeforeNavigation = sent.length;
  await elements.get("nextCandidateTop").click();
  assert.equal(sent.length, messageCountBeforeNavigation);
  assert.equal(elements.get("candidatePositionTop").textContent, "待筛选 · 第 2 / 46 位 · 总计 46 位");
  assert.equal(elements.get("candidateCards").children.length, 1);
  assert(elementTreeText(elements.get("candidateCards")).includes("候选人2"));
  await elements.get("previousCandidateBottom").click();
  assert.equal(sent.length, messageCountBeforeNavigation);
  assert.equal(elements.get("candidatePositionBottom").textContent, "待筛选 · 第 1 / 46 位 · 总计 46 位");
  for (let index = 0; index < 45; index += 1) await elements.get("nextCandidateBottom").click();
  assert.equal(elements.get("candidatePositionTop").textContent, "待筛选 · 第 46 / 46 位 · 总计 46 位");
  assert.equal(elements.get("nextCandidateBottom").disabled, true);
  await elements.get("nextCandidateBottom").click();
  assert.equal(elements.get("candidatePositionTop").textContent, "待筛选 · 第 46 / 46 位 · 总计 46 位");
  await elements.get("readCurrentCandidateListCards").click();
  assert.equal(sent.map((item) => item.type).join(","), "GET_STATUS,READ_CURRENT_CANDIDATE_LIST_CARDS,GET_STATUS,READ_CURRENT_CANDIDATE_LIST_CARDS,GET_STATUS");
  assert.equal(elements.get("candidateCollectionSummary").textContent, "已收集 50 位 · 本次新增 4 · 更新 46 · 缺失/截断 50");
  assert.equal(elements.get("candidateCards").children.length, 1);
  assert.equal(elements.get("candidatePositionTop").textContent, "待筛选 · 第 46 / 50 位 · 总计 50 位");
  assert(elementTreeText(elements.get("candidateCards")).includes("候选人46"));
  assert(!JSON.stringify(sent).includes("候选人1"));
}

async function sidePanelDoubleClickFlow() {
  const ids = sidePanelIds();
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
    createElement(tagName) { return new FakeElement("", tagName || "div"); },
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
  const context = vm.createContext({ console, document: documentMock, chrome: chromeMock, setTimeout, clearTimeout, URL });
  context.globalThis = context;
  ["provider_catalog.js", "settings_schema.js", "runtime_state.js", "message_protocol.js", "ui_text_zh_cn.js", "side_panel.js"].forEach((file) => vm.runInContext(readExtensionFile(file), context, { filename: file }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  const firstClick = elements.get("readCurrentCandidateListCards").click();
  await elements.get("readCurrentCandidateListCards").click();
  assert.equal(sent.filter((item) => item.type === "READ_CURRENT_CANDIDATE_LIST_CARDS").length, 1);
  resolveRead({ ok: true, ...listResponse(1), candidate_list_summary: { status: "RESULT_READY", reason_code: "OK", loaded_candidate_count: 1, missing_or_partial_field_count: 0 } });
  await firstClick;
}

async function sidePanelFailureFlow() {
  const failure = failedListResponse("CURRENT_CANDIDATE_CARD_NOT_FOUND", "CARD_DISCOVERY", {
    candidate_list_root_count: 1,
    card_item_count: 0,
  }).candidate_list;
  const { elements, sent } = loadSidePanelHarness([
    panelStatusResponse(),
    { ok: false, error_code: "CURRENT_CANDIDATE_CARD_NOT_FOUND", candidate_list: failure, candidate_list_summary: panelStatusResponse(failure).candidate_list_summary },
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await elements.get("readCurrentCandidateListCards").click();
  assert.equal(sent.map((item) => item.type).join(","), "GET_STATUS,READ_CURRENT_CANDIDATE_LIST_CARDS");
  assert(elements.get("candidateCollectionSummary").textContent.includes("已收集 0 位"));
  assert(elements.get("candidateListStatus").textContent.includes("读取失败"));
  assert(elements.get("candidateCards").children[0].textContent.includes("CARD_DISCOVERY"));
  assert(elements.get("candidateCards").children[0].textContent.includes("当前可见列表中未找到已加载的候选人卡片"));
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
  assert(elements.get("candidateCollectionSummary").textContent.includes("已收集 0 位"));
  assert.equal(elements.get("candidateListStatus").textContent, "当前页面明确为空列表。");
  assert.equal(elements.get("candidateCards").children[0].textContent, "当前页面明确为空列表。");
}

function contentPreservesReaderReason() {
  const listeners = [];
  const failure = failedListResponse("CURRENT_CANDIDATE_CARD_NOT_FOUND", "CARD_DISCOVERY", { candidate_list_root_count: 1 }).candidate_list;
  const windowMock = {
    location: { protocol: "https:", hostname: "www.zhipin.com", origin: "https://www.zhipin.com" },
    BossListCardReader: {
      hasCurrentCandidateList() { return true; },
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
  assert.equal(response.error_code, "CURRENT_CANDIDATE_CARD_NOT_FOUND");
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
      hasCurrentCandidateList() { return true; },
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

function keywordProfileOverrides(count, matchedIndexes) {
  const matched = new Set(matchedIndexes);
  const overrides = {};
  for (let index = 1; index <= count; index += 1) {
    const id = String(index).padStart(3, "0");
    overrides[id] = matched.has(index)
      ? {
        position: index % 2 === 0 ? "Python 后端工程师" : "算法工程师",
        tags: index % 2 === 0 ? ["Python", "FastAPI"] : ["RAG", "向量检索"],
        advantage: index % 2 === 0 ? "熟悉 Python 服务开发" : "做过 RAG 检索增强生成",
        work: [`业务系统${index} · Python`],
        edu: [`学校${index} · 计算机`],
      }
      : {
        position: "客服专员",
        expectation: "深圳 客服 8-12K",
        tags: ["Excel"],
        advantage: "沟通协作经验",
        work: [`服务团队${index} · 客服`],
        edu: [`学校${index} · 市场营销`],
      };
  }
  return overrides;
}

async function readListIntoBackground(bg, count, overrides = {}) {
  const response = await sendBackground(bg.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: `list-${count}` }));
  assert.equal(response.ok, true);
  assert.equal(response.candidate_list.session_total_count || response.candidate_list.loaded_candidate_count, count);
  return response;
}

async function waitForBackgroundAi(bg, expectedStatuses = ["RESULT_READY", "PARTIAL_FAILED", "FAILED"]) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const response = await sendBackground(bg.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
    if (response && response.ai_prescreen && expectedStatuses.includes(response.ai_prescreen.status)) return response;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  throw new Error("AI_SCREENING_TEST_TIMEOUT");
}

async function waitUntil(predicate, label = "condition", limit = 120) {
  for (let attempt = 0; attempt < limit; attempt += 1) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  throw new Error(`TEST_WAIT_TIMEOUT:${label}`);
}

async function keywordAiPrescreenBackgroundFlow() {
  const provider = makeCapturingProvider();
  const bg = loadBackground({
    settings: extensionSettings({ keywords: ["Python，RAG; python\nFastAPI"] }),
    aiProvider: provider,
    sendHandlers: [readinessResponse(), listResponse(45, { profileOverrides: keywordProfileOverrides(45, [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21]) })],
  });
  await readListIntoBackground(bg, 45);
  const response = await sendBackground(bg.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(response.ok, true);
  assert.equal(response.ai_prescreen.status, "RUNNING");
  const finalResponse = await waitForBackgroundAi(bg);
  assert.equal(finalResponse.ai_prescreen.summary.session_candidate_count, 45);
  assert.equal(finalResponse.ai_prescreen.summary.keyword_matched_count, 11);
  assert.equal(finalResponse.ai_prescreen.summary.keyword_not_matched_count, 34);
  assert.equal(provider.calls.length, 11);
  assert(provider.calls.every((call) => call.candidates.length === 1));
  assert.equal(finalResponse.ai_prescreen.summary.initial_request_batch_count, 11);
  assert.equal(finalResponse.ai_prescreen.summary.initial_ai_success_count, 11);
  assert(provider.calls.every((call) => call.schema === "candidate_list_ai_prescreen_input.v2"));
  assert.equal(provider.calls[0].job_requirements.includes("Python"), true);
  const payloadText = JSON.stringify(provider.calls);
  ["候选人", "avatar", "raw_platform_id", "session_salted_platform_hint", "https://", "Cookie", "Token", "Storage", "selector", "xpath"].forEach((forbidden) => {
    assert(!payloadText.includes(forbidden), `${forbidden} leaked into AI payload`);
  });
  assert(!payloadText.includes('"age"'));
  assert(payloadText.includes("session-candidate-001"));
  assert(payloadText.includes("matched_keywords"));
  assert.equal(JSON.stringify(bg.storage).includes("候选人1"), false);
  assert.equal(JSON.stringify(bg.storage).includes("candidate_list_ai_prescreen_input.v2"), false);
  const secondStart = await sendBackground(bg.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(secondStart.ok, true);
  const second = await waitForBackgroundAi(bg);
  assert.equal(second.ai_prescreen.reason_code, "REUSED_CACHED_AI_RESULTS");
  assert.equal(provider.calls.length, 11);
  assert.equal(second.ai_prescreen.summary.skipped_completed_count, 11);
}

async function automatedTwoWayPrescreenScenarioFlow() {
  const candidateList = listResponse(14, {
    profileOverrides: keywordProfileOverrides(14, Array.from({ length: 14 }, (_unused, index) => index + 1)),
  }).candidate_list;
  const settings = extensionSettings({ keywords: ["Python"] });
  const calls = [];
  const provider = {
    configured: true,
    provider_id: "two-way-scenario-provider",
    async prescreen(payload, options = {}) {
      calls.push({ payload, attempt: options.attempt });
      if (options.attempt === "INITIAL" && calls.length === 3) return { schema: "candidate_list_ai_prescreen_result.v4", results: [] };
      return deepSeekResult(payload, "RECOMMEND_CONTACT");
    },
  };
  const state = await aiPrescreen.runKeywordAiPrescreen({ candidateList, settings, provider });
  assert.equal(state.status, "RESULT_READY");
  assert.equal(state.summary.keyword_matched_count, 14);
  assert.equal(state.summary.initial_ai_success_count, 13);
  assert.equal(state.summary.contract_repair_success_count, 1);
  assert.equal(state.summary.final_ai_failed_count, 0);
  assert.equal(state.summary.recommend_contact_count, 14);
  assert.equal(state.summary.clear_mismatch_count, 0);
  assert.equal(Object.prototype.hasOwnProperty.call(state.summary, "needs_review_count"), false);
  assert.equal(calls.length, 15);
  assert(calls.every((call) => call.payload.candidates.length === 1));
  assert(state.results["session-candidate-003"].result_origin === "CONTRACT_REPAIR");
  Object.values(state.results).filter((item) => item.ai_status === "AI_COMPLETED").forEach((item) => {
    assert.equal(item.decision, "RECOMMEND_CONTACT");
    assert.equal(Object.prototype.hasOwnProperty.call(item, "confidence"), false);
  });

  const incomplete = listResponse(1, {
    profileOverrides: { "001": { age: false, position: "Python 工程师", advantage: "有 Python 项目经验" } },
  }).candidate_list;
  const incompleteState = await aiPrescreen.runKeywordAiPrescreen({
    candidateList: incomplete,
    settings,
    provider: aiPrescreen.makeFakeProvider(),
  });
  assert.equal(incompleteState.results["session-candidate-001"].decision, "RECOMMEND_CONTACT");
  const mismatchState = await aiPrescreen.runKeywordAiPrescreen({
    candidateList: incomplete,
    settings,
    provider: aiPrescreen.makeFakeProvider({ decision: "CLEAR_MISMATCH" }),
  });
  assert.equal(mismatchState.results["session-candidate-001"].decision, "CLEAR_MISMATCH");
}

async function stableAutomaticJobKeyFlow() {
  const settings = extensionSettings({ keywords: ["Python"] });
  delete settings.job_profile.job_key;
  const bg = loadBackground({ settings });
  const first = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_SETTINGS", "side_panel", { settings }));
  assert.equal(first.ok, true);
  assert.match(first.settings.job_profile.job_key, /^job-auto-[0-9a-f]{8}$/);
  const firstKey = first.settings.job_profile.job_key;
  const secondSettings = JSON.parse(JSON.stringify(settings));
  const second = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_SETTINGS", "side_panel", { settings: secondSettings }));
  assert.equal(second.ok, true);
  assert.equal(second.settings.job_profile.job_key, firstKey);
  assert.equal(bg.storage.sync.deepseek_api_key_device_v1, undefined);
}

async function jobProfileConfigurationFlow() {
  const bg = loadBackground({ settings: extensionSettings({ keywords: ["Python"] }) });
  const firstSettings = extensionSettings({ keywords: ["Python"] });
  const first = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_SETTINGS", "side_panel", {
    settings: firstSettings,
    profile_key: "",
    profile_name: "Python 后端",
    persist_local: true,
  }));
  assert.equal(first.ok, true);
  assert.equal(first.persisted_locally, true);
  assert.equal(first.job_profiles.length, 1);
  const firstKey = first.active_job_profile_key;
  assert(firstKey);
  assert.equal(bg.storage.local["extension_job_profiles.v1"].profiles[0].name, "Python 后端");
  assert.equal(bg.storage.session["extension_job_profiles_session.v1"], undefined);

  const secondSettings = extensionSettings({ keywords: ["Java"] });
  secondSettings.job_profile.title = "Java 服务";
  const second = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_SETTINGS", "side_panel", {
    settings: secondSettings,
    profile_key: "",
    profile_name: "Java 服务",
    persist_local: true,
  }));
  assert.equal(second.ok, true);
  assert.equal(second.job_profiles.length, 2);
  assert.notEqual(second.active_job_profile_key, firstKey);
  assert.notEqual(second.settings.job_profile.job_key, first.settings.job_profile.job_key);
  assert(second.job_profiles.some((profile) => profile.name === "Python 后端"));
  assert(second.job_profiles.some((profile) => profile.name === "Java 服务"));

  const selectedFirst = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SELECT_JOB_PROFILE", "side_panel", { profile_key: firstKey }));
  assert.equal(selectedFirst.ok, true);
  assert.equal(selectedFirst.settings.job_profile.title, "Python 工程师");

  const sessionSettings = extensionSettings({ keywords: ["Go"] });
  sessionSettings.job_profile.title = "Go 服务";
  const session = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_SETTINGS", "side_panel", {
    settings: sessionSettings,
    profile_key: "",
    profile_name: "Go 会话岗位",
    persist_local: false,
  }));
  assert.equal(session.ok, true);
  assert.equal(session.persisted_locally, false);
  assert.equal(session.job_profiles.find((profile) => profile.name === "Go 会话岗位").storage_mode, "SESSION");
  assert.equal(bg.storage.local["extension_job_profiles.v1"].profiles.length, 2);
  assert.equal(bg.storage.session["extension_job_profiles_session.v1"].profiles.length, 1);
  const status = await sendBackground(bg.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(status.settings.job_profile.title, "Go 服务");
  assert.equal(status.active_job_storage_mode, "SESSION");

  const deviceAfterSessionSettings = extensionSettings({ keywords: ["Rust"] });
  deviceAfterSessionSettings.job_profile.title = "Rust 服务";
  const deviceAfterSession = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_SETTINGS", "side_panel", {
    settings: deviceAfterSessionSettings,
    profile_key: "",
    profile_name: "Rust 本地岗位",
    persist_local: true,
  }));
  assert.equal(deviceAfterSession.ok, true);
  assert.equal(bg.storage.session["extension_active_job_profile_session.v1"], undefined);
  const deviceAfterSessionStatus = await sendBackground(bg.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(deviceAfterSessionStatus.settings.job_profile.title, "Rust 服务");
  assert.equal(deviceAfterSessionStatus.active_job_storage_mode, "DEVICE");

  const selectedDevice = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SELECT_JOB_PROFILE", "side_panel", { profile_key: firstKey }));
  assert.equal(selectedDevice.ok, true);
  assert.equal(selectedDevice.settings.job_profile.title, "Python 工程师");
  assert.equal(bg.storage.session["extension_active_job_profile_session.v1"], undefined);
  assert.equal(bg.storage.local["extension_active_job_profile.v1"], firstKey);
}

async function candidateLocateBackgroundFlow() {
  const target = listResponse(2, { ids: ["locate-001", "locate-002"] });
  const bg = loadBackground({
    settings: extensionSettings({ keywords: ["Python"] }),
    sendHandlers: [
      readinessResponse(),
      target,
      { ok: true, locate: { ok: true, status: "LOCATED", match_method: "SESSION_KEY", real_action_performed: false } },
    ],
  });
  const list = await readListIntoBackground(bg, 2);
  const targetKey = list.candidate_list.profiles[1].session_candidate_key;
  const located = await sendBackground(bg.listeners.message[0], protocol.makeMessage("LOCATE_CANDIDATE_CARD", "side_panel", {
    session_candidate_key: targetKey,
  }));
  assert.equal(located.ok, true);
  assert.equal(located.locate.match_method, "SESSION_KEY");
  assert.equal(located.locate.real_action_performed, false);
  assert.equal(bg.sentMessages.filter((item) => item.message.type === "LOCATE_CANDIDATE_CARD").length, 1);
  const sentLocate = bg.sentMessages.find((item) => item.message.type === "LOCATE_CANDIDATE_CARD");
  assert.equal(sentLocate.tabId, ALLOWED_TAB.id);
  assert.equal(sentLocate.message.sender, "background");
}

async function keywordAiPrescreenConfigAndFailureFlow() {
  const provider = makeCapturingProvider();
  const noKeyword = loadBackground({
    settings: extensionSettings({ keywords: [] }),
    aiProvider: provider,
    sendHandlers: [readinessResponse(), listResponse(2)],
  });
  await readListIntoBackground(noKeyword, 2);
  const noKeywordStart = await sendBackground(noKeyword.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(noKeywordStart.ok, true);
  const noKeywordResponse = await waitForBackgroundAi(noKeyword);
  assert.equal(noKeywordResponse.ok, true);
  assert.equal(noKeywordResponse.ai_prescreen.reason_code, "KEYWORDS_NOT_CONFIGURED");
  assert.equal(provider.calls.length, 0);

  const noMatchProvider = makeCapturingProvider();
  const noMatch = loadBackground({
    settings: extensionSettings({ keywords: ["Golang"] }),
    aiProvider: noMatchProvider,
    sendHandlers: [readinessResponse(), listResponse(3, { profileOverrides: keywordProfileOverrides(3, []) })],
  });
  await readListIntoBackground(noMatch, 3);
  const noMatchStart = await sendBackground(noMatch.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(noMatchStart.ok, true);
  const noMatchResponse = await waitForBackgroundAi(noMatch);
  assert.equal(noMatchResponse.ok, true);
  assert.equal(noMatchResponse.ai_prescreen.reason_code, "NO_KEYWORD_MATCHES");
  assert.equal(noMatchProvider.calls.length, 0);
  assert.equal(noMatchResponse.candidate_list.profiles.length, 3);

  const invalidProvider = makeCapturingProvider({ response: { schema: "bad", candidates: [] } });
  const invalid = loadBackground({
    settings: extensionSettings({ keywords: ["Python"] }),
    aiProvider: invalidProvider,
    sendHandlers: [readinessResponse(), listResponse(2)],
  });
  await readListIntoBackground(invalid, 2);
  const invalidStart = await sendBackground(invalid.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(invalidStart.ok, true);
  const invalidResponse = await waitForBackgroundAi(invalid);
  assert.equal(invalidResponse.ok, true);
  assert.equal(invalidResponse.ai_prescreen.reason_code, "AI_PRESCREEN_FAILED");
  assert.equal(invalidProvider.calls.length, 4);
  assert.equal(invalidResponse.ai_prescreen.summary.ai_failed_count, 2);
  assert.equal(invalidResponse.ai_prescreen.summary.contract_repair_batch_count, 2);
  assert.equal(invalidResponse.ai_prescreen.summary.final_ai_failed_count, 2);
  assert.equal(invalidResponse.ai_prescreen.contract_diagnostics.length, 4);
  assert.equal(invalidResponse.candidate_list.profiles.length, 2);
}

async function keywordMatchRuleFlow() {
  const candidateList = listResponse(3, {
    profileOverrides: {
      "001": { position: "Python RAG 工程师", tags: ["Python", "RAG"], advantage: "熟悉 Python 和 RAG" },
      "002": { position: "Python 工程师", tags: ["Python"], advantage: "熟悉 Python" },
      "003": { position: "客服专员", tags: ["Excel"], advantage: "沟通协作经验" },
    },
  }).candidate_list;

  const anyProvider = makeCapturingProvider();
  const anyState = await aiPrescreen.runKeywordAiPrescreen({
    candidateList,
    settings: extensionSettings({ keywords: ["python, Python", "RAG"], keywordRule: "MATCH_ANY_ONE" }),
    provider: anyProvider,
  });
  assert.equal(anyProvider.calls.length, 2);
  assert(anyProvider.calls.every((call) => call.candidates.length === 1));
  assert.equal(anyState.summary.keyword_matched_count, 2);
  assert.equal(anyState.summary.keyword_rule_not_met_count, 1);
  assert.equal(anyState.results["session-candidate-003"].ai_status, "NOT_SENT_TO_AI");
  assert.equal(anyState.results["session-candidate-001"].keyword_total_count, 2);

  const atLeastTwoProvider = makeCapturingProvider();
  const atLeastTwoState = await aiPrescreen.runKeywordAiPrescreen({
    candidateList,
    settings: extensionSettings({ keywords: ["Python", "RAG"], keywordRule: "MATCH_AT_LEAST_TWO" }),
    provider: atLeastTwoProvider,
  });
  assert.equal(atLeastTwoProvider.calls.length, 1);
  assert.deepEqual(atLeastTwoProvider.calls[0].candidates.map((item) => item.session_candidate_id), ["session-candidate-001"]);
  assert.equal(atLeastTwoState.results["session-candidate-002"].local_keyword_status, "KEYWORD_NOT_MATCHED");
  assert.equal(atLeastTwoState.results["session-candidate-002"].ai_status, "NOT_SENT_TO_AI");
  assert.equal(atLeastTwoState.summary.keyword_rule_not_met_count, 2);

  const allProvider = makeCapturingProvider();
  const allState = await aiPrescreen.runKeywordAiPrescreen({
    candidateList,
    settings: extensionSettings({ keywords: ["Python", "RAG"], keywordRule: "MATCH_ALL" }),
    provider: allProvider,
  });
  assert.equal(allProvider.calls.length, 1);
  assert.deepEqual(allProvider.calls[0].candidates.map((item) => item.session_candidate_id), ["session-candidate-001"]);
  assert.equal(allState.results["session-candidate-002"].keyword_match_rule, "MATCH_ALL");

  const invalidProvider = makeCapturingProvider();
  const invalidState = await aiPrescreen.runKeywordAiPrescreen({
    candidateList,
    settings: extensionSettings({ keywords: ["Python"], keywordRule: "MATCH_AT_LEAST_TWO" }),
    provider: invalidProvider,
  });
  assert.equal(invalidProvider.calls.length, 0);
  assert.equal(invalidState.reason_code, "KEYWORD_RULE_REQUIRES_TWO");
  assert(Object.values(invalidState.results).every((item) => item.local_keyword_status === "KEYWORD_RULE_INVALID"));

  const firstRunProvider = makeCapturingProvider();
  const firstRun = await aiPrescreen.runKeywordAiPrescreen({
    candidateList,
    settings: extensionSettings({ keywords: ["Python", "RAG"], keywordRule: "MATCH_ANY_ONE" }),
    provider: firstRunProvider,
  });
  const changedRuleProvider = makeCapturingProvider();
  const changedRule = await aiPrescreen.runKeywordAiPrescreen({
    candidateList,
    settings: extensionSettings({ keywords: ["Python", "RAG"], keywordRule: "MATCH_ALL" }),
    previousState: firstRun,
    provider: changedRuleProvider,
  });
  assert.equal(firstRunProvider.calls.length, 2);
  assert.equal(changedRuleProvider.calls.length, 1);
  assert.equal(changedRule.summary.keyword_rule_not_met_count, 2);

  assert.equal(settingsSchema.keywordRuleValidation(extensionSettings({ keywords: ["Python"], keywordRule: "MATCH_AT_LEAST_TWO" })).ok, false);
  const invalidSettings = settingsSchema.validateSettings(extensionSettings({ keywords: ["Python"], keywordRule: "MATCH_AT_LEAST_TWO" }));
  assert.equal(invalidSettings.ok, false);
  assert(invalidSettings.errors.some((error) => error.includes("至少配置 2 个")));
}

async function keywordAiPrescreenInputChangeRerunsFlow() {
  const provider = makeCapturingProvider();
  const bg = loadBackground({
    settings: extensionSettings({ keywords: ["Python"] }),
    aiProvider: provider,
    sendHandlers: [readinessResponse(), listResponse(1, { ids: ["001"] })],
  });
  await readListIntoBackground(bg, 1);
  await sendBackground(bg.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  await waitForBackgroundAi(bg);
  assert.equal(provider.calls.length, 1);
  const save = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_SETTINGS", "side_panel", { settings: extensionSettings({ keywords: ["Python"], mustHave: ["Python 和 RAG 都必须具备"] }) }));
  assert.equal(save.ok, true);
  const rerun = await sendBackground(bg.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(rerun.ok, true);
  await waitForBackgroundAi(bg);
  assert.equal(provider.calls.length, 2);
}

async function keywordAiPrescreenConcurrentFlow() {
  let release;
  const slow = new Promise((resolve) => { release = resolve; });
  const provider = {
    configured: true,
    provider_id: "slow-provider",
    calls: [],
    prescreen(payload) {
      this.calls.push(payload);
      return slow;
    },
  };
  const bg = loadBackground({
    settings: extensionSettings({ keywords: ["Python"] }),
    aiProvider: provider,
    sendHandlers: [readinessResponse(), listResponse(1)],
  });
  await readListIntoBackground(bg, 1);
  const first = sendBackground(bg.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  await new Promise((resolve) => setTimeout(resolve, 0));
  const second = await sendBackground(bg.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(second.ok, false);
  assert.equal(second.error_code, "AI_PRESCREEN_ALREADY_IN_PROGRESS");
  release({
    schema: "candidate_list_ai_prescreen_result.v4",
    results: [{ session_candidate_id: "session-candidate-001", decision: "RECOMMEND_CONTACT", reason_tags: ["关键词匹配"], reason: "命中目标关键词。", evidence: ["Python"] }],
  });
  assert.equal((await first).ok, true);
  assert.equal(provider.calls.length, 1);
}

async function sidePanelAiClickFlow() {
  const candidateList = listResponse(2, { profileOverrides: keywordProfileOverrides(2, [1]) }).candidate_list;
  const settings = extensionSettings({ keywords: ["Python"] });
  const aiState = {
    ...aiPrescreen.emptyState("OK"),
    status: "RESULT_READY",
    reason_code: "OK",
    provider_status: "READY",
    summary: {
      session_candidate_count: 2,
      keyword_matched_count: 1,
      keyword_not_matched_count: 1,
      pending_ai_count: 0,
      recommend_contact_count: 1,
      clear_mismatch_count: 0,
      ai_failed_count: 0,
      skipped_completed_count: 0,
    },
    results: {
      "session-candidate-001": {
        session_candidate_id: "session-candidate-001",
        local_keyword_status: "KEYWORD_MATCHED",
        matched_keywords: ["Python"],
        ai_status: "AI_COMPLETED",
        decision: "RECOMMEND_CONTACT",
        reason_tags: ["关键词匹配"],
        reason: "命中目标关键词。",
        evidence: ["Python"],
        input_hash: "hash-1",
      },
      "session-candidate-002": {
        session_candidate_id: "session-candidate-002",
        local_keyword_status: "KEYWORD_NOT_MATCHED",
        matched_keywords: [],
        ai_status: "NOT_SENT_TO_AI",
        decision: "",
        reason: "未命中目标关键词。",
        evidence: [],
        input_hash: "hash-2",
      },
    },
  };
  const { elements, sent } = loadSidePanelHarness([
    panelStatusResponse(candidateList, null, { settings, deepseekProvider: deepSeekStatus(true) }),
    { ok: true, accepted: true, run_id: "panel-run-1", candidate_list: candidateList, candidate_list_summary: panelStatusResponse(candidateList).candidate_list_summary, ai_prescreen: { ...aiState, status: "RUNNING", reason_code: "AI_PRESCREEN_RUNNING", progress: { run_id: "panel-run-1", run_status: "RUNNING", total_count: 2, completed_count: 0, in_flight_count: 0, queued_count: 1, failed_count: 0, keyword_skipped_count: 1 } } },
    panelStatusResponse(candidateList, null, { settings, aiPrescreen: aiState, deepseekProvider: deepSeekStatus(true) }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(elements.get("startScreening").disabled, false);
  await elements.get("startScreening").click();
  assert.equal(sent.map((item) => item.type).join(","), "GET_STATUS,RUN_KEYWORD_AI_PRESCREEN,GET_STATUS");
  assert.equal(elements.get("groupRecommended").textContent, "推荐沟通 1");
  assert.equal(elements.get("groupNotRecommended").textContent, "不推荐 1");
  assert.equal(elements.get("groupPending").textContent, "待筛选 0");
  assert.equal(elements.get("groupFailed").textContent, "处理失败 0");
  const cardText = elementTreeText(elements.get("candidateCards"));
  assert(cardText.includes("推荐沟通"));
  assert(cardText.includes("候选人1"));
  assert.equal(elements.get("candidateCards").children.length, 1);
  assert(!cardText.includes("已读取"));
  assert(!cardText.includes("confidence"));
  assert(findElement(elements.get("candidateCards").children[0], (element) => element.className === "candidate-ai-details"));
  assert(findElement(elements.get("candidateCards").children[0], (element) => element.className === "profile-two-column"));
  const messageCountBeforeCandidateNavigation = sent.length;
  await elements.get("groupNotRecommended").click();
  assert.equal(sent.length, messageCountBeforeCandidateNavigation);
  assert.equal(elements.get("candidatePositionTop").textContent, "不推荐 · 第 1 / 1 位 · 总计 2 位");
  assert.equal(elements.get("candidateCards").children.length, 1);
  assert(elementTreeText(elements.get("candidateCards")).includes("关键词规则未通过"));
  assert.equal(elements.get("nextCandidateTop").disabled, true);

  const unconfigured = loadSidePanelHarness([
    panelStatusResponse(candidateList, null, { settings, deepseekProvider: deepSeekStatus(false) }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(unconfigured.elements.get("startScreening").disabled, true);
}

async function sidePanelV1GroupingAndReasonFlow() {
  const candidateList = listResponse(4, { profileOverrides: keywordProfileOverrides(4, [1, 2, 4]) }).candidate_list;
  const settings = extensionSettings({ keywords: ["Python"] });
  const aiState = {
    ...aiPrescreen.emptyState("OK"),
    status: "PARTIAL_FAILED",
    reason_code: "AI_PRESCREEN_PARTIAL_FAILED",
    provider_status: "READY",
    summary: {
      session_candidate_count: 4,
      keyword_matched_count: 3,
      keyword_not_matched_count: 1,
      pending_ai_count: 0,
      initial_ai_success_count: 2,
      contract_repair_success_count: 0,
      recommend_contact_count: 1,
      clear_mismatch_count: 1,
      ai_failed_count: 1,
      final_ai_failed_count: 1,
      initial_request_batch_count: 1,
      contract_repair_batch_count: 0,
      skipped_completed_count: 0,
    },
    results: {
      "session-candidate-001": {
        session_candidate_id: "session-candidate-001",
        local_keyword_status: "KEYWORD_MATCHED",
        matched_keywords: ["Python"],
        ai_status: "AI_COMPLETED",
        decision: "RECOMMEND_CONTACT",
        reason_tags: ["技能匹配", "经验相关"],
        reason: "具备 Python 后端经验。",
        evidence: ["Python"],
      },
      "session-candidate-002": {
        session_candidate_id: "session-candidate-002",
        local_keyword_status: "KEYWORD_MATCHED",
        matched_keywords: ["Python"],
        unmatched_keywords: ["FastAPI"],
        ai_status: "AI_COMPLETED",
        decision: "CLEAR_MISMATCH",
        reason_tags: ["年限不足"],
        reason: "工作年限与岗位要求存在明确差距。",
        evidence: [
          "不匹配：工作年限不足",
          "不匹配：工作年限不足",
          "优势：具备软件开发经验",
        ],
      },
      "session-candidate-003": {
        session_candidate_id: "session-candidate-003",
        local_keyword_status: "KEYWORD_NOT_MATCHED",
        matched_keywords: [],
        ai_status: "NOT_SENT_TO_AI",
        decision: "",
        reason: "未命中目标关键词。",
        evidence: [],
      },
      "session-candidate-004": {
        session_candidate_id: "session-candidate-004",
        local_keyword_status: "KEYWORD_MATCHED",
        matched_keywords: ["Python"],
        ai_status: "AI_FAILED",
        decision: "",
        reason: "DEEPSEEK_RATE_LIMITED",
        failure_stage: "CONTRACT_REPAIR",
        evidence: [],
      },
    },
  };
  const { elements, sent } = loadSidePanelHarness([
    panelStatusResponse(candidateList, null, { settings, deepseekProvider: deepSeekStatus(true) }),
    { ok: true, accepted: true, run_id: "panel-run-grouping", candidate_list: candidateList, candidate_list_summary: panelStatusResponse(candidateList).candidate_list_summary, ai_prescreen: { ...aiState, status: "RUNNING", progress: { run_id: "panel-run-grouping", run_status: "RUNNING", total_count: 4, completed_count: 3, in_flight_count: 0, queued_count: 0, failed_count: 1, keyword_skipped_count: 1 } } },
    panelStatusResponse(candidateList, null, { settings, aiPrescreen: aiState, deepseekProvider: deepSeekStatus(true) }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await elements.get("nextCandidateTop").click();
  assert.equal(elements.get("candidatePositionTop").textContent, "待筛选 · 第 2 / 4 位 · 总计 4 位");
  const actionCount = sent.length;
  await elements.get("startScreening").click();
  assert.equal(sent.length, actionCount + 2);
  assert.equal(elements.get("candidatePositionTop").textContent, "不推荐 · 第 1 / 2 位 · 总计 4 位");
  assert.equal(elements.get("candidatePositionBottom").textContent, "不推荐 · 第 1 / 2 位 · 总计 4 位");
  assert.equal(elements.get("groupRecommended").textContent, "推荐沟通 1");
  assert.equal(elements.get("groupNotRecommended").textContent, "不推荐 2");
  assert.equal(elements.get("groupPending").textContent, "待筛选 0");
  assert.equal(elements.get("groupFailed").textContent, "处理失败 1");
  assert.equal(elements.get("candidateCards").children.length, 1);
  const mismatchText = elementTreeText(elements.get("candidateCards"));
  assert(mismatchText.includes("候选人2"));
  assert(mismatchText.includes("年限不足"));
  assert(mismatchText.includes("工作年限与岗位要求存在明确差距"));
  assert(mismatchText.includes("综合判断"));
  assert(mismatchText.includes("主要不匹配点"));
  assert(mismatchText.includes("候选人现有优势"));
  assert(mismatchText.includes("资料中未明确体现"));
  const mismatchEvidence = findElement(elements.get("candidateCards"), (element) => String(element.className || "").includes("feedback-mismatch"));
  assert(mismatchEvidence);
  assert.equal((elementTreeText(mismatchEvidence).match(/工作年限不足/g) || []).length, 1);
  await elements.get("groupRecommended").click();
  const recommendedText = elementTreeText(elements.get("candidateCards"));
  assert(recommendedText.includes("主要匹配点"));
  assert(recommendedText.includes("具体依据"));
  assert(recommendedText.includes("当前资料命中目标关键词：Python"));
  assert(recommendedText.includes("建议列为推荐沟通候选人"));
  await elements.get("groupFailed").click();
  assert.equal(sent.length, actionCount + 2);
  assert.equal(elements.get("candidatePositionTop").textContent, "处理失败 · 第 1 / 1 位 · 总计 4 位");
  assert(elementTreeText(elements.get("candidateCards")).includes("候选人4"));
  assert(elementTreeText(elements.get("candidateCards")).includes("处理失败"));
  assert(elementTreeText(elements.get("candidateCards")).includes("失败阶段"));
  assert(elementTreeText(elements.get("candidateCards")).includes("格式修复"));
  assert(elementTreeText(elements.get("candidateCards")).includes("原因代码"));
  assert(elementTreeText(elements.get("candidateCards")).includes("DEEPSEEK_RATE_LIMITED"));
  assert.equal(sent.some((message) => message.type === "READ_CURRENT_CANDIDATE_LIST_CARDS"), false);
  assert.equal(sent.some((message) => message.type === "GET_CANDIDATE_DETAILS"), false);
  assert.equal(sent.some((message) => message.type === "STORAGE_SET"), false);
}

async function sidePanelCandidateSelectionAndCompactCardFlow() {
  const original = listResponse(3).candidate_list;
  const appendedProfile = makeProfile("004", 3);
  const reordered = {
    ...original,
    profiles: [original.profiles[2], original.profiles[1], original.profiles[0], appendedProfile],
    loaded_candidate_count: 4,
    session_total_count: 4,
    new_candidate_count: 1,
  };
  const removed = {
    ...reordered,
    profiles: [reordered.profiles[0], reordered.profiles[2], reordered.profiles[3]],
    loaded_candidate_count: 3,
    session_total_count: 3,
    new_candidate_count: 0,
  };
  const cleared = emptyListResponse().candidate_list;
  const { elements, sent } = loadSidePanelHarness([
    panelStatusResponse(original),
    { ok: true, candidate_list: reordered, candidate_list_summary: panelStatusResponse(reordered).candidate_list_summary },
    panelStatusResponse(reordered),
    { ok: true, candidate_list: removed, candidate_list_summary: panelStatusResponse(removed).candidate_list_summary },
    panelStatusResponse(removed),
    { ok: true, candidate_list: cleared, candidate_list_summary: panelStatusResponse(cleared).candidate_list_summary, ai_prescreen: aiPrescreen.emptyState("NOT_RUN") },
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await elements.get("nextCandidateTop").click();
  const navMessageCount = sent.length;
  assert.equal(elements.get("candidatePositionTop").textContent, "待筛选 · 第 2 / 3 位 · 总计 3 位");
  await elements.get("readCurrentCandidateListCards").click();
  assert.equal(sent.length, navMessageCount + 2);
  assert.equal(elements.get("candidatePositionTop").textContent, "待筛选 · 第 2 / 4 位 · 总计 4 位");
  assert(elementTreeText(elements.get("candidateCards")).includes("候选人2"));
  await elements.get("readCurrentCandidateListCards").click();
  assert.equal(elements.get("candidatePositionTop").textContent, "待筛选 · 第 2 / 3 位 · 总计 3 位");
  assert(elementTreeText(elements.get("candidateCards")).includes("候选人1"));
  await elements.get("clearCandidateListCards").click();
  assert.equal(elements.get("candidatePositionTop").textContent, "待筛选 · 第 0 / 0 位 · 总计 0 位");
  assert.equal(elements.get("previousCandidateTop").disabled, true);
  assert.equal(elements.get("nextCandidateTop").disabled, true);
  assert.equal(elements.get("candidateCards").children.length, 1);
  assert.equal(sent.some((message) => message.type === "SAVE_CANDIDATE_VIEW_STATE"), false);
  assert.equal(sent.some((message) => message.type === "STORAGE_SET"), false);
}

async function sidePanelAdvantageCollapseFlow() {
  const longAdvantage = Array.from({ length: 180 }, () => "优势").join(" ");
  const candidateList = listResponse(1, { profileOverrides: { "001": { advantage: longAdvantage, advantageState: "PRESENT" } } }).candidate_list;
  const { elements, sent } = loadSidePanelHarness([panelStatusResponse(candidateList)]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const card = elements.get("candidateCards").children[0];
  const expand = findElement(card, (element) => element.textContent === "展开全文");
  assert(expand);
  assert.equal(expand.getAttribute("aria-expanded"), "false");
  assert.equal(sent.length, 1);
  await expand.click();
  const collapse = findElement(elements.get("candidateCards").children[0], (element) => element.textContent === "收起");
  assert(collapse);
  assert.equal(collapse.getAttribute("aria-expanded"), "true");
  assert.equal(sent.length, 1);
  await collapse.click();
  assert(findElement(elements.get("candidateCards").children[0], (element) => element.textContent === "展开全文"));
  assert(!elementTreeText(elements.get("candidateCards")).includes("原始 JSON"));
  assert(!elementTreeText(elements.get("candidateCards")).includes("Authorization"));
}

async function sidePanelConfigurationAndClearFlow() {
  const candidateList = listResponse(1).candidate_list;
  const { elements: invalidRuleElements, sent: invalidRuleSent } = loadSidePanelHarness([
    panelStatusResponse(candidateList, null, {
      settings: extensionSettings({ keywords: ["Python"], keywordRule: "MATCH_AT_LEAST_TWO" }),
      deepseekProvider: deepSeekStatus(false),
    }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(invalidRuleElements.get("configDetails").open, false);
  assert.equal(invalidRuleElements.get("jobConfigDetails").open, false);
  assert.equal(invalidRuleElements.get("deepseekConfigDetails").open, false);
  assert.equal(invalidRuleElements.get("keywordMatchRule").options[1].disabled, true);
  assert(invalidRuleElements.get("keywordRuleHint").textContent.includes("至少配置 2 个"));
  assert.equal(invalidRuleElements.get("keywordRulePanel").hidden, false);
  assert.equal(invalidRuleElements.get("toggleKeywordRulePanel").getAttribute("aria-expanded"), "true");
  assert.equal(invalidRuleElements.get("startScreening").disabled, true);
  assert.equal(invalidRuleSent.length, 1);

  const { elements: cancelElements, sent: cancelSent } = loadSidePanelHarness([
    panelStatusResponse(candidateList),
  ], { confirm: () => false });
  await new Promise((resolve) => setTimeout(resolve, 0));
  await cancelElements.get("clearCandidateListCards").click();
  assert.equal(cancelSent.map((message) => message.type).join(","), "GET_STATUS");
  assert.equal(cancelElements.get("candidatePositionTop").textContent, "待筛选 · 第 1 / 1 位 · 总计 1 位");

  const { elements: failedSaveElements } = loadSidePanelHarness([
    panelStatusResponse(),
    { ok: false, error_code: "DEEPSEEK_API_KEY_MISSING" },
    panelStatusResponse(),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  failedSaveElements.get("deepseekApiKey").value = "key-that-must-remain-on-error";
  await failedSaveElements.get("saveDeepseekApiKey").click();
  assert.equal(failedSaveElements.get("deepseekApiKey").value, "key-that-must-remain-on-error");
}

async function sidePanelSelectionPreservedDuringAiUpdateFlow() {
  const candidateList = listResponse(3).candidate_list;
  const aiState = {
    ...aiPrescreen.emptyState("OK"),
    status: "RESULT_READY",
    reason_code: "OK",
    provider_status: "READY",
    summary: {
      session_candidate_count: 3,
      keyword_matched_count: 3,
      keyword_not_matched_count: 0,
      pending_ai_count: 0,
      initial_ai_success_count: 3,
      contract_repair_success_count: 0,
      recommend_contact_count: 3,
      clear_mismatch_count: 0,
      ai_failed_count: 0,
      final_ai_failed_count: 0,
      initial_request_batch_count: 1,
      contract_repair_batch_count: 0,
      skipped_completed_count: 0,
    },
    results: Object.fromEntries(candidateList.profiles.map((profile) => [profile.session_candidate_key, {
      session_candidate_id: profile.session_candidate_key,
      local_keyword_status: "KEYWORD_MATCHED",
      matched_keywords: ["Python"],
        ai_status: "AI_COMPLETED",
        decision: "RECOMMEND_CONTACT",
        reason_tags: ["关键词匹配"],
        reason: "命中目标关键词。",
      evidence: ["Python"],
      input_hash: "hash",
      result_origin: "INITIAL",
    }])),
  };
  const settings = extensionSettings({ keywords: ["Python"] });
  const { elements, sent } = loadSidePanelHarness([
    panelStatusResponse(candidateList, null, { settings, deepseekProvider: deepSeekStatus(true) }),
    { ok: true, candidate_list: candidateList, candidate_list_summary: panelStatusResponse(candidateList).candidate_list_summary, ai_prescreen: aiState },
    panelStatusResponse(candidateList, null, { settings, aiPrescreen: aiState, deepseekProvider: deepSeekStatus(true) }),
    { ok: true, candidate_list: candidateList, candidate_list_summary: panelStatusResponse(candidateList).candidate_list_summary, ai_prescreen: aiState },
    panelStatusResponse(candidateList, null, { settings, aiPrescreen: aiState, deepseekProvider: deepSeekStatus(true) }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await elements.get("nextCandidateTop").click();
  assert.equal(elements.get("candidatePositionTop").textContent, "待筛选 · 第 2 / 3 位 · 总计 3 位");
  await elements.get("startScreening").click();
  assert.equal(elements.get("candidatePositionTop").textContent, "推荐沟通 · 第 2 / 3 位 · 总计 3 位");
  assert(elementTreeText(elements.get("candidateCards")).includes("候选人2"));
  assert.equal(elements.get("candidateCards").children.length, 1);
  assert.equal(sent.filter((message) => message.type === "RUN_KEYWORD_AI_PRESCREEN").length, 1);
}

function deepSeekPayload(ids = ["session-candidate-001"]) {
  return {
    schema: "candidate_list_ai_prescreen_input.v2",
    job_requirements: "Python",
    prompt_version: aiPrescreen.PROMPT_VERSION,
    expected_count: ids.length,
    expected_candidate_ids: ids.slice(),
    candidates: ids.map((id) => ({
      session_candidate_id: id,
      work_years: "5年",
      education: "本科",
      job_search_status: "离职-随时到岗",
      expected_city: "深圳",
      expected_position: "Python",
      expected_salary: "20-30K",
      expected_summary: "深圳 Python",
      advantage_summary: "熟悉 Python",
      skill_tags: ["Python"],
      work_experience: ["业务系统 Python"],
      education_experience: ["计算机 本科"],
      matched_keywords: ["Python"],
      missing_fields: [],
      truncated_fields: [],
    })),
  };
}

function deepSeekResult(payload, decision = "RECOMMEND_CONTACT") {
  return aiResultEnvelope(payload.candidates.map((candidate) => aiResultItem(candidate.session_candidate_id, {
    decision,
    match_score: decision === "CLEAR_MISMATCH" ? 25 : 72,
    reason_tags: decision === "CLEAR_MISMATCH" ? ["条件不匹配"] : ["关键词匹配"],
    reason: decision === "CLEAR_MISMATCH" ? "存在明确职业条件冲突。" : "命中目标关键词，未发现明确职业条件冲突。",
    evidence: candidate.matched_keywords.slice(0, 2),
  })));
}

function deepSeekHttpResponse(result, overrides = {}) {
  const finishReason = Object.prototype.hasOwnProperty.call(overrides, "finishReason") ? overrides.finishReason : "stop";
  const content = Object.prototype.hasOwnProperty.call(overrides, "content") ? overrides.content : JSON.stringify(result);
  const text = Object.prototype.hasOwnProperty.call(overrides, "text")
    ? overrides.text
    : JSON.stringify({ choices: [{ finish_reason: finishReason, message: { content } }] });
  return {
    ok: Object.prototype.hasOwnProperty.call(overrides, "ok") ? overrides.ok : true,
    status: overrides.status || 200,
    text: async () => text,
  };
}

async function expectDeepSeekError(provider, payload, expectedCode) {
  try {
    await provider.prescreen(payload);
    assert.fail(`expected ${expectedCode}`);
  } catch (error) {
    assert.equal(error.code || error.message, expectedCode);
    return error;
  }
}

async function deepSeekDirectProviderFlow() {
  const captures = [];
  const payload = deepSeekPayload(["session-candidate-001"]);
  const provider = aiPrescreen.makeDeepSeekProvider({
    apiKey: "unit-test-session-key",
    fetchImpl: async (url, options) => {
      captures.push({ url, options });
      const body = JSON.parse(options.body);
      const userPayload = JSON.parse(body.messages.find((message) => message.role === "user").content);
      assert.equal(body.model, "deepseek-v4-flash");
       const expectedCount = 1;
       assert.equal(userPayload.expected_candidate_count, expectedCount);
       assert.equal(userPayload.expected_session_candidate_ids.length, expectedCount);
      assert.equal(body.response_format.type, "json_object");
      assert.equal(body.stream, false);
      assert.equal(body.temperature, 0.1);
       assert.equal(body.max_tokens, aiPrescreen._test.outputTokenBudget(expectedCount));
      return deepSeekHttpResponse(deepSeekResult(userPayload));
    },
  });
  const result = await provider.prescreen(payload);
  assert.equal(result.results.length, 1);
  assert.equal(captures.length, 1);
  assert.equal(captures[0].url, "https://api.deepseek.com/v1/chat/completions");
  assert.equal(captures[0].options.method, "POST");
  assert.equal(captures[0].options.headers.Authorization, "Bearer unit-test-session-key");
  assert(!captures[0].options.body.includes("unit-test-session-key"));
  assert.equal(Object.prototype.hasOwnProperty.call(JSON.parse(captures[0].options.body), "thinking"), false);

  const repairPayload = deepSeekPayload(["session-candidate-001"]);
  const repairResult = await provider.prescreen(repairPayload, {
    attempt: "CONTRACT_REPAIR",
    validation_errors: { "session-candidate-001": ["REASON_MISSING"] },
  });
  assert.equal(repairResult.results.length, 1);
  const repairBody = JSON.parse(captures[1].options.body);
  assert.deepEqual(repairBody.thinking, { type: "disabled" });
  assert.equal(JSON.parse(repairBody.messages.find((message) => message.role === "user").content).expected_candidate_count, 1);

  const statusCases = [
    [401, "DEEPSEEK_AUTH_FAILED"],
    [403, "DEEPSEEK_AUTH_FAILED"],
    [402, "DEEPSEEK_BALANCE_OR_QUOTA_ERROR"],
    [429, "DEEPSEEK_RATE_LIMITED"],
    [500, "DEEPSEEK_HTTP_ERROR"],
  ];
  for (const [status, code] of statusCases) {
    const failing = aiPrescreen.makeDeepSeekProvider({
      apiKey: "unit-test-session-key",
      fetchImpl: async () => deepSeekHttpResponse({}, { ok: false, status }),
    });
    const error = await expectDeepSeekError(failing, deepSeekPayload(), code);
    assert.equal(error.contract_repair_eligible, undefined);
  }
  const emptyError = await expectDeepSeekError(aiPrescreen.makeDeepSeekProvider({
    apiKey: "unit-test-session-key",
    fetchImpl: async () => deepSeekHttpResponse({}, { text: "" }),
  }), deepSeekPayload(), "DEEPSEEK_EMPTY_RESPONSE");
  assert.equal(emptyError.contract_repair_eligible, true);
  const envelopeError = await expectDeepSeekError(aiPrescreen.makeDeepSeekProvider({
    apiKey: "unit-test-session-key",
    fetchImpl: async () => deepSeekHttpResponse({}, { text: "not-json" }),
  }), deepSeekPayload(), "DEEPSEEK_INVALID_JSON");
  assert.equal(envelopeError.contract_repair_eligible, true);
  const contentError = await expectDeepSeekError(aiPrescreen.makeDeepSeekProvider({
    apiKey: "unit-test-session-key",
    fetchImpl: async () => deepSeekHttpResponse({}, { content: "not-json" }),
  }), deepSeekPayload(), "DEEPSEEK_INVALID_JSON");
  assert.equal(contentError.contract_repair_eligible, true);
  const incompleteError = await expectDeepSeekError(aiPrescreen.makeDeepSeekProvider({
    apiKey: "unit-test-session-key",
    fetchImpl: async () => deepSeekHttpResponse(deepSeekResult(deepSeekPayload()), { finishReason: "length" }),
  }), deepSeekPayload(), "DEEPSEEK_RESULT_INCOMPLETE");
  assert.equal(incompleteError.contract_repair_eligible, true);
  assert.equal(incompleteError.finish_reason, "LENGTH");
  const fencedProvider = aiPrescreen.makeDeepSeekProvider({
    apiKey: "unit-test-session-key",
    fetchImpl: async (_url, options) => {
      const body = JSON.parse(options.body);
      const userPayload = JSON.parse(body.messages.find((message) => message.role === "user").content);
      const resultText = JSON.stringify(deepSeekResult(userPayload));
      return deepSeekHttpResponse({}, { content: `\uFEFF  \n\`\`\`json\n${resultText}\n\`\`\`  ` });
    },
  });
  const fencedResult = await fencedProvider.prescreen(deepSeekPayload());
  assert.equal(fencedResult.results.length, 1);
  const networkError = await expectDeepSeekError(aiPrescreen.makeDeepSeekProvider({
    apiKey: "unit-test-session-key",
    fetchImpl: async () => { throw new Error("offline"); },
  }), deepSeekPayload(), "DEEPSEEK_NETWORK_ERROR");
  assert.equal(networkError.contract_repair_eligible, undefined);
  const timeoutError = await expectDeepSeekError(aiPrescreen.makeDeepSeekProvider({
    apiKey: "unit-test-session-key",
    fetchImpl: () => new Promise(() => {}),
    timeoutMs: 1,
  }), deepSeekPayload(), "DEEPSEEK_TIMEOUT");
  assert.equal(timeoutError.contract_repair_eligible, undefined);
}

async function deepSeekJobOptimizationContextFlow() {
  const captures = [];
  const provider = aiPrescreen.makeDeepSeekProvider({
    apiKey: "unit-test-optimization-key",
    fetchImpl: async (url, options) => {
      captures.push({ url, options });
      const body = JSON.parse(options.body);
      assert.equal(body.model, "deepseek-v4-flash");
      assert.equal(body.response_format.type, "json_object");
      assert.equal(body.stream, false);
      assert.equal(body.temperature, 0.1);
      assert.equal(body.max_tokens, 240);
      assert(body.messages[0].content.includes("岗位名称"));
      assert(body.messages[0].content.includes("目标关键词"));
      return deepSeekHttpResponse({}, { content: JSON.stringify({ optimized_requirements: "Java 后端工程师，掌握 Java、Spring。" }) });
    },
  });

  const result = await provider.optimizeRequirements("会点 java", {
    job_title: "Java 后端工程师",
    target_keywords: ["Java", "Spring", "java"],
  });
  assert.equal(result.optimized_requirements, "Java 后端工程师，掌握 Java、Spring。");
  const firstBody = JSON.parse(captures[0].options.body);
  const firstUserPayload = JSON.parse(firstBody.messages.find((message) => message.role === "user").content);
  assert.deepEqual(firstUserPayload, {
    job_title: "Java 后端工程师",
    target_keywords: ["Java", "Spring"],
    raw_requirements: "会点 java",
    instructions: [
      "以岗位名称、目标关键词和原始岗位要求共同整理，优先保留用户明确写出的具体词语。",
      "只输出优化后的岗位要求，不输出解释或额外条件。",
    ],
    expected_output: { optimized_requirements: "结合岗位名称和目标关键词，简洁、清楚地整理岗位要求" },
  });
  assert(!captures[0].options.body.includes("unit-test-optimization-key"));

  await provider.optimizeRequirements("", {
    job_title: "数据分析师",
    target_keywords: ["SQL"],
  });
  const secondBody = JSON.parse(captures[1].options.body);
  const secondUserPayload = JSON.parse(secondBody.messages.find((message) => message.role === "user").content);
  assert.deepEqual(secondUserPayload.target_keywords, ["SQL"]);
  assert.equal(secondUserPayload.raw_requirements, "");
}

async function multiProviderCatalogAndRequestFlow() {
  const catalog = require(path.join(root, "provider_catalog.js"));
  assert.deepEqual(catalog.providerOptions().map((item) => item.provider_id), [
    "deepseek", "openai", "moonshot", "zhipu", "qwen", "custom-openai-compatible",
  ]);
  [
    "http://api.example.com/v1",
    "https://localhost:11434/v1",
    "https://127.0.0.1/v1",
    "https://10.0.0.4/v1",
    "https://192.168.1.4/v1",
    "https://192.0.2.4/v1",
    "https://198.51.100.4/v1",
    "https://203.0.113.4/v1",
    "https://[::1]/v1",
    "https://user:password@api.example.com/v1",
    "https://api.example.com/v1?token=secret",
    "https://api.example.com/v1#fragment",
  ].forEach((endpoint) => {
    assert.equal(catalog.validateProviderConfig({ provider_id: "custom-openai-compatible", endpoint, model: "local" }).ok, false, endpoint);
  });
  assert.equal(catalog.validateProviderConfig({ provider_id: "custom-openai-compatible", endpoint: "https://api.example.com/v1", model: "screening-model" }).config.endpoint, "https://api.example.com/v1/chat/completions");

  const payload = deepSeekPayload(["session-candidate-001"]);
  const captures = [];
  const provider = aiPrescreen.makeOpenAICompatibleProvider({
    apiKey: "unit-test-openai-key",
    endpoint: "https://api.example.com/v1/chat/completions",
    model: "screening-model",
    providerId: "custom-openai-compatible",
    providerName: "自定义 OpenAI 兼容服务",
    fetchImpl: async (url, options) => {
      captures.push({ url, body: JSON.parse(options.body), headers: options.headers });
      const body = JSON.parse(options.body);
      const userPayload = JSON.parse(body.messages[1].content);
      return deepSeekHttpResponse(deepSeekResult(userPayload));
    },
  });
  const result = await provider.prescreen(payload);
  assert.equal(result.results.length, 1);
  assert.equal(captures[0].url, "https://api.example.com/v1/chat/completions");
  assert.equal(captures[0].body.model, "screening-model");
  assert.equal(captures[0].headers.Authorization, "Bearer unit-test-openai-key");
  assert.equal(captures[0].body.response_format.type, "json_object");

  const noResponseFormat = aiPrescreen.makeOpenAICompatibleProvider({
    apiKey: "unit-test-zhipu-key",
    endpoint: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
    model: "glm-4-flash",
    providerId: "zhipu",
    supportsJsonObject: false,
    fetchImpl: async (_url, options) => {
      const body = JSON.parse(options.body);
      assert.equal(Object.prototype.hasOwnProperty.call(body, "response_format"), false);
      return deepSeekHttpResponse(deepSeekResult(JSON.parse(body.messages[1].content)));
    },
  });
  await noResponseFormat.prescreen(payload);
}

async function multiProviderBackgroundStorageFlow() {
  const captures = [];
  const bg = loadBackground({
    settings: extensionSettings({ keywords: ["Python"] }),
    fetchImpl: async (url, options) => {
      captures.push({ url, body: JSON.parse(options.body) });
      return deepSeekHttpResponse(deepSeekResult(JSON.parse(JSON.parse(options.body).messages[1].content)));
    },
    sendHandlers: [readinessResponse(), listResponse(1)],
  });
  const savedOpenAi = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_AI_PROVIDER_CONFIG", "side_panel", {
    provider_id: "openai",
    endpoint: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    api_key: "unit-test-openai-key",
    storage_mode: "DEVICE",
  }));
  assert.equal(savedOpenAi.ok, true);
  assert.equal(savedOpenAi.ai_provider.provider_id, "openai");
  assert.equal(savedOpenAi.ai_provider.configured, true);
  assert.equal(JSON.stringify(savedOpenAi).includes("unit-test-openai-key"), false);
  const savedQwen = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_AI_PROVIDER_CONFIG", "side_panel", {
    provider_id: "qwen",
    endpoint: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
    model: "qwen-plus",
    api_key: "unit-test-qwen-key",
    storage_mode: "SESSION",
  }));
  assert.equal(savedQwen.ok, true);
  assert.equal(savedQwen.ai_provider.provider_id, "qwen");
  const savedMoonshot = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_AI_PROVIDER_CONFIG", "side_panel", {
    provider_id: "moonshot",
    endpoint: "https://api.moonshot.cn/v1/chat/completions",
    model: "moonshot-v1-8k",
    api_key: "unit-test-moonshot-key",
    storage_mode: "DEVICE",
  }));
  assert.equal(savedMoonshot.ok, true);
  assert.equal(savedMoonshot.ai_provider.provider_id, "moonshot");
  assert.equal(bg.storage.local["ai_provider_configs_device.v1"].providers.openai.api_key, "unit-test-openai-key");
  assert.equal(bg.storage.local["ai_provider_configs_device.v1"].providers.moonshot.api_key, "unit-test-moonshot-key");
  assert.equal(bg.storage.session["ai_provider_configs_session.v1"].providers.qwen.api_key, "unit-test-qwen-key");
  assert.equal(Object.keys(bg.storage.sync).length, 0);
  const status = await sendBackground(bg.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(status.ai_provider.provider_id, "moonshot");
  assert.equal(status.ai_provider.configured, true);
  assert.equal(status.ai_providers.filter((item) => item.configured).length, 3);
  ["unit-test-openai-key", "unit-test-qwen-key", "unit-test-moonshot-key"].forEach((key) => {
    assert.equal(JSON.stringify(status).includes(key), false);
  });

  const selectedQwen = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SELECT_AI_PROVIDER", "side_panel", { provider_id: "qwen" }));
  assert.equal(selectedQwen.ok, true);
  assert.equal(selectedQwen.ai_provider.provider_id, "qwen");
  assert.equal(selectedQwen.ai_provider.storage_mode, "SESSION");
  assert.equal(bg.storage.local["ai_provider_configs_device.v1"].active_provider_id, "qwen");
  assert.equal(bg.storage.session["ai_provider_configs_session.v1"].active_provider_id, "qwen");
  assert.equal(JSON.stringify(selectedQwen).includes("unit-test-qwen-key"), false);
  const unconfigured = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SELECT_AI_PROVIDER", "side_panel", { provider_id: "zhipu" }));
  assert.equal(unconfigured.ok, false);
  assert.equal(unconfigured.error_code, "AI_PROVIDER_NOT_CONFIGURED");
  assert.equal(unconfigured.ai_provider.provider_id, "qwen");

  await readListIntoBackground(bg, 1);
  const run = await sendBackground(bg.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(run.ok, true);
  await waitForBackgroundAi(bg);
  assert.equal(captures[0].url, "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions");
  assert.equal(captures[0].body.model, "qwen-plus");
  assert.equal(JSON.stringify(bg.storage).includes("候选人1"), false);

  const clearQwen = await sendBackground(bg.listeners.message[0], protocol.makeMessage("CLEAR_AI_PROVIDER_CONFIG", "side_panel", { provider_id: "qwen" }));
  assert.equal(clearQwen.ok, true);
  assert.equal(clearQwen.ai_provider.provider_id, "openai");
  const clearOpenAi = await sendBackground(bg.listeners.message[0], protocol.makeMessage("CLEAR_AI_PROVIDER_CONFIG", "side_panel", { provider_id: "openai" }));
  assert.equal(clearOpenAi.ok, true);
  assert.equal(clearOpenAi.ai_provider.provider_id, "moonshot");
  const clearMoonshot = await sendBackground(bg.listeners.message[0], protocol.makeMessage("CLEAR_AI_PROVIDER_CONFIG", "side_panel", { provider_id: "moonshot" }));
  assert.equal(clearMoonshot.ok, true);
  assert.equal(clearMoonshot.ai_provider.provider_id, "deepseek");
  assert.equal(clearMoonshot.ai_provider.configured, false);
  assert.equal(bg.storage.local["ai_provider_configs_device.v1"], undefined);
  assert.equal(bg.storage.session["ai_provider_configs_session.v1"], undefined);
  assert.equal(Object.keys(bg.storage.sync).length, 0);

  const blockedSender = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SELECT_AI_PROVIDER", "side_panel", { provider_id: "deepseek" }), { tab: ALLOWED_TAB });
  assert.equal(blockedSender.ok, false);
  assert.equal(blockedSender.error_code, "UNTRUSTED_EXTENSION_SENDER");

  const legacy = loadBackground({ localStorage: { "deepseek_api_key_device.v1": "unit-test-legacy-deepseek-key" } });
  await sendBackground(legacy.listeners.message[0], protocol.makeMessage("SAVE_AI_PROVIDER_CONFIG", "side_panel", {
    provider_id: "openai", endpoint: "https://api.openai.com/v1", model: "gpt-4o-mini", api_key: "unit-test-openai-key", storage_mode: "DEVICE",
  }));
  const selectedLegacy = await sendBackground(legacy.listeners.message[0], protocol.makeMessage("SELECT_AI_PROVIDER", "side_panel", { provider_id: "deepseek" }));
  assert.equal(selectedLegacy.ok, true);
  assert.equal(selectedLegacy.ai_provider.provider_id, "deepseek");
  assert.equal(JSON.stringify(selectedLegacy).includes("unit-test-legacy-deepseek-key"), false);
}

async function multiProviderSidePanelFlow() {
  const openAi = providerStatus("openai", true);
  const qwen = providerStatus("qwen", true, { storage_mode: "SESSION" });
  const zhipu = providerStatus("zhipu", false);
  const { elements, sent } = loadSidePanelHarness([
    panelStatusResponse(idleCandidateList(), null, { aiProvider: openAi, aiProviders: [openAi, qwen, zhipu] }),
    { ok: true, ai_provider: qwen, ai_providers: [openAi, qwen, zhipu] },
    panelStatusResponse(idleCandidateList(), null, { aiProvider: qwen, aiProviders: [openAi, qwen, zhipu] }),
    { ok: true, ai_provider: openAi },
    panelStatusResponse(idleCandidateList(), null, { aiProvider: openAi, aiProviders: [openAi, qwen, zhipu] }),
    { ok: true, ai_provider: openAi },
    panelStatusResponse(idleCandidateList(), null, { aiProvider: openAi, aiProviders: [openAi, qwen, zhipu] }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(elements.get("aiProviderSelect").value, "openai");
  assert.equal(elements.get("aiEndpoint").value, "https://api.openai.com/v1/chat/completions");
  assert.equal(elements.get("aiModel").value, "gpt-4o-mini");
  elements.get("aiProviderSelect").value = "qwen";
  await elements.get("aiProviderSelect").listeners.change();
  assert.equal(sent[1].type, "SELECT_AI_PROVIDER");
  assert.deepEqual(sent[1].payload, { provider_id: "qwen" });
  assert.equal(elements.get("aiEndpoint").value, "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions");
  assert.equal(elements.get("aiModel").value, "qwen-plus");
  assert.equal(elements.get("deepseekApiKey").value, "");
  elements.get("aiProviderSelect").value = "zhipu";
  await elements.get("aiProviderSelect").listeners.change();
  assert.equal(sent.length, 3);
  assert.equal(elements.get("aiModel").value, "glm-4-flash");
  assert(elements.get("actionFeedback").textContent.includes("尚未配置"));
  elements.get("aiProviderSelect").value = "openai";
  await elements.get("aiProviderSelect").listeners.change();
  elements.get("deepseekApiKey").value = "unit-test-openai-key";
  await elements.get("saveDeepseekApiKey").click();
  assert.equal(elements.get("deepseekApiKey").value, "");
  assert.equal(sent[3].type, "SELECT_AI_PROVIDER");
  assert.equal(sent[5].type, "SAVE_AI_PROVIDER_CONFIG");
  assert.equal(sent[5].payload.provider_id, "openai");
  assert.equal(sent[5].payload.endpoint, "https://api.openai.com/v1/chat/completions");
  assert.equal(sent[5].payload.model, "gpt-4o-mini");
  assert.equal(sent[5].payload.api_key, "unit-test-openai-key");
}

async function multiProviderPermissionFlow() {
  const zhipuUnconfigured = providerStatus("zhipu", false);
  const zhipuConfigured = providerStatus("zhipu", true);
  const builtInPermissionState = { containsResult: false, requestResult: false };
  const builtIn = loadSidePanelHarness([
    panelStatusResponse(idleCandidateList(), null, { aiProvider: zhipuUnconfigured, aiProviders: [zhipuUnconfigured] }),
    { ok: true, ai_provider: zhipuConfigured },
    panelStatusResponse(idleCandidateList(), null, { aiProvider: zhipuConfigured, aiProviders: [zhipuConfigured] }),
  ], { permissionState: builtInPermissionState });
  await new Promise((resolve) => setTimeout(resolve, 0));
  builtIn.elements.get("deepseekApiKey").value = "unit-test-zhipu-key";
  await builtIn.elements.get("saveDeepseekApiKey").click();
  assert.equal(builtIn.sent[1].type, "SAVE_AI_PROVIDER_CONFIG");
  assert.equal(builtInPermissionState.containsCalls.length, 0);
  assert.equal(builtInPermissionState.requestCalls.length, 0);

  const customEndpoint = "https://api.vendor.example/v1";
  const customNormalizedEndpoint = "https://api.vendor.example/v1/chat/completions";
  const customUnconfigured = providerStatus("custom-openai-compatible", false, { endpoint: customNormalizedEndpoint, model: "screening-model" });
  const customConfigured = providerStatus("custom-openai-compatible", true, { endpoint: customNormalizedEndpoint, model: "screening-model" });
  const customPermissionState = { containsResult: false, requestResult: true };
  const custom = loadSidePanelHarness([
    panelStatusResponse(idleCandidateList(), null, { aiProvider: customUnconfigured, aiProviders: [customUnconfigured] }),
    { ok: true, ai_provider: customConfigured },
    panelStatusResponse(idleCandidateList(), null, { aiProvider: customConfigured, aiProviders: [customConfigured] }),
  ], { permissionState: customPermissionState });
  await new Promise((resolve) => setTimeout(resolve, 0));
  custom.elements.get("aiEndpoint").value = customEndpoint;
  custom.elements.get("aiModel").value = "screening-model";
  custom.elements.get("deepseekApiKey").value = "unit-test-custom-key";
  await custom.elements.get("saveDeepseekApiKey").click();
  assert.deepEqual(customPermissionState.containsCalls, [{ origins: ["https://api.vendor.example/*"] }]);
  assert.deepEqual(customPermissionState.requestCalls, [{ origins: ["https://api.vendor.example/*"] }]);
  assert.equal(custom.sent[1].type, "SAVE_AI_PROVIDER_CONFIG");
  assert.equal(custom.sent[1].payload.endpoint, customEndpoint);
  assert.equal(custom.sent[1].payload.model, "screening-model");

  const deniedPermissionState = { containsResult: false, requestResult: false };
  const denied = loadSidePanelHarness([
    panelStatusResponse(idleCandidateList(), null, { aiProvider: customUnconfigured, aiProviders: [customUnconfigured] }),
  ], { permissionState: deniedPermissionState });
  await new Promise((resolve) => setTimeout(resolve, 0));
  denied.elements.get("aiEndpoint").value = customEndpoint;
  denied.elements.get("aiModel").value = "screening-model";
  denied.elements.get("deepseekApiKey").value = "unit-test-denied-key";
  await denied.elements.get("saveDeepseekApiKey").click();
  assert.equal(denied.sent.length, 1);
  assert.equal(deniedPermissionState.requestCalls.length, 1);
  assert(denied.elements.get("actionFeedback").textContent.includes("配置未保存"));

  const unavailable = loadSidePanelHarness([
    panelStatusResponse(idleCandidateList(), null, { aiProvider: customUnconfigured, aiProviders: [customUnconfigured] }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  unavailable.elements.get("aiEndpoint").value = customEndpoint;
  unavailable.elements.get("aiModel").value = "screening-model";
  unavailable.elements.get("deepseekApiKey").value = "unit-test-unavailable-key";
  await unavailable.elements.get("saveDeepseekApiKey").click();
  assert.equal(unavailable.sent.length, 1);
  assert(unavailable.elements.get("actionFeedback").textContent.includes("配置未保存"));

  const unsafePermissionState = { containsResult: true, requestResult: true };
  const unsafe = loadSidePanelHarness([
    panelStatusResponse(idleCandidateList(), null, { aiProvider: customUnconfigured, aiProviders: [customUnconfigured] }),
  ], { permissionState: unsafePermissionState });
  await new Promise((resolve) => setTimeout(resolve, 0));
  unsafe.elements.get("aiEndpoint").value = "https://127.0.0.1/v1";
  unsafe.elements.get("aiModel").value = "local-model";
  unsafe.elements.get("deepseekApiKey").value = "unit-test-unsafe-key";
  await unsafe.elements.get("saveDeepseekApiKey").click();
  assert.equal(unsafe.sent.length, 1);
  assert.equal(unsafePermissionState.containsCalls.length, 0);
  assert.equal(unsafePermissionState.requestCalls.length, 0);
}

async function backgroundJobRequirementOptimizationContextFlow() {
  const calls = [];
  const provider = {
    async optimizeRequirements(requirements, context) {
      calls.push({ requirements, context });
      return { optimized_requirements: "Java 后端工程师，掌握 Java、Spring。" };
    },
  };
  const bg = loadBackground({ aiProvider: provider });
  const first = await sendBackground(bg.listeners.message[0], protocol.makeMessage("OPTIMIZE_JOB_REQUIREMENTS", "side_panel", {
    requirements: "会点 java",
    job_title: "Java 后端工程师",
    target_keywords: ["Java", "Spring", "java"],
  }));
  assert.equal(first.ok, true);
  assert.deepEqual(calls[0], {
    requirements: "会点 java",
    context: { job_title: "Java 后端工程师", target_keywords: ["Java", "Spring"] },
  });

  const titleOnly = await sendBackground(bg.listeners.message[0], protocol.makeMessage("OPTIMIZE_JOB_REQUIREMENTS", "side_panel", {
    requirements: "",
    job_title: "数据分析师",
    target_keywords: "SQL, Python, sql",
  }));
  assert.equal(titleOnly.ok, true);
  assert.deepEqual(calls[1].context, { job_title: "数据分析师", target_keywords: ["SQL", "Python"] });

  const missing = await sendBackground(bg.listeners.message[0], protocol.makeMessage("OPTIMIZE_JOB_REQUIREMENTS", "side_panel", {}));
  assert.equal(missing.ok, false);
  assert.equal(missing.error_code, "JOB_OPTIMIZATION_INPUT_MISSING");
}

function assertNoKeyMaterial(value, key) {
  const text = JSON.stringify(value);
  assert(!text.includes(key), "API key leaked");
  assert(!text.includes(`Bearer ${key}`), "Authorization header leaked");
  assert(!text.includes("api_key"), "api_key field leaked");
  assert(!text.includes("key_length"), "key length field leaked");
  assert(!text.includes("key_preview"), "key preview field leaked");
  assert(!text.includes("key_prefix"), "key prefix field leaked");
  assert(!text.includes("key_suffix"), "key suffix field leaked");
}

async function deepSeekPersistentKeyFlow() {
  let fetchCount = 0;
  const deviceKey = "unit-test-device-key";
  const sessionKey = "unit-test-session-key";
  const bg = loadBackground({
    settings: extensionSettings({ keywords: ["Python"] }),
    fetchImpl: async () => { fetchCount += 1; throw new Error("must not call fetch without key"); },
    sendHandlers: [readinessResponse(), listResponse(1)],
  });
  assert.deepEqual(bg.accessLevels.local, ["TRUSTED_CONTEXTS"]);
  assert.deepEqual(bg.accessLevels.session, ["TRUSTED_CONTEXTS"]);

  const initialStatus = await sendBackground(bg.listeners.message[0], protocol.makeMessage("GET_DEEPSEEK_PROVIDER_STATUS", "side_panel"));
  assert.equal(initialStatus.deepseek_provider.configured, false);
  assert.equal(initialStatus.deepseek_provider.storage_mode, "NOT_CONFIGURED");
  const trustedPanelSender = { id: "unit-extension-id", url: "chrome-extension://unit-extension-id/side_panel.html" };
  const trustedStatus = await sendBackground(bg.listeners.message[0], protocol.makeMessage("GET_DEEPSEEK_PROVIDER_STATUS", "side_panel"), trustedPanelSender);
  assert.equal(trustedStatus.ok, true);
  assert.equal(trustedStatus.deepseek_provider.configured, false);

  const defaultDevice = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_DEEPSEEK_API_KEY", "side_panel", { api_key: deviceKey }));
  assert.equal(defaultDevice.ok, true);
  assert.equal(bg.storage.local["deepseek_api_key_device.v1"], deviceKey);
  assert.equal(bg.storage.session["deepseek_api_key_session.v1"], undefined);
  assert.equal(bg.storage.sync["deepseek_api_key_device.v1"], undefined);
  assert.equal(defaultDevice.deepseek_provider.storage_mode, "DEVICE");
  assertNoKeyMaterial(defaultDevice, deviceKey);

  const reopenStatus = await sendBackground(bg.listeners.message[0], protocol.makeMessage("GET_DEEPSEEK_PROVIDER_STATUS", "side_panel"));
  assert.equal(reopenStatus.deepseek_provider.configured, true);
  assert.equal(reopenStatus.deepseek_provider.storage_mode, "DEVICE");
  assertNoKeyMaterial(reopenStatus, deviceKey);

  const restartedWorker = loadBackground({
    settings: extensionSettings({ keywords: ["Python"] }),
    localStorage: { ...bg.storage.local },
    sessionStorage: { ...bg.storage.session },
  });
  const restartStatus = await sendBackground(restartedWorker.listeners.message[0], protocol.makeMessage("GET_DEEPSEEK_PROVIDER_STATUS", "side_panel"));
  assert.equal(restartStatus.deepseek_provider.configured, true);
  assert.equal(restartStatus.deepseek_provider.storage_mode, "DEVICE");

  const browserRestart = loadBackground({
    settings: extensionSettings({ keywords: ["Python"] }),
    localStorage: { ...bg.storage.local },
    sessionStorage: {},
  });
  const browserRestartStatus = await sendBackground(browserRestart.listeners.message[0], protocol.makeMessage("GET_DEEPSEEK_PROVIDER_STATUS", "side_panel"));
  assert.equal(browserRestartStatus.deepseek_provider.configured, true);
  assert.equal(browserRestartStatus.deepseek_provider.storage_mode, "DEVICE");

  const sessionSave = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_DEEPSEEK_API_KEY", "side_panel", { api_key: sessionKey, storage_mode: "SESSION" }));
  assert.equal(sessionSave.ok, true);
  assert.equal(bg.storage.session["deepseek_api_key_session.v1"], sessionKey);
  assert.equal(bg.storage.local["deepseek_api_key_device.v1"], undefined);
  assert.equal(bg.storage.sync["deepseek_api_key_session.v1"], undefined);
  assert.equal(sessionSave.deepseek_provider.storage_mode, "SESSION");
  assertNoKeyMaterial(sessionSave, sessionKey);

  const browserRestartWithSessionCleared = loadBackground({
    settings: extensionSettings({ keywords: ["Python"] }),
    localStorage: {},
    sessionStorage: {},
  });
  const sessionRestartStatus = await sendBackground(browserRestartWithSessionCleared.listeners.message[0], protocol.makeMessage("GET_DEEPSEEK_PROVIDER_STATUS", "side_panel"));
  assert.equal(sessionRestartStatus.deepseek_provider.configured, false);
  assert.equal(sessionRestartStatus.deepseek_provider.storage_mode, "NOT_CONFIGURED");

  const extensionReloadWithDeviceKept = loadBackground({
    settings: extensionSettings({ keywords: ["Python"] }),
    localStorage: { "deepseek_api_key_device.v1": deviceKey },
    sessionStorage: {},
  });
  const extensionReloadStatus = await sendBackground(extensionReloadWithDeviceKept.listeners.message[0], protocol.makeMessage("GET_DEEPSEEK_PROVIDER_STATUS", "side_panel"));
  assert.equal(extensionReloadStatus.deepseek_provider.configured, true);
  assert.equal(extensionReloadStatus.deepseek_provider.storage_mode, "DEVICE");
  assertNoKeyMaterial(extensionReloadStatus, deviceKey);

  const migratedToDevice = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SET_DEEPSEEK_KEY_STORAGE_MODE", "side_panel", { storage_mode: "DEVICE" }));
  assert.equal(migratedToDevice.ok, true);
  assert.equal(bg.storage.local["deepseek_api_key_device.v1"], sessionKey);
  assert.equal(bg.storage.session["deepseek_api_key_session.v1"], undefined);
  assert.equal(migratedToDevice.deepseek_provider.storage_mode, "DEVICE");
  assertNoKeyMaterial(migratedToDevice, sessionKey);

  const migratedToSession = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SET_DEEPSEEK_KEY_STORAGE_MODE", "side_panel", { storage_mode: "SESSION" }));
  assert.equal(migratedToSession.ok, true);
  assert.equal(bg.storage.session["deepseek_api_key_session.v1"], sessionKey);
  assert.equal(bg.storage.local["deepseek_api_key_device.v1"], undefined);
  assert.equal(migratedToSession.deepseek_provider.storage_mode, "SESSION");
  assertNoKeyMaterial(migratedToSession, sessionKey);

  const bothPresent = loadBackground({
    localStorage: { "deepseek_api_key_device.v1": deviceKey },
    sessionStorage: { "deepseek_api_key_session.v1": sessionKey },
  });
  const bothStatus = await sendBackground(bothPresent.listeners.message[0], protocol.makeMessage("GET_DEEPSEEK_PROVIDER_STATUS", "side_panel"));
  assert.equal(bothStatus.deepseek_provider.storage_mode, "DEVICE");
  assert.equal(bothPresent.storage.local["deepseek_api_key_device.v1"], deviceKey);
  assert.equal(bothPresent.storage.session["deepseek_api_key_session.v1"], undefined);

  const contentSender = { tab: { id: 7 }, url: "https://www.zhipin.com/web/chat/recommend" };
  const blockedSave = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_DEEPSEEK_API_KEY", "side_panel", { api_key: "blocked", storage_mode: "DEVICE" }), contentSender);
  const blockedMode = await sendBackground(bg.listeners.message[0], protocol.makeMessage("SET_DEEPSEEK_KEY_STORAGE_MODE", "side_panel", { storage_mode: "DEVICE" }), contentSender);
  const blockedClear = await sendBackground(bg.listeners.message[0], protocol.makeMessage("CLEAR_DEEPSEEK_API_KEY", "side_panel"), contentSender);
  const blockedStatus = await sendBackground(bg.listeners.message[0], protocol.makeMessage("GET_DEEPSEEK_PROVIDER_STATUS", "side_panel"), contentSender);
  [blockedSave, blockedMode, blockedClear, blockedStatus].forEach((response) => {
    assert.equal(response.ok, false);
    assert.equal(response.error_code, "UNTRUSTED_EXTENSION_SENDER");
  });

  const cleared = await sendBackground(bg.listeners.message[0], protocol.makeMessage("CLEAR_DEEPSEEK_API_KEY", "side_panel"));
  assert.equal(cleared.ok, true);
  assert.equal(bg.storage.session["deepseek_api_key_session.v1"], undefined);
  assert.equal(bg.storage.local["deepseek_api_key_device.v1"], undefined);
  await readListIntoBackground(bg, 1);
  const runStart = await sendBackground(bg.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(runStart.ok, true);
  const run = await waitForBackgroundAi(bg);
  assert.equal(run.ai_prescreen.reason_code, "DEEPSEEK_API_KEY_MISSING");
  assert.equal(fetchCount, 0);
}

async function deepSeekBackgroundRequestFlow() {
  const captures = [];
  const bg = loadBackground({
    settings: extensionSettings({ keywords: ["Python"] }),
    fetchImpl: async (url, options) => {
      captures.push({ url, options });
      const body = JSON.parse(options.body);
      const userPayload = JSON.parse(body.messages.find((message) => message.role === "user").content);
      return deepSeekHttpResponse(deepSeekResult(userPayload));
    },
    sendHandlers: [readinessResponse(), listResponse(11, {
      profileOverrides: keywordProfileOverrides(11, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]),
    })],
  });
  await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_DEEPSEEK_API_KEY", "side_panel", { api_key: "unit-test-device-key", storage_mode: "DEVICE" }));
  await readListIntoBackground(bg, 11);
  const responseStart = await sendBackground(bg.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(responseStart.ok, true);
  const response = await waitForBackgroundAi(bg);
  assert.equal(response.ai_prescreen.summary.keyword_matched_count, 11);
  assert.equal(response.ai_prescreen.summary.recommend_contact_count, 11);
  assert.deepEqual(captures.map((capture) => JSON.parse(JSON.parse(capture.options.body).messages.find((message) => message.role === "user").content).candidates.length), Array(11).fill(1));
  assert(captures.every((capture) => capture.url === "https://api.deepseek.com/v1/chat/completions"));
  assert(captures.every((capture) => JSON.parse(capture.options.body).model === "deepseek-v4-flash"));
  assert(captures.every((capture) => capture.options.headers.Authorization === "Bearer unit-test-device-key"));
  assert.equal(bg.storage.local["deepseek_api_key_device.v1"], "unit-test-device-key");
  assert.equal(bg.storage.session["deepseek_api_key_session.v1"], undefined);
  assert(!JSON.stringify(bg.storage.sync).includes("unit-test-device-key"));
  assert.equal(bg.storage.local["candidate_list_loaded_profiles.v2"], undefined);
  assert.equal(bg.storage.local["candidate_list_ai_prescreen_result.v4"], undefined);
  assert(!JSON.stringify(response).includes("unit-test-device-key"));
  assert(!JSON.stringify(response).includes("Bearer unit-test-device-key"));

  const rerunStart = await sendBackground(bg.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(rerunStart.ok, true);
  const rerun = await waitForBackgroundAi(bg);
  assert.equal(rerun.ai_prescreen.reason_code, "REUSED_CACHED_AI_RESULTS");
  assert.equal(captures.length, 11);
}

async function deepSeekPiiRedactionFlow() {
  const captures = [];
  const bg = loadBackground({
    settings: extensionSettings({ keywords: ["Python"] }),
    fetchImpl: async (url, options) => {
      captures.push({ url, options });
      const body = JSON.parse(options.body);
      const userPayload = JSON.parse(body.messages.find((message) => message.role === "user").content);
      return deepSeekHttpResponse(deepSeekResult(userPayload));
    },
    sendHandlers: [readinessResponse(), listResponse(1, {
      profileOverrides: {
        "001": {
          name: "赵小明",
          position: "Python 工程师",
          tags: ["Python"],
          advantage: "我叫赵小明，手机 13812345678，邮箱 a@example.com，微信 wxabc1234，QQ 12345678，主页 https://example.com/profile。",
          work: ["业务系统 Python"],
          edu: ["计算机 本科"],
        },
      },
    })],
  });
  await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_DEEPSEEK_API_KEY", "side_panel", { api_key: "unit-test-device-key", storage_mode: "DEVICE" }));
  await readListIntoBackground(bg, 1);
  const response = await sendBackground(bg.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(response.ok, true);
  const requestText = JSON.stringify(JSON.parse(captures[0].options.body));
  ["赵小明", "13812345678", "a@example.com", "wxabc1234", "12345678", "https://example.com"].forEach((forbidden) => {
    assert(!requestText.includes(forbidden), `${forbidden} leaked into DeepSeek request`);
  });
  ["[NAME_REDACTED]", "[PHONE_REDACTED]", "[EMAIL_REDACTED]", "[URL_REDACTED]", "[CONTACT_REDACTED]"].forEach((token) => {
    assert(requestText.includes(token), `${token} missing from redacted DeepSeek request`);
  });
}

async function deepSeekPrivacyFailureBlocksFetchFlow() {
  let fetchCount = 0;
  const provider = aiPrescreen.makeDeepSeekProvider({
    apiKey: "unit-test-session-key",
    fetchImpl: async () => { fetchCount += 1; return deepSeekHttpResponse(deepSeekResult(deepSeekPayload())); },
  });
  const payload = deepSeekPayload();
  payload.candidates[0].advantage_summary = "手机号 13812345678";
  await expectDeepSeekError(provider, payload, "DEEPSEEK_PRIVACY_CHECK_FAILED");
  assert.equal(fetchCount, 0);
}

async function deepSeekValidationMappingFlow() {
  const candidateList = listResponse(2, { profileOverrides: keywordProfileOverrides(2, [1, 2]) }).candidate_list;
  const settings = extensionSettings({ keywords: ["Python"] });
  async function runWith(rawResult) {
    return aiPrescreen.runKeywordAiPrescreen({
      candidateList,
      settings,
      provider: {
        configured: true,
        provider_kind: "deepseek",
        provider_id: "deepseek-v4-flash",
        provider_status: "CONFIGURED_DEVICE",
        model_identifier: "deepseek-v4-flash",
        prescreen: async () => rawResult,
      },
    });
  }
  const badSchema = await runWith({ schema: "bad", results: [] });
  assert.equal(badSchema.results["session-candidate-001"].reason, "AI_REPAIR_SCHEMA_INVALID");

  const duplicate = await runWith(aiResultEnvelope([
    aiResultItem("session-candidate-001", { reason: "命中目标关键词。", evidence: ["Python"] }),
    aiResultItem("session-candidate-001", { decision: "CLEAR_MISMATCH", match_score: 25, reason: "存在明确职业条件冲突。", evidence: ["Python"] }),
  ]));
  assert.equal(duplicate.results["session-candidate-001"].reason, "AI_REPAIR_RESULT_AMBIGUOUS");

  const unknown = await runWith(aiResultEnvelope([aiResultItem("unknown", { reason: "命中目标关键词。", evidence: ["Python"] })]));
  assert.equal(unknown.results["session-candidate-001"].reason, "AI_REPAIR_EXPECTED_RESULT_MISSING");

  const missing = await runWith(aiResultEnvelope([aiResultItem("session-candidate-001", { reason: "命中目标关键词。", evidence: ["Python"] })]));
  assert.equal(missing.results["session-candidate-001"].ai_status, "AI_COMPLETED");
  assert.equal(missing.results["session-candidate-002"].reason, "AI_REPAIR_EXPECTED_RESULT_MISSING");
}

async function deepSeekContractRepairProductionFlow() {
  const candidateList = listResponse(5, { profileOverrides: keywordProfileOverrides(5, [1, 2, 3, 4, 5]) }).candidate_list;
  const settings = extensionSettings({ keywords: ["Python"] });
  const calls = [];
  const provider = {
    configured: true,
    provider_kind: "deepseek",
    provider_id: "deepseek-v4-flash",
    provider_status: "CONFIGURED_DEVICE",
    model_identifier: "deepseek-v4-flash",
    async prescreen(payload, options = {}) {
      calls.push({ payload, attempt: options.attempt || "UNKNOWN" });
      if (options.attempt === "INITIAL") {
        const candidate = payload.candidates[0];
        return aiResultEnvelope(candidate.session_candidate_id === "session-candidate-005" ? [] : [aiResultItem(candidate.session_candidate_id, {
          reason_tags: ["关键词匹配"],
          reason: "命中目标关键词。",
          evidence: candidate.matched_keywords,
        })]);
      }
      return deepSeekResult(payload, "RECOMMEND_CONTACT");
    },
  };
  const runningStates = [];
  const finalState = await aiPrescreen.runKeywordAiPrescreen({
    candidateList,
    settings,
    provider,
    onBatchComplete: (state) => runningStates.push(state),
  });
  assert.equal(finalState.status, "RESULT_READY");
  assert.equal(calls.length, 6);
  assert(calls.every((call) => call.payload.candidates.length === 1));
  assert.deepEqual(calls.filter((call) => call.attempt === "CONTRACT_REPAIR").map((call) => call.payload.candidates[0].session_candidate_id), ["session-candidate-005"]);
  assert.equal(finalState.summary.initial_ai_success_count, 4);
  assert.equal(finalState.summary.contract_repair_success_count, 1);
  assert.equal(finalState.summary.final_ai_failed_count, 0);
  assert.equal(finalState.summary.initial_request_batch_count, 5);
  assert.equal(finalState.summary.contract_repair_batch_count, 1);
  assert.equal(finalState.results["session-candidate-005"].result_origin, "CONTRACT_REPAIR");
  assert(runningStates.some((state) => state.reason_code === "DEEPSEEK_CONTRACT_REPAIR_RUNNING"));
  const diagnosticText = JSON.stringify(finalState.contract_diagnostics);
  ["候选人", "session-candidate", "命中目标关键词"].forEach((forbidden) => assert(!diagnosticText.includes(forbidden)));
  assert.equal(finalState.contract_diagnostics.length, 6);
}

async function deepSeekFiveCandidateRepairLimitFlow() {
  const candidateList = listResponse(5, { profileOverrides: keywordProfileOverrides(5, [1, 2, 3, 4, 5]) }).candidate_list;
  const settings = extensionSettings({ keywords: ["Python"] });
  const calls = [];
  const provider = {
    configured: true,
    provider_id: "fake-contract-provider",
    async prescreen(payload, options = {}) {
      calls.push({ payload, attempt: options.attempt });
      if (options.attempt === "INITIAL") {
        const candidate = payload.candidates[0];
        return aiResultEnvelope([aiResultItem(candidate.session_candidate_id, {
          decision: candidate.session_candidate_id === "session-candidate-005" ? "INVALID" : "RECOMMEND_CONTACT",
          reason_tags: ["关键词匹配"],
          reason: candidate.session_candidate_id === "session-candidate-005" ? "不应自动猜测。" : "命中目标关键词。",
          evidence: candidate.matched_keywords,
        })]);
      }
      return deepSeekResult(payload, "RECOMMEND_CONTACT");
    },
  };
  const state = await aiPrescreen.runKeywordAiPrescreen({ candidateList, settings, provider });
  assert.equal(state.status, "RESULT_READY");
  assert.equal(calls.length, 6);
  assert(calls.every((call) => call.payload.candidates.length === 1));
  assert.equal(state.results["session-candidate-005"].ai_status, "AI_COMPLETED");
  assert.equal(state.results["session-candidate-005"].result_origin, "CONTRACT_REPAIR");
  assert.equal(state.summary.initial_ai_success_count, 4);
  assert.equal(state.summary.contract_repair_success_count, 1);
}

async function deepSeekBatchCountAndResultOrderFlow() {
  const count = 42;
  const candidateList = listResponse(count, { profileOverrides: keywordProfileOverrides(count, Array.from({ length: count }, (_unused, index) => index + 1)) }).candidate_list;
  const provider = makeCapturingProvider();
  const state = await aiPrescreen.runKeywordAiPrescreen({
    candidateList,
    settings: extensionSettings({ keywords: ["Python"] }),
    provider,
  });
  assert.equal(state.status, "RESULT_READY");
  assert.equal(state.summary.keyword_matched_count, 42);
  assert.equal(state.summary.initial_request_batch_count, 42);
  assert(provider.calls.every((call) => call.candidates.length === 1));
  assert.equal(Object.keys(state.results).length, 42);
}

async function deepSeekPartialBatchPreservesSuccessFlow() {
  let callIndex = 0;
  const bg = loadBackground({
    settings: extensionSettings({ keywords: ["Python"] }),
    fetchImpl: async (_url, options) => {
      const body = JSON.parse(options.body);
      const userPayload = JSON.parse(body.messages.find((message) => message.role === "user").content);
      callIndex += 1;
      if (userPayload.expected_session_candidate_ids[0] === "session-candidate-006") return deepSeekHttpResponse({}, { ok: false, status: 500 });
      return deepSeekHttpResponse(deepSeekResult(userPayload));
    },
    sendHandlers: [readinessResponse(), listResponse(6, {
      profileOverrides: keywordProfileOverrides(6, [1, 2, 3, 4, 5, 6]),
    })],
  });
  await sendBackground(bg.listeners.message[0], protocol.makeMessage("SAVE_DEEPSEEK_API_KEY", "side_panel", { api_key: "unit-test-device-key", storage_mode: "DEVICE" }));
  await readListIntoBackground(bg, 6);
  const responseStart = await sendBackground(bg.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(responseStart.ok, true);
  const response = await waitForBackgroundAi(bg);
  assert.equal(response.ai_prescreen.summary.recommend_contact_count, 5);
  assert.equal(response.ai_prescreen.summary.ai_failed_count, 1);
  assert.equal(response.ai_prescreen.summary.initial_request_batch_count, 6);
  assert.equal(response.ai_prescreen.summary.contract_repair_batch_count, 0);
  assert.equal(response.ai_prescreen.results["session-candidate-006"].reason, "DEEPSEEK_HTTP_ERROR");
}

async function sidePanelDeepSeekKeyFlow() {
  const { elements, sent } = loadSidePanelHarness([
    panelStatusResponse(),
    { ok: true, deepseek_provider: deepSeekStatus(true, { storage_mode: "DEVICE" }) },
    panelStatusResponse(idleCandidateList(), null, { deepseekProvider: deepSeekStatus(true) }),
    { ok: true, deepseek_provider: deepSeekStatus(true, { storage_mode: "SESSION" }) },
    panelStatusResponse(idleCandidateList(), null, { deepseekProvider: deepSeekStatus(true, { storage_mode: "SESSION" }) }),
    { ok: true, deepseek_provider: deepSeekStatus(false) },
    panelStatusResponse(idleCandidateList(), null, { deepseekProvider: deepSeekStatus(false) }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(elements.get("deepseekStorageModeSelect").value, "DEVICE");
  elements.get("deepseekApiKey").value = "unit-test-device-key";
  await elements.get("saveDeepseekApiKey").click();
  assert.equal(elements.get("deepseekApiKey").value, "");
  assert.equal(elements.get("deepseekMissingBanner").hidden, true);
  assert.equal(elements.get("deepseekProviderIndicator").textContent, "✓");
  assert(elements.get("deepseekProviderIndicator").className.includes("configured"));
  assert.equal(elements.get("deepseekProviderIndicator").getAttribute("aria-label"), "DeepSeek 已配置");
  assert.equal(elements.get("deepseekProviderStatus").textContent, "已配置 · 保存方式：本设备");
  assert(!elements.get("deepseekProviderStatus").textContent.includes("deepseek-v4-flash"));
  elements.get("deepseekStorageModeSelect").value = "SESSION";
  await elements.get("deepseekStorageModeSelect").listeners.change();
  await elements.get("clearDeepseekApiKey").click();
  assert.equal(elements.get("deepseekMissingBanner").hidden, false);
  assert.equal(elements.get("deepseekProviderIndicator").textContent, "×");
  assert(elements.get("deepseekProviderIndicator").className.includes("unconfigured"));
  assert.equal(sent.map((item) => item.type).join(","), "GET_STATUS,SAVE_DEEPSEEK_API_KEY,GET_STATUS,SET_DEEPSEEK_KEY_STORAGE_MODE,GET_STATUS,CLEAR_DEEPSEEK_API_KEY,GET_STATUS");
  assert.equal(sent[1].payload.api_key, "unit-test-device-key");
  assert.equal(sent[1].payload.storage_mode, "DEVICE");
  assert.equal(sent[3].payload.storage_mode, "SESSION");
}

async function sidePanelDeepSeekTutorialFlow() {
  const { elements, sent } = loadSidePanelHarness([
    panelStatusResponse(),
    { ok: true, tutorial: "deepseek_key_tutorial.html" },
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await elements.get("openDeepseekKeyTutorial").click();
  assert.deepEqual(sent.map((item) => item.type), ["GET_STATUS", "OPEN_DEEPSEEK_KEY_TUTORIAL"]);
}

async function sidePanelConfiguredDeepSeekBannerFlow() {
  const { elements } = loadSidePanelHarness([
    panelStatusResponse(idleCandidateList(), null, { deepseekProvider: deepSeekStatus(true, { storage_mode: "DEVICE" }) }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(elements.get("deepseekMissingBanner").hidden, true);
  assert.equal(elements.get("deepseekProviderIndicator").textContent, "✓");
  assert.equal(elements.get("deepseekProviderStatus").textContent, "已配置 · 保存方式：本设备");
  assert(readExtensionFile("side_panel.css").includes("[hidden] { display: none !important; }"));
}

async function sidePanelConfigurationDisclosureFlow() {
  const { elements, sent } = loadSidePanelHarness([
    panelStatusResponse(idleCandidateList(), null, { settings: extensionSettings({ keywords: ["Python"] }) }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(elements.get("jobProfileStorageHint").hidden, true);
  assert.equal(elements.get("toggleJobProfileStorageHint").getAttribute("aria-expanded"), "false");
  assert.equal(elements.get("keywordRulePanel").hidden, true);
  assert.equal(elements.get("toggleKeywordRulePanel").getAttribute("aria-expanded"), "false");

  await elements.get("toggleJobProfileStorageHint").click();
  assert.equal(elements.get("jobProfileStorageHint").hidden, false);
  assert.equal(elements.get("toggleJobProfileStorageHint").getAttribute("aria-expanded"), "true");
  await elements.get("toggleJobProfileStorageHint").click();
  assert.equal(elements.get("jobProfileStorageHint").hidden, true);

  await elements.get("toggleKeywordRulePanel").click();
  assert.equal(elements.get("keywordRulePanel").hidden, false);
  assert.equal(elements.get("toggleKeywordRulePanel").getAttribute("aria-expanded"), "true");
  await elements.get("toggleKeywordRulePanel").click();
  assert.equal(elements.get("keywordRulePanel").hidden, true);
  assert.equal(sent.length, 1);
}

async function sidePanelCustomerFeedbackFlow() {
  const settings = extensionSettings({ keywords: ["Python"] });
  const savedSettings = extensionSettings({ keywords: ["Python"] });
  const responses = [
    panelStatusResponse(idleCandidateList(), null, { settings, deepseekProvider: deepSeekStatus(false) }),
    { ok: true, optimized_requirements: "Python，3年及以上工作经历，了解行业内幕。" },
    { ok: true, settings: savedSettings, job_profiles: [{ profile_key: "saved-python", name: "Python 后端", storage_mode: "DEVICE", settings: savedSettings }], active_job_profile_key: "saved-python" },
    panelStatusResponse(idleCandidateList(), null, { settings: savedSettings, deepseekProvider: deepSeekStatus(false), job_profiles: [{ profile_key: "saved-python", name: "Python 后端", storage_mode: "DEVICE", settings: savedSettings }], active_job_profile_key: "saved-python", active_job_storage_mode: "DEVICE" }),
  ];
  const { elements, sent } = loadSidePanelHarness(responses);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(elements.get("deepseekMissingBanner").hidden, false);
  assert.equal(elements.get("deepseekProviderStatus").textContent, "未配置");
  assert.equal(elements.get("deepseekProviderIndicator").textContent, "×");
  await elements.get("openDeepseekConfig").click();
  assert.equal(elements.get("configDetails").open, true);
  assert.equal(elements.get("deepseekConfigDetails").open, true);

  elements.get("jobProfileName").value = "Python 后端";
  elements.get("jobTitle").value = "Python 工程师";
  elements.get("titleKeywords").value = "Python";
  elements.get("mustHave").value = "会点python，然后要干过3年以上的，要懂行";
  await elements.get("optimizeJobRequirements").click();
  assert.equal(elements.get("mustHave").value, "会点python，然后要干过3年以上的，要懂行");
  assert.equal(elements.get("jobRequirementsDraftPanel").hidden, false);
  assert.equal(elements.get("jobRequirementsDraft").value, "Python，3年及以上工作经历，了解行业内幕。");
  assert(elements.get("jobRequirementsFeedback").textContent.includes("可编辑草稿"));
  await elements.get("applyJobRequirementsDraft").click();
  assert.equal(elements.get("mustHave").value, "Python，3年及以上工作经历，了解行业内幕。");
  assert.equal(elements.get("jobRequirementsDraftPanel").hidden, true);
  await elements.get("saveSettings").click();
  assert.equal(sent[1].type, "OPTIMIZE_JOB_REQUIREMENTS");
  assert.equal(sent[1].payload.job_title, "Python 工程师");
  assert.deepEqual(sent[1].payload.target_keywords, ["Python"]);
  assert.equal(sent[2].type, "SAVE_SETTINGS");
  assert.equal(sent[2].payload.profile_name, "Python 后端");
  assert.equal(sent[2].payload.persist_local, true);
  assert(elements.get("actionFeedback").textContent.includes("岗位配置已保存"));
}

async function sidePanelEmptyNewJobProfileIsNotDirtyFlow() {
  const settings = extensionSettings({ keywords: ["Python"] });
  const profiles = [{ profile_key: "profile-python", name: "Python 后端", storage_mode: "DEVICE", settings }];
  const { elements } = loadSidePanelHarness([
    panelStatusResponse(idleCandidateList(), null, { settings, deepseekProvider: deepSeekStatus(false), job_profiles: profiles, active_job_profile_key: "profile-python", active_job_storage_mode: "DEVICE" }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  elements.get("jobTitle").value = "临时修改";
  await elements.get("jobTitle").listeners.input();
  elements.get("jobTitle").value = settings.job_profile.title;
  await elements.get("jobTitle").listeners.input();
  await elements.get("newJobProfile").click();
  assert.equal(elements.get("unsavedJobProfileDialog").open, false);
  assert.equal(elements.get("jobProfileSelect").value, "");
  assert.equal(elements.get("jobTitle").value, "");
  assert.equal(elements.get("mustHave").value, "");
}

async function sidePanelCandidateLocateFlow() {
  const candidateList = listResponse(1).candidate_list;
  const { elements, sent } = loadSidePanelHarness([
    panelStatusResponse(candidateList, null, { deepseekProvider: deepSeekStatus(true) }),
    { ok: true, locate: { ok: true, status: "LOCATED", match_method: "SESSION_KEY", real_action_performed: false } },
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const locateButton = findElement(elements.get("candidateCards").children[0], (element) => element.textContent === "在当前 BOSS 列表中定位");
  assert(locateButton);
  await locateButton.click();
  assert.deepEqual(sent.map((message) => message.type), ["GET_STATUS", "LOCATE_CANDIDATE_CARD"]);
  assert.equal(sent[1].payload.session_candidate_key, candidateList.profiles[0].session_candidate_key);
  assert(elementTreeText(elements.get("candidateCards")).includes("已定位并高亮当前候选人"));
}

async function sidePanelUnsavedJobProfileSwitchFlow() {
  const firstSettings = extensionSettings({ keywords: ["Python"] });
  const secondSettings = extensionSettings({ keywords: ["Java"] });
  secondSettings.job_profile.title = "Java 工程师";
  const profiles = [
    { profile_key: "profile-python", name: "Python 后端", storage_mode: "DEVICE", settings: firstSettings },
    { profile_key: "profile-java", name: "Java 服务", storage_mode: "DEVICE", settings: secondSettings },
  ];
  const { elements, sent } = loadSidePanelHarness([
    panelStatusResponse(idleCandidateList(), null, { settings: firstSettings, deepseekProvider: deepSeekStatus(false), job_profiles: profiles, active_job_profile_key: "profile-python", active_job_storage_mode: "DEVICE" }),
    { ok: true, settings: secondSettings, job_profiles: profiles, active_job_profile_key: "profile-java" },
    panelStatusResponse(idleCandidateList(), null, { settings: secondSettings, deepseekProvider: deepSeekStatus(false), job_profiles: profiles, active_job_profile_key: "profile-java", active_job_storage_mode: "DEVICE" }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  elements.get("jobTitle").value = "临时修改";
  await elements.get("jobTitle").listeners.input();
  elements.get("jobProfileSelect").value = "profile-java";
  await elements.get("jobProfileSelect").listeners.change();
  assert.equal(elements.get("unsavedJobProfileDialog").open, true);
  assert.equal(elements.get("jobProfileSelect").value, "profile-python");
  await elements.get("discardAndSwitchJobProfile").click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert(sent.some((message) => message.type === "SELECT_JOB_PROFILE"));
  assert.equal(elements.get("jobTitle").value, "Java 工程师");
}

function aiValidatorEdgeCases() {
  assert.deepEqual(aiPrescreen.parseKeywords(" Python，python;RAG\nFastAPI ").sort(), ["FastAPI", "Python", "RAG"].sort());
  const payload = {
    schema: "candidate_list_ai_prescreen_input.v2",
    job_requirements: "Python",
    prompt_version: "m2-a5-keyword-ai-prescreen-v1",
    expected_count: 1,
    expected_candidate_ids: ["session-candidate-001"],
    candidates: [{
      session_candidate_id: "session-candidate-001",
      work_years: "5年",
      education: "本科",
      job_search_status: "离职-随时到岗",
      expected_city: "深圳",
      expected_position: "Python",
      expected_salary: "20-30K",
      expected_summary: "深圳 Python",
      advantage_summary: "熟悉 Python",
      skill_tags: ["Python"],
      work_experience: ["业务系统 Python"],
      education_experience: ["计算机 本科"],
      matched_keywords: ["Python"],
      missing_fields: [],
      truncated_fields: [],
    }],
  };
  assert.equal(aiPrescreen.validatePayload(payload).ok, true);
  assert.equal(aiPrescreen.validatePayload({ ...payload, candidates: [{ ...payload.candidates[0], age: "28岁" }] }).error_code, "AI_INPUT_PRIVACY_VIOLATION");
  assert.equal(aiPrescreen.validatePayload({ ...payload, display_name: "候选人1" }).error_code, "AI_INPUT_PRIVACY_VIOLATION");
    assert.equal(aiPrescreen.validateProviderResult("not-json", payload).error_code, "AI_RESPONSE_JSON_PARSE_FAILED");
    assert.equal(aiPrescreen.validateProviderResult({ schema: "bad", candidates: [] }, payload).error_code, "AI_RESPONSE_SCHEMA_INVALID");
    assert.equal(aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("session-candidate-001", { decision: "NEEDS_REVIEW" })]), payload).error_code, "AI_RESPONSE_DECISION_INVALID");
    const extraField = aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("session-candidate-001", { confidence: "HIGH", reason_tags: ["关键词匹配"], reason: "x", evidence: ["Python"] })]), payload);
    assert.equal(extraField.ok, true);
    assert.deepEqual(extraField.results[0], aiResultItem("session-candidate-001", { reason_tags: ["关键词匹配"], reason: "x", evidence: ["Python"] }));
    assert.equal(aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("unknown")]), payload).error_code, "AI_RESPONSE_FOREIGN_ID");
    const naturalEvidence = aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("session-candidate-001", { reason_tags: ["关键词匹配"], reason: "x", evidence: ["候选人展示4年 Python 后端开发经历，满足岗位工作年限要求"] })]), payload);
    assert.equal(naturalEvidence.ok, true);
    assert.equal(naturalEvidence.results[0].evidence.length, 1);
    assert.equal(aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("session-candidate-001", { reason_tags: undefined, reason: "x", evidence: ["Python"] })]), payload).ok, true);
    assert.equal(aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("session-candidate-001", { reason_tags: ["关键词匹配", "关键词匹配"], reason: "x", evidence: ["Python"] })]), payload).ok, true);
}

function aiV3NormalizationAndReasonTagFallbackFlow() {
  const payload = deepSeekPayload(["session-candidate-001", "session-candidate-002"]);
  const validItem = (id, overrides = {}) => ({
    ...aiResultItem(id, { reason_tags: undefined, reason: "命中 Python，未发现明确职业条件冲突。", evidence: ["Python"] }),
    ...overrides,
  });
  const missingTags = aiPrescreen.validateProviderResult({
    schema: "candidate_list_ai_prescreen_result.v4",
    results: [validItem("session-candidate-001")],
  }, { ...payload, candidates: [payload.candidates[0]] });
  assert.equal(missingTags.ok, true);
  assert(missingTags.results[0].reason_tags.includes("Python"));

  const stringTags = aiPrescreen.validateProviderResult({
    schema: "candidate_list_ai_prescreen_result.v4",
    results: [validItem("session-candidate-001", { reason_tags: "技能匹配" })],
  }, { ...payload, candidates: [payload.candidates[0]] });
  assert.deepEqual(stringTags.results[0].reason_tags, ["技能匹配"]);

  const dirtyTags = aiPrescreen.validateProviderResult({
    schema: "candidate_list_ai_prescreen_result.v4",
    results: [validItem("session-candidate-001", { reason_tags: ["", "技能匹配", "技能匹配", "这是一个超过十八个字符的标签"] })],
  }, { ...payload, candidates: [payload.candidates[0]] });
  assert.equal(dirtyTags.ok, true);
  assert.equal(dirtyTags.results[0].reason_tags.length, 2);
  assert(dirtyTags.results[0].reason_tags.every((tag) => tag.length <= 18));

  const stringEvidence = aiPrescreen.validateProviderResult({
    schema: "candidate_list_ai_prescreen_result.v4",
    results: [validItem("session-candidate-001", { reason_tags: [], evidence: "Python" })],
  }, { ...payload, candidates: [payload.candidates[0]] });
  assert.equal(stringEvidence.ok, true);
  assert.deepEqual(stringEvidence.results[0].evidence, ["Python"]);

  const canonicalVariants = [
    [validItem("session-candidate-001")],
    { data: { results: [validItem("session-candidate-001")] } },
    { result: { results: [validItem("session-candidate-001")] } },
    `\uFEFF\n` + "```json\n" + JSON.stringify({ schema: "candidate_list_ai_prescreen_result.v4", results: [validItem("session-candidate-001")] }) + "\n```",
    JSON.stringify(JSON.stringify({ schema: "candidate_list_ai_prescreen_result.v4", results: [validItem("session-candidate-001")] })),
  ];
  canonicalVariants.forEach((variant) => {
    const result = aiPrescreen.validateProviderResult(variant, { ...payload, candidates: [payload.candidates[0]] });
    assert.equal(result.ok, true);
  });

  const harmlessExtra = aiPrescreen.validateProviderResult({
    schema: "candidate_list_ai_prescreen_result.v4",
    display_label: "展示字段",
    results: [validItem("session-candidate-001", { confidence: "HIGH" })],
  }, { ...payload, candidates: [payload.candidates[0]] });
  assert.equal(harmlessExtra.ok, true);
  assert(!Object.prototype.hasOwnProperty.call(harmlessExtra.results[0], "confidence"));

  const validWithUnknown = aiPrescreen.validateProviderResult({
    schema: "candidate_list_ai_prescreen_result.v4",
    results: [validItem("session-candidate-001"), validItem("foreign-id")],
  }, { ...payload, candidates: [payload.candidates[0]] });
  assert.equal(validWithUnknown.ok, true);
  assert.equal(validWithUnknown.diagnostic.unknown_count, 1);
  assert.equal(validWithUnknown.diagnostic.validation_error_counts.FOREIGN_ID, 1);

  const sensitiveExtra = aiPrescreen.validateProviderResult({
    schema: "candidate_list_ai_prescreen_result.v4",
    results: [validItem("session-candidate-001", { phone: "13812345678" })],
  }, { ...payload, candidates: [payload.candidates[0]] });
  assert.equal(sensitiveExtra.error_code, "AI_RESPONSE_PRIVACY_REJECTED");
  assert.equal(sensitiveExtra.results.length, 0);

  const partial = aiPrescreen.validateProviderResult({
    schema: "candidate_list_ai_prescreen_result.v4",
    results: [validItem("session-candidate-001"), validItem("session-candidate-002", { decision: "NEEDS_REVIEW" })],
  }, payload);
  assert.equal(partial.results.length, 1);
  assert.equal(partial.results[0].session_candidate_id, "session-candidate-001");
  assert.deepEqual(partial.repair_ids, ["session-candidate-002"]);
}

async function aiTolerantValidationAndTargetedRepairFlow() {
  const payload = deepSeekPayload(["session-candidate-001"]);
  const validBase = aiResultItem("session-candidate-001", {
    reason: "命中 Python，未发现明确职业条件冲突。",
  });
  const missingEvidence = aiPrescreen.validateProviderResult({
    schema: "candidate_list_ai_prescreen_result.v4",
    results: [{ ...validBase, evidence: undefined }],
  }, payload);
  assert.equal(missingEvidence.ok, true);
  assert(missingEvidence.results[0].evidence.length > 0);

  const mixedEvidence = aiPrescreen.validateProviderResult({
    schema: "candidate_list_ai_prescreen_result.v4",
    results: [{
      ...validBase,
      evidence: ["Python", 42, "Python", "自然归纳：候选人展示相关后端经验。", "x".repeat(220)],
    }],
  }, payload);
  assert.equal(mixedEvidence.ok, true);
  assert(mixedEvidence.results[0].evidence.length <= 6);
  assert(mixedEvidence.results[0].evidence.every((item) => item.length <= 160));
  assert(mixedEvidence.results[0].evidence.some((item) => item.includes("自然归纳")));

  const sensitiveEvidence = aiPrescreen.validateProviderResult({
    schema: "candidate_list_ai_prescreen_result.v4",
    results: [{ ...validBase, evidence: ["联系方式 13812345678"] }],
  }, payload);
  assert.equal(sensitiveEvidence.error_code, "AI_RESPONSE_PRIVACY_REJECTED");
  assert.deepEqual(sensitiveEvidence.repair_ids, []);

  const missingReason = aiPrescreen.validateProviderResult({
    schema: "candidate_list_ai_prescreen_result.v4",
    results: [{ ...validBase, reason: "" }],
  }, payload);
  assert.equal(missingReason.error_code, "AI_RESPONSE_REASON_MISSING");
  assert.deepEqual(missingReason.validation_errors["session-candidate-001"], ["REASON_MISSING"]);
  assert.deepEqual(missingReason.repair_ids, ["session-candidate-001"]);

  const longReason = `${"整体来看，当前资料与岗位方向存在一定对应关系。".repeat(80)}。`;
  const longReasonResult = aiPrescreen.validateProviderResult({
    schema: "candidate_list_ai_prescreen_result.v4",
    results: [{ ...validBase, reason: longReason, evidence: [] }],
  }, payload);
  assert.equal(longReasonResult.ok, true);
  assert(longReasonResult.results[0].reason.length <= 600);

  const calls = [];
  const provider = {
    configured: true,
    provider_id: "targeted-repair-provider",
    async prescreen(batchPayload, options = {}) {
      calls.push({ payload: batchPayload, options });
      const id = batchPayload.candidates[0].session_candidate_id;
      if (options.attempt === "INITIAL") {
        const initial = {
          "session-candidate-001": aiResultItem(id, { reason: "第一位合法结果。", evidence: [] }),
          "session-candidate-002": aiResultItem(id, { reason: "第二位合法结果。", evidence: ["x".repeat(220)] }),
          "session-candidate-003": aiResultItem(id, { reason: "第三位合法结果。", evidence: ["自然归纳：相关经历与岗位方向有对应关系。"] }),
          "session-candidate-004": aiResultItem(id, { reason: "", evidence: [] }),
          "session-candidate-005": aiResultItem(id, { decision: "INVALID", reason: "需要修复决策。", evidence: [] }),
        }[id];
        return aiResultEnvelope([initial]);
      }
      return aiResultEnvelope([aiResultItem(id, {
        decision: id === "session-candidate-004" ? "RECOMMEND_CONTACT" : "INVALID",
        reason: id === "session-candidate-004" ? "修复后的综合判断。" : "需要继续修复决策。",
        evidence: [],
      })]);
    },
  };
  const state = await aiPrescreen.runKeywordAiPrescreen({
    candidateList: listResponse(5, { profileOverrides: keywordProfileOverrides(5, [1, 2, 3, 4, 5]) }).candidate_list,
    settings: extensionSettings({ keywords: ["Python", "RAG"], keywordRule: "MATCH_ANY_ONE" }),
    provider,
  });
  assert.equal(calls.length, 7);
  assert(calls.every((call) => call.payload.candidates.length === 1));
  const repairCalls = calls.filter((call) => call.options.attempt === "CONTRACT_REPAIR");
  assert.deepEqual(repairCalls.map((call) => call.payload.candidates[0].session_candidate_id).sort(), ["session-candidate-004", "session-candidate-005"]);
  const repair004 = repairCalls.find((call) => call.payload.candidates[0].session_candidate_id === "session-candidate-004");
  const repair005 = repairCalls.find((call) => call.payload.candidates[0].session_candidate_id === "session-candidate-005");
  assert.deepEqual(repair004.options.validation_errors, {
    "session-candidate-004": ["REASON_MISSING"],
  });
  assert.deepEqual(repair005.options.validation_errors, { "session-candidate-005": ["DECISION_INVALID"] });
  assert.deepEqual(calls[0].payload.target_keywords, ["Python", "RAG"]);
  assert.equal(calls[0].payload.keyword_match_rule, "MATCH_ANY_ONE");
  assert.equal(state.results["session-candidate-001"].ai_status, "AI_COMPLETED");
  assert.equal(state.results["session-candidate-002"].ai_status, "AI_COMPLETED");
  assert.equal(state.results["session-candidate-003"].ai_status, "AI_COMPLETED");
  assert.equal(state.results["session-candidate-004"].ai_status, "AI_COMPLETED");
  assert.equal(state.results["session-candidate-005"].reason, "AI_REPAIR_DECISION_INVALID");
  assert.equal(state.results["session-candidate-005"].ai_status, "AI_FAILED");
  assert.equal(state.results["session-candidate-005"].failure_stage, "CONTRACT_REPAIR");
  assert.equal(state.summary.initial_ai_success_count, 3);
  assert.equal(state.summary.contract_repair_success_count, 1);
  assert.equal(state.summary.final_ai_failed_count, 1);

  const repairPayload = JSON.parse(aiPrescreen._test.deepSeekUserMessage({
    ...payload,
    target_keywords: ["Python", "RAG"],
    keyword_match_rule: "MATCH_ANY_ONE",
  }, {
    attempt: "CONTRACT_REPAIR",
    validation_errors: { "session-candidate-001": ["REASON_MISSING"] },
  }));
  assert.equal(aiPrescreen._test.deepSeekSystemPrompt() === aiPrescreen._test.deepSeekRepairSystemPrompt(), false);
  assert.equal(repairPayload.contract_repair, true);
  assert.deepEqual(repairPayload.validation_errors, { "session-candidate-001": ["REASON_MISSING"] });
  assert.deepEqual(repairPayload.required_output.results[0].reason_tags, []);
  assert.deepEqual(repairPayload.required_output.results[0].evidence, []);
  assert.equal(JSON.stringify(repairPayload).includes("raw_response"), false);

  const repairFailureCalls = [];
  const fieldSpecificRepairProvider = {
    configured: true,
    provider_id: "field-specific-repair-provider",
    async prescreen(batchPayload, options = {}) {
      repairFailureCalls.push({ batchPayload, options });
      if (options.attempt === "INITIAL") {
        return aiResultEnvelope(batchPayload.candidates.map((candidate) => aiResultItem(candidate.session_candidate_id, { reason: "", evidence: [] })));
      }
      const id = batchPayload.candidates[0].session_candidate_id;
      return aiResultEnvelope([aiResultItem(id, {
        decision: id === "session-candidate-002" ? "INVALID" : "RECOMMEND_CONTACT",
        reason: id === "session-candidate-001" ? "" : "需要修复决策。",
        evidence: [],
      })]);
    },
  };
  const fieldSpecificState = await aiPrescreen.runKeywordAiPrescreen({
    candidateList: listResponse(2, { profileOverrides: keywordProfileOverrides(2, [1, 2]) }).candidate_list,
    settings: extensionSettings({ keywords: ["Python"] }),
    provider: fieldSpecificRepairProvider,
  });
  assert.equal(repairFailureCalls.length, 4);
  assert.equal(fieldSpecificState.results["session-candidate-001"].reason, "AI_REPAIR_REASON_MISSING");
  assert.equal(fieldSpecificState.results["session-candidate-002"].reason, "AI_REPAIR_DECISION_INVALID");
  assert.equal(fieldSpecificState.results["session-candidate-001"].failure_stage, "CONTRACT_REPAIR");
  assert.equal(fieldSpecificState.results["session-candidate-002"].failure_stage, "CONTRACT_REPAIR");
  assert.equal(fieldSpecificState.summary.contract_repair_batch_count, 2);
}

async function aiScoreGuidanceAndCacheSafetyFlow() {
  const payload = deepSeekPayload(["session-candidate-001"]);
  const validAtZero = aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("session-candidate-001", {
    match_score: 0,
    evidence: [],
  })]), payload);
  assert.equal(validAtZero.ok, true);

  const validAtHundred = aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("session-candidate-001", {
    match_score: 100,
    evidence: ["匹配：Python", "优势：业务系统 Python"],
  })]), payload);
  assert.equal(validAtHundred.ok, true);

  [-1, 101, 1.5, "80"].forEach((matchScore) => {
    const invalid = aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("session-candidate-001", { match_score: matchScore })]), payload);
    assert.equal(invalid.error_code, "AI_RESPONSE_MATCH_SCORE_INVALID");
  });

  const scoreConflict = aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("session-candidate-001", {
    decision: "CLEAR_MISMATCH",
    match_score: 40,
  })]), payload);
  assert.equal(scoreConflict.error_code, "AI_RESPONSE_DECISION_SCORE_CONFLICT");

  const highScoreEvidenceFailure = aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("session-candidate-001", {
    match_score: 75,
    evidence: ["匹配：Python"],
  })]), payload);
  assert.equal(highScoreEvidenceFailure.error_code, "AI_RESPONSE_HIGH_SCORE_EVIDENCE_INSUFFICIENT");

  const lateSensitiveGuidance = `${"围绕职业经历确认实际职责。"}${"补充信息。".repeat(40)}年龄`;
  assert(lateSensitiveGuidance.indexOf("年龄") >= 180);
  const sensitiveGuidance = aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("session-candidate-001", {
    communication_directions: [lateSensitiveGuidance],
  })]), payload);
  assert.equal(sensitiveGuidance.error_code, "AI_RESPONSE_GUIDANCE_SENSITIVE_ATTRIBUTE");
  assert.deepEqual(sensitiveGuidance.repair_ids, ["session-candidate-001"]);

  const candidateList = listResponse(1, { profileOverrides: keywordProfileOverrides(1, [1]) }).candidate_list;
  const settings = extensionSettings({ keywords: ["Python"] });
  let initialCalls = 0;
  const initial = await aiPrescreen.runKeywordAiPrescreen({
    candidateList,
    settings,
    provider: {
      configured: true,
      provider_id: "cache-safety-provider",
      async prescreen(batchPayload) {
        initialCalls += 1;
        return deepSeekResult(batchPayload);
      },
    },
  });
  assert.equal(initialCalls, 1);
  const candidateId = "session-candidate-001";
  const cached = initial.results[candidateId];
  assert.equal(cached.result_schema, AI_RESULT_SCHEMA);

  let reuseCalls = 0;
  const reused = await aiPrescreen.runKeywordAiPrescreen({
    candidateList,
    settings,
    previousState: initial,
    provider: {
      configured: true,
      provider_id: "cache-safety-provider",
      async prescreen(batchPayload) {
        reuseCalls += 1;
        return deepSeekResult(batchPayload);
      },
    },
  });
  assert.equal(reuseCalls, 0);
  assert.equal(reused.reason_code, "REUSED_CACHED_AI_RESULTS");
  assert.equal(reused.results[candidateId].reused_cached_result, true);

  const invalidCacheCases = [
    ["old schema", { result_schema: "candidate_list_ai_prescreen_result.v3" }],
    ["missing reason", { reason: undefined }],
    ["invalid reason tags", { reason_tags: "岗位方向匹配" }],
    ["missing evidence", { evidence: undefined }],
    ["missing communication directions", { communication_directions: [] }],
    ["missing confirmation points", { confirmation_points: [] }],
    ["wrong candidate id", { session_candidate_id: "other-candidate" }],
    ["phone field", { phone: "13812345678" }],
  ];
  for (const [label, changes] of invalidCacheCases) {
    let providerCalls = 0;
    const previousState = {
      ...initial,
      results: {
        ...initial.results,
        [candidateId]: { ...cached, ...changes },
      },
    };
    await aiPrescreen.runKeywordAiPrescreen({
      candidateList,
      settings,
      previousState,
      provider: {
        configured: true,
        provider_id: "cache-safety-provider",
        async prescreen(batchPayload) {
          providerCalls += 1;
          return deepSeekResult(batchPayload);
        },
      },
    });
    assert.equal(providerCalls, 1, `${label} cache must not be reused`);
  }
}

function aiFeedbackPromptContractFlow() {
  const payload = deepSeekPayload(["session-candidate-001"]);
  const systemPrompt = aiPrescreen._test.deepSeekSystemPrompt();
  const userMessage = aiPrescreen._test.deepSeekUserMessage(payload);
  const promptText = `${systemPrompt}\n${userMessage}`;
  assert(promptText.includes("120 至 250"));
  assert(promptText.includes("匹配："));
  assert(promptText.includes("不匹配："));
  assert(promptText.includes("优势："));
  assert(promptText.includes("未明确体现"));
  assert(promptText.includes("推荐沟通候选人"));
  assert(promptText.includes("不推荐沟通"));
  assert(promptText.includes("不等同于候选人不具备"));
  assert(promptText.includes("target_keywords"));
  assert(promptText.includes("keyword_match_rule"));
  assert(promptText.includes("evidence 最多返回 6 条，每条最多 160 个字符"));
  assert(promptText.includes("match_score"));
  assert(promptText.includes("评分锚点"));
  assert(promptText.includes("建议沟通方向"));
  assert(promptText.includes("着重确认点"));
  assert(promptText.includes("关键词命中只决定是否进入 AI"));
  assert(promptText.includes("expected_output_shape"));
  assert(!userMessage.includes("expected_json"));
  assert(!userMessage.includes("当前资料尚未显示明确的岗位冲突"));
  ["人工复核", "NEEDS_REVIEW", "confidence", "置信度", "LOW", "MEDIUM", "HIGH"].forEach((forbidden) => {
    assert(!promptText.includes(forbidden), `${forbidden} must not be restored in the feedback prompt`);
  });
  assert.equal(aiPrescreen.RESULT_SCHEMA, AI_RESULT_SCHEMA);
  assert.equal(aiPrescreen._test.outputTokenBudget(1), 2200);
  assert.equal(aiPrescreen._test.outputTokenBudget(2), 2200);
  assert.equal(aiPrescreen._test.outputTokenBudget(5), 2200);
  assert.equal(aiPrescreen._test.outputTokenBudget(6), 2200);
  const detailedReason = "整体来看，当前资料与岗位方向较匹配。候选人展示了相关技术方向和工作经历，与岗位核心要求存在对应关系。候选人的期望岗位与当前岗位方向一致，技能标签和工作经历也提供了可核对的职业线索。部分项目细节尚未在简要资料中明确体现，但这不等同于候选人不具备相关能力；现有资料没有展示全部项目细节和协作范围，这些内容仍应在后续沟通中确认。综合现有信息，建议列为推荐沟通候选人。";
  assert(detailedReason.length > 160 && detailedReason.length <= 320);
  const validation = aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("session-candidate-001", {
    match_score: 82,
    reason_tags: ["岗位方向匹配"],
    reason: detailedReason,
    evidence: ["匹配：Python", "优势：熟悉 Python"],
  })]), payload);
  assert.equal(validation.ok, true);

  const longReason = `${"整体来看，当前资料与岗位方向存在一定对应关系。".repeat(80)}。`;
  const longReasonValidation = aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("session-candidate-001", {
    reason: longReason,
    evidence: [],
  })]), payload);
  assert.equal(longReasonValidation.ok, true);
  assert(longReasonValidation.results[0].reason.length <= 600);
  assert(longReasonValidation.results[0].evidence.length > 0);
}

async function sidePanelKeywordGateFeedbackFlow() {
  const candidateList = listResponse(1, {
    profileOverrides: {
      "001": {
        city: "广州",
        position: "Java 工程师",
        expectation: "广州 Java 工程师 15-20K",
        tags: ["Java"],
        advantage: "具备软件开发经验",
      },
    },
  }).candidate_list;
  const settings = extensionSettings({ keywords: ["Python", "FastAPI"], keywordRule: "MATCH_AT_LEAST_TWO" });
  const provider = aiPrescreen.makeFakeProvider();
  const state = await aiPrescreen.runKeywordAiPrescreen({ candidateList, settings, provider });
  const result = state.results["session-candidate-001"];
  assert.equal(provider.calls.length, 0);
  assert.equal(state.reason_code, "NO_KEYWORD_MATCHES");
  assert.equal(result.local_keyword_status, "KEYWORD_NOT_MATCHED");
  assert.equal(result.ai_status, "NOT_SENT_TO_AI");
  assert(result.reason.includes("当前简要资料"));
  assert(result.reason.includes("资料中未明确体现：Python、FastAPI"));
  assert(!result.reason.includes("候选人不会"));

  const { elements, sent } = loadSidePanelHarness([
    panelStatusResponse(candidateList, null, { settings, aiPrescreen: state, deepseekProvider: deepSeekStatus(true) }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const cardText = elementTreeText(elements.get("candidateCards"));
  assert(cardText.includes("未达到关键词筛选条件"));
  assert(cardText.includes("综合判断"));
  assert(cardText.includes("命中 0 / 2"));
  assert(cardText.includes("已命中"));
  assert(cardText.includes("资料中未明确体现"));
  assert(cardText.includes("Python"));
  assert(cardText.includes("FastAPI"));
  assert(cardText.includes("未调用 AI"));
  assert(!cardText.includes("AI 筛选失败"));
  assert.equal(elements.get("candidateCards").children.length, 1);
  assert.equal(sent.some((message) => message.type === "RUN_KEYWORD_AI_PRESCREEN"), false);
  assert.equal(sent.some((message) => message.type === "READ_CURRENT_CANDIDATE_LIST_CARDS"), false);
}

async function aiContractFailureIsolationFlow() {
  const payload = deepSeekPayload(["session-candidate-001", "session-candidate-002"]);
  const validation = aiPrescreen.validateProviderResult(aiResultEnvelope([
    aiResultItem("session-candidate-001", { reason: "命中岗位方向。", evidence: ["Python"] }),
    aiResultItem("session-candidate-002", { reason: "命中岗位方向。", evidence: ["Python"], phone: "13812345678" }),
  ]), payload);
  assert.equal(validation.ok, false);
  assert.deepEqual(validation.results.map((item) => item.session_candidate_id), ["session-candidate-001"]);
  assert.deepEqual(validation.non_repairable_ids, ["session-candidate-002"]);
  assert.deepEqual(validation.repair_ids, []);
  assert.equal(validation.error_code, "AI_RESPONSE_PRIVACY_REJECTED");

  const directArrayValidation = aiPrescreen.validateProviderResult([
    aiResultItem("session-candidate-001", { reason: "命中岗位方向。", evidence: ["Python"] }),
    aiResultItem("session-candidate-002", { reason: "命中岗位方向。", evidence: ["Python"], phone: "13812345678" }),
  ], payload);
  assert.deepEqual(directArrayValidation.results.map((item) => item.session_candidate_id), ["session-candidate-001"]);
  assert.deepEqual(directArrayValidation.non_repairable_ids, ["session-candidate-002"]);
  assert.deepEqual(directArrayValidation.repair_ids, []);
  assert.equal(directArrayValidation.error_code, "AI_RESPONSE_PRIVACY_REJECTED");

  const providerCalls = [];
  const state = await aiPrescreen.runKeywordAiPrescreen({
    candidateList: listResponse(2, {
      profileOverrides: {
        "001": { position: "Python 工程师", tags: ["Python"], advantage: "熟悉 Python" },
        "002": { position: "Python 工程师", tags: ["Python"], advantage: "熟悉 Python" },
      },
    }).candidate_list,
    settings: extensionSettings({ keywords: ["Python"] }),
    provider: {
      configured: true,
      provider_id: "privacy-isolation-provider",
      async prescreen(payloadForCall) {
        providerCalls.push(payloadForCall);
        const candidate = payloadForCall.candidates[0];
        return aiResultEnvelope([aiResultItem(candidate.session_candidate_id, {
          reason: "命中岗位方向。",
          evidence: ["Python"],
          ...(candidate.session_candidate_id === "session-candidate-002" ? { email: "candidate@example.com" } : {}),
        })]);
      },
    },
  });
  assert.equal(providerCalls.length, 2);
  assert.equal(state.results["session-candidate-001"].ai_status, "AI_COMPLETED");
  assert.equal(state.results["session-candidate-002"].ai_status, "AI_FAILED");
  assert.equal(state.results["session-candidate-002"].reason, "AI_RESPONSE_PRIVACY_REJECTED");
  assert.equal(state.summary.initial_ai_success_count, 1);
  assert.equal(state.summary.ai_failed_count, 1);

  const missingId = aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem(undefined, { reason: "命中岗位方向。", evidence: ["Python"] })]), { ...payload, candidates: [payload.candidates[0]] });
  assert.equal(missingId.error_code, "AI_RESPONSE_ID_MISSING");
}

async function aiRepairFailureIsolationFlow() {
  const candidateList = listResponse(3, { profileOverrides: keywordProfileOverrides(3, [1, 2, 3]) }).candidate_list;
  const calls = [];
  const provider = {
    configured: true,
    provider_id: "repair-isolation-provider",
    async prescreen(payload, options = {}) {
      calls.push({ payload, attempt: options.attempt });
      const id = payload.candidates[0].session_candidate_id;
      if (options.attempt === "INITIAL") {
        return aiResultEnvelope([aiResultItem(id, {
          decision: id === "session-candidate-001" ? "RECOMMEND_CONTACT" : "NEEDS_REVIEW",
          reason: id === "session-candidate-001" ? "命中 Python。" : "需要修复。",
          evidence: ["Python"],
        })]);
      }
      return aiResultEnvelope([aiResultItem(id, {
        decision: id === "session-candidate-002" ? "RECOMMEND_CONTACT" : "NEEDS_REVIEW",
        reason_tags: ["修复成功"],
        reason: id === "session-candidate-002" ? "修复后合法。" : "仍需修复。",
        evidence: ["Python"],
      })]);
    },
  };
  const state = await aiPrescreen.runKeywordAiPrescreen({ candidateList, settings: extensionSettings({ keywords: ["Python"] }), provider });
  assert.equal(state.results["session-candidate-001"].ai_status, "AI_COMPLETED");
  assert.equal(state.results["session-candidate-002"].ai_status, "AI_COMPLETED");
  assert.equal(state.results["session-candidate-003"].ai_status, "AI_FAILED");
  assert.equal(calls.length, 5);
  assert.deepEqual(calls.filter((call) => call.attempt === "CONTRACT_REPAIR").map((call) => call.payload.candidates[0].session_candidate_id).sort(), ["session-candidate-002", "session-candidate-003"]);
  assert.equal(state.summary.initial_ai_success_count, 1);
  assert.equal(state.summary.contract_repair_success_count, 1);
  assert.equal(state.summary.ai_failed_count, 1);
}

async function aiSingletonRepairSafetyFlow() {
  const payload = deepSeekPayload(["session-candidate-001"]);
  const reboundItem = aiResultItem(undefined, { reason: "命中岗位方向。", evidence: ["Python"] });
  const rebound = aiPrescreen.validateProviderResult(aiResultEnvelope([reboundItem]), payload, { attempt: "CONTRACT_REPAIR" });
  assert.equal(rebound.ok, true);
  assert.equal(rebound.results[0].session_candidate_id, "session-candidate-001");
  assert.equal(rebound.diagnostic.singleton_rebound, true);

  const normalizedId = aiPrescreen.validateProviderResult(aiResultEnvelope([aiResultItem("session_candidate_001", { reason: "命中岗位方向。", evidence: ["Python"] })]), payload, { attempt: "CONTRACT_REPAIR" });
  assert.equal(normalizedId.ok, true);
  assert.equal(normalizedId.diagnostic.singleton_rebound, true);

  const ambiguous = aiPrescreen.validateProviderResult({
    schema: "candidate_list_ai_prescreen_result.v4",
    results: [
      aiResultItem("session-candidate-001", { reason: "结果一。", evidence: [] }),
      aiResultItem("session-candidate-001", { reason: "结果二。", evidence: [] }),
    ],
  }, payload, { attempt: "CONTRACT_REPAIR" });
  assert.equal(ambiguous.ok, false);
  assert.equal(ambiguous.error_code, "AI_REPAIR_RESULT_AMBIGUOUS");

  const truncatedProvider = {
    configured: true,
    provider_id: "truncated-repair-provider",
    async prescreen(_payload, options = {}) {
      const error = new Error("DEEPSEEK_RESULT_INCOMPLETE");
      error.code = "DEEPSEEK_RESULT_INCOMPLETE";
      error.contract_repair_eligible = true;
      error.finish_reason = "LENGTH";
      if (options.attempt === "INITIAL" || options.attempt === "CONTRACT_REPAIR") throw error;
      return {};
    },
  };
  const state = await aiPrescreen.runKeywordAiPrescreen({
    candidateList: listResponse(1, { profileOverrides: keywordProfileOverrides(1, [1]) }).candidate_list,
    settings: extensionSettings({ keywords: ["Python"] }),
    provider: truncatedProvider,
  });
  assert.equal(state.results["session-candidate-001"].reason, "AI_REPAIR_RESPONSE_TRUNCATED");
  assert.equal(state.contract_diagnostics[0].finish_reason, "LENGTH");
  assert.equal(state.contract_diagnostics[1].finish_reason, "LENGTH");
}

async function progressiveSingleCandidateSchedulerFlow() {
  const count = 8;
  const candidateList = listResponse(count, { profileOverrides: keywordProfileOverrides(count, Array.from({ length: count }, (_unused, index) => index + 1)) }).candidate_list;
  const settings = extensionSettings({ keywords: ["Python"] });
  const calls = [];
  const progressStates = [];
  let active = 0;
  let maxActive = 0;
  const provider = {
    configured: true,
    provider_id: "progressive-fake-provider",
    async prescreen(payload, options = {}) {
      assert.equal(payload.candidates.length, 1);
      assert.equal(payload.expected_count, 1);
      assert.deepEqual(payload.expected_candidate_ids, [payload.candidates[0].session_candidate_id]);
      active += 1;
      maxActive = Math.max(maxActive, active);
      calls.push({ id: payload.candidates[0].session_candidate_id, attempt: options.attempt, payload });
      const delay = payload.candidates[0].session_candidate_id.endsWith("001") ? 12 : 2;
      await new Promise((resolve) => setTimeout(resolve, delay));
      active -= 1;
      return deepSeekResult(payload);
    },
  };
  const state = await aiPrescreen.runKeywordAiPrescreen({
    candidateList,
    settings,
    provider,
    run_id: "progressive-run-1",
    onProgress: (snapshot) => progressStates.push(snapshot),
  });
  assert.equal(state.status, "RESULT_READY");
  assert.equal(calls.length, count);
  assert(calls.every((call) => call.payload.candidates.length === 1));
  assert.equal(new Set(calls.map((call) => call.id)).size, count);
  assert(maxActive <= 2, `expected at most two active requests, got ${maxActive}`);
  assert(progressStates.some((snapshot) => snapshot.progress.completed_count > 0 && snapshot.progress.completed_count < count));
  assert(progressStates.some((snapshot) => snapshot.progress.changed_candidate_state === "COMPLETED"));
  assert.equal(state.progress.run_id, "progressive-run-1");
  assert.equal(state.progress.run_status, "COMPLETED");
  assert.equal(state.progress.completed_count, count);
  assert.equal(state.progress.in_flight_count, 0);
  assert.equal(state.progress.queued_count, 0);
  assert.equal(state.summary.initial_request_batch_count, count);
  assert.equal(state.summary.initial_ai_success_count, count);
}

async function progressiveRepairAndTransportIsolationFlow() {
  const candidateList = listResponse(6, { profileOverrides: keywordProfileOverrides(6, [1, 2, 3, 4, 5, 6]) }).candidate_list;
  const calls = [];
  const provider = {
    configured: true,
    provider_id: "progressive-isolation-provider",
    async prescreen(payload, options = {}) {
      const id = payload.candidates[0].session_candidate_id;
      calls.push({ id, attempt: options.attempt });
      if (id === "session-candidate-004") {
        const error = new Error("DEEPSEEK_TIMEOUT");
        error.code = "DEEPSEEK_TIMEOUT";
        throw error;
      }
      if (id === "session-candidate-003" && options.attempt === "INITIAL") return { schema: "candidate_list_ai_prescreen_result.v4", results: [] };
      if (id === "session-candidate-003" && options.attempt === "CONTRACT_REPAIR") return deepSeekResult(payload);
      return deepSeekResult(payload);
    },
  };
  const states = [];
  const state = await aiPrescreen.runKeywordAiPrescreen({
    candidateList,
    settings: extensionSettings({ keywords: ["Python"] }),
    provider,
    run_id: "progressive-isolation-run",
    onProgress: (snapshot) => states.push(snapshot),
  });
  assert.equal(state.results["session-candidate-003"].ai_status, "AI_COMPLETED");
  assert.equal(state.results["session-candidate-003"].result_origin, "CONTRACT_REPAIR");
  assert.equal(state.results["session-candidate-004"].ai_status, "AI_FAILED");
  assert.equal(state.results["session-candidate-004"].reason, "DEEPSEEK_TIMEOUT");
  assert.equal(state.results["session-candidate-005"].ai_status, "AI_COMPLETED");
  assert.equal(calls.filter((call) => call.id === "session-candidate-003").length, 2);
  assert.equal(calls.filter((call) => call.id === "session-candidate-004").length, 1);
  assert.equal(calls.filter((call) => call.id === "session-candidate-005").length, 1);
  assert(states.some((snapshot) => snapshot.progress.changed_candidate_state === "REPAIRING"));
  assert(states.some((snapshot) => snapshot.progress.changed_session_candidate_id === "session-candidate-004" && snapshot.progress.changed_candidate_state === "FAILED"));
  assert.equal(state.summary.contract_repair_batch_count, 1);
}

async function backgroundProgressiveProtocolAndStaleRunFlow() {
  const pending = new Map();
  const calls = [];
  let active = 0;
  let maxActive = 0;
  const provider = {
    configured: true,
    provider_id: "background-progressive-provider",
    prescreen(payload, options = {}) {
      const id = payload.candidates[0].session_candidate_id;
      active += 1;
      maxActive = Math.max(maxActive, active);
      calls.push({ id, attempt: options.attempt, payload });
      return new Promise((resolve) => {
        const key = `${options.attempt}:${id}`;
        let released = false;
        pending.set(key, () => {
          if (released) return;
          released = true;
          pending.delete(key);
          active -= 1;
          resolve(deepSeekResult(payload));
        });
      });
    },
  };
  const bg = loadBackground({
    settings: extensionSettings({ keywords: ["Python"] }),
    aiProvider: provider,
    sendHandlers: [readinessResponse(), listResponse(5, { profileOverrides: keywordProfileOverrides(5, [1, 2, 3, 4, 5]) })],
  });
  await readListIntoBackground(bg, 5);
  const start = await sendBackground(bg.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(start.ok, true);
  assert.equal(start.accepted, true);
  assert.equal(start.ai_prescreen.status, "RUNNING");
  await waitUntil(() => calls.length === 2, "two initial requests");
  assert(maxActive <= 2);
  const duplicate = await sendBackground(bg.listeners.message[0], protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel"));
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.error_code, "AI_PRESCREEN_ALREADY_IN_PROGRESS");
  const firstKey = `INITIAL:${calls[0].id}`;
  pending.get(firstKey)();
  await waitUntil(() => calls.length >= 3, "next request after first completion");
  const mid = await sendBackground(bg.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert(mid.ai_prescreen.progress.completed_count >= 1);
  assert(mid.ai_prescreen.progress.in_flight_count <= 2);
  assert(mid.ai_prescreen.results[calls[0].id].ai_status === "AI_COMPLETED");
  assert(bg.runtimeMessages.length > 0);
  bg.runtimeMessages.forEach((message) => {
    assert.equal(message.type, "AI_SCREENING_PROGRESS_UPDATED");
    assert.equal(message.sender, "background");
    const allowedKeys = new Set(["run_id", "run_status", "total_count", "completed_count", "in_flight_count", "queued_count", "failed_count", "keyword_skipped_count", "changed_session_candidate_id", "changed_candidate_state"]);
    Object.keys(message.payload).forEach((key) => assert(allowedKeys.has(key), `unexpected progress field ${key}`));
    assert(!JSON.stringify(message).includes("候选人"));
    assert(!JSON.stringify(message).includes("reason"));
  });

  const clear = await sendBackground(bg.listeners.message[0], protocol.makeMessage("CLEAR_CANDIDATE_LIST_CARDS", "side_panel"));
  assert.equal(clear.ok, true);
  assert.equal(clear.candidate_list.profiles.length, 0);
  assert.equal(clear.ai_prescreen.status, "NOT_RUN");
  pending.forEach((release) => release());
  await waitUntil(() => active === 0, "stale run settling", 120);
  const afterClear = await sendBackground(bg.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(afterClear.candidate_list.profiles.length, 0);
  assert.equal(afterClear.ai_prescreen.status, "NOT_RUN");
  assert.deepEqual(afterClear.ai_prescreen.results, {});
}

async function sidePanelProgressiveSelectionProtectionFlow() {
  const candidateList = listResponse(2, { profileOverrides: keywordProfileOverrides(2, [1, 2]) }).candidate_list;
  const settings = extensionSettings({ keywords: ["Python"] });
  const progressState = {
    ...aiPrescreen.emptyState("AI_PRESCREEN_RUNNING"),
    status: "RUNNING",
    reason_code: "AI_PRESCREEN_RUNNING",
    results: {
      "session-candidate-001": { session_candidate_id: "session-candidate-001", local_keyword_status: "KEYWORD_MATCHED", ai_status: "AI_COMPLETED", decision: "RECOMMEND_CONTACT", reason: "命中岗位方向。", reason_tags: ["Python"], evidence: ["Python"] },
      "session-candidate-002": { session_candidate_id: "session-candidate-002", local_keyword_status: "KEYWORD_MATCHED", ai_status: "AI_PENDING", screening_state: "QUEUED", decision: "", reason: "排队等待筛选", evidence: [] },
    },
    progress: { run_id: "panel-progress-run", run_status: "RUNNING", total_count: 2, completed_count: 1, in_flight_count: 1, queued_count: 0, failed_count: 0, keyword_skipped_count: 0, changed_session_candidate_id: "session-candidate-001", changed_candidate_state: "COMPLETED" },
  };
  const finalProgressState = { ...progressState, status: "RESULT_READY", progress: { ...progressState.progress, run_status: "COMPLETED", completed_count: 2, in_flight_count: 0, changed_session_candidate_id: "session-candidate-002" }, results: { ...progressState.results, "session-candidate-002": { ...progressState.results["session-candidate-002"], ai_status: "AI_COMPLETED", screening_state: "COMPLETED", decision: "RECOMMEND_CONTACT", reason: "命中岗位方向。", reason_tags: ["Python"], evidence: ["Python"] } } };
  const harness = loadSidePanelHarness([
    panelStatusResponse(candidateList, null, { settings, deepseekProvider: deepSeekStatus(true) }),
    { ok: true, accepted: true, run_id: "panel-progress-run", candidate_list: candidateList, candidate_list_summary: panelStatusResponse(candidateList).candidate_list_summary, ai_prescreen: { ...aiPrescreen.emptyState("AI_PRESCREEN_RUNNING"), status: "RUNNING", progress: { run_id: "panel-progress-run", run_status: "RUNNING", total_count: 2, completed_count: 0, in_flight_count: 2, queued_count: 0, failed_count: 0, keyword_skipped_count: 0 } } },
    panelStatusResponse(candidateList, null, { settings, aiPrescreen: progressState, deepseekProvider: deepSeekStatus(true) }),
    panelStatusResponse(candidateList, null, { settings, aiPrescreen: finalProgressState, deepseekProvider: deepSeekStatus(true) }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await harness.elements.get("nextCandidateTop").click();
  assert(elementTreeText(harness.elements.get("candidateCards")).includes("候选人2"));
  await harness.elements.get("startScreening").click();
  assert.equal(harness.elements.get("candidateCards").children.length, 1);
  assert(elementTreeText(harness.elements.get("candidateCards")).includes("候选人2"));
  assert(harness.elements.get("aiProgressStatus").textContent.includes("已完成 1"));
  assert.equal(harness.runtimeListeners.length, 1);
  harness.runtimeListeners[0](protocol.makeMessage("AI_SCREENING_PROGRESS_UPDATED", "background", finalProgressState.progress));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert(elementTreeText(harness.elements.get("candidateCards")).includes("候选人2"));
  assert.equal(harness.elements.get("candidateCards").children.length, 1);
  assert.equal(harness.sent.some((message) => message.type === "READ_CURRENT_CANDIDATE_LIST_CARDS"), false);
  assert.equal(harness.sent.filter((message) => message.type === "RUN_KEYWORD_AI_PRESCREEN").length, 1);
}

async function sidePanelProgressiveInitialSelectionProtectionFlow() {
  const candidateList = listResponse(3, { profileOverrides: keywordProfileOverrides(3, [1, 2, 3]) }).candidate_list;
  const runningState = {
    ...aiPrescreen.emptyState("AI_PRESCREEN_RUNNING"),
    status: "RUNNING",
    reason_code: "AI_PRESCREEN_RUNNING",
    progress: {
      run_id: "initial-selection-run",
      run_status: "RUNNING",
      total_count: 3,
      completed_count: 0,
      in_flight_count: 2,
      queued_count: 1,
      failed_count: 0,
      keyword_skipped_count: 0,
    },
    results: {
      "session-candidate-001": { session_candidate_id: "session-candidate-001", local_keyword_status: "KEYWORD_MATCHED", ai_status: "AI_INITIAL_REQUESTING", screening_state: "INITIAL_REQUESTING", reason: "正在进行初始 AI 筛选", evidence: [] },
      "session-candidate-002": { session_candidate_id: "session-candidate-002", local_keyword_status: "KEYWORD_MATCHED", ai_status: "AI_PENDING", screening_state: "QUEUED", reason: "排队等待筛选", evidence: [] },
      "session-candidate-003": { session_candidate_id: "session-candidate-003", local_keyword_status: "KEYWORD_MATCHED", ai_status: "AI_PENDING", screening_state: "QUEUED", reason: "排队等待筛选", evidence: [] },
    },
  };
  const completedState = {
    ...runningState,
    progress: { ...runningState.progress, completed_count: 1, in_flight_count: 1, queued_count: 1, changed_session_candidate_id: "session-candidate-003", changed_candidate_state: "COMPLETED" },
    results: {
      ...runningState.results,
      "session-candidate-003": { ...runningState.results["session-candidate-003"], ai_status: "AI_COMPLETED", screening_state: "COMPLETED", decision: "RECOMMEND_CONTACT", reason: "命中目标关键词。", reason_tags: ["关键词匹配"], evidence: ["Python"] },
    },
  };
  const harness = loadSidePanelHarness([
    panelStatusResponse(candidateList, null, { settings: extensionSettings({ keywords: ["Python"] }), deepseekProvider: deepSeekStatus(true) }),
    panelStatusResponse(candidateList, null, { settings: extensionSettings({ keywords: ["Python"] }), aiPrescreen: runningState, deepseekProvider: deepSeekStatus(true) }),
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert(elementTreeText(harness.elements.get("candidateCards")).includes("候选人1"));
  harness.runtimeListeners[0](protocol.makeMessage("AI_SCREENING_PROGRESS_UPDATED", "background", completedState.progress));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert(elementTreeText(harness.elements.get("candidateCards")).includes("候选人1"));
  assert(elementTreeText(harness.elements.get("candidateCards")).includes("正在进行 AI 筛选"));
  harness.runtimeListeners[0](protocol.makeMessage("AI_SCREENING_PROGRESS_UPDATED", "background", { ...completedState.progress, run_id: "spoofed-run" }), { tab: { id: 7 }, id: "unit-extension-id" });
  assert(!harness.elements.get("aiProgressStatus").textContent.includes("spoofed"));
  assert(!elementTreeText(harness.elements.get("candidateCards")).includes("候选人3"));
  assert.equal(harness.elements.get("candidateCards").children.length, 1);
}

async function main() {
  const manifest = JSON.parse(readExtensionFile("manifest.json"));
  const sidePanelHtml = readExtensionFile("side_panel.html");
  const sidePanelCss = readExtensionFile("side_panel.css");
  assert.deepEqual(manifest.permissions.sort(), ["sidePanel", "storage", "tabs"].sort());
  assert.deepEqual(manifest.host_permissions, [
    "https://*.zhipin.com/*",
    "https://api.deepseek.com/*",
    "https://api.openai.com/*",
    "https://api.moonshot.cn/*",
    "https://open.bigmodel.cn/*",
    "https://dashscope.aliyuncs.com/*",
  ]);
  assert.deepEqual(manifest.optional_host_permissions, ["https://*/*"]);
  assert.equal(manifest.content_scripts.length, 1);
  assert.deepEqual(manifest.content_scripts[0].js, ["message_protocol.js", "list_card_reader.js", "content.js"]);
  assert.equal(manifest.content_scripts[0].all_frames, true);
  assert(!JSON.stringify(manifest).includes("activeTab"));
  assert(!JSON.stringify(manifest).includes("render_source_probe"));
  assert(sidePanelCss.includes("grid-template-columns: minmax(0, 1.45fr) minmax(300px, 0.85fr);"));
  assert(sidePanelCss.includes(".config-entry {\n  align-self: start;"));
  assert(sidePanelCss.includes("@media (max-width: 720px)"));
  [
    'id="candidateNavigationTop"',
    'id="previousCandidateTop" type="button"',
    'id="candidatePositionTop"',
    'id="nextCandidateTop" type="button"',
    'id="candidateNavigationBottom"',
    'id="previousCandidateBottom" type="button"',
    'id="candidatePositionBottom"',
    'id="nextCandidateBottom" type="button"',
  ].forEach((marker) => assert(sidePanelHtml.includes(marker), `missing Side Panel navigation marker: ${marker}`));
  assert(!sidePanelHtml.includes("aiStatsDetails"));
  assert(!sidePanelHtml.includes("keywordMatchedCount"));
  assert(sidePanelHtml.includes('id="openDeepseekKeyTutorial"'));
  assert(sidePanelHtml.indexOf('id="openDeepseekKeyTutorial"') > sidePanelHtml.indexOf('class="warning"'));
  assert(sidePanelHtml.includes('id="deepseekProviderIndicator"'));
  assert(sidePanelHtml.includes('id="aiProviderSelect"'));
  assert(sidePanelHtml.includes('id="aiEndpoint"'));
  assert(sidePanelHtml.includes('id="aiModel"'));
  assert(sidePanelHtml.includes('id="toggleJobProfileStorageHint"'));
  assert(sidePanelHtml.includes('id="toggleKeywordRulePanel"'));
  assert(sidePanelHtml.includes('id="keywordRulePanel" class="inline-option-panel" hidden'));
  assert(sidePanelCss.includes(".deepseek-stack"));
  assert(!sidePanelHtml.includes('id="jobKey"'));
  assert(!sidePanelHtml.includes("原始 JSON"));
  assert(!sidePanelHtml.includes("Authorization header"));

  assert.equal(protocol.validateMessage(protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("CLEAR_CANDIDATE_LIST_CARDS", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("RUN_KEYWORD_AI_PRESCREEN", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("SAVE_DEEPSEEK_API_KEY", "side_panel", { api_key: "unit-test-device-key", storage_mode: "DEVICE" })).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("SET_DEEPSEEK_KEY_STORAGE_MODE", "side_panel", { storage_mode: "SESSION" })).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("CLEAR_DEEPSEEK_API_KEY", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("GET_DEEPSEEK_PROVIDER_STATUS", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("SELECT_AI_PROVIDER", "side_panel", { provider_id: "openai" })).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("OPEN_DEEPSEEK_KEY_TUTORIAL", "side_panel")).ok, true);
  const tutorialBackground = loadBackground();
  const tutorialResponse = await sendBackground(tutorialBackground.listeners.message[0], protocol.makeMessage("OPEN_DEEPSEEK_KEY_TUTORIAL", "side_panel"));
  assert.equal(tutorialResponse.ok, true);
  assert.deepEqual(tutorialBackground.createdTabs, [{ url: "chrome-extension://unit-extension-id/deepseek_key_tutorial.html" }]);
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

  const failed = loadBackground({ sendHandlers: [readinessResponse(), failedListResponse("CURRENT_CANDIDATE_CARD_NOT_FOUND", "CARD_DISCOVERY")] });
  const failedResponse = await sendBackground(failed.listeners.message[0], protocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "side_panel", { request_id: "failed" }));
  assert.equal(failedResponse.ok, false);
  assert.equal(failedResponse.error_code, "CURRENT_CANDIDATE_CARD_NOT_FOUND");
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
  assert.equal(lastErrorResponse.error_code, "CURRENT_CANDIDATE_LIST_ROOT_NOT_FOUND");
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
  aiValidatorEdgeCases();
  aiV3NormalizationAndReasonTagFallbackFlow();
  await aiTolerantValidationAndTargetedRepairFlow();
  await aiScoreGuidanceAndCacheSafetyFlow();
  aiFeedbackPromptContractFlow();
  await sidePanelKeywordGateFeedbackFlow();
  await aiContractFailureIsolationFlow();
  await aiRepairFailureIsolationFlow();
  await aiSingletonRepairSafetyFlow();
  await keywordAiPrescreenBackgroundFlow();
  await automatedTwoWayPrescreenScenarioFlow();
  await stableAutomaticJobKeyFlow();
  await keywordAiPrescreenConfigAndFailureFlow();
  await jobProfileConfigurationFlow();
  await candidateLocateBackgroundFlow();
  await keywordMatchRuleFlow();
  await keywordAiPrescreenInputChangeRerunsFlow();
  await keywordAiPrescreenConcurrentFlow();
  await sidePanelAiClickFlow();
  await sidePanelV1GroupingAndReasonFlow();
  await deepSeekDirectProviderFlow();
  await deepSeekJobOptimizationContextFlow();
  await multiProviderCatalogAndRequestFlow();
  await multiProviderBackgroundStorageFlow();
  await multiProviderSidePanelFlow();
  await multiProviderPermissionFlow();
  await backgroundJobRequirementOptimizationContextFlow();
  await deepSeekPersistentKeyFlow();
  await deepSeekBackgroundRequestFlow();
  await deepSeekPiiRedactionFlow();
  await deepSeekPrivacyFailureBlocksFetchFlow();
  await deepSeekValidationMappingFlow();
  await deepSeekContractRepairProductionFlow();
  await deepSeekFiveCandidateRepairLimitFlow();
  await deepSeekBatchCountAndResultOrderFlow();
  await deepSeekPartialBatchPreservesSuccessFlow();
  await sidePanelDeepSeekKeyFlow();
  await sidePanelDeepSeekTutorialFlow();
  await sidePanelConfiguredDeepSeekBannerFlow();
  await sidePanelConfigurationDisclosureFlow();
  await sidePanelCustomerFeedbackFlow();
  await sidePanelCandidateLocateFlow();
  await sidePanelUnsavedJobProfileSwitchFlow();
  await sidePanelEmptyNewJobProfileIsNotDirtyFlow();
  await sidePanelCandidateSelectionAndCompactCardFlow();
  await sidePanelAdvantageCollapseFlow();
  await sidePanelConfigurationAndClearFlow();
  await sidePanelSelectionPreservedDuringAiUpdateFlow();
  await progressiveSingleCandidateSchedulerFlow();
  await progressiveRepairAndTransportIsolationFlow();
  await backgroundProgressiveProtocolAndStaleRunFlow();
  await sidePanelProgressiveSelectionProtectionFlow();
  await sidePanelProgressiveInitialSelectionProtectionFlow();
  contentPreservesReaderReason();
  contentFrameWithoutListRootDoesNotAnswerRead();
  contentRootIframeCanAnswerRead();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
