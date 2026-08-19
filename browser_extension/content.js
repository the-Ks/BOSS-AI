const BOSS_ALLOWED_HOST = "zhipin.com";
const MAX_MESSAGE_BYTES = 64 * 1024;
const CONTENT_BRIDGE_VERSION = "m2a-content-bridge-list-card-v1";
const LIST_ROOT_SELECTOR = "#recommend-list";

function isTopFrame() {
  try {
    return window.self === window.top;
  } catch (_error) {
    return false;
  }
}

function safeString(value, limit = 160) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > limit ? text.slice(0, limit) : text;
}

function isAllowedBossOrigin() {
  return window.location.protocol === "https:"
    && (window.location.hostname === BOSS_ALLOWED_HOST || window.location.hostname.endsWith(`.${BOSS_ALLOWED_HOST}`));
}

function currentPageIdentity() {
  const hasCurrentList = hasCurrentCandidateList();
  return {
    schema_version: "boss_page_identity.v1",
    origin: window.location.origin,
    host: window.location.hostname,
    title: safeString(document.title, 120),
    page_kind: "candidate_list_or_unknown",
    is_top_frame: isTopFrame(),
    has_recommend_list_root: hasRecommendListRoot(),
    has_current_candidate_list: hasCurrentList,
  };
}

function readerAvailable() {
  return !!(window.BossListCardReader && typeof window.BossListCardReader.readLoadedCandidateListCards === "function");
}

function hasRecommendListRoot() {
  try {
    return !!(document && typeof document.querySelector === "function" && document.querySelector(LIST_ROOT_SELECTOR));
  } catch (_error) {
    return false;
  }
}

function hasCurrentCandidateList() {
  try {
    return !!(readerAvailable()
      && typeof window.BossListCardReader.hasCurrentCandidateList === "function"
      && window.BossListCardReader.hasCurrentCandidateList(document, window));
  } catch (_error) {
    return false;
  }
}

function frameMayAnswerReadiness() {
  return hasCurrentCandidateList();
}

function readonlyReadiness() {
  const readyState = String(document.readyState || "unknown");
  const supported = readerAvailable() && readyState !== "loading";
  return {
    schema_version: "readonly_readiness.v1",
    content_bridge_version: CONTENT_BRIDGE_VERSION,
    document_ready_state: readyState,
    is_top_frame: isTopFrame(),
    has_recommend_list_root: hasRecommendListRoot(),
    has_current_candidate_list: hasCurrentCandidateList(),
    supported_frame_ready: supported,
    supported_candidate_list_reader: supported,
    scanner_available: false,
    text_exported: false,
    dom_exported: false,
    storage_exported: false,
  };
}

function validateContentMessage(message) {
  if (!message || typeof message !== "object") return "MESSAGE_NOT_OBJECT";
  if (message.schema_version !== "extension_message.v1") return "INVALID_MESSAGE_SCHEMA";
  if (message.sender !== "background") return "INVALID_MESSAGE_SENDER";
  if (!["PAGE_IDENTITY", "READINESS_PROBE", "READ_CURRENT_CANDIDATE_LIST_CARDS", "LOCATE_CANDIDATE_CARD"].includes(message.type)) {
    return "UNKNOWN_MESSAGE_TYPE";
  }
  if (JSON.stringify(message).length > MAX_MESSAGE_BYTES) return "MESSAGE_TOO_LARGE";
  if (!isAllowedBossOrigin()) return "UNSUPPORTED_ORIGIN";
  return "";
}

function readCurrentCandidateListCards(message, sendResponse) {
  if (!hasCurrentCandidateList()) {
    return false;
  }
  if (!readerAvailable()) {
    sendResponse({
      ok: false,
      error_code: "LIST_CARD_READER_NOT_AVAILABLE",
      page_identity: currentPageIdentity(),
    });
    return false;
  }
  try {
    const payload = message && message.payload ? message.payload : {};
    const result = window.BossListCardReader.readLoadedCandidateListCards(document, window, {
      captured_at: new Date().toISOString(),
      session_seed: payload.session_seed || payload.request_id || "",
    });
    sendResponse({
      ok: result && result.ok === true,
      error_code: result && result.ok === true ? "" : ((result && result.reason_code) || "LIST_CARD_READ_FAILED"),
      candidate_list: result,
      page_identity: currentPageIdentity(),
    });
  } catch (_error) {
    sendResponse({
      ok: false,
      error_code: "LIST_CARD_READ_FAILED",
      page_identity: currentPageIdentity(),
    });
  }
  return false;
}

function locateCandidateCard(message, sendResponse) {
  if (!hasCurrentCandidateList()) return false;
  if (!readerAvailable() || typeof window.BossListCardReader.locateCandidateCard !== "function") {
    sendResponse({ ok: false, error_code: "CANDIDATE_LOCATOR_NOT_AVAILABLE", page_identity: currentPageIdentity() });
    return false;
  }
  try {
    const payload = message && message.payload ? message.payload : {};
    const result = window.BossListCardReader.locateCandidateCard(document, window, {
      session_seed: payload.session_seed || "",
      session_candidate_key: payload.session_candidate_key || "",
      match_hints: payload.match_hints || {},
    });
    sendResponse({
      ok: result && result.ok === true,
      error_code: result && result.ok === true ? "" : ((result && result.reason_code) || "CANDIDATE_CARD_NOT_FOUND_IN_CURRENT_LIST"),
      locate: result,
      page_identity: currentPageIdentity(),
    });
  } catch (_error) {
    sendResponse({ ok: false, error_code: "CANDIDATE_LOCATE_FAILED", page_identity: currentPageIdentity() });
  }
  return false;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const validationError = validateContentMessage(message);
  if (validationError) {
    if (message && message.type === "PAGE_IDENTITY") {
      sendResponse({ ok: false, error_code: validationError, page_identity: currentPageIdentity() });
      return false;
    }
    return false;
  }
  if (message.type === "PAGE_IDENTITY") {
    sendResponse({ ok: true, page_identity: currentPageIdentity() });
    return false;
  }
  if (message.type === "READINESS_PROBE") {
    if (!frameMayAnswerReadiness()) {
      return false;
    }
    const readiness = readonlyReadiness();
    sendResponse({
      ok: readiness.supported_frame_ready === true,
      error_code: readiness.supported_frame_ready === true ? "" : "LIST_CARD_READER_NOT_READY",
      readiness,
      page_identity: currentPageIdentity(),
    });
    return false;
  }
  if (message.type === "READ_CURRENT_CANDIDATE_LIST_CARDS") {
    return readCurrentCandidateListCards(message, sendResponse);
  }
  if (message.type === "LOCATE_CANDIDATE_CARD") {
    return locateCandidateCard(message, sendResponse);
  }
  return false;
});
