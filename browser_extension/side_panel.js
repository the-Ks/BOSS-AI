const fields = {
  deepseekMissingBanner: document.getElementById("deepseekMissingBanner"),
  openDeepseekConfig: document.getElementById("openDeepseekConfig"),
  actionFeedback: document.getElementById("actionFeedback"),
  configDetails: document.getElementById("configDetails"),
  deepseekConfigDetails: document.getElementById("deepseekConfigDetails"),
  jobProfileSelect: document.getElementById("jobProfileSelect"),
  jobProfileName: document.getElementById("jobProfileName"),
  persistJobProfile: document.getElementById("persistJobProfile"),
  toggleJobProfileStorageHint: document.getElementById("toggleJobProfileStorageHint"),
  jobProfileStorageHint: document.getElementById("jobProfileStorageHint"),
  newJobProfile: document.getElementById("newJobProfile"),
  deleteJobProfile: document.getElementById("deleteJobProfile"),
  optimizeJobRequirements: document.getElementById("optimizeJobRequirements"),
  jobRequirementsFeedback: document.getElementById("jobRequirementsFeedback"),
  jobRequirementsDraftPanel: document.getElementById("jobRequirementsDraftPanel"),
  jobRequirementsDraft: document.getElementById("jobRequirementsDraft"),
  applyJobRequirementsDraft: document.getElementById("applyJobRequirementsDraft"),
  discardJobRequirementsDraft: document.getElementById("discardJobRequirementsDraft"),
  unsavedJobProfileDialog: document.getElementById("unsavedJobProfileDialog"),
  saveAndSwitchJobProfile: document.getElementById("saveAndSwitchJobProfile"),
  discardAndSwitchJobProfile: document.getElementById("discardAndSwitchJobProfile"),
  cancelSwitchJobProfile: document.getElementById("cancelSwitchJobProfile"),
  jobTitle: document.getElementById("jobTitle"),
  locations: document.getElementById("locations"),
  titleKeywords: document.getElementById("titleKeywords"),
  toggleKeywordRulePanel: document.getElementById("toggleKeywordRulePanel"),
  keywordRulePanel: document.getElementById("keywordRulePanel"),
  keywordMatchRule: document.getElementById("keywordMatchRule"),
  keywordRuleHint: document.getElementById("keywordRuleHint"),
  mustHave: document.getElementById("mustHave"),
  saveSettings: document.getElementById("saveSettings"),
  deepseekApiKey: document.getElementById("deepseekApiKey"),
  deepseekStorageModeSelect: document.getElementById("deepseekStorageModeSelect"),
  aiProviderSelect: document.getElementById("aiProviderSelect"),
  aiEndpoint: document.getElementById("aiEndpoint"),
  aiModel: document.getElementById("aiModel"),
  aiProviderUrlHint: document.getElementById("aiProviderUrlHint"),
  saveDeepseekApiKey: document.getElementById("saveDeepseekApiKey"),
  clearDeepseekApiKey: document.getElementById("clearDeepseekApiKey"),
  openDeepseekKeyTutorial: document.getElementById("openDeepseekKeyTutorial"),
  deepseekProviderIndicator: document.getElementById("deepseekProviderIndicator"),
  deepseekProviderStatus: document.getElementById("deepseekProviderStatus"),
  candidateListStatus: document.getElementById("candidateListStatus"),
  readCurrentCandidateListCards: document.getElementById("readCurrentCandidateListCards"),
  clearCandidateListCards: document.getElementById("clearCandidateListCards"),
  candidateCollectionSummary: document.getElementById("candidateCollectionSummary"),
  aiActionHint: document.getElementById("aiActionHint"),
  aiProgressStatus: document.getElementById("aiProgressStatus"),
  groupRecommended: document.getElementById("groupRecommended"),
  groupNotRecommended: document.getElementById("groupNotRecommended"),
  groupPending: document.getElementById("groupPending"),
  groupFailed: document.getElementById("groupFailed"),
  candidateNavigationTop: document.getElementById("candidateNavigationTop"),
  previousCandidateTop: document.getElementById("previousCandidateTop"),
  candidatePositionTop: document.getElementById("candidatePositionTop"),
  nextCandidateTop: document.getElementById("nextCandidateTop"),
  candidateCards: document.getElementById("candidateCards"),
  candidateNavigationBottom: document.getElementById("candidateNavigationBottom"),
  previousCandidateBottom: document.getElementById("previousCandidateBottom"),
  candidatePositionBottom: document.getElementById("candidatePositionBottom"),
  nextCandidateBottom: document.getElementById("nextCandidateBottom"),
  keywordAiStatus: document.getElementById("keywordAiStatus"),
  startScreening: document.getElementById("startScreening"),
};

const viewState = {
  latestListRequestSeq: 0,
  latestStatusRequestSeq: 0,
  listReadInFlight: false,
  aiPrescreenInFlight: false,
  aiRunId: "",
  selectionTouched: false,
  aiProgress: null,
  candidateList: null,
  candidateListSummary: null,
  aiPrescreen: null,
  deepseekProvider: null,
  aiProvider: null,
  aiProviders: [],
  aiProviderFormDirty: false,
  latestAiProviderSelectionSeq: 0,
  settings: null,
  selected_candidate_id: "",
  selected_candidate_index: -1,
  active_group: "pending",
  rendered_ai_grouped: false,
  advantage_expanded: false,
  job_profiles: [],
  active_job_profile_key: "",
  active_job_storage_mode: "",
  job_profile_dirty: false,
  job_profile_form_signature: "",
  pending_job_profile_key: "",
  action_feedback_timer: null,
  rendering_settings: false,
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
const GROUP_KEYS = ["recommended", "not_recommended", "pending", "failed"];
const GROUP_LABELS = Object.freeze({
  recommended: "推荐沟通",
  not_recommended: "不推荐",
  pending: "待筛选",
  failed: "处理失败",
});

function setText(element, value) {
  if (element) element.textContent = value == null ? "" : String(value);
}

function setDisclosureExpanded(button, panel, expanded) {
  if (!button || !panel) return;
  const next = expanded === true;
  button.setAttribute("aria-expanded", next ? "true" : "false");
  panel.hidden = !next;
}

function toggleDisclosure(button, panel) {
  const expanded = button && button.getAttribute("aria-expanded") === "true";
  setDisclosureExpanded(button, panel, !expanded);
}

function showActionFeedback(kind, message) {
  if (!fields.actionFeedback) return;
  if (viewState.action_feedback_timer) clearTimeout(viewState.action_feedback_timer);
  fields.actionFeedback.className = `action-feedback ${kind || "info"}`;
  fields.actionFeedback.hidden = !message;
  setText(fields.actionFeedback, message || "");
  if (message && kind !== "error") {
    viewState.action_feedback_timer = setTimeout(() => {
      if (fields.actionFeedback) fields.actionFeedback.hidden = true;
    }, 4200);
  }
}

function responseErrorText(response, fallback = "操作失败") {
  if (response && Array.isArray(response.errors) && response.errors.length) return response.errors.join("；");
  const code = response && response.error_code ? response.error_code : "";
  if (code && BossUiTextZhCn && typeof BossUiTextZhCn.reasonText === "function") {
    const translated = BossUiTextZhCn.reasonText(code);
    if (translated && translated !== code) return translated;
  }
  return code || fallback;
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
      keyword_match_rule: fields.keywordMatchRule.value,
    },
    automation_preferences: {
      mode: "dry_run_only",
      allow_automatic_screening: false,
      allow_real_greeting: false,
    },
  });
}

function jobProfileFormSignature() {
  return JSON.stringify({
    profile_name: String(fields.jobProfileName && fields.jobProfileName.value || "").trim(),
    persist_local: !fields.persistJobProfile || fields.persistJobProfile.checked !== false,
    settings: settingsFromForm(),
  });
}

function captureJobProfileBaseline() {
  viewState.job_profile_form_signature = jobProfileFormSignature();
  viewState.job_profile_dirty = false;
}

function markJobProfileDirty() {
  if (viewState.rendering_settings) return;
  const currentSignature = jobProfileFormSignature();
  viewState.job_profile_dirty = !viewState.job_profile_form_signature
    || currentSignature !== viewState.job_profile_form_signature;
}

