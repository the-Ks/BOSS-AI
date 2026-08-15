const fields = {
  phaseLine: document.getElementById("phaseLine"),
  phaseHint: document.getElementById("phaseHint"),
  runtimeBadge: document.getElementById("runtimeBadge"),
  routeSummary: document.getElementById("routeSummary"),
  pageStatus: document.getElementById("pageStatus"),
  listReadStatus: document.getElementById("listReadStatus"),
  visibleCandidateCount: document.getElementById("visibleCandidateCount"),
  aiPrescreenStatus: document.getElementById("aiPrescreenStatus"),
  realActionStatus: document.getElementById("realActionStatus"),
  jobKey: document.getElementById("jobKey"),
  jobTitle: document.getElementById("jobTitle"),
  locations: document.getElementById("locations"),
  titleKeywords: document.getElementById("titleKeywords"),
  mustHave: document.getElementById("mustHave"),
  saveSettings: document.getElementById("saveSettings"),
  openBoss: document.getElementById("openBoss"),
  candidateListStatus: document.getElementById("candidateListStatus"),
  readCurrentCandidateListCards: document.getElementById("readCurrentCandidateListCards"),
  clearCandidateListCards: document.getElementById("clearCandidateListCards"),
  candidateListSummary: document.getElementById("candidateListSummary"),
  candidateListFieldIssues: document.getElementById("candidateListFieldIssues"),
  candidateCards: document.getElementById("candidateCards"),
  startScreening: document.getElementById("startScreening"),
  pause: document.getElementById("pause"),
  resume: document.getElementById("resume"),
  clearLogs: document.getElementById("clearLogs"),
  logs: document.getElementById("logs"),
};

const viewState = {
  latestListRequestSeq: 0,
  listReadInFlight: false,
  candidateList: null,
};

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
  return String(value || "").split(/[，,]/).map((item) => item.trim()).filter(Boolean);
}

