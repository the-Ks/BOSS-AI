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
  candidateProjectExperiences: document.getElementById("candidateProjectExperiences"),
  candidateEducationExperiences: document.getElementById("candidateEducationExperiences"),
  readCurrentCandidateFieldsButton: document.getElementById("readCurrentCandidateFields"),
  clearCandidateVisibleFieldsButton: document.getElementById("clearCandidateVisibleFields"),
  graphicalCaptureStatus: document.getElementById("graphicalCaptureStatus"),
  graphicalRegionSummary: document.getElementById("graphicalRegionSummary"),
  graphicalSegmentSummary: document.getElementById("graphicalSegmentSummary"),
  graphicalCapturePreview: document.getElementById("graphicalCapturePreview"),
  graphicalCaptureSegments: document.getElementById("graphicalCaptureSegments"),
  selectGraphicalDetailRegionButton: document.getElementById("selectGraphicalDetailRegion"),
  captureGraphicalDetailScreenButton: document.getElementById("captureGraphicalDetailScreen"),
  addGraphicalDetailScreenButton: document.getElementById("addGraphicalDetailScreen"),
  completeGraphicalDetailCaptureButton: document.getElementById("completeGraphicalDetailCapture"),
  clearGraphicalDetailCaptureButton: document.getElementById("clearGraphicalDetailCapture"),
  canvasCaptureStatus: document.getElementById("canvasCaptureStatus"),
  canvasSessionSummary: document.getElementById("canvasSessionSummary"),
  canvasSegmentSummary: document.getElementById("canvasSegmentSummary"),
  canvasByteSummary: document.getElementById("canvasByteSummary"),
  canvasCapturePreview: document.getElementById("canvasCapturePreview"),
  canvasCaptureSegments: document.getElementById("canvasCaptureSegments"),
  startCanvasDetailCaptureSessionButton: document.getElementById("startCanvasDetailCaptureSession"),
  captureCurrentCanvasFrameButton: document.getElementById("captureCurrentCanvasFrame"),
  finishCanvasDetailCaptureSessionButton: document.getElementById("finishCanvasDetailCaptureSession"),
  undoCanvasDetailSegmentButton: document.getElementById("undoCanvasDetailSegment"),
  clearCanvasDetailCaptureSessionButton: document.getElementById("clearCanvasDetailCaptureSession"),
  renderSourceProbeStatus: document.getElementById("renderSourceProbeStatus"),
  renderSourceProbeState: document.getElementById("renderSourceProbeState"),
  renderSourceSameOriginCount: document.getElementById("renderSourceSameOriginCount"),
  renderSourceStructuredCount: document.getElementById("renderSourceStructuredCount"),
  renderSourceCanvasTextCount: document.getElementById("renderSourceCanvasTextCount"),
  renderSourceConclusion: document.getElementById("renderSourceConclusion"),
  armRenderSourceProbeButton: document.getElementById("armRenderSourceProbe"),
  finalizeRenderSourceProbeButton: document.getElementById("finalizeRenderSourceProbe"),
  clearRenderSourceProbeButton: document.getElementById("clearRenderSourceProbe"),
};

const viewState = {
  duplicateSampleCount: 0,
  lastScanDuplicate: false,
  scanInFlight: false,
  pairInFlight: false,
  diagnosticInFlight: false,
  diagnosticV2InFlight: false,
  fieldReadInFlight: false,
  graphicalCaptureInFlight: false,
  graphicalCaptureAction: "",
  graphicalCaptureSnapshot: null,
  graphicalCaptureRenderToken: 0,
  latestGraphicalCaptureRenderToken: 0,
  graphicalCaptureAttemptGeneration: 0,
  graphicalCaptureTrace: null,
  graphicalPendingSegment: null,
  graphicalSegments: [],
  canvasCaptureInFlight: false,
  canvasCaptureAction: "",
  canvasCaptureSnapshot: null,
  canvasCaptureGeneration: 0,
  canvasSegments: [],
  renderSourceProbeInFlight: false,
  renderSourceProbeAction: "",
  renderSourceProbeSnapshot: null,
  diagnosticV2Generation: 0,
  activePairId: "",
};

const V2_DIAGNOSTIC_DOWNLOAD_FILENAME = "dom_structure_diagnostic.v2.json";
const V2_DIAGNOSTIC_MESSAGE_TIMEOUT_MS = 6000;
const GRAPHICAL_CAPTURE_RESPONSE_SCHEMA_VERSION = "graphical_detail_capture_response.v1";
const GRAPHICAL_CAPTURE_SEGMENT_SCHEMA_VERSION = "graphical_detail_capture_segment.v1";
const GRAPHICAL_CAPTURE_MESSAGE_TIMEOUT_MS = 8000;
const GRAPHICAL_CAPTURE_MAX_DATA_URL_LENGTH = 8 * 1024 * 1024;
const CANVAS_CAPTURE_MESSAGE_TIMEOUT_MS = 10000;
const CANVAS_CAPTURE_MAX_DATA_URL_LENGTH = 12 * 1024 * 1024;
const V2_DIAGNOSTIC_STATES = Object.freeze({
  IDLE: "IDLE",
  CHECKING_STATE: "CHECKING_STATE",
  REQUESTING_CAPTURE: "REQUESTING_CAPTURE",
  VALIDATING_RESPONSE: "VALIDATING_RESPONSE",
  TRIGGERING_DOWNLOAD: "TRIGGERING_DOWNLOAD",
  DOWNLOAD_TRIGGERED: "DOWNLOAD_TRIGGERED",
  FAILED: "FAILED",
  CONSUMED: "CONSUMED",
});
const V2_DIAGNOSTIC_STATUS = Object.freeze({
  AVAILABLE: "V2_DIAGNOSTIC_AVAILABLE",
  REQUEST_IN_PROGRESS: "V2_DIAGNOSTIC_REQUEST_IN_PROGRESS",
  CONSUMED: "V2_DIAGNOSTIC_CONSUMED",
  STATE_UNAVAILABLE: "V2_DIAGNOSTIC_STATE_UNAVAILABLE",
});

const V2_DIAGNOSTIC_ERROR_TEXT = Object.freeze({
  V2_BUTTON_ELEMENT_NOT_FOUND: "V2_BUTTON_ELEMENT_NOT_FOUND",
  V2_EVENT_HANDLER_NOT_BOUND: "V2_EVENT_HANDLER_NOT_BOUND",
  V2_DIAGNOSTIC_STATE_QUERY_FAILED: "V2_DIAGNOSTIC_STATE_QUERY_FAILED",
  V2_DIAGNOSTIC_ALREADY_CONSUMED: "V2_DIAGNOSTIC_ALREADY_CONSUMED",
  V2_DIAGNOSTIC_REQUEST_IN_PROGRESS: "V2_DIAGNOSTIC_REQUEST_IN_PROGRESS",
  V2_PROTOCOL_REQUEST_REJECTED: "V2_PROTOCOL_REQUEST_REJECTED",
  V2_BACKGROUND_NO_RESPONSE: "V2_BACKGROUND_NO_RESPONSE",
  V2_CONTENT_NO_RESPONSE: "V2_CONTENT_NO_RESPONSE",
  V2_RUNTIME_LAST_ERROR: "V2_RUNTIME_LAST_ERROR",
  V2_RESPONSE_SCHEMA_INVALID: "V2_RESPONSE_SCHEMA_INVALID",
  V2_REPORT_SCHEMA_INVALID: "V2_REPORT_SCHEMA_INVALID",
  V2_REPORT_PRIVACY_VALIDATION_FAILED: "V2_REPORT_PRIVACY_VALIDATION_FAILED",
  V2_BLOB_CREATION_FAILED: "V2_BLOB_CREATION_FAILED",
  V2_OBJECT_URL_CREATION_FAILED: "V2_OBJECT_URL_CREATION_FAILED",
  V2_DOWNLOAD_TRIGGER_FAILED: "V2_DOWNLOAD_TRIGGER_FAILED",
  V2_DIAGNOSTIC_CONSUMED_WITHOUT_CONFIRMED_DOWNLOAD: "V2_DIAGNOSTIC_CONSUMED_WITHOUT_CONFIRMED_DOWNLOAD",
  V2_UNEXPECTED_FAILURE: "V2_UNEXPECTED_FAILURE",
});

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

function v2FixedError(errorCode, extra = {}) {
  return {
    ok: false,
    error_code: V2_DIAGNOSTIC_ERROR_TEXT[errorCode] || "V2_UNEXPECTED_FAILURE",
    diagnostic_only: true,
    counts_for_evidence: false,
    real_selector_frozen: false,
    ...extra,
  };
}

function v2OperationText(errorCode) {
  return `导出失败：${BossUiTextZhCn.errorText(errorCode)}\n错误码：${errorCode}`;
}

function setV2DiagnosticUi(state, options = {}) {
  const statusNode = fields.redactedDomStructureV2Status;
  const button = fields.exportRedactedDomStructureSampleV2Button;
  const errorCode = options.error_code || "";
  const textByState = {
    [V2_DIAGNOSTIC_STATES.IDLE]: "准备导出一次扩展范围脱敏结构样本",
    [V2_DIAGNOSTIC_STATES.CHECKING_STATE]: "正在检查一次性授权状态…",
    [V2_DIAGNOSTIC_STATES.REQUESTING_CAPTURE]: "正在生成脱敏结构样本…",
    [V2_DIAGNOSTIC_STATES.VALIDATING_RESPONSE]: "正在校验脱敏结构样本…",
    [V2_DIAGNOSTIC_STATES.TRIGGERING_DOWNLOAD]: "正在准备本地下载…",
    [V2_DIAGNOSTIC_STATES.DOWNLOAD_TRIGGERED]: "已触发下载，请将 JSON 文件发回",
    [V2_DIAGNOSTIC_STATES.CONSUMED]: "本次诊断已消费，不能再次采集",
    [V2_DIAGNOSTIC_STATES.FAILED]: `导出失败：${BossUiTextZhCn.errorText(errorCode)}`,
  };
  if (statusNode) setText(statusNode, textByState[state] || textByState[V2_DIAGNOSTIC_STATES.IDLE]);
  if (button) {
    const busy = [
      V2_DIAGNOSTIC_STATES.CHECKING_STATE,
      V2_DIAGNOSTIC_STATES.REQUESTING_CAPTURE,
      V2_DIAGNOSTIC_STATES.VALIDATING_RESPONSE,
      V2_DIAGNOSTIC_STATES.TRIGGERING_DOWNLOAD,
    ].includes(state);
    button.disabled = busy || state === V2_DIAGNOSTIC_STATES.CONSUMED || options.disabled === true;
  }
  if (state === V2_DIAGNOSTIC_STATES.FAILED && errorCode) renderPreview(v2OperationText(errorCode));
  if (state === V2_DIAGNOSTIC_STATES.CONSUMED && errorCode) renderPreview(v2OperationText(errorCode));
  if (state === V2_DIAGNOSTIC_STATES.DOWNLOAD_TRIGGERED) {
    renderPreview(`已触发下载：${V2_DIAGNOSTIC_DOWNLOAD_FILENAME}\n请将 JSON 文件发回；本文件不计入 selector 证据，不冻结规则，不授权 M2-B。`);
  }
}

