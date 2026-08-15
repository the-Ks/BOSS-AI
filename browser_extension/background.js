importScripts(
  "settings_schema.js",
  "runtime_state.js",
  "audit_log.js",
  "tab_controller.js",
  "message_protocol.js",
  "screening_adapter.js",
  "calibration_evidence.js",
);

const LOCAL_KEYS = {
  settings: "extension_settings.v1",
  runtime: "extension_runtime_state.v1",
  logs: "extension_audit_log.v1",
  lastReport: "last_redacted_calibration_report.v5",
  calibrationSamples: "calibration_evidence_samples.v4",
  pairedDiagnosticState: "paired_diagnostic_state.v1",
  redactedDomStructureDiagnosticConsumed: "redacted_dom_structure_diagnostic_v1_consumed",
  redactedDomStructureDiagnosticV2Consumed: "redacted_dom_structure_diagnostic_v2_consumed",
};
const LEGACY_LAST_REPORT_KEYS = [
  "last_redacted_calibration_report.v4",
  "last_redacted_calibration_report.v3",
];
const LEGACY_CALIBRATION_SAMPLE_KEYS = [
  "calibration_evidence_samples.v3",
  "calibration_evidence_samples.v2",
  "calibration_evidence_samples.v1",
];
const EXPECTED_CONTENT_BRIDGE_VERSION = "m2a-content-bridge-v2";
const READINESS_RETRY_LIMIT = 3;
const READINESS_RETRY_DELAY_MS = 120;
const MESSAGE_TIMEOUT_MS = 4000;
const PAIRED_DIAGNOSTIC_STATE_SCHEMA_VERSION = "paired_diagnostic_state.v1";
const DOM_STRUCTURE_DIAGNOSTIC_SCHEMA_VERSION = "dom_structure_diagnostic.v1";
const DOM_STRUCTURE_DIAGNOSTIC_V2_SCHEMA_VERSION = "dom_structure_diagnostic.v2";
const DOM_STRUCTURE_DIAGNOSTIC_STATE_SCHEMA_VERSION = "redacted_dom_structure_diagnostic_state.v1";
const DETAIL_PRESENCE_GUARD_VERSION = "candidate-detail-presence-hard-negative-v1";
const DETAIL_FIELD_TRACE_VERSION = "candidate-detail-field-trace-v1";
const GRAPHICAL_DETAIL_CAPTURE_SCHEMA_VERSION = "graphical_detail_capture_session.v1";
const GRAPHICAL_DETAIL_SEGMENT_SCHEMA_VERSION = "graphical_detail_capture_segment.v1";
const GRAPHICAL_DETAIL_CAPTURE_RESPONSE_SCHEMA_VERSION = "graphical_detail_capture_response.v1";
const GRAPHICAL_CAPTURE_MIN_REGION_WIDTH = 80;
const GRAPHICAL_CAPTURE_MIN_REGION_HEIGHT = 80;
const GRAPHICAL_CAPTURE_MAX_SEGMENTS = 6;
const GRAPHICAL_CAPTURE_MAX_SEGMENT_BYTES = 2 * 1024 * 1024;
const GRAPHICAL_REGION_SELECTION_TIMEOUT_MS = 120000;
const CANVAS_DETAIL_CAPTURE_SCHEMA_VERSION = "canvas_detail_capture_session.v1";
const CANVAS_DETAIL_SEGMENT_SCHEMA_VERSION = "canvas_detail_capture_segment.v1";
const CANVAS_DETAIL_FRAME_SCHEMA_VERSION = "resume_canvas_frame.v1";
const CANVAS_DETAIL_CAPTURE_MAX_SEGMENTS = 8;
const CANVAS_DETAIL_MAX_SEGMENT_BYTES = 3 * 1024 * 1024;
const CANVAS_DETAIL_MAX_TOTAL_BYTES = 18 * 1024 * 1024;
const CANVAS_DETAIL_CAPTURE_TIMEOUT_MS = 8000;
const RENDER_SOURCE_PROBE_SCHEMA_VERSION = "render_source_probe_session.v1";
const RENDER_SOURCE_PROBE_SUMMARY_SCHEMA_VERSION = "render_source_probe.v1";
const RENDER_SOURCE_PROBE_CONCLUSIONS = Object.freeze([
  "STRUCTURED_RESPONSE_FOUND",
  "CANVAS_TEXT_FOUND",
  "STRUCTURED_RESPONSE_AND_CANVAS_TEXT_FOUND",
  "NO_READABLE_TEXT_SOURCE_FOUND",
  "PROBE_FAILED",
]);
let activeScanAttemptId = "";
const completedScanAttempts = new Map();
const PAIRED_OVERLAY_TTL_MS = 5 * 60 * 1000;
let activePairedOverlaySession = null;
let graphicalDetailCaptureSession = null;
let graphicalDetailCaptureInFlight = false;
let latestGraphicalDetailCaptureRequestId = 0;
let canvasDetailCaptureSession = null;
let canvasDetailCaptureInFlight = false;
let latestCanvasDetailCaptureRequestId = 0;
let renderSourceProbeSession = null;
let memoryCandidateVisibleFields = null;
let memoryCandidateVisibleFieldsPipeline = null;
let latestCandidateVisibleFieldReadRequestId = 0;
let candidateVisibleFieldReadInFlight = false;
let memoryCandidateVisibleFieldReadStatus = null;
let redactedDomStructureDiagnosticV2InFlight = false;

const CALIBRATION_SCENES = new Set([
  "CURRENT_VISIBLE_CANDIDATE_LIST",
  "CURRENT_JOB_RECOMMENDED",
  "CURRENT_JOB_LATEST",
  "OTHER_JOB_LIST",
  "CURRENT_VISIBLE_CANDIDATE_DETAIL",
  "CANDIDATE_DETAIL",
  "EMPTY_OR_LOADING",
  "OTHER",
]);

function normalizeManualCalibrationScene(value) {
  const scene = String(value || "").trim();
  if (scene === "CURRENT_JOB_RECOMMENDED" || scene === "CURRENT_JOB_LATEST") return "CURRENT_VISIBLE_CANDIDATE_LIST";
  if (scene === "CANDIDATE_DETAIL") return "CURRENT_VISIBLE_CANDIDATE_DETAIL";
  return CALIBRATION_SCENES.has(scene) ? scene : "OTHER";
}

function sessionStorageArea() {
  return chrome.storage && chrome.storage.session ? chrome.storage.session : chrome.storage.local;
}

function evidenceStorageArea() {
  return chrome.storage.local;
}

function storageGet(area, keys) {
  return new Promise((resolve) => area.get(keys, resolve));
}

function storageSet(area, values) {
  return new Promise((resolve) => area.set(values, resolve));
}

async function getSettings() {
  const stored = await storageGet(chrome.storage.local, [LOCAL_KEYS.settings]);
  const migrated = BossExtensionSettingsSchema.migrateSettings(stored[LOCAL_KEYS.settings]);
  if (!migrated.ok) return BossExtensionSettingsSchema.normalizeSettings();
  if (migrated.migrated_legacy_fields.length) {
    await addLog("warn", "legacy_settings_ignored", `Ignored legacy local-panel fields: ${migrated.migrated_legacy_fields.join(", ")}`);
  }
  return migrated.settings;
}

async function saveSettings(raw) {
  const validation = BossExtensionSettingsSchema.validateSettings(raw);
  if (!validation.ok) return { ok: false, errors: validation.errors };
  await storageSet(chrome.storage.local, { [LOCAL_KEYS.settings]: validation.settings });
  await addLog("info", "settings_saved", "Extension settings saved");
  return { ok: true, settings: validation.settings };
}

async function getRuntimeState() {
  const stored = await storageGet(sessionStorageArea(), [LOCAL_KEYS.runtime]);
  return BossRuntimeState.normalizeState(stored[LOCAL_KEYS.runtime]);
}

async function setRuntimeState(nextState) {
  const normalized = BossRuntimeState.normalizeState(nextState);
  await storageSet(sessionStorageArea(), { [LOCAL_KEYS.runtime]: normalized });
  return normalized;
}

async function getLogs() {
  const stored = await storageGet(chrome.storage.local, [LOCAL_KEYS.logs]);
  return BossAuditLog.normalizeLogs(stored[LOCAL_KEYS.logs]);
}

async function addLog(level, event, message, extra = {}) {
  const logs = BossAuditLog.appendLog(await getLogs(), level, event, message, extra);
  await storageSet(chrome.storage.local, { [LOCAL_KEYS.logs]: logs });
  return logs;
}

async function clearLogs() {
  await storageSet(chrome.storage.local, { [LOCAL_KEYS.logs]: [] });
  return [];
}

async function getLastReport() {
  const stored = await storageGet(evidenceStorageArea(), [LOCAL_KEYS.lastReport].concat(LEGACY_LAST_REPORT_KEYS));
  return stored[LOCAL_KEYS.lastReport] || LEGACY_LAST_REPORT_KEYS.map((key) => stored[key]).find(Boolean) || null;
}

async function storeLastReport(report) {
  await storageSet(evidenceStorageArea(), { [LOCAL_KEYS.lastReport]: report || null });
}


function emptyCandidateVisibleFields() {
  return {
    schema_version: "candidate_visible_fields.v1",
    captured_at: "",
    source: "VISIBLE_PRE_EXCHANGE_DETAIL",
    fields: {},
    work_experiences: [],
    project_experiences: [],
    education_experiences: [],
    field_count: 0,
    rejected_sensitive_value_count: 0,
    warnings: [],
  };
}

function normalizeCandidateVisibleFields(raw) {
  const empty = emptyCandidateVisibleFields();
  if (!raw || typeof raw !== "object" || raw.schema_version !== "candidate_visible_fields.v1") return empty;
  const fields = raw.fields && typeof raw.fields === "object" && !Array.isArray(raw.fields) ? raw.fields : {};
  const workExperiences = Array.isArray(raw.work_experiences) ? raw.work_experiences : [];
  const projectExperiences = Array.isArray(raw.project_experiences) ? raw.project_experiences : [];
  const educationExperiences = Array.isArray(raw.education_experiences) ? raw.education_experiences : [];
  const normalized = {
    ...empty,
    captured_at: typeof raw.captured_at === "string" ? raw.captured_at.slice(0, 80) : "",
    source: raw.source === "VISIBLE_PRE_EXCHANGE_DETAIL" ? raw.source : "VISIBLE_PRE_EXCHANGE_DETAIL",
    fields,
    work_experiences: workExperiences.slice(0, 8),
    project_experiences: projectExperiences.slice(0, 8),
    education_experiences: educationExperiences.slice(0, 8),
    field_count: Number(raw.field_count || 0),
    rejected_sensitive_value_count: Number(raw.rejected_sensitive_value_count || 0),
    warnings: Array.isArray(raw.warnings) ? raw.warnings.slice(0, 20).map((item) => String(item).slice(0, 120)) : [],
  };
  if (!normalized.field_count) {
    normalized.field_count = Object.keys(fields).reduce((total, key) => total + (Array.isArray(fields[key]) ? fields[key].length : (fields[key] && fields[key].value ? 1 : 0)), 0)
      + normalized.work_experiences.reduce((total, item) => total + ["company", "role", "department", "tenure", "description"].filter((key) => item && item[key]).length + (Array.isArray(item && item.skill_tags) ? item.skill_tags.length : 0), 0)
      + normalized.project_experiences.reduce((total, item) => total + ["project_name", "role", "tenure", "description"].filter((key) => item && item[key]).length, 0)
      + normalized.education_experiences.reduce((total, item) => total + ["school", "major", "degree", "tenure"].filter((key) => item && item[key]).length, 0);
  }
  return normalized;
}

function summarizeCandidateVisibleFields(raw) {
  const payload = normalizeCandidateVisibleFields(raw);
  return {
    schema_version: payload.schema_version,
    available: payload.field_count > 0,
    field_count: payload.field_count,
    work_experience_count: payload.work_experiences.length,
    project_experience_count: payload.project_experiences.length,
    education_experience_count: payload.education_experiences.length,
    rejected_sensitive_value_count: payload.rejected_sensitive_value_count,
    warning_count: payload.warnings.length,
    source: payload.source,
    captured_at: payload.captured_at,
    storage_scope: "side_panel_memory",
    exported_in_redacted_report: false,
  };
}

async function getCandidateVisibleFields() {
  return normalizeCandidateVisibleFields(memoryCandidateVisibleFields);
}

async function storeCandidateVisibleFields(payload) {
  const normalized = normalizeCandidateVisibleFields(payload);
  memoryCandidateVisibleFields = normalized;
  return normalized;
}

async function clearCandidateVisibleFields() {
  const empty = emptyCandidateVisibleFields();
  memoryCandidateVisibleFields = empty;
  await clearCandidateVisibleFieldsPipeline();
  await clearCandidateVisibleFieldReadStatus();
  return empty;
}

function candidateVisibleFieldCount(payload) {
  const normalized = normalizeCandidateVisibleFields(payload);
  return Number(normalized.field_count || 0);
}

function emptyCandidateVisibleFieldsPipeline() {
  return {
    schema_version: "candidate_visible_fields_pipeline.v2",
    captured_at: "",
    extract_invoked: false,
    qualified_detail_root_count: 0,
    scanned_visible_node_count: 0,
    raw_field_candidate_count: 0,
    eligible_text_block_count: 0,
    parser_version: "candidate-visible-fields-parser-v2",
    provenance_consistent: true,
    identity_zone_candidate_count: 0,
    identity_zone_qualified_count: 0,
    identity_zone_status: "UNKNOWN",
    identity_zone_reason_code: "",
    header_visible_node_count: 0,
    interactive_control_excluded_count: 0,
    action_control_signal_excluded_count: 0,
    extract_accepted_field_count: 0,
    section_count: 0,
    section_count_total: 0,
    heading_probe_candidate_count: 0,
    recognized_heading_count: 0,
    recognized_job_expectation_heading_count: 0,
    recognized_personal_description_heading_count: 0,
    recognized_work_experience_heading_count: 0,
    recognized_project_experience_heading_count: 0,
    recognized_education_experience_heading_count: 0,
    recognized_skills_heading_count: 0,
    deduplicated_heading_count: 0,
    section_boundary_local_wrapper_count: 0,
    section_boundary_dom_interval_count: 0,
    section_discovery_failed_reason: "",
    header_candidate_count: 0,
    header_token_count: 0,
    job_expectation_candidate_count: 0,
    personal_description_candidate_count: 0,
    work_experience_candidate_count: 0,
    project_experience_candidate_count: 0,
    education_experience_candidate_count: 0,
    skills_candidate_count: 0,
    section_entry_count_total: 0,
    raw_candidate_count_total: 0,
    unknown_section_candidate_count: 0,
    cross_section_rejected_count: 0,
    section_scope_rejected_count: 0,
    rejected_source_count: 0,
    field_shape_rejected_count: 0,
    ambiguous_assignment_rejected_count: 0,
    rejected_duplicate_count: 0,
    per_field_candidate_counts: {},
    per_field_accepted_counts: {},
    rejection_reason_counts: {},
    accepted_field_count: 0,
    accepted_unique_field_count: 0,
    final_unique_field_count: 0,
    content_payload_field_count: 0,
    background_received_field_count: 0,
    session_saved_field_count: 0,
    status_returned_field_count: 0,
    panel_rendered_field_count: 0,
    pipeline_count_conservation_status: "NO_FIELDS",
    pipeline_count_mismatch_reason: "",
    failure_stage: "",
    failure_code: "",
    text_exported: false,
    selector_exported: false,
    dom_exported: false,
  };
}

function emptyCandidateVisibleFieldReadStatus(reasonCode = "READER_NOT_INVOKED") {
  return {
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
  };
}

function normalizeCandidateVisibleFieldReadStatus(raw) {
  const empty = emptyCandidateVisibleFieldReadStatus();
  const source = raw && typeof raw === "object" ? raw : {};
  return {
    ...empty,
    reader_invoked: source.reader_invoked === true,
    content_response_received: source.content_response_received === true,
    extracted_field_count: Number(source.extracted_field_count || 0),
    background_field_count: Number(source.background_field_count || 0),
    side_panel_field_count: Number(source.side_panel_field_count || 0),
    reason_code: typeof source.reason_code === "string" && source.reason_code ? source.reason_code.slice(0, 80) : empty.reason_code,
    text_exported: false,
    selector_exported: false,
    dom_exported: false,
  };
}

async function getCandidateVisibleFieldReadStatus() {
  return normalizeCandidateVisibleFieldReadStatus(memoryCandidateVisibleFieldReadStatus);
}

async function storeCandidateVisibleFieldReadStatus(payload) {
  const normalized = normalizeCandidateVisibleFieldReadStatus(payload);
  memoryCandidateVisibleFieldReadStatus = normalized;
  return normalized;
}

async function clearCandidateVisibleFieldReadStatus(reasonCode = "READER_NOT_INVOKED") {
  const empty = emptyCandidateVisibleFieldReadStatus(reasonCode);
  memoryCandidateVisibleFieldReadStatus = empty;
  return empty;
}

function normalizeAnonymousCountObject(raw, limit = 40) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result = {};
  Object.keys(raw).slice(0, limit).forEach((key) => {
    const safeKey = String(key || "").replace(/[^A-Z0-9_\.\-a-z]/g, "").slice(0, 80);
    if (!safeKey) return;
    result[safeKey] = Number(raw[key] || 0);
  });
  return result;
}

function pipelineConservationStatus(raw) {
  const accepted = Number(raw.accepted_unique_field_count || raw.accepted_field_count || raw.extract_accepted_field_count || 0);
  const stageCounts = [
    Number(raw.content_payload_field_count || 0),
    Number(raw.background_received_field_count || 0),
    Number(raw.session_saved_field_count || 0),
  ];
  if (Number(raw.status_returned_field_count || 0) > 0) stageCounts.push(Number(raw.status_returned_field_count || 0));
  if (Number(raw.panel_rendered_field_count || 0) > 0) stageCounts.push(Number(raw.panel_rendered_field_count || 0));
  if (accepted === 0 && stageCounts.every((item) => item === 0)) return { status: "NO_FIELDS", reason: "" };
  return stageCounts.every((item) => item === accepted)
    ? { status: "OK", reason: "" }
    : { status: "PIPELINE_COUNT_MISMATCH", reason: "TRANSPORT_COUNT_MISMATCH" };
}

