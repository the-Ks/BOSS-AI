(function initRuntimeState(root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossRuntimeState = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const RUNTIME_STATES = Object.freeze([
    "IDLE",
    "OPENING_PAGE",
    "PAGE_READY",
    "READING_LIST",
    "PAUSED",
    "BLOCKED",
    "ERROR",
  ]);

  const SCREENING_ENGINE_STATES = Object.freeze([
    "NOT_CONFIGURED",
    "BLOCKED",
    "READY",
  ]);

  const PHASE = "M2-A.6";
  const PHASE_STATUS = "M2_A6_DEEPSEEK_AI_PRESCREEN_READY";
  const NEXT_REQUIRED_STATUS = "WAITING_FOR_REAL_CHROME_DEEPSEEK_AI_PRESCREEN_RETEST";
  const SCREENING_BLOCK_REASON = "M2B_NOT_AUTHORIZED";
  const AI_PROVIDER_REASON = "AI_PROVIDER_NOT_CONFIGURED";

  function nowIso() {
    return new Date().toISOString();
  }

  function defaultRuntimeState() {
    return {
      schema_version: "extension_runtime_state.v1",
      phase: PHASE,
      stage_status: PHASE_STATUS,
      runtime_state: "IDLE",
      page_status: {
        page_kind: "unknown",
        tab_id: null,
        origin: "",
        title: "",
      },
      route_status: {
        product_route: "LIST_CARD_FIRST_SCREENING_THEN_FULL_RESUME_FINAL_SCREENING",
        next_required_status: NEXT_REQUIRED_STATUS,
        detail_dom_route: "ABANDONED_BY_PRODUCT_DECISION",
        render_source_probe: "ABANDONED_BY_PRODUCT_DECISION",
        graphical_screenshot_route: "ABANDONED_BY_PRODUCT_DECISION",
        canvas_capture_route: "ABANDONED_BY_PRODUCT_DECISION",
      },
      list_reader: {
        schema_version: "candidate_list_loaded_profiles.v2",
        status: "NOT_READ",
        loaded_candidate_count: 0,
        session_total_count: 0,
        values_storage_scope: "background_volatile_memory",
        ai_prescreen_run: false,
      },
      screening_engine: {
        state: "NOT_CONFIGURED",
        reason: AI_PROVIDER_REASON,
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
      if (raw.list_reader && typeof raw.list_reader === "object") {
        state.list_reader = { ...state.list_reader, ...raw.list_reader };
      }
      if (raw.paused === true) {
        state.paused = true;
        state.runtime_state = "PAUSED";
      }
    }
    state.phase = PHASE;
    state.stage_status = PHASE_STATUS;
    state.route_status = defaultRuntimeState().route_status;
    state.screening_engine = {
      state: "NOT_CONFIGURED",
      reason: AI_PROVIDER_REASON,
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

  return {
    RUNTIME_STATES,
    SCREENING_ENGINE_STATES,
    PHASE,
    PHASE_STATUS,
    NEXT_REQUIRED_STATUS,
    SCREENING_BLOCK_REASON,
    AI_PROVIDER_REASON,
    defaultRuntimeState,
    normalizeState,
    transition,
  };
});
