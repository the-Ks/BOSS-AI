const fields = {
  phaseLine: document.getElementById("phaseLine"),
  phaseHint: document.getElementById("phaseHint"),
  runtimeBadge: document.getElementById("runtimeBadge"),
  routeSummary: document.getElementById("routeSummary"),
  pageStatus: document.getElementById("pageStatus"),
  listReadStatus: document.getElementById("listReadStatus"),
  sessionCandidateCount: document.getElementById("sessionCandidateCount"),
  aiPrescreenStatus: document.getElementById("aiPrescreenStatus"),
  realActionStatus: document.getElementById("realActionStatus"),
  jobTitle: document.getElementById("jobTitle"),
  locations: document.getElementById("locations"),
  titleKeywords: document.getElementById("titleKeywords"),
  mustHave: document.getElementById("mustHave"),
  saveSettings: document.getElementById("saveSettings"),
  openBoss: document.getElementById("openBoss"),
  deepseekProviderStatus: document.getElementById("deepseekProviderStatus"),
  deepseekStorageMode: document.getElementById("deepseekStorageMode"),
  deepseekModel: document.getElementById("deepseekModel"),
  deepseekApiKey: document.getElementById("deepseekApiKey"),
  deepseekStorageDevice: document.getElementById("deepseekStorageDevice"),
  deepseekStorageSession: document.getElementById("deepseekStorageSession"),
  saveDeepseekApiKey: document.getElementById("saveDeepseekApiKey"),
  clearDeepseekApiKey: document.getElementById("clearDeepseekApiKey"),
  candidateListStatus: document.getElementById("candidateListStatus"),
  readCurrentCandidateListCards: document.getElementById("readCurrentCandidateListCards"),
  clearCandidateListCards: document.getElementById("clearCandidateListCards"),
  batchLoadedCount: document.getElementById("batchLoadedCount"),
  batchNewCount: document.getElementById("batchNewCount"),
  batchUpdatedCount: document.getElementById("batchUpdatedCount"),
  candidateListSummary: document.getElementById("candidateListSummary"),
  candidateListFieldIssues: document.getElementById("candidateListFieldIssues"),
  candidateNavigationTop: document.getElementById("candidateNavigationTop"),
  previousCandidateTop: document.getElementById("previousCandidateTop"),
  candidatePositionTop: document.getElementById("candidatePositionTop"),
  nextCandidateTop: document.getElementById("nextCandidateTop"),
  candidateCards: document.getElementById("candidateCards"),
  candidateNavigationBottom: document.getElementById("candidateNavigationBottom"),
  previousCandidateBottom: document.getElementById("previousCandidateBottom"),
  candidatePositionBottom: document.getElementById("candidatePositionBottom"),
  nextCandidateBottom: document.getElementById("nextCandidateBottom"),
  aiStatsSummary: document.getElementById("aiStatsSummary"),
  keywordAiStatus: document.getElementById("keywordAiStatus"),
  keywordMatchedCount: document.getElementById("keywordMatchedCount"),
  keywordUnmatchedCount: document.getElementById("keywordUnmatchedCount"),
  aiPendingCount: document.getElementById("aiPendingCount"),
  initialAiSuccessCount: document.getElementById("initialAiSuccessCount"),
  contractRepairSuccessCount: document.getElementById("contractRepairSuccessCount"),
  aiRecommendCount: document.getElementById("aiRecommendCount"),
  aiMismatchCount: document.getElementById("aiMismatchCount"),
  aiFailedCount: document.getElementById("aiFailedCount"),
  initialRequestBatchCount: document.getElementById("initialRequestBatchCount"),
  contractRepairBatchCount: document.getElementById("contractRepairBatchCount"),
  startScreening: document.getElementById("startScreening"),
  pause: document.getElementById("pause"),
  resume: document.getElementById("resume"),
  clearLogs: document.getElementById("clearLogs"),
  logs: document.getElementById("logs"),
};

const viewState = {
  latestListRequestSeq: 0,
  listReadInFlight: false,
  aiPrescreenInFlight: false,
  candidateList: null,
  candidateListSummary: null,
  aiPrescreen: null,
  deepseekProvider: null,
  settings: null,
  selected_candidate_id: "",
  selected_candidate_index: -1,
  advantage_expanded: false,
};
const LIST_CARD_SCHEMA_VERSION = "candidate_list_loaded_profiles.v2";
const PROFILE_ISSUE_FIELD_KEYS = [
  "age",
  "work_years",
  "education",
  "job_search_status",
  "expected_city",
  "expected_position",
  "expected_salary",
  "expectation_summary",
  "advantage_summary",
  "skill_tags",
  "work_experiences",
  "education_experiences",
];