function normalizeCandidateVisibleFieldsPipeline(raw) {
  const empty = emptyCandidateVisibleFieldsPipeline();
  if (!raw || typeof raw !== "object" || raw.schema_version !== "candidate_visible_fields_pipeline.v2") return empty;
  const merged = {
    ...empty,
    captured_at: typeof raw.captured_at === "string" ? raw.captured_at.slice(0, 80) : "",
    extract_invoked: raw.extract_invoked === true,
    qualified_detail_root_count: Number(raw.qualified_detail_root_count || 0),
    scanned_visible_node_count: Number(raw.scanned_visible_node_count || 0),
    raw_field_candidate_count: Number(raw.raw_field_candidate_count || 0),
    eligible_text_block_count: Number(raw.eligible_text_block_count || 0),
    parser_version: typeof raw.parser_version === "string" ? raw.parser_version.slice(0, 80) : "candidate-visible-fields-parser-v2",
    provenance_consistent: raw.provenance_consistent !== false,
    identity_zone_candidate_count: Number(raw.identity_zone_candidate_count || 0),
    identity_zone_qualified_count: Number(raw.identity_zone_qualified_count || 0),
    identity_zone_status: typeof raw.identity_zone_status === "string" ? raw.identity_zone_status.slice(0, 80) : "UNKNOWN",
    identity_zone_reason_code: typeof raw.identity_zone_reason_code === "string" ? raw.identity_zone_reason_code.slice(0, 120) : "",
    header_visible_node_count: Number(raw.header_visible_node_count || 0),
    interactive_control_excluded_count: Number(raw.interactive_control_excluded_count || 0),
    action_control_signal_excluded_count: Number(raw.action_control_signal_excluded_count || 0),
    extract_accepted_field_count: Number(raw.extract_accepted_field_count || 0),
    section_count: Number(raw.section_count || 0),
    section_count_total: Number(raw.section_count_total || raw.section_count || 0),
    heading_probe_candidate_count: Number(raw.heading_probe_candidate_count || 0),
    recognized_heading_count: Number(raw.recognized_heading_count || 0),
    recognized_job_expectation_heading_count: Number(raw.recognized_job_expectation_heading_count || 0),
    recognized_personal_description_heading_count: Number(raw.recognized_personal_description_heading_count || 0),
    recognized_work_experience_heading_count: Number(raw.recognized_work_experience_heading_count || 0),
    recognized_project_experience_heading_count: Number(raw.recognized_project_experience_heading_count || 0),
    recognized_education_experience_heading_count: Number(raw.recognized_education_experience_heading_count || 0),
    recognized_skills_heading_count: Number(raw.recognized_skills_heading_count || 0),
    deduplicated_heading_count: Number(raw.deduplicated_heading_count || 0),
    section_boundary_local_wrapper_count: Number(raw.section_boundary_local_wrapper_count || 0),
    section_boundary_dom_interval_count: Number(raw.section_boundary_dom_interval_count || 0),
    section_discovery_failed_reason: typeof raw.section_discovery_failed_reason === "string" ? raw.section_discovery_failed_reason.slice(0, 120) : "",
    header_candidate_count: Number(raw.header_candidate_count || 0),
    header_token_count: Number(raw.header_token_count || 0),
    job_expectation_candidate_count: Number(raw.job_expectation_candidate_count || 0),
    personal_description_candidate_count: Number(raw.personal_description_candidate_count || 0),
    work_experience_candidate_count: Number(raw.work_experience_candidate_count || 0),
    project_experience_candidate_count: Number(raw.project_experience_candidate_count || 0),
    education_experience_candidate_count: Number(raw.education_experience_candidate_count || 0),
    skills_candidate_count: Number(raw.skills_candidate_count || 0),
    section_entry_count_total: Number(raw.section_entry_count_total || 0),
    raw_candidate_count_total: Number(raw.raw_candidate_count_total || raw.raw_field_candidate_count || 0),
    unknown_section_candidate_count: Number(raw.unknown_section_candidate_count || 0),
    cross_section_rejected_count: Number(raw.cross_section_rejected_count || 0),
    section_scope_rejected_count: Number(raw.section_scope_rejected_count || 0),
    rejected_source_count: Number(raw.rejected_source_count || 0),
    field_shape_rejected_count: Number(raw.field_shape_rejected_count || 0),
    ambiguous_assignment_rejected_count: Number(raw.ambiguous_assignment_rejected_count || 0),
    rejected_duplicate_count: Number(raw.rejected_duplicate_count || 0),
    per_field_candidate_counts: normalizeAnonymousCountObject(raw.per_field_candidate_counts),
    per_field_accepted_counts: normalizeAnonymousCountObject(raw.per_field_accepted_counts),
    rejection_reason_counts: normalizeAnonymousCountObject(raw.rejection_reason_counts),
    accepted_field_count: Number(raw.accepted_field_count || 0),
    accepted_unique_field_count: Number(raw.accepted_unique_field_count || raw.accepted_field_count || 0),
    final_unique_field_count: Number(raw.final_unique_field_count || raw.accepted_unique_field_count || raw.accepted_field_count || 0),
    content_payload_field_count: Number(raw.content_payload_field_count || 0),
    background_received_field_count: Number(raw.background_received_field_count || 0),
    session_saved_field_count: Number(raw.session_saved_field_count || 0),
    status_returned_field_count: Number(raw.status_returned_field_count || 0),
    panel_rendered_field_count: Number(raw.panel_rendered_field_count || 0),
    failure_stage: typeof raw.failure_stage === "string" ? raw.failure_stage.slice(0, 80) : "",
    failure_code: typeof raw.failure_code === "string" ? raw.failure_code.slice(0, 120) : "",
    text_exported: false,
    selector_exported: false,
    dom_exported: false,
  };
  const conservation = pipelineConservationStatus(merged);
  merged.pipeline_count_conservation_status = conservation.status;
  merged.pipeline_count_mismatch_reason = typeof raw.pipeline_count_mismatch_reason === "string" && raw.pipeline_count_mismatch_reason
    ? raw.pipeline_count_mismatch_reason.slice(0, 120)
    : conservation.reason;
  return merged;
}
async function getCandidateVisibleFieldsPipeline() {
  return normalizeCandidateVisibleFieldsPipeline(memoryCandidateVisibleFieldsPipeline);
}

async function storeCandidateVisibleFieldsPipeline(payload) {
  const normalized = normalizeCandidateVisibleFieldsPipeline(payload);
  memoryCandidateVisibleFieldsPipeline = normalized;
  return normalized;
}

async function clearCandidateVisibleFieldsPipeline() {
  const empty = emptyCandidateVisibleFieldsPipeline();
  memoryCandidateVisibleFieldsPipeline = empty;
  return empty;
}
async function getCalibrationSamples() {
  const keys = [LOCAL_KEYS.calibrationSamples].concat(LEGACY_CALIBRATION_SAMPLE_KEYS);
  const stored = await storageGet(evidenceStorageArea(), keys);
  const raw = stored[LOCAL_KEYS.calibrationSamples] || LEGACY_CALIBRATION_SAMPLE_KEYS.map((key) => stored[key]).find(Boolean);
  return BossCalibrationEvidence.normalizeSampleSet(raw);
}

async function storeCalibrationSamples(sampleSet) {
  const normalized = BossCalibrationEvidence.normalizeSampleSet(sampleSet);
  await storageSet(evidenceStorageArea(), { [LOCAL_KEYS.calibrationSamples]: normalized });
  return normalized;
}

function defaultPairedDiagnosticState() {
  return {
    schema_version: PAIRED_DIAGNOSTIC_STATE_SCHEMA_VERSION,
    paired_diagnostic_evidence_obtained: false,
    historical_paired_diagnostic_evidence_obtained: false,
    current_implementation_manual_retest_completed: false,
    layout_shadow_manual_retest_completed: false,
    last_pair_id: "",
    last_report_schema_version: "",
    updated_at: "",
    text_exported: false,
  };
}

function normalizePairedDiagnosticState(raw) {
  const state = defaultPairedDiagnosticState();
  if (!raw || typeof raw !== "object") return state;
  const historical = raw.historical_paired_diagnostic_evidence_obtained === true
    || raw.paired_diagnostic_evidence_obtained === true;
  const current = raw.current_implementation_manual_retest_completed === true;
  return {
    ...state,
    paired_diagnostic_evidence_obtained: historical || current,
    historical_paired_diagnostic_evidence_obtained: historical,
    current_implementation_manual_retest_completed: current,
    layout_shadow_manual_retest_completed: raw.layout_shadow_manual_retest_completed === true,
    last_pair_id: typeof raw.last_pair_id === "string" ? raw.last_pair_id.slice(0, 120) : "",
    last_report_schema_version: typeof raw.last_report_schema_version === "string" ? raw.last_report_schema_version.slice(0, 80) : "",
    updated_at: typeof raw.updated_at === "string" ? raw.updated_at.slice(0, 80) : "",
    text_exported: false,
  };
}

function reportHasCurrentImplementationRetest(report) {
  if (!report || !report.paired_overlay_probe || report.paired_overlay_probe.paired_diagnostic_evidence_obtained !== true) return false;
  const context = report.calibration_context || {};
  const root = report.detail_root_evidence || {};
  const fieldTrace = report.field_evidence && report.field_evidence.field_pipeline_trace ? report.field_evidence.field_pipeline_trace : {};
  return (context.detail_presence_guard_version === DETAIL_PRESENCE_GUARD_VERSION || root.presence_guard_version === DETAIL_PRESENCE_GUARD_VERSION)
    && (context.detail_field_trace_version === DETAIL_FIELD_TRACE_VERSION || fieldTrace.trace_version === DETAIL_FIELD_TRACE_VERSION);
}

function mergePairedDiagnosticState(rawState, report = null) {
  const state = normalizePairedDiagnosticState(rawState);
  const pairedObtained = !!(report && report.paired_overlay_probe && report.paired_overlay_probe.paired_diagnostic_evidence_obtained === true);
  const currentCompleted = reportHasCurrentImplementationRetest(report);
  if (!pairedObtained && !currentCompleted) return state;
  return {
    ...state,
    paired_diagnostic_evidence_obtained: true,
    historical_paired_diagnostic_evidence_obtained: true,
    current_implementation_manual_retest_completed: state.current_implementation_manual_retest_completed === true || currentCompleted,
    layout_shadow_manual_retest_completed: false,
    last_pair_id: report && report.paired_overlay_probe && typeof report.paired_overlay_probe.pair_id === "string"
      ? report.paired_overlay_probe.pair_id.slice(0, 120)
      : state.last_pair_id,
    last_report_schema_version: report && typeof report.schema_version === "string" ? report.schema_version.slice(0, 80) : state.last_report_schema_version,
    updated_at: new Date().toISOString(),
    text_exported: false,
  };
}

function withPairedDiagnosticState(summary = {}, rawState = {}) {
  const state = normalizePairedDiagnosticState(rawState);
  const historical = state.historical_paired_diagnostic_evidence_obtained === true
    || summary.historical_paired_diagnostic_evidence_obtained === true
    || summary.paired_diagnostic_evidence_obtained === true;
  const current = state.current_implementation_manual_retest_completed === true
    || summary.current_implementation_manual_retest_completed === true;
  const next = {
    ...(summary || {}),
    paired_diagnostic_state_schema_version: PAIRED_DIAGNOSTIC_STATE_SCHEMA_VERSION,
    paired_diagnostic_evidence_obtained: historical || current,
    historical_paired_diagnostic_evidence_obtained: historical,
    current_implementation_manual_retest_completed: current,
    layout_shadow_manual_retest_completed: false,
    current_paired_diagnostic_counted: false,
    layout_shadow_latest_scan_counted: false,
    layout_shadow_authoritative_field_pipeline_affected: false,
  };
  if (current) {
    next.phase_status = BossRuntimeState.DETAIL_PHASE_STATUS;
    next.next_required_status = BossRuntimeState.FIELD_TRACE_REVIEW_NEXT_REQUIRED_STATUS;
  }
  return next;
}

async function getPairedDiagnosticState() {
  const stored = await storageGet(evidenceStorageArea(), [LOCAL_KEYS.pairedDiagnosticState]);
  return normalizePairedDiagnosticState(stored[LOCAL_KEYS.pairedDiagnosticState]);
}

async function storePairedDiagnosticState(state) {
  const normalized = normalizePairedDiagnosticState(state);
  await storageSet(evidenceStorageArea(), { [LOCAL_KEYS.pairedDiagnosticState]: normalized });
  return normalized;
}

async function getRedactedDomStructureDiagnosticState() {
  const stored = await storageGet(chrome.storage.local, [LOCAL_KEYS.redactedDomStructureDiagnosticConsumed]);
  const consumed = stored[LOCAL_KEYS.redactedDomStructureDiagnosticConsumed] === true;
  return {
    schema_version: DOM_STRUCTURE_DIAGNOSTIC_STATE_SCHEMA_VERSION,
    schema_authorization: "v1",
    consumed,
    button_enabled: consumed !== true,
    diagnostic_only: true,
    counts_for_evidence: false,
    real_selector_frozen: false,
  };
}

async function consumeRedactedDomStructureDiagnosticAuthorization() {
  await storageSet(chrome.storage.local, { [LOCAL_KEYS.redactedDomStructureDiagnosticConsumed]: true });
  return getRedactedDomStructureDiagnosticState();
}

async function getRedactedDomStructureDiagnosticV2State() {
  try {
    const stored = await storageGet(chrome.storage.local, [LOCAL_KEYS.redactedDomStructureDiagnosticV2Consumed]);
    const consumed = stored[LOCAL_KEYS.redactedDomStructureDiagnosticV2Consumed] === true;
    const status = consumed
      ? "V2_DIAGNOSTIC_CONSUMED"
      : (redactedDomStructureDiagnosticV2InFlight ? "V2_DIAGNOSTIC_REQUEST_IN_PROGRESS" : "V2_DIAGNOSTIC_AVAILABLE");
    return {
      schema_version: DOM_STRUCTURE_DIAGNOSTIC_STATE_SCHEMA_VERSION,
      schema_authorization: "v2",
      status,
      consumed,
      in_flight: redactedDomStructureDiagnosticV2InFlight === true,
      button_enabled: consumed !== true && redactedDomStructureDiagnosticV2InFlight !== true,
      diagnostic_only: true,
      counts_for_evidence: false,
      real_selector_frozen: false,
      independent_from_v1: true,
    };
  } catch (_error) {
    return {
      schema_version: DOM_STRUCTURE_DIAGNOSTIC_STATE_SCHEMA_VERSION,
      schema_authorization: "v2",
      status: "V2_DIAGNOSTIC_STATE_UNAVAILABLE",
      consumed: false,
      in_flight: false,
      button_enabled: false,
      diagnostic_only: true,
      counts_for_evidence: false,
      real_selector_frozen: false,
      independent_from_v1: true,
    };
  }
}

async function consumeRedactedDomStructureDiagnosticV2Authorization() {
  await storageSet(chrome.storage.local, { [LOCAL_KEYS.redactedDomStructureDiagnosticV2Consumed]: true });
  return getRedactedDomStructureDiagnosticV2State();
}

async function recordPairedDiagnosticStateFromReport(report) {
  const next = mergePairedDiagnosticState(await getPairedDiagnosticState(), report);
  return storePairedDiagnosticState(next);
}

async function configureSidePanel() {
  if (chrome.sidePanel && typeof chrome.sidePanel.setPanelBehavior === "function") {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }
}

function addChromeEventListener(eventObject, listener) {
  if (!eventObject || typeof eventObject.addListener !== "function") return false;
  eventObject.addListener(listener);
  return true;
}

configureSidePanel();
addChromeEventListener(chrome.runtime && chrome.runtime.onInstalled, () => {
  configureSidePanel();
  setRuntimeState(BossRuntimeState.defaultRuntimeState()).catch(() => {});
  addLog("info", "installed", "Standalone Side Panel architecture initialized").catch(() => {});
});
addChromeEventListener(chrome.runtime && chrome.runtime.onStartup, () => {
  configureSidePanel();
});

async function statusPayload() {
  const [settings, runtime, logs, report, sampleSet, storedPairedState, candidateVisibleFields, candidateVisibleFieldsPipeline, candidateVisibleFieldReadStatus, redactedDomStructureDiagnostic, redactedDomStructureDiagnosticV2] = await Promise.all([
    getSettings(),
    getRuntimeState(),
    getLogs(),
    getLastReport(),
    getCalibrationSamples(),
    getPairedDiagnosticState(),
    getCandidateVisibleFields(),
    getCandidateVisibleFieldsPipeline(),
    getCandidateVisibleFieldReadStatus(),
    getRedactedDomStructureDiagnosticState(),
    getRedactedDomStructureDiagnosticV2State(),
  ]);
  const statusCandidateVisibleFieldsPipeline = normalizeCandidateVisibleFieldsPipeline({
    ...candidateVisibleFieldsPipeline,
    status_returned_field_count: candidateVisibleFieldCount(candidateVisibleFields),
  });
  const pairedState = mergePairedDiagnosticState(storedPairedState, report);
  const mergedSummary = withPairedDiagnosticState(sampleSet.summary, pairedState);
  const pairedNextRequiredStatus = pairedState.current_implementation_manual_retest_completed === true
    ? BossRuntimeState.FIELD_TRACE_REVIEW_NEXT_REQUIRED_STATUS
    : BossRuntimeState.DETAIL_NEXT_REQUIRED_STATUS;
  const runtimeWithCalibrationSummary = BossRuntimeState.applyCalibrationSummary(runtime, mergedSummary);
  if (report && report.paired_overlay_probe && report.paired_overlay_probe.paired_diagnostic_evidence_obtained === true) {
    runtimeWithCalibrationSummary.stage_status = BossRuntimeState.DETAIL_PHASE_STATUS;
    runtimeWithCalibrationSummary.calibration_status = {
      ...runtimeWithCalibrationSummary.calibration_status,
      next_required_status: pairedNextRequiredStatus,
      paired_diagnostic_evidence_obtained: true,
      historical_paired_diagnostic_evidence_obtained: pairedState.historical_paired_diagnostic_evidence_obtained === true,
      current_implementation_manual_retest_completed: pairedState.current_implementation_manual_retest_completed === true,
      current_paired_diagnostic_counted: false,
      layout_shadow_manual_retest_completed: false,
      layout_shadow_latest_scan_counted: false,
      layout_shadow_authoritative_field_pipeline_affected: false,
    };
  }
  return {
    ok: true,
    settings,
    settings_summary: BossExtensionSettingsSchema.settingsSummary(settings),
    runtime: runtimeWithCalibrationSummary,
    paired_overlay_session: activePairedOverlaySession ? {
      pair_id: activePairedOverlaySession.pair_id,
      pair_status: activePairedOverlaySession.status,
      expires_at: activePairedOverlaySession.expires_at,
      tab_bound: !!activePairedOverlaySession.tab_token,
      text_exported: false,
    } : {
      pair_id: "",
      pair_status: "IDLE",
      expires_at: "",
      tab_bound: false,
      text_exported: false,
    },
    logs,
    paired_diagnostic_state: pairedState,
    last_report_summary: summarizeReport(report, mergedSummary),
    calibration_summary: mergedSummary,
    candidate_visible_fields: candidateVisibleFields,
    candidate_visible_fields_summary: summarizeCandidateVisibleFields(candidateVisibleFields),
    candidate_visible_fields_pipeline: statusCandidateVisibleFieldsPipeline,
    candidate_visible_field_read_status: candidateVisibleFieldReadStatus,
    graphical_detail_capture: getGraphicalDetailCaptureSession(),
    canvas_detail_capture: publicCanvasDetailCaptureSession(),
    render_source_probe: publicRenderSourceProbeSession(),
    redacted_dom_structure_diagnostic: redactedDomStructureDiagnostic,
    redacted_dom_structure_diagnostic_v2: redactedDomStructureDiagnosticV2,
  };
}

async function openOrReuseBossPage() {
  const runtime = BossRuntimeState.transition(await getRuntimeState(), "OPENING_PAGE", "user requested BOSS tab");
  await setRuntimeState(runtime);
  const result = await BossTabController.openOrReuseBossTab(chrome);
  const next = BossRuntimeState.transition(runtime, "PAGE_READY", result.action);
  next.page_status = {
    ...next.page_status,
    ...result.tab,
    page_kind: "UNKNOWN",
  };
  await setRuntimeState(next);
  await addLog("info", "boss_tab_ready", `BOSS tab ${result.action}`, { tab_id: result.tab.tab_id });
  return { ok: true, tab: result.tab, action: result.action, scanned: false };
}

async function findScanTargetTab() {
  const tabs = await BossTabController.queryAllowedBossTabs(chrome);
  if (!tabs.length) throw new Error("NO_ALLOWED_BOSS_TAB");
  return tabs[0];
}

async function findActiveBossTabForDiagnostic() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const active = (Array.isArray(tabs) ? tabs : []).filter((tab) => tab && tab.id != null && tab.windowId != null)[0];
  if (!active) throw new Error("NO_ACTIVE_TAB");
  if (!BossTabController.isAllowedBossUrl(active.url || "")) throw new Error("ACTIVE_TAB_NOT_BOSS");
  return active;
}

async function findActiveBossTabForFieldRead() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const active = (Array.isArray(tabs) ? tabs : []).filter((tab) => tab && tab.id != null && tab.windowId != null)[0];
  if (!active) throw new Error("NO_ACTIVE_TAB");
  if (!BossTabController.isAllowedBossUrl(active.url || "")) throw new Error("UNSUPPORTED_PAGE");
  return active;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createAttemptId() {
  return `scan-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 10)}`;
}

function createPairId() {
  return `pair-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 10)}`;
}

function tabToken(tab) {
  if (!tab) return "";
  return `${tab.id || ""}|${tab.windowId || ""}|${String(tab.url || "").split("#")[0]}`;
}

function activeAttempt(attemptId, selectedManualScene, status, reasonCode = "", extra = {}) {
  const now = new Date().toISOString();
  return {
    attempt_id: attemptId,
    status,
    reason_code: reasonCode,
    selected_manual_scene: selectedManualScene,
    scanner_scene: extra.scanner_scene || "UNKNOWN",
    scene_match: extra.scene_match || "NOT_EVALUATED",
    started_at: extra.started_at || now,
    finished_at: status === "IN_PROGRESS" ? "" : now,
    tab_token: extra.tab_token || "",
    source: "readonly_scan_attempt",
  };
}

function pairedAttempt(pairId, status, reasonCode = "", extra = {}) {
  const now = new Date().toISOString();
  return {
    attempt_id: pairId || "",
    status,
    reason_code: reasonCode,
    selected_manual_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
    scanner_scene: extra.scanner_scene || "UNKNOWN",
    scene_match: extra.scene_match || "NOT_EVALUATED",
    started_at: extra.started_at || now,
    finished_at: status === "IN_PROGRESS" ? "" : now,
    tab_token: extra.tab_token || "",
    pair_status: extra.pair_status || status,
    source: "paired_overlay_probe",
  };
}

async function setAttemptRuntime(baseState, attempt) {
  await setRuntimeState(BossRuntimeState.applyAttempt(baseState, attempt));
}

