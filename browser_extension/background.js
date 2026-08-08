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

const CALIBRATION_SCENES = new Set([
  "CURRENT_JOB_RECOMMENDED",
  "CURRENT_JOB_LATEST",
  "OTHER_JOB_LIST",
  "CANDIDATE_DETAIL",
  "EMPTY_OR_LOADING",
  "OTHER",
]);

function sessionStorageArea() {
  return chrome.storage && chrome.storage.session ? chrome.storage.session : chrome.storage.local;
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
  const stored = await storageGet(sessionStorageArea(), [LOCAL_KEYS.lastReport].concat(LEGACY_LAST_REPORT_KEYS));
  return stored[LOCAL_KEYS.lastReport] || LEGACY_LAST_REPORT_KEYS.map((key) => stored[key]).find(Boolean) || null;
}

async function storeLastReport(report) {
  await storageSet(sessionStorageArea(), { [LOCAL_KEYS.lastReport]: report || null });
}

async function getCalibrationSamples() {
  const keys = [LOCAL_KEYS.calibrationSamples].concat(LEGACY_CALIBRATION_SAMPLE_KEYS);
  const stored = await storageGet(sessionStorageArea(), keys);
  const raw = stored[LOCAL_KEYS.calibrationSamples] || LEGACY_CALIBRATION_SAMPLE_KEYS.map((key) => stored[key]).find(Boolean);
  return BossCalibrationEvidence.normalizeSampleSet(raw);
}

async function storeCalibrationSamples(sampleSet) {
  const normalized = BossCalibrationEvidence.normalizeSampleSet(sampleSet);
  await storageSet(sessionStorageArea(), { [LOCAL_KEYS.calibrationSamples]: normalized });
  return normalized;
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
  const [settings, runtime, logs, report, sampleSet] = await Promise.all([
    getSettings(),
    getRuntimeState(),
    getLogs(),
    getLastReport(),
    getCalibrationSamples(),
  ]);
  return {
    ok: true,
    settings,
    settings_summary: BossExtensionSettingsSchema.settingsSummary(settings),
    runtime,
    logs,
    last_report_summary: summarizeReport(report, sampleSet.summary),
    calibration_summary: sampleSet.summary,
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

async function sendTabMessage(tabId, message) {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, message, (response) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error_code: "CONTENT_SCRIPT_UNAVAILABLE", error: chrome.runtime.lastError.message });
        return;
      }
      resolve(response || { ok: false, error_code: "EMPTY_CONTENT_RESPONSE" });
    });
  });
}

function normalizeCalibrationPayload(payload = {}) {
  const scene = payload && CALIBRATION_SCENES.has(payload.calibration_scene)
    ? payload.calibration_scene
    : "OTHER";
  return { calibration_scene: scene };
}

async function readonlyScan(payload = {}) {
  const before = BossRuntimeState.transition(await getRuntimeState(), "READ_ONLY_SCANNING", "user triggered read-only scan");
  await setRuntimeState(before);
  const tab = await findScanTargetTab();
  const scanPayload = normalizeCalibrationPayload(payload);
  const response = await sendTabMessage(tab.id, BossMessageProtocol.makeMessage("READONLY_SCAN", "background", scanPayload));
  if (!response || !response.ok) {
    const blocked = BossRuntimeState.transition(before, "BLOCKED", response && response.error_code ? response.error_code : "READONLY_SCAN_FAILED");
    await setRuntimeState(blocked);
    await addLog("warn", "readonly_scan_blocked", (response && (response.error_code || response.error)) || "read-only scan blocked");
    return { ok: false, error_code: (response && response.error_code) || "READONLY_SCAN_FAILED", response };
  }
  const report = response.data || {};
  const privacy = report.privacy_validation_result || { ok: false };
  if (!privacy.ok) {
    const blocked = BossRuntimeState.transition(before, "BLOCKED", "PRIVACY_VALIDATION_FAILED");
    await setRuntimeState(blocked);
    await addLog("error", "privacy_validation_failed", "Privacy validator blocked redacted export");
    return { ok: false, error_code: "PRIVACY_VALIDATION_FAILED", blocked_categories: privacy.blocked_categories || [] };
  }
  const sampleResult = await BossCalibrationEvidence.addReportToSampleSet(await getCalibrationSamples(), report);
  if (!sampleResult.ok) {
    const blocked = BossRuntimeState.transition(before, "BLOCKED", sampleResult.error_code || "CALIBRATION_REPORT_REJECTED");
    await setRuntimeState(blocked);
    await addLog("error", "calibration_report_rejected", sampleResult.error_code || "Calibration report rejected");
    return { ok: false, error_code: sampleResult.error_code || "CALIBRATION_REPORT_REJECTED", errors: sampleResult.errors || [] };
  }
  const reportWithSummary = {
    ...report,
    evidence_summary: sampleResult.summary,
  };
  await storeLastReport(reportWithSummary);
  await storeCalibrationSamples(sampleResult.sample_set);
  const next = BossRuntimeState.applyCalibrationReport(before, reportWithSummary, sampleResult.summary);
  next.page_status = {
    tab_id: tab.id,
    window_id: tab.windowId,
    origin: new URL(tab.url).origin,
    title: tab.title || "",
    page_kind: reportWithSummary.page_kind || "unknown",
  };
  await setRuntimeState(next);
  await addLog("info", "readonly_scan_completed", "Read-only redacted calibration scan completed", {
    page_kind: reportWithSummary.page_kind || "unknown",
    selector_status: reportWithSummary.selector_status || "UNKNOWN",
    independent_sample_count: sampleResult.summary.independent_sample_count,
    duplicate_sample: sampleResult.duplicate ? "true" : "false",
  });
  return { ok: true, report_summary: summarizeReport(reportWithSummary, sampleResult.summary), calibration_summary: sampleResult.summary, report: reportWithSummary };
}

