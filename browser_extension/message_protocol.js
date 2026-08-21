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
    "SELECT_JOB_PROFILE",
    "DELETE_JOB_PROFILE",
    "READ_CURRENT_CANDIDATE_LIST_CARDS",
    "CLEAR_CANDIDATE_LIST_CARDS",
    "LOCATE_CANDIDATE_CARD",
    "OPTIMIZE_JOB_REQUIREMENTS",
    "RUN_KEYWORD_AI_PRESCREEN",
    "SAVE_DEEPSEEK_API_KEY",
    "SET_DEEPSEEK_KEY_STORAGE_MODE",
    "CLEAR_DEEPSEEK_API_KEY",
    "GET_DEEPSEEK_PROVIDER_STATUS",
    "SAVE_AI_PROVIDER_CONFIG",
    "SET_AI_PROVIDER_STORAGE_MODE",
    "CLEAR_AI_PROVIDER_CONFIG",
    "GET_AI_PROVIDER_STATUS",
    "SELECT_AI_PROVIDER",
    "AI_SCREENING_PROGRESS_UPDATED",
    "OPEN_DEEPSEEK_KEY_TUTORIAL",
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