function setText(element, value) {
  if (element) element.textContent = value == null ? "" : String(value);
}

function send(type, payload = {}) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(BossMessageProtocol.makeMessage(type, "side_panel", payload), (response) => {
      const lastError = chrome.runtime && chrome.runtime.lastError;
      if (lastError) {
        resolve({ ok: false, error_code: "MESSAGE_PORT_CLOSED" });
        return;
      }
      resolve(response || { ok: false, error_code: "NO_RESPONSE" });
    });
  });
}

function settingList(value) {
  const seen = new Set();
  const result = [];
  String(value || "").split(/[，,;；\r\n]/).map((item) => item.trim()).filter(Boolean).forEach((item) => {
    const key = item.toLocaleLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(item);
  });
  return result;
}

function settingsFromForm() {
  return BossExtensionSettingsSchema.normalizeSettings({
    schema_version: BossExtensionSettingsSchema.SCHEMA_VERSION,
    job_profile: {
      title: fields.jobTitle.value,
      must_have: fields.mustHave.value.split(/\n/).map((item) => item.trim()).filter(Boolean),
      nice_to_have: [],
    },
    screening_policy: {
      locations: settingList(fields.locations.value),
      expected_title_keywords: settingList(fields.titleKeywords.value),
    },
    automation_preferences: {
      mode: "dry_run_only",
      allow_automatic_screening: false,
      allow_real_greeting: false,
    },
  });
}

function renderSettings(settings) {
  const normalized = BossExtensionSettingsSchema.normalizeSettings(settings || {});
  fields.jobTitle.value = normalized.job_profile.title || "";
  fields.locations.value = normalized.screening_policy.locations.join(", ");
  fields.titleKeywords.value = normalized.screening_policy.expected_title_keywords.join(", ");
  fields.mustHave.value = normalized.job_profile.must_have.join("\n");
}

function fieldText(field) {
  if (!field || typeof field !== "object") return "未读取";
  if (Array.isArray(field.value)) return field.value.length ? field.value.join("、") : "未读取";
  return field.value || "未读取";
}

function fieldDisplay(field) {
  if (!field || typeof field !== "object") return "—（缺失）";
  const value = Array.isArray(field.value) ? field.value.filter(Boolean).join("、") : String(field.value || "").trim();
  const state = field.state || (value ? "PRESENT" : "MISSING");
  if (state === "MISSING" || !value) return "—（缺失）";
  if (state === "TRUNCATED_OR_PARTIAL") return `${value}（截断）`;
  if (state === "AMBIGUOUS") return `${value}（不确定）`;
  if (state === "PARSE_FAILED") return `${value}（解析失败）`;
  return value;
}

function presentDisplay(value) {
  return fieldDisplay({ value, state: "PRESENT" });
}

function defaultAiPrescreen() {
  return {
    status: "NOT_RUN",
    reason_code: "AI_PRESCREEN_NOT_RUN",
    provider_status: "AI_PROVIDER_NOT_CONFIGURED",
    summary: {},
    results: {},
  };
}

function aiResultForProfile(aiPrescreen, profile) {
  const results = aiPrescreen && aiPrescreen.results ? aiPrescreen.results : {};
  const key = profile && profile.session_candidate_key;
  return key && results[key] ? results[key] : null;
}

function candidateIdentity(profile) {
  return String(profile && (profile.session_candidate_id || profile.session_candidate_key) || "");
}

function synchronizeCandidateSelection(profiles) {
  if (!profiles.length) {
    viewState.selected_candidate_id = "";
    viewState.selected_candidate_index = -1;
    viewState.advantage_expanded = false;
    return;
  }
  const previousId = viewState.selected_candidate_id;
  const previousIndex = viewState.selected_candidate_index;
  const foundIndex = previousId ? profiles.findIndex((profile) => candidateIdentity(profile) === previousId) : -1;
  const nextIndex = foundIndex >= 0
    ? foundIndex
    : Math.min(Math.max(Number.isInteger(previousIndex) && previousIndex >= 0 ? previousIndex : 0, 0), profiles.length - 1);
  const nextId = candidateIdentity(profiles[nextIndex]);
  if (previousId && previousId !== nextId) viewState.advantage_expanded = false;
  viewState.selected_candidate_index = nextIndex;
  viewState.selected_candidate_id = nextId;
}