function mapCandidateFieldReadError(reasonCode) {
  const code = String(reasonCode || "");
  if (code === "NO_ACTIVE_TAB" || code === "NO_ALLOWED_BOSS_TAB") return "NO_ACTIVE_TAB";
  if (code === "ORIGIN_NOT_ALLOWED" || code === "UNSUPPORTED_ORIGIN") return "UNSUPPORTED_PAGE";
  if (code === "ACTIVE_TAB_CHANGED") return "STALE_RESPONSE_IGNORED";
  if (["MESSAGE_RECEIVER_MISSING", "MESSAGE_PORT_CLOSED", "MESSAGE_TIMEOUT", "CONTENT_SCRIPT_NOT_READY"].includes(code)) return "CONTENT_SCRIPT_UNAVAILABLE";
  if (["OK", "UNSUPPORTED_PAGE", "READER_NOT_AVAILABLE", "READER_NOT_INVOKED", "NO_VISIBLE_CANDIDATE_DETAIL", "NO_FIELDS_EXTRACTED", "INVALID_RESPONSE_SCHEMA", "STALE_RESPONSE_IGNORED", "VOLATILE_STATE_WRITE_FAILED", "UNEXPECTED_READ_ERROR"].includes(code)) return code;
  return "UNEXPECTED_READ_ERROR";
}

async function candidateFieldReadFailure(reasonCode, extra = {}) {
  const mapped = mapCandidateFieldReadError(reasonCode);
  const status = await storeCandidateVisibleFieldReadStatus({
    reader_invoked: extra.reader_invoked === true,
    content_response_received: extra.content_response_received === true,
    extracted_field_count: Number(extra.extracted_field_count || 0),
    background_field_count: 0,
    side_panel_field_count: 0,
    reason_code: mapped,
  });
  return {
    ok: false,
    error_code: mapped,
    candidate_visible_fields: await getCandidateVisibleFields(),
    candidate_visible_fields_summary: summarizeCandidateVisibleFields(null),
    candidate_visible_fields_pipeline: await getCandidateVisibleFieldsPipeline(),
    candidate_visible_field_read_status: status,
  };
}

function emptyGraphicalDetailCaptureSession(reasonCode = "REGION_NOT_SELECTED") {
  return {
    schema_version: GRAPHICAL_DETAIL_CAPTURE_SCHEMA_VERSION,
    status: "IDLE",
    reason_code: reasonCode,
    region_selected: false,
    region: null,
    segment_count: 0,
    pending_segment: null,
    completed: false,
    max_segments: GRAPHICAL_CAPTURE_MAX_SEGMENTS,
    min_region_width: GRAPHICAL_CAPTURE_MIN_REGION_WIDTH,
    min_region_height: GRAPHICAL_CAPTURE_MIN_REGION_HEIGHT,
    raw_screenshot_persisted: false,
    cropped_image_persisted: false,
    storage_scope: "volatile_extension_memory",
    updated_at: "",
    segments_metadata: [],
  };
}

function normalizeGraphicalRegion(raw) {
  if (!raw || typeof raw !== "object") return null;
  const region = {
    x: Number(raw.x || 0),
    y: Number(raw.y || 0),
    width: Number(raw.width || 0),
    height: Number(raw.height || 0),
    viewport_width: Number(raw.viewport_width || 0),
    viewport_height: Number(raw.viewport_height || 0),
    device_pixel_ratio: Number(raw.device_pixel_ratio || 1) || 1,
  };
  const values = [region.x, region.y, region.width, region.height, region.viewport_width, region.viewport_height];
  if (!values.every((value) => Number.isFinite(value))) return null;
  return region;
}

function validateGraphicalRegion(region) {
  if (!region) return "REGION_NOT_SELECTED";
  if (region.width < GRAPHICAL_CAPTURE_MIN_REGION_WIDTH || region.height < GRAPHICAL_CAPTURE_MIN_REGION_HEIGHT) return "REGION_TOO_SMALL";
  if (region.viewport_width <= 0 || region.viewport_height <= 0) return "REGION_OUT_OF_BOUNDS";
  if (region.x < 0 || region.y < 0 || region.x + region.width > region.viewport_width || region.y + region.height > region.viewport_height) return "REGION_OUT_OF_BOUNDS";
  return "";
}

function normalizeGraphicalDetailCaptureSession(raw) {
  const empty = emptyGraphicalDetailCaptureSession();
  const source = raw && typeof raw === "object" ? raw : {};
  const region = normalizeGraphicalRegion(source.region);
  const segments = Array.isArray(source.segments_metadata)
    ? source.segments_metadata.slice(0, GRAPHICAL_CAPTURE_MAX_SEGMENTS).map((item, index) => ({
      schema_version: GRAPHICAL_DETAIL_SEGMENT_SCHEMA_VERSION,
      segment_id: typeof item.segment_id === "string" && item.segment_id ? item.segment_id.slice(0, 80) : `segment-${index + 1}`,
      captured_at: typeof item.captured_at === "string" ? item.captured_at.slice(0, 80) : "",
      region: normalizeGraphicalRegion(item.region) || region,
      image_width: Number(item.image_width || 0),
      image_height: Number(item.image_height || 0),
      cropped_byte_size: Number(item.cropped_byte_size || 0),
      raw_screenshot_persisted: false,
      cropped_image_persisted: false,
    }))
    : [];
  const pending = source.pending_segment && typeof source.pending_segment === "object"
    ? {
      schema_version: GRAPHICAL_DETAIL_SEGMENT_SCHEMA_VERSION,
      segment_id: typeof source.pending_segment.segment_id === "string" ? source.pending_segment.segment_id.slice(0, 80) : "",
      captured_at: typeof source.pending_segment.captured_at === "string" ? source.pending_segment.captured_at.slice(0, 80) : "",
      region: normalizeGraphicalRegion(source.pending_segment.region) || region,
      image_width: Number(source.pending_segment.image_width || 0),
      image_height: Number(source.pending_segment.image_height || 0),
      cropped_byte_size: Number(source.pending_segment.cropped_byte_size || 0),
      raw_screenshot_persisted: false,
      cropped_image_persisted: false,
    }
    : null;
  return {
    ...empty,
    status: typeof source.status === "string" && source.status ? source.status.slice(0, 80) : empty.status,
    reason_code: typeof source.reason_code === "string" && source.reason_code ? source.reason_code.slice(0, 80) : empty.reason_code,
    region_selected: source.region_selected === true && !!region,
    region,
    segment_count: segments.length,
    pending_segment: pending,
    completed: source.completed === true,
    updated_at: typeof source.updated_at === "string" ? source.updated_at.slice(0, 80) : "",
    segments_metadata: segments,
  };
}

function getGraphicalDetailCaptureSession() {
  return normalizeGraphicalDetailCaptureSession(graphicalDetailCaptureSession);
}

function storeGraphicalDetailCaptureSession(next) {
  graphicalDetailCaptureSession = normalizeGraphicalDetailCaptureSession({
    ...next,
    updated_at: new Date().toISOString(),
  });
  return graphicalDetailCaptureSession;
}

function graphicalCaptureFailure(errorCode, extra = {}) {
  const current = storeGraphicalDetailCaptureSession({
    ...getGraphicalDetailCaptureSession(),
    status: "FAILED",
    reason_code: errorCode || "CROP_FAILED",
    completed: false,
  });
  return {
    ok: false,
    error_code: errorCode || "CROP_FAILED",
    graphical_detail_capture: current,
    ...extra,
  };
}

function graphicalCaptureStaleFailure(errorCode = "STALE_CAPTURE_RESPONSE_IGNORED", extra = {}) {
  return {
    ok: false,
    error_code: errorCode,
    reason_code: errorCode,
    graphical_detail_capture: getGraphicalDetailCaptureSession(),
    ...extra,
  };
}

function resetGraphicalDetailCaptureSession(reasonCode = "REGION_NOT_SELECTED") {
  latestGraphicalDetailCaptureRequestId += 1;
  graphicalDetailCaptureInFlight = false;
  graphicalDetailCaptureSession = emptyGraphicalDetailCaptureSession(reasonCode);
  graphicalDetailCaptureSession.updated_at = new Date().toISOString();
  return graphicalDetailCaptureSession;
}

function validateCaptureDataUrl(dataUrl) {
  return typeof dataUrl === "string" && /^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/=]+$/i.test(dataUrl);
}

async function inspectCapturedDataUrlDimensions(dataUrl) {
  if (!validateCaptureDataUrl(dataUrl)) throw new Error("INVALID_CAPTURE_DATA_URL");
  const dataUrlFetcher = typeof globalThis !== "undefined" ? globalThis["fetch"] : null;
  if (typeof dataUrlFetcher !== "function" || typeof createImageBitmap !== "function") {
    throw new Error("IMAGE_DECODE_FAILED");
  }
  let bitmap = null;
  try {
    const response = await dataUrlFetcher(dataUrl);
    const blob = response && typeof response.blob === "function" ? await response.blob() : null;
    bitmap = await createImageBitmap(blob);
    const width = Number(bitmap && (bitmap.width || bitmap.naturalWidth) || 0);
    const height = Number(bitmap && (bitmap.height || bitmap.naturalHeight) || 0);
    if (!width || !height) throw new Error("IMAGE_DECODE_FAILED");
    return { width, height };
  } catch (error) {
    throw new Error(error && error.message ? error.message : "IMAGE_DECODE_FAILED");
  } finally {
    if (bitmap && typeof bitmap.close === "function") bitmap.close();
  }
}

function normalizeGraphicalSegmentMetadata(raw, fallbackRegion, fallbackIndex = 0) {
  if (!raw || typeof raw !== "object") return null;
  const region = normalizeGraphicalRegion(raw.region) || fallbackRegion;
  if (validateGraphicalRegion(region)) return null;
  const segmentId = typeof raw.segment_id === "string" && raw.segment_id ? raw.segment_id.slice(0, 80) : `segment-${fallbackIndex + 1}`;
  return {
    schema_version: GRAPHICAL_DETAIL_SEGMENT_SCHEMA_VERSION,
    segment_id: segmentId,
    captured_at: typeof raw.captured_at === "string" ? raw.captured_at.slice(0, 80) : new Date().toISOString(),
    region,
    image_width: Number(raw.image_width || 0),
    image_height: Number(raw.image_height || 0),
    cropped_byte_size: Number(raw.cropped_byte_size || 0),
    raw_screenshot_persisted: false,
    cropped_image_persisted: false,
  };
}

// Dormant fallback retained from the earlier graphical screenshot PoC.
// The current M2-A.3 default path is Canvas toBlob via CAPTURE_CURRENT_CANVAS_FRAME;
// this function is not wired to the visible Canvas capture UI.
function captureVisibleTabDataUrl(windowId) {
  if (!chrome.tabs || typeof chrome.tabs.captureVisibleTab !== "function") {
    return Promise.resolve({ ok: false, error_code: "CAPTURE_PERMISSION_UNAVAILABLE" });
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    try {
      const maybePromise = chrome.tabs.captureVisibleTab(windowId, { format: "png" }, (dataUrl) => {
        if (chrome.runtime.lastError) {
          const message = String(chrome.runtime.lastError.message || "");
          const permissionLike = /permission|activeTab|not.*allowed|cannot access/i.test(message);
          finish({ ok: false, error_code: permissionLike ? "CAPTURE_PERMISSION_UNAVAILABLE" : "VISIBLE_TAB_CAPTURE_FAILED", error: message });
          return;
        }
        finish({ ok: true, data_url: dataUrl });
      });
      if (maybePromise && typeof maybePromise.then === "function") {
        maybePromise.then((dataUrl) => finish({ ok: true, data_url: dataUrl }), () => finish({ ok: false, error_code: "VISIBLE_TAB_CAPTURE_FAILED" }));
      }
    } catch (_error) {
      finish({ ok: false, error_code: "VISIBLE_TAB_CAPTURE_FAILED" });
    }
  });
}

async function startGraphicalDetailRegionSelection() {
  if (graphicalDetailCaptureInFlight) return graphicalCaptureFailure("CAPTURE_ALREADY_IN_PROGRESS");
  const startedAt = new Date().toISOString();
  let tab = null;
  try {
    tab = await findActiveBossTabForDiagnostic();
  } catch (_error) {
    return graphicalCaptureFailure("NO_ACTIVE_BOSS_TAB");
  }
  const originalToken = tabToken(tab);
  const readiness = await waitForReadiness(tab, { request_id: `graphical-region-${Date.now()}` }, startedAt, {
    require_graphical_detail_region_selection: true,
  });
  if (!readiness.ok) return graphicalCaptureFailure(readiness.error_code || "CONTENT_SCRIPT_UNAVAILABLE");
  const unchangedBefore = await verifyActiveBossTabForDiagnosticUnchanged(originalToken);
  if (!unchangedBefore.ok) return graphicalCaptureFailure(unchangedBefore.error_code || "ACTIVE_TAB_CHANGED");
  const response = await sendTabMessage(tab.id, BossMessageProtocol.makeMessage("START_GRAPHICAL_DETAIL_REGION_SELECTION", "background", {
    min_width: GRAPHICAL_CAPTURE_MIN_REGION_WIDTH,
    min_height: GRAPHICAL_CAPTURE_MIN_REGION_HEIGHT,
  }), { timeout_ms: GRAPHICAL_REGION_SELECTION_TIMEOUT_MS });
  const unchangedAfter = await verifyActiveBossTabForDiagnosticUnchanged(originalToken);
  if (!unchangedAfter.ok) return graphicalCaptureFailure(unchangedAfter.error_code || "ACTIVE_TAB_CHANGED");
  if (!response || response.ok !== true || !response.region_selection || response.region_selection.selected !== true) {
    return graphicalCaptureFailure((response && response.error_code) || "REGION_NOT_SELECTED");
  }
  const region = normalizeGraphicalRegion(response.region_selection.region);
  const regionError = validateGraphicalRegion(region);
  if (regionError) return graphicalCaptureFailure(regionError);
  const session = storeGraphicalDetailCaptureSession({
    ...emptyGraphicalDetailCaptureSession("OK"),
    status: "REGION_SELECTED",
    reason_code: "OK",
    region_selected: true,
    region,
  });
  latestGraphicalDetailCaptureRequestId += 1;
  return {
    ok: true,
    graphical_detail_capture: session,
    region_selection: {
      schema_version: "graphical_detail_region_selection.v1",
      selected: true,
      region,
      text_exported: false,
      selector_exported: false,
      dom_exported: false,
    },
  };
}

async function captureGraphicalDetailSegment(payload = {}) {
  if (graphicalDetailCaptureInFlight) {
    return graphicalCaptureFailure("CAPTURE_ALREADY_IN_PROGRESS", {
      schema: GRAPHICAL_DETAIL_CAPTURE_RESPONSE_SCHEMA_VERSION,
      request_id: typeof payload.request_id === "string" ? payload.request_id.slice(0, 80) : "",
      reason_code: "CAPTURE_ALREADY_IN_PROGRESS",
    });
  }
  const current = getGraphicalDetailCaptureSession();
  const requestId = typeof payload.request_id === "string" && payload.request_id ? payload.request_id.slice(0, 80) : `gcap-bg-${Date.now().toString(36)}`;
  const fail = (reasonCode, extra = {}) => graphicalCaptureFailure(reasonCode, {
    schema: GRAPHICAL_DETAIL_CAPTURE_RESPONSE_SCHEMA_VERSION,
    request_id: requestId,
    reason_code: reasonCode,
    ...extra,
  });
  const regionError = validateGraphicalRegion(current.region);
  if (regionError) return fail(regionError === "REGION_NOT_SELECTED" ? "CAPTURE_REGION_MISSING" : "CAPTURE_REGION_INVALID");
  if (current.segment_count >= GRAPHICAL_CAPTURE_MAX_SEGMENTS) return fail("CAPTURE_SEGMENT_LIMIT_REACHED");
  graphicalDetailCaptureInFlight = true;
  const captureRequestId = latestGraphicalDetailCaptureRequestId + 1;
  latestGraphicalDetailCaptureRequestId = captureRequestId;
  try {
    let tab = null;
    try {
      tab = await findActiveBossTabForDiagnostic();
    } catch (error) {
      const message = error && error.message ? error.message : "";
      return fail(message === "NO_ACTIVE_TAB" ? "ACTIVE_TAB_NOT_FOUND" : "ACTIVE_TAB_NOT_BOSS");
    }
    const originalToken = tabToken(tab);
    const capture = await captureVisibleTabDataUrl(tab.windowId);
    if (captureRequestId !== latestGraphicalDetailCaptureRequestId) {
      return graphicalCaptureStaleFailure("STALE_CAPTURE_RESPONSE_IGNORED", {
        schema: GRAPHICAL_DETAIL_CAPTURE_RESPONSE_SCHEMA_VERSION,
        request_id: requestId,
      });
    }
    if (!capture.ok) return fail(capture.error_code || "VISIBLE_TAB_CAPTURE_FAILED");
    const captureDataUrl = capture.data_url;
    if (!validateCaptureDataUrl(captureDataUrl)) return fail("INVALID_CAPTURE_DATA_URL");
    const dimensions = await inspectCapturedDataUrlDimensions(captureDataUrl)
      .catch((error) => ({ ok: false, error_code: error && error.message ? error.message : "IMAGE_DECODE_FAILED" }));
    if (captureRequestId !== latestGraphicalDetailCaptureRequestId) {
      return graphicalCaptureStaleFailure("STALE_CAPTURE_RESPONSE_IGNORED", {
        schema: GRAPHICAL_DETAIL_CAPTURE_RESPONSE_SCHEMA_VERSION,
        request_id: requestId,
      });
    }
    if (dimensions && dimensions.ok === false) return fail(dimensions.error_code || "IMAGE_DECODE_FAILED");
    const unchangedAfter = await verifyActiveBossTabForDiagnosticUnchanged(originalToken);
    if (captureRequestId !== latestGraphicalDetailCaptureRequestId) {
      return graphicalCaptureStaleFailure("STALE_CAPTURE_RESPONSE_IGNORED", {
        schema: GRAPHICAL_DETAIL_CAPTURE_RESPONSE_SCHEMA_VERSION,
        request_id: requestId,
      });
    }
    if (!unchangedAfter.ok) return fail(unchangedAfter.error_code || "ACTIVE_TAB_CHANGED");
    const session = storeGraphicalDetailCaptureSession({
      ...current,
      status: "CAPTURE_READY_FOR_PANEL_PROCESSING",
      reason_code: "OK",
      pending_segment: null,
      completed: false,
    });
    return {
      ok: true,
      schema: GRAPHICAL_DETAIL_CAPTURE_RESPONSE_SCHEMA_VERSION,
      request_id: requestId,
      image_data_url: captureDataUrl,
      mime_type: "image/png",
      captured_width: dimensions.width,
      captured_height: dimensions.height,
      raw_screenshot_persisted: false,
      graphical_detail_capture: session,
    };
  } finally {
    graphicalDetailCaptureInFlight = false;
  }
}

function addGraphicalDetailSegment(payload = {}) {
  const current = getGraphicalDetailCaptureSession();
  if (current.segment_count >= GRAPHICAL_CAPTURE_MAX_SEGMENTS) return graphicalCaptureFailure("CAPTURE_SEGMENT_LIMIT_REACHED");
  const payloadSegment = normalizeGraphicalSegmentMetadata(payload && payload.segment_metadata, current.region, current.segment_count);
  const segment = current.pending_segment || payloadSegment;
  if (!segment) return graphicalCaptureFailure("SEGMENT_COMMIT_FAILED");
  const session = storeGraphicalDetailCaptureSession({
    ...current,
    status: "SEGMENT_ADDED",
    reason_code: "OK",
    pending_segment: null,
    completed: false,
    segments_metadata: current.segments_metadata.concat([segment]),
  });
  return { ok: true, graphical_detail_capture: session };
}

function completeGraphicalDetailCapture() {
  const current = getGraphicalDetailCaptureSession();
  if (!current.segment_count) return graphicalCaptureFailure("CAPTURE_SEGMENT_REQUIRED");
  const session = storeGraphicalDetailCaptureSession({
    ...current,
    status: "COMPLETE",
    reason_code: "OK",
    pending_segment: null,
    completed: true,
  });
  return { ok: true, graphical_detail_capture: session };
}

function clearGraphicalDetailCapture() {
  const session = resetGraphicalDetailCaptureSession("REGION_NOT_SELECTED");
  return { ok: true, graphical_detail_capture: session };
}

function canvasDetailEmptySession(reasonCode = "SESSION_NOT_STARTED") {
  return {
    schema_version: CANVAS_DETAIL_CAPTURE_SCHEMA_VERSION,
    status: "IDLE",
    reason_code: reasonCode,
    session_id: "",
    segment_count: 0,
    total_byte_size: 0,
    max_segments: CANVAS_DETAIL_CAPTURE_MAX_SEGMENTS,
    max_segment_bytes: CANVAS_DETAIL_MAX_SEGMENT_BYTES,
    max_total_bytes: CANVAS_DETAIL_MAX_TOTAL_BYTES,
    segments: [],
    completed: false,
    in_flight: false,
    storage_scope: "volatile_extension_memory",
    raw_screenshot_persisted: false,
    canvas_image_persisted: false,
    exported_to_report: false,
    text_exported: false,
    selector_exported: false,
    dom_exported: false,
    updated_at: "",
  };
}

