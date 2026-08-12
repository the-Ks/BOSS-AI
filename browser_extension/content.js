const BOSS_ALLOWED_HOST = "zhipin.com";
const MAX_MESSAGE_BYTES = 64 * 1024;
const CONTENT_BRIDGE_VERSION = "m2a-content-bridge-v2";
let activePairedOverlaySession = null;

function isTopFrame() {
  try {
    return window.self === window.top;
  } catch (_error) {
    return false;
  }
}

function safeString(value, limit = 240) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > limit ? text.slice(0, limit) : text;
}

function currentPageIdentity() {
  return {
    schema_version: "boss_page_identity.v1",
    origin: window.location.origin,
    host: window.location.hostname,
    title: safeString(document.title, 120),
    page_kind: "UNKNOWN",
    is_top_frame: isTopFrame(),
  };
}

function readonlyReadiness() {
  const scanner = window.BossDomCalibration || {};
  const scannerAvailable = typeof scanner.scanDomCalibration === "function";
  const readyState = String(document.readyState || "unknown");
  const isTop = isTopFrame();
  return {
    schema_version: "readonly_readiness.v1",
    content_bridge_version: CONTENT_BRIDGE_VERSION,
    scanner_version: scanner.SCANNER_VERSION || "UNKNOWN",
    report_schema_version: scanner.REPORT_SCHEMA_VERSION || "UNKNOWN",
    evidence_schema_version: scanner.EVIDENCE_SCHEMA_VERSION || "UNKNOWN",
    card_boundary_algorithm_version: scanner.CARD_BOUNDARY_ALGORITHM_VERSION || "UNKNOWN",
    document_ready_state: readyState,
    is_top_frame: isTop,
    scanner_available: scannerAvailable,
    supported_frame_ready: isTop && scannerAvailable && readyState !== "loading",
    supported_scan_entry: scannerAvailable,
    supported_paired_overlay_probe: typeof scanner.capturePairedOverlayBaseline === "function"
      && typeof scanner.capturePairedOverlayAfter === "function",
    text_exported: false,
  };
}

function isAllowedBossOrigin() {
  return window.location.protocol === "https:"
    && (window.location.hostname === BOSS_ALLOWED_HOST || window.location.hostname.endsWith(`.${BOSS_ALLOWED_HOST}`));
}

function validateReadonlyMessage(message) {
  if (!message || typeof message !== "object") return "MESSAGE_NOT_OBJECT";
  if (message.schema_version !== "extension_message.v1") return "INVALID_MESSAGE_SCHEMA";
  if (message.sender !== "background") return "INVALID_MESSAGE_SENDER";
  if (![
    "READONLY_SCAN",
    "PAIRED_OVERLAY_BASELINE_CAPTURE",
    "PAIRED_OVERLAY_AFTER_CAPTURE",
    "PAIRED_OVERLAY_CANCEL",
    "PAGE_IDENTITY",
    "READINESS_PROBE",
  ].includes(message.type)) return "UNKNOWN_MESSAGE_TYPE";
  if (JSON.stringify(message).length > MAX_MESSAGE_BYTES) return "MESSAGE_TOO_LARGE";
  if (!isAllowedBossOrigin()) return "UNSUPPORTED_ORIGIN";
  return "";
}

function sendReadonlyScan(message, sendResponse) {
  if (!isTopFrame()) {
    sendResponse({
      ok: false,
      kind: "contract",
      error_code: "NON_TOP_FRAME_IGNORED",
      page_identity: currentPageIdentity(),
    });
    return false;
  }
  if (!window.BossDomCalibration || typeof window.BossDomCalibration.scanDomCalibration !== "function") {
    sendResponse({
      ok: false,
      kind: "contract",
      error_code: "READONLY_SCANNER_NOT_LOADED",
      page_identity: currentPageIdentity(),
    });
    return false;
  }
  const options = {
    calibration_scene: message && message.payload ? message.payload.calibration_scene : "",
  };
  window.BossDomCalibration.scanDomCalibration(document, window, options)
    .then((report) => {
      const privacy = report && report.privacy_validation_result ? report.privacy_validation_result : { ok: false };
      if (!privacy.ok) {
        sendResponse({
          ok: false,
          kind: "privacy",
          error_code: "PRIVACY_VALIDATION_FAILED",
          blocked_categories: privacy.blocked_categories || [],
          page_identity: currentPageIdentity(),
        });
        return;
      }
      sendResponse({ ok: true, data: report, page_identity: currentPageIdentity() });
    })
    .catch((error) => sendResponse({
      ok: false,
      kind: "contract",
      error_code: "READONLY_SCAN_FAILED",
      error: error && error.message ? error.message : "read-only scan failed",
      page_identity: currentPageIdentity(),
    }));
  return true;
}

