(function initRenderSourceProbeBridge(root, factory) {
  const exported = factory(root);
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossRenderSourceProbeBridge = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const NAMESPACE = "boss_render_source_probe";
  const SCHEMA_VERSION = "render_source_probe.v1";
  const MAIN_SOURCE = "boss_render_source_probe_main";
  const BRIDGE_SOURCE = "boss_render_source_probe_bridge";
  const MAX_COUNTER = 1000000;
  const SUMMARY_KEYS = Object.freeze([
    "schema_version",
    "same_origin_response_count",
    "fetch_response_count",
    "xhr_response_count",
    "json_parse_success_count",
    "json_parse_failure_count",
    "oversize_skipped_count",
    "non_json_skipped_count",
    "candidate_structure_match_count",
    "semantic_category_hits",
    "highest_anonymous_structure_score",
    "canvas_2d_text_call_count",
    "fill_text_call_count",
    "stroke_text_call_count",
    "total_text_character_count_bucket",
    "chinese_text_call_count",
    "fixed_section_heading_hits",
    "offscreen_canvas_detected",
    "fetch_hook_failed",
    "xhr_hook_failed",
    "canvas_hook_failed",
    "text_exported",
    "url_exported",
    "header_exported",
    "body_exported",
    "storage_written",
    "reason_code",
  ]);
  const SEMANTIC_CATEGORIES = Object.freeze([
    "IDENTITY_LIKE",
    "WORK_EXPERIENCE_LIKE",
    "PROJECT_EXPERIENCE_LIKE",
    "EDUCATION_LIKE",
    "JOB_EXPECTATION_LIKE",
    "DESCRIPTION_LIKE",
  ]);
  const SECTION_HEADINGS = Object.freeze([
    "BASIC_INFO",
    "JOB_EXPECTATION",
    "PERSONAL_DESCRIPTION",
    "WORK_EXPERIENCE",
    "PROJECT_EXPERIENCE",
    "EDUCATION_EXPERIENCE",
  ]);
  const COMMANDS = new Set([
    "ARM_RENDER_SOURCE_PROBE",
    "FINALIZE_RENDER_SOURCE_PROBE",
    "CLEAR_RENDER_SOURCE_PROBE",
  ]);

  let activeSession = null;
  let invalidMessageCount = 0;

  function finiteCount(value) {
    const number = Number(value || 0);
    if (!Number.isFinite(number) || number < 0) return null;
    return Math.min(MAX_COUNTER, Math.floor(number));
  }

  function validateCountMap(value, keys) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const allowed = new Set(keys);
    const result = {};
    for (const key of Object.keys(value)) {
      if (!allowed.has(key)) return null;
      const count = finiteCount(value[key]);
      if (count === null) return null;
      result[key] = count;
    }
    keys.forEach((key) => {
      if (!Object.prototype.hasOwnProperty.call(result, key)) result[key] = 0;
    });
    return result;
  }

  function validateSummary(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return { ok: false, error_code: "PROBE_BRIDGE_SCHEMA_INVALID" };
    const allowed = new Set(SUMMARY_KEYS);
    const forbiddenRawKeys = new Set([
      "raw_text",
      "response_text",
      "response_body",
      "request_body",
      "canvas_text",
      "url",
      "query",
      "headers",
      "html",
      "selector",
      "class",
      "id",
      "cookie",
      "token",
      "authorization",
      "data_url",
    ]);
    for (const key of Object.keys(payload)) {
      if (!allowed.has(key)) return { ok: false, error_code: "PROBE_BRIDGE_SCHEMA_INVALID" };
      if (forbiddenRawKeys.has(String(key).toLowerCase())) return { ok: false, error_code: "PROBE_BRIDGE_SCHEMA_INVALID" };
    }
    if (payload.schema_version !== SCHEMA_VERSION) return { ok: false, error_code: "PROBE_BRIDGE_SCHEMA_INVALID" };
    const semantic = validateCountMap(payload.semantic_category_hits, SEMANTIC_CATEGORIES);
    const headings = validateCountMap(payload.fixed_section_heading_hits, SECTION_HEADINGS);
    if (!semantic || !headings) return { ok: false, error_code: "PROBE_BRIDGE_SCHEMA_INVALID" };
    const sanitized = {
      schema_version: SCHEMA_VERSION,
      same_origin_response_count: finiteCount(payload.same_origin_response_count),
      fetch_response_count: finiteCount(payload.fetch_response_count),
      xhr_response_count: finiteCount(payload.xhr_response_count),
      json_parse_success_count: finiteCount(payload.json_parse_success_count),
      json_parse_failure_count: finiteCount(payload.json_parse_failure_count),
      oversize_skipped_count: finiteCount(payload.oversize_skipped_count),
      non_json_skipped_count: finiteCount(payload.non_json_skipped_count),
      candidate_structure_match_count: finiteCount(payload.candidate_structure_match_count),
      semantic_category_hits: semantic,
      highest_anonymous_structure_score: finiteCount(payload.highest_anonymous_structure_score),
      canvas_2d_text_call_count: finiteCount(payload.canvas_2d_text_call_count),
      fill_text_call_count: finiteCount(payload.fill_text_call_count),
      stroke_text_call_count: finiteCount(payload.stroke_text_call_count),
      total_text_character_count_bucket: ["0", "1_20", "21_80", "81_300", "300_PLUS"].includes(payload.total_text_character_count_bucket) ? payload.total_text_character_count_bucket : "0",
      chinese_text_call_count: finiteCount(payload.chinese_text_call_count),
      fixed_section_heading_hits: headings,
      offscreen_canvas_detected: payload.offscreen_canvas_detected === true,
      fetch_hook_failed: payload.fetch_hook_failed === true,
      xhr_hook_failed: payload.xhr_hook_failed === true,
      canvas_hook_failed: payload.canvas_hook_failed === true,
      text_exported: payload.text_exported === true,
      url_exported: payload.url_exported === true,
      header_exported: payload.header_exported === true,
      body_exported: payload.body_exported === true,
      storage_written: payload.storage_written === true,
      reason_code: typeof payload.reason_code === "string" ? payload.reason_code.slice(0, 80) : "",
    };
    if (Object.values(sanitized).some((value) => value === null)) return { ok: false, error_code: "PROBE_BRIDGE_SCHEMA_INVALID" };
    return { ok: true, summary: sanitized };
  }

  function extensionMessage(type, payload = {}) {
    if (root.BossMessageProtocol && typeof root.BossMessageProtocol.makeMessage === "function") {
      return root.BossMessageProtocol.makeMessage(type, "content_script", payload);
    }
    return {
      schema_version: "extension_message.v1",
      type,
      sender: "content_script",
      payload,
    };
  }

  function sendUpdate(summary, errorCode = "") {
    if (!root.chrome || !root.chrome.runtime || typeof root.chrome.runtime.sendMessage !== "function" || !activeSession) return;
    root.chrome.runtime.sendMessage(extensionMessage("RENDER_SOURCE_PROBE_UPDATE", {
      session_id: activeSession.session_id,
      nonce: activeSession.nonce,
      invalid_message_count: invalidMessageCount,
      error_code: errorCode || "",
      summary,
    }));
  }

  function postCommand(command, session) {
    if (!root || typeof root.postMessage !== "function") return false;
    root.postMessage({
      namespace: NAMESPACE,
      schema_version: SCHEMA_VERSION,
      source: BRIDGE_SOURCE,
      direction: "bridge_to_main",
      command,
      session_id: session.session_id,
      nonce: session.nonce,
    }, root.location && root.location.origin ? root.location.origin : "*");
    return true;
  }

  function handleBackgroundMessage(message, _sender, sendResponse) {
    if (!message || message.schema_version !== "extension_message.v1" || message.sender !== "background" || !COMMANDS.has(message.type)) return false;
    const payload = message.payload || {};
    if (message.type === "ARM_RENDER_SOURCE_PROBE") {
      activeSession = {
        session_id: String(payload.session_id || ""),
        nonce: String(payload.nonce || ""),
      };
      invalidMessageCount = 0;
      const posted = postCommand(message.type, activeSession);
      sendResponse({ ok: posted, main_world_ready: posted, error_code: posted ? "" : "PROBE_MAIN_WORLD_NOT_READY" });
      return false;
    }
    if (!activeSession || activeSession.session_id !== String(payload.session_id || "") || activeSession.nonce !== String(payload.nonce || "")) {
      sendResponse({ ok: false, error_code: "PROBE_SESSION_MISMATCH" });
      return false;
    }
    const posted = postCommand(message.type, activeSession);
    if (message.type === "CLEAR_RENDER_SOURCE_PROBE") activeSession = null;
    if (message.type === "FINALIZE_RENDER_SOURCE_PROBE") activeSession = null;
    sendResponse({ ok: posted, main_world_ready: posted, error_code: posted ? "" : "PROBE_MAIN_WORLD_NOT_READY" });
    return false;
  }

  function sendInvalidSchema() {
    invalidMessageCount = Math.min(MAX_COUNTER, invalidMessageCount + 1);
    sendUpdate({
      schema_version: SCHEMA_VERSION,
      same_origin_response_count: 0,
      fetch_response_count: 0,
      xhr_response_count: 0,
      json_parse_success_count: 0,
      json_parse_failure_count: 0,
      oversize_skipped_count: 0,
      non_json_skipped_count: 0,
      candidate_structure_match_count: 0,
      semantic_category_hits: validateCountMap({}, SEMANTIC_CATEGORIES),
      highest_anonymous_structure_score: 0,
      canvas_2d_text_call_count: 0,
      fill_text_call_count: 0,
      stroke_text_call_count: 0,
      total_text_character_count_bucket: "0",
      chinese_text_call_count: 0,
      fixed_section_heading_hits: validateCountMap({}, SECTION_HEADINGS),
      offscreen_canvas_detected: false,
      fetch_hook_failed: false,
      xhr_hook_failed: false,
      canvas_hook_failed: false,
      text_exported: false,
      url_exported: false,
      header_exported: false,
      body_exported: false,
      storage_written: false,
      reason_code: "PROBE_BRIDGE_SCHEMA_INVALID",
    }, "PROBE_BRIDGE_SCHEMA_INVALID");
  }

  function handleWindowMessage(event) {
    const data = event && event.data;
    if (!data || typeof data !== "object") return;
    if (!event || event.source !== root) return;
    if (data.namespace !== NAMESPACE || data.schema_version !== SCHEMA_VERSION || data.source !== MAIN_SOURCE || data.type !== "RENDER_SOURCE_PROBE_UPDATE") return;
    if (!activeSession || data.session_id !== activeSession.session_id || data.nonce !== activeSession.nonce) {
      sendInvalidSchema();
      return;
    }
    const validation = validateSummary(data.payload);
    if (!validation.ok) {
      sendInvalidSchema();
      return;
    }
    sendUpdate(validation.summary, validation.summary.reason_code || "");
  }

  if (root && typeof root.addEventListener === "function") root.addEventListener("message", handleWindowMessage, false);
  if (root.chrome && root.chrome.runtime && root.chrome.runtime.onMessage && typeof root.chrome.runtime.onMessage.addListener === "function") {
    root.chrome.runtime.onMessage.addListener(handleBackgroundMessage);
  }

  return {
    NAMESPACE,
    SCHEMA_VERSION,
    MAIN_SOURCE,
    BRIDGE_SOURCE,
    _test: {
      validateSummary,
      handleWindowMessage,
      handleBackgroundMessage,
      activeSession: () => activeSession,
    },
  };
});
