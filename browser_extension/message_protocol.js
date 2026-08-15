(function initMessageProtocol(root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossMessageProtocol = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const MESSAGE_SCHEMA_VERSION = "extension_message.v1";
  const MAX_MESSAGE_BYTES = 64 * 1024;
  const SENDERS = new Set(["side_panel", "background", "content_script"]);
  const TYPES = new Set([
    "GET_STATUS",
    "SAVE_SETTINGS",
    "OPEN_OR_REUSE_BOSS_PAGE",
    "READONLY_SCAN",
    "PAIRED_OVERLAY_BASELINE_CAPTURE",
    "PAIRED_OVERLAY_AFTER_CAPTURE",
    "PAIRED_OVERLAY_CANCEL",
    "READ_CURRENT_VISIBLE_CANDIDATE_FIELDS",
    "CLEAR_CANDIDATE_VISIBLE_FIELDS",
    "GET_PRIVACY_PREVIEW",
    "EXPORT_REDACTED_JSON",
    "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE",
    "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2",
    "START_GRAPHICAL_DETAIL_REGION_SELECTION",
    "CAPTURE_GRAPHICAL_DETAIL_SEGMENT",
    "ADD_GRAPHICAL_DETAIL_SEGMENT",
    "COMPLETE_GRAPHICAL_DETAIL_CAPTURE",
    "CLEAR_GRAPHICAL_DETAIL_CAPTURE",
    "ARM_RENDER_SOURCE_PROBE",
    "FINALIZE_RENDER_SOURCE_PROBE",
    "CLEAR_RENDER_SOURCE_PROBE",
    "GET_RENDER_SOURCE_PROBE_STATUS",
    "RENDER_SOURCE_PROBE_UPDATE",
    "CLEAR_LOGS",
    "PAUSE",
    "RESUME",
    "START_AUTO_SCREENING",
    "PAGE_IDENTITY",
    "READINESS_PROBE",
  ]);

  function byteSize(value) {
    return new TextEncoder().encode(JSON.stringify(value || {})).length;
  }

  function makeMessage(type, sender, payload = {}) {
    return {
      schema_version: MESSAGE_SCHEMA_VERSION,
      type,
      sender,
      payload,
    };
  }

  function validateMessage(message, expectedSender = "") {
    if (!message || typeof message !== "object") {
      return { ok: false, error: "MESSAGE_NOT_OBJECT" };
    }
    if (message.schema_version !== MESSAGE_SCHEMA_VERSION) {
      return { ok: false, error: "INVALID_MESSAGE_SCHEMA" };
    }
    if (!TYPES.has(message.type)) {
      return { ok: false, error: "UNKNOWN_MESSAGE_TYPE" };
    }
    if (!SENDERS.has(message.sender)) {
      return { ok: false, error: "INVALID_MESSAGE_SENDER" };
    }
    if (expectedSender && message.sender !== expectedSender) {
      return { ok: false, error: "UNEXPECTED_MESSAGE_SENDER" };
    }
    if (byteSize(message) > MAX_MESSAGE_BYTES) {
      return { ok: false, error: "MESSAGE_TOO_LARGE" };
    }
    return { ok: true };
  }

  return {
    MESSAGE_SCHEMA_VERSION,
    MAX_MESSAGE_BYTES,
    makeMessage,
    validateMessage,
  };
});
