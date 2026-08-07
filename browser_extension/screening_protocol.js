(function initScreeningProtocol(root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossScreeningProtocol = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const REQUEST_SCHEMA_VERSION = "extension_screening_request.v1";
  const RESULT_SCHEMA_VERSION = "extension_screening_result.v1";
  const BLOCKED_STATES = new Set([
    "hard_filter_failed",
    "hard_filter_review",
    "ai_rejected",
    "ai_review",
    "ai_error",
    "ai_pending",
    "ai_simulation",
    "discovered",
    "hard_filter_passed",
    "ai_passed",
  ]);
  const ALLOWED_VISIBLE_FIELDS = new Set([
    "platform",
    "display_name",
    "current_title",
    "expected_title",
    "location",
    "education",
    "experience_years",
    "salary_expectation",
    "visible_experience_summary",
    "visible_skills",
    "activity_status",
    "source_page",
    "captured_at",
  ]);

  function safeString(value, limit = 500) {
    const text = String(value || "").replace(/\s+/g, " ").trim();
    return text.length > limit ? text.slice(0, limit) : text;
  }

  function requestId() {
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      const bytes = new Uint8Array(12);
      crypto.getRandomValues(bytes);
      return `ext-${Array.from(bytes).map((item) => item.toString(16).padStart(2, "0")).join("")}`;
    }
    return `ext-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function sanitizeVisibleFields(raw) {
    const result = {};
    Object.entries(raw || {}).forEach(([key, value]) => {
      if (!ALLOWED_VISIBLE_FIELDS.has(key)) return;
      if (Array.isArray(value)) {
        result[key] = value.slice(0, 20).map((item) => safeString(item, 120)).filter(Boolean);
      } else if (typeof value === "number") {
        result[key] = Number.isFinite(value) ? value : null;
      } else if (value != null) {
        result[key] = safeString(value, key === "visible_experience_summary" ? 4000 : 240);
      }
    });
    return result;
  }

  function buildScreeningRequest(input = {}) {
    return {
      schema_version: REQUEST_SCHEMA_VERSION,
      request_id: safeString(input.request_id || requestId(), 80),
      page_source_kind: safeString(input.page_source_kind || "boss_candidate_list", 80),
      job_key: safeString(input.job_key || "UNKNOWN", 120),
      screening_policy_version: safeString(input.screening_policy_version || "UNKNOWN", 120),
      extension_candidate_id: safeString(input.extension_candidate_id || "", 120),
      visible_fields: sanitizeVisibleFields(input.visible_fields || {}),
      platform_candidate_id: input.platform_candidate_id ? safeString(input.platform_candidate_id, 240) : "",
    };
  }

  function failClosedResult(requestIdValue, errorCode, message) {
    return {
      schema_version: RESULT_SCHEMA_VERSION,
      request_id: safeString(requestIdValue || "", 80),
      candidate_key_source: "UNKNOWN",
      candidate_key_confidence: "UNKNOWN",
      hard_filter_result: "NEEDS_REVIEW",
      hard_filter_reasons: [{ reason_code: errorCode || "INVALID_RUNNER_RESPONSE", message: safeString(message || "Runner response is missing or invalid", 240) }],
      ai_decision: "",
      fit_score: null,
      reason: safeString(message || "Blocked by extension protocol", 500),
      highlights: [],
      risks: [],
      cache_hit: false,
      screening_record_id: "",
      current_state: "blocked",
      preview_allowed: false,
      simulation_preview_allowed: false,
      error_code: errorCode || "INVALID_RUNNER_RESPONSE",
      send_action_available: false,
    };
  }

  function normalizeScreeningResult(raw, requestIdValue = "") {
    if (!raw || typeof raw !== "object") {
      return failClosedResult(requestIdValue, "INVALID_RUNNER_RESPONSE", "Runner returned no JSON object");
    }
    if (raw.schema_version !== RESULT_SCHEMA_VERSION) {
      return failClosedResult(requestIdValue || raw.request_id, "INVALID_RESULT_SCHEMA", "Runner result schema is not extension_screening_result.v1");
    }
    const state = safeString(raw.current_state || "", 80);
    const previewAllowed = state === "ready_to_greet" && raw.preview_allowed === true;
    const simulationPreviewAllowed = state === "ai_simulation" && raw.simulation_preview_allowed === true;
    if (BLOCKED_STATES.has(state) && raw.preview_allowed === true) {
      return failClosedResult(raw.request_id || requestIdValue, "RUNNER_PREVIEW_CONTRACT_VIOLATION", "Runner allowed preview for a blocked M1 state");
    }
    return {
      schema_version: RESULT_SCHEMA_VERSION,
      request_id: safeString(raw.request_id || requestIdValue, 80),
      candidate_key_source: safeString(raw.candidate_key_source || "UNKNOWN", 80),
      candidate_key_confidence: safeString(raw.candidate_key_confidence || "UNKNOWN", 80),
      hard_filter_result: safeString(raw.hard_filter_result || "NEEDS_REVIEW", 80),
      hard_filter_reasons: Array.isArray(raw.hard_filter_reasons) ? raw.hard_filter_reasons.slice(0, 20).map((item) => ({
        reason_code: safeString(item && item.reason_code, 120),
        message: safeString(item && item.message, 300),
      })) : [],
      ai_decision: safeString(raw.ai_decision || "", 20),
      fit_score: Number.isInteger(raw.fit_score) ? raw.fit_score : null,
      reason: safeString(raw.reason || "", 500),
      highlights: Array.isArray(raw.highlights) ? raw.highlights.slice(0, 10).map((item) => safeString(item, 180)).filter(Boolean) : [],
      risks: Array.isArray(raw.risks) ? raw.risks.slice(0, 10).map((item) => safeString(item, 180)).filter(Boolean) : [],
      cache_hit: raw.cache_hit === true,
      screening_record_id: safeString(raw.screening_record_id || "", 160),
      current_state: state || "blocked",
      preview_allowed: previewAllowed,
      simulation_preview_allowed: simulationPreviewAllowed,
      error_code: safeString(raw.error_code || "", 160),
      send_action_available: false,
    };
  }

  return {
    REQUEST_SCHEMA_VERSION,
    RESULT_SCHEMA_VERSION,
    buildScreeningRequest,
    normalizeScreeningResult,
    failClosedResult,
    _test: { sanitizeVisibleFields },
  };
});
