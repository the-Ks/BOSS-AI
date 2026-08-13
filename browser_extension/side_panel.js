const fields = {
  phaseLine: document.getElementById("phaseLine"),
  phaseHint: document.getElementById("phaseHint"),
  runtimeBadge: document.getElementById("runtimeBadge"),
  pageStatus: document.getElementById("pageStatus"),
  scannerPageState: document.getElementById("scannerPageState"),
  selectedSceneStatus: document.getElementById("selectedSceneStatus"),
  sceneMatchStatus: document.getElementById("sceneMatchStatus"),
  listExtractionMode: document.getElementById("listExtractionMode"),
  detailFieldStatus: document.getElementById("detailFieldStatus"),
  cardBoundaryStatus: document.getElementById("cardBoundaryStatus"),
  visibleCardCount: document.getElementById("visibleCardCount"),
  latestScanCounted: document.getElementById("latestScanCounted"),
  nextSuggestedScene: document.getElementById("nextSuggestedScene"),
  legacySampleWarning: document.getElementById("legacySampleWarning"),
  invalidatedSampleCount: document.getElementById("invalidatedSampleCount"),
  calibrationStatus: document.getElementById("calibrationStatus"),
  countOnlySampleCount: document.getElementById("countOnlySampleCount"),
  detailObservationSampleCount: document.getElementById("detailObservationSampleCount"),
  detailRootQualifiedSampleCount: document.getElementById("detailRootQualifiedSampleCount"),
  detailFieldQualifiedSampleCount: document.getElementById("detailFieldQualifiedSampleCount"),
  sampleGuidance: document.getElementById("sampleGuidance"),
  privacyStatus: document.getElementById("privacyStatus"),
  selectorRule: document.getElementById("selectorRule"),
  selectorRuleDescription: document.getElementById("selectorRuleDescription"),
  cardEvidence: document.getElementById("cardEvidence"),
  greetingEvidence: document.getElementById("greetingEvidence"),
  pageEvidence: document.getElementById("pageEvidence"),
  unknownItems: document.getElementById("unknownItems"),
  screeningStatus: document.getElementById("screeningStatus"),
  automationAllowed: document.getElementById("automationAllowed"),
  greetingAllowed: document.getElementById("greetingAllowed"),
  jobKey: document.getElementById("jobKey"),
  jobTitle: document.getElementById("jobTitle"),
  locations: document.getElementById("locations"),
  titleKeywords: document.getElementById("titleKeywords"),
  mustHave: document.getElementById("mustHave"),
  previewBox: document.getElementById("previewBox"),
  logs: document.getElementById("logs"),
  technicalDetails: document.getElementById("technicalDetails"),
  technicalSummary: document.getElementById("technicalSummary"),
  technicalRows: document.getElementById("technicalRows"),
  calibrationScene: document.getElementById("calibrationScene"),
  readonlyScanButton: document.getElementById("readonlyScan"),
  pairedProbeStatus: document.getElementById("pairedProbeStatus"),
  pairedProbeDelta: document.getElementById("pairedProbeDelta"),
  pairedProbeRoot: document.getElementById("pairedProbeRoot"),
  pairedBaselineButton: document.getElementById("pairedBaseline"),
  pairedAfterButton: document.getElementById("pairedAfter"),
  pairedCancelButton: document.getElementById("pairedCancel"),
  exportRedactedDomStructureSampleButton: document.getElementById("exportRedactedDomStructureSample"),
  exportRedactedDomStructureSampleV2Button: document.getElementById("exportRedactedDomStructureSampleV2"),
  redactedDomStructureStatus: document.getElementById("redactedDomStructureStatus"),
  redactedDomStructureV2Status: document.getElementById("redactedDomStructureV2Status"),
  candidateFieldsStatus: document.getElementById("candidateFieldsStatus"),
  candidateBasicList: document.getElementById("candidateBasicList"),
  candidateExpectationList: document.getElementById("candidateExpectationList"),
  candidateDescription: document.getElementById("candidateDescription"),
  candidateWorkExperiences: document.getElementById("candidateWorkExperiences"),
  clearCandidateVisibleFieldsButton: document.getElementById("clearCandidateVisibleFields"),
};