function normalizeV2DiagnosticStatus(diagnostic = {}) {
  if (diagnostic.status === V2_DIAGNOSTIC_STATUS.STATE_UNAVAILABLE) return V2_DIAGNOSTIC_STATUS.STATE_UNAVAILABLE;
  if (diagnostic.consumed === true || diagnostic.status === V2_DIAGNOSTIC_STATUS.CONSUMED) return V2_DIAGNOSTIC_STATUS.CONSUMED;
  if (diagnostic.in_flight === true || diagnostic.status === V2_DIAGNOSTIC_STATUS.REQUEST_IN_PROGRESS) return V2_DIAGNOSTIC_STATUS.REQUEST_IN_PROGRESS;
  return V2_DIAGNOSTIC_STATUS.AVAILABLE;
}

function renderV2DiagnosticStoredState(diagnostic = {}) {
  const status = normalizeV2DiagnosticStatus(diagnostic);
  if (status === V2_DIAGNOSTIC_STATUS.CONSUMED) {
    setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.CONSUMED);
    return;
  }
  if (status === V2_DIAGNOSTIC_STATUS.REQUEST_IN_PROGRESS) {
    setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.REQUESTING_CAPTURE, { disabled: true });
    return;
  }
  if (status === V2_DIAGNOSTIC_STATUS.STATE_UNAVAILABLE) {
    setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.FAILED, { error_code: "V2_DIAGNOSTIC_STATE_QUERY_FAILED", disabled: true });
    return;
  }
  setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.IDLE, { disabled: viewState.diagnosticV2InFlight });
}

function mapV2BackgroundError(errorCode) {
  if (!errorCode) return "V2_UNEXPECTED_FAILURE";
  if (errorCode === "V2_DIAGNOSTIC_ALREADY_CONSUMED") return "V2_DIAGNOSTIC_ALREADY_CONSUMED";
  if (errorCode === "V2_DIAGNOSTIC_IN_PROGRESS" || errorCode === "V2_DIAGNOSTIC_REQUEST_IN_PROGRESS") return "V2_DIAGNOSTIC_REQUEST_IN_PROGRESS";
  if (["EMPTY_BACKGROUND_RESPONSE", "BACKGROUND_ERROR"].includes(errorCode)) return "V2_BACKGROUND_NO_RESPONSE";
  if (["EMPTY_CONTENT_RESPONSE", "MESSAGE_TIMEOUT", "MESSAGE_RECEIVER_MISSING", "MESSAGE_PORT_CLOSED"].includes(errorCode)) return "V2_CONTENT_NO_RESPONSE";
  if (errorCode === "V2_DOM_STRUCTURE_DIAGNOSTIC_INVALID") return "V2_REPORT_SCHEMA_INVALID";
  if (errorCode === "RUNTIME_MESSAGE_FAILED") return "V2_RUNTIME_LAST_ERROR";
  return errorCode;
}

function sendV2DiagnosticMessage(type, payload = {}, options = {}) {
  const request = message(type, payload);
  const validation = BossMessageProtocol.validateMessage(request, "side_panel");
  if (!validation.ok) return Promise.resolve(v2FixedError("V2_PROTOCOL_REQUEST_REJECTED"));
  const timeoutMs = Number(options.timeout_ms || V2_DIAGNOSTIC_MESSAGE_TIMEOUT_MS);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (response) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(response);
    };
    const timer = setTimeout(() => finish(v2FixedError("V2_BACKGROUND_NO_RESPONSE")), timeoutMs);
    try {
      chrome.runtime.sendMessage(request, (response) => {
        if (chrome.runtime.lastError) {
          finish(v2FixedError("V2_RUNTIME_LAST_ERROR"));
          return;
        }
        if (!response) {
          finish(v2FixedError("V2_BACKGROUND_NO_RESPONSE"));
          return;
        }
        finish(response);
      });
    } catch (_error) {
      finish(v2FixedError("V2_RUNTIME_LAST_ERROR"));
    }
  });
}

function v2DiagnosticConsumedFrom(response = {}) {
  const state = response.redacted_dom_structure_diagnostic_v2 || response.diagnostic_state || {};
  return state.consumed === true || state.status === V2_DIAGNOSTIC_STATUS.CONSUMED;
}

function parseV2ReportFromResponse(response = {}) {
  if (response.report && typeof response.report === "object") return { ok: true, report: response.report };
  if (typeof response.json !== "string" || !response.json.trim()) return v2FixedError("V2_RESPONSE_SCHEMA_INVALID");
  try {
    return { ok: true, report: JSON.parse(response.json) };
  } catch (_error) {
    return v2FixedError("V2_REPORT_SCHEMA_INVALID");
  }
}

function validateV2DiagnosticReport(report) {
  if (!report || typeof report !== "object") return v2FixedError("V2_REPORT_SCHEMA_INVALID");
  if (report.schema_version !== "dom_structure_diagnostic.v2"
    || report.diagnostic_only !== true
    || report.counts_for_evidence !== false
    || report.real_selector_frozen !== false) {
    return v2FixedError("V2_REPORT_SCHEMA_INVALID");
  }
  const privacy = report.privacy || {};
  if (privacy.raw_text_exported === true
    || privacy.selector_exported === true
    || privacy.dom_path_exported === true
    || privacy.coordinate_exported === true
    || privacy.html_exported === true
    || privacy.storage_exported === true
    || privacy.cookie_exported === true
    || privacy.field_value_exported === true) {
    return v2FixedError("V2_REPORT_PRIVACY_VALIDATION_FAILED");
  }
  const forbiddenKeys = new Set([
    "raw_text", "innerText", "textContent", "selector", "xpath", "dom_path", "html",
    "cookie", "cookies", "storage", "headers", "url_query", "platform_id", "field_value", "salt",
  ]);
  const stack = [report];
  while (stack.length) {
    const item = stack.pop();
    if (!item || typeof item !== "object") continue;
    if (Array.isArray(item)) {
      item.forEach((child) => stack.push(child));
      continue;
    }
    for (const key of Object.keys(item)) {
      if (forbiddenKeys.has(key)) return v2FixedError("V2_REPORT_PRIVACY_VALIDATION_FAILED");
      stack.push(item[key]);
    }
  }
  return { ok: true };
}

function stringifyV2DiagnosticReport(report) {
  try {
    return { ok: true, json: `${JSON.stringify(report, null, 2)}\n` };
  } catch (_error) {
    return v2FixedError("V2_REPORT_SCHEMA_INVALID");
  }
}

function triggerV2DiagnosticDownload(report) {
  const validation = validateV2DiagnosticReport(report);
  if (!validation.ok) return validation;
  const serialized = stringifyV2DiagnosticReport(report);
  if (!serialized.ok) return serialized;
  let blob = null;
  let url = "";
  let link = null;
  try {
    try {
      blob = new Blob([serialized.json], { type: "application/json" });
    } catch (_error) {
      return v2FixedError("V2_BLOB_CREATION_FAILED");
    }
    try {
      url = URL.createObjectURL(blob);
    } catch (_error) {
      return v2FixedError("V2_OBJECT_URL_CREATION_FAILED");
    }
    link = document.createElement("a");
    link.href = url;
    link.download = V2_DIAGNOSTIC_DOWNLOAD_FILENAME;
    link.rel = "noopener";
    if (document.body && typeof document.body.appendChild === "function") document.body.appendChild(link);
    if (!link || typeof link.click !== "function") return v2FixedError("V2_DOWNLOAD_TRIGGER_FAILED");
    try {
      link.click();
    } catch (_error) {
      return v2FixedError("V2_DOWNLOAD_TRIGGER_FAILED");
    }
    return { ok: true, filename: V2_DIAGNOSTIC_DOWNLOAD_FILENAME };
  } finally {
    if (link && typeof link.remove === "function") link.remove();
    if (url) setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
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
  if (!element) return;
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
  if (!list) return;
  const key = document.createElement("dt");
  const data = document.createElement("dd");
  key.textContent = label;
  data.textContent = value || "未读取到字段";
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

function appendMissingExperience(container) {
  if (!container) return;
  const note = document.createElement("p");
  note.className = "inline-note";
  note.textContent = "未读取到字段";
  container.appendChild(note);
}

function emptyCandidateVisibleFieldsPayload(reasonCode = "READER_NOT_INVOKED") {
  return {
    candidate_visible_fields: {
      schema_version: "candidate_visible_fields.v1",
      captured_at: "",
      source: "VISIBLE_PRE_EXCHANGE_DETAIL",
      fields: {},
      work_experiences: [],
      project_experiences: [],
      education_experiences: [],
      warnings: [],
      rejected_sensitive_value_count: 0,
      field_count: 0,
    },
    candidate_visible_fields_summary: {
      schema_version: "candidate_visible_fields.v1",
      available: false,
      field_count: 0,
      work_experience_count: 0,
      project_experience_count: 0,
      education_experience_count: 0,
      warning_count: 0,
      rejected_sensitive_value_count: 0,
      storage_scope: "side_panel_memory",
      exported_in_redacted_report: false,
    },
    candidate_visible_fields_pipeline: {
      schema_version: "candidate_visible_fields_pipeline.v2",
      extract_invoked: false,
      content_payload_field_count: 0,
      background_received_field_count: 0,
      session_saved_field_count: 0,
      status_returned_field_count: 0,
      panel_rendered_field_count: 0,
      text_exported: false,
      selector_exported: false,
      dom_exported: false,
    },
    candidate_visible_field_read_status: {
      schema_version: "candidate_visible_field_read_status.v1",
      reader_invoked: false,
      content_response_received: false,
      extracted_field_count: 0,
      background_field_count: 0,
      side_panel_field_count: 0,
      reason_code: reasonCode,
      text_exported: false,
      selector_exported: false,
      dom_exported: false,
    },
  };
}

function safeCount(value) {
  const count = Number(value || 0);
  return Number.isFinite(count) && count > 0 ? count : 0;
}

function normalizeCandidateFieldReadStatus(status = {}, renderedCount = 0) {
  const source = status && typeof status === "object" ? status : {};
  return {
    schema_version: "candidate_visible_field_read_status.v1",
    reader_invoked: source.reader_invoked === true,
    content_response_received: source.content_response_received === true,
    extracted_field_count: safeCount(source.extracted_field_count),
    background_field_count: safeCount(source.background_field_count),
    side_panel_field_count: safeCount(renderedCount || source.side_panel_field_count),
    reason_code: typeof source.reason_code === "string" && source.reason_code ? source.reason_code : "READER_NOT_INVOKED",
    text_exported: false,
    selector_exported: false,
    dom_exported: false,
  };
}

function renderCandidateFieldReadStatus(status = {}, renderedCount = 0, overrideText = "") {
  const normalized = normalizeCandidateFieldReadStatus(status, renderedCount);
  if (overrideText) {
    setText(fields.candidateFieldsStatus, overrideText);
    return normalized;
  }
  if (normalized.reason_code === "OK" && normalized.side_panel_field_count > 0) {
    setText(fields.candidateFieldsStatus, `已读取 ${normalized.side_panel_field_count} 个字段；仅当前 Side Panel 会话展示。`);
    return normalized;
  }
  setText(fields.candidateFieldsStatus, `未读取到字段：${BossUiTextZhCn.errorText(normalized.reason_code)}`);
  return normalized;
}

function renderCandidateVisibleFields(payload = {}) {
  const candidate = payload.candidate_visible_fields || {};
  const summary = payload.candidate_visible_fields_summary || {};
  const candidateFields = candidate.fields || {};
  fields.candidateBasicList.textContent = "";
  fields.candidateExpectationList.textContent = "";
  fields.candidateWorkExperiences.textContent = "";
  fields.candidateProjectExperiences.textContent = "";
  fields.candidateEducationExperiences.textContent = "";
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
  const workExperiences = Array.isArray(candidate.work_experiences) ? candidate.work_experiences : [];
  const projectExperiences = Array.isArray(candidate.project_experiences) ? candidate.project_experiences : [];
  const educationExperiences = Array.isArray(candidate.education_experiences) ? candidate.education_experiences : [];
  if (!workExperiences.length) appendMissingExperience(fields.candidateWorkExperiences);
  workExperiences.forEach((item) => {
    appendCandidateExperienceCard(
      fields.candidateWorkExperiences,
      [item.company, item.role],
      [item.department, item.tenure, Array.isArray(item.skill_tags) ? item.skill_tags.join(" · ") : ""],
      item.description,
      "工作经历",
    );
  });
  if (!projectExperiences.length) appendMissingExperience(fields.candidateProjectExperiences);
  projectExperiences.forEach((item) => {
    appendCandidateExperienceCard(
      fields.candidateProjectExperiences,
      [item.project_name],
      [item.role, item.tenure],
      item.description,
      "项目经历",
    );
  });
  if (!educationExperiences.length) appendMissingExperience(fields.candidateEducationExperiences);
  educationExperiences.forEach((item) => {
    appendCandidateExperienceCard(
      fields.candidateEducationExperiences,
      [item.school],
      [item.major, item.degree, item.tenure],
      "",
      "教育经历",
    );
  });
  const count = Number(summary.field_count || candidate.field_count || 0);
  const warningCount = Number(summary.warning_count || (Array.isArray(candidate.warnings) ? candidate.warnings.length : 0));
  const rejectedCount = Number(summary.rejected_sensitive_value_count || candidate.rejected_sensitive_value_count || 0);
  setText(fields.candidateFieldsStatus, count > 0
    ? `已读取 ${count} 个可见字段；仅当前 Side Panel 会话展示，不进入 Storage 或脱敏报告。${rejectedCount ? ` 已过滤 ${rejectedCount} 个敏感片段。` : ""}${warningCount ? ` ${warningCount} 条字段警告。` : ""}`
    : "未读取到字段");
  return count;
}

function revokeGraphicalObjectUrl(url) {
  if (url && typeof URL !== "undefined" && URL && typeof URL.revokeObjectURL === "function") URL.revokeObjectURL(url);
}

function clearGraphicalPendingPreview() {
  if (viewState.graphicalPendingSegment && viewState.graphicalPendingSegment.object_url) {
    revokeGraphicalObjectUrl(viewState.graphicalPendingSegment.object_url);
  }
  viewState.graphicalPendingSegment = null;
}

function clearGraphicalLocalSegments() {
  clearGraphicalPendingPreview();
  viewState.graphicalSegments.forEach((segment) => revokeGraphicalObjectUrl(segment.object_url));
  viewState.graphicalSegments = [];
}

function regionText(region = {}) {
  if (!region || !region.width || !region.height) return "未选择";
  return `${Math.round(region.width)}×${Math.round(region.height)} @ ${Math.round(region.x)},${Math.round(region.y)}`;
}

function nextGraphicalCaptureRenderToken() {
  viewState.graphicalCaptureRenderToken += 1;
  viewState.latestGraphicalCaptureRenderToken = viewState.graphicalCaptureRenderToken;
  return viewState.graphicalCaptureRenderToken;
}

function hasValidGraphicalRegion(region) {
  return !!region && Number(region.width || 0) > 0 && Number(region.height || 0) > 0;
}

function validateGraphicalRegionForCapture(region = {}, capture = {}) {
  if (!region) return "CAPTURE_REGION_MISSING";
  const values = [region.x, region.y, region.width, region.height, region.viewport_width, region.viewport_height]
    .map((value) => Number(value || 0));
  if (!values.every((value) => Number.isFinite(value))) return "CAPTURE_REGION_INVALID";
  const minWidth = Number(capture.min_region_width || 80);
  const minHeight = Number(capture.min_region_height || 80);
  if (values[2] < minWidth || values[3] < minHeight) return "CAPTURE_REGION_INVALID";
  if (values[4] <= 0 || values[5] <= 0) return "CAPTURE_REGION_INVALID";
  if (values[0] < 0 || values[1] < 0 || values[0] + values[2] > values[4] || values[1] + values[3] > values[5]) {
    return "CAPTURE_REGION_INVALID";
  }
  return "";
}

function createGraphicalCaptureRequestId() {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== "undefined" && crypto && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  }
  const random = Array.from(bytes).map((item) => item.toString(16).padStart(2, "0")).join("") || Math.random().toString(16).slice(2, 10);
  return `gcap-${Date.now().toString(36)}-${random}`;
}

function isGraphicalCaptureDataUrl(value) {
  return typeof value === "string"
    && value.length > 0
    && value.length <= GRAPHICAL_CAPTURE_MAX_DATA_URL_LENGTH
    && /^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/=]+$/i.test(value);
}