function settingsFromForm() {
  return BossExtensionSettingsSchema.normalizeSettings({
    schema_version: BossExtensionSettingsSchema.SCHEMA_VERSION,
    job_profile: {
      job_key: fields.jobKey.value,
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
  fields.jobKey.value = normalized.job_profile.job_key === "UNKNOWN" ? "" : normalized.job_profile.job_key;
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

function fieldLine(label, field) {
  const state = BossUiTextZhCn.fieldStateText(field && field.state);
  return `${label}: ${fieldText(field)} (${state})`;
}

function profileIssueCount(profile) {
  const profileFields = profile && profile.fields ? profile.fields : {};
  return Object.keys(profileFields).filter((key) => {
    const state = profileFields[key] && profileFields[key].state;
    return state === "MISSING" || state === "TRUNCATED_OR_PARTIAL" || state === "AMBIGUOUS";
  }).length;
}

function renderCandidateList(candidateList, summary) {
  const list = candidateList && candidateList.schema_version === "candidate_list_visible_profiles.v1"
    ? candidateList
    : { visible_candidate_count: 0, profiles: [], reason_code: "NOT_READ", status: "EMPTY" };
  const profiles = Array.isArray(list.profiles) ? list.profiles : [];
  setText(fields.listReadStatus, BossUiTextZhCn.candidateListStatus(summary || list));
  setText(fields.candidateListStatus, BossUiTextZhCn.candidateListStatus(summary || list));
  setText(fields.visibleCandidateCount, String(profiles.length));
  setText(fields.candidateListSummary, String(profiles.length));
  setText(fields.candidateListFieldIssues, String(profiles.reduce((total, profile) => total + profileIssueCount(profile), 0)));
  fields.candidateCards.textContent = "";
  if (!profiles.length) {
    const empty = document.createElement("p");
    empty.className = "inline-note";
    empty.textContent = "尚无本次候选人列表。";
    fields.candidateCards.appendChild(empty);
    return;
  }
  profiles.forEach((profile) => {
    const card = document.createElement("article");
    card.className = "candidate-card-summary";
    const title = document.createElement("h3");
    title.textContent = `${profile.session_candidate_key} · 尚未执行初筛`;
    card.appendChild(title);
    const localName = fieldText(profile.display_name);
    if (localName !== "未读取") {
      const name = document.createElement("p");
      name.className = "inline-note";
      name.textContent = `本次界面识别名：${localName}`;
      card.appendChild(name);
    }
    const listElement = document.createElement("ul");
    listElement.className = "compact-list";
    const profileFields = profile.fields || {};
    [
      ["年龄", profileFields.age],
      ["工作年限", profileFields.work_years],
      ["学历", profileFields.education],
      ["求职状态", profileFields.job_status],
      ["活跃状态", profileFields.activity_status],
      ["期望城市", profileFields.expected_city],
      ["期望岗位", profileFields.expected_position],
      ["期望薪资", profileFields.expected_salary],
      ["优势简介", profileFields.advantage_summary],
      ["技能标签", profileFields.skill_tags],
      ["最近工作摘要", profileFields.recent_work_summary],
      ["学校专业摘要", profileFields.education_summary],
    ].forEach(([label, field]) => {
      const item = document.createElement("li");
      item.textContent = fieldLine(label, field);
      listElement.appendChild(item);
    });
    card.appendChild(listElement);
    fields.candidateCards.appendChild(card);
  });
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
  viewState.candidateList = candidateList;
  setText(fields.phaseLine, `当前阶段：${runtime.phase || "M2-A.4"} 列表卡片初筛准备`);
  setText(fields.phaseHint, runtime.route_status && runtime.route_status.next_required_status
    ? runtime.route_status.next_required_status
    : "等待真实 Chrome 列表字段验收");
  setText(fields.runtimeBadge, runtime.runtime_state || "IDLE");
  setText(fields.routeSummary, BossUiTextZhCn.routeSummary());
  setText(fields.pageStatus, page.origin ? `${page.origin} · ${page.title || "BOSS"}` : "页面待确认");
  setText(fields.aiPrescreenStatus, "未运行");
  setText(fields.realActionStatus, "M2-B 未授权");
  renderCandidateList(candidateList, summary);
  renderLogs(payload.logs || []);
  renderSettings(payload.settings || {});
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
  renderCandidateList({ profiles: [], visible_candidate_count: 0, status: "EMPTY", reason_code: "READING" }, { status: "EMPTY", reason_code: "READING" });
  const requestId = `panel-list-${Date.now().toString(36)}-${seq}`;
  const response = await send("READ_CURRENT_CANDIDATE_LIST_CARDS", { request_id: requestId });
  if (seq !== viewState.latestListRequestSeq) return;
  viewState.listReadInFlight = false;
  fields.readCurrentCandidateListCards.disabled = false;
  if (response && response.ok) {
    renderCandidateList(response.candidate_list, response.candidate_list_summary);
    await refresh();
    return;
  }
  renderCandidateList({ profiles: [], visible_candidate_count: 0, status: "FAILED", reason_code: response && response.error_code }, { status: "FAILED", reason_code: response && response.error_code });
}

async function clearCandidateList() {
  viewState.latestListRequestSeq += 1;
  viewState.listReadInFlight = false;
  fields.readCurrentCandidateListCards.disabled = false;
  const response = await send("CLEAR_CANDIDATE_LIST_CARDS");
  renderCandidateList(response && response.candidate_list, response && response.candidate_list_summary);
}

async function runSimpleCommand(type) {
  const response = await send(type);
  if (response && response.ok) await refresh();
}

function bind() {
  fields.saveSettings.addEventListener("click", saveSettings);
  fields.openBoss.addEventListener("click", openBoss);
  fields.readCurrentCandidateListCards.addEventListener("click", readCandidateList);
  fields.clearCandidateListCards.addEventListener("click", clearCandidateList);
  fields.pause.addEventListener("click", () => runSimpleCommand("PAUSE"));
  fields.resume.addEventListener("click", () => runSimpleCommand("RESUME"));
  fields.clearLogs.addEventListener("click", () => runSimpleCommand("CLEAR_LOGS"));
  fields.startScreening.addEventListener("click", () => runSimpleCommand("START_AUTO_SCREENING"));
}

bind();
refresh();