function makeCanvasSessionId() {
  return `canvas-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 10)}`;
}

function isCanvasPngDataUrl(value) {
  return typeof value === "string" && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/i.test(value);
}

function shortCanvasFrameHash(dataUrl) {
  const text = String(dataUrl || "");
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, "0").slice(0, 12);
}

function publicCanvasDetailCaptureSession(raw = canvasDetailCaptureSession) {
  const source = raw && typeof raw === "object" ? raw : canvasDetailEmptySession();
  const segments = Array.isArray(source.segments) ? source.segments.slice(0, CANVAS_DETAIL_CAPTURE_MAX_SEGMENTS).map((segment, index) => ({
    schema_version: CANVAS_DETAIL_SEGMENT_SCHEMA_VERSION,
    segment_id: typeof segment.segment_id === "string" && segment.segment_id ? segment.segment_id.slice(0, 80) : `canvas-segment-${index + 1}`,
    captured_at: typeof segment.captured_at === "string" ? segment.captured_at.slice(0, 80) : "",
    index: index + 1,
    data_url: isCanvasPngDataUrl(segment.data_url) ? segment.data_url : "",
    mime_type: "image/png",
    byte_size: Number(segment.byte_size || 0),
    canvas_width: Number(segment.canvas_width || 0),
    canvas_height: Number(segment.canvas_height || 0),
    display_width: Number(segment.display_width || 0),
    display_height: Number(segment.display_height || 0),
    frame_hash: typeof segment.frame_hash === "string" ? segment.frame_hash.slice(0, 24) : "",
    raw_screenshot_persisted: false,
    canvas_image_persisted: false,
  })) : [];
  const totalBytes = segments.reduce((sum, segment) => sum + Number(segment.byte_size || 0), 0);
  const sourceStatus = typeof source.status === "string" && source.status ? source.status.slice(0, 80) : "IDLE";
  return {
    ...canvasDetailEmptySession(),
    status: sourceStatus === "FAILED" ? "FAILED" : (canvasDetailCaptureInFlight ? "CAPTURING" : sourceStatus),
    reason_code: typeof source.reason_code === "string" && source.reason_code ? source.reason_code.slice(0, 80) : "SESSION_NOT_STARTED",
    session_id: typeof source.session_id === "string" ? source.session_id.slice(0, 80) : "",
    segment_count: segments.length,
    total_byte_size: totalBytes,
    segments,
    completed: source.completed === true,
    in_flight: canvasDetailCaptureInFlight,
    updated_at: typeof source.updated_at === "string" ? source.updated_at.slice(0, 80) : "",
  };
}

function storeCanvasDetailCaptureSession(next) {
  const source = next && typeof next === "object" ? next : {};
  const segments = Array.isArray(source.segments) ? source.segments.slice(0, CANVAS_DETAIL_CAPTURE_MAX_SEGMENTS) : [];
  canvasDetailCaptureSession = {
    ...source,
    schema_version: CANVAS_DETAIL_CAPTURE_SCHEMA_VERSION,
    segments,
    segment_count: segments.length,
    total_byte_size: segments.reduce((sum, item) => sum + Number(item.byte_size || 0), 0),
    updated_at: new Date().toISOString(),
  };
  return canvasDetailCaptureSession;
}

function resetCanvasDetailCaptureSession(reasonCode = "SESSION_CLEARED") {
  latestCanvasDetailCaptureRequestId += 1;
  canvasDetailCaptureInFlight = false;
  canvasDetailCaptureSession = canvasDetailEmptySession(reasonCode);
  canvasDetailCaptureSession.updated_at = new Date().toISOString();
  return publicCanvasDetailCaptureSession();
}

function canvasCaptureFailure(reasonCode, extra = {}) {
  const current = canvasDetailCaptureSession || canvasDetailEmptySession();
  storeCanvasDetailCaptureSession({
    ...current,
    status: "FAILED",
    reason_code: reasonCode || "CANVAS_CAPTURE_FAILED",
    completed: false,
  });
  return {
    ok: false,
    error_code: reasonCode || "CANVAS_CAPTURE_FAILED",
    reason_code: reasonCode || "CANVAS_CAPTURE_FAILED",
    canvas_detail_capture: publicCanvasDetailCaptureSession(),
    ...extra,
  };
}

function validateCanvasFrameResponse(response, requestId) {
  if (!response || typeof response !== "object") return { ok: false, error_code: "EMPTY_CONTENT_RESPONSE" };
  if (response.ok !== true) return { ok: false, error_code: response.error_code || response.reason_code || "CANVAS_CAPTURE_FAILED" };
  if (response.schema_version !== CANVAS_DETAIL_FRAME_SCHEMA_VERSION) return { ok: false, error_code: "CANVAS_RESPONSE_SCHEMA_INVALID" };
  if (response.request_id !== requestId) return { ok: false, error_code: "CANVAS_CAPTURE_STALE" };
  const frame = response.frame && typeof response.frame === "object" ? response.frame : null;
  if (!frame) return { ok: false, error_code: "CANVAS_RESPONSE_SCHEMA_INVALID" };
  if (!isCanvasPngDataUrl(frame.data_url)) return { ok: false, error_code: "CANVAS_DATA_URL_INVALID" };
  if (String(frame.mime_type || "").toLowerCase() !== "image/png") return { ok: false, error_code: "CANVAS_MIME_INVALID" };
  const byteSize = Number(frame.byte_size || 0);
  if (!byteSize) return { ok: false, error_code: "CANVAS_BLOB_EMPTY" };
  if (byteSize > CANVAS_DETAIL_MAX_SEGMENT_BYTES) return { ok: false, error_code: "CANVAS_BLOB_TOO_LARGE" };
  const canvasWidth = Number(frame.canvas_width || 0);
  const canvasHeight = Number(frame.canvas_height || 0);
  if (!canvasWidth || !canvasHeight) return { ok: false, error_code: "CANVAS_RESPONSE_SCHEMA_INVALID" };
  if (response.text_exported === true || response.selector_exported === true || response.dom_exported === true || response.storage_exported === true) {
    return { ok: false, error_code: "CANVAS_PRIVACY_CONTRACT_VIOLATION" };
  }
  return { ok: true, frame: { ...frame, byte_size: byteSize, canvas_width: canvasWidth, canvas_height: canvasHeight } };
}

async function startCanvasDetailCaptureSession() {
  if (canvasDetailCaptureInFlight) return canvasCaptureFailure("CAPTURE_ALREADY_IN_PROGRESS");
  let tab = null;
  try {
    tab = await findActiveBossTabForDiagnostic();
  } catch (_error) {
    return canvasCaptureFailure("NO_ACTIVE_BOSS_TAB");
  }
  const startedAt = new Date().toISOString();
  const readiness = await waitForReadiness(tab, { request_id: `canvas-ready-${Date.now()}` }, startedAt, {
    require_resume_canvas_capture: true,
  });
  if (!readiness.ok) return canvasCaptureFailure(readiness.error_code || "CONTENT_SCRIPT_UNAVAILABLE");
  const session = storeCanvasDetailCaptureSession({
    ...canvasDetailEmptySession("OK"),
    status: "READY",
    reason_code: "OK",
    session_id: makeCanvasSessionId(),
    tab_id: tab.id,
    tab_token: tabToken(tab),
    started_at: startedAt,
    segments: [],
    completed: false,
  });
  latestCanvasDetailCaptureRequestId += 1;
  return { ok: true, canvas_detail_capture: publicCanvasDetailCaptureSession(session) };
}

async function captureCurrentCanvasFrame(payload = {}) {
  if (canvasDetailCaptureInFlight) return canvasCaptureFailure("CAPTURE_ALREADY_IN_PROGRESS");
  const current = canvasDetailCaptureSession;
  if (!current || !current.session_id) return canvasCaptureFailure("CANVAS_SESSION_NOT_STARTED");
  if (current.completed === true || current.status === "COMPLETED") return canvasCaptureFailure("CANVAS_SESSION_ALREADY_COMPLETED");
  const existingSegments = Array.isArray(current.segments) ? current.segments : [];
  if (existingSegments.length >= CANVAS_DETAIL_CAPTURE_MAX_SEGMENTS) return canvasCaptureFailure("CAPTURE_SEGMENT_LIMIT_REACHED");
  const currentTotal = existingSegments.reduce((sum, item) => sum + Number(item.byte_size || 0), 0);
  if (currentTotal >= CANVAS_DETAIL_MAX_TOTAL_BYTES) return canvasCaptureFailure("CANVAS_TOTAL_BYTES_LIMIT_REACHED");
  const requestId = typeof payload.request_id === "string" && payload.request_id ? payload.request_id.slice(0, 80) : `canvas-frame-${Date.now().toString(36)}`;
  canvasDetailCaptureInFlight = true;
  const captureRequestId = latestCanvasDetailCaptureRequestId + 1;
  latestCanvasDetailCaptureRequestId = captureRequestId;
  storeCanvasDetailCaptureSession({ ...current, status: "CAPTURING", reason_code: "OK" });
  const finishCanvasCaptureFailure = (reasonCode, extra = {}) => {
    canvasDetailCaptureInFlight = false;
    return canvasCaptureFailure(reasonCode, extra);
  };
  try {
    const unchangedBefore = await verifyActiveBossTabForDiagnosticUnchanged(current.tab_token);
    if (!unchangedBefore.ok) return finishCanvasCaptureFailure(unchangedBefore.error_code || "ACTIVE_TAB_CHANGED", { request_id: requestId });
    const response = await sendTabMessage(current.tab_id, BossMessageProtocol.makeMessage("CAPTURE_CURRENT_CANVAS_FRAME", "background", {
      request_id: requestId,
      session_id: current.session_id,
      timeout_ms: CANVAS_DETAIL_CAPTURE_TIMEOUT_MS,
      max_segment_bytes: CANVAS_DETAIL_MAX_SEGMENT_BYTES,
    }), { timeout_ms: CANVAS_DETAIL_CAPTURE_TIMEOUT_MS + 1000 });
    if (captureRequestId !== latestCanvasDetailCaptureRequestId || !canvasDetailCaptureSession || canvasDetailCaptureSession.session_id !== current.session_id) {
      return finishCanvasCaptureFailure("CANVAS_CAPTURE_STALE", { request_id: requestId });
    }
    const parsed = validateCanvasFrameResponse(response, requestId);
    if (!parsed.ok) return finishCanvasCaptureFailure(parsed.error_code, { request_id: requestId });
    const unchangedAfter = await verifyActiveBossTabForDiagnosticUnchanged(current.tab_token);
    if (!unchangedAfter.ok) return finishCanvasCaptureFailure(unchangedAfter.error_code || "ACTIVE_TAB_CHANGED", { request_id: requestId });
    const frameHash = shortCanvasFrameHash(parsed.frame.data_url);
    if (existingSegments.some((segment) => segment.data_url === parsed.frame.data_url)) {
      return finishCanvasCaptureFailure("CANVAS_DUPLICATE_FRAME", { request_id: requestId });
    }
    if (currentTotal + parsed.frame.byte_size > CANVAS_DETAIL_MAX_TOTAL_BYTES) {
      return finishCanvasCaptureFailure("CANVAS_TOTAL_BYTES_LIMIT_REACHED", { request_id: requestId });
    }
    const segment = {
      schema_version: CANVAS_DETAIL_SEGMENT_SCHEMA_VERSION,
      segment_id: `canvas-segment-${existingSegments.length + 1}`,
      captured_at: new Date().toISOString(),
      index: existingSegments.length + 1,
      data_url: parsed.frame.data_url,
      mime_type: "image/png",
      byte_size: parsed.frame.byte_size,
      canvas_width: parsed.frame.canvas_width,
      canvas_height: parsed.frame.canvas_height,
      display_width: Number(parsed.frame.display_width || 0),
      display_height: Number(parsed.frame.display_height || 0),
      frame_hash: frameHash,
      raw_screenshot_persisted: false,
      canvas_image_persisted: false,
    };
    const session = storeCanvasDetailCaptureSession({
      ...current,
      status: "FRAME_ADDED",
      reason_code: "OK",
      completed: false,
      segments: existingSegments.concat([segment]),
    });
    canvasDetailCaptureInFlight = false;
    return { ok: true, request_id: requestId, canvas_detail_capture: publicCanvasDetailCaptureSession(session) };
  } catch (error) {
    const message = error && error.message ? String(error.message) : "";
    const reasonCode = /timeout/i.test(message) ? "CANVAS_CAPTURE_TIMEOUT" : "CANVAS_CAPTURE_FAILED";
    return finishCanvasCaptureFailure(reasonCode, { request_id: requestId });
  } finally {
    canvasDetailCaptureInFlight = false;
    if (canvasDetailCaptureSession && canvasDetailCaptureSession.status === "CAPTURING") {
      storeCanvasDetailCaptureSession({ ...canvasDetailCaptureSession, status: "READY" });
    }
  }
}

function undoCanvasDetailSegment() {
  const current = canvasDetailCaptureSession;
  if (!current || !current.session_id) return canvasCaptureFailure("CANVAS_SESSION_NOT_STARTED");
  const segments = Array.isArray(current.segments) ? current.segments.slice() : [];
  if (!segments.length) return canvasCaptureFailure("CANVAS_SEGMENT_REQUIRED");
  segments.pop();
  const session = storeCanvasDetailCaptureSession({
    ...current,
    status: segments.length ? "FRAME_ADDED" : "READY",
    reason_code: "OK",
    completed: false,
    segments,
  });
  latestCanvasDetailCaptureRequestId += 1;
  return { ok: true, canvas_detail_capture: publicCanvasDetailCaptureSession(session) };
}

function finishCanvasDetailCaptureSession() {
  const current = canvasDetailCaptureSession;
  if (!current || !current.session_id) return canvasCaptureFailure("CANVAS_SESSION_NOT_STARTED");
  const segments = Array.isArray(current.segments) ? current.segments : [];
  if (!segments.length) return canvasCaptureFailure("CAPTURE_SEGMENT_REQUIRED");
  const session = storeCanvasDetailCaptureSession({
    ...current,
    status: "COMPLETED",
    reason_code: "OK",
    completed: true,
  });
  latestCanvasDetailCaptureRequestId += 1;
  return { ok: true, canvas_detail_capture: publicCanvasDetailCaptureSession(session) };
}

function clearCanvasDetailCaptureSession() {
  return { ok: true, canvas_detail_capture: resetCanvasDetailCaptureSession("SESSION_CLEARED") };
}

const RENDER_SOURCE_SEMANTIC_CATEGORIES = Object.freeze([
  "IDENTITY_LIKE",
  "WORK_EXPERIENCE_LIKE",
  "PROJECT_EXPERIENCE_LIKE",
  "EDUCATION_LIKE",
  "JOB_EXPECTATION_LIKE",
  "DESCRIPTION_LIKE",
]);
const RENDER_SOURCE_SECTION_HEADINGS = Object.freeze([
  "BASIC_INFO",
  "JOB_EXPECTATION",
  "PERSONAL_DESCRIPTION",
  "WORK_EXPERIENCE",
  "PROJECT_EXPERIENCE",
  "EDUCATION_EXPERIENCE",
]);

function renderSourceCountMap(keys) {
  return keys.reduce((memo, key) => {
    memo[key] = 0;
    return memo;
  }, {});
}

function renderSourceEmptySummary() {
  return {
    schema_version: RENDER_SOURCE_PROBE_SUMMARY_SCHEMA_VERSION,
    same_origin_response_count: 0,
    fetch_response_count: 0,
    xhr_response_count: 0,
    json_parse_success_count: 0,
    json_parse_failure_count: 0,
    oversize_skipped_count: 0,
    non_json_skipped_count: 0,
    candidate_structure_match_count: 0,
    semantic_category_hits: renderSourceCountMap(RENDER_SOURCE_SEMANTIC_CATEGORIES),
    highest_anonymous_structure_score: 0,
    canvas_2d_text_call_count: 0,
    fill_text_call_count: 0,
    stroke_text_call_count: 0,
    total_text_character_count_bucket: "0",
    chinese_text_call_count: 0,
    fixed_section_heading_hits: renderSourceCountMap(RENDER_SOURCE_SECTION_HEADINGS),
    offscreen_canvas_detected: false,
    fetch_hook_failed: false,
    xhr_hook_failed: false,
    canvas_hook_failed: false,
    text_exported: false,
    url_exported: false,
    header_exported: false,
    body_exported: false,
    storage_written: false,
    invalid_message_count: 0,
  };
}

function renderSourceFiniteCount(value) {
  const number = Number(value || 0);
  if (!Number.isFinite(number) || number < 0) return 0;
  return Math.min(1000000, Math.floor(number));
}

function normalizeRenderSourceCountMap(value, keys) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return keys.reduce((memo, key) => {
    memo[key] = renderSourceFiniteCount(source[key]);
    return memo;
  }, {});
}

function normalizeRenderSourceSummary(raw = {}) {
  const summary = raw && typeof raw === "object" ? raw : {};
  return {
    schema_version: RENDER_SOURCE_PROBE_SUMMARY_SCHEMA_VERSION,
    same_origin_response_count: renderSourceFiniteCount(summary.same_origin_response_count),
    fetch_response_count: renderSourceFiniteCount(summary.fetch_response_count),
    xhr_response_count: renderSourceFiniteCount(summary.xhr_response_count),
    json_parse_success_count: renderSourceFiniteCount(summary.json_parse_success_count),
    json_parse_failure_count: renderSourceFiniteCount(summary.json_parse_failure_count),
    oversize_skipped_count: renderSourceFiniteCount(summary.oversize_skipped_count),
    non_json_skipped_count: renderSourceFiniteCount(summary.non_json_skipped_count),
    candidate_structure_match_count: renderSourceFiniteCount(summary.candidate_structure_match_count),
    semantic_category_hits: normalizeRenderSourceCountMap(summary.semantic_category_hits, RENDER_SOURCE_SEMANTIC_CATEGORIES),
    highest_anonymous_structure_score: renderSourceFiniteCount(summary.highest_anonymous_structure_score),
    canvas_2d_text_call_count: renderSourceFiniteCount(summary.canvas_2d_text_call_count),
    fill_text_call_count: renderSourceFiniteCount(summary.fill_text_call_count),
    stroke_text_call_count: renderSourceFiniteCount(summary.stroke_text_call_count),
    total_text_character_count_bucket: ["0", "1_20", "21_80", "81_300", "300_PLUS"].includes(summary.total_text_character_count_bucket) ? summary.total_text_character_count_bucket : "0",
    chinese_text_call_count: renderSourceFiniteCount(summary.chinese_text_call_count),
    fixed_section_heading_hits: normalizeRenderSourceCountMap(summary.fixed_section_heading_hits, RENDER_SOURCE_SECTION_HEADINGS),
    offscreen_canvas_detected: summary.offscreen_canvas_detected === true,
    fetch_hook_failed: summary.fetch_hook_failed === true,
    xhr_hook_failed: summary.xhr_hook_failed === true,
    canvas_hook_failed: summary.canvas_hook_failed === true,
    text_exported: summary.text_exported === true,
    url_exported: summary.url_exported === true,
    header_exported: summary.header_exported === true,
    body_exported: summary.body_exported === true,
    storage_written: summary.storage_written === true,
    invalid_message_count: renderSourceFiniteCount(summary.invalid_message_count),
  };
}

function mergeRenderSourceSummary(previous = {}, incoming = {}) {
  const base = normalizeRenderSourceSummary(previous);
  const next = normalizeRenderSourceSummary(incoming);
  const merged = { ...base };
  [
    "same_origin_response_count",
    "fetch_response_count",
    "xhr_response_count",
    "json_parse_success_count",
    "json_parse_failure_count",
    "oversize_skipped_count",
    "non_json_skipped_count",
    "candidate_structure_match_count",
    "canvas_2d_text_call_count",
    "fill_text_call_count",
    "stroke_text_call_count",
    "chinese_text_call_count",
    "invalid_message_count",
  ].forEach((key) => {
    merged[key] = Math.max(renderSourceFiniteCount(base[key]), renderSourceFiniteCount(next[key]));
  });
  merged.highest_anonymous_structure_score = Math.max(base.highest_anonymous_structure_score, next.highest_anonymous_structure_score);
  RENDER_SOURCE_SEMANTIC_CATEGORIES.forEach((key) => {
    merged.semantic_category_hits[key] = Math.max(base.semantic_category_hits[key], next.semantic_category_hits[key]);
  });
  RENDER_SOURCE_SECTION_HEADINGS.forEach((key) => {
    merged.fixed_section_heading_hits[key] = Math.max(base.fixed_section_heading_hits[key], next.fixed_section_heading_hits[key]);
  });
  merged.total_text_character_count_bucket = next.total_text_character_count_bucket === "0" ? base.total_text_character_count_bucket : next.total_text_character_count_bucket;
  merged.offscreen_canvas_detected = base.offscreen_canvas_detected || next.offscreen_canvas_detected;
  merged.fetch_hook_failed = base.fetch_hook_failed || next.fetch_hook_failed;
  merged.xhr_hook_failed = base.xhr_hook_failed || next.xhr_hook_failed;
  merged.canvas_hook_failed = base.canvas_hook_failed || next.canvas_hook_failed;
  merged.text_exported = base.text_exported || next.text_exported;
  merged.url_exported = base.url_exported || next.url_exported;
  merged.header_exported = base.header_exported || next.header_exported;
  merged.body_exported = base.body_exported || next.body_exported;
  merged.storage_written = base.storage_written || next.storage_written;
  return merged;
}