function renderCandidateNavigation(count) {
  const hasCandidate = count > 0 && viewState.selected_candidate_index >= 0;
  const position = hasCandidate ? `第 ${viewState.selected_candidate_index + 1} / ${count} 位` : "第 0 / 0 位";
  [fields.candidatePositionTop, fields.candidatePositionBottom].forEach((element) => setText(element, position));
  [fields.previousCandidateTop, fields.previousCandidateBottom].forEach((element) => {
    if (element) element.disabled = !hasCandidate || viewState.selected_candidate_index <= 0;
  });
  [fields.nextCandidateTop, fields.nextCandidateBottom].forEach((element) => {
    if (element) element.disabled = !hasCandidate || viewState.selected_candidate_index >= count - 1;
  });
}

function moveCandidate(delta) {
  const profiles = viewState.candidateList && Array.isArray(viewState.candidateList.profiles)
    ? viewState.candidateList.profiles
    : [];
  synchronizeCandidateSelection(profiles);
  const nextIndex = viewState.selected_candidate_index + delta;
  if (nextIndex < 0 || nextIndex >= profiles.length) return;
  viewState.selected_candidate_index = nextIndex;
  viewState.selected_candidate_id = candidateIdentity(profiles[nextIndex]);
  viewState.advantage_expanded = false;
  renderCandidateList(viewState.candidateList, viewState.candidateListSummary, viewState.aiPrescreen);
}

function aiStatusText(result) {
  if (!result) return "正在等待初始结果";
  if (result.local_keyword_status === "KEYWORD_NOT_MATCHED") return "关键词未命中";
  if (result.local_keyword_status === "KEYWORDS_NOT_CONFIGURED") return "关键词未配置";
  if (result.ai_status === "AI_PENDING") return "正在等待初始结果";
  if (result.ai_status === "AI_CONTRACT_REPAIR") return "正在修复 AI 返回格式";
  if (result.ai_status === "AI_FAILED") return `AI 初筛失败：${BossUiTextZhCn.reasonText(result.reason || "AI_PRESCREEN_FAILED")}`;
  if (result.ai_status === "AI_COMPLETED") return result.result_origin === "CONTRACT_REPAIR" ? "AI 初筛成功（协议修复）" : "AI 初筛成功";
  return "尚未执行初筛";
}

function aiTitleSuffix(result) {
  if (!result) return "正在等待初始结果";
  if (result.local_keyword_status === "KEYWORD_NOT_MATCHED") return "关键词未命中";
  if (result.local_keyword_status === "KEYWORDS_NOT_CONFIGURED") return "关键词未配置";
  if (result.ai_status === "AI_FAILED") return "AI 初筛失败";
  if (result.ai_status === "AI_COMPLETED") return BossUiTextZhCn.decisionText(result.decision);
  return aiStatusText(result);
}

function appendFieldGrid(parent, rows) {
  const grid = document.createElement("dl");
  grid.className = "candidate-field-grid";
  rows.forEach(([label, field]) => {
    const term = document.createElement("dt");
    term.textContent = label;
    const definition = document.createElement("dd");
    definition.textContent = fieldDisplay(field);
    grid.appendChild(term);
    grid.appendChild(definition);
  });
  parent.appendChild(grid);
}

function appendProfileSection(card, title) {
  const section = document.createElement("section");
  section.className = "profile-section";
  const heading = document.createElement("h4");
  heading.textContent = title;
  section.appendChild(heading);
  card.appendChild(section);
  return section;
}

function appendSkillTags(parent, field) {
  const tags = document.createElement("div");
  tags.className = "skill-tags";
  const values = field && Array.isArray(field.value) ? field.value : [];
  if (!values.length) {
    const empty = document.createElement("span");
    empty.className = "inline-note";
    empty.textContent = fieldDisplay(field);
    tags.appendChild(empty);
  } else {
    values.forEach((value) => {
      const tag = document.createElement("span");
      tag.className = "skill-tag";
      tag.textContent = String(value);
      tags.appendChild(tag);
    });
  }
  parent.appendChild(tags);
}

function appendListSection(card, title, field) {
  const section = appendProfileSection(card, title);
  const values = field && Array.isArray(field.value) ? field.value.filter(Boolean) : [];
  if (!values.length) {
    const empty = document.createElement("p");
    empty.className = "inline-note";
    empty.textContent = fieldDisplay(field);
    section.appendChild(empty);
    return;
  }
  const list = document.createElement("ul");
  list.className = "profile-list";
  values.forEach((value) => {
    const item = document.createElement("li");
    item.textContent = String(value);
    list.appendChild(item);
  });
  section.appendChild(list);
}