function validateGraphicalCaptureResponse(response = {}, requestId = "") {
  if (!response || typeof response !== "object") return { ok: false, error_code: "BACKGROUND_NO_RESPONSE" };
  if (response.ok === false) {
    return {
      ok: false,
      error_code: response.reason_code || response.error_code || "BACKGROUND_BAD_SCHEMA",
      response,
    };
  }
  if (response.ok !== true || response.schema !== GRAPHICAL_CAPTURE_RESPONSE_SCHEMA_VERSION) {
    return { ok: false, error_code: "BACKGROUND_BAD_SCHEMA", response };
  }
  if (!response.request_id || response.request_id !== requestId) {
    return { ok: false, error_code: "CAPTURE_SESSION_MISMATCH", response };
  }
  if (!isGraphicalCaptureDataUrl(response.image_data_url)) {
    return { ok: false, error_code: "INVALID_CAPTURE_DATA_URL", response };
  }
  const width = Number(response.captured_width || 0);
  const height = Number(response.captured_height || 0);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { ok: false, error_code: "BACKGROUND_BAD_SCHEMA", response };
  }
  return {
    ok: true,
    request_id: response.request_id,
    image_data_url: response.image_data_url,
    captured_width: width,
    captured_height: height,
    response,
  };
}

function decodeGraphicalCaptureImage(dataUrl, options = {}) {
  const timeoutMs = Number(options.timeout_ms || GRAPHICAL_CAPTURE_MESSAGE_TIMEOUT_MS);
  const decodeWithBitmap = async () => {
    if (typeof fetch !== "function" || typeof createImageBitmap !== "function") throw new Error("IMAGE_DECODE_FAILED");
    const response = await fetch(dataUrl);
    const blob = response && typeof response.blob === "function" ? await response.blob() : null;
    const bitmap = await createImageBitmap(blob);
    const width = Number(bitmap && bitmap.width || 0);
    const height = Number(bitmap && bitmap.height || 0);
    if (!width || !height) throw new Error("IMAGE_DECODE_FAILED");
    return { image: bitmap, width, height, close: () => { if (typeof bitmap.close === "function") bitmap.close(); } };
  };
  const decodeWithImage = () => new Promise((resolve, reject) => {
    if (typeof Image !== "function") {
      reject(new Error("IMAGE_DECODE_FAILED"));
      return;
    }
    const image = new Image();
    const timer = setTimeout(() => reject(new Error("IMAGE_DECODE_FAILED")), timeoutMs);
    image.onload = () => {
      clearTimeout(timer);
      const width = Number(image.naturalWidth || image.width || 0);
      const height = Number(image.naturalHeight || image.height || 0);
      if (!width || !height) {
        reject(new Error("IMAGE_DECODE_FAILED"));
        return;
      }
      resolve({ image, width, height, close: () => {} });
    };
    image.onerror = () => {
      clearTimeout(timer);
      reject(new Error("IMAGE_DECODE_FAILED"));
    };
    image.src = dataUrl;
  });
  return decodeWithBitmap().catch(() => decodeWithImage());
}

function computeGraphicalCropRect(region = {}, imageWidth, imageHeight) {
  const viewportWidth = Number(region.viewport_width || 0);
  const viewportHeight = Number(region.viewport_height || 0);
  if (!viewportWidth || !viewportHeight || !imageWidth || !imageHeight) throw new Error("CROP_REGION_OUT_OF_BOUNDS");
  const scaleX = imageWidth / viewportWidth;
  const scaleY = imageHeight / viewportHeight;
  const sx = Math.max(0, Math.min(imageWidth - 1, Math.round(Number(region.x || 0) * scaleX)));
  const sy = Math.max(0, Math.min(imageHeight - 1, Math.round(Number(region.y || 0) * scaleY)));
  const sw = Math.max(0, Math.min(imageWidth - sx, Math.round(Number(region.width || 0) * scaleX)));
  const sh = Math.max(0, Math.min(imageHeight - sy, Math.round(Number(region.height || 0) * scaleY)));
  if (sw <= 0 || sh <= 0) throw new Error("CROP_REGION_OUT_OF_BOUNDS");
  return { sx, sy, sw, sh, scaleX, scaleY };
}

function canvasToBlob(canvas) {
  if (canvas && typeof canvas.convertToBlob === "function") {
    return canvas.convertToBlob({ type: "image/png" });
  }
  if (canvas && typeof canvas.toBlob === "function") {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) reject(new Error("BLOB_CREATION_FAILED"));
        else resolve(blob);
      }, "image/png");
    });
  }
  throw new Error("BLOB_CREATION_FAILED");
}

async function cropGraphicalCaptureImage(decoded, region) {
  const imageWidth = Number(decoded && decoded.width || 0);
  const imageHeight = Number(decoded && decoded.height || 0);
  const rect = computeGraphicalCropRect(region, imageWidth, imageHeight);
  let canvas = null;
  if (typeof OffscreenCanvas === "function") {
    canvas = new OffscreenCanvas(rect.sw, rect.sh);
  } else if (typeof document !== "undefined" && document && typeof document.createElement === "function") {
    canvas = document.createElement("canvas");
    canvas.width = rect.sw;
    canvas.height = rect.sh;
  }
  if (!canvas) throw new Error("IMAGE_CROP_FAILED");
  const context = canvas.getContext && canvas.getContext("2d");
  if (!context || typeof context.drawImage !== "function") throw new Error("IMAGE_CROP_FAILED");
  try {
    context.drawImage(decoded.image, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, rect.sw, rect.sh);
  } catch (_error) {
    throw new Error("IMAGE_CROP_FAILED");
  }
  const blob = await canvasToBlob(canvas).catch((error) => {
    throw new Error(error && error.message ? error.message : "BLOB_CREATION_FAILED");
  });
  if (!blob) throw new Error("BLOB_CREATION_FAILED");
  return {
    blob,
    width: rect.sw,
    height: rect.sh,
    byte_size: Number(blob.size || 0),
    crop_rect: rect,
  };
}

function createGraphicalObjectUrl(blob) {
  try {
    return URL.createObjectURL(blob);
  } catch (_error) {
    throw new Error("OBJECT_URL_CREATION_FAILED");
  }
}

function graphicalCaptureFailureSession(baseCapture = {}, reasonCode = "CAPTURE_FAILED") {
  return {
    ...baseCapture,
    status: "FAILED",
    reason_code: reasonCode,
    completed: false,
  };
}