function createRenderSourceProbeId() {
  return `rsp-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 10)}`;
}

function createRenderSourceNonce() {
  return `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`.slice(0, 48);
}

function emptyRenderSourceProbeSession(reasonCode = "") {
  return {
    schema_version: RENDER_SOURCE_PROBE_SCHEMA_VERSION,
    status: "IDLE",
    session_id: "",
    started_at: "",
    finalized_at: "",
    conclusion: "",
    reason_code: reasonCode,
    summary: renderSourceEmptySummary(),
    volatile_only: true,
    storage_written: false,
    screenshot_used: false,
    ocr_used: false,
    ai_used: false,
    raw_values_persisted: false,
    real_selector_frozen: false,
    counts_for_evidence: false,
  };
}

function publicRenderSourceProbeSession(session = renderSourceProbeSession) {
  if (!session || typeof session !== "object") return emptyRenderSourceProbeSession();
  const publicSession = {
    ...emptyRenderSourceProbeSession(),
    ...session,
    summary: normalizeRenderSourceSummary(session.summary),
  };
  delete publicSession.nonce;
  delete publicSession.tab_id;
  delete publicSession.tab_token;
  return publicSession;
}

function renderSourceHeadingHitCount(summary = {}) {
  return Object.values(summary.fixed_section_heading_hits || {}).reduce((total, value) => total + renderSourceFiniteCount(value), 0);
}

function deriveRenderSourceConclusion(summary = {}) {
  const normalized = normalizeRenderSourceSummary(summary);
  if (normalized.text_exported || normalized.url_exported || normalized.header_exported || normalized.body_exported || normalized.storage_written) {
    return { conclusion: "PROBE_FAILED", reason_code: "PROBE_BRIDGE_SCHEMA_INVALID" };
  }
  if (normalized.fetch_hook_failed) return { conclusion: "PROBE_FAILED", reason_code: "PROBE_FETCH_HOOK_FAILED" };
  if (normalized.xhr_hook_failed) return { conclusion: "PROBE_FAILED", reason_code: "PROBE_XHR_HOOK_FAILED" };
  if (normalized.canvas_hook_failed) return { conclusion: "PROBE_FAILED", reason_code: "PROBE_CANVAS_HOOK_FAILED" };
  if (normalized.invalid_message_count > 0) return { conclusion: "PROBE_FAILED", reason_code: "PROBE_BRIDGE_SCHEMA_INVALID" };
  const structuredFound = normalized.candidate_structure_match_count > 0;
  const headingHits = renderSourceHeadingHitCount(normalized);
  const canvasFound = normalized.canvas_2d_text_call_count >= 4
    && normalized.chinese_text_call_count >= 1
    && headingHits >= 1;
  if (structuredFound && canvasFound) return { conclusion: "STRUCTURED_RESPONSE_AND_CANVAS_TEXT_FOUND", reason_code: "" };
  if (structuredFound) return { conclusion: "STRUCTURED_RESPONSE_FOUND", reason_code: "" };
  if (canvasFound) return { conclusion: "CANVAS_TEXT_FOUND", reason_code: "" };
  const observed = normalized.same_origin_response_count
    + normalized.canvas_2d_text_call_count
    + normalized.json_parse_failure_count
    + normalized.non_json_skipped_count
    + normalized.oversize_skipped_count;
  return {
    conclusion: "NO_READABLE_TEXT_SOURCE_FOUND",
    reason_code: observed > 0 ? "" : "PROBE_NO_OBSERVATIONS",
  };
}

async function armRenderSourceProbe() {
  if (renderSourceProbeSession && renderSourceProbeSession.status === "OBSERVING") {
    return { ok: false, error_code: "PROBE_ALREADY_ACTIVE", render_source_probe: publicRenderSourceProbeSession() };
  }
  let tab = null;
  try {
    tab = await findActiveBossTabForDiagnostic();
  } catch (error) {
    renderSourceProbeSession = {
      ...emptyRenderSourceProbeSession(error && error.message ? error.message : "NO_ACTIVE_TAB"),
      status: "FAILED",
      conclusion: "PROBE_FAILED",
      reason_code: error && error.message === "ACTIVE_TAB_NOT_BOSS" ? "ACTIVE_TAB_NOT_BOSS" : "NO_ACTIVE_TAB",
      finalized_at: new Date().toISOString(),
    };
    return { ok: false, error_code: renderSourceProbeSession.reason_code, render_source_probe: publicRenderSourceProbeSession() };
  }
  const session = {
    ...emptyRenderSourceProbeSession(),
    status: "OBSERVING",
    session_id: createRenderSourceProbeId(),
    nonce: createRenderSourceNonce(),
    tab_id: tab.id,
    tab_token: tabToken(tab),
    started_at: new Date().toISOString(),
    summary: renderSourceEmptySummary(),
  };
  renderSourceProbeSession = session;
  const response = await sendTabMessage(tab.id, BossMessageProtocol.makeMessage("ARM_RENDER_SOURCE_PROBE", "background", {
    session_id: session.session_id,
    nonce: session.nonce,
  }));
  if (!response || response.ok !== true) {
    renderSourceProbeSession = {
      ...session,
      status: "FAILED",
      conclusion: "PROBE_FAILED",
      reason_code: (response && response.error_code) || "PROBE_MAIN_WORLD_NOT_READY",
      finalized_at: new Date().toISOString(),
    };
    return { ok: false, error_code: renderSourceProbeSession.reason_code, render_source_probe: publicRenderSourceProbeSession() };
  }
  return {
    ok: renderSourceProbeSession.conclusion !== "PROBE_FAILED",
    error_code: renderSourceProbeSession.conclusion === "PROBE_FAILED" ? (renderSourceProbeSession.reason_code || "PROBE_FAILED") : "",
    render_source_probe: publicRenderSourceProbeSession(),
  };
}

function updateRenderSourceProbeFromContent(payload = {}) {
  const sessionId = String(payload.session_id || "");
  const nonce = String(payload.nonce || "");
  if (!renderSourceProbeSession || renderSourceProbeSession.status !== "OBSERVING") {
    return { ok: false, error_code: "PROBE_NOT_ACTIVE", render_source_probe: publicRenderSourceProbeSession() };
  }
  if (sessionId !== renderSourceProbeSession.session_id || nonce !== renderSourceProbeSession.nonce) {
    renderSourceProbeSession.summary = mergeRenderSourceSummary(renderSourceProbeSession.summary, {
      invalid_message_count: renderSourceFiniteCount(renderSourceProbeSession.summary.invalid_message_count) + 1,
    });
    return { ok: false, error_code: "PROBE_SESSION_MISMATCH", render_source_probe: publicRenderSourceProbeSession() };
  }
  renderSourceProbeSession.summary = mergeRenderSourceSummary(renderSourceProbeSession.summary, {
    ...(payload.summary || {}),
    invalid_message_count: payload.invalid_message_count || (payload.summary && payload.summary.invalid_message_count) || 0,
  });
  renderSourceProbeSession.reason_code = payload.error_code || (payload.summary && payload.summary.reason_code) || "";
  return { ok: true, render_source_probe: publicRenderSourceProbeSession() };
}

async function finalizeRenderSourceProbe() {
  if (!renderSourceProbeSession || renderSourceProbeSession.status !== "OBSERVING") {
    const current = publicRenderSourceProbeSession();
    return { ok: false, error_code: current.status === "RESULT_READY" ? "" : "PROBE_NOT_ACTIVE", render_source_probe: current };
  }
  const session = renderSourceProbeSession;
  const response = await sendTabMessage(session.tab_id, BossMessageProtocol.makeMessage("FINALIZE_RENDER_SOURCE_PROBE", "background", {
    session_id: session.session_id,
    nonce: session.nonce,
  }));
  const derived = deriveRenderSourceConclusion(session.summary);
  if (!response || response.ok !== true) {
    const hasObservation = renderSourceFiniteCount(session.summary.same_origin_response_count) + renderSourceFiniteCount(session.summary.canvas_2d_text_call_count) > 0;
    renderSourceProbeSession = {
      ...session,
      status: hasObservation ? "RESULT_READY" : "FAILED",
      conclusion: hasObservation ? derived.conclusion : "PROBE_FAILED",
      reason_code: hasObservation ? derived.reason_code : ((response && response.error_code) || "PROBE_FINALIZE_TIMEOUT"),
      finalized_at: new Date().toISOString(),
    };
    return { ok: hasObservation, error_code: renderSourceProbeSession.reason_code, render_source_probe: publicRenderSourceProbeSession() };
  }
  renderSourceProbeSession = {
    ...session,
    status: derived.conclusion === "PROBE_FAILED" ? "FAILED" : "RESULT_READY",
    conclusion: derived.conclusion,
    reason_code: derived.reason_code,
    finalized_at: new Date().toISOString(),
  };
  return {
    ok: renderSourceProbeSession.conclusion !== "PROBE_FAILED",
    error_code: renderSourceProbeSession.conclusion === "PROBE_FAILED" ? (renderSourceProbeSession.reason_code || "PROBE_FAILED") : "",
    render_source_probe: publicRenderSourceProbeSession(),
  };
}

async function clearRenderSourceProbe() {
  const session = renderSourceProbeSession;
  if (session && session.status === "OBSERVING" && session.tab_id != null) {
    await sendTabMessage(session.tab_id, BossMessageProtocol.makeMessage("CLEAR_RENDER_SOURCE_PROBE", "background", {
      session_id: session.session_id,
      nonce: session.nonce,
    })).catch(() => {});
  }
  renderSourceProbeSession = null;
  return { ok: true, render_source_probe: publicRenderSourceProbeSession() };
}

addChromeEventListener(chrome.tabs && chrome.tabs.onActivated, () => {
  resetGraphicalDetailCaptureSession("ACTIVE_TAB_CHANGED");
  resetCanvasDetailCaptureSession("ACTIVE_TAB_CHANGED");
  if (renderSourceProbeSession && renderSourceProbeSession.status === "OBSERVING") {
    renderSourceProbeSession = {
      ...renderSourceProbeSession,
      status: "FAILED",
      conclusion: "PROBE_FAILED",
      reason_code: "PROBE_STALE_RESULT_IGNORED",
      finalized_at: new Date().toISOString(),
    };
  }
});
addChromeEventListener(chrome.tabs && chrome.tabs.onRemoved, () => {
  resetGraphicalDetailCaptureSession("ACTIVE_TAB_CHANGED");
  resetCanvasDetailCaptureSession("ACTIVE_TAB_CHANGED");
  if (renderSourceProbeSession && renderSourceProbeSession.status === "OBSERVING") {
    renderSourceProbeSession = {
      ...renderSourceProbeSession,
      status: "FAILED",
      conclusion: "PROBE_FAILED",
      reason_code: "PROBE_STALE_RESULT_IGNORED",
      finalized_at: new Date().toISOString(),
    };
  }
});
addChromeEventListener(chrome.tabs && chrome.tabs.onUpdated, (_tabId, changeInfo = {}) => {
  if (changeInfo && (changeInfo.status === "loading" || typeof changeInfo.url === "string")) {
    resetGraphicalDetailCaptureSession("CAPTURE_SESSION_CLEARED_BY_NAVIGATION");
    resetCanvasDetailCaptureSession("CAPTURE_SESSION_CLEARED_BY_NAVIGATION");
    if (renderSourceProbeSession && renderSourceProbeSession.status === "OBSERVING") {
      renderSourceProbeSession = {
        ...renderSourceProbeSession,
        status: "FAILED",
        conclusion: "PROBE_FAILED",
        reason_code: "PROBE_STALE_RESULT_IGNORED",
        finalized_at: new Date().toISOString(),
      };
    }
  }
});

async function sendTabMessage(tabId, message, options = {}) {
  const timeoutMs = Number(options.timeout_ms || MESSAGE_TIMEOUT_MS);
  const classifyLastError = (value) => {
    const text = String(value || "");
    if (/message port closed/i.test(text)) return "MESSAGE_PORT_CLOSED";
    if (/receiving end does not exist|could not establish connection/i.test(text)) return "MESSAGE_RECEIVER_MISSING";
    return "MESSAGE_RECEIVER_MISSING";
  };
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({ ok: false, error_code: "MESSAGE_TIMEOUT" });
    }, timeoutMs);
    const done = (response) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (chrome.runtime.lastError) {
        resolve({
          ok: false,
          error_code: classifyLastError(chrome.runtime.lastError.message),
          error: chrome.runtime.lastError.message,
        });
        return;
      }
      resolve(response || { ok: false, error_code: "EMPTY_CONTENT_RESPONSE" });
    };
    try {
      chrome.tabs.sendMessage(tabId, message, { frameId: 0 }, done);
    } catch (error) {
      clearTimeout(timer);
      settled = true;
      resolve({ ok: false, error_code: "MESSAGE_PORT_CLOSED", error: error && error.message ? error.message : "message port closed" });
    }
  });
}

function normalizeCalibrationPayload(payload = {}) {
  const scene = normalizeManualCalibrationScene(payload && payload.calibration_scene);
  const attemptId = payload && typeof payload.scan_attempt_id === "string" && /^scan-[a-z0-9-]{8,80}$/i.test(payload.scan_attempt_id)
    ? payload.scan_attempt_id
    : createAttemptId();
  return { calibration_scene: scene, scan_attempt_id: attemptId };
}

function readinessReason(response, requirements = {}) {
  if (!response || !response.ok) return response && response.error_code ? response.error_code : "CONTENT_SCRIPT_NOT_READY";
  const readiness = response.readiness || response.data || {};
  if (readiness.content_bridge_version !== EXPECTED_CONTENT_BRIDGE_VERSION) return "CONTENT_SCRIPT_VERSION_MISMATCH";
  if (readiness.supported_scan_entry !== true || readiness.scanner_available !== true) return "CONTENT_SCRIPT_NOT_READY";
  if (requirements.require_candidate_visible_field_reader === true && readiness.supported_candidate_visible_field_reader !== true) return "READER_NOT_AVAILABLE";
  if (requirements.require_paired_overlay_probe === true && readiness.supported_paired_overlay_probe !== true) return "PAIRED_OVERLAY_PROBE_NOT_LOADED";
  if (requirements.require_redacted_dom_structure_diagnostic === true && readiness.supported_redacted_dom_structure_diagnostic !== true) return "REDACTED_DOM_STRUCTURE_DIAGNOSTIC_NOT_LOADED";
  if (requirements.require_redacted_dom_structure_diagnostic_v2 === true && readiness.supported_redacted_dom_structure_diagnostic_v2 !== true) return "REDACTED_DOM_STRUCTURE_DIAGNOSTIC_V2_NOT_LOADED";
  if (requirements.require_graphical_detail_region_selection === true && readiness.supported_graphical_detail_region_selection !== true) return "REGION_SELECTION_NOT_AVAILABLE";
  if (requirements.require_resume_canvas_capture === true && readiness.supported_resume_canvas_capture !== true) return "RESUME_CANVAS_CAPTURE_NOT_AVAILABLE";
  if (readiness.document_ready_state === "loading") return "PAGE_NOT_READY";
  if (readiness.supported_frame_ready !== true) return "SUPPORTED_FRAME_NOT_READY";
  return "";
}

async function waitForReadiness(tab, scanPayload, startedAt, requirements = {}) {
  let lastResponse = null;
  for (let index = 0; index < READINESS_RETRY_LIMIT; index += 1) {
    const response = await sendTabMessage(tab.id, BossMessageProtocol.makeMessage("READINESS_PROBE", "background", scanPayload), {
      timeout_ms: MESSAGE_TIMEOUT_MS,
    });
    lastResponse = response;
    const reason = readinessReason(response, requirements);
    if (!reason) return { ok: true, response };
    if (!["MESSAGE_RECEIVER_MISSING", "MESSAGE_PORT_CLOSED", "CONTENT_SCRIPT_NOT_READY", "PAGE_NOT_READY", "SUPPORTED_FRAME_NOT_READY", "MESSAGE_TIMEOUT"].includes(reason)) {
      return { ok: false, error_code: reason, response };
    }
    if (index < READINESS_RETRY_LIMIT - 1) await sleep(READINESS_RETRY_DELAY_MS);
  }
  return { ok: false, error_code: readinessReason(lastResponse, requirements) || "CONTENT_SCRIPT_NOT_READY", response: lastResponse, started_at: startedAt };
}

async function verifyActiveTabUnchanged(originalToken) {
  const current = await findScanTargetTab();
  if (tabToken(current) !== originalToken) return { ok: false, error_code: "ACTIVE_TAB_CHANGED", tab: current };
  return { ok: true, tab: current };
}

async function verifyActiveBossTabForDiagnosticUnchanged(originalToken) {
  try {
    const current = await findActiveBossTabForDiagnostic();
    if (tabToken(current) !== originalToken) return { ok: false, error_code: "ACTIVE_TAB_CHANGED", tab: current };
    return { ok: true, tab: current };
  } catch (_error) {
    return { ok: false, error_code: "ORIGIN_NOT_ALLOWED" };
  }
}

async function readonlyScan(payload = {}) {
  const scanPayload = normalizeCalibrationPayload(payload);
  const attemptId = scanPayload.scan_attempt_id;
  const selectedScene = scanPayload.calibration_scene;
  if (completedScanAttempts.has(attemptId)) return completedScanAttempts.get(attemptId);
  if (activeScanAttemptId && activeScanAttemptId !== attemptId) {
    return {
      ok: false,
      error_code: "SCAN_ALREADY_IN_PROGRESS",
      attempt: { attempt_id: activeScanAttemptId, status: "IN_PROGRESS" },
    };
  }
  activeScanAttemptId = attemptId;
  const startedAt = new Date().toISOString();
  const initialRuntime = await getRuntimeState();
  let originalTabToken = "";
  let waiting = BossRuntimeState.transition(initialRuntime, "WAITING_FOR_READINESS", "checking content bridge readiness");
  const failAttempt = async (reasonCode, response = null, runtimeBase = waiting) => {
    const attempt = activeAttempt(attemptId, selectedScene, "FAILED", reasonCode, {
      started_at: startedAt,
      tab_token: originalTabToken,
      scanner_scene: response && response.readiness ? response.readiness.scanner_scene : "UNKNOWN",
    });
    const blocked = BossRuntimeState.transition(runtimeBase, "BLOCKED", reasonCode);
    await setAttemptRuntime(blocked, attempt);
    await addLog("warn", "readonly_scan_blocked", reasonCode, { attempt_id: attemptId });
    const result = { ok: false, error_code: reasonCode, attempt, response };
    completedScanAttempts.set(attemptId, result);
    return result;
  };
  try {
    const tab = await findScanTargetTab();
    originalTabToken = tabToken(tab);
    waiting = BossRuntimeState.transition(initialRuntime, "WAITING_FOR_READINESS", "checking content bridge readiness");
    await setAttemptRuntime(waiting, activeAttempt(attemptId, selectedScene, "IN_PROGRESS", "", {
      started_at: startedAt,
      tab_token: originalTabToken,
    }));
    const readiness = await waitForReadiness(tab, scanPayload, startedAt);
    if (!readiness.ok) return await failAttempt(readiness.error_code || "CONTENT_SCRIPT_NOT_READY", readiness.response);
    const unchangedBeforeScan = await verifyActiveTabUnchanged(originalTabToken);
    if (!unchangedBeforeScan.ok) return await failAttempt(unchangedBeforeScan.error_code);
    const scanning = BossRuntimeState.transition(await getRuntimeState(), "READ_ONLY_SCANNING", "content bridge ready");
    await setAttemptRuntime(scanning, activeAttempt(attemptId, selectedScene, "IN_PROGRESS", "", {
      started_at: startedAt,
      tab_token: originalTabToken,
      scanner_scene: readiness.response && readiness.response.readiness ? readiness.response.readiness.scanner_scene : "UNKNOWN",
    }));
    const response = await sendTabMessage(tab.id, BossMessageProtocol.makeMessage("READONLY_SCAN", "background", scanPayload), {
      timeout_ms: MESSAGE_TIMEOUT_MS,
    });
    const unchangedAfterScan = await verifyActiveTabUnchanged(originalTabToken);
    if (!unchangedAfterScan.ok) return await failAttempt("ACTIVE_TAB_CHANGED", response, scanning);
    if (!response || !response.ok) {
      return await failAttempt((response && response.error_code) || "READONLY_SCAN_FAILED", response, scanning);
    }
    const report = response.data || {};
    const privacy = report.privacy_validation_result || { ok: false };
    if (!privacy.ok) {
      return await failAttempt("PRIVACY_VALIDATION_FAILED", response, scanning);
    }
    const sampleResult = await BossCalibrationEvidence.addReportToSampleSet(await getCalibrationSamples(), report);
    if (!sampleResult.ok) {
      return await failAttempt(sampleResult.error_code || "CALIBRATION_REPORT_REJECTED", response, scanning);
    }
    const reportWithSummary = {
      ...report,
      next_required_status: sampleResult.summary.next_required_status,
      multi_sample_guidance: {
        ...(report.multi_sample_guidance || {}),
        required_action: sampleResult.summary.next_required_status,
      },
      evidence_summary: sampleResult.summary,
    };
    await storeLastReport(reportWithSummary);
    await storeCalibrationSamples(sampleResult.sample_set);
    const next = BossRuntimeState.applyCalibrationReport(scanning, reportWithSummary, sampleResult.summary);
    const attempt = activeAttempt(attemptId, selectedScene, "SUCCESS", "", {
      started_at: startedAt,
      tab_token: originalTabToken,
      scanner_scene: (reportWithSummary.manual_calibration && reportWithSummary.manual_calibration.scanner_scene) || "UNKNOWN",
      scene_match: reportWithSummary.manual_calibration && reportWithSummary.manual_calibration.scene_match === true ? "true" : "false",
    });
    next.current_or_last_attempt = attempt;
    next.page_status = {
      tab_id: tab.id,
      window_id: tab.windowId,
      origin: new URL(tab.url).origin,
      title: tab.title || "",
      page_kind: reportWithSummary.page_kind || "unknown",
    };
    await setRuntimeState(next);
    await addLog("info", "readonly_scan_completed", "Read-only redacted calibration scan completed", {
      attempt_id: attemptId,
      page_kind: reportWithSummary.page_kind || "unknown",
      selector_status: reportWithSummary.selector_status || "UNKNOWN",
      independent_sample_count: sampleResult.summary.independent_sample_count,
      duplicate_sample: sampleResult.duplicate ? "true" : "false",
    });
    const result = { ok: true, attempt, report_summary: summarizeReport(reportWithSummary, sampleResult.summary), calibration_summary: sampleResult.summary, report: reportWithSummary };
    completedScanAttempts.set(attemptId, result);
    return result;
  } catch (error) {
    const reasonCode = error && error.message === "NO_ALLOWED_BOSS_TAB" ? "NO_ALLOWED_BOSS_TAB" : "READONLY_SCAN_FAILED";
    return await failAttempt(reasonCode, null, waiting);
  } finally {
    if (activeScanAttemptId === attemptId) activeScanAttemptId = "";
  }
}

