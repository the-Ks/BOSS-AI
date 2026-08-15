const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "../browser_extension");
const settings = require(path.join(root, "settings_schema.js"));
const runtime = require(path.join(root, "runtime_state.js"));
const audit = require(path.join(root, "audit_log.js"));
const tabs = require(path.join(root, "tab_controller.js"));
const protocol = require(path.join(root, "message_protocol.js"));
const adapter = require(path.join(root, "screening_adapter.js"));
const uiText = require(path.join(root, "ui_text_zh_cn.js"));
const calibrationEvidence = require(path.join(root, "calibration_evidence.js"));

const DETAIL_PHASE_STATUS = "M2_A2_DETECTOR_LEDGER_UI_SEMANTICS_LAYOUT_SHADOW_READY";
const DETAIL_NEXT_REQUIRED_STATUS = "WAITING_FOR_CANDIDATE_DETAIL_LAYOUT_SHADOW_PAIRED_MANUAL_RETEST";
const FIELD_TRACE_DETECTORS = [
  "LABEL_VALUE_PARENT_CHILD_SLOTS",
  "LABEL_VALUE_SIBLING",
  "SECTION_HEADING_FOLLOWING_REGION",
];
const LAYOUT_SHADOW_DETECTORS = [
  "SAME_CONTAINER_LABEL_VALUE",
  "TOP_COMPOSITE_SUMMARY",
  "HEADING_NESTED_CONTENT_REGION",
];

function loadBackgroundWithChromeMock(initialStorage = {}, options = {}) {
  const listeners = {
    installed: [],
    startup: [],
    message: [],
    tabsActivated: [],
    tabsUpdated: [],
    tabsRemoved: [],
  };
  const storage = {
    local: { ...(initialStorage.local || {}) },
    session: { ...(initialStorage.session || {}) },
  };
  function makeArea(bucket) {
    return {
      get(keys, callback) {
        const result = {};
        (Array.isArray(keys) ? keys : [keys]).forEach((key) => {
          if (Object.prototype.hasOwnProperty.call(bucket, key)) result[key] = bucket[key];
        });
        callback(result);
      },
      set(values, callback) {
        Object.assign(bucket, values || {});
        if (callback) callback();
      },
    };
  }
  const sentMessages = [];
  const queryCalls = [];
  const captureCalls = [];
  const queryResponses = Array.isArray(options.queryResponses) ? options.queryResponses.slice() : [];
  const sendMessageHandlers = Array.isArray(options.sendMessageHandlers) ? options.sendMessageHandlers.slice() : [];
  const defaultTabs = Array.isArray(options.tabs) ? options.tabs.slice() : [];
  function nextQueryResponse() {
    if (queryResponses.length) return queryResponses.shift();
    return defaultTabs.slice();
  }
  function resolveMessageHandler(tabId, message, messageOptions, callback, chromeMock) {
    sentMessages.push({ tabId, message, options: messageOptions || {} });
    const handler = sendMessageHandlers.length ? sendMessageHandlers.shift() : options.onSendMessage;
    const finish = (entry) => {
      const response = entry && Object.prototype.hasOwnProperty.call(entry, "response") ? entry.response : entry;
      const lastErrorMessage = entry && entry.lastError ? String(entry.lastError) : "";
      if (lastErrorMessage) chromeMock.runtime.lastError = { message: lastErrorMessage };
      if (typeof callback === "function") callback(response);
      chromeMock.runtime.lastError = null;
    };
    if (!handler) {
      finish({ response: undefined, lastError: "Could not establish connection. Receiving end does not exist." });
      return;
    }
    const result = typeof handler === "function"
      ? handler({ tabId, message, options: messageOptions || {}, storage, sentMessages, chrome: chromeMock })
      : handler;
    if (result && typeof result.then === "function") {
      result.then(finish, (error) => finish({ response: { ok: false, error_code: "MESSAGE_PORT_CLOSED", error: error && error.message ? error.message : "message failed" } }));
      return;
    }
    finish(result);
  }
  const chromeStorage = {
    local: makeArea(storage.local),
  };
  if (options.disableSessionStorage !== true) chromeStorage.session = makeArea(storage.session);
  const chromeMock = {
    storage: chromeStorage,
    runtime: {
      lastError: null,
      onInstalled: { addListener(fn) { listeners.installed.push(fn); } },
      onStartup: { addListener(fn) { listeners.startup.push(fn); } },
      onMessage: { addListener(fn) { listeners.message.push(fn); } },
    },
    sidePanel: {
      setPanelBehavior() {
        return Promise.resolve();
      },
    },
    tabs: {
      onActivated: { addListener(fn) { listeners.tabsActivated.push(fn); } },
      onUpdated: { addListener(fn) { listeners.tabsUpdated.push(fn); } },
      onRemoved: { addListener(fn) { listeners.tabsRemoved.push(fn); } },
      query: async (query) => {
        queryCalls.push(query || {});
        return nextQueryResponse();
      },
      sendMessage(tabId, message, messageOptionsOrCallback, maybeCallback) {
        const callback = typeof messageOptionsOrCallback === "function" ? messageOptionsOrCallback : maybeCallback;
        const messageOptions = typeof messageOptionsOrCallback === "function" ? {} : messageOptionsOrCallback;
        return resolveMessageHandler(tabId, message, messageOptions, callback, chromeMock);
      },
      captureVisibleTab(windowId, captureOptions, callback) {
        captureCalls.push({ windowId, options: captureOptions || {} });
        if (options.captureLastError) {
          chromeMock.runtime.lastError = { message: String(options.captureLastError) };
          if (typeof callback === "function") callback(undefined);
          chromeMock.runtime.lastError = null;
          return undefined;
        }
        const dataUrl = Object.prototype.hasOwnProperty.call(options, "captureDataUrl") ? options.captureDataUrl : "data:image/png;base64,QUJDRA==";
        if (dataUrl && typeof dataUrl.then === "function") {
          dataUrl.then((resolved) => {
            if (typeof callback === "function") callback(resolved);
          });
          return undefined;
        }
        if (typeof callback === "function") callback(dataUrl);
        return undefined;
      },
    },
  };
  assert.equal(chromeMock.alarms, undefined, "mock must not invent chrome.alarms absent from Manifest");
  const context = vm.createContext({
    console,
    chrome: chromeMock,
    URL,
    TextEncoder,
    btoa(value) { return Buffer.from(value, "binary").toString("base64"); },
    fetch: options.fetch || (async () => ({
      async blob() {
        return {
          size: 4,
          type: "image/png",
          async arrayBuffer() { return Uint8Array.from([1, 2, 3, 4]).buffer; },
        };
      },
    })),
    createImageBitmap: options.createImageBitmap || (async () => ({
      width: options.bitmapWidth || 1000,
      height: options.bitmapHeight || 800,
      close() {},
    })),
    OffscreenCanvas: options.OffscreenCanvas || class FakeOffscreenCanvas {
      constructor(width, height) {
        this.width = width;
        this.height = height;
      }
      getContext(kind) {
        assert.equal(kind, "2d");
        return { drawImage() {} };
      }
      async convertToBlob() {
        const bytes = Uint8Array.from([9, 8, 7, 6]);
        return {
          size: options.croppedBlobSize || bytes.length,
          type: "image/png",
          async arrayBuffer() { return bytes.buffer; },
        };
      }
    },
    setTimeout,
    clearTimeout,
  });
  context.globalThis = context;
  context.importScripts = (...files) => {
    files.forEach((file) => {
      const source = fs.readFileSync(path.join(root, file), "utf8");
      vm.runInContext(source, context, { filename: file });
    });
  };
  const backgroundSource = fs.readFileSync(path.join(root, "background.js"), "utf8");
  vm.runInContext(backgroundSource, context, { filename: "background.js" });
  return { context, chromeMock, listeners, storage, sentMessages, queryCalls, captureCalls };
}

async function sendBackgroundMessage(listener, message) {
  return new Promise((resolve) => {
    const keepOpen = listener(message, {}, resolve);
    assert.equal(keepOpen, true);
  });
}

const ALLOWED_TAB = Object.freeze({
  id: 21,
  windowId: 3,
  url: "https://www.zhipin.com/web/chat/recommend",
  title: "BOSS",
});

function readinessResponse(overrides = {}) {
  const readiness = {
    schema_version: "readonly_readiness.v1",
    content_bridge_version: "m2a-content-bridge-v2",
    scanner_version: "m2a-readonly-scanner-v9",
    report_schema_version: "dom_calibration_report.v5",
    evidence_schema_version: "dom_calibration_evidence.v4",
    card_boundary_algorithm_version: "card-boundary-count-only-v2",
    document_ready_state: "complete",
    is_top_frame: true,
    scanner_available: true,
    supported_frame_ready: true,
    supported_scan_entry: true,
    supported_paired_overlay_probe: true,
    supported_redacted_dom_structure_diagnostic: true,
    supported_redacted_dom_structure_diagnostic_v2: true,
    supported_graphical_detail_region_selection: true,
    supported_resume_canvas_capture: true,
    text_exported: false,
    ...overrides,
  };
  return {
    ok: readiness.supported_frame_ready === true && readiness.scanner_available === true,
    error_code: readiness.supported_frame_ready === true ? "" : "SUPPORTED_FRAME_NOT_READY",
    readiness,
  };
}

function syntheticReport(options = {}) {
  const scene = options.scene || "CURRENT_VISIBLE_CANDIDATE_LIST";
  const scannerScene = options.scannerScene || "CURRENT_JOB_RECOMMENDED";
  const listSubtype = scannerScene === "CURRENT_JOB_LATEST" ? "LATEST" : "RECOMMENDED";
  const visibleCount = Number(options.visibleCount || 15);
  const expression = options.selectorExpression || "article.synthetic-card";
  const capturedAt = options.capturedAt || "2026-08-08T08:00:00.000Z";
  const sampleId = options.sampleId || "synthetic-runtime-sample";
  const fingerprint = options.fingerprint || "runtime-readiness-state-sync-fixture";
  return {
    schema_version: "dom_calibration_report.v5",
    report_family: "dom_calibration_report",
    source_report_schema_version: "dom_calibration_report.v4",
    evidence_schema_version: "dom_calibration_evidence.v4",
    sample_id: sampleId,
    captured_at: capturedAt,
    page_kind: "candidate_list",
    scanner_page_state: "candidate_list",
    page_origin: "https://www.zhipin.com",
    path_template: "/web/chat/recommend",
    title_type: "BOSS_RECRUITING_TITLE",
    frame_count: 1,
    frames: [{ index: 0, same_origin: true, safely_accessible: true, kind: "top" }],
    visible_candidate_card_count: visibleCount,
    hidden_candidate_node_count: 0,
    candidate_card_count: visibleCount,
    candidate_card_selector_candidates: [{ expression, match_count: visibleCount, frame_index: 0, frozen: false }],
    fields: {},
    platform_id: { attribute_name: "UNKNOWN", exists: false, value_format: "UNKNOWN", hashed_samples: [], raw_value_stored: false },
    greeting_control: { selector_candidates: [{ expression: "button.synthetic-action", match_count: visibleCount, frozen: false }], count: visibleCount },
    manual_calibration: {
      scene,
      raw_scene: options.rawScene || scene,
      scanner_scene: scannerScene,
      scene_match: true,
      list_scope: "CURRENT_VISIBLE_CANDIDATE_LIST",
      list_scope_match: true,
      list_subtype_required_for_counting: false,
      scene_mismatch_reason: "",
      scene_value_is_fixed_enum: true,
      saved_user_text: false,
    },
    calibration_context: {
      manual_scene: scene,
      raw_manual_scene: options.rawScene || scene,
      scanner_scene: scannerScene,
      scanner_scene_reason_code: "active_scene_tab_detected",
      list_scope: "CURRENT_VISIBLE_CANDIDATE_LIST",
      list_scope_match: true,
      list_subtype: listSubtype,
      list_subtype_required_for_counting: false,
      scanner_page_state: "candidate_list",
      scene_match: true,
      path_template: "/web/chat/recommend",
      frame_structure_summary: [{ index: 0, kind: "top", safely_accessible: true }],
      visible_card_count_bucket: "11-15",
      redacted_structure_fingerprint: fingerprint,
      scanner_version: "m2a-readonly-scanner-v9",
      report_schema_version: "dom_calibration_report.v5",
      evidence_schema_version: "dom_calibration_evidence.v4",
      card_boundary_algorithm_version: "card-boundary-count-only-v2",
      list_extraction_mode: "COUNT_ONLY",
      candidate_card_boundary_status: "VALID",
    },
    list_scope: "CURRENT_VISIBLE_CANDIDATE_LIST",
    list_scope_match: true,
    list_subtype: listSubtype,
    list_subtype_reason_code: "active_scene_tab_detected",
    list_subtype_required_for_counting: false,
    candidate_card_evidence: {
      status: "SINGLE_SAMPLE_INSUFFICIENT",
      boundary_status: "VALID",
      algorithm_version: "card-boundary-count-only-v2",
      visible_card_count: visibleCount,
      observed_card_count: visibleCount,
      selector_observations: [{ expression, match_count: visibleCount, frame_index: 0, frozen: false }],
      rejected_containers: [],
    },
    greeting_control_evidence: {
      status: "SINGLE_SAMPLE_INSUFFICIENT",
      selector_observations: [{ expression: "button.synthetic-action", match_count: visibleCount, frame_index: 0, frozen: false }],
      per_card_counts: Array.from({ length: visibleCount }, (_item, index) => ({ card_index: index, frame_index: 0, greeting_control_count: 1 })),
      page_scoped_selector_used: false,
      generic_anchor_rejected: false,
      real_greeting_control_selector: "UNKNOWN",
      frozen: false,
    },
    page_classifier_evidence: { status: "STRUCTURAL_EVIDENCE_OBSERVED_NOT_FROZEN" },
    scene_tab_activation_probe: {
      probe_schema_version: "scene_tab_activation_probe.v1",
      probe_status: "OBSERVED",
      candidate_count: 2,
      emitted_candidate_count: 2,
      active_predicate_match_count: 1,
      parent_depth_limit: 2,
      child_limit: 4,
      text_exported: false,
      selector_exported: false,
      computed_color_exported: false,
      candidates: [
        {
          scene: "CURRENT_JOB_RECOMMENDED",
          frame_index: 0,
          frame_kind: "top",
          visible: true,
          tag: "button",
          role: "tab",
          current_active_predicate_matches: true,
          self: { signal_categories: ["aria_selected_true"] },
          parent_signal_categories: [],
          child_signal_categories: [],
          pseudo: { before: "NOT_VISIBLE", after: "NOT_VISIBLE" },
          discarded_unsafe_class_count: 0,
        },
        {
          scene: "CURRENT_JOB_LATEST",
          frame_index: 0,
          frame_kind: "top",
          visible: true,
          tag: "button",
          role: "tab",
          current_active_predicate_matches: false,
          self: { signal_categories: [] },
          parent_signal_categories: ["active_like_class"],
          child_signal_categories: ["active_like_class"],
          pseudo: { before: "NOT_VISIBLE", after: "VISIBLE_INDICATOR" },
          discarded_unsafe_class_count: 2,
        },
      ],
    },
    composite_page_model: "candidate-list-detail-overlay-composite-v1",
    base_surface_state: "CANDIDATE_LIST",
    detail_overlay_state: "NOT_OBSERVED",
    field_execution_gate: "qualified-detail-root-field-gate-v1",
    field_evidence: { status: "NOT_REQUIRED_FOR_CANDIDATE_LIST" },
    phase_status: "M2_A2_CURRENT_VISIBLE_CANDIDATE_LIST_READY",
    next_required_status: "WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST",
    evidence_status: "CALIBRATION_EVIDENCE_INSUFFICIENT",
    evidence_collection_ready: true,
    selector_status: "CALIBRATION_EVIDENCE_INSUFFICIENT",
    real_candidate_card_selector: "UNKNOWN",
    real_selector_frozen: false,
    calibration_evidence_obtained: false,
    multi_sample_guidance: { single_sample_can_freeze: false },
    evidence_summary: {},
    privacy_rules: [],
    filtered_fields: [],
    unknowns: ["real_candidate_card_selector"],
    scanner_version: "m2a-readonly-scanner-v9",
    card_boundary_algorithm_version: "card-boundary-count-only-v2",
    candidate_card_boundary_status: "VALID",
    card_instances_detected: true,
    list_extraction_mode: "COUNT_ONLY",
    field_evidence_status: "NOT_REQUIRED_FOR_CANDIDATE_LIST",
    privacy_validation_result: { ok: true, blocked_categories: [] },
  };
}

function syntheticFieldPipelineTrace(discoveredCount = 61) {
  const detectorAttemptTotal = discoveredCount * FIELD_TRACE_DETECTORS.length;
  const detectorLedgers = FIELD_TRACE_DETECTORS.map((detector) => ({
    detector_id: detector,
    input_count: discoveredCount,
    accepted_count: 0,
    rejected_count: 0,
    not_applicable_count: discoveredCount,
    invalid_outcome_count: 0,
    outcome_count: discoveredCount,
    reason_counts: { DETECTOR_NOT_APPLICABLE: discoveredCount },
    invariant_status: "OK",
    invariant_failure_reasons: [],
  }));
  const detectorOutcomeCounts = FIELD_TRACE_DETECTORS.reduce((result, detector) => {
    result[detector] = { ACCEPTED: 0, REJECTED: 0, NOT_APPLICABLE: discoveredCount };
    return result;
  }, {});
  const detectorRejectionReasonCounts = FIELD_TRACE_DETECTORS.reduce((result, detector) => {
    result[detector] = { DETECTOR_NOT_APPLICABLE: discoveredCount };
    return result;
  }, {});
  return {
    trace_version: "candidate-detail-field-trace-v1",
    detector_trace_version: "candidate-detail-structural-detector-trace-v2",
    trace_status: "RECORDED",
    discovered_candidate_count: discoveredCount,
    detector_attempt_count: detectorAttemptTotal,
    detector_attempt_count_semantics: "node_detector_outcome_total",
    legacy_branch_detector_attempt_count: 0,
    legacy_branch_detector_attempt_count_deprecated: true,
    structural_candidate_count: 0,
    classified_candidate_count: 0,
    assigned_unique_field_count: 0,
    required_field_missing_count: 7,
    stage_counts: {
      discovered: discoveredCount,
      detector_attempts: detectorAttemptTotal,
      legacy_branch_detector_attempts: 0,
      structural_candidates: 0,
      classified: 0,
      assigned_unique: 0,
      terminal_outcomes_total: discoveredCount,
    },
    terminal_outcome_counts: { STRUCTURAL_CANDIDATE_NOT_ACCEPTED: discoveredCount },
    rejection_reason_counts: { NO_STRUCTURAL_RELATION_ACCEPTED: discoveredCount },
    invariant_status: "OK",
    detector_type_count: FIELD_TRACE_DETECTORS.length,
    detector_attempt_total: detectorAttemptTotal,
    scheduled_attempt_total: detectorAttemptTotal,
    executed_attempt_total: detectorAttemptTotal,
    skipped_attempt_total: 0,
    skip_reason_counts: {},
    total_accepted_count: 0,
    total_rejected_count: 0,
    total_not_applicable_count: detectorAttemptTotal,
    total_invalid_outcome_count: 0,
    detector_ledgers: detectorLedgers,
    detector_outcome_counts: detectorOutcomeCounts,
    detector_rejection_reason_counts: detectorRejectionReasonCounts,
    detector_invariant_status: "OK",
    detector_invariant_failure_reasons: [],
    audit_export_summary: {
      audit_limit: 40,
      audit_total_count: discoveredCount,
      audit_exported_count: Math.min(40, discoveredCount),
      audit_omitted_count: Math.max(0, discoveredCount - 40),
      audit_truncated: discoveredCount > 40,
    },
    audit_rows: [],
    value_exported: false,
    text_exported: false,
    selector_exported: false,
    class_exported: false,
    dom_path_exported: false,
  };
}

function syntheticLayoutShadowDetector(candidateCount = 61) {
  const attemptTotal = candidateCount * LAYOUT_SHADOW_DETECTORS.length;
  const detectorLedgers = LAYOUT_SHADOW_DETECTORS.map((detector) => ({
    detector_id: detector,
    input_count: candidateCount,
    accepted_count: 0,
    rejected_count: candidateCount,
    not_applicable_count: 0,
    invalid_outcome_count: 0,
    outcome_count: candidateCount,
    reason_counts: { NO_STRUCTURAL_RELATION_ACCEPTED: candidateCount },
    invariant_status: "OK",
    invariant_failure_reasons: [],
  }));
  return {
    schema_version: "candidate-detail-layout-shadow-detector-v1",
    status: "RECORDED_NO_RELATION_ACCEPTED",
    execution_gate_status: "EXECUTED_WITH_QUALIFIED_DETAIL_ROOT",
    qualified_detail_root_present: true,
    shadow_only: true,
    latest_scan_counted: false,
    authoritative_field_pipeline_affected: false,
    candidate_input_count: candidateCount,
    accepted_relation_total: 0,
    rejected_relation_total: attemptTotal,
    not_applicable_total: 0,
    detector_type_count: LAYOUT_SHADOW_DETECTORS.length,
    detector_attempt_total: attemptTotal,
    scheduled_attempt_total: attemptTotal,
    executed_attempt_total: attemptTotal,
    skipped_attempt_total: 0,
    skip_reason_counts: {},
    detector_ledgers: detectorLedgers,
    invariant_status: "OK",
    invariant_failure_reasons: [],
    audit_total_count: candidateCount,
    audit_exported_count: Math.min(40, candidateCount),
    audit_omitted_count: Math.max(0, candidateCount - 40),
    audit_truncated: candidateCount > 40,
    audit_rows: [],
    privacy: {
      text_exported: false,
      selector_exported: false,
      class_exported: false,
      dom_path_exported: false,
      id_exported: false,
      attribute_value_exported: false,
    },
  };
}