function renderGraphicalCaptureFailure(baseCapture, reasonCode, stage, renderToken) {
  const failed = graphicalCaptureFailureSession(baseCapture, reasonCode);
  viewState.graphicalCaptureTrace = {
    ...(viewState.graphicalCaptureTrace || {}),
    failure_stage: stage || "UNKNOWN",
    reason_code: reasonCode,
  };
  renderGraphicalCaptureSession(failed, { graphicalRenderToken: renderToken });
  renderPreview(`图形详情截图失败\n阶段：${stage || "UNKNOWN"}\n错误码：${reasonCode}\n${BossUiTextZhCn.errorText(reasonCode)}`);
}

function defaultGraphicalCaptureAdapters() {
  const injected = typeof globalThis !== "undefined" && globalThis.__BossGraphicalCaptureAdapters
    ? globalThis.__BossGraphicalCaptureAdapters
    : {};
  return {
    createRequestId: createGraphicalCaptureRequestId,
    now: () => new Date().toISOString(),
    sendCaptureRequest: (payload) => sendWithTimeout("CAPTURE_GRAPHICAL_DETAIL_SEGMENT", payload, {
      timeout_ms: GRAPHICAL_CAPTURE_MESSAGE_TIMEOUT_MS,
      timeout_error_code: "CAPTURE_REQUEST_TIMEOUT",
      empty_response_code: "BACKGROUND_NO_RESPONSE",
    }),
    decodeImage: decodeGraphicalCaptureImage,
    cropImage: cropGraphicalCaptureImage,
    createObjectUrl: createGraphicalObjectUrl,
    commitSegment: (segment, payload) => sendWithTimeout("ADD_GRAPHICAL_DETAIL_SEGMENT", {
      request_id: payload.request_id,
      segment_metadata: segment.metadata,
    }, {
      timeout_ms: GRAPHICAL_CAPTURE_MESSAGE_TIMEOUT_MS,
      timeout_error_code: "CAPTURE_REQUEST_TIMEOUT",
      empty_response_code: "BACKGROUND_NO_RESPONSE",
    }),
    ...injected,
  };
}

function buildGraphicalCaptureSnapshot(session = {}) {
  const capture = session && typeof session === "object" ? session : {};
  const region = capture.region || null;
  const remoteSegmentCount = Number(capture.segment_count || 0);
  const localSegmentCount = viewState.graphicalSegments.length;
  const segmentCount = Number.isFinite(remoteSegmentCount) && remoteSegmentCount > 0
    ? remoteSegmentCount
    : localSegmentCount;
  const maxSegments = Number(capture.max_segments || 6);
  const pending = !!viewState.graphicalPendingSegment || !!capture.pending_segment;
  return {
    capture,
    region,
    regionReady: hasValidGraphicalRegion(region),
    segmentCount,
    maxSegments: Number.isFinite(maxSegments) && maxSegments > 0 ? maxSegments : 6,
    pending,
    completed: capture.completed === true || capture.status === "COMPLETE",
    inFlight: !!viewState.graphicalCaptureInFlight,
    action: viewState.graphicalCaptureAction || "",
    pageValid: capture.page_valid !== false,
  };
}

function deriveGraphicalCaptureControls(snapshot = {}) {
  const limitReached = Number(snapshot.segmentCount || 0) >= Number(snapshot.maxSegments || 6);
  const inFlight = snapshot.inFlight === true;
  const regionReady = snapshot.regionReady === true;
  const pageValid = snapshot.pageValid !== false;
  return {
    canSelectRegion: !inFlight,
    canCaptureCurrent: regionReady && pageValid && !inFlight && !limitReached,
    canAddCurrent: snapshot.pending === true && !inFlight && !limitReached,
    canComplete: Number(snapshot.segmentCount || 0) > 0 && !inFlight,
    canClear: !inFlight && (regionReady || snapshot.pending === true || Number(snapshot.segmentCount || 0) > 0),
    limitReached,
  };
}

function graphicalCaptureStatusText(snapshot, controls) {
  if (snapshot.inFlight && snapshot.action === "select_region") return "请在页面上拖拽选择候选人详情区域…";
  if (snapshot.inFlight && snapshot.action === "capture_segment") return "正在截取当前屏…";
  if (snapshot.capture.status === "FAILED" && snapshot.capture.reason_code && snapshot.capture.reason_code !== "REGION_NOT_SELECTED") {
    return `图形采集未完成：${BossUiTextZhCn.errorText(snapshot.capture.reason_code)}（${snapshot.capture.reason_code}）`;
  }
  if (snapshot.completed) return `采集完成：已添加 ${snapshot.segmentCount} 张裁剪截图。`;
  if (snapshot.pending) return "已截取当前屏；确认预览后可添加当前屏。";
  if (controls.limitReached && snapshot.regionReady) return `截图数量已达到上限：${BossUiTextZhCn.errorText("CAPTURE_SEGMENT_LIMIT_REACHED")}`;
  if (snapshot.regionReady) return "已选择详情区域；可以截取当前屏。";
  return "尚未选择详情截图区域。";
}

function dataUrlToBlob(dataUrl) {
  if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) throw new Error("INVALID_CAPTURE_DATA_URL");
  const parts = dataUrl.split(",");
  if (parts.length !== 2) throw new Error("INVALID_CAPTURE_DATA_URL");
  const mimeMatch = parts[0].match(/^data:([^;]+);base64$/i);
  if (!mimeMatch) throw new Error("INVALID_CAPTURE_DATA_URL");
  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: mimeMatch[1] });
}

function renderGraphicalCaptureSegments() {
  const list = fields.graphicalCaptureSegments;
  if (!list) return;
  list.textContent = "";
  viewState.graphicalSegments.forEach((segment, index) => {
    const item = document.createElement("li");
    item.className = "graphical-segment-item";
    const label = document.createElement("span");
    label.textContent = `截图 ${index + 1} · ${regionText(segment.region)} · ${segment.byte_size || 0} bytes`;
    const image = document.createElement("img");
    image.className = "graphical-segment-preview";
    image.alt = `候选人详情裁剪预览 ${index + 1}`;
    image.src = segment.object_url;
    item.appendChild(label);
    item.appendChild(image);
    list.appendChild(item);
  });
}

function sendWithTimeout(type, payload = {}, options = {}) {
  const timeoutMs = Number(options.timeout_ms || GRAPHICAL_CAPTURE_MESSAGE_TIMEOUT_MS);
  const timeoutCode = options.timeout_error_code || "CAPTURE_REQUEST_TIMEOUT";
  const emptyCode = options.empty_response_code || "BACKGROUND_NO_RESPONSE";
  return new Promise((resolve) => {
    let settled = false;
    let timer = null;
    const finish = (response) => {
      if (settled) return;
      settled = true;
      if (timer !== null) clearTimeout(timer);
      resolve(response);
    };
    timer = setTimeout(() => finish({ ok: false, error_code: timeoutCode }), timeoutMs);
    try {
      chrome.runtime.sendMessage(message(type, payload), (response) => {
        if (chrome.runtime.lastError) {
          finish({ ok: false, error_code: "RUNTIME_MESSAGE_FAILED", error: chrome.runtime.lastError.message });
          return;
        }
        finish(response || { ok: false, error_code: emptyCode });
      });
    } catch (_error) {
      finish({ ok: false, error_code: "RUNTIME_MESSAGE_FAILED" });
    }
  });
}

function renderGraphicalCaptureSession(session = {}, options = {}) {
  const renderToken = Number(options.graphicalRenderToken || 0);
  if (renderToken && renderToken < viewState.latestGraphicalCaptureRenderToken) return false;
  if (renderToken) viewState.latestGraphicalCaptureRenderToken = renderToken;
  const snapshot = buildGraphicalCaptureSnapshot(session);
  const controls = deriveGraphicalCaptureControls(snapshot);
  const capture = snapshot.capture;
  const region = snapshot.region;
  const segmentCount = snapshot.segmentCount;
  const pending = snapshot.pending;
  viewState.graphicalCaptureSnapshot = capture;
  setText(fields.graphicalRegionSummary, regionText(region));
  setText(fields.graphicalSegmentSummary, String(segmentCount));
  setText(fields.graphicalCaptureStatus, graphicalCaptureStatusText(snapshot, controls));
  if (fields.selectGraphicalDetailRegionButton) fields.selectGraphicalDetailRegionButton.disabled = !controls.canSelectRegion;
  if (fields.captureGraphicalDetailScreenButton) fields.captureGraphicalDetailScreenButton.disabled = !controls.canCaptureCurrent;
  if (fields.addGraphicalDetailScreenButton) fields.addGraphicalDetailScreenButton.disabled = !controls.canAddCurrent;
  if (fields.completeGraphicalDetailCaptureButton) fields.completeGraphicalDetailCaptureButton.disabled = !controls.canComplete;
  if (fields.clearGraphicalDetailCaptureButton) fields.clearGraphicalDetailCaptureButton.disabled = !controls.canClear;
  renderGraphicalCaptureSegments();
  return true;
}

function renderGraphicalPreviewFromCapture(response = {}, options = {}) {
  const image = response.cropped_image || {};
  const metadata = response.segment_metadata || {};
  clearGraphicalPendingPreview();
  try {
    const blob = dataUrlToBlob(image.data_url);
    const objectUrl = URL.createObjectURL(blob);
    viewState.graphicalPendingSegment = {
      object_url: objectUrl,
      region: metadata.region || (response.graphical_detail_capture && response.graphical_detail_capture.region),
      byte_size: image.byte_size || metadata.cropped_byte_size || 0,
      segment_id: metadata.segment_id || "pending",
    };
    fields.graphicalCapturePreview.textContent = "";
    const preview = document.createElement("img");
    preview.alt = "候选人详情裁剪预览";
    preview.src = objectUrl;
    fields.graphicalCapturePreview.appendChild(preview);
    renderGraphicalCaptureSession(response.graphical_detail_capture || {}, options);
    return true;
  } catch (_error) {
    renderPreview(BossUiTextZhCn.operationSummary("graphical_detail_capture", { ok: false, error_code: "INVALID_CAPTURE_DATA_URL" }));
    return false;
  }
}

function renderGraphicalCommittedPreview(segment) {
  if (!fields.graphicalCapturePreview || !segment || !segment.object_url) return;
  fields.graphicalCapturePreview.textContent = "";
  const preview = document.createElement("img");
  preview.alt = "候选人详情裁剪预览";
  preview.src = segment.object_url;
  fields.graphicalCapturePreview.appendChild(preview);
}