async function readCurrentVisibleCandidateFields() {
  if (candidateVisibleFieldReadInFlight) {
    return candidateFieldReadFailure("READER_NOT_INVOKED");
  }
  candidateVisibleFieldReadInFlight = true;
  latestCandidateVisibleFieldReadRequestId += 1;
  const requestId = latestCandidateVisibleFieldReadRequestId;
  await clearCandidateVisibleFields();
  await storeCandidateVisibleFieldReadStatus(emptyCandidateVisibleFieldReadStatus("READER_NOT_INVOKED"));
  let originalTabToken = "";
  try {
    const tab = await findActiveBossTabForFieldRead();
    originalTabToken = tabToken(tab);
    const readiness = await waitForReadiness(tab, { request_id: requestId }, new Date().toISOString(), {
      require_candidate_visible_field_reader: true,
    });
    if (!readiness.ok) return candidateFieldReadFailure(readiness.error_code || "CONTENT_SCRIPT_UNAVAILABLE");
    const unchangedBefore = await verifyActiveBossTabForDiagnosticUnchanged(originalTabToken);
    if (!unchangedBefore.ok) return candidateFieldReadFailure(unchangedBefore.error_code || "ACTIVE_TAB_CHANGED");
    const response = await sendTabMessage(tab.id, BossMessageProtocol.makeMessage("READ_CURRENT_VISIBLE_CANDIDATE_FIELDS", "background", {
      request_id: requestId,
    }), { timeout_ms: MESSAGE_TIMEOUT_MS });
    const unchangedAfter = await verifyActiveBossTabForDiagnosticUnchanged(originalTabToken);
    if (!unchangedAfter.ok) return candidateFieldReadFailure(unchangedAfter.error_code || "ACTIVE_TAB_CHANGED", {
      content_response_received: !!response,
    });
    if (requestId !== latestCandidateVisibleFieldReadRequestId) {
      return {
        ok: false,
        error_code: "STALE_RESPONSE_IGNORED",
        candidate_visible_fields: await getCandidateVisibleFields(),
        candidate_visible_fields_summary: summarizeCandidateVisibleFields(await getCandidateVisibleFields()),
        candidate_visible_fields_pipeline: await getCandidateVisibleFieldsPipeline(),
        candidate_visible_field_read_status: normalizeCandidateVisibleFieldReadStatus({
          reader_invoked: true,
          content_response_received: true,
          reason_code: "STALE_RESPONSE_IGNORED",
        }),
      };
    }
    if (!response || response.ok !== true || !response.candidate_visible_fields || !response.candidate_visible_fields_pipeline) {
      return candidateFieldReadFailure((response && response.error_code) || "INVALID_RESPONSE_SCHEMA", {
        reader_invoked: true,
        content_response_received: !!response,
        extracted_field_count: response ? candidateVisibleFieldCount(response.candidate_visible_fields) : 0,
      });
    }
    const normalizedFields = normalizeCandidateVisibleFields(response.candidate_visible_fields);
    if (normalizedFields.schema_version !== "candidate_visible_fields.v1" || candidateVisibleFieldCount(normalizedFields) <= 0) {
      return candidateFieldReadFailure("NO_FIELDS_EXTRACTED", {
        reader_invoked: true,
        content_response_received: true,
        extracted_field_count: candidateVisibleFieldCount(normalizedFields),
      });
    }
    const storedFields = await storeCandidateVisibleFields(normalizedFields);
    const storedCount = candidateVisibleFieldCount(storedFields);
    const storedPipeline = await storeCandidateVisibleFieldsPipeline({
      ...(response.candidate_visible_fields_pipeline || {}),
      background_received_field_count: candidateVisibleFieldCount(response.candidate_visible_fields),
      session_saved_field_count: storedCount,
    });
    const status = await storeCandidateVisibleFieldReadStatus({
      ...(response.reader_status || {}),
      reader_invoked: true,
      content_response_received: true,
      extracted_field_count: candidateVisibleFieldCount(response.candidate_visible_fields),
      background_field_count: storedCount,
      side_panel_field_count: 0,
      reason_code: "OK",
    });
    return {
      ok: true,
      candidate_visible_fields: storedFields,
      candidate_visible_fields_summary: summarizeCandidateVisibleFields(storedFields),
      candidate_visible_fields_pipeline: storedPipeline,
      candidate_visible_field_read_status: status,
    };
  } catch (error) {
    return candidateFieldReadFailure(error && error.message ? error.message : "UNEXPECTED_READ_ERROR");
  } finally {
    if (requestId === latestCandidateVisibleFieldReadRequestId) candidateVisibleFieldReadInFlight = false;
  }
}

function pairedSessionExpired(session) {
  return !session || Number(session.expires_at_ms || 0) <= Date.now();
}

async function failPairedAttempt(pairId, reasonCode, response = null, runtimeBase = null) {
  const base = runtimeBase || await getRuntimeState();
  const attempt = pairedAttempt(pairId, "FAILED", reasonCode, {
    pair_status: reasonCode,
    tab_token: activePairedOverlaySession && activePairedOverlaySession.tab_token ? activePairedOverlaySession.tab_token : "",
  });
  const blocked = BossRuntimeState.transition(base, "BLOCKED", reasonCode);
  await setAttemptRuntime(blocked, attempt);
  await clearCandidateVisibleFields();
  await addLog("warn", "paired_overlay_probe_blocked", reasonCode, { pair_id: pairId || "" });
  return { ok: false, error_code: reasonCode, pair_id: pairId || "", pair_status: reasonCode, attempt, response };
}

async function pairedOverlayBaseline(payload = {}) {
  if (activeScanAttemptId) return { ok: false, error_code: "SCAN_ALREADY_IN_PROGRESS" };
  if (pairedSessionExpired(activePairedOverlaySession)) activePairedOverlaySession = null;
  if (activePairedOverlaySession) return { ok: false, error_code: "PAIRED_OVERLAY_SESSION_ALREADY_ACTIVE", pair_status: activePairedOverlaySession.status };
  const pairId = typeof payload.pair_id === "string" && /^pair-[a-z0-9-]{8,80}$/i.test(payload.pair_id) ? payload.pair_id : createPairId();
  const startedAt = new Date().toISOString();
  const initialRuntime = await getRuntimeState();
  await clearCandidateVisibleFields();
  let tab = null;
  let originalToken = "";
  try {
    tab = await findScanTargetTab();
    originalToken = tabToken(tab);
    const waiting = BossRuntimeState.transition(initialRuntime, "WAITING_FOR_READINESS", "paired overlay baseline readiness");
    await setAttemptRuntime(waiting, pairedAttempt(pairId, "IN_PROGRESS", "", {
      started_at: startedAt,
      tab_token: originalToken,
      pair_status: "CAPTURING_BASELINE",
    }));
    const readiness = await waitForReadiness(tab, { pair_id: pairId }, startedAt, { require_paired_overlay_probe: true });
    if (!readiness.ok) return await failPairedAttempt(pairId, readiness.error_code || "CONTENT_SCRIPT_NOT_READY", readiness.response, waiting);
    const unchanged = await verifyActiveTabUnchanged(originalToken);
    if (!unchanged.ok) return await failPairedAttempt(pairId, unchanged.error_code || "ACTIVE_TAB_CHANGED", null, waiting);
    const response = await sendTabMessage(tab.id, BossMessageProtocol.makeMessage("PAIRED_OVERLAY_BASELINE_CAPTURE", "background", {
      pair_id: pairId,
    }), { timeout_ms: MESSAGE_TIMEOUT_MS });
    if (!response || response.ok !== true || !response.data || response.data.ok !== true) {
      return await failPairedAttempt(pairId, (response && (response.error_code || (response.data && response.data.error_code))) || "PAIRED_OVERLAY_BASELINE_FAILED", response, waiting);
    }
    const data = response.data;
    activePairedOverlaySession = {
      pair_id: pairId,
      status: "BASELINE_CAPTURED_WAITING_FOR_USER_OPEN_DETAIL",
      tab_token: originalToken,
      started_at: startedAt,
      expires_at: new Date(Date.now() + PAIRED_OVERLAY_TTL_MS).toISOString(),
      expires_at_ms: Date.now() + PAIRED_OVERLAY_TTL_MS,
    };
    const runtime = BossRuntimeState.transition(await getRuntimeState(), "WAITING_FOR_CALIBRATION", "paired overlay baseline captured");
    await setAttemptRuntime(runtime, pairedAttempt(pairId, "SUCCESS", "", {
      started_at: startedAt,
      tab_token: originalToken,
      pair_status: activePairedOverlaySession.status,
    }));
    await addLog("info", "paired_overlay_baseline_captured", "Paired overlay baseline captured", { pair_id: pairId });
    return {
      ok: true,
      pair_id: pairId,
      pair_status: activePairedOverlaySession.status,
      paired_overlay_probe: data,
      attempt: pairedAttempt(pairId, "SUCCESS", "", {
        started_at: startedAt,
        tab_token: originalToken,
        pair_status: activePairedOverlaySession.status,
      }),
    };
  } catch (error) {
    const reasonCode = error && error.message === "NO_ALLOWED_BOSS_TAB" ? "NO_ALLOWED_BOSS_TAB" : "PAIRED_OVERLAY_BASELINE_FAILED";
    return await failPairedAttempt(pairId, reasonCode, null, initialRuntime);
  }
}

async function pairedOverlayAfter(payload = {}) {
  const pairId = String(payload && payload.pair_id ? payload.pair_id : "");
  if (!activePairedOverlaySession || activePairedOverlaySession.pair_id !== pairId) {
    return failPairedAttempt(pairId, "PAIR_CONTEXT_CHANGED");
  }
  if (pairedSessionExpired(activePairedOverlaySession)) {
    activePairedOverlaySession = null;
    return failPairedAttempt(pairId, "PAIR_EXPIRED");
  }
  const session = activePairedOverlaySession;
  const startedAt = new Date().toISOString();
  const runtime = BossRuntimeState.transition(await getRuntimeState(), "READ_ONLY_SCANNING", "paired overlay after capture");
  await setAttemptRuntime(runtime, pairedAttempt(pairId, "IN_PROGRESS", "", {
    started_at: startedAt,
    tab_token: session.tab_token,
    pair_status: "CAPTURING_AFTER",
  }));
  try {
    const unchangedBefore = await verifyActiveTabUnchanged(session.tab_token);
    if (!unchangedBefore.ok) {
      activePairedOverlaySession = null;
      return await failPairedAttempt(pairId, unchangedBefore.error_code || "ACTIVE_TAB_CHANGED", null, runtime);
    }
    const response = await sendTabMessage(unchangedBefore.tab.id, BossMessageProtocol.makeMessage("PAIRED_OVERLAY_AFTER_CAPTURE", "background", {
      pair_id: pairId,
      sample_id: payload.sample_id,
    }), { timeout_ms: MESSAGE_TIMEOUT_MS });
    activePairedOverlaySession = null;
    const unchangedAfter = await verifyActiveTabUnchanged(session.tab_token);
    if (!unchangedAfter.ok) return await failPairedAttempt(pairId, unchangedAfter.error_code || "ACTIVE_TAB_CHANGED", response, runtime);
    if (!response || response.ok !== true || !response.data) {
      return await failPairedAttempt(pairId, (response && response.error_code) || "PAIRED_OVERLAY_AFTER_FAILED", response, runtime);
    }
    let report = response.data;
    const candidateVisibleFields = await storeCandidateVisibleFields(response.candidate_visible_fields);
    const candidateVisibleFieldsPipeline = await storeCandidateVisibleFieldsPipeline({
      ...(response.candidate_visible_fields_pipeline || {}),
      background_received_field_count: candidateVisibleFieldCount(response.candidate_visible_fields),
      session_saved_field_count: candidateVisibleFieldCount(candidateVisibleFields),
    });
    report = { ...report, candidate_visible_fields_pipeline: candidateVisibleFieldsPipeline };
    const validation = BossCalibrationEvidence.validateCalibrationReportInput(report);
    if (!validation.ok) return await failPairedAttempt(pairId, validation.error_code || "CALIBRATION_REPORT_REJECTED", validation, runtime);
    const sampleSet = await getCalibrationSamples();
    let reportWithSummary = {
      ...report,
      next_required_status: BossRuntimeState.DETAIL_NEXT_REQUIRED_STATUS,
      evidence_summary: sampleSet.summary,
      multi_sample_guidance: {
        ...(report.multi_sample_guidance || {}),
        required_action: BossRuntimeState.DETAIL_NEXT_REQUIRED_STATUS,
      },
    };
    const pairedState = await recordPairedDiagnosticStateFromReport(reportWithSummary);
    const mergedSummary = withPairedDiagnosticState(sampleSet.summary, pairedState);
    const nextRequiredStatus = pairedState.current_implementation_manual_retest_completed === true
      ? BossRuntimeState.FIELD_TRACE_REVIEW_NEXT_REQUIRED_STATUS
      : BossRuntimeState.DETAIL_NEXT_REQUIRED_STATUS;
    reportWithSummary = {
      ...reportWithSummary,
      phase_status: BossRuntimeState.DETAIL_PHASE_STATUS,
      next_required_status: nextRequiredStatus,
      evidence_summary: mergedSummary,
      paired_diagnostic_state: pairedState,
      multi_sample_guidance: {
        ...(reportWithSummary.multi_sample_guidance || {}),
        required_action: nextRequiredStatus,
      },
    };
    await storeLastReport(reportWithSummary);
    const next = BossRuntimeState.applyCalibrationReport(runtime, reportWithSummary, mergedSummary);
    next.stage_status = BossRuntimeState.DETAIL_PHASE_STATUS;
    next.calibration_status.next_required_status = nextRequiredStatus;
    next.calibration_status.paired_diagnostic_evidence_obtained = true;
    next.calibration_status.historical_paired_diagnostic_evidence_obtained = pairedState.historical_paired_diagnostic_evidence_obtained === true;
    next.calibration_status.current_implementation_manual_retest_completed = pairedState.current_implementation_manual_retest_completed === true;
    next.current_or_last_attempt = pairedAttempt(pairId, "SUCCESS", "", {
      started_at: startedAt,
      tab_token: session.tab_token,
      pair_status: report.paired_overlay_probe && report.paired_overlay_probe.pair_status ? report.paired_overlay_probe.pair_status : "PAIRED_EVIDENCE_READY",
      scanner_scene: report.manual_calibration && report.manual_calibration.scanner_scene ? report.manual_calibration.scanner_scene : "UNKNOWN",
      scene_match: "false",
    });
    next.page_status = {
      tab_id: unchangedAfter.tab.id,
      window_id: unchangedAfter.tab.windowId,
      origin: new URL(unchangedAfter.tab.url).origin,
      title: unchangedAfter.tab.title || "",
      page_kind: report.page_kind || "unknown",
    };
    await setRuntimeState(next);
    await addLog("info", "paired_overlay_after_captured", "Paired overlay after report captured", { pair_id: pairId });
    return {
      ok: true,
      pair_id: pairId,
      pair_status: report.paired_overlay_probe && report.paired_overlay_probe.pair_status ? report.paired_overlay_probe.pair_status : "PAIRED_EVIDENCE_READY",
      attempt: next.current_or_last_attempt,
      report_summary: {
        ...summarizeReport(reportWithSummary, mergedSummary),
        candidate_visible_fields_summary: summarizeCandidateVisibleFields(candidateVisibleFields),
        candidate_visible_fields_pipeline: candidateVisibleFieldsPipeline,
      },
      calibration_summary: mergedSummary,
      candidate_visible_fields: candidateVisibleFields,
      candidate_visible_fields_summary: summarizeCandidateVisibleFields(candidateVisibleFields),
      candidate_visible_fields_pipeline: candidateVisibleFieldsPipeline,
      report: reportWithSummary,
    };
  } catch (_error) {
    activePairedOverlaySession = null;
    return await failPairedAttempt(pairId, "PAIRED_OVERLAY_AFTER_FAILED", null, runtime);
  }
}

async function pairedOverlayCancel(payload = {}) {
  const pairId = String((payload && payload.pair_id) || (activePairedOverlaySession && activePairedOverlaySession.pair_id) || "");
  activePairedOverlaySession = null;
  await clearCandidateVisibleFields();
  const runtime = BossRuntimeState.transition(await getRuntimeState(), "WAITING_FOR_CALIBRATION", "paired overlay capture cancelled");
  await setAttemptRuntime(runtime, pairedAttempt(pairId, "FAILED", "PAIR_CANCELLED", { pair_status: "PAIR_CANCELLED" }));
  await addLog("info", "paired_overlay_cancelled", "Paired overlay probe cancelled", { pair_id: pairId });
  return { ok: true, pair_id: pairId, pair_status: "PAIR_CANCELLED" };
}