function renderJobProfiles(profiles, activeKey, activeStorageMode) {
  const normalized = Array.isArray(profiles) ? profiles : [];
  viewState.job_profiles = normalized;
  if (!viewState.job_profile_dirty) {
    viewState.active_job_profile_key = String(activeKey || "");
    viewState.active_job_storage_mode = String(activeStorageMode || "");
  }
  if (fields.jobProfileSelect) {
    const currentValue = fields.jobProfileSelect.value;
    fields.jobProfileSelect.textContent = "";
    const currentOption = document.createElement("option");
    currentOption.value = "";
    currentOption.textContent = "当前岗位未保存";
    fields.jobProfileSelect.appendChild(currentOption);
    normalized.forEach((profile) => {
      const option = document.createElement("option");
      option.value = String(profile.profile_key || "");
      option.textContent = `${String(profile.name || "未命名岗位")}（${profile.storage_mode === "SESSION" ? "本次会话" : "本设备"}）`;
      fields.jobProfileSelect.appendChild(option);
    });
    const selected = normalized.some((profile) => profile.profile_key === viewState.active_job_profile_key)
      ? viewState.active_job_profile_key
      : (normalized.some((profile) => profile.profile_key === currentValue) ? currentValue : "");
    fields.jobProfileSelect.value = selected;
    const active = normalized.find((profile) => profile.profile_key === selected);
    if (active && !viewState.job_profile_dirty && fields.jobProfileName) fields.jobProfileName.value = active.name || "";
    if (fields.deleteJobProfile) fields.deleteJobProfile.disabled = !selected;
    if (fields.persistJobProfile && !viewState.job_profile_dirty) fields.persistJobProfile.checked = active ? active.storage_mode !== "SESSION" : true;
    if (fields.jobProfileStorageHint && !viewState.job_profile_dirty) {
      fields.jobProfileStorageHint.textContent = active && active.storage_mode === "SESSION"
        ? "当前岗位仅保存在本次浏览器会话，完全退出浏览器后清除。"
        : "已勾选：重启浏览器后仍可使用；取消勾选：仅保留在当前浏览器会话。";
    }
  }
}

function renderSettings(settings) {
  const normalized = BossExtensionSettingsSchema.normalizeSettings(settings || {});
  if (viewState.job_profile_dirty) {
    refreshKeywordRuleHint();
    return;
  }
  viewState.rendering_settings = true;
  try {
    if (fields.jobProfileName && !fields.jobProfileName.value) {
      fields.jobProfileName.value = normalized.job_profile.title || "";
    }
    fields.jobTitle.value = normalized.job_profile.title || "";
    fields.locations.value = normalized.screening_policy.locations.join(", ");
    fields.titleKeywords.value = normalized.screening_policy.expected_title_keywords.join(", ");
    fields.keywordMatchRule.value = normalized.screening_policy.keyword_match_rule;
    fields.mustHave.value = normalized.job_profile.must_have.join("\n");
    renderKeywordRuleHint(normalized);
  } finally {
    viewState.rendering_settings = false;
    captureJobProfileBaseline();
  }
}

function keywordRuleText(rule) {
  if (rule === "MATCH_AT_LEAST_TWO") return "至少命中 2 个";
  if (rule === "MATCH_ALL") return "全部命中";
  return "命中任意 1 个";
}

function renderKeywordRuleHint(settings) {
  const normalized = BossExtensionSettingsSchema.normalizeSettings(settings || {});
  const keywords = normalized.screening_policy.expected_title_keywords;
  const rule = normalized.screening_policy.keyword_match_rule;
  if (fields.keywordMatchRule) fields.keywordMatchRule.value = rule;
  const atLeastTwoOption = fields.keywordMatchRule && fields.keywordMatchRule.options
    ? Array.from(fields.keywordMatchRule.options).find((option) => option.value === "MATCH_AT_LEAST_TWO")
    : null;
  if (atLeastTwoOption) atLeastTwoOption.disabled = keywords.length < 2;
  if (!fields.keywordRuleHint) return;
  if (rule === "MATCH_AT_LEAST_TWO" && keywords.length < 2) {
    fields.keywordRuleHint.className = "notice warning";
    fields.keywordRuleHint.textContent = "当前规则需要至少配置 2 个不同关键词；请补充关键词或改为其他规则。";
    setDisclosureExpanded(fields.toggleKeywordRulePanel, fields.keywordRulePanel, true);
    return;
  }
  fields.keywordRuleHint.className = "notice";
  fields.keywordRuleHint.textContent = "根据所选规则判断关键词是否达标；支持逗号、中文逗号、分号和换行分隔。";
}

function refreshKeywordRuleHint() {
  renderKeywordRuleHint(settingsFromForm());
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

function feedbackItems(values, limit = 180) {
  const source = Array.isArray(values) ? values : [values];
  const result = [];
  const seen = new Set();
  source.forEach((value) => {
    const text = String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, limit);
    const key = text.toLocaleLowerCase();
    if (!text || seen.has(key)) return;
    seen.add(key);
    result.push(text);
  });
  return result;
}

function profileFeedbackValues(profile, key, limit = 3) {
  const field = profile && profile.fields ? profile.fields[key] : null;
  if (!field || field.state === "MISSING") return [];
  return feedbackItems(field.value).slice(0, limit);
}

function feedbackEvidenceGroups(result, profile) {
  const groups = {
    match: [],
    mismatch: [],
    strengths: [],
    missing: [],
    other: [],
  };
  const add = (group, values) => {
    feedbackItems(values).forEach((value) => {
      if (!groups[group].some((item) => item.toLocaleLowerCase() === value.toLocaleLowerCase())) groups[group].push(value);
    });
  };
  feedbackItems(result && result.evidence).forEach((item) => {
    const prefixed = item.match(/^(匹配|不匹配|优势|未明确体现)\s*[：:]\s*(.+)$/);
    if (!prefixed) {
      add("other", [item]);
      return;
    }
    const group = prefixed[1] === "匹配"
      ? "match"
      : (prefixed[1] === "不匹配" ? "mismatch" : (prefixed[1] === "优势" ? "strengths" : "missing"));
    add(group, [prefixed[2]]);
  });

  if (result && result.local_keyword_status === "KEYWORD_NOT_MATCHED") {
    add("match", result.matched_keywords);
    add("missing", result.unmatched_keywords);
    return groups;
  }

  if (result && result.ai_status === "AI_COMPLETED") {
    add("match", feedbackItems(result.matched_keywords).map((item) => `命中关键词：${item}`));
    add("missing", feedbackItems(result.unmatched_keywords).map((item) => `目标关键词：${item}`));
    if (result.decision === "CLEAR_MISMATCH" && !groups.strengths.length) {
      add("strengths", profileFeedbackValues(profile, "advantage_summary", 1).map((item) => `优势简介：${item}`));
      add("strengths", profileFeedbackValues(profile, "skill_tags", 3).map((item) => `技能标签：${item}`));
    }
  }
  return groups;
}