const viewState = {
  duplicateSampleCount: 0,
  lastScanDuplicate: false,
  scanInFlight: false,
  pairInFlight: false,
  diagnosticInFlight: false,
  diagnosticV2InFlight: false,
  activePairId: "",
};

function message(type, payload = {}) {
  return BossMessageProtocol.makeMessage(type, "side_panel", payload);
}

function send(type, payload = {}) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message(type, payload), (response) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error_code: "RUNTIME_MESSAGE_FAILED", error: chrome.runtime.lastError.message });
        return;
      }
      resolve(response || { ok: false, error_code: "EMPTY_BACKGROUND_RESPONSE" });
    });
  });
}

function listFromInput(value) {
  return String(value || "")
    .split(/[,\n，]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 20);
}

function settingsFromForm() {
  return BossExtensionSettingsSchema.normalizeSettings({
    schema_version: BossExtensionSettingsSchema.SCHEMA_VERSION,
    job_profile: {
      job_key: fields.jobKey.value,
      title: fields.jobTitle.value,
      must_have: listFromInput(fields.mustHave.value),
      nice_to_have: [],
    },
    screening_policy: {
      policy_version: "m2a1r-policy-placeholder",
      locations: listFromInput(fields.locations.value),
      expected_title_keywords: listFromInput(fields.titleKeywords.value),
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
    },
  });
}

function fillSettings(settings) {
  const normalized = BossExtensionSettingsSchema.normalizeSettings(settings);
  fields.jobKey.value = normalized.job_profile.job_key === "UNKNOWN" ? "" : normalized.job_profile.job_key;
  fields.jobTitle.value = normalized.job_profile.title;
  fields.locations.value = normalized.screening_policy.locations.join(", ");
  fields.titleKeywords.value = normalized.screening_policy.expected_title_keywords.join(", ");
  fields.mustHave.value = normalized.job_profile.must_have.join("\n");
}

function renderLogs(logs) {
  fields.logs.textContent = "";
  (Array.isArray(logs) ? logs : []).slice(-30).reverse().forEach((log) => {
    const item = document.createElement("li");
    item.textContent = `${log.at || ""} ${log.level || "info"} ${log.event || ""}: ${log.message || ""}`;
    fields.logs.appendChild(item);
  });
}

function setText(element, value) {
  element.textContent = value == null ? "" : String(value);
}

function createScanAttemptId() {
  const randomPart = typeof crypto !== "undefined" && crypto && typeof crypto.getRandomValues === "function"
    ? Array.from(crypto.getRandomValues(new Uint8Array(4))).map((item) => item.toString(16).padStart(2, "0")).join("")
    : Math.random().toString(16).slice(2, 10);
  return `scan-${Date.now().toString(36)}-${randomPart}`;
}

function nonZeroNumber(...values) {
  for (const value of values) {
    const number = Number(value);
    if (Number.isFinite(number) && number > 0) return number;
  }
  return 0;
}