function appendAdvantageSection(card, field) {
  const section = appendProfileSection(card, "优势简介");
  const value = fieldDisplay(field);
  const paragraph = document.createElement("p");
  const shouldCollapse = !value.startsWith("—") && (value.length > 260 || value.split(/\n/).length > 5);
  paragraph.className = shouldCollapse && !viewState.advantage_expanded ? "profile-long-text collapsed" : "profile-long-text";
  paragraph.textContent = value;
  section.appendChild(paragraph);
  if (shouldCollapse) {
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "text-button";
    toggle.setAttribute("aria-expanded", viewState.advantage_expanded ? "true" : "false");
    toggle.textContent = viewState.advantage_expanded ? "收起" : "展开全文";
    toggle.addEventListener("click", () => {
      viewState.advantage_expanded = !viewState.advantage_expanded;
      renderCandidateList(viewState.candidateList, viewState.candidateListSummary, viewState.aiPrescreen);
    });
    section.appendChild(toggle);
  }
}

function appendAiSection(card, result) {
  const section = document.createElement("section");
  section.className = "profile-section ai-detail-section";
  const details = document.createElement("details");
  details.className = "candidate-ai-details";
  const summary = document.createElement("summary");
  const decision = result && result.decision ? BossUiTextZhCn.decisionText(result.decision) : aiTitleSuffix(result);
  summary.textContent = `关键词与 AI 判断 · ${decision} · 展开`;
  details.appendChild(summary);
  const content = document.createElement("div");
  content.className = "candidate-ai-detail-content";
  appendFieldGrid(content, [
    ["关键词状态", { value: result ? (result.local_keyword_status || "未执行") : "尚未执行", state: "PRESENT" }],
    ["命中关键词", { value: result && Array.isArray(result.matched_keywords) && result.matched_keywords.length ? result.matched_keywords : ["无"], state: "PRESENT" }],
    ["AI 状态", { value: aiStatusText(result), state: "PRESENT" }],
    ["AI 决策", { value: result && result.decision ? BossUiTextZhCn.decisionText(result.decision) : "未执行", state: "PRESENT" }],
    ["判断理由", { value: result && result.ai_status === "AI_FAILED" ? BossUiTextZhCn.reasonText(result.reason || "AI_PRESCREEN_FAILED") : (result && result.reason ? result.reason : "未执行"), state: "PRESENT" }],
    ["证据", { value: result && Array.isArray(result.evidence) && result.evidence.length ? result.evidence : ["无"], state: "PRESENT" }],
  ]);
  details.appendChild(content);
  section.appendChild(details);
  card.appendChild(section);
}

function profileIssueCount(profile) {
  const profileFields = profile && profile.fields ? profile.fields : {};
  return PROFILE_ISSUE_FIELD_KEYS.filter((key) => {
    const state = profileFields[key] && profileFields[key].state;
    return state === "MISSING" || state === "TRUNCATED_OR_PARTIAL" || state === "AMBIGUOUS";
  }).length;
}

function anonymousCountItems(counts = {}) {
  return [
    ["推荐列表根", counts.recommend_list_root_count],
    ["card-item 数", counts.card_item_count],
    ["有效已加载卡片", counts.loaded_card_count],
    ["隐藏/占位卡片", counts.hidden_or_placeholder_count],
  ].filter(([, value]) => Number(value || 0) > 0);
}

function renderCandidateDiagnostics(list) {
  const stage = list.failure_stage || "";
  const reason = BossUiTextZhCn.reasonText(list.reason_code || list.status || "LIST_CARD_READ_FAILED");
  const note = document.createElement("p");
  note.className = list.status === "FAILED" ? "warning" : "inline-note";
  note.textContent = list.status === "FAILED"
    ? `读取失败：${stage ? `${stage} / ` : ""}${reason}`
    : reason;
  fields.candidateCards.appendChild(note);
  const countItems = anonymousCountItems(list.anonymous_counts || {});
  if (countItems.length) {
    const counts = document.createElement("ul");
    counts.className = "compact-list";
    countItems.forEach(([label, value]) => {
      const item = document.createElement("li");
      item.textContent = `${label}: ${Number(value || 0)}`;
      counts.appendChild(item);
    });
    fields.candidateCards.appendChild(counts);
  }
}