function humanizedReason(result, profile) {
  const recommended = result && result.decision === "RECOMMEND_CONTACT";
  let reason = String(result && result.reason ? result.reason : "").replace(/\s+/g, " ").trim();
  if (!reason) {
    if (result && result.local_keyword_status === "KEYWORD_NOT_MATCHED") {
      return "当前资料未达到所设关键词筛选条件，因此本轮没有进入 AI 筛选。该结果仅代表当前简要资料与关键词的匹配情况，不代表候选人一定不具备其他相关能力。";
    }
    reason = recommended ? "当前资料尚未显示明确的岗位冲突。" : "当前资料显示与岗位核心要求存在明确差异。";
  }
  if (result && result.ai_status === "AI_COMPLETED" && reason.length < 100) {
    const matchedKeywords = feedbackItems(result.matched_keywords);
    const unmatchedKeywords = feedbackItems(result.unmatched_keywords);
    if (matchedKeywords.length) reason += ` 当前资料命中目标关键词：${matchedKeywords.join("、")}。`;
    if (unmatchedKeywords.length) reason += ` 资料中尚未明确体现：${unmatchedKeywords.join("、")}；这不等同于候选人不具备相关能力。`;
    if (!/推荐沟通/.test(reason)) reason += recommended ? " 综合现有信息，建议列为推荐沟通候选人。" : " 综合现有信息，本轮不推荐沟通。";
  }
  return reason;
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

function aiHasFinishedOrFailed(aiPrescreen) {
  const state = aiPrescreen || {};
  if (state.status === "RESULT_READY" || state.status === "PARTIAL_FAILED") return true;
  const results = state.results && typeof state.results === "object" ? Object.values(state.results) : [];
  return results.some((result) => result
      && (result.ai_status === "AI_COMPLETED"
      || result.ai_status === "AI_FAILED"
      || result.local_keyword_status === "KEYWORD_NOT_MATCHED"
      || result.local_keyword_status === "KEYWORD_RULE_INVALID"));
}

function groupCandidateProfiles(profiles, aiPrescreen) {
  const groups = GROUP_KEYS.reduce((result, key) => {
    result[key] = [];
    return result;
  }, {});
  const results = aiPrescreen && aiPrescreen.results ? aiPrescreen.results : {};
  profiles.forEach((profile, sourceIndex) => {
    const result = results[candidateIdentity(profile)] || results[profile && profile.session_candidate_key] || null;
    let group = "pending";
    if (result) {
      if (result.local_keyword_status === "KEYWORD_NOT_MATCHED") group = "not_recommended";
      else if (result.ai_status === "AI_FAILED") group = "failed";
      else if (result.ai_status === "AI_COMPLETED" && result.decision === "RECOMMEND_CONTACT") group = "recommended";
      else if (result.ai_status === "AI_COMPLETED" && result.decision === "CLEAR_MISMATCH") group = "not_recommended";
    }
    groups[group].push({ profile, result, sourceIndex });
  });
  GROUP_KEYS.forEach((key) => {
    groups[key].sort((left, right) => {
      const leftScore = aiMatchScore(left.result);
      const rightScore = aiMatchScore(right.result);
      if (leftScore !== null || rightScore !== null) return (rightScore ?? -1) - (leftScore ?? -1) || left.sourceIndex - right.sourceIndex;
      return left.sourceIndex - right.sourceIndex;
    });
  });
  return groups;
}

function preferredCandidateGroup(groups) {
  return GROUP_KEYS.find((key) => groups[key] && groups[key].length) || "pending";
}

function candidateGroupForId(groups, candidateId) {
  if (!candidateId) return "";
  return GROUP_KEYS.find((key) => groups[key]
    && groups[key].some((entry) => candidateIdentity(entry.profile) === candidateId)) || "";
}

function visibleCandidateEntries(candidateList, aiPrescreen) {
  const profiles = candidateList && Array.isArray(candidateList.profiles) ? candidateList.profiles : [];
  const groups = groupCandidateProfiles(profiles, aiPrescreen);
  const groupKey = GROUP_KEYS.includes(viewState.active_group) ? viewState.active_group : "pending";
  return { groups, groupKey, entries: groups[groupKey] || [] };
}

function synchronizeCandidateSelection(entries) {
  if (!entries.length) {
    viewState.selected_candidate_id = "";
    viewState.selected_candidate_index = -1;
    viewState.advantage_expanded = false;
    return;
  }
  const previousId = viewState.selected_candidate_id;
  const previousIndex = viewState.selected_candidate_index;
  const foundIndex = previousId ? entries.findIndex((entry) => candidateIdentity(entry.profile) === previousId) : -1;
  const nextIndex = foundIndex >= 0
    ? foundIndex
    : Math.min(Math.max(Number.isInteger(previousIndex) && previousIndex >= 0 ? previousIndex : 0, 0), entries.length - 1);
  const nextId = candidateIdentity(entries[nextIndex].profile);
  if (previousId && previousId !== nextId) viewState.advantage_expanded = false;
  viewState.selected_candidate_index = nextIndex;
  viewState.selected_candidate_id = nextId;
}

function renderCandidateGroupTabs(groups) {
  const buttons = {
    recommended: fields.groupRecommended,
    not_recommended: fields.groupNotRecommended,
    pending: fields.groupPending,
    failed: fields.groupFailed,
  };
  GROUP_KEYS.forEach((key) => {
    const button = buttons[key];
    if (!button) return;
    const count = groups[key].length;
    button.textContent = `${GROUP_LABELS[key]} ${count}`;
    button.disabled = count === 0;
    button.setAttribute("aria-selected", viewState.active_group === key ? "true" : "false");
    button.className = viewState.active_group === key ? "group-tab active" : "group-tab";
  });
}

function renderCandidateNavigation(count, totalCount, groupKey) {
  const hasCandidate = count > 0 && viewState.selected_candidate_index >= 0;
  const position = hasCandidate
    ? `${GROUP_LABELS[groupKey]} · 第 ${viewState.selected_candidate_index + 1} / ${count} 位 · 总计 ${totalCount} 位`
    : `${GROUP_LABELS[groupKey]} · 第 0 / 0 位 · 总计 ${totalCount} 位`;
  [fields.candidatePositionTop, fields.candidatePositionBottom].forEach((element) => setText(element, position));
  [fields.previousCandidateTop, fields.previousCandidateBottom].forEach((element) => {
    if (element) element.disabled = !hasCandidate || viewState.selected_candidate_index <= 0;
  });
  [fields.nextCandidateTop, fields.nextCandidateBottom].forEach((element) => {
    if (element) element.disabled = !hasCandidate || viewState.selected_candidate_index >= count - 1;
  });
}

function moveCandidate(delta) {
  const visible = visibleCandidateEntries(viewState.candidateList, viewState.aiPrescreen);
  synchronizeCandidateSelection(visible.entries);
  const nextIndex = viewState.selected_candidate_index + delta;
  if (nextIndex < 0 || nextIndex >= visible.entries.length) return;
  viewState.selected_candidate_index = nextIndex;
  viewState.selected_candidate_id = candidateIdentity(visible.entries[nextIndex].profile);
  viewState.selectionTouched = true;
  viewState.advantage_expanded = false;
  renderCandidateList(viewState.candidateList, viewState.candidateListSummary, viewState.aiPrescreen);
}

function switchCandidateGroup(groupKey) {
  if (!GROUP_KEYS.includes(groupKey)) return;
  const visible = visibleCandidateEntries(viewState.candidateList, viewState.aiPrescreen);
  if (!visible.groups[groupKey].length) return;
  const currentId = viewState.selected_candidate_id;
  viewState.active_group = groupKey;
  const currentIndex = visible.groups[groupKey].findIndex((entry) => candidateIdentity(entry.profile) === currentId);
  viewState.selected_candidate_index = currentIndex >= 0 ? currentIndex : 0;
  viewState.selected_candidate_id = candidateIdentity(visible.groups[groupKey][viewState.selected_candidate_index].profile);
  viewState.selectionTouched = true;
  viewState.advantage_expanded = false;
  renderCandidateList(viewState.candidateList, viewState.candidateListSummary, viewState.aiPrescreen);
}

function aiStatusText(result) {
  if (!result) return "正在等待筛选结果";
  if (result.local_keyword_status === "KEYWORD_NOT_MATCHED") return "未调用 AI（关键词规则未通过）";
  if (result.local_keyword_status === "KEYWORD_RULE_INVALID") return "关键词规则配置无效";
  if (result.local_keyword_status === "KEYWORDS_NOT_CONFIGURED") return "关键词未配置";
  if (result.ai_status === "NOT_SENT_TO_AI") return "未调用 AI（关键词门槛未通过）";
  if (result.ai_status === "AI_PENDING" || result.screening_state === "QUEUED") return "正在等待筛选结果";
  if (result.ai_status === "AI_INITIAL_REQUESTING" || result.screening_state === "INITIAL_REQUESTING") return "正在进行 AI 筛选";
  if (result.ai_status === "AI_CONTRACT_REPAIR") return "正在修复 AI 返回格式";
  if (result.ai_status === "AI_FAILED") return `AI 筛选失败：${BossUiTextZhCn.reasonText(result.reason || "AI_PRESCREEN_FAILED")}`;
  if (result.ai_status === "AI_COMPLETED") return result.result_origin === "CONTRACT_REPAIR" ? "AI 筛选成功（协议修复）" : "AI 筛选成功";
  return "尚未筛选";
}

function aiFailureStageText(result) {
  const stage = result && result.failure_stage;
  if (stage === "INITIAL_REQUEST") return "首次请求";
  if (stage === "INITIAL_RESPONSE") return "首次返回";
  if (stage === "CONTRACT_REPAIR") return "格式修复";
  if (result && typeof result.reason === "string" && result.reason.startsWith("AI_REPAIR_")) return "格式修复";
  if (result && typeof result.reason === "string" && result.reason.startsWith("AI_RESPONSE_")) return "首次返回";
  return "首次请求";
}

function aiTitleSuffix(result) {
  if (!result) return "尚未筛选";
  if (result.local_keyword_status === "KEYWORD_NOT_MATCHED") return "未达到关键词条件";
  if (result.local_keyword_status === "KEYWORD_RULE_INVALID" || result.local_keyword_status === "KEYWORDS_NOT_CONFIGURED") return "尚未筛选";
  if (result.ai_status === "AI_FAILED") return "处理失败";
  if (result.ai_status === "AI_COMPLETED") return BossUiTextZhCn.decisionText(result.decision);
  return "尚未筛选";
}

function aiMatchScore(result) {
  const score = result && result.match_score;
  return Number.isInteger(score) && score >= 0 && score <= 100 ? score : null;
}

function aiScoreTier(score) {
  if (score === null) return "";
  if (score >= 90) return "强匹配";
  if (score >= 75) return "较高匹配";
  if (score >= 60) return "中等匹配";
  if (score >= 40) return "低优先级";
  return "证据较弱";
}

function aiReasonSummary(result, profile) {
  if (!result) {
    return {
      className: "pending",
      title: "尚未筛选",
      tags: ["等待关键词与 AI 筛选"],
      reason: "完成关键词筛选和 AI 筛选后显示判断依据。",
    };
  }
  if (result.local_keyword_status === "KEYWORD_NOT_MATCHED") {
    return {
      className: "keyword-gate",
      title: "未达到关键词筛选条件",
      tags: [`命中 ${Number(result.keyword_match_count || 0)} / ${Number(result.keyword_total_count || 0)}`, `规则：${keywordRuleText(result.keyword_match_rule)}`],
      reason: humanizedReason(result, profile),
    };
  }
  if (result.local_keyword_status === "KEYWORD_RULE_INVALID") {
    return {
      className: "pending",
      title: "筛选规则无效",
      tags: ["需要调整关键词规则"],
      reason: result.reason || "当前关键词规则配置无效，未进入 AI 筛选。",
    };
  }
  if (result.ai_status === "AI_FAILED") {
    return {
      className: "failed",
      title: "处理失败",
      tags: ["AI 筛选未完成"],
      reason: `本候选人的 AI 筛选未完成：${BossUiTextZhCn.reasonText(result.reason || "AI_PRESCREEN_FAILED")}`,
    };
  }
  if (result.ai_status === "AI_COMPLETED") {
    const recommended = result.decision === "RECOMMEND_CONTACT";
    const score = aiMatchScore(result);
    return {
      className: recommended ? "recommended" : "not-recommended",
      title: score === null ? (recommended ? "符合要求" : "不符合要求") : `${recommended ? "推荐沟通" : "不推荐沟通"} · ${score} 分 · ${aiScoreTier(score)}`,
      tags: Array.isArray(result.reason_tags) && result.reason_tags.length ? result.reason_tags.slice(0, 3) : [recommended ? "建议继续沟通" : "存在明确冲突"],
      reason: humanizedReason(result, profile),
    };
  }
  return {
    className: "pending",
    title: "尚未筛选",
    tags: ["等待 AI 筛选"],
    reason: "本候选人尚未完成 AI 筛选。",
  };
}

function appendFeedbackGroup(parent, title, items, className) {
  const values = feedbackItems(items);
  if (!values.length) return;
  const group = document.createElement("section");
  group.className = `feedback-group ${className}`;
  const heading = document.createElement("h4");
  heading.textContent = title;
  group.appendChild(heading);
  const list = document.createElement("ul");
  list.className = "feedback-list";
  values.forEach((value) => {
    const item = document.createElement("li");
    item.textContent = value;
    list.appendChild(item);
  });
  group.appendChild(list);
  parent.appendChild(group);
}

function appendAiReasonSummary(card, result, profile) {
  const summary = aiReasonSummary(result, profile);
  const container = document.createElement("div");
  container.className = `ai-reason-summary ${summary.className}`;
  const title = document.createElement("strong");
  title.textContent = summary.title;
  container.appendChild(title);
  const score = aiMatchScore(result);
  if (score !== null) {
    const scoreRow = document.createElement("div");
    scoreRow.className = "ai-score-row";
    const scoreLabel = document.createElement("span");
    scoreLabel.textContent = "AI 岗位匹配评分";
    const scoreValue = document.createElement("strong");
    scoreValue.className = `ai-score-value score-${score >= 75 ? "high" : (score >= 60 ? "medium" : "low")}`;
    scoreValue.textContent = `${score} / 100`;
    scoreRow.appendChild(scoreLabel);
    scoreRow.appendChild(scoreValue);
    container.appendChild(scoreRow);
  }
  const tags = document.createElement("div");
  tags.className = "reason-tags";
  summary.tags.slice(0, 3).forEach((tag) => {
    const chip = document.createElement("span");
    chip.className = "reason-tag";
    chip.textContent = String(tag);
    tags.appendChild(chip);
  });
  container.appendChild(tags);
  const reasonHeading = document.createElement("h4");
  reasonHeading.className = "feedback-heading";
  reasonHeading.textContent = "综合判断";
  container.appendChild(reasonHeading);
  const reason = document.createElement("p");
  reason.className = "ai-reason-text";
  reason.textContent = summary.reason;
  container.appendChild(reason);
  const groups = feedbackEvidenceGroups(result, profile);
  if (result && result.local_keyword_status === "KEYWORD_NOT_MATCHED") {
    appendFeedbackGroup(container, "已命中", groups.match, "feedback-match");
    appendFeedbackGroup(container, "资料中未明确体现", groups.missing, "feedback-missing");
    appendFeedbackGroup(container, "具体依据", groups.other, "feedback-other");
  } else {
    appendFeedbackGroup(container, "主要匹配点", groups.match, "feedback-match");
    appendFeedbackGroup(container, "主要不匹配点", groups.mismatch, "feedback-mismatch");
    appendFeedbackGroup(container, "候选人现有优势", groups.strengths, "feedback-strengths");
    appendFeedbackGroup(container, "资料中未明确体现", groups.missing, "feedback-missing");
    appendFeedbackGroup(container, "具体依据", groups.other, "feedback-other");
  }
  if (result && result.ai_status === "AI_COMPLETED") {
    appendFeedbackGroup(container, "建议沟通方向", result.communication_directions, "feedback-communication");
    appendFeedbackGroup(container, "着重确认点", result.confirmation_points, "feedback-confirmation");
  }
  card.appendChild(container);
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
  const detailTitle = result && result.local_keyword_status === "KEYWORD_NOT_MATCHED"
    ? "关键词筛选详情"
    : "关键词与 AI 筛选";
  summary.textContent = `${detailTitle} · ${decision} · 展开`;
  details.appendChild(summary);
  const content = document.createElement("div");
  content.className = "candidate-ai-detail-content";
  const keywordMatchCount = result && Number.isFinite(Number(result.keyword_match_count)) ? Number(result.keyword_match_count) : 0;
  const keywordTotalCount = result && Number.isFinite(Number(result.keyword_total_count)) ? Number(result.keyword_total_count) : 0;
  const fields = [
    ["关键词状态", { value: result ? (result.local_keyword_status || "未执行") : "尚未执行", state: "PRESENT" }],
    ["关键词命中", { value: result ? `${keywordMatchCount} / ${keywordTotalCount}` : "未执行", state: "PRESENT" }],
    ["已命中", { value: result && Array.isArray(result.matched_keywords) && result.matched_keywords.length ? result.matched_keywords : ["无"], state: "PRESENT" }],
    ["未命中", { value: result && Array.isArray(result.unmatched_keywords) && result.unmatched_keywords.length ? result.unmatched_keywords : ["无"], state: "PRESENT" }],
    ["命中规则", { value: result ? keywordRuleText(result.keyword_match_rule) : "未执行", state: "PRESENT" }],
    ["AI 状态", { value: aiStatusText(result), state: "PRESENT" }],
    ["AI 决策", { value: result && result.decision ? BossUiTextZhCn.decisionText(result.decision) : "未执行", state: "PRESENT" }],
    ["岗位匹配评分", { value: aiMatchScore(result) === null ? "未执行" : `${aiMatchScore(result)} / 100`, state: "PRESENT" }],
    ["判断理由", { value: result && result.ai_status === "AI_FAILED" ? BossUiTextZhCn.reasonText(result.reason || "AI_PRESCREEN_FAILED") : (result && result.reason ? result.reason : "未执行"), state: "PRESENT" }],
    ["理由标签", { value: result && Array.isArray(result.reason_tags) && result.reason_tags.length ? result.reason_tags : ["无"], state: "PRESENT" }],
    ["证据", { value: result && Array.isArray(result.evidence) && result.evidence.length ? result.evidence : ["无"], state: "PRESENT" }],
    ["建议沟通方向", { value: result && Array.isArray(result.communication_directions) && result.communication_directions.length ? result.communication_directions : ["无"], state: "PRESENT" }],
    ["着重确认点", { value: result && Array.isArray(result.confirmation_points) && result.confirmation_points.length ? result.confirmation_points : ["无"], state: "PRESENT" }],
  ];
  if (result && result.ai_status === "AI_FAILED") {
    fields.push(
      ["失败阶段", { value: aiFailureStageText(result), state: "PRESENT" }],
      ["原因代码", { value: String(result.reason || "AI_PRESCREEN_FAILED").slice(0, 80), state: "PRESENT" }],
    );
  }
  appendFieldGrid(content, fields);
  details.appendChild(content);
  section.appendChild(details);
  card.appendChild(section);
}

async function locateCurrentCandidate(profile, feedbackElement, button) {
  if (!profile || !profile.session_candidate_key) {
    if (feedbackElement) {
      feedbackElement.className = "candidate-locate-feedback error";
      setText(feedbackElement, "暂无法定位：缺少当前会话候选人标识");
    }
    return;
  }
  if (button) button.disabled = true;
  if (feedbackElement) {
    feedbackElement.className = "candidate-locate-feedback";
    setText(feedbackElement, "正在当前 BOSS 列表中查找…");
  }
  const response = await send("LOCATE_CANDIDATE_CARD", { session_candidate_key: profile.session_candidate_key });
  if (button) button.disabled = false;
  if (response && response.ok) {
    if (feedbackElement) setText(feedbackElement, "已定位并高亮当前候选人");
    return;
  }
  if (feedbackElement) {
    feedbackElement.className = "candidate-locate-feedback error";
    setText(feedbackElement, responseErrorText(response, "当前列表未找到该候选人"));
  }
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
    ["当前列表根", counts.candidate_list_root_count || counts.recommend_list_root_count],
    ["列表容器数", counts.candidate_list_container_count],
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
    : { loaded_candidate_count: 0, profiles: [], reason_code: "NOT_READ", status: "NOT_READ", anonymous_counts: {} };
  const profiles = Array.isArray(list.profiles) ? list.profiles : [];
  viewState.candidateList = list;
  const statusSource = summary || list;
  viewState.candidateListSummary = statusSource;
  const sessionTotal = Number(statusSource.session_total_count || list.session_total_count || list.loaded_candidate_count || profiles.length || 0);
  setText(fields.candidateListStatus, BossUiTextZhCn.candidateListStatus(statusSource));
  const issueCount = profiles.reduce((total, profile) => total + profileIssueCount(profile), 0);
  setText(fields.candidateCollectionSummary, `已收集 ${sessionTotal} 位 · 本次新增 ${Number(statusSource.new_candidate_count || list.new_candidate_count || 0)} · 更新 ${Number(statusSource.updated_candidate_count || list.updated_candidate_count || 0)} · 缺失/截断 ${issueCount}`);
  fields.clearCandidateListCards.disabled = viewState.aiPrescreenInFlight || viewState.listReadInFlight || profiles.length === 0;
  const groups = groupCandidateProfiles(profiles, aiPrescreen);
  const isGrouped = aiHasFinishedOrFailed(aiPrescreen);
  viewState.rendered_ai_grouped = isGrouped;
  if (!isGrouped && !viewState.selectionTouched && !viewState.autoSelectedAiResult) {
    viewState.active_group = "pending";
  }
  if (isGrouped) {
    const preservedGroup = candidateGroupForId(groups, viewState.selected_candidate_id);
    if (preservedGroup && preservedGroup !== viewState.active_group) viewState.active_group = preservedGroup;
    else if (!groups[viewState.active_group] || !groups[viewState.active_group].length) viewState.active_group = preservedGroup || preferredCandidateGroup(groups);
  } else if (!groups[viewState.active_group] || !groups[viewState.active_group].length) {
    viewState.active_group = preferredCandidateGroup(groups);
  }
  const entries = groups[viewState.active_group] || [];
  synchronizeCandidateSelection(entries);
  renderCandidateGroupTabs(groups);
  renderCandidateNavigation(entries.length, profiles.length, viewState.active_group);
  fields.candidateCards.textContent = "";
  if (list.status === "FAILED" || list.status === "EMPTY_LIST" || list.status === "READING" || !profiles.length) {
    renderCandidateDiagnostics(list);
    if (!profiles.length || list.status === "EMPTY_LIST") return;
  }
  const entry = entries[viewState.selected_candidate_index];
  const profile = entry && entry.profile;
  if (!profile) return;
  const aiResult = entry.result || aiResultForProfile(aiPrescreen, profile);
  const reasonSummary = aiReasonSummary(aiResult, profile);
  const card = document.createElement("article");
  card.className = `candidate-card-summary status-${reasonSummary.className}`;
  const cardHeader = document.createElement("div");
  cardHeader.className = "candidate-card-header";
  const title = document.createElement("h3");
  const localName = fieldText(profile.display_name);
  title.textContent = `${localName === "未读取" ? "候选人" : localName} · ${aiTitleSuffix(aiResult)}`;
  cardHeader.appendChild(title);
  const locateButton = document.createElement("button");
  locateButton.type = "button";
  locateButton.className = "candidate-locate-button secondary";
  locateButton.textContent = "在当前 BOSS 列表中定位";
  locateButton.disabled = !profile.session_candidate_key;
  cardHeader.appendChild(locateButton);
  card.appendChild(cardHeader);
  const locateFeedback = document.createElement("p");
  locateFeedback.className = "candidate-locate-feedback";
  locateButton.addEventListener("click", () => locateCurrentCandidate(profile, locateFeedback, locateButton));
  card.appendChild(locateFeedback);
  appendAiReasonSummary(card, aiResult, profile);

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

function screeningReadiness(settings) {
  const normalized = BossExtensionSettingsSchema.normalizeSettings(settings || {});
  const keywordRule = BossExtensionSettingsSchema.keywordRuleValidation(normalized);
  return {
    hasKeywords: normalized.screening_policy.expected_title_keywords.length > 0,
    hasRequirements: normalized.job_profile.must_have.length > 0,
    keywordRuleValid: keywordRule.ok,
    keywordRuleError: keywordRule.message,
  };
}

function aiProviderName(provider) {
  return String(provider && (provider.provider || provider.provider_name) || "AI 服务");
}

function selectedAiProviderId() {
  return fields.aiProviderSelect && fields.aiProviderSelect.value
    ? fields.aiProviderSelect.value
    : (viewState.aiProvider && viewState.aiProvider.provider_id) || "deepseek";
}

function providerStateForId(providerId) {
  const id = String(providerId || "");
  return (Array.isArray(viewState.aiProviders) ? viewState.aiProviders : []).find((item) => item && item.provider_id === id)
    || (viewState.aiProvider && viewState.aiProvider.provider_id === id ? viewState.aiProvider : null)
    || (globalThis.BossProviderCatalog ? globalThis.BossProviderCatalog.normalizeProviderConfig({ provider_id: id }) : { provider_id: id });
}

function populateAiProviderForm(provider, force = false) {
  if (!provider || (!force && viewState.aiProviderFormDirty)) return;
  if (fields.aiProviderSelect) fields.aiProviderSelect.value = provider.provider_id || "deepseek";
  if (fields.aiEndpoint) fields.aiEndpoint.value = provider.endpoint || "";
  if (fields.aiModel) fields.aiModel.value = provider.model || provider.model_identifier || "";
  const storageMode = provider.storage_mode === "SESSION" ? "SESSION" : "DEVICE";
  if (fields.deepseekStorageModeSelect) fields.deepseekStorageModeSelect.value = storageMode;
}

function renderDeepSeekProvider(provider, providers = null) {
  const state = provider || {};
  const configured = state.configured === true;
  viewState.deepseekProvider = state;
  viewState.aiProvider = state;
  if (Array.isArray(providers)) viewState.aiProviders = providers;
  populateAiProviderForm(state);
  const providerName = aiProviderName(state);
  const storageMode = state.storage_mode === "SESSION" ? "SESSION" : (state.storage_mode === "DEVICE" ? "DEVICE" : "");
  if (storageMode && fields.deepseekStorageModeSelect) fields.deepseekStorageModeSelect.value = storageMode;
  if (fields.clearDeepseekApiKey) fields.clearDeepseekApiKey.disabled = !configured || viewState.aiPrescreenInFlight;
  if (fields.deepseekMissingBanner) fields.deepseekMissingBanner.hidden = configured;
  if (fields.deepseekProviderIndicator) {
    const statusText = configured ? `${providerName} 已配置` : `${providerName} 未配置`;
    fields.deepseekProviderIndicator.className = `provider-status-indicator ${configured ? "configured" : "unconfigured"}`;
    setText(fields.deepseekProviderIndicator, configured ? "✓" : "×");
    fields.deepseekProviderIndicator.setAttribute("aria-label", statusText);
    fields.deepseekProviderIndicator.setAttribute("title", statusText);
  }
  if (fields.deepseekProviderStatus) {
    if (!configured) setText(fields.deepseekProviderStatus, state.provider_id && state.provider_id !== "deepseek" ? `${providerName} 未配置` : "未配置");
    else {
      const modeText = state.storage_mode === "SESSION" ? "仅本次浏览器会话" : "本设备";
      setText(fields.deepseekProviderStatus, state.provider_id && state.provider_id !== "deepseek" ? `${providerName} 已配置 · 保存方式：${modeText}` : `已配置 · 保存方式：${modeText}`);
    }
  }
  if (fields.aiProviderUrlHint) {
    setText(fields.aiProviderUrlHint, state.provider_id === (globalThis.BossProviderCatalog && globalThis.BossProviderCatalog.CUSTOM_PROVIDER_ID)
      ? "自定义服务必须使用 HTTPS；首次保存新域名时会请求浏览器授权。"
      : "可修改为该服务商提供的 HTTPS OpenAI-compatible Chat Completions 地址；模型名也可按账户支持情况调整。");
  }
  if (fields.openDeepseekKeyTutorial) {
    fields.openDeepseekKeyTutorial.hidden = state.provider_id !== "deepseek";
  }
}

function renderAiProgress(aiPrescreen) {
  const progress = aiPrescreen && aiPrescreen.progress ? aiPrescreen.progress : viewState.aiProgress;
  if (!progress || !progress.run_status || progress.run_status === "NOT_RUN") {
    setText(fields.aiProgressStatus, "");
    return;
  }
  if (progress.run_status === "RUNNING") {
    const skipped = Number(progress.keyword_skipped_count || 0);
    const skippedText = skipped ? ` · 关键词未达标 ${skipped}` : "";
    setText(fields.aiProgressStatus, `筛选进度：已完成 ${Number(progress.completed_count || 0)} / ${Number(progress.total_count || 0)} · 处理中 ${Number(progress.in_flight_count || 0)} · 排队 ${Number(progress.queued_count || 0)}${skippedText}`);
    return;
  }
  if (progress.run_status === "CANCELLED") {
    setText(fields.aiProgressStatus, "本次筛选已取消。");
    return;
  }
  setText(fields.aiProgressStatus, `筛选进度：已完成 ${Number(progress.completed_count || 0)} / ${Number(progress.total_count || 0)} · 失败 ${Number(progress.failed_count || 0)} · 关键词未达标 ${Number(progress.keyword_skipped_count || 0)}`);
}

function renderAiPrescreen(aiPrescreen, candidateList, settings) {
  const state = aiPrescreen || defaultAiPrescreen();
  viewState.aiPrescreen = state;
  if (state.progress && state.progress.run_status) {
    viewState.aiProgress = state.progress;
    viewState.aiRunId = state.progress.run_id || viewState.aiRunId;
    viewState.aiPrescreenInFlight = state.progress.run_status === "RUNNING";
  }
  const profiles = candidateList && Array.isArray(candidateList.profiles) ? candidateList.profiles : [];
  const readiness = screeningReadiness(settings);
  const providerConfigured = viewState.aiProvider && viewState.aiProvider.configured === true;
  const providerName = aiProviderName(viewState.aiProvider);
  const statusText = state.status === "RUNNING"
    ? "正在执行 AI 筛选。"
    : (state.status === "RESULT_READY" || state.status === "PARTIAL_FAILED"
      ? "AI 筛选已完成。"
      : (state.status === "FAILED" && aiHasFinishedOrFailed(state) ? "AI 筛选已结束，部分候选人处理失败。" : "尚未执行 AI 筛选。"));
  const keywordText = state.status === "RUNNING"
    ? statusText
    : (state.status === "RESULT_READY" || state.status === "PARTIAL_FAILED" || aiHasFinishedOrFailed(state)
      ? statusText
      : (providerConfigured ? "尚未执行 AI 筛选。" : `请在配置中保存 ${providerName} API Key。`));
  setText(fields.keywordAiStatus, keywordText);
  const hint = viewState.aiPrescreenInFlight
    ? "AI 筛选进行中，请等待本次处理完成。"
    : (!profiles.length
      ? "请先读取候选人列表。"
      : (!readiness.hasKeywords
        ? "请先填写目标关键词。"
        : (!readiness.hasRequirements
          ? "请先填写岗位要求。"
          : (!readiness.keywordRuleValid
            ? readiness.keywordRuleError
            : (!providerConfigured ? `请先在配置中保存 ${providerName} API Key。` : `达到“${keywordRuleText(BossExtensionSettingsSchema.normalizeSettings(settings || {}).screening_policy.keyword_match_rule)}”的候选人将进入 AI 筛选。`)))));
  setText(fields.aiActionHint, hint);
  renderAiProgress(state);
  if (fields.startScreening) fields.startScreening.textContent = viewState.aiPrescreenInFlight ? "筛选进行中…" : "AI 筛选";
  fields.startScreening.disabled = viewState.aiPrescreenInFlight || profiles.length === 0 || !readiness.hasKeywords || !readiness.hasRequirements || !readiness.keywordRuleValid || !providerConfigured;
  fields.readCurrentCandidateListCards.disabled = viewState.aiPrescreenInFlight || viewState.listReadInFlight;
  fields.clearCandidateListCards.disabled = viewState.listReadInFlight || profiles.length === 0;
}

function openDeepseekConfig() {
  if (fields.configDetails) fields.configDetails.open = true;
  if (fields.deepseekConfigDetails) fields.deepseekConfigDetails.open = true;
  if (fields.deepseekApiKey && typeof fields.deepseekApiKey.focus === "function") fields.deepseekApiKey.focus();
}

function closeUnsavedJobProfileDialog() {
  if (fields.unsavedJobProfileDialog && typeof fields.unsavedJobProfileDialog.close === "function" && fields.unsavedJobProfileDialog.open) {
    fields.unsavedJobProfileDialog.close();
  }
}

function restoreJobProfileSelection(clearPending = true) {
  if (fields.jobProfileSelect) fields.jobProfileSelect.value = viewState.active_job_profile_key || "";
  if (clearPending) viewState.pending_job_profile_key = "";
}

function startNewJobProfile() {
  viewState.active_job_profile_key = "";
  viewState.active_job_storage_mode = "";
  viewState.rendering_settings = true;
  const blank = BossExtensionSettingsSchema.normalizeSettings();
  fields.jobProfileName.value = "";
  fields.persistJobProfile.checked = true;
  fields.jobTitle.value = blank.job_profile.title || "";
  fields.locations.value = blank.screening_policy.locations.join(", ");
  fields.titleKeywords.value = blank.screening_policy.expected_title_keywords.join(", ");
  fields.keywordMatchRule.value = blank.screening_policy.keyword_match_rule;
  fields.mustHave.value = blank.job_profile.must_have.join("\n");
  renderKeywordRuleHint(blank);
  viewState.rendering_settings = false;
  clearJobRequirementsDraft();
  captureJobProfileBaseline();
  if (fields.deleteJobProfile) fields.deleteJobProfile.disabled = true;
  if (fields.jobProfileSelect) fields.jobProfileSelect.value = "";
  showActionFeedback("info", "已新建空白岗位配置，填写后保存即可。");
}

async function applyJobProfileSelection(profileKey) {
  const key = String(profileKey || "").trim();
  if (!key) {
    closeUnsavedJobProfileDialog();
    startNewJobProfile();
    return;
  }
  clearJobRequirementsDraft();
  const response = await send("SELECT_JOB_PROFILE", { profile_key: key });
  closeUnsavedJobProfileDialog();
  if (response && response.ok) {
    viewState.job_profile_dirty = false;
    viewState.pending_job_profile_key = "";
    showActionFeedback("success", "已切换当前岗位配置。");
    await refresh();
    return response;
  }
  restoreJobProfileSelection();
  showActionFeedback("error", responseErrorText(response, "岗位配置切换失败。"));
  return response;
}

function requestJobProfileSwitch(profileKey) {
  const key = String(profileKey || "").trim();
  if (key === viewState.active_job_profile_key && !viewState.job_profile_dirty) return;
  if (!viewState.job_profile_dirty) {
    void applyJobProfileSelection(key);
    return;
  }
  viewState.pending_job_profile_key = key;
  restoreJobProfileSelection(false);
  if (fields.unsavedJobProfileDialog && typeof fields.unsavedJobProfileDialog.showModal === "function") {
    fields.unsavedJobProfileDialog.showModal();
    return;
  }
  const confirmFn = typeof window !== "undefined" && typeof window.confirm === "function" ? window.confirm.bind(window) : null;
  if (confirmFn && confirmFn("当前岗位有未保存修改，确定保存后切换吗？")) void saveSettings({ switchAfterKey: key });
}

async function handleJobProfileSelectionChange() {
  requestJobProfileSwitch(fields.jobProfileSelect ? fields.jobProfileSelect.value : "");
}

async function deleteCurrentJobProfile() {
  const key = viewState.active_job_profile_key;
  if (!key) return;
  const profile = viewState.job_profiles.find((item) => item.profile_key === key);
  const confirmFn = typeof window !== "undefined" && typeof window.confirm === "function" ? window.confirm.bind(window) : null;
  if (confirmFn && !confirmFn(`确定删除岗位配置“${profile ? profile.name : "当前岗位"}”吗？`)) return;
  clearJobRequirementsDraft();
  const response = await send("DELETE_JOB_PROFILE", { profile_key: key });
  if (response && response.ok) {
    viewState.job_profile_dirty = false;
    showActionFeedback("success", "岗位配置已删除。");
    await refresh();
  } else {
    showActionFeedback("error", responseErrorText(response, "岗位配置删除失败。"));
  }
}

async function optimizeJobRequirements() {
  const source = String(fields.mustHave.value || "").trim();
  const jobTitle = String(fields.jobTitle.value || "").trim();
  const targetKeywords = settingList(fields.titleKeywords.value);
  if (!source && !jobTitle && !targetKeywords.length) {
    showActionFeedback("error", "请先填写岗位名称、目标关键词或岗位要求，再使用 AI 优化。");
    if (fields.jobRequirementsFeedback) setText(fields.jobRequirementsFeedback, "岗位名称、目标关键词和岗位要求都为空，暂时无法生成草稿。");
    return;
  }
  fields.optimizeJobRequirements.disabled = true;
  if (fields.jobRequirementsFeedback) setText(fields.jobRequirementsFeedback, "正在生成可编辑草稿…");
  const response = await send("OPTIMIZE_JOB_REQUIREMENTS", {
    requirements: source,
    job_title: jobTitle,
    target_keywords: targetKeywords,
  });
  fields.optimizeJobRequirements.disabled = false;
  if (response && response.ok && response.optimized_requirements) {
    if (fields.jobRequirementsDraft) fields.jobRequirementsDraft.value = response.optimized_requirements;
    if (fields.jobRequirementsDraftPanel) fields.jobRequirementsDraftPanel.hidden = false;
    if (fields.jobRequirementsFeedback) setText(fields.jobRequirementsFeedback, "已生成可编辑草稿，请确认内容后再保存。");
    showActionFeedback("success", "岗位要求优化草稿已生成，原要求未改变。");
  } else {
    const message = responseErrorText(response, "岗位要求优化失败。");
    if (fields.jobRequirementsFeedback) setText(fields.jobRequirementsFeedback, message);
    showActionFeedback("error", message);
  }
  return response;
}

function clearJobRequirementsDraft() {
  if (fields.jobRequirementsDraft) fields.jobRequirementsDraft.value = "";
  if (fields.jobRequirementsDraftPanel) fields.jobRequirementsDraftPanel.hidden = true;
}

function applyJobRequirementsDraft() {
  const draft = String(fields.jobRequirementsDraft && fields.jobRequirementsDraft.value || "").trim();
  if (!draft) {
    showActionFeedback("error", "草稿为空，暂时无法采用。");
    if (fields.jobRequirementsFeedback) setText(fields.jobRequirementsFeedback, "草稿为空，请先编辑后再采用。");
    return;
  }
  fields.mustHave.value = draft;
  markJobProfileDirty();
  clearJobRequirementsDraft();
  if (fields.jobRequirementsFeedback) setText(fields.jobRequirementsFeedback, "已采用 AI 草稿，请确认岗位要求后保存。");
  showActionFeedback("success", "已采用 AI 草稿，请保存岗位配置。");
}

function discardJobRequirementsDraft() {
  clearJobRequirementsDraft();
  if (fields.jobRequirementsFeedback) setText(fields.jobRequirementsFeedback, "已放弃 AI 草稿，原岗位要求未改变。");
  showActionFeedback("info", "已放弃 AI 草稿。");
}

async function openDeepseekKeyTutorial() {
  const response = await send("OPEN_DEEPSEEK_KEY_TUTORIAL");
  if (response && !response.ok && response.error_code) {
    setText(fields.keywordAiStatus, BossUiTextZhCn.reasonText(response.error_code));
  }
}

function renderStatus(payload) {
  const candidateList = payload.candidate_list || null;
  const summary = payload.candidate_list_summary || {};
  const aiPrescreen = payload.ai_prescreen || defaultAiPrescreen();
  const aiProvider = payload.ai_provider || payload.deepseek_provider || {};
  const aiProviders = Array.isArray(payload.ai_providers) ? payload.ai_providers : [];
  const settings = payload.settings || {};
  viewState.candidateList = candidateList;
  viewState.settings = settings;
  renderJobProfiles(payload.job_profiles || [], payload.active_job_profile_key, payload.active_job_storage_mode);
  renderSettings(settings);
  renderDeepSeekProvider(aiProvider, aiProviders);
  renderAiPrescreen(aiPrescreen, candidateList, settings);
  renderCandidateList(candidateList, summary, aiPrescreen);
}

async function refresh() {
  viewState.latestStatusRequestSeq += 1;
  const seq = viewState.latestStatusRequestSeq;
  const response = await send("GET_STATUS");
  if (seq !== viewState.latestStatusRequestSeq) return response;
  if (response && response.ok) renderStatus(response);
  return response;
}

async function saveSettings(options = {}) {
  fields.saveSettings.disabled = true;
  const response = await send("SAVE_SETTINGS", {
    settings: settingsFromForm(),
    profile_key: viewState.active_job_profile_key || "",
    profile_name: fields.jobProfileName ? fields.jobProfileName.value : "",
    persist_local: !fields.persistJobProfile || fields.persistJobProfile.checked !== false,
  });
  fields.saveSettings.disabled = false;
  if (response && response.ok) {
    viewState.job_profile_dirty = false;
    clearJobRequirementsDraft();
    showActionFeedback("success", "岗位配置已保存，当前岗位已更新。");
    await refresh();
    if (Object.prototype.hasOwnProperty.call(options, "switchAfterKey")) {
      await applyJobProfileSelection(options.switchAfterKey);
    }
    return response;
  }
  showActionFeedback("error", responseErrorText(response, "岗位配置保存失败。"));
  return response;
}

function permissionCall(method, details) {
  if (!chrome.permissions || typeof chrome.permissions[method] !== "function") return Promise.resolve(false);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value === true);
    };
    try {
      const result = chrome.permissions[method](details, finish);
      if (result && typeof result.then === "function") result.then(finish).catch(() => finish(false));
    } catch (_error) {
      finish(false);
    }
  });
}