function sendPairedOverlayBaseline(message, sendResponse) {
  if (!isTopFrame()) {
    sendResponse({ ok: false, error_code: "NON_TOP_FRAME_IGNORED", page_identity: currentPageIdentity() });
    return false;
  }
  const scanner = window.BossDomCalibration || {};
  if (typeof scanner.capturePairedOverlayBaseline !== "function") {
    sendResponse({ ok: false, error_code: "PAIRED_OVERLAY_PROBE_NOT_LOADED", page_identity: currentPageIdentity() });
    return false;
  }
  scanner.capturePairedOverlayBaseline(document, window, message.payload || {})
    .then((result) => {
      if (result && result.ok === true && result._private_session) {
        activePairedOverlaySession = {
          pair_id: result.pair_id,
          private_session: result._private_session,
        };
      } else {
        activePairedOverlaySession = null;
      }
      const publicResult = { ...(result || {}) };
      delete publicResult._private_session;
      sendResponse({ ok: publicResult.ok === true, data: publicResult, page_identity: currentPageIdentity(), error_code: publicResult.error_code || "" });
    })
    .catch((error) => {
      activePairedOverlaySession = null;
      sendResponse({
        ok: false,
        error_code: "PAIRED_OVERLAY_BASELINE_FAILED",
        error: error && error.message ? error.message : "paired baseline failed",
        page_identity: currentPageIdentity(),
      });
    });
  return true;
}

function sendPairedOverlayAfter(message, sendResponse) {
  if (!isTopFrame()) {
    sendResponse({ ok: false, error_code: "NON_TOP_FRAME_IGNORED", page_identity: currentPageIdentity() });
    return false;
  }
  const scanner = window.BossDomCalibration || {};
  const pairId = message && message.payload ? String(message.payload.pair_id || "") : "";
  if (!activePairedOverlaySession || activePairedOverlaySession.pair_id !== pairId) {
    sendResponse({ ok: false, error_code: "PAIR_CONTEXT_CHANGED", page_identity: currentPageIdentity() });
    return false;
  }
  if (typeof scanner.capturePairedOverlayAfter !== "function") {
    activePairedOverlaySession = null;
    sendResponse({ ok: false, error_code: "PAIRED_OVERLAY_PROBE_NOT_LOADED", page_identity: currentPageIdentity() });
    return false;
  }
  scanner.capturePairedOverlayAfter(document, window, activePairedOverlaySession.private_session, message.payload || {})
    .then((report) => {
      activePairedOverlaySession = null;
      const candidateVisibleFields = report && report._candidate_visible_fields ? report._candidate_visible_fields : null;
      const publicReport = { ...(report || {}) };
      delete publicReport._candidate_visible_fields;
      const privacy = publicReport && publicReport.privacy_validation_result ? publicReport.privacy_validation_result : { ok: false };
      if (!privacy.ok) {
        sendResponse({
          ok: false,
          error_code: "PRIVACY_VALIDATION_FAILED",
          blocked_categories: privacy.blocked_categories || [],
          page_identity: currentPageIdentity(),
        });
        return;
      }
      sendResponse({
        ok: true,
        data: publicReport,
        candidate_visible_fields: candidateVisibleFields,
        page_identity: currentPageIdentity(),
      });
    })
    .catch((error) => {
      activePairedOverlaySession = null;
      sendResponse({
        ok: false,
        error_code: "PAIRED_OVERLAY_AFTER_FAILED",
        error: error && error.message ? error.message : "paired after failed",
        page_identity: currentPageIdentity(),
      });
    });
  return true;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const validationError = validateReadonlyMessage(message);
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
    const readiness = readonlyReadiness();
    sendResponse({
      ok: readiness.supported_frame_ready === true,
      error_code: readiness.supported_frame_ready === true ? "" : (readiness.scanner_available ? "PAGE_NOT_READY" : "CONTENT_SCRIPT_NOT_READY"),
      readiness,
      page_identity: currentPageIdentity(),
    });
    return false;
  }
  if (message.type === "READONLY_SCAN") return sendReadonlyScan(message, sendResponse);
  if (message.type === "PAIRED_OVERLAY_BASELINE_CAPTURE") return sendPairedOverlayBaseline(message, sendResponse);
  if (message.type === "PAIRED_OVERLAY_AFTER_CAPTURE") return sendPairedOverlayAfter(message, sendResponse);
  if (message.type === "PAIRED_OVERLAY_CANCEL") {
    activePairedOverlaySession = null;
    sendResponse({ ok: true, pair_status: "PAIR_CANCELLED", page_identity: currentPageIdentity() });
    return false;
  }
  return false;
});