function renderCandidateList(candidateList, summary, aiPrescreen = viewState.aiPrescreen) {
  const list = candidateList && candidateList.schema_version === LIST_CARD_SCHEMA_VERSION
    ? candidateList
    : { loaded_candidate_count: 0, profiles: [], reason_code: "NOT_READ", status: "IDLE", anonymous_counts: {} };
  const profiles = Array.isArray(list.profiles) ? list.profiles : [];
  viewState.candidateList = list;
  const statusSource = summary || list;
  viewState.candidateListSummary = statusSource;
  synchronizeCandidateSelection(profiles);
  renderCandidateNavigation(profiles.length);
  const sessionTotal = Number(statusSource.session_total_count || list.session_total_count || list.loaded_candidate_count || profiles.length || 0);
  setText(fields.listReadStatus, BossUiTextZhCn.candidateListStatus(statusSource));
  setText(fields.candidateListStatus, BossUiTextZhCn.candidateListStatus(statusSource));
  setText(fields.sessionCandidateCount, String(sessionTotal));
  setText(fields.batchLoadedCount, String(Number(statusSource.batch_loaded_count || list.batch_loaded_count || 0)));
  setText(fields.batchNewCount, String(Number(statusSource.new_candidate_count || list.new_candidate_count || 0)));
  setText(fields.batchUpdatedCount, String(Number(statusSource.updated_candidate_count || list.updated_candidate_count || 0)));
  setText(fields.candidateListSummary, String(sessionTotal));
  setText(fields.candidateListFieldIssues, String(profiles.reduce((total, profile) => total + profileIssueCount(profile), 0)));
  fields.candidateCards.textContent = "";
  if (list.status === "FAILED" || list.status === "EMPTY_LIST" || list.status === "READING" || !profiles.length) {
    renderCandidateDiagnostics(list);
    if (!profiles.length || list.status === "EMPTY_LIST") return;
  }
  const profile = profiles[viewState.selected_candidate_index];
  if (!profile) return;
  const aiResult = aiResultForProfile(aiPrescreen, profile);
  const card = document.createElement("article");
  card.className = "candidate-card-summary";
  const title = document.createElement("h3");
  const localName = fieldText(profile.display_name);
  title.textContent = `${localName === "未读取" ? "候选人" : localName} · ${aiTitleSuffix(aiResult)}`;
  card.appendChild(title);

  const profileFields = profile.fields || {};
  const overview = appendProfileSection(card, "基本信息与求职期望");
  const columns = document.createElement("div");
  columns.className = "profile-two-column";
  const basic = document.createElement("div");
  basic.className = "profile-column";
  const basicHeading = document.createElement("h4");
  basicHeading.textContent = "基本信息";
  basic.appendChild(basicHeading);
  appendFieldGrid(basic, [
    ["年龄", profileFields.age],
    ["工作年限", profileFields.work_years],
    ["学历", profileFields.education],
    ["求职状态", profileFields.job_search_status || profileFields.job_status],
  ]);
  const expectation = document.createElement("div");
  expectation.className = "profile-column";
  const expectationHeading = document.createElement("h4");
  expectationHeading.textContent = "求职期望";
  expectation.appendChild(expectationHeading);
  appendFieldGrid(expectation, [
    ["期望城市", profileFields.expected_city],
    ["期望岗位", profileFields.expected_position],
    ["期望薪资", profileFields.expected_salary],
    ["期望摘要", profileFields.expectation_summary],
  ]);
  columns.appendChild(basic);
  columns.appendChild(expectation);
  overview.appendChild(columns);
  const skills = appendProfileSection(card, "技能标签");
  appendSkillTags(skills, profileFields.skill_tags);
  appendAdvantageSection(card, profileFields.advantage_summary);
  appendListSection(card, "工作经历", profileFields.work_experiences || profileFields.recent_work_summary);
  appendListSection(card, "教育经历", profileFields.education_experiences || profileFields.education_summary);
  appendAiSection(card, aiResult);
  fields.candidateCards.appendChild(card);
}

function hasConfiguredKeywords(settings) {
  const normalized = BossExtensionSettingsSchema.normalizeSettings(settings || {});
  return normalized.screening_policy.expected_title_keywords.length > 0;
}