async function ensureAiProviderOriginPermission(providerId, endpoint) {
  const catalog = globalThis.BossProviderCatalog;
  if (!catalog) return true;
  const preset = catalog.providerPreset(providerId);
  if (preset && preset.required_host && catalog.originPattern(preset.endpoint) === catalog.originPattern(endpoint)) return true;
  const origin = catalog.originPattern(endpoint);
  if (!origin) return false;
  if (await permissionCall("contains", { origins: [origin] })) return true;
  return permissionCall("request", { origins: [origin] });
}

async function saveDeepSeekApiKey() {
  fields.saveDeepseekApiKey.disabled = true;
  const providerId = selectedAiProviderId();
  const providerDefaults = providerStateForId(providerId);
  const endpoint = fields.aiEndpoint && fields.aiEndpoint.value ? fields.aiEndpoint.value : (providerDefaults.endpoint || "");
  const model = fields.aiModel && fields.aiModel.value ? fields.aiModel.value : (providerDefaults.model || providerDefaults.model_identifier || "");
  const allowed = await ensureAiProviderOriginPermission(providerId, endpoint);
  if (!allowed) {
    fields.saveDeepseekApiKey.disabled = false;
    showActionFeedback("error", "未获得该 AI 服务域名权限，配置未保存。");
    return { ok: false, error_code: "AI_PROVIDER_ORIGIN_PERMISSION_REQUIRED" };
  }
  const type = providerId === "deepseek" ? "SAVE_DEEPSEEK_API_KEY" : "SAVE_AI_PROVIDER_CONFIG";
  const response = await send(type, {
    provider_id: providerId,
    endpoint,
    model,
    api_key: fields.deepseekApiKey.value,
    storage_mode: selectedDeepSeekStorageMode(),
  });
  if (response && response.ok) fields.deepseekApiKey.value = "";
  fields.saveDeepseekApiKey.disabled = false;
  const provider = response && (response.ai_provider || response.deepseek_provider);
  if (provider) renderDeepSeekProvider(provider, response.ai_providers);
  if (response && response.ok) {
    viewState.aiProviderFormDirty = false;
    showActionFeedback("success", `${aiProviderName(provider || { provider: providerId })} 配置成功。`);
    await refresh();
  } else {
    showActionFeedback("error", responseErrorText(response, "AI 服务配置保存失败。"));
  }
  return response;
}