async function runGraphicalCaptureAttempt(session = {}, adaptersArg = null) {
  const baseCapture = session && typeof session === "object" ? session : {};
  if (viewState.graphicalCaptureInFlight) {
    const renderToken = nextGraphicalCaptureRenderToken();
    renderGraphicalCaptureFailure(baseCapture, "CAPTURE_ALREADY_IN_PROGRESS", "handler_guard", renderToken);
    return { ok: false, error_code: "CAPTURE_ALREADY_IN_PROGRESS" };
  }

  const readySnapshot = buildGraphicalCaptureSnapshot(baseCapture);
  const controls = deriveGraphicalCaptureControls(readySnapshot);
  const guardRegionError = validateGraphicalRegionForCapture(readySnapshot.region, readySnapshot.capture);
  if (guardRegionError) {
    const renderToken = nextGraphicalCaptureRenderToken();
    renderGraphicalCaptureFailure(baseCapture, guardRegionError, "canonical_snapshot_guard", renderToken);
    return { ok: false, error_code: guardRegionError };
  }
  if (controls.limitReached) {
    const renderToken = nextGraphicalCaptureRenderToken();
    renderGraphicalCaptureFailure(baseCapture, "CAPTURE_SEGMENT_LIMIT_REACHED", "canonical_snapshot_guard", renderToken);
    return { ok: false, error_code: "CAPTURE_SEGMENT_LIMIT_REACHED" };
  }
  if (!controls.canCaptureCurrent) {
    const renderToken = nextGraphicalCaptureRenderToken();
    renderGraphicalCaptureFailure(baseCapture, "CAPTURE_REGION_INVALID", "canonical_snapshot_guard", renderToken);
    return { ok: false, error_code: "CAPTURE_REGION_INVALID" };
  }

  const adapters = adaptersArg || defaultGraphicalCaptureAdapters();
  const requestId = typeof adapters.createRequestId === "function" ? adapters.createRequestId() : createGraphicalCaptureRequestId();
  const renderToken = nextGraphicalCaptureRenderToken();
  const generation = viewState.graphicalCaptureAttemptGeneration + 1;
  viewState.graphicalCaptureAttemptGeneration = generation;
  viewState.graphicalCaptureInFlight = true;
  viewState.graphicalCaptureAction = "capture_segment";
  viewState.graphicalCaptureTrace = {
    request_id: requestId,
    button_event_received: true,
    capturing_state_entered: true,
    background_request_sent: false,
    background_response_received: false,
    capture_api_invoked: false,
    capture_api_returned: false,
    data_url_validated: false,
    image_decoded: false,
    crop_completed: false,
    object_url_created: false,
    segment_committed: false,
    failure_stage: null,
    reason_code: null,
  };
  renderGraphicalCaptureSession(baseCapture, { graphicalRenderToken: renderToken });

  let objectUrl = "";
  let decoded = null;
  const fail = (reasonCode, stage) => {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = "";
    }
    if (decoded && typeof decoded.close === "function") decoded.close();
    viewState.graphicalCaptureInFlight = false;
    viewState.graphicalCaptureAction = "";
    renderGraphicalCaptureFailure(baseCapture, reasonCode, stage, renderToken);
    return { ok: false, error_code: reasonCode };
  };

  try {
    viewState.graphicalCaptureTrace.background_request_sent = true;
    const response = await adapters.sendCaptureRequest({
      request_id: requestId,
      region: readySnapshot.region,
      viewport: {
        width: Number(readySnapshot.region.viewport_width || 0),
        height: Number(readySnapshot.region.viewport_height || 0),
        device_pixel_ratio: Number(readySnapshot.region.device_pixel_ratio || 1) || 1,
      },
      segment_count: readySnapshot.segmentCount,
    });
    if (generation !== viewState.graphicalCaptureAttemptGeneration) return fail("STALE_CAPTURE_RESPONSE_IGNORED", "stale_response");
    viewState.graphicalCaptureTrace.background_response_received = true;
    const parsed = validateGraphicalCaptureResponse(response, requestId);
    if (!parsed.ok) return fail(parsed.error_code, "background_response_validation");
    viewState.graphicalCaptureTrace.capture_api_invoked = true;
    viewState.graphicalCaptureTrace.capture_api_returned = true;
    viewState.graphicalCaptureTrace.data_url_validated = true;

    try {
      decoded = await adapters.decodeImage(parsed.image_data_url, {
        request_id: requestId,
        captured_width: parsed.captured_width,
        captured_height: parsed.captured_height,
      });
    } catch (_error) {
      return fail("IMAGE_DECODE_FAILED", "image_decode");
    }
    if (generation !== viewState.graphicalCaptureAttemptGeneration) return fail("STALE_CAPTURE_RESPONSE_IGNORED", "stale_response");
    viewState.graphicalCaptureTrace.image_decoded = true;

    let cropped = null;
    try {
      cropped = await adapters.cropImage(decoded, readySnapshot.region, {
        request_id: requestId,
        captured_width: parsed.captured_width,
        captured_height: parsed.captured_height,
      });
    } catch (error) {
      const code = error && error.message === "CROP_REGION_OUT_OF_BOUNDS" ? "CROP_REGION_OUT_OF_BOUNDS"
        : (error && error.message === "BLOB_CREATION_FAILED" ? "BLOB_CREATION_FAILED" : "IMAGE_CROP_FAILED");
      return fail(code, code === "BLOB_CREATION_FAILED" ? "blob_creation" : "image_crop");
    }
    if (!cropped || !cropped.blob) return fail("IMAGE_CROP_FAILED", "image_crop");
    if (generation !== viewState.graphicalCaptureAttemptGeneration) return fail("STALE_CAPTURE_RESPONSE_IGNORED", "stale_response");
    viewState.graphicalCaptureTrace.crop_completed = true;

    try {
      objectUrl = adapters.createObjectUrl(cropped.blob);
    } catch (_error) {
      return fail("OBJECT_URL_CREATION_FAILED", "object_url_creation");
    }
    viewState.graphicalCaptureTrace.object_url_created = true;

    const capturedAt = typeof adapters.now === "function" ? adapters.now() : new Date().toISOString();
    const segmentId = `segment-${Date.now().toString(36)}-${viewState.graphicalSegments.length + 1}`;
    const metadata = {
      schema_version: GRAPHICAL_CAPTURE_SEGMENT_SCHEMA_VERSION,
      segment_id: segmentId,
      captured_at: capturedAt,
      region: readySnapshot.region,
      image_width: Number(cropped.width || 0),
      image_height: Number(cropped.height || 0),
      cropped_byte_size: Number(cropped.byte_size || (cropped.blob && cropped.blob.size) || 0),
      raw_screenshot_persisted: false,
      cropped_image_persisted: false,
    };
    const segment = {
      object_url: objectUrl,
      region: readySnapshot.region,
      byte_size: metadata.cropped_byte_size,
      segment_id: segmentId,
      metadata,
    };
    const commitResponse = await adapters.commitSegment(segment, { request_id: requestId, response: parsed.response });
    if (generation !== viewState.graphicalCaptureAttemptGeneration) return fail("STALE_CAPTURE_RESPONSE_IGNORED", "stale_response");
    if (!commitResponse || commitResponse.ok !== true) {
      return fail((commitResponse && (commitResponse.reason_code || commitResponse.error_code)) || "SEGMENT_COMMIT_FAILED", "segment_commit");
    }
    viewState.graphicalSegments.push(segment);
    viewState.graphicalPendingSegment = null;
    objectUrl = "";
    viewState.graphicalCaptureTrace.segment_committed = true;
    if (decoded && typeof decoded.close === "function") decoded.close();
    decoded = null;
    viewState.graphicalCaptureInFlight = false;
    viewState.graphicalCaptureAction = "";
    const committedCapture = commitResponse.graphical_detail_capture || {
      ...baseCapture,
      status: "SEGMENT_ADDED",
      reason_code: "OK",
      region_selected: true,
      region: readySnapshot.region,
      segments_metadata: [metadata],
    };
    renderGraphicalCommittedPreview(segment);
    renderGraphicalCaptureSession(committedCapture, { graphicalRenderToken: renderToken });
    renderPreview(BossUiTextZhCn.operationSummary("graphical_detail_capture", { ok: true }));
    return { ok: true, request_id: requestId, segment };
  } catch (_error) {
    return fail("BACKGROUND_BAD_SCHEMA", "unexpected_exception");
  }
}

function revokeCanvasObjectUrl(url) {
  if (url && typeof URL !== "undefined" && URL && typeof URL.revokeObjectURL === "function") URL.revokeObjectURL(url);
}

function clearCanvasLocalSegments() {
  viewState.canvasSegments.forEach((segment) => revokeCanvasObjectUrl(segment.object_url));
  viewState.canvasSegments = [];
}

function isCanvasDataUrl(value) {
  return typeof value === "string"
    && value.length > 0
    && value.length <= CANVAS_CAPTURE_MAX_DATA_URL_LENGTH
    && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/i.test(value);
}

function bytesText(value) {
  const bytes = Number(value || 0);
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 bytes";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${Math.round(bytes)} bytes`;
}

function buildCanvasCaptureSnapshot(session = {}) {
  const capture = session && typeof session === "object" ? session : {};
  const segments = Array.isArray(capture.segments) ? capture.segments : [];
  const segmentCount = Number(capture.segment_count || segments.length || 0);
  const maxSegments = Number(capture.max_segments || 8);
  return {
    capture,
    sessionId: typeof capture.session_id === "string" ? capture.session_id : "",
    status: capture.status || "IDLE",
    reasonCode: capture.reason_code || "",
    segmentCount,
    totalBytes: Number(capture.total_byte_size || segments.reduce((sum, item) => sum + Number(item.byte_size || 0), 0)),
    maxSegments: Number.isFinite(maxSegments) && maxSegments > 0 ? maxSegments : 8,
    completed: capture.completed === true || capture.status === "COMPLETED",
    inFlight: viewState.canvasCaptureInFlight === true || capture.in_flight === true,
    action: viewState.canvasCaptureAction || "",
  };
}

function deriveCanvasCaptureControls(snapshot = {}) {
  const busy = snapshot.inFlight === true;
  const hasSession = !!snapshot.sessionId;
  const limitReached = Number(snapshot.segmentCount || 0) >= Number(snapshot.maxSegments || 8);
  const completed = snapshot.completed === true;
  return {
    canStart: !busy,
    canCaptureCurrent: hasSession && !busy && !completed && !limitReached,
    canComplete: hasSession && !busy && !completed && Number(snapshot.segmentCount || 0) > 0,
    canUndo: hasSession && !busy && !completed && Number(snapshot.segmentCount || 0) > 0,
    canClear: !busy && (hasSession || Number(snapshot.segmentCount || 0) > 0 || snapshot.status === "FAILED"),
    limitReached,
  };
}

function canvasCaptureStatusText(snapshot, controls) {
  if (snapshot.inFlight && snapshot.action === "start") return "正在准备 Canvas 简历采集会话……";
  if (snapshot.inFlight && snapshot.action === "capture") return "正在读取当前 Canvas 画面……";
  if (snapshot.inFlight && snapshot.action === "finish") return "正在完成本次 Canvas 采集……";
  if (snapshot.inFlight && snapshot.action === "undo") return "正在撤销上一段 Canvas 画面……";
  if (snapshot.inFlight && snapshot.action === "clear") return "正在清除本次 Canvas 采集……";
  if (snapshot.status === "FAILED" && snapshot.reasonCode) return `Canvas 采集未完成：${BossUiTextZhCn.errorText(snapshot.reasonCode)}（${snapshot.reasonCode}）`;
  if (snapshot.completed) return `Canvas 采集完成：已采集 ${snapshot.segmentCount} 段。`;
  if (controls.limitReached) return `Canvas 段数已达到上限：${BossUiTextZhCn.errorText("CAPTURE_SEGMENT_LIMIT_REACHED")}`;
  if (snapshot.sessionId && snapshot.segmentCount > 0) return "已添加当前 Canvas 画面；请手动向下滚动候选人详情，再采集下一段。";
  if (snapshot.sessionId) return "Canvas 简历采集已就绪；可以采集当前简历画面。";
  return "尚未开始 Canvas 简历采集；如果后台被回收，请重新开始。";
}