function renderDeepSeekProvider(provider) {
  const state = provider || {};
  viewState.deepseekProvider = state;
  setText(fields.deepseekModel, state.model || "deepseek-v4-flash");
  const storageMode = state.storage_mode === "SESSION" ? "SESSION" : (state.storage_mode === "DEVICE" ? "DEVICE" : "");
  if (storageMode === "SESSION") {
    fields.deepseekStorageSession.checked = true;
    fields.deepseekStorageDevice.checked = false;
  } else if (storageMode === "DEVICE") {
    fields.deepseekStorageDevice.checked = true;
    fields.deepseekStorageSession.checked = false;
  }
  const text = state.configured
    ? "DeepSeek：已配置"
    : "DeepSeek：未配置";
  const modeText = state.configured
    ? `保存方式：${storageMode === "SESSION" ? "仅本次浏览器会话" : "本设备"}`
    : "保存方式：未配置";
  setText(fields.deepseekProviderStatus, text);
  setText(fields.deepseekStorageMode, modeText);
}

function aiStatsSummaryText(state, summary) {
  const matched = Number(summary.keyword_matched_count || 0);
  const pending = Number(summary.pending_ai_count || 0);
  const recommend = Number(summary.recommend_contact_count || 0);
  const mismatch = Number(summary.clear_mismatch_count || 0);
  const failed = Number(summary.final_ai_failed_count || summary.ai_failed_count || 0);
  if (state.status === "RUNNING") {
    return `AI 初筛中：已完成 ${Math.max(0, matched - pending)} / ${matched}`;
  }
  if (state.status === "RESULT_READY" || state.status === "PARTIAL_FAILED") {
    return `AI 初筛结果：命中 ${matched} · 推荐 ${recommend} · 不匹配 ${mismatch} · 失败 ${failed}`;
  }
  return `AI 初筛：命中 ${matched} · 待处理 ${pending || matched}`;
}

function renderAiPrescreen(aiPrescreen, candidateList, settings) {
  const state = aiPrescreen || defaultAiPrescreen();
  viewState.aiPrescreen = state;
  const summary = state.summary || {};
  const profiles = candidateList && Array.isArray(candidateList.profiles) ? candidateList.profiles : [];
  const coreSummary = aiStatsSummaryText(state, summary);
  const statusText = state.status === "RESULT_READY" || state.status === "PARTIAL_FAILED"
    ? `${BossUiTextZhCn.reasonText(state.reason_code || "OK")} ${coreSummary}`
    : BossUiTextZhCn.reasonText(state.reason_code || state.status || "AI_PRESCREEN_NOT_RUN");
  setText(fields.aiStatsSummary, coreSummary);
  if (fields.aiStatsSummary) fields.aiStatsSummary.className = Number(summary.final_ai_failed_count || summary.ai_failed_count || 0) > 0 ? "has-failures" : "";
  setText(fields.aiPrescreenStatus, statusText);
  const providerConfigured = viewState.deepseekProvider && viewState.deepseekProvider.configured === true;
  const keywordText = state.status === "RUNNING"
    ? `DeepSeek：请求中；${statusText}`
    : (providerConfigured ? statusText : BossUiTextZhCn.reasonText("AI_PROVIDER_NOT_CONFIGURED"));
  setText(fields.keywordAiStatus, keywordText);
  setText(fields.keywordMatchedCount, String(Number(summary.keyword_matched_count || 0)));
  setText(fields.keywordUnmatchedCount, String(Number(summary.keyword_not_matched_count || 0)));
  setText(fields.aiPendingCount, String(Number(summary.pending_ai_count || 0)));
  setText(fields.initialAiSuccessCount, String(Number(summary.initial_ai_success_count || 0)));
  setText(fields.contractRepairSuccessCount, String(Number(summary.contract_repair_success_count || 0)));
  setText(fields.aiRecommendCount, String(Number(summary.recommend_contact_count || 0)));
  setText(fields.aiMismatchCount, String(Number(summary.clear_mismatch_count || 0)));
  setText(fields.aiFailedCount, String(Number(summary.final_ai_failed_count || summary.ai_failed_count || 0)));
  setText(fields.initialRequestBatchCount, String(Number(summary.initial_request_batch_count || 0)));
  setText(fields.contractRepairBatchCount, String(Number(summary.contract_repair_batch_count || 0)));
  fields.startScreening.disabled = viewState.aiPrescreenInFlight || profiles.length === 0 || !hasConfiguredKeywords(settings) || !providerConfigured;
}