function mergeDisplaySummary(payload = {}) {
  const summary = payload.last_report_summary || {};
  const calibration = payload.calibration_summary || {};
  return {
    ...summary,
    independent_sample_count: nonZeroNumber(summary.independent_sample_count, calibration.independent_sample_count),
    valid_count_only_sample_count: nonZeroNumber(summary.valid_count_only_sample_count, calibration.valid_count_only_sample_count),
    detail_independent_sample_count: nonZeroNumber(summary.detail_independent_sample_count, calibration.detail_independent_sample_count),
    valid_candidate_detail_sample_count: nonZeroNumber(summary.valid_candidate_detail_sample_count, calibration.valid_candidate_detail_sample_count),
    detail_observation_sample_count: nonZeroNumber(summary.detail_observation_sample_count, summary.valid_candidate_detail_sample_count, calibration.detail_observation_sample_count, calibration.valid_candidate_detail_sample_count),
    detail_root_qualified_sample_count: nonZeroNumber(summary.detail_root_qualified_sample_count, calibration.detail_root_qualified_sample_count),
    detail_field_qualified_sample_count: nonZeroNumber(summary.detail_field_qualified_sample_count, calibration.detail_field_qualified_sample_count),
    duplicate_sample_count: nonZeroNumber(summary.duplicate_sample_count, calibration.duplicate_sample_count),
    list_duplicate_sample_count: nonZeroNumber(summary.list_duplicate_sample_count, calibration.list_duplicate_sample_count),
    detail_duplicate_sample_count: nonZeroNumber(summary.detail_duplicate_sample_count, calibration.detail_duplicate_sample_count),
    legacy_sample_count: nonZeroNumber(summary.legacy_sample_count, calibration.legacy_sample_count),
    invalidated_algorithm_sample_count: nonZeroNumber(summary.invalidated_algorithm_sample_count, calibration.invalidated_algorithm_sample_count),
    list_calibration_status: summary.list_calibration_status || calibration.list_calibration_status,
    detail_calibration_status: summary.detail_calibration_status || calibration.detail_calibration_status,
    detail_scope: summary.detail_scope || calibration.detail_scope,
    detail_scope_match: summary.detail_scope_match === true || calibration.detail_scope_match === true,
    list_extraction_mode: summary.list_extraction_mode || calibration.list_extraction_mode,
    field_evidence_status: summary.field_evidence_status || calibration.field_evidence_status,
    next_required_status: calibration.next_required_status || summary.next_required_status,
    next_suggested_scene: calibration.next_suggested_scene || summary.next_suggested_scene,
    card_boundary_evidence_status: summary.card_boundary_evidence_status || calibration.card_boundary_evidence_status,
    greeting_control_evidence_status: summary.greeting_control_evidence_status || calibration.greeting_control_evidence_status,
    page_classifier_evidence_status: summary.page_classifier_evidence_status || calibration.page_classifier_evidence_status,
  };
}

function renderUnknownItems(summary) {
  fields.unknownItems.textContent = "";
  const intro = document.createElement("p");
  intro.className = "inline-note";
  intro.textContent = "仍待确认：";
  fields.unknownItems.appendChild(intro);
  const list = document.createElement("ul");
  list.className = "compact-list";
  BossUiTextZhCn.unknownFieldLabels(summary.unknowns).forEach((label) => {
    const item = document.createElement("li");
    item.textContent = label;
    list.appendChild(item);
  });
  fields.unknownItems.appendChild(list);
}


function fieldValue(entry) {
  if (!entry) return "";
  if (Array.isArray(entry)) return entry.map((item) => fieldValue(item)).filter(Boolean).join(" · ");
  return entry.value == null ? "" : String(entry.value);
}

function appendDefinition(list, label, value) {
  if (!list || !value) return;
  const key = document.createElement("dt");
  const data = document.createElement("dd");
  key.textContent = label;
  data.textContent = value;
  list.appendChild(key);
  list.appendChild(data);
}

function appendCandidateExperienceCard(container, titleParts, metaParts, description, fallbackTitle) {
  if (!container) return;
  const card = document.createElement("div");
  card.className = "work-experience";
  const title = document.createElement("p");
  title.className = "work-experience-title";
  title.textContent = titleParts.filter(Boolean).join(" · ") || fallbackTitle;
  const meta = document.createElement("p");
  meta.className = "work-experience-meta";
  meta.textContent = metaParts.filter(Boolean).join(" · ");
  const desc = document.createElement("p");
  desc.textContent = description || "";
  card.appendChild(title);
  if (meta.textContent) card.appendChild(meta);
  if (desc.textContent) card.appendChild(desc);
  container.appendChild(card);
}