async function clearDeepSeekApiKey() {
  fields.clearDeepseekApiKey.disabled = true;
  fields.deepseekApiKey.value = "";
  const providerId = selectedAiProviderId();
  const type = providerId === "deepseek" ? "CLEAR_DEEPSEEK_API_KEY" : "CLEAR_AI_PROVIDER_CONFIG";
  const response = await send(type, { provider_id: providerId });
  fields.clearDeepseekApiKey.disabled = false;
  const provider = response && (response.ai_provider || response.deepseek_provider);
  if (provider) renderDeepSeekProvider(provider, response.ai_providers);
  if (response && response.ok) {
    showActionFeedback("success", `${aiProviderName(provider || { provider: providerId })} Key 已清除。`);
    await refresh();
  } else {
    showActionFeedback("error", responseErrorText(response, "AI 服务 Key 清除失败。"));
  }
  return response;
}

function selectedDeepSeekStorageMode() {
  return fields.deepseekStorageModeSelect && fields.deepseekStorageModeSelect.value === "SESSION" ? "SESSION" : "DEVICE";
}

function markAiProviderFormDirty() {
  if (viewState.rendering_settings) return;
  viewState.aiProviderFormDirty = true;
}

async function handleAiProviderSelectionChange() {
  const providerId = selectedAiProviderId();
  const selectionSeq = ++viewState.latestAiProviderSelectionSeq;
  const provider = providerStateForId(providerId);
  if (!provider || provider.configured !== true) {
    viewState.aiProviderFormDirty = false;
    viewState.aiProvider = provider;
    viewState.deepseekProvider = provider;
    populateAiProviderForm(provider, true);
    renderDeepSeekProvider(provider, viewState.aiProviders);
    showActionFeedback("info", `${aiProviderName(provider)} 尚未配置，请输入 API Key 后保存。`);
    return { ok: true, ai_provider: provider };
  }

  const response = await send("SELECT_AI_PROVIDER", { provider_id: providerId });
  if (selectionSeq !== viewState.latestAiProviderSelectionSeq || selectedAiProviderId() !== providerId) return response;
  if (response && response.ok && response.ai_provider) {
    viewState.aiProviderFormDirty = false;
    renderDeepSeekProvider(response.ai_provider, response.ai_providers);
    showActionFeedback("success", `已切换到 ${aiProviderName(response.ai_provider)}。`);
    await refresh();
  } else {
    await refresh();
    showActionFeedback("error", responseErrorText(response, `${aiProviderName(provider)} 切换失败。`));
  }
  return response;
}