function summarizeReport(report, calibrationSummary = null) {
  const effectiveCalibrationSummary = calibrationSummary || (report && report.evidence_summary) || null;
  const summarizeActivationProbe = (probe) => {
    const candidates = probe && Array.isArray(probe.candidates) ? probe.candidates : [];
    const summaryForScene = (scene) => {
      const found = candidates.find((item) => item && item.scene === scene) || {};
      const categories = []
        .concat(found.self && Array.isArray(found.self.signal_categories) ? found.self.signal_categories : [])
        .concat(Array.isArray(found.parent_signal_categories) ? found.parent_signal_categories.map((item) => `parent:${item}`) : [])
        .concat(Array.isArray(found.child_signal_categories) ? found.child_signal_categories.map((item) => `child:${item}`) : [])
        .concat(found.pseudo && found.pseudo.before === "VISIBLE_INDICATOR" ? ["pseudo:before"] : [])
        .concat(found.pseudo && found.pseudo.after === "VISIBLE_INDICATOR" ? ["pseudo:after"] : []);
      return Array.from(new Set(categories)).sort().slice(0, 8).join(",") || "NONE";
    };
    return {
      probe_status: probe && probe.probe_status ? probe.probe_status : "UNKNOWN",
      candidate_count: Number(probe && probe.candidate_count || 0),
      emitted_candidate_count: Number(probe && probe.emitted_candidate_count || 0),
      active_predicate_match_count: Number(probe && probe.active_predicate_match_count || 0),
      discarded_unsafe_class_count: candidates.reduce((total, item) => total + Number(item && item.discarded_unsafe_class_count || 0), 0),
      recommended_signal_categories: summaryForScene("CURRENT_JOB_RECOMMENDED"),
      latest_signal_categories: summaryForScene("CURRENT_JOB_LATEST"),
    };
  };
  const visibleCount = (value, fallback = "UNKNOWN") => {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value !== "") return value;
    if (typeof fallback === "number" && Number.isFinite(fallback)) return fallback;
    if (typeof fallback === "string" && fallback !== "") return fallback;
    return "UNKNOWN";
  };
  if (!report) {
    return {
      report_available: false,
      stage_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.phase_status || BossRuntimeState.PHASE_STATUS : BossRuntimeState.PHASE_STATUS,
      privacy_ok: false,
      page_kind: "unknown",
      real_selector_frozen: false,
      independent_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.independent_sample_count : 0,
      visible_candidate_card_count: "UNKNOWN",
      candidate_card_boundary_status: "UNKNOWN",
      next_required_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.next_required_status : BossRuntimeState.NEXT_REQUIRED_STATUS,
      valid_count_only_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.valid_count_only_sample_count : 0,
      list_calibration_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.list_calibration_status : "NOT_STARTED",
      detail_calibration_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.detail_calibration_status : "NOT_STARTED",
      detail_independent_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.detail_independent_sample_count : 0,
      valid_candidate_detail_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.valid_candidate_detail_sample_count : 0,
      detail_observation_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.detail_observation_sample_count || effectiveCalibrationSummary.valid_candidate_detail_sample_count || 0 : 0,
      detail_root_qualified_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.detail_root_qualified_sample_count || 0 : 0,
      detail_field_qualified_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.detail_field_qualified_sample_count || 0 : 0,
      list_extraction_mode: BossRuntimeState.LIST_EXTRACTION_MODE,
      field_evidence_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.field_evidence_status || BossRuntimeState.FIELD_EVIDENCE_STATUS : BossRuntimeState.FIELD_EVIDENCE_STATUS,
      list_scope: "CURRENT_VISIBLE_CANDIDATE_LIST",
      list_scope_match: false,
      detail_scope: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_detail_scope || "OTHER" : "OTHER",
      detail_scope_match: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_detail_scope_match === true : false,
      list_subtype: "UNKNOWN",
      latest_scan_counted: false,
      latest_detail_scan_counted: false,
      current_attempt_counted: false,
      latest_authoritative_detail_scan_counted: effectiveCalibrationSummary && Object.prototype.hasOwnProperty.call(effectiveCalibrationSummary, "latest_authoritative_detail_scan_counted") ? effectiveCalibrationSummary.latest_authoritative_detail_scan_counted : "UNKNOWN",
      current_paired_diagnostic_counted: false,
      layout_shadow_manual_retest_completed: false,
      layout_shadow_latest_scan_counted: false,
      layout_shadow_authoritative_field_pipeline_affected: false,
      latest_detail_root_qualified: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_detail_root_qualified === true : false,
      latest_detail_field_qualified: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_detail_field_qualified === true : false,
      latest_detail_root_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_detail_root_status || "UNKNOWN" : "UNKNOWN",
      latest_detail_root_reason_code: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_detail_root_reason_code || "" : "",
      paired_diagnostic_state_schema_version: PAIRED_DIAGNOSTIC_STATE_SCHEMA_VERSION,
      paired_diagnostic_evidence_obtained: effectiveCalibrationSummary ? effectiveCalibrationSummary.paired_diagnostic_evidence_obtained === true : false,
      historical_paired_diagnostic_evidence_obtained: effectiveCalibrationSummary ? effectiveCalibrationSummary.historical_paired_diagnostic_evidence_obtained === true : false,
      current_implementation_manual_retest_completed: effectiveCalibrationSummary ? effectiveCalibrationSummary.current_implementation_manual_retest_completed === true : false,
      card_boundary_evidence_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.card_boundary_evidence_status || "UNKNOWN" : "UNKNOWN",
      greeting_control_evidence_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.greeting_control_evidence_status || "UNKNOWN" : "UNKNOWN",
      page_classifier_evidence_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.page_classifier_evidence_status || "UNKNOWN" : "UNKNOWN",
      duplicate_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.duplicate_sample_count || 0 : 0,
      list_duplicate_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.list_duplicate_sample_count || 0 : 0,
      detail_duplicate_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.detail_duplicate_sample_count || 0 : 0,
      invalidated_algorithm_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.invalidated_algorithm_sample_count || 0 : 0,
      counted_list_scopes: effectiveCalibrationSummary && Array.isArray(effectiveCalibrationSummary.counted_list_scopes) ? effectiveCalibrationSummary.counted_list_scopes : [],
      next_suggested_scene: effectiveCalibrationSummary ? effectiveCalibrationSummary.next_suggested_scene : "ANOTHER_INDEPENDENT_CURRENT_VISIBLE_CANDIDATE_LIST_SAMPLE",
    };
  }
  const privacy = report.privacy_validation_result || { ok: false, blocked_categories: [] };
  const fields = Object.entries(report.fields || {})
    .filter(([, value]) => value && value.found)
    .map(([key]) => key)
    .slice(0, 20);
  const paired = report.paired_overlay_probe || {};
  const pairedDelta = paired.structural_delta_summary || {};
  const pairedRoot = paired.root_v2_forwarding_summary || {};
  const pairedRegion = paired.region_convergence_summary || {};
  const pairedLedger = paired.candidate_ledger_summary || {};
  const pairedAuditExport = paired.audit_export_summary || {};
  const pairedForwardingMap = paired.root_forwarding_map_summary || {};
  const pairedRootInput = paired.root_v2_input_summary || {};
  const pairedRootOutput = paired.root_v2_output_summary || {};
  const pairedDependency = paired.root_field_dependency_audit || {};
  const pairedFieldGate = paired.field_gate_summary || {};
  const pairedEvidenceRequest = paired.evidence_request || {};
  const calibrationContext = report.calibration_context || {};
  const fieldPipelineTrace = report.field_evidence && report.field_evidence.field_pipeline_trace ? report.field_evidence.field_pipeline_trace : {};
  const layoutShadow = report.detail_layout_shadow_detector
    || (report.field_evidence && report.field_evidence.layout_shadow_detector)
    || {};
  const pairedDiagnostic = !!(report.paired_overlay_probe && report.paired_overlay_probe.paired_diagnostic_evidence_obtained === true);
  const pairedState = normalizePairedDiagnosticState(report.paired_diagnostic_state || {});
  const historicalPairedDiagnostic = pairedDiagnostic
    || pairedState.historical_paired_diagnostic_evidence_obtained === true
    || (effectiveCalibrationSummary && effectiveCalibrationSummary.historical_paired_diagnostic_evidence_obtained === true)
    || (effectiveCalibrationSummary && effectiveCalibrationSummary.paired_diagnostic_evidence_obtained === true);
  const currentImplementationRetest = pairedState.current_implementation_manual_retest_completed === true
    || (effectiveCalibrationSummary && effectiveCalibrationSummary.current_implementation_manual_retest_completed === true);
  const summaryNextRequiredStatus = currentImplementationRetest
    ? BossRuntimeState.FIELD_TRACE_REVIEW_NEXT_REQUIRED_STATUS
    : (pairedDiagnostic
      ? BossRuntimeState.DETAIL_NEXT_REQUIRED_STATUS
      : ((effectiveCalibrationSummary && effectiveCalibrationSummary.next_required_status)
        || report.next_required_status
        || BossRuntimeState.NEXT_REQUIRED_STATUS));
  return {
    report_available: true,
    schema_version: report.schema_version || "UNKNOWN",
    page_kind: report.page_kind || "unknown",
    scanner_page_state: report.scanner_page_state || report.page_kind || "unknown",
    manual_scene: report.manual_calibration && report.manual_calibration.scene ? report.manual_calibration.scene : (effectiveCalibrationSummary && effectiveCalibrationSummary.latest_manual_scene) || "OTHER",
    raw_manual_scene: report.manual_calibration && report.manual_calibration.raw_scene
      ? report.manual_calibration.raw_scene
      : (effectiveCalibrationSummary && effectiveCalibrationSummary.latest_raw_manual_scene) || "OTHER",
    scanner_scene: (report.manual_calibration && report.manual_calibration.scanner_scene)
      || (report.calibration_context && report.calibration_context.scanner_scene)
      || (effectiveCalibrationSummary && effectiveCalibrationSummary.latest_scanner_scene)
      || "UNKNOWN",
    scanner_scene_reason_code: (report.calibration_context && report.calibration_context.scanner_scene_reason_code)
      || (report.page_classifier_evidence && report.page_classifier_evidence.scanner_scene_reason_code)
      || "",
    scene_match: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_scene_match === true : !!(report.manual_calibration && report.manual_calibration.scene_match === true),
    list_scope: (effectiveCalibrationSummary && effectiveCalibrationSummary.latest_list_scope)
      || report.list_scope
      || (report.calibration_context && report.calibration_context.list_scope)
      || "CURRENT_VISIBLE_CANDIDATE_LIST",
    list_scope_match: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_list_scope_match === true : report.list_scope_match === true,
    list_subtype: (effectiveCalibrationSummary && effectiveCalibrationSummary.latest_list_subtype)
      || report.list_subtype
      || (report.calibration_context && report.calibration_context.list_subtype)
      || "UNKNOWN",
    list_subtype_required_for_counting: false,
    latest_scan_counted: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_scan_counted === true : !!(report.manual_calibration && report.manual_calibration.scene_match === true),
    latest_not_counted_reason: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_not_counted_reason || "" : "",
    candidate_card_boundary_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_card_boundary_status || "UNKNOWN" : (report.candidate_card_boundary_status || "UNKNOWN"),
    card_boundary_algorithm_version: report.card_boundary_algorithm_version || "UNKNOWN",
    candidate_card_count: visibleCount(report.candidate_card_count),
    visible_candidate_card_count: visibleCount(
      effectiveCalibrationSummary && effectiveCalibrationSummary.latest_visible_card_count,
      visibleCount(report.visible_candidate_card_count, report.candidate_card_count),
    ),
    hidden_candidate_node_count: Number(report.hidden_candidate_node_count || 0),
    selector_status: report.selector_status || BossRuntimeState.EVIDENCE_STATUS,
    real_selector_frozen: report.real_selector_frozen === true,
    privacy_ok: privacy.ok === true,
    blocked_categories: privacy.blocked_categories || [],
    fields,
    phase_status: pairedDiagnostic
      ? (report.phase_status || BossRuntimeState.DETAIL_PHASE_STATUS)
      : ((effectiveCalibrationSummary && effectiveCalibrationSummary.phase_status) || report.phase_status || BossRuntimeState.PHASE_STATUS),
    evidence_status: report.evidence_status || BossRuntimeState.EVIDENCE_STATUS,
    next_required_status: summaryNextRequiredStatus,
    independent_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.independent_sample_count : 1,
    valid_count_only_sample_count: effectiveCalibrationSummary
      ? Number(effectiveCalibrationSummary.valid_count_only_sample_count || 0)
      : Number(report.valid_count_only_sample_count || 0),
    list_calibration_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.list_calibration_status || "NOT_STARTED" : "NOT_STARTED",
    detail_calibration_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.detail_calibration_status || "NOT_STARTED" : "NOT_STARTED",
    detail_independent_sample_count: effectiveCalibrationSummary ? Number(effectiveCalibrationSummary.detail_independent_sample_count || 0) : 0,
    valid_candidate_detail_sample_count: effectiveCalibrationSummary ? Number(effectiveCalibrationSummary.valid_candidate_detail_sample_count || 0) : 0,
    detail_observation_sample_count: effectiveCalibrationSummary ? Number(effectiveCalibrationSummary.detail_observation_sample_count || effectiveCalibrationSummary.valid_candidate_detail_sample_count || 0) : 0,
    detail_root_qualified_sample_count: effectiveCalibrationSummary ? Number(effectiveCalibrationSummary.detail_root_qualified_sample_count || 0) : 0,
    detail_field_qualified_sample_count: effectiveCalibrationSummary ? Number(effectiveCalibrationSummary.detail_field_qualified_sample_count || 0) : 0,
    list_extraction_mode: report.list_extraction_mode
      || (effectiveCalibrationSummary && effectiveCalibrationSummary.list_extraction_mode)
      || BossRuntimeState.LIST_EXTRACTION_MODE,
    duplicate_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.duplicate_sample_count : 0,
    legacy_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.legacy_sample_count : 0,
    invalidated_algorithm_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.invalidated_algorithm_sample_count : 0,
    legacy_sample_warning: effectiveCalibrationSummary ? effectiveCalibrationSummary.legacy_sample_warning === true : false,
    invalidated_algorithm_sample_warning: effectiveCalibrationSummary ? effectiveCalibrationSummary.invalidated_algorithm_sample_warning === true : false,
    counted_manual_scenes: effectiveCalibrationSummary && Array.isArray(effectiveCalibrationSummary.counted_manual_scenes) ? effectiveCalibrationSummary.counted_manual_scenes : [],
    counted_list_scopes: effectiveCalibrationSummary && Array.isArray(effectiveCalibrationSummary.counted_list_scopes) ? effectiveCalibrationSummary.counted_list_scopes : [],
    legacy_counted_manual_scenes: effectiveCalibrationSummary && Array.isArray(effectiveCalibrationSummary.legacy_counted_manual_scenes) ? effectiveCalibrationSummary.legacy_counted_manual_scenes : [],
    list_duplicate_sample_count: effectiveCalibrationSummary ? Number(effectiveCalibrationSummary.list_duplicate_sample_count || 0) : 0,
    detail_duplicate_sample_count: effectiveCalibrationSummary ? Number(effectiveCalibrationSummary.detail_duplicate_sample_count || 0) : 0,
    next_suggested_scene: effectiveCalibrationSummary ? effectiveCalibrationSummary.next_suggested_scene : "ANOTHER_INDEPENDENT_CURRENT_VISIBLE_CANDIDATE_LIST_SAMPLE",
    card_boundary_evidence_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.card_boundary_evidence_status : ((report.candidate_card_evidence && report.candidate_card_evidence.status) || "UNKNOWN"),
    greeting_control_evidence_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.greeting_control_evidence_status : ((report.greeting_control_evidence && report.greeting_control_evidence.status) || "UNKNOWN"),
    page_classifier_evidence_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.page_classifier_evidence_status : "UNKNOWN",
    field_evidence_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.field_evidence_status : (report.field_evidence_status || BossRuntimeState.FIELD_EVIDENCE_STATUS),
    detail_scope: (effectiveCalibrationSummary && effectiveCalibrationSummary.latest_detail_scope)
      || report.detail_scope
      || (report.calibration_context && report.calibration_context.detail_scope)
      || "OTHER",
    detail_scope_match: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_detail_scope_match === true : report.detail_scope_match === true,
    latest_detail_scan_counted: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_detail_scan_counted === true : false,
    current_attempt_counted: pairedDiagnostic ? false : (effectiveCalibrationSummary ? effectiveCalibrationSummary.current_attempt_counted === true : false),
    latest_authoritative_detail_scan_counted: effectiveCalibrationSummary && Object.prototype.hasOwnProperty.call(effectiveCalibrationSummary, "latest_authoritative_detail_scan_counted") ? effectiveCalibrationSummary.latest_authoritative_detail_scan_counted : "UNKNOWN",
    current_paired_diagnostic_counted: false,
    layout_shadow_manual_retest_completed: effectiveCalibrationSummary ? effectiveCalibrationSummary.layout_shadow_manual_retest_completed === true : false,
    layout_shadow_latest_scan_counted: layoutShadow.latest_scan_counted === true,
    layout_shadow_authoritative_field_pipeline_affected: layoutShadow.authoritative_field_pipeline_affected === true,
    latest_detail_root_qualified: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_detail_root_qualified === true : false,
    latest_detail_field_qualified: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_detail_field_qualified === true : false,
    latest_detail_root_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_detail_root_status || "UNKNOWN" : ((report.detail_root_evidence && report.detail_root_evidence.status) || "UNKNOWN"),
    latest_detail_root_reason_code: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_detail_root_reason_code || "" : ((report.detail_root_evidence && report.detail_root_evidence.reason_code) || ""),
    detail_presence_guard_version: calibrationContext.detail_presence_guard_version
      || (report.detail_root_evidence && report.detail_root_evidence.presence_guard_version)
      || "",
    detail_presence_guard_status: calibrationContext.detail_presence_guard_status
      || (report.detail_root_evidence && report.detail_root_evidence.presence_guard_status)
      || "",
    detail_field_trace_version: calibrationContext.detail_field_trace_version
      || fieldPipelineTrace.trace_version
      || "",
    detail_field_trace_status: calibrationContext.detail_field_trace_status
      || fieldPipelineTrace.trace_status
      || "",
    field_trace_detector_trace_version: fieldPipelineTrace.detector_trace_version || calibrationContext.detail_structural_detector_trace_version || "",
    field_trace_detector_type_count: Number(fieldPipelineTrace.detector_type_count || 0),
    field_trace_detector_attempt_total: Number(fieldPipelineTrace.detector_attempt_total || fieldPipelineTrace.detector_attempt_count || 0),
    field_trace_detector_invariant_status: fieldPipelineTrace.detector_invariant_status || "",
    field_trace_detector_failure_reasons: Array.isArray(fieldPipelineTrace.detector_invariant_failure_reasons) ? fieldPipelineTrace.detector_invariant_failure_reasons : [],
    field_trace_invariant_status: fieldPipelineTrace.invariant_status || "",
    field_trace_discovered_candidate_count: Number(fieldPipelineTrace.discovered_candidate_count || 0),
    field_trace_structural_candidate_count: Number(fieldPipelineTrace.structural_candidate_count || 0),
    field_trace_classified_candidate_count: Number(fieldPipelineTrace.classified_candidate_count || 0),
    field_trace_assigned_unique_field_count: Number(fieldPipelineTrace.assigned_unique_field_count || 0),
    field_trace_audit_total_count: Number(fieldPipelineTrace.audit_export_summary && fieldPipelineTrace.audit_export_summary.audit_total_count || 0),
    field_trace_audit_exported_count: Number(fieldPipelineTrace.audit_export_summary && fieldPipelineTrace.audit_export_summary.audit_exported_count || 0),
    field_trace_audit_omitted_count: Number(fieldPipelineTrace.audit_export_summary && fieldPipelineTrace.audit_export_summary.audit_omitted_count || 0),
    field_trace_audit_truncated: !!(fieldPipelineTrace.audit_export_summary && fieldPipelineTrace.audit_export_summary.audit_truncated === true),
    layout_shadow_version: layoutShadow.schema_version || calibrationContext.detail_layout_shadow_detector_version || "",
    layout_shadow_status: layoutShadow.status || calibrationContext.detail_layout_shadow_detector_status || "UNKNOWN",
    layout_shadow_execution_gate_status: layoutShadow.execution_gate_status || "UNKNOWN",
    layout_shadow_shadow_only: layoutShadow.shadow_only === true,
    layout_shadow_detector_type_count: Number(layoutShadow.detector_type_count || 0),
    layout_shadow_detector_attempt_total: Number(layoutShadow.detector_attempt_total || 0),
    layout_shadow_invariant_status: layoutShadow.invariant_status || "UNKNOWN",
    layout_shadow_candidate_input_count: Number(layoutShadow.candidate_input_count || 0),
    layout_shadow_accepted_relation_total: Number(layoutShadow.accepted_relation_total || 0),
    layout_shadow_rejected_relation_total: Number(layoutShadow.rejected_relation_total || 0),
    paired_overlay_probe_version: paired.probe_version || "",
    paired_overlay_pair_status: paired.pair_status || "",
    paired_overlay_context_status: paired.context_continuity_status || "",
    paired_overlay_delta_status: pairedDelta.delta_status || "",
    paired_overlay_discovered_candidate_count: Number(pairedDelta.discovered_candidate_count || 0),
    paired_overlay_rejected_candidate_count: Number(pairedDelta.rejected_candidate_count || 0),
    paired_overlay_forwarded_candidate_count: Number(pairedDelta.forwarded_candidate_count || 0),
    paired_overlay_legacy_hard_exclusion_passed_count: Number(pairedDelta.legacy_hard_exclusion_passed_count || 0),
    paired_overlay_projected_to_region_count: Number(pairedDelta.projected_to_region_count || pairedRegion.projected_to_region_count || 0),
    paired_overlay_collapsed_candidate_count: Number(pairedDelta.collapsed_descendant_or_equivalent_count || pairedRegion.collapsed_descendant_or_equivalent_count || 0),
    paired_overlay_audit_record_count: Array.isArray(paired.overlay_candidate_audit) ? paired.overlay_candidate_audit.length : 0,
    paired_overlay_audit_total_count: Number(pairedAuditExport.audit_total_count || 0),
    paired_overlay_audit_exported_count: Number(pairedAuditExport.audit_exported_count || 0),
    paired_overlay_audit_omitted_count: Number(pairedAuditExport.audit_omitted_count || 0),
    paired_overlay_audit_truncated: pairedAuditExport.audit_truncated === true,
    paired_overlay_convergence_version: pairedRegion.convergence_version || "",
    paired_overlay_ledger_version: pairedLedger.ledger_version || "",
    paired_overlay_ledger_invariant_status: pairedLedger.invariant_status || "",
    paired_overlay_ledger_mapping_complete: pairedLedger.mapping_complete === true,
    paired_overlay_terminal_outcomes: pairedLedger.terminal_outcome_counts || {},
    paired_overlay_root_actual_input_count: Number(pairedRootInput.actual_input_count || pairedRoot.root_actual_input_count || pairedForwardingMap.root_actual_input_count || 0),
    paired_overlay_root_candidate_count: Number(pairedRootOutput.root_candidate_count || 0),
    paired_overlay_root_accepted_candidate_count: Number(pairedRootOutput.accepted_candidate_count || 0),
    paired_overlay_root_rejected_candidate_count: Number(pairedRootOutput.rejected_candidate_count || 0),
    paired_overlay_root_mapping_complete: pairedForwardingMap.mapping_complete === true,
    paired_overlay_root_input_mode: pairedRoot.root_input_mode || "",
    paired_overlay_root_status: pairedRoot.root_status || "",
    paired_overlay_root_reason_code: pairedRoot.root_reason_code || "",
    paired_overlay_root_audit_reason_code: pairedRoot.root_audit_reason_code || "",
    paired_overlay_dependency_status: pairedDependency.dependency_status || "",
    paired_overlay_pre_root_hint_uses_field_v3: pairedDependency.pre_root_hint_uses_field_v3 === true,
    paired_overlay_field_v3_runs_before_root_qualified: pairedDependency.field_v3_runs_before_root_qualified === true,
    paired_overlay_field_gate_status: pairedFieldGate.field_probe_execution_status || "",
    paired_overlay_evidence_request_status: pairedEvidenceRequest.status || "",
    paired_overlay_evidence_user_action: pairedEvidenceRequest.user_action || "",
    paired_diagnostic_state_schema_version: PAIRED_DIAGNOSTIC_STATE_SCHEMA_VERSION,
    paired_diagnostic_evidence_obtained: historicalPairedDiagnostic || currentImplementationRetest,
    historical_paired_diagnostic_evidence_obtained: historicalPairedDiagnostic,
    current_implementation_manual_retest_completed: currentImplementationRetest,
    paired_overlay_latest_scan_counted: paired.latest_scan_counted === true,
    unknowns: Array.isArray(report.unknowns) ? report.unknowns.slice(0, 20) : [],
    scene_tab_activation_probe: summarizeActivationProbe(report.scene_tab_activation_probe),
  };
}