function renderCandidateVisibleFields(payload = {}) {
  const candidate = payload.candidate_visible_fields || {};
  const summary = payload.candidate_visible_fields_summary || {};
  const candidateFields = candidate.fields || {};
  fields.candidateBasicList.textContent = "";
  fields.candidateExpectationList.textContent = "";
  fields.candidateWorkExperiences.textContent = "";
  appendDefinition(fields.candidateBasicList, "姓名", fieldValue(candidateFields.display_name));
  appendDefinition(fields.candidateBasicList, "活跃状态", fieldValue(candidateFields.active_status));
  appendDefinition(fields.candidateBasicList, "年龄", fieldValue(candidateFields.age_display));
  appendDefinition(fields.candidateBasicList, "学历", fieldValue(candidateFields.education));
  appendDefinition(fields.candidateBasicList, "工作年限", fieldValue(candidateFields.work_years));
  appendDefinition(fields.candidateBasicList, "求职状态", fieldValue(candidateFields.job_status));
  appendDefinition(fields.candidateBasicList, "当前职位", fieldValue(candidateFields.current_role));
  appendDefinition(fields.candidateExpectationList, "期望城市", fieldValue(candidateFields.expected_locations));
  appendDefinition(fields.candidateExpectationList, "期望岗位", fieldValue(candidateFields.expected_roles));
  appendDefinition(fields.candidateExpectationList, "期望行业", fieldValue(candidateFields.expected_industries));
  appendDefinition(fields.candidateExpectationList, "期望薪资", fieldValue(candidateFields.expected_salary));
  appendDefinition(fields.candidateExpectationList, "技能标签", fieldValue(candidateFields.skill_tags));
  setText(fields.candidateDescription, fieldValue(candidateFields.self_description) || "未读取到字段");
  (Array.isArray(candidate.work_experiences) ? candidate.work_experiences : []).forEach((item) => {
    appendCandidateExperienceCard(
      fields.candidateWorkExperiences,
      [item.company, item.role],
      [item.department, item.tenure, Array.isArray(item.skill_tags) ? item.skill_tags.join(" · ") : ""],
      item.description,
      "工作经历",
    );
  });
  (Array.isArray(candidate.project_experiences) ? candidate.project_experiences : []).forEach((item) => {
    appendCandidateExperienceCard(
      fields.candidateWorkExperiences,
      ["项目经历", item.project_name],
      [item.role, item.tenure],
      item.description,
      "项目经历",
    );
  });
  (Array.isArray(candidate.education_experiences) ? candidate.education_experiences : []).forEach((item) => {
    appendCandidateExperienceCard(
      fields.candidateWorkExperiences,
      ["教育经历", item.school],
      [item.major, item.degree, item.tenure],
      "",
      "教育经历",
    );
  });
  const count = Number(summary.field_count || candidate.field_count || 0);
  const warningCount = Number(summary.warning_count || (Array.isArray(candidate.warnings) ? candidate.warnings.length : 0));
  const rejectedCount = Number(summary.rejected_sensitive_value_count || candidate.rejected_sensitive_value_count || 0);
  setText(fields.candidateFieldsStatus, count > 0
    ? `已读取 ${count} 个可见字段；会话保存，不进入脱敏报告。${rejectedCount ? ` 已过滤 ${rejectedCount} 个敏感片段。` : ""}${warningCount ? ` ${warningCount} 条字段警告。` : ""}`
    : "未读取到字段");
  return count;
}

function renderTechnicalDetails(payload) {
  fields.technicalRows.textContent = "";
  BossUiTextZhCn.technicalRows(payload).forEach((row) => {
    const key = document.createElement("dt");
    const value = document.createElement("dd");
    key.textContent = row.label;
    value.textContent = row.value;
    fields.technicalRows.appendChild(key);
    fields.technicalRows.appendChild(value);
  });
}