function renderLogs(logs) {
  fields.logs.textContent = "";
  (Array.isArray(logs) ? logs : []).slice(-30).reverse().forEach((log) => {
    const item = document.createElement("li");
    item.textContent = `${log.at || ""} ${log.level || "info"} ${log.event || ""}: ${log.message || ""}`;
    fields.logs.appendChild(item);
  });
}

function renderStatus(payload) {
  const runtime = payload.runtime || {};
  const page = runtime.page_status || {};
  const candidateList = payload.candidate_list || null;
  const summary = payload.candidate_list_summary || {};
  const aiPrescreen = payload.ai_prescreen || defaultAiPrescreen();
  const deepseekProvider = payload.deepseek_provider || {};
  const settings = payload.settings || {};
  viewState.candidateList = candidateList;
  viewState.settings = settings;
  setText(fields.phaseLine, `当前阶段：${runtime.phase || "M2-A.6"} 关键词预选与 AI 初筛`);
  setText(fields.phaseHint, runtime.route_status && runtime.route_status.next_required_status
    ? runtime.route_status.next_required_status
    : "等待真实 Chrome 关键词与 AI 初筛验收");
  setText(fields.runtimeBadge, runtime.runtime_state || "IDLE");
  setText(fields.routeSummary, BossUiTextZhCn.routeSummary());
  setText(fields.pageStatus, page.origin ? `${page.origin} · ${page.title || "BOSS"}` : "页面待确认");
  setText(fields.realActionStatus, "M2-B 未授权");
  renderSettings(settings);
  renderDeepSeekProvider(deepseekProvider);
  renderAiPrescreen(aiPrescreen, candidateList, settings);
  renderCandidateList(candidateList, summary, aiPrescreen);
  renderLogs(payload.logs || []);
}

async function refresh() {
  const response = await send("GET_STATUS");
  if (response && response.ok) renderStatus(response);
  return response;
}

async function saveSettings() {
  fields.saveSettings.disabled = true;
  const response = await send("SAVE_SETTINGS", { settings: settingsFromForm() });
  fields.saveSettings.disabled = false;
  if (response && response.ok) await refresh();
  else if (response && Array.isArray(response.errors)) setText(fields.keywordAiStatus, response.errors.join("；"));
}

async function saveDeepSeekApiKey() {
  fields.saveDeepseekApiKey.disabled = true;
  const response = await send("SAVE_DEEPSEEK_API_KEY", {
    api_key: fields.deepseekApiKey.value,
    storage_mode: selectedDeepSeekStorageMode(),
  });
  fields.deepseekApiKey.value = "";
  fields.saveDeepseekApiKey.disabled = false;
  if (response && response.deepseek_provider) renderDeepSeekProvider(response.deepseek_provider);
  await refresh();
}

async function clearDeepSeekApiKey() {
  fields.clearDeepseekApiKey.disabled = true;
  fields.deepseekApiKey.value = "";
  const response = await send("CLEAR_DEEPSEEK_API_KEY");
  fields.clearDeepseekApiKey.disabled = false;
  if (response && response.deepseek_provider) renderDeepSeekProvider(response.deepseek_provider);
  await refresh();
}

function selectedDeepSeekStorageMode() {
  return fields.deepseekStorageSession && fields.deepseekStorageSession.checked ? "SESSION" : "DEVICE";
}

async function changeDeepSeekStorageMode() {
  const providerConfigured = viewState.deepseekProvider && viewState.deepseekProvider.configured === true;
  if (!providerConfigured) return;
  const response = await send("SET_DEEPSEEK_KEY_STORAGE_MODE", { storage_mode: selectedDeepSeekStorageMode() });
  if (response && response.deepseek_provider) renderDeepSeekProvider(response.deepseek_provider);
  await refresh();
}

async function openBoss() {
  fields.openBoss.disabled = true;
  const response = await send("OPEN_OR_REUSE_BOSS_PAGE");
  fields.openBoss.disabled = false;
  if (response && response.ok) await refresh();
}