function privacyPreview(report) {
  const summary = summarizeReport(report);
  return {
    ...summary,
    export_allowed: summary.report_available && summary.privacy_ok,
    privacy_rules: report && Array.isArray(report.privacy_rules) ? report.privacy_rules.slice(0, 10) : [],
    filtered_fields: report && Array.isArray(report.filtered_fields) ? report.filtered_fields.slice(0, 40) : [],
  };
}

async function exportRedactedJson() {
  const report = await getLastReport();
  const preview = privacyPreview(report);
  if (!preview.export_allowed) {
    return { ok: false, error_code: "REDACTED_EXPORT_NOT_ALLOWED", preview };
  }
  const version = report && typeof report.schema_version === "string"
    ? report.schema_version.match(/^dom_calibration_report\.v([1-5])$/)
    : null;
  return {
    ok: true,
    filename: version ? `dom_calibration_report.v${version[1]}.json` : "dom_calibration_report.v1.json",
    json: `${JSON.stringify(report, null, 2)}\n`,
    preview,
  };
}

function redactedDomStructureDiagnosticBlocked(errorCode, extra = {}) {
  return {
    ok: false,
    error_code: errorCode || "DOM_STRUCTURE_DIAGNOSTIC_FAILED",
    schema_version: DOM_STRUCTURE_DIAGNOSTIC_SCHEMA_VERSION,
    diagnostic_only: true,
    counts_for_evidence: false,
    real_selector_frozen: false,
    ...extra,
  };
}

function redactedDomStructureProvenanceGate(report, candidateVisibleFieldsPipeline, runtime) {
  if (!runtime || runtime.phase !== "M2-A.2") return "PHASE_NOT_ALLOWED";
  if (!report || typeof report !== "object") return "PAIRED_PROVENANCE_NOT_READY";
  if (report.real_selector_frozen === true) return "PHASE_NOT_ALLOWED";
  const paired = report.paired_overlay_probe || {};
  if (paired.pair_status !== "PAIRED_EVIDENCE_READY") return "PAIRED_PROVENANCE_NOT_READY";
  if (paired.context_continuity_status !== "CONTEXT_CONTINUOUS") return "PAIRED_PROVENANCE_NOT_READY";
  if (paired.paired_diagnostic_evidence_obtained !== true) return "PAIRED_PROVENANCE_NOT_READY";
  const pipeline = normalizeCandidateVisibleFieldsPipeline(
    report.candidate_visible_fields_pipeline || candidateVisibleFieldsPipeline || {},
  );
  if (pipeline.qualified_detail_root_count !== 1) return "DETAIL_ROOT_NOT_UNIQUE";
  if (pipeline.provenance_consistent === false) return "PAIRED_PROVENANCE_NOT_READY";
  return "";
}

async function exportRedactedDomStructureSample() {
  const diagnosticState = await getRedactedDomStructureDiagnosticState();
  if (diagnosticState.consumed === true) {
    return redactedDomStructureDiagnosticBlocked("DIAGNOSTIC_ALREADY_CONSUMED", {
      redacted_dom_structure_diagnostic: diagnosticState,
    });
  }
  const [runtime, report, candidateVisibleFieldsPipeline] = await Promise.all([
    getRuntimeState(),
    getLastReport(),
    getCandidateVisibleFieldsPipeline(),
  ]);
  const gateError = redactedDomStructureProvenanceGate(report, candidateVisibleFieldsPipeline, runtime);
  if (gateError) {
    return redactedDomStructureDiagnosticBlocked(gateError, {
      redacted_dom_structure_diagnostic: diagnosticState,
    });
  }
  let tab = null;
  try {
    tab = await findActiveBossTabForDiagnostic();
  } catch (_error) {
    return redactedDomStructureDiagnosticBlocked("ORIGIN_NOT_ALLOWED", {
      redacted_dom_structure_diagnostic: diagnosticState,
    });
  }
  if (!BossTabController.isAllowedBossUrl(tab.url || "")) {
    return redactedDomStructureDiagnosticBlocked("ORIGIN_NOT_ALLOWED", {
      redacted_dom_structure_diagnostic: diagnosticState,
    });
  }
  const originalToken = tabToken(tab);
  const readiness = await waitForReadiness(tab, {
    diagnostic_schema_version: DOM_STRUCTURE_DIAGNOSTIC_SCHEMA_VERSION,
  }, new Date().toISOString(), { require_redacted_dom_structure_diagnostic: true });
  if (!readiness.ok) {
    return redactedDomStructureDiagnosticBlocked(readiness.error_code || "REDACTED_DOM_STRUCTURE_DIAGNOSTIC_NOT_LOADED", {
      redacted_dom_structure_diagnostic: diagnosticState,
      response: readiness.response,
    });
  }
  const unchangedBefore = await verifyActiveBossTabForDiagnosticUnchanged(originalToken);
  if (!unchangedBefore.ok) {
    return redactedDomStructureDiagnosticBlocked(unchangedBefore.error_code || "ACTIVE_TAB_CHANGED", {
      redacted_dom_structure_diagnostic: diagnosticState,
    });
  }
  const response = await sendTabMessage(tab.id, BossMessageProtocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE", "background", {
    diagnostic_schema_version: DOM_STRUCTURE_DIAGNOSTIC_SCHEMA_VERSION,
  }), { timeout_ms: MESSAGE_TIMEOUT_MS });
  const unchangedAfter = await verifyActiveBossTabForDiagnosticUnchanged(originalToken);
  if (!unchangedAfter.ok) {
    return redactedDomStructureDiagnosticBlocked(unchangedAfter.error_code || "ACTIVE_TAB_CHANGED", {
      redacted_dom_structure_diagnostic: diagnosticState,
    });
  }
  if (!response || response.ok !== true || !response.data) {
    return redactedDomStructureDiagnosticBlocked((response && response.error_code) || "DOM_STRUCTURE_DIAGNOSTIC_FAILED", {
      redacted_dom_structure_diagnostic: diagnosticState,
      response,
    });
  }
  if (response.data.schema_version !== DOM_STRUCTURE_DIAGNOSTIC_SCHEMA_VERSION
    || response.data.diagnostic_only !== true
    || response.data.counts_for_evidence !== false
    || response.data.real_selector_frozen !== false) {
    return redactedDomStructureDiagnosticBlocked("DOM_STRUCTURE_DIAGNOSTIC_INVALID", {
      redacted_dom_structure_diagnostic: diagnosticState,
    });
  }
  const consumedState = await consumeRedactedDomStructureDiagnosticAuthorization();
  const json = `${JSON.stringify(response.data, null, 2)}\n`;
  return {
    ok: true,
    filename: "dom_structure_diagnostic.v1.json",
    json,
    schema_version: DOM_STRUCTURE_DIAGNOSTIC_SCHEMA_VERSION,
    diagnostic_only: true,
    counts_for_evidence: false,
    real_selector_frozen: false,
    redacted_dom_structure_diagnostic: consumedState,
  };
}

function redactedDomStructureDiagnosticV2Blocked(errorCode, extra = {}) {
  return {
    ok: false,
    error_code: errorCode || "V2_DOM_STRUCTURE_DIAGNOSTIC_FAILED",
    schema_version: DOM_STRUCTURE_DIAGNOSTIC_V2_SCHEMA_VERSION,
    diagnostic_only: true,
    counts_for_evidence: false,
    real_selector_frozen: false,
    ...extra,
  };
}

async function exportRedactedDomStructureSampleV2() {
  if (redactedDomStructureDiagnosticV2InFlight === true) {
    return redactedDomStructureDiagnosticV2Blocked("V2_DIAGNOSTIC_REQUEST_IN_PROGRESS", {
      redacted_dom_structure_diagnostic_v2: await getRedactedDomStructureDiagnosticV2State(),
    });
  }
  redactedDomStructureDiagnosticV2InFlight = true;
  try {
    const diagnosticState = await getRedactedDomStructureDiagnosticV2State();
    if (diagnosticState.consumed === true) {
      return redactedDomStructureDiagnosticV2Blocked("V2_DIAGNOSTIC_ALREADY_CONSUMED", {
        redacted_dom_structure_diagnostic_v2: diagnosticState,
      });
    }
    const [runtime, report, candidateVisibleFieldsPipeline] = await Promise.all([
      getRuntimeState(),
      getLastReport(),
      getCandidateVisibleFieldsPipeline(),
    ]);
    const gateError = redactedDomStructureProvenanceGate(report, candidateVisibleFieldsPipeline, runtime);
    if (gateError) {
      return redactedDomStructureDiagnosticV2Blocked(gateError, {
        redacted_dom_structure_diagnostic_v2: await getRedactedDomStructureDiagnosticV2State(),
      });
    }
    let tab = null;
    try {
      tab = await findActiveBossTabForDiagnostic();
    } catch (_error) {
      return redactedDomStructureDiagnosticV2Blocked("ORIGIN_NOT_ALLOWED", {
        redacted_dom_structure_diagnostic_v2: await getRedactedDomStructureDiagnosticV2State(),
      });
    }
    if (!BossTabController.isAllowedBossUrl(tab.url || "")) {
      return redactedDomStructureDiagnosticV2Blocked("ORIGIN_NOT_ALLOWED", {
        redacted_dom_structure_diagnostic_v2: await getRedactedDomStructureDiagnosticV2State(),
      });
    }
    const originalToken = tabToken(tab);
    const readiness = await waitForReadiness(tab, {
      diagnostic_schema_version: DOM_STRUCTURE_DIAGNOSTIC_V2_SCHEMA_VERSION,
    }, new Date().toISOString(), { require_redacted_dom_structure_diagnostic_v2: true });
    if (!readiness.ok) {
      return redactedDomStructureDiagnosticV2Blocked(readiness.error_code || "REDACTED_DOM_STRUCTURE_DIAGNOSTIC_V2_NOT_LOADED", {
        redacted_dom_structure_diagnostic_v2: await getRedactedDomStructureDiagnosticV2State(),
        readiness_error_code: readiness.error_code || "",
      });
    }
    const unchangedBefore = await verifyActiveBossTabForDiagnosticUnchanged(originalToken);
    if (!unchangedBefore.ok) {
      return redactedDomStructureDiagnosticV2Blocked(unchangedBefore.error_code || "ACTIVE_TAB_CHANGED", {
        redacted_dom_structure_diagnostic_v2: await getRedactedDomStructureDiagnosticV2State(),
      });
    }
    const response = await sendTabMessage(tab.id, BossMessageProtocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2", "background", {
      diagnostic_schema_version: DOM_STRUCTURE_DIAGNOSTIC_V2_SCHEMA_VERSION,
    }), { timeout_ms: MESSAGE_TIMEOUT_MS });
    const unchangedAfter = await verifyActiveBossTabForDiagnosticUnchanged(originalToken);
    if (!unchangedAfter.ok) {
      return redactedDomStructureDiagnosticV2Blocked(unchangedAfter.error_code || "ACTIVE_TAB_CHANGED", {
        redacted_dom_structure_diagnostic_v2: await getRedactedDomStructureDiagnosticV2State(),
      });
    }
    if (!response || response.ok !== true || !response.data) {
      return redactedDomStructureDiagnosticV2Blocked((response && response.error_code) || "V2_DOM_STRUCTURE_DIAGNOSTIC_FAILED", {
        redacted_dom_structure_diagnostic_v2: await getRedactedDomStructureDiagnosticV2State(),
        response_error_code: response && response.error_code ? String(response.error_code).slice(0, 80) : "",
      });
    }
    if (response.data.schema_version !== DOM_STRUCTURE_DIAGNOSTIC_V2_SCHEMA_VERSION
      || response.data.diagnostic_only !== true
      || response.data.counts_for_evidence !== false
      || response.data.real_selector_frozen !== false
      || response.data.capture_scope !== "MINIMAL_COMMON_ANCESTOR_OF_IDENTITY_DETAIL_AND_V1_ROOT") {
      return redactedDomStructureDiagnosticV2Blocked("V2_DOM_STRUCTURE_DIAGNOSTIC_INVALID", {
        redacted_dom_structure_diagnostic_v2: await getRedactedDomStructureDiagnosticV2State(),
      });
    }
    const consumedState = await consumeRedactedDomStructureDiagnosticV2Authorization();
    const json = `${JSON.stringify(response.data, null, 2)}\n`;
    return {
      ok: true,
      filename: "dom_structure_diagnostic.v2.json",
      json,
      schema_version: DOM_STRUCTURE_DIAGNOSTIC_V2_SCHEMA_VERSION,
      diagnostic_only: true,
      counts_for_evidence: false,
      real_selector_frozen: false,
      redacted_dom_structure_diagnostic_v2: consumedState,
    };
  } finally {
    redactedDomStructureDiagnosticV2InFlight = false;
  }
}

async function setPaused(paused) {
  const runtime = BossRuntimeState.normalizeState(await getRuntimeState());
  runtime.paused = paused === true;
  runtime.runtime_state = runtime.paused ? "PAUSED" : "IDLE";
  await setRuntimeState(runtime);
  await addLog("info", runtime.paused ? "paused" : "resumed", runtime.paused ? "Extension paused" : "Extension resumed");
  return { ok: true, runtime };
}

async function handleSidePanelMessage(message) {
  const validation = BossMessageProtocol.validateMessage(message, "side_panel");
  if (!validation.ok) return { ok: false, error_code: validation.error };
  switch (message.type) {
    case "GET_STATUS":
      return statusPayload();
    case "SAVE_SETTINGS":
      return saveSettings(message.payload && message.payload.settings);
    case "OPEN_OR_REUSE_BOSS_PAGE":
      return openOrReuseBossPage();
    case "READONLY_SCAN":
      return readonlyScan(message.payload || {});
    case "PAIRED_OVERLAY_BASELINE_CAPTURE":
      return pairedOverlayBaseline(message.payload || {});
    case "PAIRED_OVERLAY_AFTER_CAPTURE":
      return pairedOverlayAfter(message.payload || {});
    case "PAIRED_OVERLAY_CANCEL":
      return pairedOverlayCancel(message.payload || {});
    case "READ_CURRENT_VISIBLE_CANDIDATE_FIELDS":
      return readCurrentVisibleCandidateFields();
    case "START_GRAPHICAL_DETAIL_REGION_SELECTION":
      return startGraphicalDetailRegionSelection();
    case "CAPTURE_GRAPHICAL_DETAIL_SEGMENT":
      return captureGraphicalDetailSegment(message.payload || {});
    case "ADD_GRAPHICAL_DETAIL_SEGMENT":
      return addGraphicalDetailSegment(message.payload || {});
    case "COMPLETE_GRAPHICAL_DETAIL_CAPTURE":
      return completeGraphicalDetailCapture();
    case "CLEAR_GRAPHICAL_DETAIL_CAPTURE":
      return clearGraphicalDetailCapture();
    case "START_CANVAS_DETAIL_CAPTURE_SESSION":
      return startCanvasDetailCaptureSession();
    case "CAPTURE_CURRENT_CANVAS_FRAME":
      return captureCurrentCanvasFrame(message.payload || {});
    case "UNDO_CANVAS_DETAIL_SEGMENT":
      return undoCanvasDetailSegment();
    case "FINISH_CANVAS_DETAIL_CAPTURE_SESSION":
      return finishCanvasDetailCaptureSession();
    case "CLEAR_CANVAS_DETAIL_CAPTURE_SESSION":
      return clearCanvasDetailCaptureSession();
    case "GET_CANVAS_DETAIL_CAPTURE_STATUS":
      return { ok: true, canvas_detail_capture: publicCanvasDetailCaptureSession() };
    case "ARM_RENDER_SOURCE_PROBE":
      return armRenderSourceProbe();
    case "FINALIZE_RENDER_SOURCE_PROBE":
      return finalizeRenderSourceProbe();
    case "CLEAR_RENDER_SOURCE_PROBE":
      return clearRenderSourceProbe();
    case "GET_RENDER_SOURCE_PROBE_STATUS":
      return { ok: true, render_source_probe: publicRenderSourceProbeSession() };
    case "CLEAR_CANDIDATE_VISIBLE_FIELDS": {
      const candidateVisibleFields = await clearCandidateVisibleFields();
      return {
        ok: true,
        candidate_visible_fields: candidateVisibleFields,
        candidate_visible_fields_summary: summarizeCandidateVisibleFields(null),
        candidate_visible_fields_pipeline: await getCandidateVisibleFieldsPipeline(),
        candidate_visible_field_read_status: await getCandidateVisibleFieldReadStatus(),
      };
    }
    case "GET_PRIVACY_PREVIEW":
      return { ok: true, preview: privacyPreview(await getLastReport()) };
    case "EXPORT_REDACTED_JSON":
      return exportRedactedJson();
    case "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE":
      return exportRedactedDomStructureSample();
    case "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2":
      return exportRedactedDomStructureSampleV2();
    case "CLEAR_LOGS":
      return { ok: true, logs: await clearLogs() };
    case "PAUSE":
      return setPaused(true);
    case "RESUME":
      return setPaused(false);
    case "START_AUTO_SCREENING":
      await addLog("warn", "screening_start_blocked", BossRuntimeState.SCREENING_BLOCK_REASON);
      return BossScreeningAdapter.startAutoScreening();
    default:
      return { ok: false, error_code: "UNKNOWN_MESSAGE_TYPE" };
  }
}

async function handleRuntimeMessage(message) {
  if (message && message.type === "RENDER_SOURCE_PROBE_UPDATE") {
    const validation = BossMessageProtocol.validateMessage(message, "content_script");
    if (!validation.ok) return { ok: false, error_code: validation.error };
    return updateRenderSourceProbeFromContent(message.payload || {});
  }
  return handleSidePanelMessage(message);
}

addChromeEventListener(chrome.runtime && chrome.runtime.onMessage, (message, _sender, sendResponse) => {
  handleRuntimeMessage(message)
    .then(sendResponse)
    .catch((error) => {
      addLog("error", "background_error", error && error.message ? error.message : "background error").catch(() => {});
      sendResponse({ ok: false, error_code: "BACKGROUND_ERROR", error: error && error.message ? error.message : "background error" });
    });
  return true;
});