async function changeDeepSeekStorageMode() {
  const providerConfigured = viewState.aiProvider && viewState.aiProvider.configured === true;
  const providerId = selectedAiProviderId();
  if (!providerConfigured) {
    showActionFeedback("info", `请先保存 ${aiProviderName(viewState.aiProvider)} API Key，再切换保存方式。`);
    return;
  }
  const type = providerId === "deepseek" ? "SET_DEEPSEEK_KEY_STORAGE_MODE" : "SET_AI_PROVIDER_STORAGE_MODE";
  const response = await send(type, { provider_id: providerId, storage_mode: selectedDeepSeekStorageMode() });
  const provider = response && (response.ai_provider || response.deepseek_provider);
  if (provider) renderDeepSeekProvider(provider, response.ai_providers);
  if (response && response.ok) {
    showActionFeedback("success", `${aiProviderName(provider || viewState.aiProvider)} Key 保存方式已更新。`);
    await refresh();
  } else {
    showActionFeedback("error", responseErrorText(response, "AI 服务 Key 保存方式更新失败。"));
  }
}

async function readCandidateList() {
  if (viewState.listReadInFlight || viewState.aiPrescreenInFlight) return;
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
  const confirmFn = typeof window !== "undefined" && typeof window.confirm === "function"
    ? window.confirm.bind(window)
    : (typeof confirm === "function" ? confirm : null);
  if (confirmFn && !confirmFn("确定清空本次已读取的候选人和筛选结果吗？")) return;
  viewState.latestListRequestSeq += 1;
  viewState.listReadInFlight = false;
  fields.readCurrentCandidateListCards.disabled = false;
  viewState.active_group = "pending";
  viewState.selected_candidate_id = "";
  viewState.selected_candidate_index = -1;
  viewState.rendered_ai_grouped = false;
  viewState.selectionTouched = false;
  viewState.aiRunId = "";
  viewState.aiProgress = null;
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
  if (response && response.ok && response.accepted) {
    viewState.aiRunId = response.run_id || (response.ai_prescreen && response.ai_prescreen.run_id) || viewState.aiRunId;
    renderAiPrescreen(response.ai_prescreen || viewState.aiPrescreen, response.candidate_list || viewState.candidateList, viewState.settings);
    renderCandidateList(response.candidate_list || viewState.candidateList, response.candidate_list_summary || viewState.candidateListSummary, response.ai_prescreen || viewState.aiPrescreen);
    void refresh();
    return;
  }
  viewState.aiPrescreenInFlight = false;
  const nextAi = response && response.ai_prescreen ? response.ai_prescreen : { ...defaultAiPrescreen(), status: "FAILED", reason_code: response && response.error_code ? response.error_code : "AI_PRESCREEN_FAILED" };
  renderAiPrescreen(nextAi, response && response.candidate_list ? response.candidate_list : viewState.candidateList, viewState.settings);
  renderCandidateList(response && response.candidate_list ? response.candidate_list : viewState.candidateList, response && response.candidate_list_summary ? response.candidate_list_summary : viewState.candidateListSummary, nextAi);
}

