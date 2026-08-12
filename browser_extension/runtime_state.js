(function initRuntimeState(root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossRuntimeState = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const RUNTIME_STATES = Object.freeze([
    "IDLE",
    "OPENING_PAGE",
    "PAGE_READY",
    "WAITING_FOR_READINESS",
    "WAITING_FOR_CALIBRATION",
    "READ_ONLY_SCANNING",
    "PAUSED",
    "BLOCKED",
    "ERROR",
  ]);

  const SCREENING_ENGINE_STATES = Object.freeze([
    "NOT_MIGRATED",
    "NOT_CONFIGURED",
    "BLOCKED",
    "READY",
  ]);

  const PHASE_STATUS = "M2_A2_CURRENT_VISIBLE_CANDIDATE_LIST_READY";
  const DETAIL_PHASE_STATUS = "M2_A2_DETECTOR_LEDGER_UI_SEMANTICS_LAYOUT_SHADOW_READY";
  const EVIDENCE_STATUS = "CALIBRATION_EVIDENCE_INSUFFICIENT";
  const NEXT_REQUIRED_STATUS = "WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST";
  const DETAIL_NEXT_REQUIRED_STATUS = "WAITING_FOR_CANDIDATE_DETAIL_LAYOUT_SHADOW_PAIRED_MANUAL_RETEST";
  const FIELD_TRACE_REVIEW_NEXT_REQUIRED_STATUS = DETAIL_NEXT_REQUIRED_STATUS;
  const CURRENT_LIST_SCOPE = "CURRENT_VISIBLE_CANDIDATE_LIST";
  const CURRENT_DETAIL_SCOPE = "CURRENT_VISIBLE_CANDIDATE_DETAIL";
  const LIST_EXTRACTION_MODE = "COUNT_ONLY";
  const FIELD_EVIDENCE_STATUS = "NOT_REQUIRED_FOR_CANDIDATE_LIST";
  const DETAIL_FIELD_EVIDENCE_STATUS = "DETAIL_FIELD_EVIDENCE_INSUFFICIENT";
  const INITIAL_STAGE_STATUS = PHASE_STATUS;
  const SCREENING_BLOCK_REASON = "SCREENING_ENGINE_NOT_MIGRATED";

  function nowIso() {
    return new Date().toISOString();
  }

  function defaultRuntimeState() {
    return {
      schema_version: "extension_runtime_state.v1",
      phase: "M2-A.2",
      stage_status: INITIAL_STAGE_STATUS,
      runtime_state: "IDLE",
      page_status: {
        page_kind: "unknown",
        tab_id: null,
        origin: "",
        title: "",
      },
      calibration_status: {
        report_available: false,
        privacy_ok: false,
        real_selector_frozen: false,
        selector_status: EVIDENCE_STATUS,
        next_required_status: NEXT_REQUIRED_STATUS,
        independent_sample_count: 0,
        valid_count_only_sample_count: 0,
        post_completion_list_observation_count: 0,
        list_calibration_status: "NOT_STARTED",
        detail_calibration_status: "NOT_STARTED",
        detail_independent_sample_count: 0,
        valid_candidate_detail_sample_count: 0,
        detail_observation_sample_count: 0,
        detail_root_qualified_sample_count: 0,
        detail_field_qualified_sample_count: 0,
        paired_diagnostic_evidence_obtained: false,
        historical_paired_diagnostic_evidence_obtained: false,
        current_implementation_manual_retest_completed: false,
        layout_shadow_manual_retest_completed: false,
        current_attempt_counted: false,
        latest_authoritative_detail_scan_counted: "UNKNOWN",
        current_paired_diagnostic_counted: false,
        layout_shadow_latest_scan_counted: false,
        layout_shadow_authoritative_field_pipeline_affected: false,
        list_extraction_mode: LIST_EXTRACTION_MODE,
        card_boundary_evidence_status: "UNKNOWN",
        greeting_control_evidence_status: "UNKNOWN",
        page_classifier_evidence_status: "UNKNOWN",
        field_evidence_status: FIELD_EVIDENCE_STATUS,
        manual_scene: CURRENT_LIST_SCOPE,
        list_scope: CURRENT_LIST_SCOPE,
        list_scope_match: false,
        list_subtype: "UNKNOWN",
        scene_match: false,
        latest_scan_counted: false,
        visible_candidate_card_count: "UNKNOWN",
        candidate_card_boundary_status: "UNKNOWN",
        invalidated_algorithm_sample_count: 0,
        legacy_sample_warning: false,
        counted_list_scopes: [],
        legacy_counted_manual_scenes: [],
        next_suggested_scene: "ANOTHER_INDEPENDENT_CURRENT_VISIBLE_CANDIDATE_LIST_SAMPLE",
        detail_scope: "OTHER",
        detail_scope_match: false,
      },
      current_or_last_attempt: {
        attempt_id: "",
        status: "NONE",
        reason_code: "",
        selected_manual_scene: CURRENT_LIST_SCOPE,
        scanner_scene: "UNKNOWN",
        scene_match: "NOT_EVALUATED",
        started_at: "",
        finished_at: "",
        source: "runtime",
      },
      screening_engine: {
        state: "NOT_MIGRATED",
        reason: SCREENING_BLOCK_REASON,
        can_start: false,
      },
      permissions: {
        automatic_screening_allowed: false,
        real_greeting_allowed: false,
      },
      paused: false,
      updated_at: nowIso(),
    };
  }

  function normalizeState(raw = {}) {
    const state = defaultRuntimeState();
    if (raw && typeof raw === "object") {
      if (RUNTIME_STATES.includes(raw.runtime_state)) state.runtime_state = raw.runtime_state;
      if (raw.page_status && typeof raw.page_status === "object") {
        state.page_status = { ...state.page_status, ...raw.page_status };
      }
      if (raw.calibration_status && typeof raw.calibration_status === "object") {
        state.calibration_status = { ...state.calibration_status, ...raw.calibration_status };
      }
      if (raw.current_or_last_attempt && typeof raw.current_or_last_attempt === "object") {
        state.current_or_last_attempt = {
          ...state.current_or_last_attempt,
          ...raw.current_or_last_attempt,
        };
      }
      if (raw.paused === true) {
        state.paused = true;
        state.runtime_state = "PAUSED";
      }
    }
    state.stage_status = INITIAL_STAGE_STATUS;
    state.screening_engine = {
      state: "NOT_MIGRATED",
      reason: SCREENING_BLOCK_REASON,
      can_start: false,
    };
    state.permissions = {
      automatic_screening_allowed: false,
      real_greeting_allowed: false,
    };
    state.updated_at = nowIso();
    return state;
  }

  function transition(raw, runtimeState, reason = "") {
    const next = normalizeState(raw);
    if (!RUNTIME_STATES.includes(runtimeState)) {
      next.runtime_state = "ERROR";
      next.error = `invalid runtime state: ${runtimeState}`;
    } else {
      next.runtime_state = runtimeState;
    }
    if (reason) next.reason = String(reason).slice(0, 240);
    next.updated_at = nowIso();
    return next;
  }

  function applyCalibrationReport(raw, report, summary = {}) {
    const next = normalizeState(raw);
    const privacy = report && report.privacy_validation_result ? report.privacy_validation_result : { ok: false };
    next.runtime_state = privacy.ok ? "WAITING_FOR_CALIBRATION" : "BLOCKED";
    next.page_status.page_kind = report && report.page_kind ? report.page_kind : "UNKNOWN";
    next.calibration_status = {
      report_available: !!report,
      privacy_ok: privacy.ok === true,
      real_selector_frozen: false,
      selector_status: EVIDENCE_STATUS,
      next_required_status: summary.next_required_status || NEXT_REQUIRED_STATUS,
      independent_sample_count: Number(summary.independent_sample_count || 0),
      valid_count_only_sample_count: Number(summary.valid_count_only_sample_count || summary.independent_sample_count || 0),
      post_completion_list_observation_count: Number(summary.post_completion_list_observation_count || 0),
      list_calibration_status: summary.list_calibration_status || "NOT_STARTED",
      detail_calibration_status: summary.detail_calibration_status || "NOT_STARTED",
      detail_independent_sample_count: Number(summary.detail_independent_sample_count || 0),
      valid_candidate_detail_sample_count: Number(summary.valid_candidate_detail_sample_count || 0),
      detail_observation_sample_count: Number(summary.detail_observation_sample_count || summary.valid_candidate_detail_sample_count || 0),
      detail_root_qualified_sample_count: Number(summary.detail_root_qualified_sample_count || 0),
      detail_field_qualified_sample_count: Number(summary.detail_field_qualified_sample_count || 0),
      paired_diagnostic_evidence_obtained: next.calibration_status.paired_diagnostic_evidence_obtained === true
        || summary.paired_diagnostic_evidence_obtained === true
        || summary.historical_paired_diagnostic_evidence_obtained === true
        || summary.current_implementation_manual_retest_completed === true
        || !!(report && report.paired_overlay_probe && report.paired_overlay_probe.paired_diagnostic_evidence_obtained === true),
      historical_paired_diagnostic_evidence_obtained: next.calibration_status.historical_paired_diagnostic_evidence_obtained === true
        || summary.historical_paired_diagnostic_evidence_obtained === true
        || summary.paired_diagnostic_evidence_obtained === true
        || !!(report && report.paired_overlay_probe && report.paired_overlay_probe.paired_diagnostic_evidence_obtained === true),
      current_implementation_manual_retest_completed: next.calibration_status.current_implementation_manual_retest_completed === true
        || summary.current_implementation_manual_retest_completed === true,
      layout_shadow_manual_retest_completed: summary.layout_shadow_manual_retest_completed === true,
      layout_shadow_latest_scan_counted: summary.layout_shadow_latest_scan_counted === true,
      layout_shadow_authoritative_field_pipeline_affected: summary.layout_shadow_authoritative_field_pipeline_affected === true,
      list_extraction_mode: summary.list_extraction_mode || LIST_EXTRACTION_MODE,
      card_boundary_evidence_status: summary.card_boundary_evidence_status || "UNKNOWN",
      greeting_control_evidence_status: summary.greeting_control_evidence_status || "UNKNOWN",
      page_classifier_evidence_status: summary.page_classifier_evidence_status || "UNKNOWN",
      field_evidence_status: summary.field_evidence_status || FIELD_EVIDENCE_STATUS,
      manual_scene: summary.latest_manual_scene || (report && report.manual_calibration && report.manual_calibration.scene) || "OTHER",
      list_scope: summary.latest_list_scope || (report && report.list_scope) || CURRENT_LIST_SCOPE,
      list_scope_match: summary.latest_list_scope_match === true,
      list_subtype: summary.latest_list_subtype || (report && report.list_subtype) || "UNKNOWN",
      scene_match: summary.latest_scene_match === true,
      latest_scan_counted: summary.latest_scan_counted === true,
      latest_detail_scan_counted: summary.latest_detail_scan_counted === true,
      current_attempt_counted: summary.current_attempt_counted === true,
      latest_authoritative_detail_scan_counted: Object.prototype.hasOwnProperty.call(summary, "latest_authoritative_detail_scan_counted") ? summary.latest_authoritative_detail_scan_counted : "UNKNOWN",
      current_paired_diagnostic_counted: summary.current_paired_diagnostic_counted === true,
      detail_scope: summary.latest_detail_scope || (report && report.detail_scope) || "OTHER",
      detail_scope_match: summary.latest_detail_scope_match === true,
      visible_candidate_card_count: summary.latest_visible_card_count || (report && (report.visible_candidate_card_count || report.candidate_card_count)) || "UNKNOWN",
      candidate_card_boundary_status: summary.latest_card_boundary_status || (report && report.candidate_card_boundary_status) || "UNKNOWN",
      invalidated_algorithm_sample_count: Number(summary.invalidated_algorithm_sample_count || 0),
      legacy_sample_warning: summary.legacy_sample_warning === true,
      counted_list_scopes: Array.isArray(summary.counted_list_scopes) ? summary.counted_list_scopes : [],
      legacy_counted_manual_scenes: Array.isArray(summary.legacy_counted_manual_scenes) ? summary.legacy_counted_manual_scenes : [],
      next_suggested_scene: summary.next_suggested_scene || "ANOTHER_INDEPENDENT_CURRENT_VISIBLE_CANDIDATE_LIST_SAMPLE",
    };
    next.stage_status = summary.phase_status || next.stage_status;
    next.updated_at = nowIso();
    return next;
  }

  function applyCalibrationSummary(raw, summary = {}) {
    const next = normalizeState(raw);
    if (!summary || typeof summary !== "object") return next;
    next.stage_status = summary.phase_status || next.stage_status;
    next.runtime_state = summary.next_required_status === DETAIL_NEXT_REQUIRED_STATUS ? "WAITING_FOR_CALIBRATION" : next.runtime_state;
    next.calibration_status = {
      ...next.calibration_status,
      real_selector_frozen: false,
      selector_status: EVIDENCE_STATUS,
      next_required_status: summary.next_required_status || next.calibration_status.next_required_status,
      independent_sample_count: Number(summary.independent_sample_count || 0),
      valid_count_only_sample_count: Number(summary.valid_count_only_sample_count || 0),
      post_completion_list_observation_count: Number(summary.post_completion_list_observation_count || 0),
      list_calibration_status: summary.list_calibration_status || next.calibration_status.list_calibration_status,
      detail_calibration_status: summary.detail_calibration_status || next.calibration_status.detail_calibration_status,
      detail_independent_sample_count: Number(summary.detail_independent_sample_count || 0),
      valid_candidate_detail_sample_count: Number(summary.valid_candidate_detail_sample_count || 0),
      detail_observation_sample_count: Number(summary.detail_observation_sample_count || summary.valid_candidate_detail_sample_count || 0),
      detail_root_qualified_sample_count: Number(summary.detail_root_qualified_sample_count || 0),
      detail_field_qualified_sample_count: Number(summary.detail_field_qualified_sample_count || 0),
      paired_diagnostic_evidence_obtained: next.calibration_status.paired_diagnostic_evidence_obtained === true
        || summary.paired_diagnostic_evidence_obtained === true
        || summary.historical_paired_diagnostic_evidence_obtained === true
        || summary.current_implementation_manual_retest_completed === true,
      historical_paired_diagnostic_evidence_obtained: next.calibration_status.historical_paired_diagnostic_evidence_obtained === true
        || summary.historical_paired_diagnostic_evidence_obtained === true
        || summary.paired_diagnostic_evidence_obtained === true,
      current_implementation_manual_retest_completed: next.calibration_status.current_implementation_manual_retest_completed === true
        || summary.current_implementation_manual_retest_completed === true,
      layout_shadow_manual_retest_completed: summary.layout_shadow_manual_retest_completed === true,
      current_attempt_counted: summary.current_attempt_counted === true,
      latest_authoritative_detail_scan_counted: Object.prototype.hasOwnProperty.call(summary, "latest_authoritative_detail_scan_counted") ? summary.latest_authoritative_detail_scan_counted : next.calibration_status.latest_authoritative_detail_scan_counted,
      current_paired_diagnostic_counted: summary.current_paired_diagnostic_counted === true,
      layout_shadow_latest_scan_counted: summary.layout_shadow_latest_scan_counted === true,
      layout_shadow_authoritative_field_pipeline_affected: summary.layout_shadow_authoritative_field_pipeline_affected === true,
      field_evidence_status: summary.field_evidence_status || next.calibration_status.field_evidence_status,
      next_suggested_scene: summary.next_suggested_scene || next.calibration_status.next_suggested_scene,
      counted_list_scopes: Array.isArray(summary.counted_list_scopes) ? summary.counted_list_scopes : next.calibration_status.counted_list_scopes,
      legacy_counted_manual_scenes: Array.isArray(summary.legacy_counted_manual_scenes) ? summary.legacy_counted_manual_scenes : next.calibration_status.legacy_counted_manual_scenes,
      detail_scope: summary.latest_detail_scope || next.calibration_status.detail_scope,
      detail_scope_match: summary.latest_detail_scope_match === true,
    };
    next.updated_at = nowIso();
    return next;
  }

  function applyAttempt(raw, attempt = {}) {
    const next = normalizeState(raw);
    next.current_or_last_attempt = {
      ...next.current_or_last_attempt,
      ...attempt,
      source: "runtime_attempt",
    };
    next.updated_at = nowIso();
    return next;
  }

  return {
    RUNTIME_STATES,
    SCREENING_ENGINE_STATES,
    INITIAL_STAGE_STATUS,
    PHASE_STATUS,
    EVIDENCE_STATUS,
    NEXT_REQUIRED_STATUS,
    CURRENT_LIST_SCOPE,
    LIST_EXTRACTION_MODE,
    FIELD_EVIDENCE_STATUS,
    DETAIL_FIELD_EVIDENCE_STATUS,
    DETAIL_PHASE_STATUS,
    DETAIL_NEXT_REQUIRED_STATUS,
    FIELD_TRACE_REVIEW_NEXT_REQUIRED_STATUS,
    CURRENT_DETAIL_SCOPE,
    SCREENING_BLOCK_REASON,
    defaultRuntimeState,
    normalizeState,
    transition,
    applyCalibrationReport,
    applyCalibrationSummary,
    applyAttempt,
  };
});