function renderStatus(payload) {
  const runtime = payload.runtime || BossRuntimeState.defaultRuntimeState();
  const attempt = runtime.current_or_last_attempt || {};
  const summary = mergeDisplaySummary(payload);
  const attemptFailedWithoutCurrentReport = attempt.status === "FAILED" && summary.report_available !== true;
  const selectedScene = attemptFailedWithoutCurrentReport && attempt.selected_manual_scene
    ? attempt.selected_manual_scene
    : (summary.manual_scene || "OTHER");
  fillSettings(payload.settings);
  const sampleProgress = BossUiTextZhCn.sampleProgress(summary, { lastScanDuplicate: viewState.lastScanDuplicate });
  const selectorRule = BossUiTextZhCn.selectorRule(summary.real_selector_frozen);
  setText(fields.phaseLine, BossUiTextZhCn.stageTitle(runtime));
  setText(fields.phaseHint, BossUiTextZhCn.stageSubtitle(runtime, summary));
  setText(fields.runtimeBadge, BossUiTextZhCn.runtimeBadge(runtime.runtime_state));
  setText(fields.pageStatus, BossUiTextZhCn.pageStatus(runtime.page_status || {}));
  setText(fields.scannerPageState, BossUiTextZhCn.pageStateLabel(summary.scanner_page_state || summary.page_kind || "unknown"));
  setText(fields.selectedSceneStatus, BossUiTextZhCn.calibrationSceneLabel(selectedScene));
  setText(fields.sceneMatchStatus, BossUiTextZhCn.sceneMatchStatus(summary, attempt));
  setText(fields.listExtractionMode, BossUiTextZhCn.listExtractionModeLabel(summary.list_extraction_mode || (payload.calibration_summary && payload.calibration_summary.list_extraction_mode)));
  setText(fields.detailFieldStatus, BossUiTextZhCn.evidenceLabel(summary.field_evidence_status || (payload.calibration_summary && payload.calibration_summary.field_evidence_status) || "UNKNOWN", "field_evidence"));
  const effectiveCardBoundaryStatus = summary.candidate_card_boundary_status || summary.latest_card_boundary_status || "UNKNOWN";
  const effectiveVisibleCardCount = summary.visible_candidate_card_count || summary.latest_visible_card_count;
  setText(fields.cardBoundaryStatus, BossUiTextZhCn.cardBoundaryStatus(effectiveCardBoundaryStatus));
  setText(fields.visibleCardCount, BossUiTextZhCn.visibleCardCount(effectiveVisibleCardCount, effectiveCardBoundaryStatus));
  setText(fields.latestScanCounted, BossUiTextZhCn.latestScanCounted(summary, attempt));
  setText(fields.nextSuggestedScene, BossUiTextZhCn.nextSuggestedScene(summary.next_suggested_scene));
  setText(fields.legacySampleWarning, BossUiTextZhCn.legacySampleWarning(summary));
  setText(fields.invalidatedSampleCount, String(summary.invalidated_algorithm_sample_count || 0));
  setText(fields.calibrationStatus, BossUiTextZhCn.calibrationStatus(summary, runtime));
  setText(fields.countOnlySampleCount, String(summary.valid_count_only_sample_count || (payload.calibration_summary && payload.calibration_summary.valid_count_only_sample_count) || 0));
  setText(fields.detailObservationSampleCount, String(summary.detail_observation_sample_count || 0));
  setText(fields.detailRootQualifiedSampleCount, String(summary.detail_root_qualified_sample_count || 0));
  setText(fields.detailFieldQualifiedSampleCount, String(summary.detail_field_qualified_sample_count || 0));
  setText(fields.sampleGuidance, `${sampleProgress.title}${sampleProgress.title.endsWith("。") ? "" : "。"}${sampleProgress.description}`);
  setText(fields.privacyStatus, BossUiTextZhCn.privacyStatus(summary));
  setText(fields.selectorRule, selectorRule.title.replace("真实页面定位规则：", ""));
  setText(fields.selectorRuleDescription, selectorRule.description);
  setText(fields.cardEvidence, BossUiTextZhCn.evidenceLabel(summary.card_boundary_evidence_status || "UNKNOWN", "card_boundary"));
  setText(fields.greetingEvidence, BossUiTextZhCn.evidenceLabel(summary.greeting_control_evidence_status || "UNKNOWN", "greeting_control"));
  setText(fields.pageEvidence, BossUiTextZhCn.evidenceLabel(summary.page_classifier_evidence_status || "UNKNOWN", "page_classifier"));
  renderUnknownItems(summary);
  setText(fields.screeningStatus, BossUiTextZhCn.screeningStatus(runtime.screening_engine));
  setText(fields.automationAllowed, BossUiTextZhCn.automationPermission(runtime.permissions && runtime.permissions.automatic_screening_allowed));
  setText(fields.greetingAllowed, BossUiTextZhCn.greetingPermission(runtime.permissions && runtime.permissions.real_greeting_allowed));
  const pair = payload.paired_overlay_session || {};
  const pairStatus = summary.paired_overlay_pair_status || pair.pair_status || "IDLE";
  if (pair.pair_id) viewState.activePairId = pair.pair_id;
  if (pairStatus === "IDLE") viewState.activePairId = "";
  setText(fields.pairedProbeStatus, BossUiTextZhCn.statusLabel(pairStatus));
  setText(fields.pairedProbeDelta, summary.paired_overlay_delta_status
    ? `${summary.paired_overlay_delta_status} · 发现 ${summary.paired_overlay_discovered_candidate_count || 0} · 转发 ${summary.paired_overlay_forwarded_candidate_count || 0}`
    : "等待点击前/后成对结构记录");
  setText(fields.pairedProbeRoot, summary.paired_overlay_root_status
    ? `${summary.paired_overlay_root_status} · ${summary.paired_overlay_root_reason_code || "无阻塞原因"}`
    : "等待差分候选进入详情根 v2");
  const diagnostic = payload.redacted_dom_structure_diagnostic || {};
  const diagnosticConsumed = diagnostic.consumed === true;
  if (fields.exportRedactedDomStructureSampleButton) fields.exportRedactedDomStructureSampleButton.disabled = diagnosticConsumed || viewState.diagnosticInFlight;
  setText(fields.redactedDomStructureStatus, diagnosticConsumed
    ? "本次诊断样本已导出；一次性授权已消耗。"
    : "脱敏结构诊断样本尚未导出；仅限一次，不计入校准证据。");
  const diagnosticV2 = payload.redacted_dom_structure_diagnostic_v2 || {};
  const diagnosticV2Consumed = diagnosticV2.consumed === true;
  if (fields.exportRedactedDomStructureSampleV2Button) fields.exportRedactedDomStructureSampleV2Button.disabled = diagnosticV2Consumed || viewState.diagnosticV2InFlight;
  setText(fields.redactedDomStructureV2Status, diagnosticV2Consumed
    ? "扩展范围诊断样本已导出；v2 一次性授权已消耗。"
    : "扩展范围脱敏结构诊断样本尚未导出；仅限一次，不计入校准证据。");
  const renderedCandidateVisibleFieldCount = renderCandidateVisibleFields(payload);
  renderTechnicalDetails({
    ...payload,
    last_report_summary: summary,
    candidate_visible_fields_pipeline: {
      ...(payload.candidate_visible_fields_pipeline || {}),
      schema_version: "candidate_visible_fields_pipeline.v2",
      panel_rendered_field_count: renderedCandidateVisibleFieldCount,
    },
  });
  viewState.duplicateSampleCount = Number(summary.duplicate_sample_count || viewState.duplicateSampleCount || 0);
  if (viewState.lastScanDuplicate) viewState.lastScanDuplicate = false;
  renderLogs(payload.logs);
}