function canvasSegmentToLocal(segment = {}) {
  if (!isCanvasDataUrl(segment.data_url)) return null;
  const blob = dataUrlToBlob(segment.data_url);
  const objectUrl = URL.createObjectURL(blob);
  return {
    segment_id: segment.segment_id || `canvas-segment-${viewState.canvasSegments.length + 1}`,
    index: Number(segment.index || viewState.canvasSegments.length + 1),
    object_url: objectUrl,
    byte_size: Number(segment.byte_size || blob.size || 0),
    canvas_width: Number(segment.canvas_width || 0),
    canvas_height: Number(segment.canvas_height || 0),
    display_width: Number(segment.display_width || 0),
    display_height: Number(segment.display_height || 0),
    frame_hash: segment.frame_hash || "",
  };
}

function syncCanvasLocalSegments(remoteSegments = []) {
  const signature = remoteSegments.map((segment) => `${segment.segment_id || ""}:${segment.frame_hash || ""}`).join("|");
  const currentSignature = viewState.canvasSegments.map((segment) => `${segment.segment_id || ""}:${segment.frame_hash || ""}`).join("|");
  if (signature === currentSignature) return;
  clearCanvasLocalSegments();
  remoteSegments.forEach((segment) => {
    try {
      const local = canvasSegmentToLocal(segment);
      if (local) viewState.canvasSegments.push(local);
    } catch (_error) {
      // Invalid preview payloads are represented by the fixed failure status, not by raw data output.
    }
  });
}

function renderCanvasCaptureSegments() {
  const list = fields.canvasCaptureSegments;
  if (!list) return;
  list.textContent = "";
  viewState.canvasSegments.forEach((segment, index) => {
    const item = document.createElement("li");
    item.className = "graphical-segment-item";
    const label = document.createElement("span");
    const sizeText = `${segment.canvas_width || 0}×${segment.canvas_height || 0}`;
    label.textContent = `Canvas 段 ${index + 1} · ${sizeText} · ${bytesText(segment.byte_size)}`;
    const image = document.createElement("img");
    image.className = "graphical-segment-preview";
    image.alt = `候选人详情 Canvas 预览 ${index + 1}`;
    image.src = segment.object_url;
    item.appendChild(label);
    item.appendChild(image);
    list.appendChild(item);
  });
  if (fields.canvasCapturePreview) {
    fields.canvasCapturePreview.textContent = "";
    const latest = viewState.canvasSegments[viewState.canvasSegments.length - 1];
    if (!latest) {
      fields.canvasCapturePreview.textContent = "尚无 Canvas 预览。";
      return;
    }
    const preview = document.createElement("img");
    preview.alt = `候选人详情 Canvas 当前预览 ${viewState.canvasSegments.length}`;
    preview.src = latest.object_url;
    fields.canvasCapturePreview.appendChild(preview);
  }
}

function renderCanvasDetailCaptureSession(session = {}) {
  const snapshot = buildCanvasCaptureSnapshot(session);
  const controls = deriveCanvasCaptureControls(snapshot);
  viewState.canvasCaptureSnapshot = snapshot.capture;
  syncCanvasLocalSegments(Array.isArray(snapshot.capture.segments) ? snapshot.capture.segments : []);
  setText(fields.canvasCaptureStatus, canvasCaptureStatusText(snapshot, controls));
  setText(fields.canvasSessionSummary, snapshot.sessionId ? `${snapshot.status || "READY"} · ${snapshot.reasonCode || "OK"}` : `${snapshot.status || "IDLE"} · ${snapshot.reasonCode || "SESSION_NOT_STARTED"}`);
  setText(fields.canvasSegmentSummary, String(snapshot.segmentCount));
  setText(fields.canvasByteSummary, `${bytesText(snapshot.totalBytes)} / ${bytesText(snapshot.capture.max_total_bytes || 0)}`);
  if (fields.startCanvasDetailCaptureSessionButton) fields.startCanvasDetailCaptureSessionButton.disabled = !controls.canStart;
  if (fields.captureCurrentCanvasFrameButton) fields.captureCurrentCanvasFrameButton.disabled = !controls.canCaptureCurrent;
  if (fields.finishCanvasDetailCaptureSessionButton) fields.finishCanvasDetailCaptureSessionButton.disabled = !controls.canComplete;
  if (fields.undoCanvasDetailSegmentButton) fields.undoCanvasDetailSegmentButton.disabled = !controls.canUndo;
  if (fields.clearCanvasDetailCaptureSessionButton) fields.clearCanvasDetailCaptureSessionButton.disabled = !controls.canClear;
  renderCanvasCaptureSegments();
}

function canvasCaptureRequestId() {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== "undefined" && crypto && typeof crypto.getRandomValues === "function") crypto.getRandomValues(bytes);
  const random = Array.from(bytes).map((item) => item.toString(16).padStart(2, "0")).join("") || Math.random().toString(16).slice(2, 10);
  return `canvas-${Date.now().toString(36)}-${random}`;
}

function renderCanvasPreview(response = {}) {
  const session = response.canvas_detail_capture || {};
  const segments = Array.isArray(session.segments) ? session.segments : [];
  const latest = segments[segments.length - 1] || {};
  renderPreview([
    response.ok === true ? "Canvas 简历采集已更新。" : "Canvas 简历采集未完成。",
    `状态：${session.status || "UNKNOWN"}`,
    `段数：${Number(session.segment_count || segments.length || 0)}`,
    latest.canvas_width ? `最新段：${latest.canvas_width}×${latest.canvas_height} · ${bytesText(latest.byte_size)}` : "",
    response.error_code ? `错误码：${response.error_code}` : "",
    "图片仅保留在本次扩展会话和当前 Side Panel 内存；不写 Storage、日志、报告或导出文件。",
  ].filter(Boolean).join("\n"));
}

async function runCanvasCommand(type, action, payload = {}) {
  if (viewState.canvasCaptureInFlight) return { ok: false, error_code: "CAPTURE_ALREADY_IN_PROGRESS" };
  const generation = viewState.canvasCaptureGeneration + 1;
  viewState.canvasCaptureGeneration = generation;
  viewState.canvasCaptureInFlight = true;
  viewState.canvasCaptureAction = action;
  renderCanvasDetailCaptureSession({
    ...(viewState.canvasCaptureSnapshot || {}),
    status: action === "capture" ? "CAPTURING" : (viewState.canvasCaptureSnapshot && viewState.canvasCaptureSnapshot.status) || "IDLE",
  });
  try {
    const response = await sendWithTimeout(type, payload, {
      timeout_ms: CANVAS_CAPTURE_MESSAGE_TIMEOUT_MS,
      timeout_error_code: action === "capture" ? "CANVAS_CAPTURE_TIMEOUT" : "BACKGROUND_NO_RESPONSE",
      empty_response_code: "BACKGROUND_NO_RESPONSE",
    });
    if (generation !== viewState.canvasCaptureGeneration) return response;
    viewState.canvasCaptureInFlight = false;
    viewState.canvasCaptureAction = "";
    renderCanvasDetailCaptureSession(response && response.canvas_detail_capture ? response.canvas_detail_capture : {
      ...(viewState.canvasCaptureSnapshot || {}),
      status: "FAILED",
      reason_code: response && response.error_code ? response.error_code : "BACKGROUND_NO_RESPONSE",
    });
    renderCanvasPreview(response || { ok: false, error_code: "BACKGROUND_NO_RESPONSE" });
    return response;
  } finally {
    if (generation === viewState.canvasCaptureGeneration) {
      viewState.canvasCaptureInFlight = false;
      viewState.canvasCaptureAction = "";
    }
  }
}

async function startCanvasDetailCaptureSession() {
  clearCanvasLocalSegments();
  return runCanvasCommand("START_CANVAS_DETAIL_CAPTURE_SESSION", "start");
}

async function captureCurrentCanvasFrame() {
  const snapshot = buildCanvasCaptureSnapshot(viewState.canvasCaptureSnapshot || {});
  const controls = deriveCanvasCaptureControls(snapshot);
  if (!controls.canCaptureCurrent) {
    const failed = {
      ...(snapshot.capture || {}),
      status: "FAILED",
      reason_code: controls.limitReached ? "CAPTURE_SEGMENT_LIMIT_REACHED" : "CANVAS_SESSION_NOT_STARTED",
    };
    renderCanvasDetailCaptureSession(failed);
    renderCanvasPreview({ ok: false, error_code: failed.reason_code, canvas_detail_capture: failed });
    return { ok: false, error_code: failed.reason_code };
  }
  return runCanvasCommand("CAPTURE_CURRENT_CANVAS_FRAME", "capture", {
    request_id: canvasCaptureRequestId(),
    session_id: snapshot.sessionId,
  });
}

async function finishCanvasDetailCaptureSession() {
  return runCanvasCommand("FINISH_CANVAS_DETAIL_CAPTURE_SESSION", "finish");
}

async function undoCanvasDetailSegment() {
  return runCanvasCommand("UNDO_CANVAS_DETAIL_SEGMENT", "undo");
}

async function clearCanvasDetailCaptureSession() {
  const generation = viewState.canvasCaptureGeneration + 1;
  viewState.canvasCaptureGeneration = generation;
  clearCanvasLocalSegments();
  if (fields.canvasCapturePreview) fields.canvasCapturePreview.textContent = "尚无 Canvas 预览。";
  return runCanvasCommand("CLEAR_CANVAS_DETAIL_CAPTURE_SESSION", "clear");
}

function bindCanvasCaptureButtonHandlers() {
  const bindings = [
    [fields.startCanvasDetailCaptureSessionButton, "start", startCanvasDetailCaptureSession],
    [fields.captureCurrentCanvasFrameButton, "capture", captureCurrentCanvasFrame],
    [fields.finishCanvasDetailCaptureSessionButton, "finish", finishCanvasDetailCaptureSession],
    [fields.undoCanvasDetailSegmentButton, "undo", undoCanvasDetailSegment],
    [fields.clearCanvasDetailCaptureSessionButton, "clear", clearCanvasDetailCaptureSession],
  ];
  let ok = true;
  bindings.forEach(([button, name, handler]) => {
    if (!button || typeof button.addEventListener !== "function") {
      ok = false;
      return;
    }
    const flag = `_bossCanvasCapture_${name}_bound`;
    if (button[flag] === true) return;
    button.addEventListener("click", handler);
    button[flag] = true;
  });
  if (!ok) {
    renderCanvasDetailCaptureSession({
      status: "FAILED",
      reason_code: "CAPTURE_CLICK_HANDLER_NOT_BOUND",
    });
  }
  return ok;
}

function renderSourceSummary(session = {}) {
  return session && session.summary && typeof session.summary === "object" ? session.summary : {};
}

function renderSourceStatusText(session = {}) {
  const status = session.status || "IDLE";
  const conclusion = session.conclusion || "";
  const reason = session.reason_code || "";
  if (viewState.renderSourceProbeInFlight && viewState.renderSourceProbeAction === "arm") {
    return "正在启动监听…";
  }
  if (viewState.renderSourceProbeInFlight && viewState.renderSourceProbeAction === "finalize") {
    return "正在结束验证并判定…";
  }
  if (status === "OBSERVING") return "监听已启动，请手动打开一名候选人详情。";
  if (status === "RESULT_READY") return `验证完成：${conclusion || "NO_READABLE_TEXT_SOURCE_FOUND"}${reason ? `（${reason}）` : ""}`;
  if (status === "FAILED") return `验证失败：${reason || "PROBE_FAILED"}`;
  return "未启动。本检查不截图、不 OCR、不调用 AI。";
}