function syntheticPairedReport(pairId, options = {}) {
  const report = {
    ...syntheticReport({
      scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
      sampleId: "runtime-paired-after",
      fingerprint: "runtime-paired-after",
      visibleCount: 15,
    }),
    page_kind: "candidate_list",
    scanner_page_state: "candidate_list",
    manual_calibration: {
      scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
      raw_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
      scanner_scene: "UNKNOWN",
      scene_match: false,
      list_scope: "OTHER",
      list_scope_match: false,
      detail_scope: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
      detail_scope_match: false,
      list_subtype_required_for_counting: false,
      scene_mismatch_reason: "paired_overlay_evidence_pending_review",
      scene_value_is_fixed_enum: true,
      saved_user_text: false,
    },
    calibration_context: {
      ...syntheticReport().calibration_context,
      manual_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
      raw_manual_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
      scanner_scene: "UNKNOWN",
      scanner_scene_reason_code: "paired_overlay_evidence_pending_review",
      list_scope: "OTHER",
      list_scope_match: false,
      detail_scope: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
      detail_scope_match: false,
      scanner_page_state: "candidate_list",
      scene_match: false,
      redacted_structure_fingerprint: "runtime-paired-after",
      paired_overlay_probe_version: "candidate-detail-overlay-paired-delta-probe-v2",
      paired_region_convergence_version: "candidate-detail-overlay-region-convergence-v1",
      paired_candidate_ledger_version: "paired-overlay-candidate-ledger-v1",
      detail_root_prequalification_hint_version: "candidate-detail-root-prequalification-hint-v1",
      card_exclusion_gate: "candidate-list-card-hard-exclusion-v1",
      paired_probe_latest_scan_counted: false,
      paired_diagnostic_evidence_obtained: true,
    },
    list_scope: "OTHER",
    list_scope_match: false,
    detail_scope: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
    detail_scope_match: false,
    detail_root_evidence: {
      status: "DETAIL_ROOT_NOT_OBSERVED",
      reason_code: "paired_overlay_no_forwarded_candidate",
      audit_reason_code: "paired_overlay_candidates_not_forwarded",
      algorithm_version: "candidate-detail-root-ancestor-chain-v2",
      scope: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
      scope_match: false,
      candidates: [],
      rejected_candidates: [],
      selected_root_ordinal: "UNKNOWN",
      detail_root_unique: false,
      detail_root_qualified: false,
      root_input_mode: "paired_delta_candidates",
      selected_root_exported: false,
      real_selector_frozen: false,
      text_exported: false,
    },
    field_evidence_status: "DETAIL_FIELD_EVIDENCE_INSUFFICIENT",
    field_evidence: {
      status: "DETAIL_FIELD_EVIDENCE_INSUFFICIENT",
      assignment_algorithm_version: "candidate-detail-field-structural-assignment-v3",
      field_probe_execution_status: "NOT_RUN_NO_QUALIFIED_DETAIL_ROOT",
      field_probe_execution_reason_code: "paired_overlay_no_forwarded_candidate",
      detail_field_qualified: false,
      observed_allowed_field_count: 0,
      discovered_field_candidate_count: 0,
      classified_field_candidate_count: 0,
      assigned_unique_field_count: 0,
      structural_observations: [],
      selector_observations: [],
      layout_shadow_detector: syntheticLayoutShadowDetector(0),
    },
    detail_layout_shadow_detector: syntheticLayoutShadowDetector(0),
    phase_status: DETAIL_PHASE_STATUS,
    next_required_status: DETAIL_NEXT_REQUIRED_STATUS,
    paired_overlay_probe: {
      probe_version: "candidate-detail-overlay-paired-delta-probe-v2",
      pair_id: pairId,
      pair_status: "PAIRED_EVIDENCE_READY",
      baseline_attempt_status: "SUCCESS",
      after_attempt_status: "SUCCESS",
      context_continuity_status: "CONTEXT_CONTINUOUS",
      context_continuity_reason_code: "",
      structural_delta_summary: {
        delta_status: "DELTA_OBSERVED",
        discovered_candidate_count: 1,
        rejected_candidate_count: 1,
        hard_excluded_candidate_count: 1,
        legacy_hard_exclusion_passed_count: 0,
        projected_to_region_count: 0,
        collapsed_descendant_or_equivalent_count: 0,
        root_actual_input_count: 0,
        forwarded_candidate_count: 0,
        deduplicated_candidate_count: 0,
        rejection_reason_counts: { list_card_family_shape: 1 },
      },
      region_convergence_summary: {
        convergence_version: "candidate-detail-overlay-region-convergence-v1",
        raw_delta_discovered_count: 1,
        delta_eligible_count: 0,
        hard_excluded_count: 1,
        region_projection_rejected_count: 0,
        projected_to_region_count: 0,
        collapsed_descendant_or_equivalent_count: 0,
        root_actual_input_count: 0,
        mapping_complete: true,
        competing_disjoint_region_policy: "FAIL_CLOSED_IN_ROOT_V2",
        text_exported: false,
        selector_exported: false,
        class_exported: false,
        coordinate_exported: false,
      },
      candidate_ledger_summary: {
        ledger_version: "paired-overlay-candidate-ledger-v1",
        raw_candidate_count: 1,
        ledger_record_count: 1,
        terminal_outcome_counts: { HARD_EXCLUDED: 1 },
        stage_counts: {
          raw_delta_discovery: 1,
          hard_excluded: 1,
          hard_exclusion_passed: 0,
          region_projection_rejected: 0,
          mapped_to_region: 0,
          root_actual_input: 0,
        },
        mapping_complete: true,
        unmapped_count: 0,
        invariant_status: "OK",
        full_ledger_persisted: false,
        dom_handle_persisted: false,
        weakmap_persisted: false,
        mutation_record_persisted: false,
      },
      audit_export_summary: {
        audit_truncated: false,
        audit_limit: 40,
        audit_total_count: 1,
        audit_exported_count: 1,
        audit_omitted_count: 0,
        audit_ordering_rule: "raw_delta_discovery_order",
      },
      overlay_candidate_audit: [{
        ordinal: "overlay_candidate_1",
        frame_index: 0,
        tag: "article",
        role: "",
        visibility_delta: "NEWLY_CONNECTED",
        reason_code: "list_card_family_shape",
        audit_stage: "HARD_EXCLUDED",
        terminal_outcome: "HARD_EXCLUDED",
        hard_exclusion_passed: false,
        forwarded_to_detail_root_v2: false,
        text_exported: false,
        selector_exported: false,
        class_exported: false,
        coordinate_exported: false,
        computed_style_exported: false,
      }],
      root_forwarding_map_summary: {
        map_version: "paired-overlay-candidate-ledger-v1",
        root_actual_input_count: 0,
        mapped_region_count: 0,
        raw_candidate_mapped_count: 0,
        map_exported_count: 0,
        map_truncated: false,
        mapping_complete: true,
        text_exported: false,
        selector_exported: false,
        class_exported: false,
      },
      root_forwarding_map: [],
      root_v2_input_summary: {
        root_algorithm_version: "candidate-detail-root-ancestor-chain-v2",
        root_input_mode: "paired_delta_candidates",
        actual_input_count: 0,
        source_region_count: 0,
        input_contract: "FRAME_LOCAL_REGION_CANDIDATES_ONLY",
        excludes_list_cards: true,
        excludes_list_card_descendants: true,
        excludes_iframe_boundary: true,
        excludes_trivial_leaves: true,
        text_exported: false,
        selector_exported: false,
        class_exported: false,
      },
      root_v2_output_summary: {
        root_algorithm_version: "candidate-detail-root-ancestor-chain-v2",
        root_status: "DETAIL_ROOT_NOT_OBSERVED",
        root_reason_code: "paired_overlay_no_forwarded_candidate",
        root_audit_reason_code: "paired_overlay_candidates_not_forwarded",
        root_candidate_count: 0,
        accepted_candidate_count: 0,
        rejected_candidate_count: 0,
        selected_root_exported: false,
        real_selector_frozen: false,
      },
      root_v2_forwarding_summary: {
        root_algorithm_version: "candidate-detail-root-ancestor-chain-v2",
        root_input_mode: "paired_delta_candidates",
        forwarded_candidate_count: 0,
        legacy_hard_exclusion_passed_count: 0,
        root_actual_input_count: 0,
        root_status: "DETAIL_ROOT_NOT_OBSERVED",
        root_reason_code: "paired_overlay_no_forwarded_candidate",
        root_audit_reason_code: "paired_overlay_candidates_not_forwarded",
        field_gate: "qualified-detail-root-field-gate-v1",
        text_exported: false,
      },
      root_field_dependency_audit: {
        dependency_status: "NO_CIRCULAR_DEPENDENCY",
        pre_root_hint_probe_version: "candidate-detail-root-prequalification-hint-v1",
        pre_root_hint_uses_field_v3: false,
        pre_root_hint_reads_field_v3_output: false,
        pre_root_hint_produces_field_evidence: false,
        field_v3_runs_before_root_qualified: false,
        field_v3_source_scope: "UNIQUE_QUALIFIED_DETAIL_ROOT_ONLY",
        field_v3_runs_when_no_unique_root: false,
        root_qualification_uses_pre_root_hint: true,
        field_execution_gate: "qualified-detail-root-field-gate-v1",
        text_exported: false,
      },
      field_gate_summary: {
        field_execution_gate: "qualified-detail-root-field-gate-v1",
        field_probe_execution_status: "NOT_RUN_NO_QUALIFIED_DETAIL_ROOT",
        no_unique_root_means_field_v3_not_run: true,
        discovered_field_candidate_count: 0,
        classified_field_candidate_count: 0,
        assigned_unique_field_count: 0,
        text_exported: false,
      },
      evidence_request: {
        status: "NOT_REQUIRED_EVIDENCE_ALREADY_CAPTURED",
        blocked_at: "",
        required_evidence: "NONE",
        user_action: "NONE",
        expected_artifact: "dom_calibration_report.v5_with_paired_overlay_probe",
        one_capture_sufficient: true,
        what_will_be_decided_afterward: "ONE_MANUAL_RETEST_AFTER_CANDIDATE_CONVERGENCE_FIX",
        text_exported: false,
      },
      paired_diagnostic_evidence_obtained: true,
      latest_scan_counted: false,
      real_selector_frozen: false,
    },
    calibration_evidence_obtained: false,
    privacy_validation_result: { ok: true, blocked_categories: [] },
  };
  if (options.currentImplementationRetest) {
    report.calibration_context.detail_presence_guard_version = "candidate-detail-presence-hard-negative-v1";
    report.calibration_context.detail_presence_guard_status = "NOT_APPLIED_PAIRED_PROVENANCE";
    report.calibration_context.detail_field_trace_version = "candidate-detail-field-trace-v1";
    report.calibration_context.detail_structural_detector_trace_version = "candidate-detail-structural-detector-trace-v2";
    report.calibration_context.detail_field_trace_status = "RECORDED";
    report.calibration_context.detail_layout_shadow_detector_version = "candidate-detail-layout-shadow-detector-v1";
    report.calibration_context.detail_layout_shadow_detector_status = "RECORDED_NO_RELATION_ACCEPTED";
    report.calibration_context.detail_layout_shadow_detector_invariant_status = "OK";
    report.calibration_context.detail_layout_shadow_detector_attempt_total = 183;
    report.detail_root_evidence.presence_guard_version = "candidate-detail-presence-hard-negative-v1";
    report.detail_root_evidence.presence_guard_status = "NOT_APPLIED_PAIRED_PROVENANCE";
    report.field_evidence.field_pipeline_trace = syntheticFieldPipelineTrace(61);
    report.field_evidence.layout_shadow_detector = syntheticLayoutShadowDetector(61);
    report.detail_layout_shadow_detector = report.field_evidence.layout_shadow_detector;
  }
  return report;
}

function syntheticDomStructureDiagnostic() {
  return {
    schema_version: "dom_structure_diagnostic.v1",
    captured_at: "2026-08-13T00:00:00.000Z",
    diagnostic_only: true,
    counts_for_evidence: false,
    real_selector_frozen: false,
    capture_scope: "CURRENT_UNIQUE_QUALIFIED_DETAIL_ROOT_ONLY",
    authorized_use: ["IDENTITY_ZONE_DIAGNOSIS", "SECTION_HEADING_ENTRY_DIAGNOSIS"],
    prohibited_use: ["SELECTOR_FREEZE", "FIELD_CLOSURE_PROOF", "M2B_AUTHORIZATION", "AUTOMATIC_SCREENING", "REAL_GREETING"],
    one_shot: { schema_authorization: "v1", consumed_after_export: true },
    privacy: {
      raw_text_exported: false,
      raw_class_exported: false,
      selector_exported: false,
      dom_path_exported: false,
      coordinates_exported: false,
      attribute_values_exported: false,
      class_hash_salt_exported: false,
    },
    summary: {
      node_count: 2,
      visible_node_count: 2,
      interactive_node_count: 0,
      text_type_counts: { SECTION_HEADING: 1, NAME_LIKE: 1 },
      class_signal_counts: { CLASS_PROFILE_LIKE: 1, CLASS_SECTION_LIKE: 1 },
      identity_zone_candidate_relation_count: 1,
      section_candidate_relation_count: 1,
    },
    nodes: [
      {
        node_id: "n001",
        tag_enum: "DIV",
        parent_node_id: "",
        children_node_ids: ["n002"],
        sibling_ordinal: 1,
        depth_from_detail_root: 0,
        child_count: 1,
        visible: true,
        interactive: false,
        interactive_reason_enum: "NOT_INTERACTIVE",
        role_enum: "NO_ROLE",
        aria_signal_enums: [],
        text_type_enum: "SECTION_HEADING",
        section_heading_subtype_enum: "JOB_EXPECTATION",
        class_signal_enums: ["CLASS_SECTION_LIKE"],
        class_token_hashes: ["c_111111"],
        nearest_detail_root_node_id: "n001",
        nearest_section_candidate_node_id: "n001",
        nearest_identity_zone_candidate_node_id: "",
        identity_zone_candidate_signal: "NO_IDENTITY_ZONE_SIGNAL",
        section_candidate_signal: "SECTION_CANDIDATE_SIGNAL",
        heading_probe_gate_status: "SECTION_HEADING_CANDIDATE",
        heading_probe_reason_code: "",
      },
      {
        node_id: "n002",
        tag_enum: "SPAN",
        parent_node_id: "n001",
        children_node_ids: [],
        sibling_ordinal: 1,
        depth_from_detail_root: 1,
        child_count: 0,
        visible: true,
        interactive: false,
        interactive_reason_enum: "NOT_INTERACTIVE",
        role_enum: "NO_ROLE",
        aria_signal_enums: [],
        text_type_enum: "NAME_LIKE",
        section_heading_subtype_enum: "",
        class_signal_enums: ["CLASS_PROFILE_LIKE"],
        class_token_hashes: ["c_222222"],
        nearest_detail_root_node_id: "n001",
        nearest_section_candidate_node_id: "n001",
        nearest_identity_zone_candidate_node_id: "n002",
        identity_zone_candidate_signal: "IDENTITY_ZONE_CANDIDATE_SIGNAL",
        section_candidate_signal: "NO_SECTION_SIGNAL",
        heading_probe_gate_status: "NOT_HEADING_CANDIDATE",
        heading_probe_reason_code: "",
      },
    ],
  };
}

function syntheticDomStructureDiagnosticV2() {
  return {
    schema_version: "dom_structure_diagnostic.v2",
    captured_at: "2026-08-13T00:00:01.000Z",
    diagnostic_only: true,
    counts_for_evidence: false,
    real_selector_frozen: false,
    capture_scope: "MINIMAL_COMMON_ANCESTOR_OF_IDENTITY_DETAIL_AND_V1_ROOT",
    v1_selected_root_included: true,
    scope_resolution: {
      ancestor_levels_examined: 1,
      qualified_scope_candidate_count: 1,
      selected_ancestor_distance_from_v1_root: 1,
      selected_scope_node_id: "n001",
      v1_selected_root_node_id: "n002",
      contains_v1_selected_root: true,
      identity_cluster_candidate_count: 1,
      identity_cluster_qualified_count: 1,
      recognized_formal_section_subtypes: ["JOB_EXPECTATION", "WORK_EXPERIENCE"],
      recognized_formal_section_subtype_count: 2,
      experience_overview_branch_count: 1,
      app_shell_rejected_count: 0,
      unrelated_region_rejected_count: 0,
      scope_status: "QUALIFIED",
      scope_reason_code: "",
    },
    privacy: {
      raw_text_exported: false,
      raw_class_exported: false,
      selector_exported: false,
      dom_path_exported: false,
      coordinates_exported: false,
      attribute_values_exported: false,
      class_hash_salt_exported: false,
      link_or_media_url_exported: false,
      platform_identifier_exported: false,
      extension_persistence_exported: false,
    },
    summary: {
      node_count: 2,
      node_limit: 2000,
      visible_node_count: 2,
      interactive_node_count: 0,
      direct_text_type_counts: { EMPTY: 2 },
      formal_section_subtype_counts: { JOB_EXPECTATION: 1, WORK_EXPERIENCE: 1 },
      identity_cluster_qualified_count: 1,
      experience_overview_branch_count: 1,
    },
    diagnostic_markers: [
      "DIAGNOSTIC_ONLY_NOT_SELECTOR_EVIDENCE",
      "V2_SCOPE_NOT_AUTHORITATIVE_DETAIL_ROOT",
    ],
    one_shot: { schema_authorization: "v2", consumed_after_export: true, independent_from_v1: true },
    nodes: [
      {
        node_id: "n001",
        tag_enum: "DIV",
        parent_node_id: "",
        children_node_ids: ["n002"],
        sibling_ordinal: 1,
        depth_from_v2_scope_root: 0,
        child_count: 1,
        visible: true,
        interactive: false,
        interactive_reason_enum: "NOT_INTERACTIVE",
        role_enum: "NO_ROLE",
        aria_signal_enums: [],
        class_signal_enums: ["CLASS_CARD_LIKE"],
        class_token_hashes: ["c_111111"],
        direct_text_fragment_count: 0,
        direct_text_type_enums: ["EMPTY"],
        direct_section_heading_subtype_enums: [],
        descendant_text_type_counts: { SECTION_HEADING: 2, AGE: 1, EDUCATION: 1 },
        descendant_formal_section_subtype_counts: { JOB_EXPECTATION: 1, WORK_EXPERIENCE: 1 },
        relationship_enums: ["V2_SCOPE_ROOT", "ANCESTOR_OF_V1_SELECTED_ROOT", "FORMAL_SECTION_CONTENT"],
      },
      {
        node_id: "n002",
        tag_enum: "ASIDE",
        parent_node_id: "n001",
        children_node_ids: [],
        sibling_ordinal: 1,
        depth_from_v2_scope_root: 1,
        child_count: 0,
        visible: true,
        interactive: false,
        interactive_reason_enum: "NOT_INTERACTIVE",
        role_enum: "NO_ROLE",
        aria_signal_enums: [],
        class_signal_enums: ["CLASS_PROFILE_LIKE"],
        class_token_hashes: ["c_222222"],
        direct_text_fragment_count: 0,
        direct_text_type_enums: ["EMPTY"],
        direct_section_heading_subtype_enums: [],
        descendant_text_type_counts: {},
        descendant_formal_section_subtype_counts: {},
        relationship_enums: ["V1_SELECTED_ROOT", "EXPERIENCE_OVERVIEW_BRANCH"],
      },
    ],
  };
}

function syntheticCandidateVisibleFields() {
  return {
    schema_version: "candidate_visible_fields.v1",
    captured_at: "2026-08-08T08:00:02.000Z",
    source: "VISIBLE_PRE_EXCHANGE_DETAIL",
    fields: {
      display_name: { value: "合成候选人乙", confidence: "HIGH", source_kind: "HEADER" },
      education: { value: "本科", confidence: "HIGH", source_kind: "HEADER" },
      work_years: { value: "5年", confidence: "HIGH", source_kind: "HEADER" },
      expected_roles: [{ value: "后端开发", confidence: "HIGH", source_kind: "SECTION" }],
      expected_salary: { value: "20-30K", confidence: "HIGH", source_kind: "SECTION" },
      self_description: { value: "负责合成业务系统建设", confidence: "HIGH", source_kind: "SECTION" },
    },
    work_experiences: [{
      company: "合成科技有限公司",
      role: "后端工程师",
      department: "平台部",
      tenure: "2020.01-2022.12",
      description: "负责订单系统建设",
      skill_tags: ["Python", "SQL"],
    }],
    field_count: 13,
    rejected_sensitive_value_count: 2,
    warnings: ["self_description_sensitive_fragment_removed"],
  };
}

function syntheticCandidateVisibleFieldsPipeline(overrides = {}) {
  return {
    schema_version: "candidate_visible_fields_pipeline.v2",
    captured_at: "2026-08-08T08:00:02.000Z",
    extract_invoked: true,
    qualified_detail_root_count: 1,
    scanned_visible_node_count: 83,
    raw_field_candidate_count: 16,
    extract_accepted_field_count: 13,
    section_count: 5,
    heading_probe_candidate_count: 6,
    recognized_heading_count: 4,
    recognized_job_expectation_heading_count: 1,
    recognized_personal_description_heading_count: 1,
    recognized_work_experience_heading_count: 1,
    recognized_project_experience_heading_count: 0,
    recognized_education_experience_heading_count: 1,
    recognized_skills_heading_count: 0,
    deduplicated_heading_count: 4,
    section_boundary_local_wrapper_count: 4,
    section_boundary_dom_interval_count: 0,
    section_discovery_failed_reason: "",
    header_candidate_count: 7,
    job_expectation_candidate_count: 4,
    work_experience_candidate_count: 5,
    education_experience_candidate_count: 0,
    unknown_section_candidate_count: 0,
    cross_section_rejected_count: 0,
    section_scope_rejected_count: 0,
    field_shape_rejected_count: 1,
    ambiguous_assignment_rejected_count: 0,
    accepted_field_count: 13,
    content_payload_field_count: 13,
    background_received_field_count: 0,
    session_saved_field_count: 0,
    status_returned_field_count: 0,
    panel_rendered_field_count: 0,
    failure_stage: "",
    failure_code: "",
    text_exported: false,
    selector_exported: false,
    dom_exported: false,
    ...overrides,
  };
}

function graphicalCaptureStatusPayload(overrides = {}) {
  const region = overrides && overrides.region ? overrides.region : null;
  const segmentCount = Number(overrides && overrides.segment_count || 0);
  return {
    schema_version: "graphical_detail_capture_session.v1",
    status: overrides && overrides.status ? overrides.status : (region ? "REGION_SELECTED" : "IDLE"),
    reason_code: overrides && overrides.reason_code ? overrides.reason_code : (region ? "OK" : "REGION_NOT_SELECTED"),
    region_selected: !!region,
    region,
    segment_count: segmentCount,
    pending_segment: overrides && overrides.pending_segment ? overrides.pending_segment : null,
    completed: overrides && overrides.completed === true,
    max_segments: 6,
    min_region_width: 80,
    min_region_height: 80,
    raw_screenshot_persisted: false,
    cropped_image_persisted: false,
    storage_scope: "volatile_extension_memory",
    updated_at: "2026-08-08T08:00:03.000Z",
    segments_metadata: Array.isArray(overrides && overrides.segments_metadata) ? overrides.segments_metadata : [],
  };
}

function graphicalFullScreenResponse(requestId, region, overrides = {}) {
  return {
    ok: true,
    schema: "graphical_detail_capture_response.v1",
    request_id: requestId,
    image_data_url: overrides.image_data_url || "data:image/png;base64,CQgHBg==",
    mime_type: "image/png",
    captured_width: overrides.captured_width || 1000,
    captured_height: overrides.captured_height || 1000,
    raw_screenshot_persisted: false,
    graphical_detail_capture: graphicalCaptureStatusPayload({ status: "CAPTURE_READY_FOR_PANEL_PROCESSING", region }),
  };
}

function graphicalCommitResponse(region, overrides = {}) {
  const segment = overrides.segment || {
    segment_id: "segment-test-1",
    region,
    image_width: 440,
    image_height: 600,
    cropped_byte_size: 4,
    raw_screenshot_persisted: false,
    cropped_image_persisted: false,
  };
  return {
    ok: true,
    graphical_detail_capture: graphicalCaptureStatusPayload({
      status: "SEGMENT_ADDED",
      region,
      segment_count: 1,
      segments_metadata: [segment],
    }),
  };
}

function canvasCaptureStatusPayload(overrides = {}) {
  const segments = Array.isArray(overrides && overrides.segments) ? overrides.segments : [];
  return {
    schema_version: "canvas_detail_capture_session.v1",
    status: overrides && overrides.status ? overrides.status : (overrides && overrides.session_id ? "READY" : "IDLE"),
    reason_code: overrides && overrides.reason_code ? overrides.reason_code : (overrides && overrides.session_id ? "OK" : "SESSION_NOT_STARTED"),
    session_id: overrides && overrides.session_id ? overrides.session_id : "",
    segment_count: Number(overrides && overrides.segment_count || segments.length || 0),
    total_byte_size: Number(overrides && overrides.total_byte_size || segments.reduce((sum, item) => sum + Number(item.byte_size || 0), 0)),
    max_segments: 8,
    max_segment_bytes: 3 * 1024 * 1024,
    max_total_bytes: 18 * 1024 * 1024,
    segments,
    completed: overrides && overrides.completed === true,
    in_flight: overrides && overrides.in_flight === true,
    storage_scope: "volatile_extension_memory",
    raw_screenshot_persisted: false,
    canvas_image_persisted: false,
    exported_to_report: false,
    text_exported: false,
    selector_exported: false,
    dom_exported: false,
    updated_at: "2026-08-15T00:00:00.000Z",
  };
}

function canvasFrameResponse(requestId, overrides = {}) {
  const dataUrl = Object.prototype.hasOwnProperty.call(overrides, "data_url") ? overrides.data_url : "data:image/png;base64,QUJDRA==";
  return {
    ok: true,
    schema_version: "resume_canvas_frame.v1",
    request_id: requestId,
    frame: {
      data_url: dataUrl,
      mime_type: overrides.mime_type || "image/png",
      byte_size: Number(overrides.byte_size || 4),
      canvas_width: Number(overrides.canvas_width || 616),
      canvas_height: Number(overrides.canvas_height || 871),
      display_width: Number(overrides.display_width || 616),
      display_height: Number(overrides.display_height || 871),
      raw_screenshot_persisted: false,
      canvas_image_persisted: false,
    },
    text_exported: false,
    selector_exported: false,
    dom_exported: false,
    storage_exported: false,
  };
}
function graphicalCaptureAdapters(overrides = {}) {
  const requestId = overrides.requestId || "gcap-test-1";
  return {
    createRequestId: () => requestId,
    now: () => "2026-08-14T00:00:00.000Z",
    decodeImage: overrides.decodeImage || (async (dataUrl) => {
      assert(dataUrl.startsWith("data:image/png;base64,"));
      return { image: { synthetic: true }, width: 1000, height: 1000, close() {} };
    }),
    cropImage: overrides.cropImage || (async (_decoded, region) => ({
      blob: new Blob([Uint8Array.from([1, 2, 3, 4])], { type: "image/png" }),
      width: Math.round(region.width * 2),
      height: Math.round(region.height * 2),
      byte_size: 4,
      crop_rect: { sx: region.x * 2, sy: region.y * 2, sw: region.width * 2, sh: region.height * 2 },
    })),
    ...(overrides.adapters || {}),
  };
}