function summarizeReport(report, calibrationSummary = null) {
  const effectiveCalibrationSummary = calibrationSummary || (report && report.evidence_summary) || null;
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
      stage_status: BossRuntimeState.PHASE_STATUS,
      privacy_ok: false,
      page_kind: "unknown",
      real_selector_frozen: false,
      independent_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.independent_sample_count : 0,
      visible_candidate_card_count: "UNKNOWN",
      candidate_card_boundary_status: "UNKNOWN",
      next_required_status: BossRuntimeState.NEXT_REQUIRED_STATUS,
      valid_count_only_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.valid_count_only_sample_count : 0,
      list_extraction_mode: BossRuntimeState.LIST_EXTRACTION_MODE,
      field_evidence_status: BossRuntimeState.FIELD_EVIDENCE_STATUS,
    };
  }
  const privacy = report.privacy_validation_result || { ok: false, blocked_categories: [] };
  const fields = Object.entries(report.fields || {})
    .filter(([, value]) => value && value.found)
    .map(([key]) => key)
    .slice(0, 20);
  return {
    report_available: true,
    schema_version: report.schema_version || "UNKNOWN",
    page_kind: report.page_kind || "unknown",
    scanner_page_state: report.scanner_page_state || report.page_kind || "unknown",
    manual_scene: report.manual_calibration && report.manual_calibration.scene ? report.manual_calibration.scene : (effectiveCalibrationSummary && effectiveCalibrationSummary.latest_manual_scene) || "OTHER",
    scene_match: effectiveCalibrationSummary ? effectiveCalibrationSummary.latest_scene_match === true : !!(report.manual_calibration && report.manual_calibration.scene_match === true),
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
    phase_status: report.phase_status || BossRuntimeState.PHASE_STATUS,
    evidence_status: report.evidence_status || BossRuntimeState.EVIDENCE_STATUS,
    next_required_status: report.next_required_status || BossRuntimeState.NEXT_REQUIRED_STATUS,
    independent_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.independent_sample_count : 1,
    valid_count_only_sample_count: effectiveCalibrationSummary
      ? Number(effectiveCalibrationSummary.valid_count_only_sample_count || 0)
      : Number(report.valid_count_only_sample_count || 0),
    list_extraction_mode: report.list_extraction_mode
      || (effectiveCalibrationSummary && effectiveCalibrationSummary.list_extraction_mode)
      || BossRuntimeState.LIST_EXTRACTION_MODE,
    duplicate_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.duplicate_sample_count : 0,
    legacy_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.legacy_sample_count : 0,
    invalidated_algorithm_sample_count: effectiveCalibrationSummary ? effectiveCalibrationSummary.invalidated_algorithm_sample_count : 0,
    legacy_sample_warning: effectiveCalibrationSummary ? effectiveCalibrationSummary.legacy_sample_warning === true : false,
    invalidated_algorithm_sample_warning: effectiveCalibrationSummary ? effectiveCalibrationSummary.invalidated_algorithm_sample_warning === true : false,
    counted_manual_scenes: effectiveCalibrationSummary && Array.isArray(effectiveCalibrationSummary.counted_manual_scenes) ? effectiveCalibrationSummary.counted_manual_scenes : [],
    next_suggested_scene: effectiveCalibrationSummary ? effectiveCalibrationSummary.next_suggested_scene : "CURRENT_JOB_RECOMMENDED",
    card_boundary_evidence_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.card_boundary_evidence_status : ((report.candidate_card_evidence && report.candidate_card_evidence.status) || "UNKNOWN"),
    greeting_control_evidence_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.greeting_control_evidence_status : ((report.greeting_control_evidence && report.greeting_control_evidence.status) || "UNKNOWN"),
    page_classifier_evidence_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.page_classifier_evidence_status : "UNKNOWN",
    field_evidence_status: effectiveCalibrationSummary ? effectiveCalibrationSummary.field_evidence_status : (report.field_evidence_status || BossRuntimeState.FIELD_EVIDENCE_STATUS),
    unknowns: Array.isArray(report.unknowns) ? report.unknowns.slice(0, 20) : [],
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
    case "GET_PRIVACY_PREVIEW":
      return { ok: true, preview: privacyPreview(await getLastReport()) };
    case "EXPORT_REDACTED_JSON":
      return exportRedactedJson();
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

addChromeEventListener(chrome.runtime && chrome.runtime.onMessage, (message, _sender, sendResponse) => {
  handleSidePanelMessage(message)
    .then(sendResponse)
    .catch((error) => {
      addLog("error", "background_error", error && error.message ? error.message : "background error").catch(() => {});
      sendResponse({ ok: false, error_code: "BACKGROUND_ERROR", error: error && error.message ? error.message : "background error" });
    });
  return true;
});