function deriveRenderSourceProbeControls(session = {}) {
  const status = session.status || "IDLE";
  const busy = viewState.renderSourceProbeInFlight === true;
  return {
    canArm: !busy && status !== "OBSERVING",
    canFinalize: !busy && status === "OBSERVING",
    canClear: !busy && status !== "IDLE",
  };
}

function renderRenderSourceProbeSession(session = {}) {
  const source = session && typeof session === "object" ? session : {};
  viewState.renderSourceProbeSnapshot = source;
  const summary = renderSourceSummary(source);
  const controls = deriveRenderSourceProbeControls(source);
  setText(fields.renderSourceProbeStatus, renderSourceStatusText(source));
  setText(fields.renderSourceProbeState, source.status || "IDLE");
  setText(fields.renderSourceSameOriginCount, String(Number(summary.same_origin_response_count || 0)));
  setText(fields.renderSourceStructuredCount, String(Number(summary.candidate_structure_match_count || 0)));
  setText(fields.renderSourceCanvasTextCount, String(Number(summary.canvas_2d_text_call_count || 0)));
  setText(fields.renderSourceConclusion, source.conclusion || "待验证");
  if (fields.armRenderSourceProbeButton) fields.armRenderSourceProbeButton.disabled = !controls.canArm;
  if (fields.finalizeRenderSourceProbeButton) fields.finalizeRenderSourceProbeButton.disabled = !controls.canFinalize;
  if (fields.clearRenderSourceProbeButton) fields.clearRenderSourceProbeButton.disabled = !controls.canClear;
}

function renderSourceProbePreview(kind, response = {}) {
  if (!response || response.ok === false) {
    renderPreview(`无截图渲染源验证未完成：${(response && response.error_code) || "PROBE_FAILED"}`);
    return;
  }
  const session = response.render_source_probe || {};
  const summary = renderSourceSummary(session);
  renderPreview([
    kind === "finalize" ? "无截图渲染源验证完成。" : "无截图渲染源验证状态已更新。",
    `状态：${session.status || "UNKNOWN"}`,
    `同源响应：${Number(summary.same_origin_response_count || 0)}`,
    `可解析 JSON：${Number(summary.json_parse_success_count || 0)}`,
    `候选结构匹配：${Number(summary.candidate_structure_match_count || 0)}`,
    `Canvas 文字绘制：${Number(summary.canvas_2d_text_call_count || 0)}`,
    `结论：${session.conclusion || "待验证"}`,
    session.reason_code ? `原因：${session.reason_code}` : "",
    "未使用截图、OCR、AI；未持久化原始值。",
  ].filter(Boolean).join("\n"));
}

async function armRenderSourceProbe() {
  if (viewState.renderSourceProbeInFlight) {
    renderSourceProbePreview("arm", { ok: false, error_code: "PROBE_ALREADY_ACTIVE" });
    return;
  }
  viewState.renderSourceProbeInFlight = true;
  viewState.renderSourceProbeAction = "arm";
  renderRenderSourceProbeSession({ status: "ARMING", summary: {} });
  try {
    const response = await send("ARM_RENDER_SOURCE_PROBE");
    renderRenderSourceProbeSession(response.render_source_probe || { status: response.ok ? "OBSERVING" : "FAILED", reason_code: response.error_code });
    renderSourceProbePreview("arm", response);
    await refresh();
  } finally {
    viewState.renderSourceProbeInFlight = false;
    viewState.renderSourceProbeAction = "";
    renderRenderSourceProbeSession(viewState.renderSourceProbeSnapshot || {});
  }
}

async function finalizeRenderSourceProbe() {
  if (viewState.renderSourceProbeInFlight) {
    renderSourceProbePreview("finalize", { ok: false, error_code: "PROBE_ALREADY_ACTIVE" });
    return;
  }
  viewState.renderSourceProbeInFlight = true;
  viewState.renderSourceProbeAction = "finalize";
  renderRenderSourceProbeSession({ status: "FINALIZING", summary: {} });
  try {
    const response = await send("FINALIZE_RENDER_SOURCE_PROBE");
    renderRenderSourceProbeSession(response.render_source_probe || { status: response.ok ? "RESULT_READY" : "FAILED", reason_code: response.error_code });
    renderSourceProbePreview("finalize", response);
    await refresh();
  } finally {
    viewState.renderSourceProbeInFlight = false;
    viewState.renderSourceProbeAction = "";
    renderRenderSourceProbeSession(viewState.renderSourceProbeSnapshot || {});
  }
}

async function clearRenderSourceProbe() {
  if (viewState.renderSourceProbeInFlight) {
    renderSourceProbePreview("clear", { ok: false, error_code: "PROBE_ALREADY_ACTIVE" });
    return;
  }
  viewState.renderSourceProbeInFlight = true;
  viewState.renderSourceProbeAction = "clear";
  renderRenderSourceProbeSession({ status: "IDLE", summary: {} });
  try {
    const response = await send("CLEAR_RENDER_SOURCE_PROBE");
    renderRenderSourceProbeSession(response.render_source_probe || {});
    renderSourceProbePreview("clear", response);
    await refresh();
  } finally {
    viewState.renderSourceProbeInFlight = false;
    viewState.renderSourceProbeAction = "";
    renderRenderSourceProbeSession(viewState.renderSourceProbeSnapshot || {});
  }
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

function renderStatus(payload, options = {}) {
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
  renderV2DiagnosticStoredState(diagnosticV2);
  renderGraphicalCaptureSession(payload.graphical_detail_capture || {}, {
    graphicalRenderToken: options.graphicalRenderToken,
  });
  renderCanvasDetailCaptureSession(payload.canvas_detail_capture || {});
  renderRenderSourceProbeSession(payload.render_source_probe || {});
  const renderedCandidateVisibleFieldCount = renderCandidateVisibleFields(payload);
  const hasCandidateVisibleFieldReadStatus = payload.candidate_visible_field_read_status
    && typeof payload.candidate_visible_field_read_status === "object";
  const candidateVisibleFieldReadStatus = hasCandidateVisibleFieldReadStatus
    ? renderCandidateFieldReadStatus(payload.candidate_visible_field_read_status, renderedCandidateVisibleFieldCount)
    : normalizeCandidateFieldReadStatus({}, renderedCandidateVisibleFieldCount);
  renderTechnicalDetails({
    ...payload,
    candidate_visible_field_read_status: candidateVisibleFieldReadStatus,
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

async function refresh(options = {}) {
  const graphicalRenderToken = Number(options.graphicalRenderToken || 0) || nextGraphicalCaptureRenderToken();
  const response = await send("GET_STATUS");
  if (!response.ok) {
    renderPreview(response);
    return response;
  }
  renderStatus(response, { graphicalRenderToken });
  return response;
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
  if (viewState.diagnosticV2InFlight) {
    setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.FAILED, { error_code: "V2_DIAGNOSTIC_REQUEST_IN_PROGRESS", disabled: true });
    return;
  }
  const generation = viewState.diagnosticV2Generation + 1;
  viewState.diagnosticV2Generation = generation;
  viewState.diagnosticV2InFlight = true;
  setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.CHECKING_STATE, { disabled: true });
  try {
    const statusResponse = await sendV2DiagnosticMessage("GET_STATUS", {}, { timeout_ms: V2_DIAGNOSTIC_MESSAGE_TIMEOUT_MS });
    if (generation !== viewState.diagnosticV2Generation) return;
    if (!statusResponse || statusResponse.ok !== true) {
      setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.FAILED, { error_code: "V2_DIAGNOSTIC_STATE_QUERY_FAILED", disabled: true });
      return;
    }
    const diagnosticState = statusResponse.redacted_dom_structure_diagnostic_v2 || {};
    const diagnosticStatus = normalizeV2DiagnosticStatus(diagnosticState);
    if (diagnosticStatus === V2_DIAGNOSTIC_STATUS.CONSUMED) {
      setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.CONSUMED);
      renderPreview(v2OperationText("V2_DIAGNOSTIC_ALREADY_CONSUMED"));
      return;
    }
    if (diagnosticStatus === V2_DIAGNOSTIC_STATUS.REQUEST_IN_PROGRESS) {
      setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.FAILED, { error_code: "V2_DIAGNOSTIC_REQUEST_IN_PROGRESS", disabled: true });
      return;
    }
    if (diagnosticStatus !== V2_DIAGNOSTIC_STATUS.AVAILABLE) {
      setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.FAILED, { error_code: "V2_DIAGNOSTIC_STATE_QUERY_FAILED" });
      return;
    }
    setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.REQUESTING_CAPTURE, { disabled: true });
    const response = await sendV2DiagnosticMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2", {}, { timeout_ms: V2_DIAGNOSTIC_MESSAGE_TIMEOUT_MS });
    if (generation !== viewState.diagnosticV2Generation) return;
    if (!response || response.ok !== true) {
      let mapped = mapV2BackgroundError(response && response.error_code);
      const refreshed = await refresh();
      const refreshedStatus = normalizeV2DiagnosticStatus(
        refreshed && refreshed.redacted_dom_structure_diagnostic_v2 ? refreshed.redacted_dom_structure_diagnostic_v2 : {},
      );
      const consumedAfterFailure = mapped === "V2_DIAGNOSTIC_ALREADY_CONSUMED" || refreshedStatus === V2_DIAGNOSTIC_STATUS.CONSUMED;
      if (consumedAfterFailure && mapped !== "V2_DIAGNOSTIC_ALREADY_CONSUMED") {
        mapped = "V2_DIAGNOSTIC_CONSUMED_WITHOUT_CONFIRMED_DOWNLOAD";
      }
      setV2DiagnosticUi(consumedAfterFailure ? V2_DIAGNOSTIC_STATES.CONSUMED : V2_DIAGNOSTIC_STATES.FAILED, {
        error_code: mapped,
        disabled: consumedAfterFailure || refreshedStatus === V2_DIAGNOSTIC_STATUS.STATE_UNAVAILABLE || refreshedStatus === V2_DIAGNOSTIC_STATUS.REQUEST_IN_PROGRESS,
      });
      return;
    }
    setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.VALIDATING_RESPONSE, { disabled: true });
    const parsed = parseV2ReportFromResponse(response);
    if (!parsed.ok) {
      setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.FAILED, { error_code: parsed.error_code });
      return;
    }
    setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.TRIGGERING_DOWNLOAD, { disabled: true });
    const downloadResult = triggerV2DiagnosticDownload(parsed.report);
    if (!downloadResult.ok) {
      const consumedWithoutDownload = v2DiagnosticConsumedFrom(response);
      const errorCode = consumedWithoutDownload
        ? "V2_DIAGNOSTIC_CONSUMED_WITHOUT_CONFIRMED_DOWNLOAD"
        : downloadResult.error_code;
      setV2DiagnosticUi(consumedWithoutDownload ? V2_DIAGNOSTIC_STATES.CONSUMED : V2_DIAGNOSTIC_STATES.FAILED, {
        error_code: errorCode,
        disabled: consumedWithoutDownload,
      });
      return;
    }
    await refresh();
    if (generation === viewState.diagnosticV2Generation) {
      setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.DOWNLOAD_TRIGGERED, { disabled: true });
    }
  } catch (_error) {
    if (generation === viewState.diagnosticV2Generation) {
      setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.FAILED, { error_code: "V2_UNEXPECTED_FAILURE" });
    }
  } finally {
    if (generation === viewState.diagnosticV2Generation) viewState.diagnosticV2InFlight = false;
  }
}