function handleAiProgressMessage(message, sender = null) {
  if (!message || message.type !== "AI_SCREENING_PROGRESS_UPDATED" || message.sender !== "background") return;
  if (sender && sender.tab) return;
  if (sender && chrome.runtime && chrome.runtime.id && sender.id && sender.id !== chrome.runtime.id) return;
  if (sender && sender.url && chrome.runtime && chrome.runtime.id && !String(sender.url).startsWith(`chrome-extension://${chrome.runtime.id}/`)) return;
  const validation = BossMessageProtocol.validateMessage(message, "background");
  if (!validation.ok) return;
  const progress = message.payload && typeof message.payload === "object" ? message.payload : {};
  if (viewState.aiRunId && progress.run_id && progress.run_id !== viewState.aiRunId) return;
  if (progress.run_id) viewState.aiRunId = progress.run_id;
  viewState.aiProgress = progress;
  viewState.aiPrescreenInFlight = progress.run_status === "RUNNING";
  const transientStatus = progress.run_status === "RUNNING"
    ? "RUNNING"
    : (Number(progress.failed_count || 0) ? "PARTIAL_FAILED" : "RESULT_READY");
  const transientAi = { ...(viewState.aiPrescreen || defaultAiPrescreen()), status: transientStatus, progress };
  renderAiPrescreen(transientAi, viewState.candidateList, viewState.settings);
  renderCandidateList(viewState.candidateList, viewState.candidateListSummary, transientAi);
  void refresh();
}