function renderPreview(value) {
  fields.previewBox.textContent = typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

async function refresh() {
  const response = await send("GET_STATUS");
  if (!response.ok) {
    renderPreview(response);
    return;
  }
  renderStatus(response);
}

async function saveSettings() {
  const settings = settingsFromForm();
  const response = await send("SAVE_SETTINGS", { settings });
  renderPreview(BossUiTextZhCn.operationSummary("settings", response));
  await refresh();
}

async function openBoss() {
  const response = await send("OPEN_OR_REUSE_BOSS_PAGE");
  renderPreview(BossUiTextZhCn.operationSummary("open_boss", response));
  await refresh();
}

async function readonlyScan() {
  if (viewState.scanInFlight) {
    renderPreview(BossUiTextZhCn.operationSummary("readonly_scan", { ok: false, error_code: "SCAN_ALREADY_IN_PROGRESS" }));
    return;
  }
  viewState.scanInFlight = true;
  fields.readonlyScanButton.disabled = true;
  const beforeDuplicateCount = viewState.duplicateSampleCount;
  try {
    const response = await send("READONLY_SCAN", {
      calibration_scene: fields.calibrationScene.value || "OTHER",
      scan_attempt_id: createScanAttemptId(),
    });
    const duplicateCount = Number(
      (response.report_summary && response.report_summary.duplicate_sample_count)
        || (response.calibration_summary && response.calibration_summary.duplicate_sample_count)
        || beforeDuplicateCount,
    );
    viewState.lastScanDuplicate = response.ok === true && duplicateCount > beforeDuplicateCount;
    renderPreview(BossUiTextZhCn.operationSummary("readonly_scan", response, { lastScanDuplicate: viewState.lastScanDuplicate }));
    await refresh();
  } finally {
    viewState.scanInFlight = false;
    fields.readonlyScanButton.disabled = false;
  }
}

async function privacyPreview() {
  const response = await send("GET_PRIVACY_PREVIEW");
  renderPreview(BossUiTextZhCn.operationSummary("privacy_preview", response));
}

async function exportJson() {
  const response = await send("EXPORT_REDACTED_JSON");
  if (!response.ok) {
    renderPreview(response);
    return;
  }
  const blob = new Blob([response.json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = response.filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  renderPreview(BossUiTextZhCn.operationSummary("export", response));
}

async function exportRedactedDomStructureSample() {
  if (viewState.diagnosticInFlight) return;
  viewState.diagnosticInFlight = true;
  if (fields.exportRedactedDomStructureSampleButton) fields.exportRedactedDomStructureSampleButton.disabled = true;
  try {
    const response = await send("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE");
    if (!response.ok) {
      renderPreview(BossUiTextZhCn.operationSummary("redacted_dom_structure_diagnostic", response));
      viewState.diagnosticInFlight = false;
      await refresh();
      return;
    }
    const blob = new Blob([response.json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = response.filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    renderPreview(BossUiTextZhCn.operationSummary("redacted_dom_structure_diagnostic", response));
    await refresh();
  } finally {
    viewState.diagnosticInFlight = false;
  }
}

async function exportRedactedDomStructureSampleV2() {
  if (viewState.diagnosticV2InFlight) return;
  viewState.diagnosticV2InFlight = true;
  if (fields.exportRedactedDomStructureSampleV2Button) fields.exportRedactedDomStructureSampleV2Button.disabled = true;
  try {
    const response = await send("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2");
    if (!response.ok) {
      renderPreview(BossUiTextZhCn.operationSummary("redacted_dom_structure_diagnostic_v2", response));
      viewState.diagnosticV2InFlight = false;
      await refresh();
      return;
    }
    const blob = new Blob([response.json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = response.filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    renderPreview(BossUiTextZhCn.operationSummary("redacted_dom_structure_diagnostic_v2", response));
    await refresh();
  } finally {
    viewState.diagnosticV2InFlight = false;
  }
}

function setPairedButtonsDisabled(disabled) {
  fields.pairedBaselineButton.disabled = disabled;
  fields.pairedAfterButton.disabled = disabled;
  fields.pairedCancelButton.disabled = disabled;
}

async function pairedBaseline() {
  if (viewState.pairInFlight) return;
  viewState.pairInFlight = true;
  setPairedButtonsDisabled(true);
  try {
    const response = await send("PAIRED_OVERLAY_BASELINE_CAPTURE", { pair_id: "" });
    if (response.ok && response.pair_id) viewState.activePairId = response.pair_id;
    renderPreview(BossUiTextZhCn.operationSummary("paired_baseline", response));
    await refresh();
  } finally {
    viewState.pairInFlight = false;
    setPairedButtonsDisabled(false);
  }
}

async function pairedAfter() {
  if (viewState.pairInFlight) return;
  if (!viewState.activePairId) {
    renderPreview(BossUiTextZhCn.operationSummary("paired_after", { ok: false, error_code: "PAIR_CONTEXT_CHANGED" }));
    return;
  }
  viewState.pairInFlight = true;
  setPairedButtonsDisabled(true);
  try {
    const response = await send("PAIRED_OVERLAY_AFTER_CAPTURE", { pair_id: viewState.activePairId });
    if (response.ok) viewState.activePairId = "";
    renderPreview(BossUiTextZhCn.operationSummary("paired_after", response));
    await refresh();
  } finally {
    viewState.pairInFlight = false;
    setPairedButtonsDisabled(false);
  }
}

async function pairedCancel() {
  const response = await send("PAIRED_OVERLAY_CANCEL", { pair_id: viewState.activePairId });
  viewState.activePairId = "";
  renderPreview(BossUiTextZhCn.operationSummary("paired_cancel", response));
  await refresh();
}


async function clearCandidateVisibleFields() {
  const response = await send("CLEAR_CANDIDATE_VISIBLE_FIELDS");
  renderPreview(BossUiTextZhCn.operationSummary("clear_candidate_visible_fields", response));
  await refresh();
}

async function control(type) {
  const response = await send(type);
  renderPreview(BossUiTextZhCn.operationSummary(type, response));
  await refresh();
}

fields.technicalDetails.addEventListener("toggle", () => {
  fields.technicalSummary.textContent = fields.technicalDetails.open ? "收起技术详情" : "查看技术详情";
});

document.getElementById("saveSettings").addEventListener("click", saveSettings);
document.getElementById("openBoss").addEventListener("click", openBoss);
document.getElementById("readonlyScan").addEventListener("click", readonlyScan);
document.getElementById("pairedBaseline").addEventListener("click", pairedBaseline);
document.getElementById("pairedAfter").addEventListener("click", pairedAfter);
document.getElementById("pairedCancel").addEventListener("click", pairedCancel);
document.getElementById("privacyPreview").addEventListener("click", privacyPreview);
document.getElementById("exportJson").addEventListener("click", exportJson);
document.getElementById("exportRedactedDomStructureSample").addEventListener("click", exportRedactedDomStructureSample);
document.getElementById("exportRedactedDomStructureSampleV2").addEventListener("click", exportRedactedDomStructureSampleV2);
document.getElementById("pause").addEventListener("click", () => control("PAUSE"));
document.getElementById("resume").addEventListener("click", () => control("RESUME"));
document.getElementById("clearLogs").addEventListener("click", () => control("CLEAR_LOGS"));
document.getElementById("clearCandidateVisibleFields").addEventListener("click", clearCandidateVisibleFields);
document.getElementById("startScreening").addEventListener("click", () => control("START_AUTO_SCREENING"));

refresh();