function bindV2DiagnosticExportHandler() {
  const button = fields.exportRedactedDomStructureSampleV2Button;
  if (!button) {
    setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.FAILED, { error_code: "V2_BUTTON_ELEMENT_NOT_FOUND", disabled: true });
    return false;
  }
  if (button._bossV2DiagnosticHandlerBound === true) return true;
  if (typeof button.addEventListener !== "function") {
    setV2DiagnosticUi(V2_DIAGNOSTIC_STATES.FAILED, { error_code: "V2_EVENT_HANDLER_NOT_BOUND", disabled: true });
    return false;
  }
  button.addEventListener("click", exportRedactedDomStructureSampleV2);
  button._bossV2DiagnosticHandlerBound = true;
  return true;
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


async function selectGraphicalDetailRegion() {
  if (viewState.graphicalCaptureInFlight) return;
  const graphicalRenderToken = nextGraphicalCaptureRenderToken();
  viewState.graphicalCaptureInFlight = true;
  viewState.graphicalCaptureAction = "select_region";
  renderGraphicalCaptureSession(viewState.graphicalCaptureSnapshot || {}, { graphicalRenderToken });
  try {
    clearGraphicalPendingPreview();
    const response = await send("START_GRAPHICAL_DETAIL_REGION_SELECTION");
    renderGraphicalCaptureSession(response.graphical_detail_capture || {}, { graphicalRenderToken });
    renderPreview(BossUiTextZhCn.operationSummary("graphical_detail_region_selection", response));
    await refresh({ graphicalRenderToken });
  } finally {
    viewState.graphicalCaptureInFlight = false;
    viewState.graphicalCaptureAction = "";
    renderGraphicalCaptureSession(viewState.graphicalCaptureSnapshot || {}, { graphicalRenderToken });
  }
}

async function captureGraphicalDetailScreen() {
  return runGraphicalCaptureAttempt(viewState.graphicalCaptureSnapshot || {});
}

async function addGraphicalDetailScreen() {
  if (viewState.graphicalCaptureInFlight || !viewState.graphicalPendingSegment) return;
  const graphicalRenderToken = nextGraphicalCaptureRenderToken();
  viewState.graphicalCaptureInFlight = true;
  renderGraphicalCaptureSession(viewState.graphicalCaptureSnapshot || {}, { graphicalRenderToken });
  try {
    const response = await send("ADD_GRAPHICAL_DETAIL_SEGMENT");
    if (response && response.ok === true && viewState.graphicalPendingSegment) {
      viewState.graphicalSegments.push(viewState.graphicalPendingSegment);
      viewState.graphicalPendingSegment = null;
      fields.graphicalCapturePreview.textContent = "当前截图已添加；可继续截取下一屏。";
    }
    renderGraphicalCaptureSession(response.graphical_detail_capture || {}, { graphicalRenderToken });
    renderPreview(BossUiTextZhCn.operationSummary("graphical_detail_add_segment", response));
  } finally {
    viewState.graphicalCaptureInFlight = false;
    const refreshed = await refresh({ graphicalRenderToken });
    renderGraphicalCaptureSession((refreshed && refreshed.graphical_detail_capture) || viewState.graphicalCaptureSnapshot || {}, { graphicalRenderToken });
  }
}

async function completeGraphicalDetailCapture() {
  if (viewState.graphicalCaptureInFlight) return;
  const graphicalRenderToken = nextGraphicalCaptureRenderToken();
  viewState.graphicalCaptureInFlight = true;
  renderGraphicalCaptureSession(viewState.graphicalCaptureSnapshot || {}, { graphicalRenderToken });
  try {
    const response = await send("COMPLETE_GRAPHICAL_DETAIL_CAPTURE");
    renderGraphicalCaptureSession(response.graphical_detail_capture || {}, { graphicalRenderToken });
    renderPreview(BossUiTextZhCn.operationSummary("graphical_detail_complete", response));
  } finally {
    viewState.graphicalCaptureInFlight = false;
    const refreshed = await refresh({ graphicalRenderToken });
    renderGraphicalCaptureSession((refreshed && refreshed.graphical_detail_capture) || viewState.graphicalCaptureSnapshot || {}, { graphicalRenderToken });
  }
}

async function clearGraphicalDetailCapture() {
  if (viewState.graphicalCaptureInFlight) return;
  const graphicalRenderToken = nextGraphicalCaptureRenderToken();
  viewState.graphicalCaptureInFlight = true;
  renderGraphicalCaptureSession(viewState.graphicalCaptureSnapshot || {}, { graphicalRenderToken });
  try {
    clearGraphicalLocalSegments();
    if (fields.graphicalCapturePreview) fields.graphicalCapturePreview.textContent = "尚无裁剪预览。";
    const response = await send("CLEAR_GRAPHICAL_DETAIL_CAPTURE");
    renderGraphicalCaptureSession(response.graphical_detail_capture || {}, { graphicalRenderToken });
    renderPreview(BossUiTextZhCn.operationSummary("graphical_detail_clear", response));
  } finally {
    viewState.graphicalCaptureInFlight = false;
    const refreshed = await refresh({ graphicalRenderToken });
    renderGraphicalCaptureSession((refreshed && refreshed.graphical_detail_capture) || viewState.graphicalCaptureSnapshot || {}, { graphicalRenderToken });
  }
}

function bindGraphicalCaptureButtonHandlers() {
  const bindings = [
    [fields.selectGraphicalDetailRegionButton, "select", selectGraphicalDetailRegion],
    [fields.captureGraphicalDetailScreenButton, "capture", captureGraphicalDetailScreen],
    [fields.addGraphicalDetailScreenButton, "add", addGraphicalDetailScreen],
    [fields.completeGraphicalDetailCaptureButton, "complete", completeGraphicalDetailCapture],
    [fields.clearGraphicalDetailCaptureButton, "clear", clearGraphicalDetailCapture],
  ];
  const anyLegacyButtonPresent = bindings.some(([button]) => !!button);
  if (!anyLegacyButtonPresent) return true;
  let ok = true;
  bindings.forEach(([button, name, handler]) => {
    if (!button || typeof button.addEventListener !== "function") {
      ok = false;
      return;
    }
    const flag = `_bossGraphicalCapture_${name}_bound`;
    if (button[flag] === true) return;
    button.addEventListener("click", handler);
    button[flag] = true;
  });
  if (!ok) {
    renderGraphicalCaptureFailure(viewState.graphicalCaptureSnapshot || {}, "CAPTURE_CLICK_HANDLER_NOT_BOUND", "event_binding", nextGraphicalCaptureRenderToken());
  }
  return ok;
}
async function clearCandidateVisibleFields() {
  const response = await send("CLEAR_CANDIDATE_VISIBLE_FIELDS");
  renderPreview(BossUiTextZhCn.operationSummary("clear_candidate_visible_fields", response));
  await refresh();
}

async function readCurrentCandidateFields() {
  const button = fields.readCurrentCandidateFieldsButton;
  if (viewState.fieldReadInFlight) {
    renderPreview(BossUiTextZhCn.operationSummary("read_current_candidate_fields", {
      ok: false,
      error_code: "READER_NOT_INVOKED",
    }));
    return;
  }
  viewState.fieldReadInFlight = true;
  if (button) {
    button.disabled = true;
    button.textContent = "正在读取…";
  }
  const emptyPayload = emptyCandidateVisibleFieldsPayload("READER_NOT_INVOKED");
  renderCandidateVisibleFields(emptyPayload);
  renderCandidateFieldReadStatus(emptyPayload.candidate_visible_field_read_status, 0, "正在读取当前候选人详情…");
  let finalButtonText = "读取当前候选人详情";
  try {
    const response = await send("READ_CURRENT_VISIBLE_CANDIDATE_FIELDS");
    if (!response || response.ok !== true) {
      const failed = {
        ...emptyCandidateVisibleFieldsPayload((response && response.error_code) || "UNEXPECTED_READ_ERROR"),
        ...(response || {}),
      };
      const renderedCount = renderCandidateVisibleFields(failed);
      const status = renderCandidateFieldReadStatus(
        failed.candidate_visible_field_read_status || { reason_code: failed.error_code || "UNEXPECTED_READ_ERROR" },
        renderedCount,
      );
      renderTechnicalDetails({
        ...failed,
        candidate_visible_field_read_status: status,
      });
      renderPreview(BossUiTextZhCn.operationSummary("read_current_candidate_fields", failed));
      return;
    }
    const renderedCount = renderCandidateVisibleFields(response);
    const status = renderCandidateFieldReadStatus(response.candidate_visible_field_read_status, renderedCount);
    const enrichedResponse = {
      ...response,
      side_panel_field_count: renderedCount,
      candidate_visible_field_read_status: status,
      candidate_visible_fields_pipeline: {
        ...(response.candidate_visible_fields_pipeline || {}),
        schema_version: "candidate_visible_fields_pipeline.v2",
        panel_rendered_field_count: renderedCount,
      },
    };
    renderTechnicalDetails(enrichedResponse);
    renderPreview(BossUiTextZhCn.operationSummary("read_current_candidate_fields", enrichedResponse));
    finalButtonText = `已读取 ${renderedCount} 个字段`;
  } catch (_error) {
    const failed = emptyCandidateVisibleFieldsPayload("SIDE_PANEL_RENDER_FAILED");
    renderCandidateVisibleFields(failed);
    const status = renderCandidateFieldReadStatus(failed.candidate_visible_field_read_status, 0);
    renderTechnicalDetails({ ...failed, candidate_visible_field_read_status: status });
    renderPreview(BossUiTextZhCn.operationSummary("read_current_candidate_fields", { ok: false, error_code: "SIDE_PANEL_RENDER_FAILED" }));
  } finally {
    viewState.fieldReadInFlight = false;
    if (button) {
      button.disabled = false;
      button.textContent = finalButtonText;
    }
  }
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
bindV2DiagnosticExportHandler();
document.getElementById("pause").addEventListener("click", () => control("PAUSE"));
document.getElementById("resume").addEventListener("click", () => control("RESUME"));
document.getElementById("clearLogs").addEventListener("click", () => control("CLEAR_LOGS"));
document.getElementById("readCurrentCandidateFields").addEventListener("click", readCurrentCandidateFields);
document.getElementById("clearCandidateVisibleFields").addEventListener("click", clearCandidateVisibleFields);
bindCanvasCaptureButtonHandlers();
bindGraphicalCaptureButtonHandlers();
document.getElementById("armRenderSourceProbe").addEventListener("click", armRenderSourceProbe);
document.getElementById("finalizeRenderSourceProbe").addEventListener("click", finalizeRenderSourceProbe);
document.getElementById("clearRenderSourceProbe").addEventListener("click", clearRenderSourceProbe);
if (typeof window !== "undefined" && window && typeof window.addEventListener === "function") {
  window.addEventListener("beforeunload", clearGraphicalLocalSegments);
  window.addEventListener("beforeunload", clearCanvasLocalSegments);
}
document.getElementById("startScreening").addEventListener("click", () => control("START_AUTO_SCREENING"));

refresh();