async function readCandidateList() {
  if (viewState.listReadInFlight) return;
  viewState.latestListRequestSeq += 1;
  const seq = viewState.latestListRequestSeq;
  viewState.listReadInFlight = true;
  fields.readCurrentCandidateListCards.disabled = true;
  const currentProfiles = viewState.candidateList && Array.isArray(viewState.candidateList.profiles) ? viewState.candidateList.profiles : [];
  renderCandidateList({
    schema_version: LIST_CARD_SCHEMA_VERSION,
    profiles: currentProfiles,
    loaded_candidate_count: currentProfiles.length,
    session_total_count: currentProfiles.length,
    status: "READING",
    reason_code: "READING",
    anonymous_counts: {},
  }, { status: "READING", reason_code: "READING", session_total_count: currentProfiles.length }, viewState.aiPrescreen);
  const requestId = `panel-list-${Date.now().toString(36)}-${seq}`;
  const response = await send("READ_CURRENT_CANDIDATE_LIST_CARDS", { request_id: requestId });
  if (seq !== viewState.latestListRequestSeq) return;
  viewState.listReadInFlight = false;
  fields.readCurrentCandidateListCards.disabled = false;
  if (response && response.ok) {
    renderAiPrescreen(response.ai_prescreen || viewState.aiPrescreen, response.candidate_list, viewState.settings);
    renderCandidateList(response.candidate_list, response.candidate_list_summary, response.ai_prescreen || viewState.aiPrescreen);
    await refresh();
    return;
  }
  const failureList = response && response.candidate_list
    ? response.candidate_list
    : { schema_version: LIST_CARD_SCHEMA_VERSION, profiles: currentProfiles, loaded_candidate_count: currentProfiles.length, session_total_count: currentProfiles.length, status: "FAILED", reason_code: response && response.error_code, failure_stage: "PANEL", anonymous_counts: {} };
  renderCandidateList(failureList, response && response.candidate_list_summary ? response.candidate_list_summary : failureList, viewState.aiPrescreen);
}

async function clearCandidateList() {
  viewState.latestListRequestSeq += 1;
  viewState.listReadInFlight = false;
  fields.readCurrentCandidateListCards.disabled = false;
  const response = await send("CLEAR_CANDIDATE_LIST_CARDS");
  renderAiPrescreen(response && response.ai_prescreen, response && response.candidate_list, viewState.settings);
  renderCandidateList(response && response.candidate_list, response && response.candidate_list_summary, response && response.ai_prescreen);
}

async function runKeywordAiPrescreen() {
  if (viewState.aiPrescreenInFlight) return;
  viewState.aiPrescreenInFlight = true;
  fields.startScreening.disabled = true;
  renderAiPrescreen({ ...(viewState.aiPrescreen || defaultAiPrescreen()), status: "RUNNING", reason_code: "AI_PRESCREEN_RUNNING" }, viewState.candidateList, viewState.settings);
  const response = await send("RUN_KEYWORD_AI_PRESCREEN");
  viewState.aiPrescreenInFlight = false;
  const nextAi = response && response.ai_prescreen ? response.ai_prescreen : { ...defaultAiPrescreen(), status: "FAILED", reason_code: response && response.error_code ? response.error_code : "AI_PRESCREEN_FAILED" };
  const nextList = response && response.candidate_list ? response.candidate_list : viewState.candidateList;
  renderAiPrescreen(nextAi, nextList, viewState.settings);
  renderCandidateList(nextList, response && response.candidate_list_summary ? response.candidate_list_summary : nextList, nextAi);
  await refresh();
}

async function runSimpleCommand(type) {
  const response = await send(type);
  if (response && response.ok) await refresh();
}

function bind() {
  fields.saveSettings.addEventListener("click", saveSettings);
  fields.openBoss.addEventListener("click", openBoss);
  fields.saveDeepseekApiKey.addEventListener("click", saveDeepSeekApiKey);
  fields.clearDeepseekApiKey.addEventListener("click", clearDeepSeekApiKey);
  fields.deepseekStorageDevice.addEventListener("change", changeDeepSeekStorageMode);
  fields.deepseekStorageSession.addEventListener("change", changeDeepSeekStorageMode);
  fields.readCurrentCandidateListCards.addEventListener("click", readCandidateList);
  fields.clearCandidateListCards.addEventListener("click", clearCandidateList);
  fields.previousCandidateTop.addEventListener("click", () => moveCandidate(-1));
  fields.nextCandidateTop.addEventListener("click", () => moveCandidate(1));
  fields.previousCandidateBottom.addEventListener("click", () => moveCandidate(-1));
  fields.nextCandidateBottom.addEventListener("click", () => moveCandidate(1));
  fields.pause.addEventListener("click", () => runSimpleCommand("PAUSE"));
  fields.resume.addEventListener("click", () => runSimpleCommand("RESUME"));
  fields.clearLogs.addEventListener("click", () => runSimpleCommand("CLEAR_LOGS"));
  fields.startScreening.addEventListener("click", runKeywordAiPrescreen);
}

bind();
refresh();