function renderSourceProbeStatusPayload(overrides = {}) {
  const summary = {
    schema_version: "render_source_probe.v1",
    same_origin_response_count: 0,
    fetch_response_count: 0,
    xhr_response_count: 0,
    json_parse_success_count: 0,
    json_parse_failure_count: 0,
    oversize_skipped_count: 0,
    non_json_skipped_count: 0,
    candidate_structure_match_count: 0,
    semantic_category_hits: {
      IDENTITY_LIKE: 0,
      WORK_EXPERIENCE_LIKE: 0,
      PROJECT_EXPERIENCE_LIKE: 0,
      EDUCATION_LIKE: 0,
      JOB_EXPECTATION_LIKE: 0,
      DESCRIPTION_LIKE: 0,
    },
    highest_anonymous_structure_score: 0,
    canvas_2d_text_call_count: 0,
    fill_text_call_count: 0,
    stroke_text_call_count: 0,
    total_text_character_count_bucket: "0",
    chinese_text_call_count: 0,
    fixed_section_heading_hits: {
      BASIC_INFO: 0,
      JOB_EXPECTATION: 0,
      PERSONAL_DESCRIPTION: 0,
      WORK_EXPERIENCE: 0,
      PROJECT_EXPERIENCE: 0,
      EDUCATION_EXPERIENCE: 0,
    },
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
    ...(overrides.summary || {}),
  };
  return {
    schema_version: "render_source_probe_session.v1",
    status: overrides.status || "IDLE",
    session_id: overrides.session_id || "",
    started_at: overrides.started_at || "",
    finalized_at: overrides.finalized_at || "",
    conclusion: overrides.conclusion || "",
    reason_code: overrides.reason_code || "",
    summary,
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

function sidePanelStatusPayload(overrides = {}) {
  return {
    ok: true,
    settings: settings.normalizeSettings(),
    runtime: runtime.defaultRuntimeState(),
    last_report_summary: {},
    calibration_summary: {},
    redacted_dom_structure_diagnostic: {
      schema_version: "redacted_dom_structure_diagnostic_state.v1",
      consumed: overrides.v1Consumed === true,
      diagnostic_only: true,
      counts_for_evidence: false,
      real_selector_frozen: false,
    },
    redacted_dom_structure_diagnostic_v2: {
      schema_version: "redacted_dom_structure_diagnostic_state.v1",
      schema_authorization: "v2",
      status: overrides.v2Status || "V2_DIAGNOSTIC_AVAILABLE",
      consumed: overrides.v2Consumed === true,
      in_flight: overrides.v2Status === "V2_DIAGNOSTIC_REQUEST_IN_PROGRESS",
      button_enabled: overrides.v2Consumed !== true && overrides.v2Status !== "V2_DIAGNOSTIC_REQUEST_IN_PROGRESS",
      diagnostic_only: true,
      counts_for_evidence: false,
      real_selector_frozen: false,
      independent_from_v1: true,
    },
    candidate_visible_fields: syntheticCandidateVisibleFields(),
    candidate_visible_fields_summary: {
      schema_version: "candidate_visible_fields.v1",
      available: true,
      field_count: 13,
      work_experience_count: 1,
      rejected_sensitive_value_count: 2,
      warning_count: 1,
      storage_scope: "side_panel_memory",
      exported_in_redacted_report: false,
    },
    candidate_visible_fields_pipeline: syntheticCandidateVisibleFieldsPipeline({
      background_received_field_count: 13,
      session_saved_field_count: 13,
      status_returned_field_count: 13,
    }),
    graphical_detail_capture: graphicalCaptureStatusPayload(overrides.graphicalCapture),
    canvas_detail_capture: canvasCaptureStatusPayload(overrides.canvasCapture || {}),
    render_source_probe: renderSourceProbeStatusPayload(overrides.renderSourceProbe),
    logs: [],
    paired_overlay_session: { pair_status: "IDLE" },
  };
}


class FakePanelNode {
  constructor(id = "") {
    this.id = id;
    this.children = [];
    this.listeners = {};
    this.listenerAddCount = {};
    this.className = "";
    this.value = "";
    this.disabled = false;
    this.open = false;
    this.href = "";
    this.download = "";
    this.rel = "";
    this.clickCount = 0;
    this.removed = false;
    this._textContent = "";
  }

  set textContent(value) {
    this._textContent = value == null ? "" : String(value);
    this.children = [];
  }

  get textContent() {
    return [this._textContent].concat(this.children.map((child) => child.textContent)).join("");
  }

  appendChild(child) {
    this.children.push(child);
    child.parentNode = this;
    return child;
  }

  addEventListener(type, listener) {
    this.listenerAddCount[type] = (this.listenerAddCount[type] || 0) + 1;
    this.listeners[type] = listener;
  }

  click() {
    if (this.disabled) return undefined;
    this.clickCount += 1;
    if (typeof this.listeners.click === "function") return this.listeners.click({ type: "click" });
    return undefined;
  }

  remove() {
    this.removed = true;
    if (this.parentNode && Array.isArray(this.parentNode.children)) {
      this.parentNode.children = this.parentNode.children.filter((child) => child !== this);
    }
  }
}

class DomFixtureElement {
  constructor(tagName, options = {}) {
    this.tagName = String(tagName || "div").toUpperCase();
    this.parentElement = null;
    this.ownerDocument = null;
    this.children = [];
    this._text = String(options.text || "");
    this._rect = options.rect || { left: 0, top: 0, right: 100, bottom: 20, width: 100, height: 20 };
    this._style = options.style || {};
    this.style = this._style;
    this.listeners = {};
    const attrs = { ...(options.attrs || {}) };
    if (options.className) attrs.class = options.className;
    this.attributes = Object.entries(attrs).map(([name, value]) => ({ name, value: String(value) }));
    this.classList = String(attrs.class || "").split(/\s+/).filter(Boolean);
    this.childNodes = this._text ? [{ nodeType: 3, textContent: this._text }] : [];
    (options.children || []).filter(Boolean).forEach((child) => this.appendChild(child));
  }

  appendChild(child) {
    child.parentElement = this;
    this.children.push(child);
    child.setOwnerDocument(this.ownerDocument);
    return child;
  }

  setOwnerDocument(documentRef) {
    this.ownerDocument = documentRef;
    this.children.forEach((child) => child.setOwnerDocument(documentRef));
  }

  get textContent() {
    return [this._text].concat(this.children.map((child) => child.textContent)).filter(Boolean).join(" ");
  }

  getAttribute(name) {
    const found = this.attributes.find((attribute) => attribute.name === name);
    return found ? found.value : null;
  }

  setAttribute(name, value) {
    const existing = this.attributes.find((attribute) => attribute.name === name);
    if (existing) existing.value = String(value);
    else this.attributes.push({ name, value: String(value) });
    if (name === "class") this.classList = String(value || "").split(/\s+/).filter(Boolean);
  }

  addEventListener(type, listener) {
    this.listeners[type] = listener;
  }

  removeEventListener(type, listener) {
    if (!listener || this.listeners[type] === listener) delete this.listeners[type];
  }

  remove() {
    if (this.parentElement && Array.isArray(this.parentElement.children)) {
      this.parentElement.children = this.parentElement.children.filter((child) => child !== this);
    }
    this.parentElement = null;
  }

  getBoundingClientRect() {
    return this._rect;
  }

  contains(other) {
    if (other === this) return true;
    return this.children.some((child) => child.contains(other));
  }

  querySelectorAll(selector) {
    const selectors = String(selector || "").split(",").map((item) => item.trim()).filter(Boolean);
    const result = [];
    const visit = (element) => {
      element.children.forEach((child) => {
        if (selectors.some((candidate) => domFixtureMatchesSelector(child, candidate))) result.push(child);
        visit(child);
      });
    };
    visit(this);
    return result;
  }
}

class DomFixtureDocument extends DomFixtureElement {
  constructor(children, title = "Synthetic BOSS Detail") {
    super("#document", { children, rect: { left: 0, top: 0, right: 480, bottom: 1100, width: 480, height: 1100 } });
    this.title = title;
    this.readyState = "complete";
    this.body = children[0] || new DomFixtureElement("body");
    this.documentElement = new DomFixtureElement("html", { rect: { left: 0, top: 0, right: 480, bottom: 800, width: 480, height: 800 } });
    this.listeners = {};
    this.setOwnerDocument(this);
  }

  createElement(tagName) {
    const element = new DomFixtureElement(tagName);
    element.setOwnerDocument(this);
    return element;
  }

  addEventListener(type, listener) {
    this.listeners[type] = listener;
  }

  removeEventListener(type, listener) {
    if (!listener || this.listeners[type] === listener) delete this.listeners[type];
  }
}

function domFixtureMatchesSelector(element, selector) {
  if (selector === "*") return true;
  const roleMatch = selector.match(/^([a-z0-9_-]+)?\[role=(['"])([^'"]+)\2\]$/i);
  if (roleMatch) {
    return (!roleMatch[1] || element.tagName.toLowerCase() === roleMatch[1].toLowerCase())
      && element.getAttribute("role") === roleMatch[3];
  }
  const attrValueMatch = selector.match(/^([a-z0-9_-]+)?\[([a-z0-9_-]+)=(['"])([^'"]+)\3\]$/i);
  if (attrValueMatch) {
    return (!attrValueMatch[1] || element.tagName.toLowerCase() === attrValueMatch[1].toLowerCase())
      && element.getAttribute(attrValueMatch[2]) === attrValueMatch[4];
  }
  const attrMatch = selector.match(/^([a-z0-9_-]+)?\[([a-z0-9_-]+)\]$/i);
  if (attrMatch) {
    return (!attrMatch[1] || element.tagName.toLowerCase() === attrMatch[1].toLowerCase())
      && element.getAttribute(attrMatch[2]) !== null;
  }
  const tagAndClasses = selector.match(/^([a-z0-9_-]+)((?:\.[a-z0-9_-]+)*)$/i);
  if (tagAndClasses) {
    const tagMatches = !tagAndClasses[1] || element.tagName.toLowerCase() === tagAndClasses[1].toLowerCase();
    const classes = tagAndClasses[2].split(".").filter(Boolean);
    return tagMatches && classes.every((className) => element.classList.includes(className));
  }
  return element.tagName.toLowerCase() === selector.toLowerCase();
}

function domSlot(label, value, top) {
  return new DomFixtureElement("div", {
    className: "anonymous-field-row",
    rect: { left: 24, top, right: 360, bottom: top + 24, width: 336, height: 24 },
    children: [
      new DomFixtureElement("span", { className: "anonymous-field-label", text: label, rect: { left: 28, top, right: 108, bottom: top + 20, width: 80, height: 20 } }),
      new DomFixtureElement("span", { className: "anonymous-field-value", text: value, rect: { left: 128, top, right: 320, bottom: top + 20, width: 192, height: 20 } }),
    ],
  });
}

function domSection(label, body, top) {
  return new DomFixtureElement("section", {
    className: "anonymous-section",
    rect: { left: 18, top, right: 390, bottom: top + 150, width: 372, height: 150 },
    children: [
      new DomFixtureElement("h3", { className: "anonymous-section-title", text: label, rect: { left: 24, top: top + 4, right: 180, bottom: top + 28, width: 156, height: 24 } }),
      body,
    ],
  });
}

function makeContentCandidateDetail() {
  return new DomFixtureElement("aside", {
    className: "candidate-detail modal-panel current position expect location education work-year salary summary skill",
    attrs: { role: "dialog" },
    rect: { left: 0, top: 0, right: 460, bottom: 980, width: 460, height: 980 },
    children: [
      domSlot("姓名", "合成候选人链路", 8),
      domSlot("活跃状态", "今日活跃", 40),
      domSlot("年龄", "28岁", 72),
      domSlot("学历", "本科", 104),
      domSlot("工作年限", "6年", 136),
      domSlot("求职状态", "离职·随时到岗", 168),
      domSlot("当前职位", "后端工程师", 200),
      domSection("求职期望", new DomFixtureElement("div", {
        className: "anonymous-expectation-region",
        rect: { left: 24, top: 252, right: 360, bottom: 370, width: 336, height: 118 },
        children: [
          domSlot("期望城市", "深圳", 260),
          domSlot("期望岗位", "后端开发", 292),
          domSlot("期望行业", "企业服务", 324),
          domSlot("期望薪资", "20-30K", 356),
        ],
      }), 236),
      domSection("个人优势", new DomFixtureElement("p", {
        className: "anonymous-description-copy",
        text: "负责合成业务系统建设，能独立推进需求落地。",
        rect: { left: 28, top: 430, right: 360, bottom: 470, width: 332, height: 40 },
      }), 402),
      domSection("工作经历", new DomFixtureElement("article", {
        className: "anonymous-work-card",
        rect: { left: 24, top: 548, right: 370, bottom: 672, width: 346, height: 124 },
        children: [
          domSlot("公司", "合成科技有限公司", 556),
          domSlot("职位", "后端工程师", 588),
          domSlot("任职时间", "2021.01-至今", 620),
          domSlot("工作内容", "负责订单系统建设", 652),
        ],
      }), 520),
      domSection("教育经历", new DomFixtureElement("article", {
        className: "anonymous-education-card",
        rect: { left: 24, top: 728, right: 370, bottom: 820, width: 346, height: 92 },
        children: [
          domSlot("学校", "合成大学", 736),
          domSlot("专业", "计算机科学与技术", 768),
          domSlot("学历", "本科", 800),
        ],
      }), 700),
      new DomFixtureElement("button", { className: "anonymous-action-btn", text: "打招呼", rect: { left: 330, top: 24, right: 420, bottom: 56, width: 90, height: 32 } }),
    ],
  });
}

function loadContentBridgeWithRealReader() {
  const listeners = [];
  const documentRef = new DomFixtureDocument([makeContentCandidateDetail()]);
  const location = {
    href: ALLOWED_TAB.url,
    origin: "https://www.zhipin.com",
    hostname: "www.zhipin.com",
    protocol: "https:",
  };
  const chromeMock = {
    runtime: {
      onMessage: { addListener(listener) { listeners.push(listener); } },
    },
  };
  const context = vm.createContext({
    console,
    chrome: chromeMock,
    document: documentRef,
    location,
    TextEncoder,
    URL,
    setTimeout,
    clearTimeout,
  });
  context.globalThis = context;
  context.innerWidth = 480;
  context.innerHeight = 800;
  context.devicePixelRatio = 1;
  context._windowListeners = {};
  context.addEventListener = (type, listener) => { context._windowListeners[type] = listener; };
  context.removeEventListener = (type, listener) => { if (!listener || context._windowListeners[type] === listener) delete context._windowListeners[type]; };
  context.window = context;
  context.self = context;
  context.top = context;
  context.getComputedStyle = (element) => ({
    display: element && element._style.display ? element._style.display : "block",
    visibility: element && element._style.visibility ? element._style.visibility : "visible",
    opacity: element && element._style.opacity ? element._style.opacity : "1",
  });
  ["message_protocol.js", "dom_calibration.js", "content.js"].forEach((file) => {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
  });
  const realReader = context.BossDomCalibration.readCurrentVisibleCandidateFields;
  let readerCallCount = 0;
  context.BossDomCalibration.readCurrentVisibleCandidateFields = function wrappedReadCurrentVisibleCandidateFields(...args) {
    readerCallCount += 1;
    return realReader.apply(this, args);
  };
  return {
    context,
    document: documentRef,
    listener: listeners[0],
    readerCallCount: () => readerCallCount,
  };
}

async function sendContentBridgeMessage(contentHarness, message) {
  return new Promise((resolve) => {
    let resolved = false;
    const finish = (response) => {
      resolved = true;
      resolve(response);
    };
    const keepOpen = contentHarness.listener(message, {}, finish);
    if (keepOpen !== true && !resolved) resolve(undefined);
  });
}

async function renderSidePanelCandidateFixture(options = {}) {
  const ids = [
    "phaseLine", "phaseHint", "runtimeBadge", "pageStatus", "scannerPageState", "selectedSceneStatus", "sceneMatchStatus",
    "listExtractionMode", "detailFieldStatus", "cardBoundaryStatus", "visibleCardCount", "latestScanCounted", "nextSuggestedScene",
    "legacySampleWarning", "invalidatedSampleCount", "calibrationStatus", "countOnlySampleCount", "detailObservationSampleCount",
    "detailRootQualifiedSampleCount", "detailFieldQualifiedSampleCount", "sampleGuidance", "privacyStatus", "selectorRule",
    "selectorRuleDescription", "cardEvidence", "greetingEvidence", "pageEvidence", "unknownItems", "screeningStatus",
    "automationAllowed", "greetingAllowed", "jobKey", "jobTitle", "locations", "titleKeywords", "mustHave", "previewBox",
    "logs", "technicalDetails", "technicalSummary", "technicalRows", "calibrationScene", "readonlyScan", "pairedProbeStatus",
    "pairedProbeDelta", "pairedProbeRoot", "pairedBaseline", "pairedAfter", "pairedCancel", "exportRedactedDomStructureSample", "exportRedactedDomStructureSampleV2", "redactedDomStructureStatus", "redactedDomStructureV2Status", "candidateFieldsStatus",
    "candidateBasicList", "candidateExpectationList", "candidateDescription", "candidateWorkExperiences", "candidateProjectExperiences", "candidateEducationExperiences",
    "readCurrentCandidateFields", "clearCandidateVisibleFields", "graphicalCaptureStatus", "graphicalRegionSummary", "graphicalSegmentSummary", "graphicalCapturePreview", "graphicalCaptureSegments",
    "selectGraphicalDetailRegion", "captureGraphicalDetailScreen", "addGraphicalDetailScreen", "completeGraphicalDetailCapture", "clearGraphicalDetailCapture",
    "canvasCaptureStatus", "canvasSessionSummary", "canvasSegmentSummary", "canvasByteSummary", "canvasCapturePreview", "canvasCaptureSegments",
    "startCanvasDetailCaptureSession", "captureCurrentCanvasFrame", "finishCanvasDetailCaptureSession", "undoCanvasDetailSegment", "clearCanvasDetailCaptureSession",
    "renderSourceProbeStatus", "renderSourceProbeState", "renderSourceSameOriginCount", "renderSourceStructuredCount", "renderSourceCanvasTextCount", "renderSourceConclusion",
    "armRenderSourceProbe", "finalizeRenderSourceProbe", "clearRenderSourceProbe",
    "saveSettings", "openBoss", "privacyPreview", "exportJson", "pause", "resume", "clearLogs",
    "startScreening",
  ];
  const elements = Object.fromEntries(ids.map((id) => [id, new FakePanelNode(id)]));
  const createdElements = [];
  const body = new FakePanelNode("body");
  const documentMock = {
    body,
    getElementById(id) {
      if (!elements[id]) elements[id] = new FakePanelNode(id);
      return elements[id];
    },
    createElement(tag) {
      if (typeof options.createElement === "function") {
        const node = options.createElement(tag);
        createdElements.push(node);
        return node;
      }
      const node = new FakePanelNode(tag);
      createdElements.push(node);
      return node;
    },
  };
  const payload = options.statusPayload || {
    ok: true,
    settings: settings.normalizeSettings(),
    runtime: runtime.defaultRuntimeState(),
    last_report_summary: {},
    calibration_summary: {},
    redacted_dom_structure_diagnostic: {
      schema_version: "redacted_dom_structure_diagnostic_state.v1",
      consumed: false,
      diagnostic_only: true,
      counts_for_evidence: false,
      real_selector_frozen: false,
    },
    redacted_dom_structure_diagnostic_v2: {
      schema_version: "redacted_dom_structure_diagnostic_state.v1",
      schema_authorization: "v2",
      status: "V2_DIAGNOSTIC_AVAILABLE",
      consumed: false,
      in_flight: false,
      button_enabled: true,
      diagnostic_only: true,
      counts_for_evidence: false,
      real_selector_frozen: false,
      independent_from_v1: true,
    },
    candidate_visible_fields: syntheticCandidateVisibleFields(),
    candidate_visible_fields_summary: {
      schema_version: "candidate_visible_fields.v1",
      available: true,
      field_count: 13,
      work_experience_count: 1,
      rejected_sensitive_value_count: 2,
      warning_count: 1,
      storage_scope: "side_panel_memory",
      exported_in_redacted_report: false,
    },
    candidate_visible_fields_pipeline: syntheticCandidateVisibleFieldsPipeline({
      background_received_field_count: 13,
      session_saved_field_count: 13,
      status_returned_field_count: 13,
    }),
    graphical_detail_capture: graphicalCaptureStatusPayload(options.graphicalCapture),
    canvas_detail_capture: canvasCaptureStatusPayload(options.canvasCapture || {}),
    logs: [],
    paired_overlay_session: { pair_status: "IDLE" },
  };
  const sentMessages = [];
  const blobCalls = [];
  const objectUrls = [];
  const revokedUrls = [];
  const runtimeMessageQueue = Array.isArray(options.runtimeMessages) ? options.runtimeMessages.slice() : [];
  let chromeMock = null;
  function resolveRuntimeMessage(message, callback) {
    sentMessages.push(message);
    const entry = runtimeMessageQueue.length ? runtimeMessageQueue.shift() : (options.defaultRuntimeMessage || payload);
    const finish = (result) => {
      if (result === "NO_RESPONSE") return;
      if (result && result.throw) throw new Error("synthetic runtime failure");
      const response = result && Object.prototype.hasOwnProperty.call(result, "response") ? result.response : result;
      if (result && result.lastError) chromeMock.runtime.lastError = { message: String(result.lastError) };
      if (typeof callback === "function") callback(response);
      chromeMock.runtime.lastError = null;
    };
    if (typeof options.onRuntimeSendMessage === "function") {
      const result = options.onRuntimeSendMessage({ message, callback, sentMessages, payload });
      if (result && typeof result.then === "function") {
        result.then(finish, (error) => finish({ ok: false, error_code: error && error.message ? error.message : "BACKGROUND_ERROR" }));
        return;
      }
      finish(result);
      return;
    }
    if (typeof entry === "function") {
      const result = entry({ message, callback, sentMessages, payload });
      if (result && typeof result.then === "function") {
        result.then(finish, (error) => finish({ ok: false, error_code: error && error.message ? error.message : "BACKGROUND_ERROR" }));
        return;
      }
      finish(result);
      return;
    }
    finish(entry);
  }
  function TestBlob(parts, blobOptions) {
    if (options.blobThrows === true) throw new Error("synthetic blob failure");
    this.parts = parts;
    this.type = blobOptions && blobOptions.type;
    blobCalls.push({ parts, options: blobOptions || {} });
  }
  const timeoutFn = options.setTimeout || ((fn, delay) => {
    if (options.fastDownloadTimers === true && delay === 1000) {
      fn();
      return 1;
    }
    if (options.immediateTimeout === true && delay >= 6000) {
      return setTimeout(fn, 0);
    }
    return setTimeout(fn, delay);
  });
  chromeMock = {
    runtime: {
      lastError: null,
      sendMessage(message, callback) {
        return resolveRuntimeMessage(message, callback);
      },
    },
  };
  const context = vm.createContext({
    console,
    document: documentMock,
    chrome: chromeMock,
    crypto: { getRandomValues(buffer) { return buffer.fill(1); } },
    Blob: options.Blob || TestBlob,
    Uint8Array,
    atob(value) { return Buffer.from(value, "base64").toString("binary"); },
    URL: {
      createObjectURL(blob) {
        if (options.createObjectURLThrows === true) throw new Error("synthetic url failure");
        const url = `blob:fixture-${objectUrls.length + 1}`;
        objectUrls.push({ url, blob });
        return url;
      },
      revokeObjectURL(url) {
        revokedUrls.push(url);
      },
    },
    setTimeout: timeoutFn,
    clearTimeout,
    TextEncoder,
    __BossGraphicalCaptureAdapters: options.graphicalCaptureAdapters || null,
  });
  context.globalThis = context;
  ["settings_schema.js", "runtime_state.js", "message_protocol.js", "ui_text_zh_cn.js", "side_panel.js"].forEach((file) => {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  elements._context = context;
  elements._sentMessages = sentMessages;
  elements._createdElements = createdElements;
  elements._blobCalls = blobCalls;
  elements._objectUrls = objectUrls;
  elements._revokedUrls = revokedUrls;
  elements._body = body;
  return elements;
}

async function main() {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  assert.equal(manifest.side_panel.default_path, "side_panel.html");
  assert(!manifest.action.default_popup);
  assert.deepEqual(manifest.host_permissions, ["https://*.zhipin.com/*"]);
  assert.deepEqual(manifest.permissions, ["tabs", "storage", "sidePanel", "activeTab"]);
  assert(!manifest.permissions.includes("alarms"));
  assert(!manifest.permissions.includes("cookies"));
  assert(!manifest.permissions.includes("history"));
  assert(!manifest.permissions.includes("webRequest"));
  assert(!manifest.permissions.includes("downloads"));
  assert(!manifest.permissions.includes("scripting"));
  assert(!manifest.permissions.includes("debugger"));
  assert.equal(manifest.content_scripts[0].world, "MAIN");
  assert.equal(manifest.content_scripts[0].run_at, "document_start");
  assert.equal(manifest.content_scripts[0].all_frames, false);
  assert.deepEqual(manifest.content_scripts[0].js, ["render_source_probe_main.js"]);
  assert.equal(manifest.content_scripts[1].run_at, "document_start");
  assert.equal(manifest.content_scripts[1].all_frames, false);
  assert.deepEqual(manifest.content_scripts[1].js, ["message_protocol.js", "render_source_probe_bridge.js"]);

  const productionFiles = [
    "manifest.json",
    "background.js",
    "content.js",
    "render_source_probe_main.js",
    "render_source_probe_bridge.js",
    "side_panel.html",
    "side_panel.js",
    "side_panel.css",
    "settings_schema.js",
    "runtime_state.js",
    "audit_log.js",
    "tab_controller.js",
    "message_protocol.js",
    "screening_adapter.js",
    "calibration_evidence.js",
    "ui_text_zh_cn.js",
  ];
  for (const file of productionFiles) {
    const source = fs.readFileSync(path.join(root, file), "utf8");
    assert(!source.includes("127.0.0.1"), `${file} must not contain loopback address`);
    assert(!source.includes("localhost"), `${file} must not contain localhost`);
    assert(!source.includes("8765"), `${file} must not contain local panel port`);
    ["chrome.tabs.reload", "location.reload", "location.assign", "location.replace", "history.go", "executeScript", "setInterval"].forEach((needle) => {
      assert(!source.includes(needle), `${file} must not contain automatic refresh or injection trigger ${needle}`);
    });
  }
  const sidePanelSource = fs.readFileSync(path.join(root, "side_panel.js"), "utf8");
  assert.equal((sidePanelSource.match(/send\("READONLY_SCAN"/g) || []).length, 1);
  assert.equal((sidePanelSource.match(/addEventListener\("click", readonlyScan\)/g) || []).length, 1);
  assert.equal((sidePanelSource.match(/readonlyScan\(\);/g) || []).length, 0, "opening side panel must not auto-trigger scan");
  assert(sidePanelSource.includes("exportRedactedDomStructureSample"));
  assert.equal(sidePanelSource.split('send("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE"').length - 1, 1);
  assert(sidePanelSource.includes("exportRedactedDomStructureSampleV2"));
  assert.equal(sidePanelSource.split('sendV2DiagnosticMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2"').length - 1, 1);
  assert.equal(sidePanelSource.split('send("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2"').length - 1, 0);
  assert(sidePanelSource.includes('send("READ_CURRENT_VISIBLE_CANDIDATE_FIELDS"'));
  assert.equal(sidePanelSource.split('addEventListener("click", readCurrentCandidateFields)').length - 1, 1);
  assert.equal(sidePanelSource.split('send("ARM_RENDER_SOURCE_PROBE"').length - 1, 1);
  assert.equal(sidePanelSource.split('send("FINALIZE_RENDER_SOURCE_PROBE"').length - 1, 1);
  assert.equal(sidePanelSource.split('send("CLEAR_RENDER_SOURCE_PROBE"').length - 1, 1);
  assert(sidePanelSource.trim().endsWith("refresh();"));
  const sidePanelHtml = fs.readFileSync(path.join(root, "side_panel.html"), "utf8");
  assert(sidePanelHtml.includes("导出一次脱敏结构样本"));
  assert(sidePanelHtml.includes("导出一次扩展范围脱敏结构样本"));
  assert(sidePanelHtml.includes("历史 DOM 读取（仅诊断）"));
  assert(sidePanelHtml.includes("Canvas 简历采集"));
  assert(sidePanelHtml.includes("无截图渲染源验证"));
  assert.equal(protocol.validateMessage(protocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("READ_CURRENT_VISIBLE_CANDIDATE_FIELDS", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("START_GRAPHICAL_DETAIL_REGION_SELECTION", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("CAPTURE_GRAPHICAL_DETAIL_SEGMENT", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("ADD_GRAPHICAL_DETAIL_SEGMENT", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("COMPLETE_GRAPHICAL_DETAIL_CAPTURE", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("CLEAR_GRAPHICAL_DETAIL_CAPTURE", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("START_CANVAS_DETAIL_CAPTURE_SESSION", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("CAPTURE_CURRENT_CANVAS_FRAME", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("UNDO_CANVAS_DETAIL_SEGMENT", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("FINISH_CANVAS_DETAIL_CAPTURE_SESSION", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("CLEAR_CANVAS_DETAIL_CAPTURE_SESSION", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("GET_CANVAS_DETAIL_CAPTURE_STATUS", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("ARM_RENDER_SOURCE_PROBE", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("FINALIZE_RENDER_SOURCE_PROBE", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("CLEAR_RENDER_SOURCE_PROBE", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("RENDER_SOURCE_PROBE_UPDATE", "content_script")).ok, true);
  const backgroundSource = fs.readFileSync(path.join(root, "background.js"), "utf8");
  assert.equal((backgroundSource.match(/case "READONLY_SCAN"/g) || []).length, 1);
  assert.equal((backgroundSource.match(/case "READ_CURRENT_VISIBLE_CANDIDATE_FIELDS"/g) || []).length, 1);
  assert.equal((backgroundSource.match(/case "CAPTURE_GRAPHICAL_DETAIL_SEGMENT"/g) || []).length, 1);
  assert.equal((backgroundSource.match(/case "ARM_RENDER_SOURCE_PROBE"/g) || []).length, 1);
  assert.equal((backgroundSource.match(/case "FINALIZE_RENDER_SOURCE_PROBE"/g) || []).length, 1);
  assert(backgroundSource.includes("chrome.tabs.captureVisibleTab"));
  assert(!backgroundSource.includes("chrome.tabs.reload"));
  assert(!backgroundSource.includes("chrome.tabs.update"));
  assert(!fs.readFileSync(path.join(root, "background.js"), "utf8").includes("onAlarm"));
  assert(!fs.readFileSync(path.join(root, "background.js"), "utf8").includes("chrome.alarms"));
  const contentSource = fs.readFileSync(path.join(root, "content.js"), "utf8");
  assert(contentSource.includes("sendCurrentVisibleCandidateFields"));
  assert(contentSource.includes("scanner.readCurrentVisibleCandidateFields(document, window"));
  assert(contentSource.includes("START_GRAPHICAL_DETAIL_REGION_SELECTION"));
  assert(contentSource.includes("boss-graphical-detail-region-overlay"));

  const graphicalContentHarness = loadContentBridgeWithRealReader();
  const selectionPromise = sendContentBridgeMessage(
    graphicalContentHarness,
    protocol.makeMessage("START_GRAPHICAL_DETAIL_REGION_SELECTION", "background", { min_width: 80, min_height: 80 }),
  );
  await new Promise((resolve) => setTimeout(resolve, 0));
  const overlay = graphicalContentHarness.document.body.children.find((child) => child.className === "boss-graphical-detail-region-overlay");
  assert(overlay, "graphical selection overlay must be inserted into the content page");
  const event = (x, y) => ({ clientX: x, clientY: y, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } });
  overlay.listeners.mousedown(event(100, 120));
  overlay.listeners.mousemove(event(320, 420));
  overlay.listeners.mouseup(event(320, 420));
  const selectedRegion = await selectionPromise;
  assert.equal(selectedRegion.ok, true);
  assert.equal(selectedRegion.region_selection.selected, true);
  assert.deepEqual(selectedRegion.region_selection.region, {
    x: 100,
    y: 120,
    width: 220,
    height: 300,
    viewport_width: 480,
    viewport_height: 800,
    device_pixel_ratio: 1,
  });
  assert.equal(graphicalContentHarness.document.body.children.includes(overlay), false);
  assert.equal(selectedRegion.region_selection.text_exported, false);
  assert.equal(typeof graphicalContentHarness.context._windowListeners.click, "function");
  const tailClick = event(320, 420);
  graphicalContentHarness.context._windowListeners.click(tailClick);
  assert.equal(tailClick.prevented, true);
  assert.equal(tailClick.stopped, true);

  const smallSelectionHarness = loadContentBridgeWithRealReader();
  const smallSelectionPromise = sendContentBridgeMessage(
    smallSelectionHarness,
    protocol.makeMessage("START_GRAPHICAL_DETAIL_REGION_SELECTION", "background", { min_width: 80, min_height: 80 }),
  );
  await new Promise((resolve) => setTimeout(resolve, 0));
  const smallOverlay = smallSelectionHarness.document.body.children.find((child) => child.className === "boss-graphical-detail-region-overlay");
  smallOverlay.listeners.mousedown(event(10, 10));
  smallOverlay.listeners.mouseup(event(30, 30));
  const smallSelection = await smallSelectionPromise;
  assert.equal(smallSelection.ok, false);
  assert.equal(smallSelection.error_code, "REGION_TOO_SMALL");
  assert.equal(smallSelectionHarness.document.body.children.includes(smallOverlay), false);

  const graphicalRegion = {
    x: 100,
    y: 120,
    width: 220,
    height: 300,
    viewport_width: 500,
    viewport_height: 500,
    device_pixel_ratio: 1,
  };
  const noRegionPanel = await renderSidePanelCandidateFixture({ graphicalCapture: {} });
  assert.equal(noRegionPanel.captureGraphicalDetailScreen.disabled, true);

  let releaseSelectionResponse;
  const selectingPanel = await renderSidePanelCandidateFixture({
    runtimeMessages: [
      sidePanelStatusPayload({ graphicalCapture: {} }),
      () => new Promise((resolve) => { releaseSelectionResponse = resolve; }),
      sidePanelStatusPayload({ graphicalCapture: { region: graphicalRegion } }),
    ],
  });
  const selectingClick = selectingPanel.selectGraphicalDetailRegion.click();
  assert(selectingClick && typeof selectingClick.then === "function");
  assert.equal(selectingPanel.captureGraphicalDetailScreen.disabled, true);
  assert(selectingPanel.graphicalCaptureStatus.textContent.includes("拖拽选择"));
  releaseSelectionResponse({
    ok: true,
    graphical_detail_capture: graphicalCaptureStatusPayload({ region: graphicalRegion }),
  });
  await selectingClick;
  assert(selectingPanel.graphicalCaptureStatus.textContent.includes("可以截取当前屏"));
  assert.equal(selectingPanel.captureGraphicalDetailScreen.disabled, false);

  const regionReadyPanel = await renderSidePanelCandidateFixture({
    statusPayload: sidePanelStatusPayload({
      graphicalCapture: { region: graphicalRegion },
    }),
  });
  assert(regionReadyPanel.graphicalCaptureStatus.textContent.includes("可以截取当前屏"));
  assert.equal(regionReadyPanel.captureGraphicalDetailScreen.disabled, false);

  const permissionUnknownPanel = await renderSidePanelCandidateFixture({
    statusPayload: {
      ...sidePanelStatusPayload(),
      graphical_detail_capture: {
        ...graphicalCaptureStatusPayload({ region: graphicalRegion }),
        capture_permission_state: "UNKNOWN",
      },
    },
  });
  assert.equal(permissionUnknownPanel.captureGraphicalDetailScreen.disabled, false);

  const limitReachedPanel = await renderSidePanelCandidateFixture({
    statusPayload: sidePanelStatusPayload({
      graphicalCapture: { region: graphicalRegion, segment_count: 6 },
    }),
  });
  assert.equal(limitReachedPanel.captureGraphicalDetailScreen.disabled, true);
  assert(limitReachedPanel.graphicalCaptureStatus.textContent.includes("上限"));

  let releaseCaptureResponse;
  const inFlightCapturePanel = await renderSidePanelCandidateFixture({
    graphicalCaptureAdapters: graphicalCaptureAdapters(),
    runtimeMessages: [
      sidePanelStatusPayload({ graphicalCapture: { region: graphicalRegion } }),
      () => new Promise((resolve) => { releaseCaptureResponse = resolve; }),
      graphicalCommitResponse(graphicalRegion),
    ],
  });
  const inFlightCaptureClick = inFlightCapturePanel.captureGraphicalDetailScreen.click();
  assert(inFlightCaptureClick && typeof inFlightCaptureClick.then === "function");
  assert.equal(inFlightCapturePanel.captureGraphicalDetailScreen.disabled, true);
  assert(inFlightCapturePanel.graphicalCaptureStatus.textContent.includes("\u6b63\u5728\u622a\u53d6\u5f53\u524d\u5c4f"));
  releaseCaptureResponse(graphicalFullScreenResponse("gcap-test-1", graphicalRegion));
  await inFlightCaptureClick;
  assert.equal(inFlightCapturePanel.graphicalSegmentSummary.textContent, "1");
  assert.equal(inFlightCapturePanel.completeGraphicalDetailCapture.disabled, false);
  assert(inFlightCapturePanel.graphicalCapturePreview.children.some((child) => child.src === inFlightCapturePanel._objectUrls[0].url));

  const singleCapturePanel = await renderSidePanelCandidateFixture({
    graphicalCaptureAdapters: graphicalCaptureAdapters(),
    runtimeMessages: [
      sidePanelStatusPayload({ graphicalCapture: { region: graphicalRegion } }),
      graphicalFullScreenResponse("gcap-test-1", graphicalRegion),
      graphicalCommitResponse(graphicalRegion),
    ],
  });
  await singleCapturePanel.captureGraphicalDetailScreen.click();
  assert.equal(singleCapturePanel._sentMessages.filter((item) => item.type === "CAPTURE_GRAPHICAL_DETAIL_SEGMENT").length, 1);
  assert.equal(singleCapturePanel._sentMessages.filter((item) => item.type === "ADD_GRAPHICAL_DETAIL_SEGMENT").length, 1);
  assert(!JSON.stringify(singleCapturePanel._sentMessages).includes("data:image"));

  let releaseStaleInitialStatus;
  const staleStatusPanel = await renderSidePanelCandidateFixture({
    runtimeMessages: [
      () => new Promise((resolve) => { releaseStaleInitialStatus = resolve; }),
      { ok: true, graphical_detail_capture: graphicalCaptureStatusPayload({ region: graphicalRegion }) },
      sidePanelStatusPayload({ graphicalCapture: { region: graphicalRegion } }),
    ],
  });
  const staleSelectClick = staleStatusPanel.selectGraphicalDetailRegion.click();
  await staleSelectClick;
  assert.equal(staleStatusPanel.captureGraphicalDetailScreen.disabled, false);
  releaseStaleInitialStatus(sidePanelStatusPayload({ graphicalCapture: {} }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(staleStatusPanel.captureGraphicalDetailScreen.disabled, false);
  const graphicalBackground = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    bitmapWidth: 1000,
    bitmapHeight: 800,
    sendMessageHandlers: [
      readinessResponse(),
      { ok: true, region_selection: { selected: true, region: graphicalRegion, text_exported: false, selector_exported: false, dom_exported: false } },
    ],
  });
  const graphicalSelectResponse = await sendBackgroundMessage(
    graphicalBackground.listeners.message[0],
    protocol.makeMessage("START_GRAPHICAL_DETAIL_REGION_SELECTION", "side_panel"),
  );
  assert.equal(graphicalSelectResponse.ok, true);
  assert.equal(graphicalSelectResponse.graphical_detail_capture.region_selected, true);
  const graphicalCaptureResponse = await sendBackgroundMessage(
    graphicalBackground.listeners.message[0],
    protocol.makeMessage("CAPTURE_GRAPHICAL_DETAIL_SEGMENT", "side_panel", { request_id: "request-stale-bg" }),
  );
  assert.equal(graphicalCaptureResponse.ok, true);
  assert.equal(graphicalCaptureResponse.schema, "graphical_detail_capture_response.v1");
  assert.equal(graphicalBackground.captureCalls.length, 1);
  assert(graphicalCaptureResponse.image_data_url.startsWith("data:image/png;base64,"));
  assert.equal(graphicalCaptureResponse.raw_screenshot_persisted, false);
  assert(!JSON.stringify(graphicalCaptureResponse.graphical_detail_capture).includes("data:image"));
  assert(!JSON.stringify(graphicalBackground.storage.local).includes("data:image"));
  const graphicalAddResponse = await sendBackgroundMessage(
    graphicalBackground.listeners.message[0],
    protocol.makeMessage("ADD_GRAPHICAL_DETAIL_SEGMENT", "side_panel", {
      segment_metadata: {
        segment_id: "segment-bg-1",
        region: graphicalRegion,
        image_width: 440,
        image_height: 600,
        cropped_byte_size: 4,
      },
    }),
  );
  assert.equal(graphicalAddResponse.ok, true);
  assert.equal(graphicalAddResponse.graphical_detail_capture.segment_count, 1);
  const graphicalCompleteResponse = await sendBackgroundMessage(
    graphicalBackground.listeners.message[0],
    protocol.makeMessage("COMPLETE_GRAPHICAL_DETAIL_CAPTURE", "side_panel"),
  );
  assert.equal(graphicalCompleteResponse.ok, true);
  assert.equal(graphicalCompleteResponse.graphical_detail_capture.completed, true);
  const graphicalStatusResponse = await sendBackgroundMessage(graphicalBackground.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(graphicalStatusResponse.graphical_detail_capture.raw_screenshot_persisted, false);
  assert.equal(graphicalStatusResponse.graphical_detail_capture.cropped_image_persisted, false);
  assert(!JSON.stringify(graphicalStatusResponse).includes("data:image"));

  const graphicalTabChange = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse(),
      { ok: true, region_selection: { selected: true, region: graphicalRegion, text_exported: false, selector_exported: false, dom_exported: false } },
    ],
  });
  await sendBackgroundMessage(graphicalTabChange.listeners.message[0], protocol.makeMessage("START_GRAPHICAL_DETAIL_REGION_SELECTION", "side_panel"));
  assert.equal((await sendBackgroundMessage(graphicalTabChange.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"))).graphical_detail_capture.region_selected, true);
  graphicalTabChange.listeners.tabsActivated[0]({ tabId: 99, windowId: 1 });
  const clearedByTabChange = await sendBackgroundMessage(graphicalTabChange.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(clearedByTabChange.graphical_detail_capture.region_selected, false);
  assert.equal(clearedByTabChange.graphical_detail_capture.segment_count, 0);
  assert.equal(clearedByTabChange.graphical_detail_capture.reason_code, "ACTIVE_TAB_CHANGED");

  let releaseCapture;
  const staleCaptureHarness = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse(),
      { ok: true, region_selection: { selected: true, region: graphicalRegion, text_exported: false, selector_exported: false, dom_exported: false } },
    ],
    captureDataUrl: new Promise((resolve) => { releaseCapture = resolve; }),
  });
  await sendBackgroundMessage(staleCaptureHarness.listeners.message[0], protocol.makeMessage("START_GRAPHICAL_DETAIL_REGION_SELECTION", "side_panel"));
  const staleCapturePromise = sendBackgroundMessage(
    staleCaptureHarness.listeners.message[0],
    protocol.makeMessage("CAPTURE_GRAPHICAL_DETAIL_SEGMENT", "side_panel", { request_id: "request-stale-bg" }),
  );
  await new Promise((resolve) => setTimeout(resolve, 0));
  staleCaptureHarness.listeners.tabsUpdated[0](ALLOWED_TAB.id, { status: "loading" }, ALLOWED_TAB);
  releaseCapture("data:image/png;base64,QUJDRA==");
  const staleCaptureResponse = await staleCapturePromise;
  assert.equal(staleCaptureResponse.ok, false);
  assert.equal(staleCaptureResponse.schema, "graphical_detail_capture_response.v1");
  assert.equal(staleCaptureResponse.request_id, "request-stale-bg");
  assert.equal(staleCaptureResponse.reason_code, "STALE_CAPTURE_RESPONSE_IGNORED");
  assert.equal(staleCaptureResponse.error_code, "STALE_CAPTURE_RESPONSE_IGNORED");
  assert.equal(staleCaptureResponse.graphical_detail_capture.segment_count, 0);
  assert.equal(staleCaptureResponse.graphical_detail_capture.reason_code, "CAPTURE_SESSION_CLEARED_BY_NAVIGATION");
  assert(!JSON.stringify(staleCaptureResponse.graphical_detail_capture).includes("data:image"));

  async function startGraphicalBackgroundSession(harness) {
    const response = await sendBackgroundMessage(
      harness.listeners.message[0],
      protocol.makeMessage("START_GRAPHICAL_DETAIL_REGION_SELECTION", "side_panel"),
    );
    assert.equal(response.ok, true);
  }

  const missingActiveTabHarness = loadBackgroundWithChromeMock({}, {
    queryResponses: [[ALLOWED_TAB], [ALLOWED_TAB], [ALLOWED_TAB], []],
    sendMessageHandlers: [
      readinessResponse(),
      { ok: true, region_selection: { selected: true, region: graphicalRegion, text_exported: false, selector_exported: false, dom_exported: false } },
    ],
  });
  await startGraphicalBackgroundSession(missingActiveTabHarness);
  const missingActiveTabResponse = await sendBackgroundMessage(
    missingActiveTabHarness.listeners.message[0],
    protocol.makeMessage("CAPTURE_GRAPHICAL_DETAIL_SEGMENT", "side_panel", { request_id: "gcap-bg-missing" }),
  );
  assert.equal(missingActiveTabResponse.ok, false);
  assert.equal(missingActiveTabResponse.error_code, "ACTIVE_TAB_NOT_FOUND");

  const nonBossTabHarness = loadBackgroundWithChromeMock({}, {
    queryResponses: [[ALLOWED_TAB], [ALLOWED_TAB], [ALLOWED_TAB], [{ id: 7, windowId: 1, url: "https://example.com/" }]],
    sendMessageHandlers: [
      readinessResponse(),
      { ok: true, region_selection: { selected: true, region: graphicalRegion, text_exported: false, selector_exported: false, dom_exported: false } },
    ],
  });
  await startGraphicalBackgroundSession(nonBossTabHarness);
  const nonBossTabResponse = await sendBackgroundMessage(
    nonBossTabHarness.listeners.message[0],
    protocol.makeMessage("CAPTURE_GRAPHICAL_DETAIL_SEGMENT", "side_panel", { request_id: "gcap-bg-nonboss" }),
  );
  assert.equal(nonBossTabResponse.ok, false);
  assert.equal(nonBossTabResponse.error_code, "ACTIVE_TAB_NOT_BOSS");

  const permissionHarness = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse(),
      { ok: true, region_selection: { selected: true, region: graphicalRegion, text_exported: false, selector_exported: false, dom_exported: false } },
    ],
    captureLastError: "The activeTab permission is required",
  });
  await startGraphicalBackgroundSession(permissionHarness);
  const permissionResponse = await sendBackgroundMessage(
    permissionHarness.listeners.message[0],
    protocol.makeMessage("CAPTURE_GRAPHICAL_DETAIL_SEGMENT", "side_panel", { request_id: "gcap-bg-permission" }),
  );
  assert.equal(permissionResponse.ok, false);
  assert.equal(permissionResponse.error_code, "CAPTURE_PERMISSION_UNAVAILABLE");

  const emptyCaptureHarness = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse(),
      { ok: true, region_selection: { selected: true, region: graphicalRegion, text_exported: false, selector_exported: false, dom_exported: false } },
    ],
    captureDataUrl: "",
  });
  await startGraphicalBackgroundSession(emptyCaptureHarness);
  const emptyCaptureResponse = await sendBackgroundMessage(
    emptyCaptureHarness.listeners.message[0],
    protocol.makeMessage("CAPTURE_GRAPHICAL_DETAIL_SEGMENT", "side_panel", { request_id: "gcap-bg-empty" }),
  );
  assert.equal(emptyCaptureResponse.ok, false);
  assert.equal(emptyCaptureResponse.error_code, "INVALID_CAPTURE_DATA_URL");

  const graphicalPanel = await renderSidePanelCandidateFixture({
    graphicalCaptureAdapters: graphicalCaptureAdapters(),
    runtimeMessages: [
      sidePanelStatusPayload({ graphicalCapture: { region: graphicalRegion } }),
      graphicalFullScreenResponse("gcap-test-1", graphicalRegion),
      graphicalCommitResponse(graphicalRegion),
      { ok: true, graphical_detail_capture: graphicalCaptureStatusPayload({ status: "COMPLETE", region: graphicalRegion, segment_count: 1, completed: true }) },
      sidePanelStatusPayload({ graphicalCapture: { status: "COMPLETE", region: graphicalRegion, segment_count: 1, completed: true } }),
    ],
  });
  assert(graphicalPanel.graphicalRegionSummary.textContent.includes("220"));
  assert(graphicalPanel.graphicalRegionSummary.textContent.includes("300"));
  assert.equal(graphicalPanel.captureGraphicalDetailScreen.listenerAddCount.click, 1);
  await graphicalPanel.captureGraphicalDetailScreen.click();
  assert.equal(graphicalPanel._objectUrls.length, 1);
  assert.equal(graphicalPanel.graphicalSegmentSummary.textContent, "1");
  assert.equal(graphicalPanel.graphicalCaptureSegments.children.length, 1);
  assert(graphicalPanel.graphicalCapturePreview.children.some((child) => child.src === graphicalPanel._objectUrls[0].url));
  await graphicalPanel.completeGraphicalDetailCapture.click();
  assert(graphicalPanel.graphicalCaptureStatus.textContent.includes("\u91c7\u96c6\u5b8c\u6210"));
  assert.deepEqual(graphicalPanel._sentMessages.map((item) => item.type), [
    "GET_STATUS",
    "CAPTURE_GRAPHICAL_DETAIL_SEGMENT",
    "ADD_GRAPHICAL_DETAIL_SEGMENT",
    "COMPLETE_GRAPHICAL_DETAIL_CAPTURE",
    "GET_STATUS",
  ]);
  async function assertGraphicalFailureCase(label, options, expectedCode) {
    const panel = await renderSidePanelCandidateFixture({
      graphicalCaptureAdapters: graphicalCaptureAdapters(options.adapterOverrides || {}),
      runtimeMessages: options.runtimeMessages || [
        sidePanelStatusPayload({ graphicalCapture: { region: graphicalRegion } }),
        options.captureResponse || graphicalFullScreenResponse("gcap-test-1", graphicalRegion),
      ],
      immediateTimeout: options.immediateTimeout === true,
      createObjectURLThrows: options.createObjectURLThrows === true,
    });
    if (options.forceEnable === true) panel.captureGraphicalDetailScreen.disabled = false;
    await panel.captureGraphicalDetailScreen.click();
    assert(panel.previewBox.textContent.includes(expectedCode), `${label} must show ${expectedCode}`);
    assert.equal(panel.graphicalSegmentSummary.textContent, "0", `${label} must not commit a segment`);
    assert.equal(panel.graphicalCapturePreview.children.length, 0, `${label} must not render preview`);
    assert(panel.graphicalCaptureStatus.textContent.includes(expectedCode), `${label} must keep failure status visible`);
  }

  const missingRegionPanel = await renderSidePanelCandidateFixture({ graphicalCapture: {} });
  missingRegionPanel.captureGraphicalDetailScreen.disabled = false;
  await missingRegionPanel.captureGraphicalDetailScreen.click();
  assert(missingRegionPanel.previewBox.textContent.includes("CAPTURE_REGION_MISSING"));
  assert.equal(missingRegionPanel.graphicalSegmentSummary.textContent, "0");

  await assertGraphicalFailureCase("background-no-callback-timeout", { runtimeMessages: [sidePanelStatusPayload({ graphicalCapture: { region: graphicalRegion } }), "NO_RESPONSE"], immediateTimeout: true }, "CAPTURE_REQUEST_TIMEOUT");
  await assertGraphicalFailureCase("background-empty-response", { runtimeMessages: [sidePanelStatusPayload({ graphicalCapture: { region: graphicalRegion } }), { response: undefined }] }, "BACKGROUND_NO_RESPONSE");
  await assertGraphicalFailureCase("runtime-last-error", { runtimeMessages: [sidePanelStatusPayload({ graphicalCapture: { region: graphicalRegion } }), { response: undefined, lastError: "synthetic runtime failure" }] }, "RUNTIME_MESSAGE_FAILED");
  await assertGraphicalFailureCase("background-bad-schema", { captureResponse: { ok: true, request_id: "gcap-test-1" } }, "BACKGROUND_BAD_SCHEMA");
  await assertGraphicalFailureCase("session-mismatch", { captureResponse: graphicalFullScreenResponse("wrong-request", graphicalRegion) }, "CAPTURE_SESSION_MISMATCH");
  await assertGraphicalFailureCase("non-image-data-url", { captureResponse: graphicalFullScreenResponse("gcap-test-1", graphicalRegion, { image_data_url: "data:text/html;base64,PGgxPk5PVC1JTUFHRTwvaDE+" }) }, "INVALID_CAPTURE_DATA_URL");
  await assertGraphicalFailureCase("image-decode-failed", { adapterOverrides: { adapters: { decodeImage: async () => { throw new Error("IMAGE_DECODE_FAILED"); } } } }, "IMAGE_DECODE_FAILED");
  await assertGraphicalFailureCase("crop-out-of-bounds", { adapterOverrides: { adapters: { cropImage: async () => { throw new Error("CROP_REGION_OUT_OF_BOUNDS"); } } } }, "CROP_REGION_OUT_OF_BOUNDS");
  await assertGraphicalFailureCase("crop-failed", { adapterOverrides: { adapters: { cropImage: async () => { throw new Error("IMAGE_CROP_FAILED"); } } } }, "IMAGE_CROP_FAILED");
  await assertGraphicalFailureCase("blob-failed", { adapterOverrides: { adapters: { cropImage: async () => { throw new Error("BLOB_CREATION_FAILED"); } } } }, "BLOB_CREATION_FAILED");
  await assertGraphicalFailureCase("object-url-failed", { createObjectURLThrows: true }, "OBJECT_URL_CREATION_FAILED");
  await assertGraphicalFailureCase("segment-commit-failed", { runtimeMessages: [sidePanelStatusPayload({ graphicalCapture: { region: graphicalRegion } }), graphicalFullScreenResponse("gcap-test-1", graphicalRegion), { ok: false, error_code: "SEGMENT_COMMIT_FAILED" }] }, "SEGMENT_COMMIT_FAILED");

  let releaseDoubleCapture;
  const doubleClickCapturePanel = await renderSidePanelCandidateFixture({
    graphicalCaptureAdapters: graphicalCaptureAdapters(),
    runtimeMessages: [
      sidePanelStatusPayload({ graphicalCapture: { region: graphicalRegion } }),
      () => new Promise((resolve) => { releaseDoubleCapture = resolve; }),
      graphicalCommitResponse(graphicalRegion),
    ],
  });
  const firstDoubleClick = doubleClickCapturePanel.captureGraphicalDetailScreen.click();
  const secondDoubleClick = doubleClickCapturePanel.captureGraphicalDetailScreen.click();
  assert.equal(secondDoubleClick, undefined);
  assert.equal(doubleClickCapturePanel._sentMessages.filter((item) => item.type === "CAPTURE_GRAPHICAL_DETAIL_SEGMENT").length, 1);
  releaseDoubleCapture(graphicalFullScreenResponse("gcap-test-1", graphicalRegion));
  await firstDoubleClick;

  const canvasBackground = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse(),
      canvasFrameResponse("canvas-bg-1"),
      canvasFrameResponse("canvas-bg-2"),
    ],
  });
  const canvasStartResponse = await sendBackgroundMessage(
    canvasBackground.listeners.message[0],
    protocol.makeMessage("START_CANVAS_DETAIL_CAPTURE_SESSION", "side_panel"),
  );
  assert.equal(canvasStartResponse.ok, true);
  assert.equal(canvasStartResponse.canvas_detail_capture.status, "READY");
  const canvasCaptureResponse = await sendBackgroundMessage(
    canvasBackground.listeners.message[0],
    protocol.makeMessage("CAPTURE_CURRENT_CANVAS_FRAME", "side_panel", { request_id: "canvas-bg-1" }),
  );
  assert.equal(canvasCaptureResponse.ok, true);
  assert.equal(canvasCaptureResponse.canvas_detail_capture.segment_count, 1);
  assert.equal(canvasCaptureResponse.canvas_detail_capture.status, "FRAME_ADDED");
  assert.equal(canvasCaptureResponse.canvas_detail_capture.in_flight, false);
  assert.equal(canvasBackground.captureCalls.length, 0, "Canvas route must not invoke captureVisibleTab");
  assert(canvasCaptureResponse.canvas_detail_capture.segments[0].data_url.startsWith("data:image/png;base64,"));
  assert(!JSON.stringify(canvasBackground.storage.local).includes("data:image"));
  const canvasDuplicateResponse = await sendBackgroundMessage(
    canvasBackground.listeners.message[0],
    protocol.makeMessage("CAPTURE_CURRENT_CANVAS_FRAME", "side_panel", { request_id: "canvas-bg-2" }),
  );
  assert.equal(canvasDuplicateResponse.ok, false);
  assert.equal(canvasDuplicateResponse.error_code, "CANVAS_DUPLICATE_FRAME");
  assert.equal(canvasDuplicateResponse.canvas_detail_capture.status, "FAILED");
  assert.equal(canvasDuplicateResponse.canvas_detail_capture.in_flight, false);
  const canvasUndoResponse = await sendBackgroundMessage(
    canvasBackground.listeners.message[0],
    protocol.makeMessage("UNDO_CANVAS_DETAIL_SEGMENT", "side_panel"),
  );
  assert.equal(canvasUndoResponse.ok, true);
  assert.equal(canvasUndoResponse.canvas_detail_capture.segment_count, 0);

  const canvasTwoFrameBackground = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse(),
      canvasFrameResponse("canvas-bg-a", { data_url: `data:image/png;base64,${Buffer.from("frame-a").toString("base64")}` }),
      canvasFrameResponse("canvas-bg-b", { data_url: `data:image/png;base64,${Buffer.from("frame-b").toString("base64")}` }),
    ],
  });
  await sendBackgroundMessage(canvasTwoFrameBackground.listeners.message[0], protocol.makeMessage("START_CANVAS_DETAIL_CAPTURE_SESSION", "side_panel"));
  const canvasFrameA = await sendBackgroundMessage(canvasTwoFrameBackground.listeners.message[0], protocol.makeMessage("CAPTURE_CURRENT_CANVAS_FRAME", "side_panel", { request_id: "canvas-bg-a" }));
  const canvasFrameB = await sendBackgroundMessage(canvasTwoFrameBackground.listeners.message[0], protocol.makeMessage("CAPTURE_CURRENT_CANVAS_FRAME", "side_panel", { request_id: "canvas-bg-b" }));
  assert.equal(canvasFrameA.ok, true);
  assert.equal(canvasFrameB.ok, true);
  assert.equal(canvasFrameB.canvas_detail_capture.segment_count, 2);
  assert.equal(canvasFrameB.canvas_detail_capture.status, "FRAME_ADDED");
  assert.equal(canvasTwoFrameBackground.captureCalls.length, 0);

  const canvasBadSchemaBackground = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse(),
      { ok: true, schema_version: "wrong_canvas_frame.v1", request_id: "canvas-bad-schema", frame: {} },
    ],
  });
  await sendBackgroundMessage(canvasBadSchemaBackground.listeners.message[0], protocol.makeMessage("START_CANVAS_DETAIL_CAPTURE_SESSION", "side_panel"));
  const canvasBadSchema = await sendBackgroundMessage(canvasBadSchemaBackground.listeners.message[0], protocol.makeMessage("CAPTURE_CURRENT_CANVAS_FRAME", "side_panel", { request_id: "canvas-bad-schema" }));
  assert.equal(canvasBadSchema.ok, false);
  assert.equal(canvasBadSchema.error_code, "CANVAS_RESPONSE_SCHEMA_INVALID");
  assert.equal(canvasBadSchema.canvas_detail_capture.in_flight, false);

  const maxCanvasHandlers = [readinessResponse()];
  for (let index = 0; index < 8; index += 1) {
    maxCanvasHandlers.push(canvasFrameResponse(`canvas-max-${index}`, { data_url: `data:image/png;base64,${Buffer.from(`max-${index}`).toString("base64")}` }));
  }
  const maxCanvasBackground = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: maxCanvasHandlers,
  });
  await sendBackgroundMessage(maxCanvasBackground.listeners.message[0], protocol.makeMessage("START_CANVAS_DETAIL_CAPTURE_SESSION", "side_panel"));
  for (let index = 0; index < 8; index += 1) {
    const response = await sendBackgroundMessage(maxCanvasBackground.listeners.message[0], protocol.makeMessage("CAPTURE_CURRENT_CANVAS_FRAME", "side_panel", { request_id: `canvas-max-${index}` }));
    assert.equal(response.ok, true);
  }
  const maxCanvasRejected = await sendBackgroundMessage(maxCanvasBackground.listeners.message[0], protocol.makeMessage("CAPTURE_CURRENT_CANVAS_FRAME", "side_panel", { request_id: "canvas-max-over" }));
  assert.equal(maxCanvasRejected.ok, false);
  assert.equal(maxCanvasRejected.error_code, "CAPTURE_SEGMENT_LIMIT_REACHED");
  assert.equal(maxCanvasBackground.sentMessages.filter((item) => item.message.type === "CAPTURE_CURRENT_CANVAS_FRAME").length, 8);

  const totalCanvasHandlers = [readinessResponse()];
  for (let index = 0; index < 6; index += 1) {
    totalCanvasHandlers.push(canvasFrameResponse(`canvas-total-${index}`, {
      data_url: `data:image/png;base64,${Buffer.from(`total-${index}`).toString("base64")}`,
      byte_size: 3 * 1024 * 1024,
    }));
  }
  const totalCanvasBackground = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: totalCanvasHandlers,
  });
  await sendBackgroundMessage(totalCanvasBackground.listeners.message[0], protocol.makeMessage("START_CANVAS_DETAIL_CAPTURE_SESSION", "side_panel"));
  for (let index = 0; index < 6; index += 1) {
    const response = await sendBackgroundMessage(totalCanvasBackground.listeners.message[0], protocol.makeMessage("CAPTURE_CURRENT_CANVAS_FRAME", "side_panel", { request_id: `canvas-total-${index}` }));
    assert.equal(response.ok, true);
  }
  const totalCanvasRejected = await sendBackgroundMessage(totalCanvasBackground.listeners.message[0], protocol.makeMessage("CAPTURE_CURRENT_CANVAS_FRAME", "side_panel", { request_id: "canvas-total-over" }));
  assert.equal(totalCanvasRejected.ok, false);
  assert.equal(totalCanvasRejected.error_code, "CANVAS_TOTAL_BYTES_LIMIT_REACHED");

  const finishedCanvasBackground = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse(),
      canvasFrameResponse("canvas-finish"),
      canvasFrameResponse("canvas-after-finish", { data_url: `data:image/png;base64,${Buffer.from("after-finish").toString("base64")}` }),
    ],
  });
  await sendBackgroundMessage(finishedCanvasBackground.listeners.message[0], protocol.makeMessage("START_CANVAS_DETAIL_CAPTURE_SESSION", "side_panel"));
  await sendBackgroundMessage(finishedCanvasBackground.listeners.message[0], protocol.makeMessage("CAPTURE_CURRENT_CANVAS_FRAME", "side_panel", { request_id: "canvas-finish" }));
  const finishedCanvas = await sendBackgroundMessage(finishedCanvasBackground.listeners.message[0], protocol.makeMessage("FINISH_CANVAS_DETAIL_CAPTURE_SESSION", "side_panel"));
  assert.equal(finishedCanvas.ok, true);
  assert.equal(finishedCanvas.canvas_detail_capture.status, "COMPLETED");
  const afterFinishCapture = await sendBackgroundMessage(finishedCanvasBackground.listeners.message[0], protocol.makeMessage("CAPTURE_CURRENT_CANVAS_FRAME", "side_panel", { request_id: "canvas-after-finish" }));
  assert.equal(afterFinishCapture.ok, false);
  assert.equal(afterFinishCapture.error_code, "CANVAS_SESSION_ALREADY_COMPLETED");

  const canvasSegment = {
    schema_version: "canvas_detail_capture_segment.v1",
    segment_id: "canvas-ui-1",
    index: 1,
    data_url: "data:image/png;base64,QUJDRA==",
    mime_type: "image/png",
    byte_size: 4,
    canvas_width: 616,
    canvas_height: 871,
    display_width: 616,
    display_height: 871,
    frame_hash: "hash-ui-1",
    raw_screenshot_persisted: false,
    canvas_image_persisted: false,
  };
  const canvasPanel = await renderSidePanelCandidateFixture({
    runtimeMessages: [
      sidePanelStatusPayload({ canvasCapture: {} }),
      { ok: true, canvas_detail_capture: canvasCaptureStatusPayload({ session_id: "canvas-ui-session", status: "READY" }) },
      { ok: true, canvas_detail_capture: canvasCaptureStatusPayload({ session_id: "canvas-ui-session", status: "FRAME_ADDED", segments: [canvasSegment] }) },
      { ok: true, canvas_detail_capture: canvasCaptureStatusPayload({ session_id: "canvas-ui-session", status: "COMPLETED", completed: true, segments: [canvasSegment] }) },
    ],
  });
  assert.equal(canvasPanel.captureCurrentCanvasFrame.disabled, true);
  await canvasPanel.startCanvasDetailCaptureSession.click();
  assert.equal(canvasPanel.captureCurrentCanvasFrame.disabled, false);
  const canvasClick = canvasPanel.captureCurrentCanvasFrame.click();
  assert(canvasPanel.canvasCaptureStatus.textContent.includes("正在读取当前 Canvas 画面"));
  await canvasClick;
  assert.equal(canvasPanel.canvasSegmentSummary.textContent, "1");
  assert.equal(canvasPanel.canvasCaptureSegments.children.length, 1);
  assert(canvasPanel.canvasCapturePreview.children.some((child) => child.src === canvasPanel._objectUrls[0].url));
  await canvasPanel.finishCanvasDetailCaptureSession.click();
  assert(canvasPanel.canvasCaptureStatus.textContent.includes("Canvas 采集完成"));
  await canvasPanel.clearCanvasDetailCaptureSession.click();
  assert(canvasPanel._revokedUrls.includes(canvasPanel._objectUrls[0].url));
  assert.equal(canvasPanel.canvasCaptureSegments.children.length, 0);
  assert.deepEqual(canvasPanel._sentMessages.map((item) => item.type), [
    "GET_STATUS",
    "START_CANVAS_DETAIL_CAPTURE_SESSION",
    "CAPTURE_CURRENT_CANVAS_FRAME",
    "FINISH_CANVAS_DETAIL_CAPTURE_SESSION",
    "CLEAR_CANVAS_DETAIL_CAPTURE_SESSION",
  ]);
  assert(!JSON.stringify(canvasPanel._sentMessages).includes("data:image"));
  function renderSourceSummary(overrides = {}) {
    return renderSourceProbeStatusPayload({ summary: overrides }).summary;
  }

  async function runRenderSourceBackgroundCase(summary, expectedConclusion, expectedOk = true) {
    const harness = loadBackgroundWithChromeMock({}, {
      tabs: [ALLOWED_TAB],
      sendMessageHandlers: [{ ok: true }, { ok: true }],
    });
    const armResponse = await sendBackgroundMessage(
      harness.listeners.message[0],
      protocol.makeMessage("ARM_RENDER_SOURCE_PROBE", "side_panel"),
    );
    assert.equal(armResponse.ok, true);
    assert.equal(armResponse.render_source_probe.status, "OBSERVING");
    assert.equal(armResponse.render_source_probe.nonce, undefined);
    const armPayload = harness.sentMessages[0].message.payload;
    if (summary) {
      const updateResponse = await sendBackgroundMessage(
        harness.listeners.message[0],
        protocol.makeMessage("RENDER_SOURCE_PROBE_UPDATE", "content_script", {
          session_id: armPayload.session_id,
          nonce: armPayload.nonce,
          summary,
        }),
      );
      assert.equal(updateResponse.ok, true);
    }
    const finalResponse = await sendBackgroundMessage(
      harness.listeners.message[0],
      protocol.makeMessage("FINALIZE_RENDER_SOURCE_PROBE", "side_panel"),
    );
    assert.equal(finalResponse.ok, expectedOk);
    assert.equal(finalResponse.render_source_probe.conclusion, expectedConclusion);
    assert.equal(finalResponse.render_source_probe.storage_written, false);
    assert.equal(finalResponse.render_source_probe.screenshot_used, false);
    assert.equal(finalResponse.render_source_probe.ocr_used, false);
    assert.equal(finalResponse.render_source_probe.ai_used, false);
    assert.equal(harness.storage.local["render_source_probe_session.v1"], undefined);
    assert.equal(harness.storage.session["render_source_probe_session.v1"], undefined);
    return finalResponse;
  }

  await runRenderSourceBackgroundCase(renderSourceSummary({
    same_origin_response_count: 2,
    json_parse_success_count: 1,
    candidate_structure_match_count: 1,
    semantic_category_hits: {
      IDENTITY_LIKE: 1,
      WORK_EXPERIENCE_LIKE: 1,
      PROJECT_EXPERIENCE_LIKE: 0,
      EDUCATION_LIKE: 1,
      JOB_EXPECTATION_LIKE: 1,
      DESCRIPTION_LIKE: 0,
    },
    highest_anonymous_structure_score: 82,
  }), "STRUCTURED_RESPONSE_FOUND");
  await runRenderSourceBackgroundCase(renderSourceSummary({
    canvas_2d_text_call_count: 4,
    fill_text_call_count: 4,
    chinese_text_call_count: 4,
    total_text_character_count_bucket: "21_80",
    fixed_section_heading_hits: {
      BASIC_INFO: 0,
      JOB_EXPECTATION: 0,
      PERSONAL_DESCRIPTION: 0,
      WORK_EXPERIENCE: 1,
      PROJECT_EXPERIENCE: 0,
      EDUCATION_EXPERIENCE: 0,
    },
  }), "CANVAS_TEXT_FOUND");
  await runRenderSourceBackgroundCase(renderSourceSummary({
    same_origin_response_count: 2,
    json_parse_success_count: 1,
    candidate_structure_match_count: 1,
    canvas_2d_text_call_count: 4,
    fill_text_call_count: 4,
    chinese_text_call_count: 4,
    fixed_section_heading_hits: {
      BASIC_INFO: 0,
      JOB_EXPECTATION: 1,
      PERSONAL_DESCRIPTION: 0,
      WORK_EXPERIENCE: 0,
      PROJECT_EXPERIENCE: 0,
      EDUCATION_EXPERIENCE: 0,
    },
  }), "STRUCTURED_RESPONSE_AND_CANVAS_TEXT_FOUND");
  await runRenderSourceBackgroundCase(null, "NO_READABLE_TEXT_SOURCE_FOUND");
  await runRenderSourceBackgroundCase(renderSourceSummary({ invalid_message_count: 1 }), "PROBE_FAILED", false);

  const renderClearHarness = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [{ ok: true }, { ok: true }],
  });
  const renderClearArm = await sendBackgroundMessage(renderClearHarness.listeners.message[0], protocol.makeMessage("ARM_RENDER_SOURCE_PROBE", "side_panel"));
  assert.equal(renderClearArm.ok, true);
  const renderClearResponse = await sendBackgroundMessage(renderClearHarness.listeners.message[0], protocol.makeMessage("CLEAR_RENDER_SOURCE_PROBE", "side_panel"));
  assert.equal(renderClearResponse.ok, true);
  assert.equal(renderClearResponse.render_source_probe.status, "IDLE");

  let releaseRenderArm;
  const renderPanel = await renderSidePanelCandidateFixture({
    runtimeMessages: [
      sidePanelStatusPayload(),
      () => new Promise((resolve) => { releaseRenderArm = resolve; }),
      sidePanelStatusPayload({ renderSourceProbe: { status: "OBSERVING", session_id: "rsp-panel" } }),
    ],
  });
  const armClick = renderPanel.armRenderSourceProbe.click();
  assert(armClick && typeof armClick.then === "function");
  assert(renderPanel.renderSourceProbeStatus.textContent.includes("正在启动"));
  assert.equal(renderPanel.armRenderSourceProbe.disabled, true);
  releaseRenderArm({ ok: true, render_source_probe: renderSourceProbeStatusPayload({ status: "OBSERVING", session_id: "rsp-panel" }) });
  await armClick;
  assert(renderPanel.renderSourceProbeStatus.textContent.includes("监听已启动"));
  assert.equal(renderPanel.finalizeRenderSourceProbe.disabled, false);
  assert.deepEqual(renderPanel._sentMessages.map((item) => item.type), ["GET_STATUS", "ARM_RENDER_SOURCE_PROBE", "GET_STATUS"]);

  let releaseRenderFinalize;
  const finalizePanel = await renderSidePanelCandidateFixture({
    statusPayload: sidePanelStatusPayload({ renderSourceProbe: { status: "OBSERVING", session_id: "rsp-panel" } }),
    runtimeMessages: [
      sidePanelStatusPayload({ renderSourceProbe: { status: "OBSERVING", session_id: "rsp-panel" } }),
      () => new Promise((resolve) => { releaseRenderFinalize = resolve; }),
      sidePanelStatusPayload({ renderSourceProbe: { status: "RESULT_READY", conclusion: "STRUCTURED_RESPONSE_FOUND", summary: { same_origin_response_count: 1, json_parse_success_count: 1, candidate_structure_match_count: 1 } } }),
    ],
  });
  const finalizeClick = finalizePanel.finalizeRenderSourceProbe.click();
  assert(finalizeClick && typeof finalizeClick.then === "function");
  assert(finalizePanel.renderSourceProbeStatus.textContent.includes("正在结束验证"));
  releaseRenderFinalize({
    ok: true,
    render_source_probe: renderSourceProbeStatusPayload({
      status: "RESULT_READY",
      conclusion: "STRUCTURED_RESPONSE_FOUND",
      summary: { same_origin_response_count: 1, json_parse_success_count: 1, candidate_structure_match_count: 1 },
    }),
  });
  await finalizeClick;
  assert(finalizePanel.renderSourceConclusion.textContent.includes("STRUCTURED_RESPONSE_FOUND"));
  assert(finalizePanel.previewBox.textContent.includes("未使用截图、OCR、AI"));
  assert(!JSON.stringify(finalizePanel._sentMessages).includes("data:image"));

  const migrated = settings.migrateSettings({
    schema_version: settings.SCHEMA_VERSION,
    panel_url: "ignored legacy",
    csrf_token: "ignored legacy",
    job_profile: { job_key: "job-1", title: "Backend" },
  });
  assert.equal(migrated.ok, true);
  assert.deepEqual(migrated.migrated_legacy_fields.sort(), ["csrf_token", "panel_url"]);
  assert(!Object.prototype.hasOwnProperty.call(migrated.settings, "panel_url"));

  const badUnknown = settings.validateSettings({
    schema_version: settings.SCHEMA_VERSION,
    job_profile: { job_key: "job-1", unexpected: true },
  });
  assert.equal(badUnknown.ok, false);
  assert(badUnknown.errors.some((item) => item.includes("unknown job_profile field")));

  const badEnums = settings.validateSettings({
    schema_version: settings.SCHEMA_VERSION,
    automation_preferences: { mode: "real_send", allow_real_greeting: true },
    ai_connection: { state: "real-provider" },
    screening_policy: { age_screening_enabled: true },
  });
  assert.equal(badEnums.ok, false);
  assert(badEnums.errors.includes("allow_real_greeting is not authorized before M2-B"));
  assert(badEnums.errors.includes("age_screening_enabled is frozen and must remain false"));

  const normalized = settings.normalizeSettings({
    schema_version: settings.SCHEMA_VERSION,
    job_profile: { must_have: Array.from({ length: 40 }, (_, index) => `skill-${index}`) },
  });
  assert.equal(normalized.job_profile.must_have.length, 20);

  const state = runtime.defaultRuntimeState();
  assert.equal(state.stage_status, "M2_A2_CURRENT_VISIBLE_CANDIDATE_LIST_READY");
  assert.equal(state.calibration_status.selector_status, "CALIBRATION_EVIDENCE_INSUFFICIENT");
  assert.equal(state.calibration_status.next_required_status, "WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST");
  assert.equal(state.calibration_status.list_extraction_mode, "COUNT_ONLY");
  assert.equal(state.calibration_status.field_evidence_status, "NOT_REQUIRED_FOR_CANDIDATE_LIST");
  assert.equal(state.calibration_status.valid_count_only_sample_count, 0);
  assert.equal(state.screening_engine.state, "NOT_MIGRATED");
  assert.equal(state.screening_engine.reason, "SCREENING_ENGINE_NOT_MIGRATED");
  assert.equal(state.permissions.real_greeting_allowed, false);

  const logs = Array.from({ length: 130 }, (_, index) => audit.appendLog([], "info", `event-${index}`, "phone 13800000000 token=abc")[0])
    .reduce((items, item) => audit.appendLog(items, "info", item.event, item.message), []);
  assert(logs.length <= audit.MAX_LOGS);
  assert(!JSON.stringify(logs).includes("13800000000"));
  assert(!JSON.stringify(logs).includes("token=abc"));

  assert.equal(tabs.isAllowedBossUrl("https://www.zhipin.com/"), true);
  assert.equal(tabs.isAllowedBossUrl("https://www.zhipin.com/web/geek/recommend"), true);
  assert.equal(tabs.isAllowedBossUrl("javascript:alert(1)"), false);
  assert.equal(tabs.isAllowedBossUrl("data:text/plain,hello"), false);
  assert.equal(tabs.isAllowedBossUrl("file:///tmp/a"), false);
  assert.equal(tabs.isAllowedBossUrl("https://evil.example/"), false);

  const calls = [];
  const mockChromeReuse = {
    tabs: {
      async query() {
        calls.push("query");
        return [
          { id: 9, windowId: 1, url: "https://www.zhipin.com/other", title: "later" },
          { id: 2, windowId: 1, url: "https://www.zhipin.com/", title: "first" },
        ];
      },
      async update(id, options) {
        calls.push(`update:${id}:${options.active}`);
        return { id, windowId: 1, url: "https://www.zhipin.com/", title: "first" };
      },
      async create() {
        throw new Error("must not create duplicate");
      },
    },
    windows: { async update() {} },
  };
  const reused = await tabs.openOrReuseBossTab(mockChromeReuse);
  assert.equal(reused.action, "reused");
  assert.equal(reused.tab.tab_id, 2);
  assert.deepEqual(calls.slice(0, 2), ["query", "update:2:true"]);

  const mockChromeCreate = {
    tabs: {
      async query() { return []; },
      async update() { throw new Error("must not update missing tab"); },
      async create(options) {
        assert.equal(options.url, tabs.DEFAULT_BOSS_URL);
        return { id: 7, windowId: 3, url: options.url, title: "BOSS" };
      },
    },
  };
  const created = await tabs.openOrReuseBossTab(mockChromeCreate);
  assert.equal(created.action, "created");
  assert.equal(created.scanned, false);

  assert.equal(protocol.validateMessage(protocol.makeMessage("GET_STATUS", "side_panel")).ok, true);
  assert.equal(protocol.validateMessage(protocol.makeMessage("READINESS_PROBE", "background")).ok, true);
  assert.equal(protocol.validateMessage({ schema_version: "bad", type: "GET_STATUS", sender: "side_panel" }).ok, false);
  assert.equal(protocol.validateMessage(protocol.makeMessage("GET_STATUS", "unknown")).ok, false);

  assert.equal(adapter.currentStatus().state, "NOT_MIGRATED");
  assert.equal(adapter.startAutoScreening().ok, false);
  assert.equal(adapter.canProduceGreetingReadyState(), false);

  assert.equal(uiText.statusLabel("WAITING_FOR_CALIBRATION"), "等待校准");
  assert.equal(uiText.statusLabel("WAITING_FOR_MANUAL_CALIBRATION_EXPORT"), "等待人工导出校准报告");
  assert.equal(uiText.statusLabel("WAITING_FOR_FIRST_POST_FIX_COUNT_ONLY_MANUAL_CALIBRATION_EXPORT"), "等待第一份修复后 COUNT_ONLY 人工校准报告");
  assert.equal(uiText.statusLabel("WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST"), "等待当前可见候选人列表手动复验");
  assert.equal(uiText.statusLabel("WAITING_FOR_CANDIDATE_DETAIL_ROOT_FIELD_MANUAL_RETEST"), "等待候选人详情根与字段手动复验");
  assert.equal(uiText.statusLabel("WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_MANUAL_RETEST"), "等待候选人详情浮窗手动复验");
  assert.equal(uiText.statusLabel("WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_PAIRED_MANUAL_CAPTURE"), "等待候选人详情浮窗成对结构采样");
  assert.equal(uiText.statusLabel("WAITING_FOR_LIST_HARD_NEGATIVE_FIELD_TRACE_PAIRED_MANUAL_RETEST"), "等待列表 hard-negative 与字段 trace 修复后的成对复验");
  assert.equal(uiText.statusLabel(DETAIL_NEXT_REQUIRED_STATUS), "等待候选人详情 layout shadow 成对复验");
  assert.equal(uiText.statusLabel("WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS"), "等待更多人工校准报告");
  assert.equal(uiText.statusLabel("M2_A2_COUNT_ONLY_LIST_ITEM_BOUNDARY_FIX_READY"), "COUNT_ONLY 列表项边界修复已就绪");
  assert.equal(uiText.statusLabel("M2_A2_CURRENT_VISIBLE_CANDIDATE_LIST_READY"), "当前可见候选人列表校准已就绪");
  assert.equal(uiText.statusLabel("M2_A2_CANDIDATE_DETAIL_ROOT_FIELD_PROBE_READY"), "候选人详情根与字段探针已就绪");
  assert.equal(uiText.statusLabel("M2_A2_CANDIDATE_DETAIL_OVERLAY_SCOPE_GUARD_READY"), "候选人详情浮窗作用域防护已就绪");
  assert.equal(uiText.statusLabel("M2_A2_CANDIDATE_DETAIL_OVERLAY_PAIRED_DELTA_PROBE_READY"), "候选人详情浮窗成对差分探针已就绪");
  assert.equal(uiText.statusLabel("M2_A2_LIST_HARD_NEGATIVE_FIELD_TRACE_STATE_FIX_READY"), "列表详情误判防护、字段 trace 与成对状态修复已就绪");
  assert.equal(uiText.statusLabel(DETAIL_PHASE_STATUS), "字段 detector 账本、计数语义与 layout shadow 诊断已就绪");
  assert.equal(uiText.statusLabel("CALIBRATION_EVIDENCE_INSUFFICIENT"), "校准证据不足");
  assert.equal(uiText.statusLabel("COUNT_ONLY"), "仅统计候选人卡片");
  assert.equal(uiText.statusLabel("NOT_REQUIRED_FOR_CANDIDATE_LIST"), "列表页无需提取详情字段");
  assert.equal(uiText.statusLabel("UNKNOWN"), "待确认");
  assert.equal(uiText.statusLabel("PASS"), "通过");
  assert.equal(uiText.statusLabel("FAIL"), "未通过");
  assert.equal(uiText.statusLabel("DUPLICATE_SAMPLE"), "重复样本，未计入");
  assert.equal(uiText.statusLabel("SCREENING_ENGINE_NOT_MIGRATED"), "筛选引擎尚未迁移");
  assert.equal(uiText.statusLabel("candidate_list"), "候选人列表");
  assert.equal(uiText.statusLabel("NOT_ALLOWED"), "不允许");
  assert.equal(uiText.statusLabel("READY"), "已就绪");
  assert.equal(uiText.statusLabel("LOCKED"), "已锁定");
  assert.equal(uiText.statusLabel("PASS", "privacy"), "隐私检查通过");
  assert.equal(uiText.evidenceLabel("UNKNOWN", "card_boundary"), "待确认：候选人卡片定位证据还不够");
  assert.equal(uiText.evidenceLabel("CANDIDATE_CARD_BOUNDARY_INVALID", "card_boundary"), "未确认：候选人卡片边界无效，本次不能计入校准");
  assert.equal(uiText.evidenceLabel("UNKNOWN", "greeting_control"), "待确认：按钮定位证据还不够，当前不可操作");
  assert.equal(uiText.evidenceLabel("CANDIDATE_CARD_BOUNDARY_INVALID", "greeting_control"), "候选人卡片边界未确认，不能确认打招呼按钮");
  assert.equal(uiText.evidenceLabel("LIST_COUNT_ONLY_CALIBRATION_COMPLETE", "card_boundary"), "列表 COUNT_ONLY 证据已闭合；真实 selector 仍未冻结，下一步转入候选人详情页只读校准");
  assert.equal(uiText.evidenceLabel("UNKNOWN", "page_classifier"), "待确认：页面类型识别证据还不够");
  assert.equal(uiText.evidenceLabel("NOT_REQUIRED_FOR_CANDIDATE_LIST", "field_evidence"), "列表页无需提取候选人详情字段");
  assert.equal(uiText.evidenceLabel("DETAIL_FIELD_EVIDENCE_INSUFFICIENT", "field_evidence"), "详情页只记录字段结构形状，真实字段 selector 仍未冻结");
  assert.equal(uiText.evidenceLabel("DETAIL_ROOT_AMBIGUOUS"), "候选人详情根节点不唯一");
  assert.equal(uiText.listExtractionModeLabel("COUNT_ONLY"), "仅统计候选人卡片");
  assert.equal(uiText.cardBoundaryStatus("INVALID"), "未确认");
  assert.equal(uiText.visibleCardCount("UNKNOWN", "INVALID"), "未知");
  assert(uiText.legacySampleWarning({ invalidated_algorithm_sample_count: 1 }).includes("旧版卡片边界算法"));
  assert.deepEqual(uiText.unknownFieldLabels([
    "real_candidate_card_selector",
    "real_platform_id_attribute",
    "real_greeting_control_selector",
    "real_field_selectors",
    "real_page_kind_classifier",
  ]), [
    "候选人卡片定位规则",
    "候选人平台标识（列表页不采集）",
    "打招呼按钮定位规则",
    "候选人详情字段定位规则（列表页无需提取）",
    "页面类型识别规则",
  ]);
  assert.equal(uiText.statusLabel("UNRECOGNIZED_NEW_STATE"), uiText.SAFE_FALLBACK);
  assert.equal(uiText.sampleProgress({ independent_sample_count: 0 }).title, "尚未采集校准样本");
  assert.equal(uiText.sampleProgress({ valid_count_only_sample_count: 0 }).description, "请停留在当前岗位任意可见候选人列表，选择“当前岗位－候选人列表”后执行一次只读 COUNT_ONLY 扫描。");
  assert.equal(uiText.sampleProgress({
    report_available: true,
    latest_scan_counted: false,
    latest_not_counted_reason: "candidate_card_boundary_not_valid",
  }).description, "候选人卡片边界未确认。请重新加载扩展后在当前可见候选人列表重新采集。");
  assert.equal(uiText.sampleProgress({ valid_count_only_sample_count: 2 }).title, "已记录 2 个 COUNT_ONLY 有效样本");
  assert.equal(uiText.sampleProgress({
    valid_count_only_sample_count: 2,
    list_calibration_status: "COMPLETE",
    valid_candidate_detail_sample_count: 0,
  }).title, "候选人列表 COUNT_ONLY 校准已闭合。");
  assert.equal(uiText.sampleProgress({
    valid_count_only_sample_count: 2,
    list_calibration_status: "COMPLETE",
    detail_observation_sample_count: 1,
    detail_root_qualified_sample_count: 0,
    detail_field_qualified_sample_count: 0,
  }).description, "唯一详情根合格 0 个，字段结构合格 0 个；真实 selector 仍未冻结，不能用于自动操作。");
  assert.equal(uiText.nextSuggestedScene("CURRENT_VISIBLE_CANDIDATE_DETAIL"), "打开候选人详情页后采集一份只读详情样本");
  assert.equal(uiText.stageSubtitle({}, { next_required_status: "WAITING_FOR_CANDIDATE_DETAIL_MANUAL_CALIBRATION" }), "候选人列表 COUNT_ONLY 已闭合，等待候选人详情页只读校准");
  assert.equal(uiText.stageSubtitle({}, { next_required_status: "WAITING_FOR_CANDIDATE_DETAIL_ROOT_FIELD_MANUAL_RETEST" }), "候选人详情观察样本已记录，等待详情根唯一化和字段结构复验");
  assert.equal(uiText.stageSubtitle({}, { next_required_status: "WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_MANUAL_RETEST" }), "列表 COUNT_ONLY 已闭合，等待重新采集一份候选人详情浮窗只读样本");
  assert.equal(uiText.stageSubtitle({}, { next_required_status: "WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_PAIRED_MANUAL_CAPTURE" }), "列表 COUNT_ONLY 已闭合，等待一次点击前后成对结构校准；扩展不会自动点击。");
  assert.equal(uiText.stageSubtitle({}, { next_required_status: "WAITING_FOR_LIST_HARD_NEGATIVE_FIELD_TRACE_PAIRED_MANUAL_RETEST" }), "列表详情误判防护、字段过滤审计和成对状态持久化已完成离线修复；等待一次点击前后成对复验。");
  assert.equal(uiText.stageSubtitle({}, { next_required_status: DETAIL_NEXT_REQUIRED_STATUS }), "detector 账本和计数语义已修复，等待一次点击前后成对 layout shadow 复验；本次诊断仍不计入 selector 证据。");
  assert.equal(uiText.sampleProgress({ independent_sample_count: 2 }, { lastScanDuplicate: true }).title, "本次扫描与已有样本重复，因此未增加独立样本数。");
  assert.equal(uiText.screeningStatus({ state: "NOT_MIGRATED", reason: "SCREENING_ENGINE_NOT_MIGRATED" }), "尚未迁移，自动筛选暂不可用");
  assert.equal(uiText.automationPermission(false), "自动化已锁定");
  assert.equal(uiText.greetingPermission(false), "不允许");
  assert(!uiText.operationSummary("START_AUTO_SCREENING", { ok: false, error_code: "SCREENING_ENGINE_NOT_MIGRATED" }).includes("SCREENING_ENGINE_NOT_MIGRATED"));
  const successAttemptReason = uiText.technicalRows({
    runtime: {
      current_or_last_attempt: {
        status: "SUCCESS",
        reason_code: "",
      },
    },
  }).find((row) => row.label === "当前 attempt 原因");
  assert.equal(successAttemptReason.value, "不适用");
  const failedAttemptReason = uiText.technicalRows({
    runtime: {
      current_or_last_attempt: {
        status: "FAILED",
        reason_code: "MESSAGE_TIMEOUT",
      },
    },
  }).find((row) => row.label === "当前 attempt 原因");
  assert.equal(failedAttemptReason.value, "MESSAGE_TIMEOUT");

  const rawPayload = {
    runtime: state,
    last_report_summary: {
      schema_version: "dom_calibration_report.v5",
      selector_status: "CALIBRATION_EVIDENCE_INSUFFICIENT",
      evidence_status: "CALIBRATION_EVIDENCE_INSUFFICIENT",
      next_required_status: "WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST",
      list_extraction_mode: "COUNT_ONLY",
      field_evidence_status: "NOT_REQUIRED_FOR_CANDIDATE_LIST",
      valid_count_only_sample_count: 0,
      current_attempt_counted: false,
      current_paired_diagnostic_counted: false,
      latest_authoritative_detail_scan_counted: true,
      field_trace_detector_trace_version: "candidate-detail-structural-detector-trace-v2",
      field_trace_detector_type_count: 3,
      field_trace_detector_attempt_total: 183,
      field_trace_detector_invariant_status: "OK",
      field_trace_detector_failure_reasons: [],
      layout_shadow_version: "candidate-detail-layout-shadow-detector-v1",
      layout_shadow_status: "RECORDED_NO_RELATION_ACCEPTED",
      layout_shadow_shadow_only: true,
      layout_shadow_latest_scan_counted: false,
      layout_shadow_authoritative_field_pipeline_affected: false,
      layout_shadow_detector_type_count: 3,
      layout_shadow_detector_attempt_total: 183,
      layout_shadow_invariant_status: "OK",
      real_selector_frozen: false,
      list_scope: "CURRENT_VISIBLE_CANDIDATE_LIST",
      counted_list_scopes: ["CURRENT_VISIBLE_CANDIDATE_LIST"],
      unknowns: ["real_candidate_card_selector"],
    },
    calibration_summary: {
      evidence_status: "CALIBRATION_EVIDENCE_INSUFFICIENT",
      list_extraction_mode: "COUNT_ONLY",
      field_evidence_status: "NOT_REQUIRED_FOR_CANDIDATE_LIST",
      valid_count_only_sample_count: 0,
    },
  };
  const beforeUiMapping = JSON.stringify(rawPayload);
  const rows = uiText.technicalRows(rawPayload);
  assert(rows.some((row) => row.value === "M2_A2_CURRENT_VISIBLE_CANDIDATE_LIST_READY"));
  assert(rows.some((row) => row.value === "WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST"));
  assert(rows.some((row) => row.label === "列表 scope" && row.value === "CURRENT_VISIBLE_CANDIDATE_LIST"));
  assert(rows.some((row) => row.value === "COUNT_ONLY"));
  assert(rows.some((row) => row.value === "NOT_REQUIRED_FOR_CANDIDATE_LIST"));
  assert(rows.some((row) => row.value === "false"));
  assert(!rows.some((row) => row.label === "本次详情是否计数"));
  assert(rows.some((row) => row.label === "当前成对诊断是否计数" && row.value === "false"));
  assert(rows.some((row) => row.label === "最近一次权威详情扫描是否计数" && row.value === "true"));
  assert(rows.some((row) => row.label === "field trace detector 尝试总数" && row.value === "183"));
  assert(rows.some((row) => row.label === "layout shadow 是否仅诊断" && row.value === "true"));
  assert(rows.some((row) => row.label === "layout shadow 是否影响权威字段链路" && row.value === "false"));
  uiText.calibrationStatus(rawPayload.last_report_summary, rawPayload.runtime);
  uiText.unknownFieldLabels(rawPayload.last_report_summary.unknowns);
  assert.equal(JSON.stringify(rawPayload), beforeUiMapping);

  const sampleSet = await calibrationEvidence.addReportToSampleSet(null, {
    schema_version: "dom_calibration_report.v1",
    page_origin: "https://www.zhipin.com",
    path_template: "/web/chat/recommend",
    page_kind: "candidate_list",
    candidate_card_count: 1,
    candidate_card_selector_candidates: [{ expression: "dl.menu-geeksearch", match_count: 1, frozen: false }],
    greeting_control: { selector_candidates: [{ expression: "a", match_count: 21, frozen: false }], count: 1 },
    real_selector_frozen: false,
    calibration_evidence_obtained: false,
    privacy_validation_result: { ok: true, blocked_categories: [] },
  });
  assert.equal(sampleSet.ok, true);
  assert.equal(sampleSet.summary.evidence_status, "CALIBRATION_EVIDENCE_INSUFFICIENT");
  assert.equal(sampleSet.summary.next_required_status, "WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST");
  assert.equal(sampleSet.summary.valid_count_only_sample_count, 0);

  const backgroundHarness = loadBackgroundWithChromeMock({
    local: {
      [settings.SCHEMA_VERSION]: {
        schema_version: settings.SCHEMA_VERSION,
        job_profile: { job_key: "legacy-job" },
      },
      "calibration_evidence_samples.v2": {
        schema_version: "dom_calibration_sample_set.v2",
        samples: [{
          sample_id: "stored-old-v3",
          schema_version: "dom_calibration_report.v3",
          scanner_version: "m2a-readonly-scanner-v3",
          counts_for_current_evidence: true,
          report_fingerprint: "abc123",
        }],
        duplicate_sample_count: 0,
      },
    },
  });
  assert.equal(backgroundHarness.listeners.message.length, 1);
  backgroundHarness.listeners.installed.forEach((fn) => fn());
  backgroundHarness.listeners.startup.forEach((fn) => fn());
  await new Promise((resolve) => setTimeout(resolve, 0));
  const statusResponse = await sendBackgroundMessage(backgroundHarness.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(statusResponse.ok, true);
  assert.equal(statusResponse.settings_summary.job_key, "legacy-job");
  assert.equal(statusResponse.runtime.permissions.real_greeting_allowed, false);
  assert.equal(statusResponse.runtime.permissions.automatic_screening_allowed, false);
  assert.equal(statusResponse.last_report_summary.report_available, false);
  assert.equal(statusResponse.last_report_summary.real_selector_frozen, false);
  assert.equal(statusResponse.last_report_summary.visible_candidate_card_count, "UNKNOWN");
  assert.equal(statusResponse.last_report_summary.list_extraction_mode, "COUNT_ONLY");
  assert.equal(statusResponse.last_report_summary.field_evidence_status, "NOT_REQUIRED_FOR_CANDIDATE_LIST");
  assert.equal(statusResponse.last_report_summary.valid_count_only_sample_count, 0);
  assert.equal(statusResponse.calibration_summary.independent_sample_count, 0);
  assert.equal(statusResponse.calibration_summary.valid_count_only_sample_count, 0);
  assert.equal(statusResponse.calibration_summary.list_extraction_mode, "COUNT_ONLY");
  assert.equal(statusResponse.calibration_summary.field_evidence_status, "NOT_REQUIRED_FOR_CANDIDATE_LIST");
  assert.equal(statusResponse.calibration_summary.invalidated_algorithm_sample_count, 1);
  assert.equal(statusResponse.calibration_summary.real_selector_frozen, false);
  assert(!JSON.stringify(statusResponse).includes("ready_to_greet"));

  const successfulReport = syntheticReport({ sampleId: "runtime-success-1", fingerprint: "runtime-success-1" });
  assert.equal(calibrationEvidence.validateCalibrationReportInput(successfulReport).ok, true);
  const readinessThenSuccess = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse({ document_ready_state: "loading", supported_frame_ready: false }),
      readinessResponse(),
      { ok: true, data: successfulReport },
    ],
  });
  const scanResponse = await sendBackgroundMessage(
    readinessThenSuccess.listeners.message[0],
    protocol.makeMessage("READONLY_SCAN", "side_panel", { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST", scan_attempt_id: "scan-runtime-0001" }),
  );
  assert.equal(scanResponse.ok, true);
  assert.equal(readinessThenSuccess.sentMessages.filter((item) => item.message.type === "READONLY_SCAN").length, 1);
  assert.equal(scanResponse.report_summary.scene_tab_activation_probe.probe_status, "OBSERVED");
  assert.equal(scanResponse.report_summary.scene_tab_activation_probe.candidate_count, 2);
  assert.equal(scanResponse.report_summary.scene_tab_activation_probe.active_predicate_match_count, 1);
  assert.equal(scanResponse.report_summary.scene_tab_activation_probe.latest_signal_categories, "child:active_like_class,parent:active_like_class,pseudo:after");
  const probeRows = uiText.technicalRows({ last_report_summary: scanResponse.report_summary });
  assert(probeRows.some((row) => row.label === "激活态探针状态" && row.value === "OBSERVED"));
  assert(probeRows.some((row) => row.label === "最新标签信号类别" && row.value.includes("pseudo:after")));
  assert.equal(readinessThenSuccess.storage.local["calibration_evidence_samples.v4"].summary.valid_count_only_sample_count, 1);
  assert.equal(readinessThenSuccess.storage.local["last_redacted_calibration_report.v5"].next_required_status, "WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST");

  const sameAttemptReplay = await sendBackgroundMessage(
    readinessThenSuccess.listeners.message[0],
    protocol.makeMessage("READONLY_SCAN", "side_panel", { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST", scan_attempt_id: "scan-runtime-0001" }),
  );
  assert.equal(sameAttemptReplay.ok, true);
  assert.equal(readinessThenSuccess.sentMessages.filter((item) => item.message.type === "READONLY_SCAN").length, 1);

  const pairedMissingSupport = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse({ supported_paired_overlay_probe: false }),
    ],
  });
  const missingSupportResponse = await sendBackgroundMessage(
    pairedMissingSupport.listeners.message[0],
    protocol.makeMessage("PAIRED_OVERLAY_BASELINE_CAPTURE", "side_panel", {}),
  );
  assert.equal(missingSupportResponse.ok, false);
  assert.equal(missingSupportResponse.error_code, "PAIRED_OVERLAY_PROBE_NOT_LOADED");
  assert.equal(pairedMissingSupport.sentMessages.filter((item) => item.message.type === "PAIRED_OVERLAY_BASELINE_CAPTURE").length, 0);

  const pairedHarness = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse(),
      ({ message }) => ({
        ok: true,
        data: {
          ok: true,
          pair_id: message.payload.pair_id,
          pair_status: "BASELINE_CAPTURED_WAITING_FOR_USER_OPEN_DETAIL",
          probe_version: "candidate-detail-overlay-paired-delta-probe-v2",
          card_exclusion_gate: "candidate-list-card-hard-exclusion-v1",
          real_selector_frozen: false,
          privacy_validation_result: { ok: true, blocked_categories: [] },
        },
      }),
      ({ message }) => ({
        ok: true,
        data: syntheticPairedReport(message.payload.pair_id),
        candidate_visible_fields: syntheticCandidateVisibleFields(),
        candidate_visible_fields_pipeline: syntheticCandidateVisibleFieldsPipeline(),
      }),
    ],
  });
  const pairedBaselineResponse = await sendBackgroundMessage(
    pairedHarness.listeners.message[0],
    protocol.makeMessage("PAIRED_OVERLAY_BASELINE_CAPTURE", "side_panel", {}),
  );
  assert.equal(pairedBaselineResponse.ok, true);
  assert.equal(pairedBaselineResponse.pair_status, "BASELINE_CAPTURED_WAITING_FOR_USER_OPEN_DETAIL");
  assert.equal(pairedHarness.sentMessages.filter((item) => item.message.type === "PAIRED_OVERLAY_BASELINE_CAPTURE").length, 1);
  const pairedStatus = await sendBackgroundMessage(pairedHarness.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(pairedStatus.paired_overlay_session.pair_status, "BASELINE_CAPTURED_WAITING_FOR_USER_OPEN_DETAIL");
  assert.equal(pairedStatus.paired_overlay_session.tab_bound, true);
  const pairedAfterResponse = await sendBackgroundMessage(
    pairedHarness.listeners.message[0],
    protocol.makeMessage("PAIRED_OVERLAY_AFTER_CAPTURE", "side_panel", { pair_id: pairedBaselineResponse.pair_id }),
  );
  assert.equal(pairedAfterResponse.ok, true);
  assert.equal(pairedAfterResponse.pair_status, "PAIRED_EVIDENCE_READY");
  assert.equal(pairedHarness.sentMessages.filter((item) => item.message.type === "PAIRED_OVERLAY_AFTER_CAPTURE").length, 1);
  assert.equal(pairedHarness.storage.local["calibration_evidence_samples.v4"], undefined);
  assert.equal(pairedHarness.storage.local["last_redacted_calibration_report.v5"].paired_overlay_probe.latest_scan_counted, false);
  assert.equal(pairedHarness.storage.local["last_redacted_calibration_report.v5"].paired_overlay_probe.paired_diagnostic_evidence_obtained, true);
  assert.equal(pairedHarness.storage.local["last_redacted_calibration_report.v5"].paired_overlay_probe.evidence_request.user_action, "NONE");
  assert.equal(pairedHarness.storage.local["last_redacted_calibration_report.v5"].next_required_status, DETAIL_NEXT_REQUIRED_STATUS);
  assert.equal(pairedHarness.storage.local["last_redacted_calibration_report.v5"].real_selector_frozen, false);

  assert.equal(pairedAfterResponse.candidate_visible_fields.fields.display_name.value, "合成候选人乙");
  assert.equal(pairedAfterResponse.candidate_visible_fields_summary.field_count, 13);
  assert.equal(pairedAfterResponse.candidate_visible_fields_pipeline.schema_version, "candidate_visible_fields_pipeline.v2");
  assert.equal(pairedAfterResponse.candidate_visible_fields_pipeline.content_payload_field_count, 13);
  assert.equal(pairedAfterResponse.candidate_visible_fields_pipeline.background_received_field_count, 13);
  assert.equal(pairedAfterResponse.candidate_visible_fields_pipeline.session_saved_field_count, 13);
  assert.equal(pairedAfterResponse.candidate_visible_fields_pipeline.text_exported, false);
  assert.equal(pairedAfterResponse.candidate_visible_fields_pipeline.selector_exported, false);
  assert.equal(pairedAfterResponse.candidate_visible_fields_pipeline.dom_exported, false);
  assert.equal(pairedHarness.storage.session["candidate_visible_fields.v1"], undefined);
  assert.equal(pairedHarness.storage.session["candidate_visible_fields_pipeline.v2"], undefined);
  assert.equal(pairedHarness.storage.local["candidate_visible_fields.v1"], undefined);
  assert.equal(pairedHarness.storage.local["candidate_visible_fields_pipeline.v2"], undefined);
  assert(!JSON.stringify(pairedHarness.storage.local["last_redacted_calibration_report.v5"]).includes("合成候选人乙"));
  assert(JSON.stringify(pairedHarness.storage.local["last_redacted_calibration_report.v5"]).includes("candidate_visible_fields_pipeline"));
  assert.equal(pairedHarness.storage.local["last_redacted_calibration_report.v5"].candidate_visible_fields_pipeline.session_saved_field_count, 13);
  assert(!JSON.stringify(pairedAfterResponse.report).includes("合成候选人乙"));
  assert.equal(pairedHarness.storage.local["paired_diagnostic_state.v1"].historical_paired_diagnostic_evidence_obtained, true);
  assert.equal(pairedHarness.storage.local["paired_diagnostic_state.v1"].current_implementation_manual_retest_completed, false);
  assert.equal(pairedHarness.storage.local["paired_diagnostic_state.v1"].layout_shadow_manual_retest_completed, false);
  const pairedFinishedStatus = await sendBackgroundMessage(pairedHarness.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(pairedFinishedStatus.paired_overlay_session.pair_status, "IDLE");
  assert.equal(pairedFinishedStatus.runtime.stage_status, DETAIL_PHASE_STATUS);
  assert.equal(pairedFinishedStatus.runtime.calibration_status.next_required_status, DETAIL_NEXT_REQUIRED_STATUS);
  assert.equal(pairedFinishedStatus.last_report_summary.next_required_status, DETAIL_NEXT_REQUIRED_STATUS);
  assert.equal(pairedFinishedStatus.last_report_summary.paired_diagnostic_evidence_obtained, true);
  assert.equal(pairedFinishedStatus.last_report_summary.historical_paired_diagnostic_evidence_obtained, true);
  assert.equal(pairedFinishedStatus.last_report_summary.current_implementation_manual_retest_completed, false);
  assert.equal(pairedFinishedStatus.last_report_summary.current_attempt_counted, false);
  assert.equal(pairedFinishedStatus.last_report_summary.current_paired_diagnostic_counted, false);
  assert.equal(pairedFinishedStatus.last_report_summary.layout_shadow_manual_retest_completed, false);
  assert.equal(pairedFinishedStatus.last_report_summary.layout_shadow_latest_scan_counted, false);
  assert.equal(pairedFinishedStatus.last_report_summary.layout_shadow_authoritative_field_pipeline_affected, false);
  assert.equal(pairedFinishedStatus.runtime.calibration_status.historical_paired_diagnostic_evidence_obtained, true);
  assert.equal(pairedFinishedStatus.runtime.calibration_status.current_implementation_manual_retest_completed, false);
  assert.equal(pairedFinishedStatus.runtime.calibration_status.current_paired_diagnostic_counted, false);
  assert.equal(pairedFinishedStatus.last_report_summary.paired_overlay_evidence_request_status, "NOT_REQUIRED_EVIDENCE_ALREADY_CAPTURED");
  assert.equal(pairedFinishedStatus.last_report_summary.paired_overlay_evidence_user_action, "NONE");
  assert.equal(pairedFinishedStatus.last_report_summary.paired_overlay_ledger_invariant_status, "OK");
  assert.equal(pairedFinishedStatus.last_report_summary.paired_overlay_root_actual_input_count, 0);
  assert.equal(pairedFinishedStatus.last_report_summary.paired_overlay_dependency_status, "NO_CIRCULAR_DEPENDENCY");
  assert(!JSON.stringify(pairedFinishedStatus).includes("ready_to_greet"));

  assert.equal(pairedFinishedStatus.candidate_visible_fields.fields.display_name.value, "合成候选人乙");
  assert.equal(pairedFinishedStatus.candidate_visible_fields_summary.storage_scope, "side_panel_memory");
  assert.equal(pairedFinishedStatus.candidate_visible_fields_summary.exported_in_redacted_report, false);
  assert.equal(pairedFinishedStatus.candidate_visible_fields_pipeline.status_returned_field_count, 13);
  assert.equal(pairedFinishedStatus.candidate_visible_fields_pipeline.session_saved_field_count, 13);
  assert.equal(pairedFinishedStatus.candidate_visible_fields_pipeline.section_count, 5);
  assert.equal(pairedFinishedStatus.candidate_visible_fields_pipeline.heading_probe_candidate_count, 6);
  assert.equal(pairedFinishedStatus.candidate_visible_fields_pipeline.recognized_heading_count, 4);
  assert.equal(pairedFinishedStatus.candidate_visible_fields_pipeline.recognized_job_expectation_heading_count, 1);
  assert.equal(pairedFinishedStatus.candidate_visible_fields_pipeline.recognized_work_experience_heading_count, 1);
  assert.equal(pairedFinishedStatus.candidate_visible_fields_pipeline.recognized_education_experience_heading_count, 1);
  assert.equal(pairedFinishedStatus.candidate_visible_fields_pipeline.section_boundary_local_wrapper_count, 4);
  assert.equal(pairedFinishedStatus.candidate_visible_fields_pipeline.section_boundary_dom_interval_count, 0);
  assert.equal(pairedFinishedStatus.candidate_visible_fields_pipeline.section_discovery_failed_reason, "");
  assert.equal(pairedFinishedStatus.candidate_visible_fields_pipeline.job_expectation_candidate_count, 4);
  assert.equal(pairedFinishedStatus.candidate_visible_fields_pipeline.field_shape_rejected_count, 1);
  const candidatePipelineRows = uiText.technicalRows(pairedFinishedStatus);
  assert(candidatePipelineRows.some((row) => row.label === "候选字段状态返回数" && row.value === "13"));
  assert(candidatePipelineRows.some((row) => row.label === "候选字段内存保存数" && row.value === "13"));
  assert(candidatePipelineRows.some((row) => row.label === "候选字段 section 数" && row.value === "5"));
  assert(candidatePipelineRows.some((row) => row.label === "候选字段标题探针候选数" && row.value === "6"));
  assert(candidatePipelineRows.some((row) => row.label === "候选字段已识别标题数" && row.value === "4"));
  assert(candidatePipelineRows.some((row) => row.label === "候选字段局部边界数" && row.value === "4"));
  assert(candidatePipelineRows.some((row) => row.label === "候选字段顺序边界数" && row.value === "0"));
  assert(candidatePipelineRows.some((row) => row.label === "候选字段形状拒绝数" && row.value === "1"));
  const pairedExport = await sendBackgroundMessage(pairedHarness.listeners.message[0], protocol.makeMessage("EXPORT_REDACTED_JSON", "side_panel"));
  assert.equal(pairedExport.ok, true);
  assert(!pairedExport.json.includes("合成候选人乙"));
  assert(!pairedExport.json.includes("负责合成业务系统建设"));
  assert(pairedExport.json.includes("candidate_visible_fields_pipeline"));
  assert(!pairedExport.json.includes("合成候选人乙"));
  assert.equal(JSON.parse(pairedExport.json).candidate_visible_fields_pipeline.session_saved_field_count, 13);
  const diagnosticGateReport = syntheticPairedReport("pair-diagnostic-ready", { currentImplementationRetest: true });
  diagnosticGateReport.candidate_visible_fields_pipeline = syntheticCandidateVisibleFieldsPipeline();
  const diagnosticHarness = loadBackgroundWithChromeMock({
    local: {
      "last_redacted_calibration_report.v5": diagnosticGateReport,
      "paired_diagnostic_state.v1": {
        schema_version: "paired_diagnostic_state.v1",
        paired_diagnostic_evidence_obtained: true,
        historical_paired_diagnostic_evidence_obtained: true,
        current_implementation_manual_retest_completed: true,
        layout_shadow_manual_retest_completed: false,
      },
      "calibration_evidence_samples.v4": pairedHarness.storage.local["calibration_evidence_samples.v4"],
    },
    session: {
      "candidate_visible_fields_pipeline.v2": syntheticCandidateVisibleFieldsPipeline(),
    },
  }, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse(),
      ({ message }) => {
        assert.equal(message.type, "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE");
        return { ok: true, data: syntheticDomStructureDiagnostic() };
      },
    ],
  });
  const diagnosticStatusBefore = await sendBackgroundMessage(diagnosticHarness.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(diagnosticStatusBefore.redacted_dom_structure_diagnostic.consumed, false);
  const diagnosticExport = await sendBackgroundMessage(diagnosticHarness.listeners.message[0], protocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE", "side_panel"));
  assert.equal(diagnosticExport.ok, true);
  assert.equal(diagnosticExport.filename, "dom_structure_diagnostic.v1.json");
  assert.equal(JSON.parse(diagnosticExport.json).schema_version, "dom_structure_diagnostic.v1");
  assert.equal(JSON.parse(diagnosticExport.json).counts_for_evidence, false);
  assert.equal(diagnosticHarness.storage.local["redacted_dom_structure_diagnostic_v1_consumed"], true);
  assert.equal(diagnosticHarness.storage.local["dom_structure_diagnostic.v1"], undefined);
  assert.equal(diagnosticHarness.storage.session["dom_structure_diagnostic.v1"], undefined);
  assert(!JSON.stringify(diagnosticHarness.storage.local).includes('"nodes"'));
  assert.equal(diagnosticHarness.sentMessages.filter((item) => item.message.type === "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE").length, 1);
  assert.equal(diagnosticHarness.queryCalls.filter((query) => query.active === true && query.currentWindow === true).length, 3);
  assert.equal(diagnosticHarness.queryCalls.filter((query) => Object.prototype.hasOwnProperty.call(query, "url")).length, 0);
  assert.equal(diagnosticHarness.storage.local["last_redacted_calibration_report.v5"].real_selector_frozen, false);
  assert.equal(diagnosticHarness.storage.local["calibration_evidence_samples.v4"], undefined);
  const diagnosticSecondExport = await sendBackgroundMessage(diagnosticHarness.listeners.message[0], protocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE", "side_panel"));
  assert.equal(diagnosticSecondExport.ok, false);
  assert.equal(diagnosticSecondExport.error_code, "DIAGNOSTIC_ALREADY_CONSUMED");
  assert.equal(diagnosticHarness.sentMessages.filter((item) => item.message.type === "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE").length, 1);
  const diagnosticStatusAfter = await sendBackgroundMessage(diagnosticHarness.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(diagnosticStatusAfter.redacted_dom_structure_diagnostic.consumed, true);
  assert(!JSON.stringify(diagnosticStatusAfter).includes("ready_to_greet"));

  const diagnosticFailureHarness = loadBackgroundWithChromeMock({
    local: { "last_redacted_calibration_report.v5": diagnosticGateReport },
    session: { "candidate_visible_fields_pipeline.v2": syntheticCandidateVisibleFieldsPipeline() },
  }, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [readinessResponse(), { ok: false, error_code: "DETAIL_ROOT_NOT_VISIBLE" }],
  });
  const diagnosticFailure = await sendBackgroundMessage(diagnosticFailureHarness.listeners.message[0], protocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE", "side_panel"));
  assert.equal(diagnosticFailure.ok, false);
  assert.equal(diagnosticFailure.error_code, "DETAIL_ROOT_NOT_VISIBLE");
  assert.equal(diagnosticFailureHarness.storage.local["redacted_dom_structure_diagnostic_v1_consumed"], undefined);

  const diagnosticV2Harness = loadBackgroundWithChromeMock({
    local: {
      "last_redacted_calibration_report.v5": diagnosticGateReport,
      "redacted_dom_structure_diagnostic_v1_consumed": true,
    },
    session: {
      "candidate_visible_fields_pipeline.v2": syntheticCandidateVisibleFieldsPipeline(),
    },
  }, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse(),
      ({ message }) => {
        assert.equal(message.type, "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2");
        assert.equal(message.payload.diagnostic_schema_version, "dom_structure_diagnostic.v2");
        return { ok: true, data: syntheticDomStructureDiagnosticV2() };
      },
    ],
  });
  const diagnosticV2StatusBefore = await sendBackgroundMessage(diagnosticV2Harness.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(diagnosticV2StatusBefore.redacted_dom_structure_diagnostic.consumed, true);
  assert.equal(diagnosticV2StatusBefore.redacted_dom_structure_diagnostic_v2.consumed, false);
  const diagnosticV2Export = await sendBackgroundMessage(diagnosticV2Harness.listeners.message[0], protocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2", "side_panel"));
  assert.equal(diagnosticV2Export.ok, true);
  assert.equal(diagnosticV2Export.filename, "dom_structure_diagnostic.v2.json");
  assert.equal(JSON.parse(diagnosticV2Export.json).schema_version, "dom_structure_diagnostic.v2");
  assert.equal(JSON.parse(diagnosticV2Export.json).counts_for_evidence, false);
  assert.equal(diagnosticV2Harness.storage.local["redacted_dom_structure_diagnostic_v1_consumed"], true);
  assert.equal(diagnosticV2Harness.storage.local["redacted_dom_structure_diagnostic_v2_consumed"], true);
  assert.equal(diagnosticV2Harness.storage.local["dom_structure_diagnostic.v2"], undefined);
  assert.equal(diagnosticV2Harness.storage.session["dom_structure_diagnostic.v2"], undefined);
  assert(!JSON.stringify(diagnosticV2Harness.storage.local).includes('"nodes"'));
  assert.equal(diagnosticV2Harness.sentMessages.filter((item) => item.message.type === "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2").length, 1);
  assert.equal(diagnosticV2Harness.storage.local["last_redacted_calibration_report.v5"].real_selector_frozen, false);
  assert.equal(diagnosticV2Harness.storage.local["calibration_evidence_samples.v4"], undefined);
  const diagnosticV2SecondExport = await sendBackgroundMessage(diagnosticV2Harness.listeners.message[0], protocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2", "side_panel"));
  assert.equal(diagnosticV2SecondExport.ok, false);
  assert.equal(diagnosticV2SecondExport.error_code, "V2_DIAGNOSTIC_ALREADY_CONSUMED");
  assert.equal(diagnosticV2Harness.sentMessages.filter((item) => item.message.type === "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2").length, 1);
  const diagnosticV2StatusAfter = await sendBackgroundMessage(diagnosticV2Harness.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(diagnosticV2StatusAfter.redacted_dom_structure_diagnostic_v2.consumed, true);
  assert(!JSON.stringify(diagnosticV2StatusAfter).includes("ready_to_greet"));

  const diagnosticV2FailureHarness = loadBackgroundWithChromeMock({
    local: {
      "last_redacted_calibration_report.v5": diagnosticGateReport,
      "redacted_dom_structure_diagnostic_v1_consumed": true,
    },
    session: { "candidate_visible_fields_pipeline.v2": syntheticCandidateVisibleFieldsPipeline() },
  }, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [readinessResponse(), {
      ok: false,
      error_code: "V2_EXPANDED_SCOPE_NOT_FOUND",
      data: { nodes: [{ raw_text: "token=secret" }] },
      error: "token=secret",
    }],
  });
  const diagnosticV2Failure = await sendBackgroundMessage(diagnosticV2FailureHarness.listeners.message[0], protocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2", "side_panel"));
  assert.equal(diagnosticV2Failure.ok, false);
  assert.equal(diagnosticV2Failure.error_code, "V2_EXPANDED_SCOPE_NOT_FOUND");
  assert.equal(Object.prototype.hasOwnProperty.call(diagnosticV2Failure, "response"), false);
  assert(!JSON.stringify(diagnosticV2Failure).includes("token=secret"));
  assert.equal(diagnosticV2FailureHarness.storage.local["redacted_dom_structure_diagnostic_v1_consumed"], true);
  assert.equal(diagnosticV2FailureHarness.storage.local["redacted_dom_structure_diagnostic_v2_consumed"], undefined);

  let releaseV2Readiness;
  const deferredV2Readiness = new Promise((resolve) => { releaseV2Readiness = resolve; });
  const diagnosticV2ConcurrentHarness = loadBackgroundWithChromeMock({
    local: {
      "last_redacted_calibration_report.v5": diagnosticGateReport,
      "redacted_dom_structure_diagnostic_v1_consumed": true,
    },
    session: { "candidate_visible_fields_pipeline.v2": syntheticCandidateVisibleFieldsPipeline() },
  }, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      deferredV2Readiness,
      ({ message }) => {
        assert.equal(message.type, "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2");
        return { ok: true, data: syntheticDomStructureDiagnosticV2() };
      },
    ],
  });
  const firstV2InFlight = sendBackgroundMessage(diagnosticV2ConcurrentHarness.listeners.message[0], protocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2", "side_panel"));
  const secondV2DuringInFlight = await sendBackgroundMessage(diagnosticV2ConcurrentHarness.listeners.message[0], protocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2", "side_panel"));
  assert.equal(secondV2DuringInFlight.ok, false);
  assert.equal(secondV2DuringInFlight.error_code, "V2_DIAGNOSTIC_REQUEST_IN_PROGRESS");
  assert.equal(diagnosticV2ConcurrentHarness.sentMessages.filter((item) => item.message.type === "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2").length, 0);
  releaseV2Readiness(readinessResponse());
  const firstV2Completed = await firstV2InFlight;
  assert.equal(firstV2Completed.ok, true);
  assert.equal(diagnosticV2ConcurrentHarness.sentMessages.filter((item) => item.message.type === "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2").length, 1);
  assert.equal(diagnosticV2ConcurrentHarness.storage.local["redacted_dom_structure_diagnostic_v2_consumed"], true);

  const diagnosticV2MissingReadiness = loadBackgroundWithChromeMock({
    local: { "last_redacted_calibration_report.v5": diagnosticGateReport },
    session: { "candidate_visible_fields_pipeline.v2": syntheticCandidateVisibleFieldsPipeline() },
  }, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [readinessResponse({ supported_redacted_dom_structure_diagnostic_v2: false })],
  });
  const missingV2Readiness = await sendBackgroundMessage(diagnosticV2MissingReadiness.listeners.message[0], protocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2", "side_panel"));
  assert.equal(missingV2Readiness.ok, false);
  assert.equal(missingV2Readiness.error_code, "REDACTED_DOM_STRUCTURE_DIAGNOSTIC_V2_NOT_LOADED");
  assert.equal(diagnosticV2MissingReadiness.storage.local["redacted_dom_structure_diagnostic_v2_consumed"], undefined);

  const diagnosticBadOrigin = loadBackgroundWithChromeMock({
    local: { "last_redacted_calibration_report.v5": diagnosticGateReport },
    session: { "candidate_visible_fields_pipeline.v2": syntheticCandidateVisibleFieldsPipeline() },
  }, { tabs: [{ ...ALLOWED_TAB, url: "https://example.com/not-boss" }] });
  const badOriginResponse = await sendBackgroundMessage(diagnosticBadOrigin.listeners.message[0], protocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE", "side_panel"));
  assert.equal(badOriginResponse.ok, false);
  assert.equal(badOriginResponse.error_code, "ORIGIN_NOT_ALLOWED");

  const diagnosticBadProvenance = loadBackgroundWithChromeMock({
    local: { "last_redacted_calibration_report.v5": syntheticReport() },
  }, { tabs: [ALLOWED_TAB] });
  const badProvenanceResponse = await sendBackgroundMessage(diagnosticBadProvenance.listeners.message[0], protocol.makeMessage("EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE", "side_panel"));
  assert.equal(badProvenanceResponse.ok, false);
  assert.equal(badProvenanceResponse.error_code, "PAIRED_PROVENANCE_NOT_READY");
  const clearedCandidateFields = await sendBackgroundMessage(pairedHarness.listeners.message[0], protocol.makeMessage("CLEAR_CANDIDATE_VISIBLE_FIELDS", "side_panel"));
  assert.equal(clearedCandidateFields.ok, true);
  assert.equal(clearedCandidateFields.candidate_visible_fields.field_count, 0);
  assert.equal(clearedCandidateFields.candidate_visible_fields_pipeline.session_saved_field_count, 0);
  assert.equal(pairedHarness.storage.session["candidate_visible_fields.v1"], undefined);
  assert.equal(pairedHarness.storage.session["candidate_visible_fields_pipeline.v2"], undefined);

  const currentRetestHarness = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse(),
      ({ message }) => ({
        ok: true,
        data: {
          ok: true,
          pair_id: message.payload.pair_id,
          pair_status: "BASELINE_CAPTURED_WAITING_FOR_USER_OPEN_DETAIL",
          probe_version: "candidate-detail-overlay-paired-delta-probe-v2",
          card_exclusion_gate: "candidate-list-card-hard-exclusion-v1",
          real_selector_frozen: false,
          privacy_validation_result: { ok: true, blocked_categories: [] },
        },
      }),
      ({ message }) => ({
        ok: true,
        data: syntheticPairedReport(message.payload.pair_id, { currentImplementationRetest: true }),
      }),
    ],
  });
  const currentRetestBaseline = await sendBackgroundMessage(
    currentRetestHarness.listeners.message[0],
    protocol.makeMessage("PAIRED_OVERLAY_BASELINE_CAPTURE", "side_panel", {}),
  );
  const currentRetestAfter = await sendBackgroundMessage(
    currentRetestHarness.listeners.message[0],
    protocol.makeMessage("PAIRED_OVERLAY_AFTER_CAPTURE", "side_panel", { pair_id: currentRetestBaseline.pair_id }),
  );
  assert.equal(currentRetestAfter.ok, true);
  assert.equal(currentRetestHarness.storage.local["paired_diagnostic_state.v1"].historical_paired_diagnostic_evidence_obtained, true);
  assert.equal(currentRetestHarness.storage.local["paired_diagnostic_state.v1"].current_implementation_manual_retest_completed, true);
  assert.equal(currentRetestHarness.storage.local["paired_diagnostic_state.v1"].layout_shadow_manual_retest_completed, false);
  assert.equal(currentRetestHarness.storage.local["last_redacted_calibration_report.v5"].next_required_status, DETAIL_NEXT_REQUIRED_STATUS);
  assert.equal(currentRetestHarness.storage.local["last_redacted_calibration_report.v5"].evidence_summary.next_required_status, DETAIL_NEXT_REQUIRED_STATUS);
  assert.equal(currentRetestHarness.storage.local["last_redacted_calibration_report.v5"].evidence_summary.current_paired_diagnostic_counted, false);
  assert.equal(currentRetestHarness.storage.local["last_redacted_calibration_report.v5"].evidence_summary.layout_shadow_manual_retest_completed, false);
  const currentRetestStatus = await sendBackgroundMessage(currentRetestHarness.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(currentRetestStatus.runtime.calibration_status.next_required_status, DETAIL_NEXT_REQUIRED_STATUS);
  assert.equal(currentRetestStatus.last_report_summary.next_required_status, DETAIL_NEXT_REQUIRED_STATUS);
  assert.equal(currentRetestStatus.calibration_summary.next_required_status, DETAIL_NEXT_REQUIRED_STATUS);
  assert.equal(currentRetestStatus.last_report_summary.current_implementation_manual_retest_completed, true);
  assert.equal(currentRetestStatus.last_report_summary.field_trace_detector_trace_version, "candidate-detail-structural-detector-trace-v2");
  assert.equal(currentRetestStatus.last_report_summary.field_trace_detector_type_count, 3);
  assert.equal(currentRetestStatus.last_report_summary.field_trace_detector_attempt_total, 183);
  assert.equal(currentRetestStatus.last_report_summary.field_trace_detector_invariant_status, "OK");
  assert.equal(currentRetestStatus.last_report_summary.layout_shadow_version, "candidate-detail-layout-shadow-detector-v1");
  assert.equal(currentRetestStatus.last_report_summary.layout_shadow_shadow_only, true);
  assert.equal(currentRetestStatus.last_report_summary.layout_shadow_detector_attempt_total, 183);
  assert.equal(currentRetestStatus.last_report_summary.layout_shadow_invariant_status, "OK");
  assert.equal(currentRetestStatus.last_report_summary.layout_shadow_authoritative_field_pipeline_affected, false);

  const staleStoredReport = syntheticPairedReport("pair-stale", { currentImplementationRetest: true });
  staleStoredReport.next_required_status = "WAITING_FOR_LIST_HARD_NEGATIVE_FIELD_TRACE_PAIRED_MANUAL_RETEST";
  staleStoredReport.evidence_summary = {
    phase_status: "M2_A2_LIST_HARD_NEGATIVE_FIELD_TRACE_STATE_FIX_READY",
    next_required_status: "WAITING_FOR_LIST_HARD_NEGATIVE_FIELD_TRACE_PAIRED_MANUAL_RETEST",
    paired_diagnostic_evidence_obtained: true,
    historical_paired_diagnostic_evidence_obtained: true,
    current_implementation_manual_retest_completed: true,
  };
  staleStoredReport.paired_diagnostic_state = {
    paired_diagnostic_evidence_obtained: true,
    historical_paired_diagnostic_evidence_obtained: true,
    current_implementation_manual_retest_completed: true,
  };
  const staleRecoveryHarness = loadBackgroundWithChromeMock({
    local: {
      "last_redacted_calibration_report.v5": staleStoredReport,
      "paired_diagnostic_state.v1": staleStoredReport.paired_diagnostic_state,
    },
  }, { tabs: [ALLOWED_TAB] });
  const staleRecoveredStatus = await sendBackgroundMessage(staleRecoveryHarness.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(staleRecoveredStatus.runtime.stage_status, DETAIL_PHASE_STATUS);
  assert.equal(staleRecoveredStatus.runtime.calibration_status.next_required_status, DETAIL_NEXT_REQUIRED_STATUS);
  assert.equal(staleRecoveredStatus.last_report_summary.next_required_status, DETAIL_NEXT_REQUIRED_STATUS);
  assert.equal(staleRecoveredStatus.calibration_summary.next_required_status, DETAIL_NEXT_REQUIRED_STATUS);



  const noSessionStorageHarness = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    disableSessionStorage: true,
    sendMessageHandlers: [
      readinessResponse(),
      ({ message }) => ({
        ok: true,
        data: {
          ok: true,
          pair_id: message.payload.pair_id,
          pair_status: "BASELINE_CAPTURED_WAITING_FOR_USER_OPEN_DETAIL",
          probe_version: "candidate-detail-overlay-paired-delta-probe-v2",
          card_exclusion_gate: "candidate-list-card-hard-exclusion-v1",
          real_selector_frozen: false,
          privacy_validation_result: { ok: true, blocked_categories: [] },
        },
      }),
      ({ message }) => ({
        ok: true,
        data: syntheticPairedReport(message.payload.pair_id),
        candidate_visible_fields: syntheticCandidateVisibleFields(),
        candidate_visible_fields_pipeline: syntheticCandidateVisibleFieldsPipeline(),
      }),
    ],
  });
  const noSessionBaseline = await sendBackgroundMessage(
    noSessionStorageHarness.listeners.message[0],
    protocol.makeMessage("PAIRED_OVERLAY_BASELINE_CAPTURE", "side_panel", {}),
  );
  const noSessionAfter = await sendBackgroundMessage(
    noSessionStorageHarness.listeners.message[0],
    protocol.makeMessage("PAIRED_OVERLAY_AFTER_CAPTURE", "side_panel", { pair_id: noSessionBaseline.pair_id }),
  );
  assert.equal(noSessionAfter.ok, true);
  assert.equal(noSessionAfter.candidate_visible_fields.fields.display_name.value, "合成候选人乙");
  assert.equal(noSessionAfter.candidate_visible_fields_pipeline.session_saved_field_count, 13);
  assert.equal(noSessionStorageHarness.storage.local["candidate_visible_fields.v1"], undefined);
  assert.equal(noSessionStorageHarness.storage.local["candidate_visible_fields_pipeline.v2"], undefined);

  const contentBridge = loadContentBridgeWithRealReader();
  const directReadHarness = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    onSendMessage: ({ message }) => sendContentBridgeMessage(contentBridge, message),
  });
  const directReadResponse = await sendBackgroundMessage(
    directReadHarness.listeners.message[0],
    protocol.makeMessage("READ_CURRENT_VISIBLE_CANDIDATE_FIELDS", "side_panel"),
  );
  assert.equal(directReadResponse.ok, true);
  assert.equal(contentBridge.readerCallCount(), 1, "content bridge must invoke the real reader exactly once");
  assert.equal(directReadResponse.candidate_visible_fields.fields.display_name.value, "合成候选人链路");
  assert.equal(directReadResponse.candidate_visible_fields.fields.education.value, "本科");
  assert.equal(directReadResponse.candidate_visible_fields.fields.expected_salary.value, "20-30K");
  assert.equal(directReadResponse.candidate_visible_fields.work_experiences[0].company, "合成科技有限公司");
  assert.equal(directReadResponse.candidate_visible_field_read_status.reader_invoked, true);
  assert.equal(directReadResponse.candidate_visible_field_read_status.content_response_received, true);
  assert.equal(directReadResponse.candidate_visible_field_read_status.reason_code, "OK");
  assert.equal(directReadResponse.candidate_visible_field_read_status.text_exported, false);
  assert.equal(directReadResponse.candidate_visible_field_read_status.selector_exported, false);
  assert.equal(directReadResponse.candidate_visible_field_read_status.dom_exported, false);
  assert.deepEqual(directReadHarness.sentMessages.map((item) => item.message.type), [
    "READINESS_PROBE",
    "READ_CURRENT_VISIBLE_CANDIDATE_FIELDS",
  ]);
  assert.equal(directReadHarness.storage.local["candidate_visible_fields.v1"], undefined);
  assert.equal(directReadHarness.storage.session["candidate_visible_fields.v1"], undefined);
  assert.equal(directReadHarness.storage.local["candidate_visible_fields_pipeline.v2"], undefined);
  assert.equal(directReadHarness.storage.session["candidate_visible_fields_pipeline.v2"], undefined);
  assert(!JSON.stringify(directReadHarness.storage.local).includes("合成候选人链路"));
  assert(!JSON.stringify(directReadResponse.candidate_visible_field_read_status).includes("合成候选人链路"));
  const directReadStatus = await sendBackgroundMessage(directReadHarness.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(directReadStatus.candidate_visible_fields.fields.display_name.value, "合成候选人链路");
  assert.equal(directReadStatus.candidate_visible_fields_summary.storage_scope, "side_panel_memory");
  assert.equal(directReadStatus.candidate_visible_fields_summary.exported_in_redacted_report, false);
  assert.equal(directReadStatus.candidate_visible_field_read_status.background_field_count, directReadStatus.candidate_visible_fields.field_count);
  assert(uiText.technicalRows(directReadStatus).some((row) => row.label === "字段读取 reason_code" && row.value === "OK"));

  const directReadMissingContent = loadBackgroundWithChromeMock({}, { tabs: [ALLOWED_TAB] });
  const missingContentResponse = await sendBackgroundMessage(
    directReadMissingContent.listeners.message[0],
    protocol.makeMessage("READ_CURRENT_VISIBLE_CANDIDATE_FIELDS", "side_panel"),
  );
  assert.equal(missingContentResponse.ok, false);
  assert.equal(missingContentResponse.error_code, "CONTENT_SCRIPT_UNAVAILABLE");
  assert.equal(missingContentResponse.candidate_visible_fields.field_count, 0);
  assert.equal(missingContentResponse.candidate_visible_field_read_status.reason_code, "CONTENT_SCRIPT_UNAVAILABLE");

  const directReadBadSchema = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse({ supported_candidate_visible_field_reader: true }),
      { ok: true, candidate_visible_fields: { schema_version: "bad" }, candidate_visible_fields_pipeline: syntheticCandidateVisibleFieldsPipeline() },
    ],
  });
  const badSchemaResponse = await sendBackgroundMessage(
    directReadBadSchema.listeners.message[0],
    protocol.makeMessage("READ_CURRENT_VISIBLE_CANDIDATE_FIELDS", "side_panel"),
  );
  assert.equal(badSchemaResponse.ok, false);
  assert.equal(badSchemaResponse.error_code, "NO_FIELDS_EXTRACTED");
  assert.equal(badSchemaResponse.candidate_visible_fields.field_count, 0);

  const panelContentBridge = loadContentBridgeWithRealReader();
  const panelBackgroundHarness = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    onSendMessage: ({ message }) => sendContentBridgeMessage(panelContentBridge, message),
  });
  const directReadPanel = await renderSidePanelCandidateFixture({
    onRuntimeSendMessage: ({ message }) => sendBackgroundMessage(panelBackgroundHarness.listeners.message[0], message),
  });
  assert.equal(typeof directReadPanel.readCurrentCandidateFields.listeners.click, "function");
  const directPanelClick = directReadPanel.readCurrentCandidateFields.click();
  assert(directPanelClick && typeof directPanelClick.then === "function");
  assert.equal(directReadPanel.readCurrentCandidateFields.disabled, true);
  assert(directReadPanel.candidateFieldsStatus.textContent.includes("正在读取"));
  await directPanelClick;
  assert.equal(panelContentBridge.readerCallCount(), 1);
  assert(directReadPanel.candidateBasicList.textContent.includes("合成候选人链路"));
  assert(directReadPanel.candidateExpectationList.textContent.includes("后端开发"));
  assert(directReadPanel.candidateDescription.textContent.includes("负责合成业务系统建设"));
  assert(directReadPanel.candidateWorkExperiences.textContent.includes("合成科技有限公司"));
  assert(directReadPanel.candidateFieldsStatus.textContent.includes("已读取"));
  assert(directReadPanel.previewBox.textContent.includes("读取当前候选人详情完成"));
  assert(!directReadPanel.previewBox.textContent.includes("合成候选人链路"));
  assert(directReadPanel.technicalRows.textContent.includes("字段读取 reason_codeOK"));
  assert.deepEqual(directReadPanel._sentMessages.map((item) => item.type), [
    "GET_STATUS",
    "READ_CURRENT_VISIBLE_CANDIDATE_FIELDS",
  ]);
  assert(!JSON.stringify(panelBackgroundHarness.storage.local).includes("合成候选人链路"));

  const delayedFieldPanel = await renderSidePanelCandidateFixture({
    onRuntimeSendMessage: ({ message }) => {
      if (message.type === "READ_CURRENT_VISIBLE_CANDIDATE_FIELDS") {
        return new Promise((resolve) => setTimeout(() => resolve(directReadResponse), 10));
      }
      return sidePanelStatusPayload();
    },
  });
  const delayedFieldClick = delayedFieldPanel.readCurrentCandidateFields.click();
  delayedFieldPanel.readCurrentCandidateFields.click();
  await delayedFieldClick;
  assert.equal(delayedFieldPanel._sentMessages.filter((item) => item.type === "READ_CURRENT_VISIBLE_CANDIDATE_FIELDS").length, 1);

  const renderedPanel = await renderSidePanelCandidateFixture();
  assert(renderedPanel.candidateFieldsStatus.textContent.includes("已读取 13 个可见字段"));
  assert(renderedPanel.candidateBasicList.textContent.includes("合成候选人乙"));
  assert(renderedPanel.candidateExpectationList.textContent.includes("后端开发"));
  assert(renderedPanel.candidateDescription.textContent.includes("负责合成业务系统建设"));
  assert(renderedPanel.candidateWorkExperiences.textContent.includes("合成科技有限公司"));
  assert(renderedPanel.technicalRows.textContent.includes("候选字段面板渲染数13"));
  assert(renderedPanel.technicalRows.textContent.includes("候选字段状态返回数13"));
  assert.equal(renderedPanel.exportRedactedDomStructureSample.disabled, false);
  assert.equal(typeof renderedPanel.exportRedactedDomStructureSample.listeners.click, "function");
  assert(renderedPanel.redactedDomStructureStatus.textContent.includes("仅限一次"));
  assert.equal(renderedPanel.exportRedactedDomStructureSampleV2.disabled, false);
  assert.equal(typeof renderedPanel.exportRedactedDomStructureSampleV2.listeners.click, "function");
  assert.equal(renderedPanel.exportRedactedDomStructureSampleV2.listenerAddCount.click, 1);
  assert(renderedPanel.redactedDomStructureV2Status.textContent.includes("扩展范围"));

  const pendingPanel = await renderSidePanelCandidateFixture({
    runtimeMessages: [sidePanelStatusPayload(), sidePanelStatusPayload(), "NO_RESPONSE"],
    setTimeout: () => 1,
  });
  const pendingClick = pendingPanel.exportRedactedDomStructureSampleV2.click();
  assert(pendingClick && typeof pendingClick.then === "function");
  assert(pendingPanel.redactedDomStructureV2Status.textContent.includes("正在检查一次性授权状态"));
  assert.equal(pendingPanel.exportRedactedDomStructureSampleV2.disabled, true);
  assert.deepEqual(pendingPanel._sentMessages.map((item) => item.type), ["GET_STATUS", "GET_STATUS"]);

  const successfulV2Report = syntheticDomStructureDiagnosticV2();
  const successfulV2Panel = await renderSidePanelCandidateFixture({
    fastDownloadTimers: true,
    runtimeMessages: [
      sidePanelStatusPayload(),
      sidePanelStatusPayload(),
      {
        ok: true,
        filename: "dom_structure_diagnostic.v2.json",
        json: `${JSON.stringify(successfulV2Report, null, 2)}\n`,
        schema_version: "dom_structure_diagnostic.v2",
        diagnostic_only: true,
        counts_for_evidence: false,
        real_selector_frozen: false,
        redacted_dom_structure_diagnostic_v2: sidePanelStatusPayload({ v2Consumed: true, v2Status: "V2_DIAGNOSTIC_CONSUMED" }).redacted_dom_structure_diagnostic_v2,
      },
      sidePanelStatusPayload({ v2Consumed: true, v2Status: "V2_DIAGNOSTIC_CONSUMED" }),
    ],
  });
  await successfulV2Panel.exportRedactedDomStructureSampleV2.click();
  assert.deepEqual(successfulV2Panel._sentMessages.map((item) => item.type), [
    "GET_STATUS",
    "GET_STATUS",
    "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2",
    "GET_STATUS",
  ]);
  const downloadedAnchor = successfulV2Panel._createdElements.find((item) => item.download === "dom_structure_diagnostic.v2.json");
  assert(downloadedAnchor, "v2 success must create a local anchor download");
  assert.equal(downloadedAnchor.clickCount, 1);
  assert.equal(successfulV2Panel._blobCalls.length, 1);
  assert.equal(successfulV2Panel._blobCalls[0].options.type, "application/json");
  assert.equal(successfulV2Panel._objectUrls.length, 1);
  assert.equal(successfulV2Panel._revokedUrls[0], successfulV2Panel._objectUrls[0].url);
  assert(successfulV2Panel.previewBox.textContent.includes("已触发下载"));
  assert(successfulV2Panel.redactedDomStructureV2Status.textContent.includes("已触发下载"));
  assert(!successfulV2Panel.previewBox.textContent.includes("nodes"));

  const consumedV2Panel = await renderSidePanelCandidateFixture({
    statusPayload: sidePanelStatusPayload({ v2Consumed: true, v2Status: "V2_DIAGNOSTIC_CONSUMED" }),
    runtimeMessages: [sidePanelStatusPayload({ v2Consumed: true, v2Status: "V2_DIAGNOSTIC_CONSUMED" })],
  });
  assert.equal(consumedV2Panel.exportRedactedDomStructureSampleV2.disabled, true);
  consumedV2Panel.exportRedactedDomStructureSampleV2.click();
  assert.deepEqual(consumedV2Panel._sentMessages.map((item) => item.type), ["GET_STATUS"]);

  const v2FailureCases = [
    ["stateQueryFailed", [{ ok: false, error_code: "BACKGROUND_ERROR" }], "V2_DIAGNOSTIC_STATE_QUERY_FAILED", {}, 2],
    ["throw", [{ throw: true }], "V2_RUNTIME_LAST_ERROR", {}],
    ["lastError", [{ response: null, lastError: "synthetic lastError" }], "V2_RUNTIME_LAST_ERROR", {}],
    ["noResponse", ["NO_RESPONSE"], "V2_BACKGROUND_NO_RESPONSE", { immediateTimeout: true }],
    ["undefinedResponse", [undefined], "V2_BACKGROUND_NO_RESPONSE", {}],
    ["contentTimeout", [{ ok: false, error_code: "MESSAGE_TIMEOUT", redacted_dom_structure_diagnostic_v2: sidePanelStatusPayload().redacted_dom_structure_diagnostic_v2 }], "V2_CONTENT_NO_RESPONSE", {}],
    ["badResponseSchema", [{ ok: true, json: "" }], "V2_RESPONSE_SCHEMA_INVALID", {}],
    ["badReportSchema", [{ ok: true, json: "{\"schema_version\":\"bad\"}" }], "V2_REPORT_SCHEMA_INVALID", {}],
    ["privacyRejected", [{
      ok: true,
      json: `${JSON.stringify({ ...successfulV2Report, privacy: { ...successfulV2Report.privacy, raw_text_exported: true } })}\n`,
    }], "V2_REPORT_PRIVACY_VALIDATION_FAILED", {}],
  ];
  for (const [name, responseEntries, expectedCode, extraOptions, insertionPoint] of v2FailureCases) {
    const runtimeMessages = insertionPoint === 2
      ? [sidePanelStatusPayload()].concat(responseEntries)
      : [sidePanelStatusPayload(), sidePanelStatusPayload()].concat(responseEntries);
    const failedPanel = await renderSidePanelCandidateFixture({
      ...extraOptions,
      runtimeMessages,
    });
    await failedPanel.exportRedactedDomStructureSampleV2.click();
    assert(
      failedPanel.previewBox.textContent.includes(expectedCode),
      `${name} must render fixed error code ${expectedCode}`,
    );
    assert(failedPanel.redactedDomStructureV2Status.textContent.includes("导出失败"));
    assert.equal(failedPanel._blobCalls.length, 0);
  }

  const blobFailurePanel = await renderSidePanelCandidateFixture({
    blobThrows: true,
    runtimeMessages: [
      sidePanelStatusPayload(),
      sidePanelStatusPayload(),
      { ok: true, json: `${JSON.stringify(successfulV2Report)}\n`, redacted_dom_structure_diagnostic_v2: sidePanelStatusPayload().redacted_dom_structure_diagnostic_v2 },
    ],
  });
  await blobFailurePanel.exportRedactedDomStructureSampleV2.click();
  assert(blobFailurePanel.previewBox.textContent.includes("V2_BLOB_CREATION_FAILED"));
  assert.equal(blobFailurePanel.exportRedactedDomStructureSampleV2.disabled, false);

  const stringifyFailureReport = { ...successfulV2Report, toJSON() { throw new Error("synthetic stringify failure"); } };
  const stringifyFailurePanel = await renderSidePanelCandidateFixture({
    runtimeMessages: [
      sidePanelStatusPayload(),
      sidePanelStatusPayload(),
      { ok: true, report: stringifyFailureReport },
    ],
  });
  await stringifyFailurePanel.exportRedactedDomStructureSampleV2.click();
  assert(stringifyFailurePanel.previewBox.textContent.includes("V2_REPORT_SCHEMA_INVALID"));

  const preReportFailurePanel = await renderSidePanelCandidateFixture({
    runtimeMessages: [
      sidePanelStatusPayload(),
      sidePanelStatusPayload(),
      { ok: false, error_code: "V2_EXPANDED_SCOPE_NOT_FOUND", redacted_dom_structure_diagnostic_v2: sidePanelStatusPayload().redacted_dom_structure_diagnostic_v2 },
    ],
  });
  await preReportFailurePanel.exportRedactedDomStructureSampleV2.click();
  assert(preReportFailurePanel.previewBox.textContent.includes("V2_EXPANDED_SCOPE_NOT_FOUND"));
  assert.equal(preReportFailurePanel._blobCalls.length, 0);
  assert.equal(preReportFailurePanel.exportRedactedDomStructureSampleV2.disabled, false);

  const consumedWithoutDownloadPanel = await renderSidePanelCandidateFixture({
    blobThrows: true,
    runtimeMessages: [
      sidePanelStatusPayload(),
      sidePanelStatusPayload(),
      {
        ok: true,
        json: `${JSON.stringify(successfulV2Report)}\n`,
        redacted_dom_structure_diagnostic_v2: sidePanelStatusPayload({ v2Consumed: true, v2Status: "V2_DIAGNOSTIC_CONSUMED" }).redacted_dom_structure_diagnostic_v2,
      },
    ],
  });
  await consumedWithoutDownloadPanel.exportRedactedDomStructureSampleV2.click();
  assert(consumedWithoutDownloadPanel.previewBox.textContent.includes("V2_DIAGNOSTIC_CONSUMED_WITHOUT_CONFIRMED_DOWNLOAD"));
  assert.equal(consumedWithoutDownloadPanel.exportRedactedDomStructureSampleV2.disabled, true);
  assert.equal(consumedWithoutDownloadPanel._sentMessages.filter((item) => item.type === "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2").length, 1);

  const objectUrlFailurePanel = await renderSidePanelCandidateFixture({
    createObjectURLThrows: true,
    runtimeMessages: [
      sidePanelStatusPayload(),
      sidePanelStatusPayload(),
      { ok: true, json: `${JSON.stringify(successfulV2Report)}\n` },
    ],
  });
  await objectUrlFailurePanel.exportRedactedDomStructureSampleV2.click();
  assert(objectUrlFailurePanel.previewBox.textContent.includes("V2_OBJECT_URL_CREATION_FAILED"));

  const anchorFailurePanel = await renderSidePanelCandidateFixture({
    createElement(tag) {
      const node = new FakePanelNode(tag);
      if (tag === "a") node.click = () => { throw new Error("synthetic anchor failure"); };
      return node;
    },
    runtimeMessages: [
      sidePanelStatusPayload(),
      sidePanelStatusPayload(),
      { ok: true, json: `${JSON.stringify(successfulV2Report)}\n` },
    ],
  });
  await anchorFailurePanel.exportRedactedDomStructureSampleV2.click();
  assert(anchorFailurePanel.previewBox.textContent.includes("V2_DOWNLOAD_TRIGGER_FAILED"));

  const doubleClickPanel = await renderSidePanelCandidateFixture({
    runtimeMessages: [sidePanelStatusPayload(), sidePanelStatusPayload(), "NO_RESPONSE"],
    setTimeout: () => 1,
  });
  doubleClickPanel.exportRedactedDomStructureSampleV2.click();
  doubleClickPanel.exportRedactedDomStructureSampleV2.click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(doubleClickPanel._sentMessages.filter((item) => item.type === "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2").length, 1);

  const inProgressPanel = await renderSidePanelCandidateFixture({
    statusPayload: sidePanelStatusPayload({ v2Status: "V2_DIAGNOSTIC_REQUEST_IN_PROGRESS" }),
  });
  assert(inProgressPanel.redactedDomStructureV2Status.textContent.includes("正在生成"));
  assert.equal(inProgressPanel.exportRedactedDomStructureSampleV2.disabled, true);
  const unavailablePanel = await renderSidePanelCandidateFixture({
    statusPayload: sidePanelStatusPayload({ v2Status: "V2_DIAGNOSTIC_STATE_UNAVAILABLE" }),
  });
  assert(unavailablePanel.previewBox.textContent.includes("V2_DIAGNOSTIC_STATE_QUERY_FAILED"));
  assert.equal(unavailablePanel.exportRedactedDomStructureSampleV2.disabled, true);

  const versionMismatch = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      readinessResponse({ content_bridge_version: "older-content-bridge" }),
    ],
  });
  const mismatchResponse = await sendBackgroundMessage(
    versionMismatch.listeners.message[0],
    protocol.makeMessage("READONLY_SCAN", "side_panel", { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST", scan_attempt_id: "scan-runtime-0002" }),
  );
  assert.equal(mismatchResponse.ok, false);
  assert.equal(mismatchResponse.error_code, "CONTENT_SCRIPT_VERSION_MISMATCH");
  assert.equal(versionMismatch.sentMessages.filter((item) => item.message.type === "READONLY_SCAN").length, 0);

  const activeTabChanged = loadBackgroundWithChromeMock({}, {
    queryResponses: [
      [ALLOWED_TAB],
      [{ ...ALLOWED_TAB, id: 22 }],
    ],
    sendMessageHandlers: [readinessResponse()],
  });
  const tabChangedResponse = await sendBackgroundMessage(
    activeTabChanged.listeners.message[0],
    protocol.makeMessage("READONLY_SCAN", "side_panel", { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST", scan_attempt_id: "scan-runtime-0003" }),
  );
  assert.equal(tabChangedResponse.ok, false);
  assert.equal(tabChangedResponse.error_code, "ACTIVE_TAB_CHANGED");
  assert.equal(activeTabChanged.sentMessages.filter((item) => item.message.type === "READONLY_SCAN").length, 0);

  let releaseReadiness;
  const deferredReadiness = new Promise((resolve) => { releaseReadiness = resolve; });
  const concurrentHarness = loadBackgroundWithChromeMock({}, {
    tabs: [ALLOWED_TAB],
    sendMessageHandlers: [
      deferredReadiness,
      { ok: true, data: syntheticReport({ sampleId: "runtime-concurrent", fingerprint: "runtime-concurrent" }) },
    ],
  });
  const firstInFlight = sendBackgroundMessage(
    concurrentHarness.listeners.message[0],
    protocol.makeMessage("READONLY_SCAN", "side_panel", { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST", scan_attempt_id: "scan-runtime-0004" }),
  );
  await new Promise((resolve) => setTimeout(resolve, 0));
  const concurrentRejected = await sendBackgroundMessage(
    concurrentHarness.listeners.message[0],
    protocol.makeMessage("READONLY_SCAN", "side_panel", { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST", scan_attempt_id: "scan-runtime-0005" }),
  );
  assert.equal(concurrentRejected.ok, false);
  assert.equal(concurrentRejected.error_code, "SCAN_ALREADY_IN_PROGRESS");
  releaseReadiness(readinessResponse());
  const firstCompleted = await firstInFlight;
  assert.equal(firstCompleted.ok, true);
  assert.equal(concurrentHarness.sentMessages.filter((item) => item.message.type === "READONLY_SCAN").length, 1);

  const listReadyFirst = await calibrationEvidence.addReportToSampleSet(null, syntheticReport({
    sampleId: "runtime-list-ready-1",
    fingerprint: "runtime-list-ready-1",
    selectorExpression: "article.synthetic-card-a",
  }));
  const listReadySecond = await calibrationEvidence.addReportToSampleSet(listReadyFirst.sample_set, syntheticReport({
    sampleId: "runtime-list-ready-2",
    fingerprint: "runtime-list-ready-2",
    selectorExpression: "article.synthetic-card-b",
    visibleCount: 16,
    capturedAt: "2026-08-08T08:00:01.000Z",
  }));
  assert.equal(listReadySecond.summary.valid_count_only_sample_count, 2);
  assert.equal(listReadySecond.summary.list_calibration_status, "COMPLETE");
  assert.equal(listReadySecond.summary.next_suggested_scene, "CURRENT_VISIBLE_CANDIDATE_DETAIL");
  const detailReadyHarness = loadBackgroundWithChromeMock({
    local: {
      "calibration_evidence_samples.v4": listReadySecond.sample_set,
    },
  });
  const detailReadyStatus = await sendBackgroundMessage(detailReadyHarness.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(detailReadyStatus.ok, true);
  assert.equal(detailReadyStatus.runtime.stage_status, DETAIL_PHASE_STATUS);
  assert.equal(detailReadyStatus.runtime.calibration_status.list_calibration_status, "COMPLETE");
  assert.equal(detailReadyStatus.runtime.calibration_status.detail_calibration_status, "WAITING_FOR_FIRST_MANUAL_SAMPLE");
  assert.equal(detailReadyStatus.runtime.calibration_status.next_required_status, DETAIL_NEXT_REQUIRED_STATUS);
  assert.equal(detailReadyStatus.runtime.calibration_status.next_suggested_scene, "CURRENT_VISIBLE_CANDIDATE_DETAIL");
  assert.equal(detailReadyStatus.last_report_summary.report_available, false);
  assert.equal(detailReadyStatus.last_report_summary.valid_count_only_sample_count, 2);
  assert.equal(detailReadyStatus.last_report_summary.valid_candidate_detail_sample_count, 0);
  assert.equal(detailReadyStatus.last_report_summary.detail_observation_sample_count, 0);
  assert.equal(detailReadyStatus.last_report_summary.detail_root_qualified_sample_count, 0);
  assert.equal(detailReadyStatus.last_report_summary.detail_field_qualified_sample_count, 0);
  assert.equal(detailReadyStatus.runtime.calibration_status.detail_observation_sample_count, 0);
  assert.equal(detailReadyStatus.runtime.calibration_status.detail_root_qualified_sample_count, 0);
  assert.equal(detailReadyStatus.runtime.calibration_status.detail_field_qualified_sample_count, 0);
  assert.equal(detailReadyStatus.calibration_summary.real_selector_frozen, false);
  assert(!JSON.stringify(detailReadyStatus).includes("ready_to_greet"));

  const existingSampleSet = await calibrationEvidence.addReportToSampleSet(null, syntheticReport({
    sampleId: "runtime-persistent-history",
    fingerprint: "runtime-persistent-history",
  }));
  const failureKeepsHistory = loadBackgroundWithChromeMock({
    local: {
      "calibration_evidence_samples.v4": existingSampleSet.sample_set,
    },
  }, {
    tabs: [],
  });
  const blockedScan = await sendBackgroundMessage(
    failureKeepsHistory.listeners.message[0],
    protocol.makeMessage("READONLY_SCAN", "side_panel", { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST", scan_attempt_id: "scan-runtime-0006" }),
  );
  assert.equal(blockedScan.ok, false);
  assert.equal(blockedScan.error_code, "NO_ALLOWED_BOSS_TAB");
  const historyStatus = await sendBackgroundMessage(failureKeepsHistory.listeners.message[0], protocol.makeMessage("GET_STATUS", "side_panel"));
  assert.equal(historyStatus.calibration_summary.valid_count_only_sample_count, 1);
  assert.equal(historyStatus.last_report_summary.valid_count_only_sample_count, 1);
  assert.equal(historyStatus.runtime.current_or_last_attempt.selected_manual_scene, "CURRENT_VISIBLE_CANDIDATE_LIST");
  assert.equal(historyStatus.runtime.current_or_last_attempt.scene_match, "NOT_EVALUATED");
  assert.equal(historyStatus.runtime.permissions.real_greeting_allowed, false);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