function bind() {
  setDisclosureExpanded(fields.toggleJobProfileStorageHint, fields.jobProfileStorageHint, false);
  setDisclosureExpanded(fields.toggleKeywordRulePanel, fields.keywordRulePanel, false);
  if (fields.openDeepseekConfig) fields.openDeepseekConfig.addEventListener("click", openDeepseekConfig);
  if (fields.toggleJobProfileStorageHint) {
    fields.toggleJobProfileStorageHint.addEventListener("click", () => toggleDisclosure(fields.toggleJobProfileStorageHint, fields.jobProfileStorageHint));
  }
  if (fields.toggleKeywordRulePanel) {
    fields.toggleKeywordRulePanel.addEventListener("click", () => toggleDisclosure(fields.toggleKeywordRulePanel, fields.keywordRulePanel));
  }
  fields.saveSettings.addEventListener("click", saveSettings);
  fields.saveDeepseekApiKey.addEventListener("click", saveDeepSeekApiKey);
  fields.clearDeepseekApiKey.addEventListener("click", clearDeepSeekApiKey);
  fields.openDeepseekKeyTutorial.addEventListener("click", openDeepseekKeyTutorial);
  fields.deepseekStorageModeSelect.addEventListener("change", changeDeepSeekStorageMode);
  if (fields.aiProviderSelect) fields.aiProviderSelect.addEventListener("change", handleAiProviderSelectionChange);
  if (fields.aiEndpoint) fields.aiEndpoint.addEventListener("input", markAiProviderFormDirty);
  if (fields.aiModel) fields.aiModel.addEventListener("input", markAiProviderFormDirty);
  if (fields.deepseekApiKey) fields.deepseekApiKey.addEventListener("input", markAiProviderFormDirty);
  fields.jobProfileSelect.addEventListener("change", handleJobProfileSelectionChange);
  fields.newJobProfile.addEventListener("click", () => requestJobProfileSwitch(""));
  fields.deleteJobProfile.addEventListener("click", deleteCurrentJobProfile);
  fields.optimizeJobRequirements.addEventListener("click", optimizeJobRequirements);
  if (fields.applyJobRequirementsDraft) fields.applyJobRequirementsDraft.addEventListener("click", applyJobRequirementsDraft);
  if (fields.discardJobRequirementsDraft) fields.discardJobRequirementsDraft.addEventListener("click", discardJobRequirementsDraft);
  fields.jobProfileName.addEventListener("input", markJobProfileDirty);
  fields.jobTitle.addEventListener("input", markJobProfileDirty);
  fields.locations.addEventListener("input", markJobProfileDirty);
  fields.titleKeywords.addEventListener("input", () => { markJobProfileDirty(); refreshKeywordRuleHint(); });
  fields.keywordMatchRule.addEventListener("change", () => { markJobProfileDirty(); refreshKeywordRuleHint(); });
  fields.mustHave.addEventListener("input", markJobProfileDirty);
  fields.persistJobProfile.addEventListener("change", markJobProfileDirty);
  fields.saveAndSwitchJobProfile.addEventListener("click", () => {
    const key = viewState.pending_job_profile_key;
    void saveSettings({ switchAfterKey: key });
  });
  fields.discardAndSwitchJobProfile.addEventListener("click", () => {
    const key = viewState.pending_job_profile_key;
    viewState.job_profile_dirty = false;
    void applyJobProfileSelection(key);
  });
  fields.cancelSwitchJobProfile.addEventListener("click", () => {
    closeUnsavedJobProfileDialog();
    restoreJobProfileSelection();
  });
  fields.readCurrentCandidateListCards.addEventListener("click", readCandidateList);
  fields.clearCandidateListCards.addEventListener("click", clearCandidateList);
  fields.previousCandidateTop.addEventListener("click", () => moveCandidate(-1));
  fields.nextCandidateTop.addEventListener("click", () => moveCandidate(1));
  fields.previousCandidateBottom.addEventListener("click", () => moveCandidate(-1));
  fields.nextCandidateBottom.addEventListener("click", () => moveCandidate(1));
  fields.groupRecommended.addEventListener("click", () => switchCandidateGroup("recommended"));
  fields.groupNotRecommended.addEventListener("click", () => switchCandidateGroup("not_recommended"));
  fields.groupPending.addEventListener("click", () => switchCandidateGroup("pending"));
  fields.groupFailed.addEventListener("click", () => switchCandidateGroup("failed"));
  fields.startScreening.addEventListener("click", runKeywordAiPrescreen);
  if (chrome.runtime && chrome.runtime.onMessage && typeof chrome.runtime.onMessage.addListener === "function") {
    chrome.runtime.onMessage.addListener(handleAiProgressMessage);
  }
}

bind();
refresh();
