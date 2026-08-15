const BOSS_ALLOWED_HOST = "zhipin.com";
const MAX_MESSAGE_BYTES = 64 * 1024;
const CONTENT_BRIDGE_VERSION = "m2a-content-bridge-v2";
const RESUME_CANVAS_CAPTURE_SCHEMA_VERSION = "resume_canvas_frame.v1";
const RESUME_CANVAS_MIN_WIDTH = 120;
const RESUME_CANVAS_MIN_HEIGHT = 120;
const RESUME_CANVAS_CAPTURE_TIMEOUT_MS = 5000;
let activePairedOverlaySession = null;
let activeGraphicalRegionSelectionSession = null;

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
  const fieldReaderAvailable = typeof scanner.readCurrentVisibleCandidateFields === "function";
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
    supported_candidate_visible_field_reader: isTop && fieldReaderAvailable && readyState !== "loading",
    supported_paired_overlay_probe: typeof scanner.capturePairedOverlayBaseline === "function"
      && typeof scanner.capturePairedOverlayAfter === "function",
    supported_redacted_dom_structure_diagnostic: typeof scanner.captureRedactedDomStructureDiagnostic === "function",
    supported_redacted_dom_structure_diagnostic_v2: typeof scanner.captureRedactedDomStructureDiagnosticV2 === "function",
    supported_graphical_detail_region_selection: isTop && readyState !== "loading",
    supported_resume_canvas_capture: isTop && readyState !== "loading",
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
    "READ_CURRENT_VISIBLE_CANDIDATE_FIELDS",
    "PAGE_IDENTITY",
    "READINESS_PROBE",
    "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE",
    "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2",
    "START_GRAPHICAL_DETAIL_REGION_SELECTION",
    "CAPTURE_CURRENT_CANVAS_FRAME",
  ].includes(message.type)) return "UNKNOWN_MESSAGE_TYPE";
  if (JSON.stringify(message).length > MAX_MESSAGE_BYTES) return "MESSAGE_TOO_LARGE";
  if (!isAllowedBossOrigin()) return "UNSUPPORTED_ORIGIN";
  return "";
}

function normalizedViewport() {
  const root = document.documentElement || {};
  const body = document.body || {};
  const width = Number(window.innerWidth || root.clientWidth || body.clientWidth || 0);
  const height = Number(window.innerHeight || root.clientHeight || body.clientHeight || 0);
  return {
    width: Number.isFinite(width) && width > 0 ? width : 0,
    height: Number.isFinite(height) && height > 0 ? height : 0,
    device_pixel_ratio: Number(window.devicePixelRatio || 1) || 1,
  };
}

function elementId(element) {
  if (!element || typeof element.getAttribute !== "function") return "";
  return String(element.getAttribute("id") || "");
}

function elementTag(element) {
  return String((element && element.tagName) || "").toLowerCase();
}

function elementRect(element) {
  if (!element || typeof element.getBoundingClientRect !== "function") {
    return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  }
  const rect = element.getBoundingClientRect();
  const width = Number(rect && rect.width || 0);
  const height = Number(rect && rect.height || 0);
  return {
    left: Number(rect && rect.left || 0),
    top: Number(rect && rect.top || 0),
    right: Number(rect && rect.right || 0),
    bottom: Number(rect && rect.bottom || 0),
    width,
    height,
  };
}

function rectIntersectsViewport(rect, viewport) {
  if (!rect || !viewport || rect.width <= 0 || rect.height <= 0) return false;
  return rect.right > 0 && rect.bottom > 0 && rect.left < viewport.width && rect.top < viewport.height;
}

function isElementVisiblyRenderable(element, windowRef) {
  const rect = elementRect(element);
  if (rect.width <= 0 || rect.height <= 0) return false;
  let current = element;
  while (current && current.nodeType !== 9) {
    const style = typeof windowRef.getComputedStyle === "function" ? windowRef.getComputedStyle(current) : null;
    if (style) {
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) return false;
    }
    current = current.parentElement;
  }
  return true;
}

function numericCanvasDimension(canvas, key) {
  const direct = Number(canvas && canvas[key] || 0);
  if (Number.isFinite(direct) && direct > 0) return direct;
  if (canvas && typeof canvas.getAttribute === "function") {
    const attr = Number(canvas.getAttribute(key) || 0);
    if (Number.isFinite(attr) && attr > 0) return attr;
  }
  return 0;
}

function resumeCanvasFailure(errorCode, extra = {}) {
  return {
    ok: false,
    error_code: errorCode || "RESUME_CANVAS_NOT_FOUND",
    schema_version: RESUME_CANVAS_CAPTURE_SCHEMA_VERSION,
    text_exported: false,
    selector_exported: false,
    dom_exported: false,
    storage_exported: false,
    ...extra,
  };
}

function resumeCanvasSuccess(frame, extra = {}) {
  return {
    ok: true,
    schema_version: RESUME_CANVAS_CAPTURE_SCHEMA_VERSION,
    frame,
    text_exported: false,
    selector_exported: false,
    dom_exported: false,
    storage_exported: false,
    ...extra,
  };
}

function resolveVisibleCandidateResumeCanvas(documentRef = document, windowRef = window, options = {}) {
  if (!isTopFrame()) return resumeCanvasFailure("RESUME_CANVAS_NOT_FOUND");
  if (!documentRef || typeof documentRef.querySelectorAll !== "function") return resumeCanvasFailure("RESUME_CANVAS_NOT_FOUND");
  const viewport = normalizedViewport();
  if (!viewport.width || !viewport.height) return resumeCanvasFailure("RESUME_CANVAS_NOT_VISIBLE");
  const minWidth = Number(options.min_width || RESUME_CANVAS_MIN_WIDTH);
  const minHeight = Number(options.min_height || RESUME_CANVAS_MIN_HEIGHT);
  const candidates = [];
  const rejected = {
    matched_structure: 0,
    zero_size: 0,
    not_visible: 0,
    outside_detail_region: 0,
  };
  Array.from(documentRef.querySelectorAll("canvas") || []).forEach((canvas) => {
    const container = canvas && canvas.parentElement;
    if (!canvas || !container) return;
    if (elementTag(canvas) !== "canvas" || elementTag(container) !== "div") return;
    if (elementId(canvas) !== "resume" || elementId(container) !== "resume") return;
    rejected.matched_structure += 1;
    if (typeof container.contains === "function" && !container.contains(canvas)) {
      rejected.outside_detail_region += 1;
      return;
    }
    const canvasRect = elementRect(canvas);
    const containerRect = elementRect(container);
    const canvasWidth = numericCanvasDimension(canvas, "width");
    const canvasHeight = numericCanvasDimension(canvas, "height");
    if (!canvasWidth || !canvasHeight || canvasRect.width <= 0 || canvasRect.height <= 0) {
      rejected.zero_size += 1;
      return;
    }
    if (canvasWidth < minWidth || canvasHeight < minHeight || canvasRect.width < minWidth || canvasRect.height < minHeight) {
      rejected.zero_size += 1;
      return;
    }
    if (!isElementVisiblyRenderable(canvas, windowRef) || !isElementVisiblyRenderable(container, windowRef)) {
      rejected.not_visible += 1;
      return;
    }
    if (!rectIntersectsViewport(canvasRect, viewport) || !rectIntersectsViewport(containerRect, viewport)) {
      rejected.outside_detail_region += 1;
      return;
    }
    const containerHeight = Number(container.scrollHeight || container.clientHeight || containerRect.height || 0);
    if (containerHeight < canvasRect.height) {
      rejected.outside_detail_region += 1;
      return;
    }
    candidates.push({
      canvas,
      container,
      metadata: {
        schema_version: "resume_canvas_target.v1",
        canvas_width: canvasWidth,
        canvas_height: canvasHeight,
        display_width: Math.round(canvasRect.width),
        display_height: Math.round(canvasRect.height),
        container_display_height: Math.round(containerRect.height),
        container_content_height: Math.round(containerHeight),
        viewport_width: Math.round(viewport.width),
        viewport_height: Math.round(viewport.height),
        device_pixel_ratio: viewport.device_pixel_ratio,
        target_signal: "div#resume > canvas#resume",
        real_selector_frozen: false,
        text_exported: false,
        selector_exported: false,
        dom_exported: false,
      },
    });
  });
  if (candidates.length > 1) return resumeCanvasFailure("RESUME_CANVAS_AMBIGUOUS", { candidate_count: candidates.length });
  if (!candidates.length) {
    if (rejected.zero_size > 0) return resumeCanvasFailure("RESUME_CANVAS_ZERO_SIZE");
    if (rejected.not_visible > 0) return resumeCanvasFailure("RESUME_CANVAS_NOT_VISIBLE");
    if (rejected.outside_detail_region > 0) return resumeCanvasFailure("RESUME_CANVAS_OUTSIDE_DETAIL_REGION");
    return resumeCanvasFailure("RESUME_CANVAS_NOT_FOUND");
  }
  return { ok: true, ...candidates[0], candidate_count: 1 };
}

function blobToDataUrl(blob, FileReaderCtor) {
  if (typeof FileReaderCtor !== "function") return Promise.resolve(resumeCanvasFailure("CANVAS_FILE_READER_FAILED"));
  return new Promise((resolve) => {
    const reader = new FileReaderCtor();
    reader.onerror = () => resolve(resumeCanvasFailure("CANVAS_FILE_READER_FAILED"));
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/i.test(dataUrl)) {
        resolve(resumeCanvasFailure(dataUrl.startsWith("data:image/") ? "CANVAS_MIME_INVALID" : "CANVAS_DATA_URL_INVALID"));
        return;
      }
      resolve({ ok: true, data_url: dataUrl });
    };
    try {
      reader.readAsDataURL(blob);
    } catch (_error) {
      resolve(resumeCanvasFailure("CANVAS_FILE_READER_FAILED"));
    }
  });
}

function canvasToPngBlob(canvas) {
  if (!canvas || typeof canvas.toBlob !== "function") {
    return Promise.resolve(resumeCanvasFailure("CANVAS_SERIALIZATION_UNAVAILABLE"));
  }
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          resolve(resumeCanvasFailure("CANVAS_BLOB_EMPTY"));
          return;
        }
        resolve({ ok: true, blob });
      }, "image/png");
    } catch (error) {
      const name = String(error && error.name || "");
      const message = String(error && error.message || "");
      if (name === "SecurityError" || /taint|cross-origin|origin/i.test(message)) {
        resolve(resumeCanvasFailure("CANVAS_ORIGIN_TAINTED"));
        return;
      }
      if (name === "InvalidStateError" || /transferred|offscreen|detached/i.test(message)) {
        resolve(resumeCanvasFailure("CANVAS_CONTROL_TRANSFERRED"));
        return;
      }
      resolve(resumeCanvasFailure("CANVAS_SERIALIZATION_UNAVAILABLE"));
    }
  });
}

function withCanvasCaptureTimeout(promise, timeoutMs) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };
    const timer = setTimeout(() => finish(resumeCanvasFailure("CANVAS_CAPTURE_TIMEOUT")), timeoutMs);
    promise.then(finish, () => finish(resumeCanvasFailure("CANVAS_SERIALIZATION_UNAVAILABLE")));
  });
}

async function captureCurrentResumeCanvasFrame(documentRef = document, windowRef = window, options = {}) {
  const requestId = typeof options.request_id === "string" ? options.request_id.slice(0, 80) : "";
  const resolved = resolveVisibleCandidateResumeCanvas(documentRef, windowRef, options);
  if (!resolved.ok) return { ...resolved, request_id: requestId };
  const timeoutMs = Number(options.timeout_ms || RESUME_CANVAS_CAPTURE_TIMEOUT_MS);
  const maxBytes = Number(options.max_segment_bytes || 3 * 1024 * 1024);
  const blobResult = await withCanvasCaptureTimeout(canvasToPngBlob(resolved.canvas), timeoutMs);
  if (!blobResult.ok) return { ...blobResult, request_id: requestId, target: resolved.metadata };
  const blob = blobResult.blob;
  const byteSize = Number(blob && blob.size || 0);
  if (!byteSize) return { ...resumeCanvasFailure("CANVAS_BLOB_EMPTY"), request_id: requestId, target: resolved.metadata };
  if (byteSize > maxBytes) return { ...resumeCanvasFailure("CANVAS_BLOB_TOO_LARGE"), request_id: requestId, target: resolved.metadata, byte_size: byteSize };
  if (String(blob.type || "").toLowerCase() !== "image/png") {
    return { ...resumeCanvasFailure("CANVAS_MIME_INVALID"), request_id: requestId, target: resolved.metadata };
  }
  const FileReaderCtor = typeof windowRef.FileReader === "function"
    ? windowRef.FileReader
    : (typeof FileReader === "function" ? FileReader : null);
  const dataUrlResult = await withCanvasCaptureTimeout(blobToDataUrl(blob, FileReaderCtor), timeoutMs);
  if (!dataUrlResult.ok) return { ...dataUrlResult, request_id: requestId, target: resolved.metadata };
  return resumeCanvasSuccess({
    data_url: dataUrlResult.data_url,
    mime_type: "image/png",
    byte_size: byteSize,
    canvas_width: resolved.metadata.canvas_width,
    canvas_height: resolved.metadata.canvas_height,
    display_width: resolved.metadata.display_width,
    display_height: resolved.metadata.display_height,
    target: resolved.metadata,
    raw_screenshot_persisted: false,
    canvas_image_persisted: false,
  }, {
    request_id: requestId,
    real_selector_frozen: false,
  });
}

function graphicalSelectionFailure(errorCode) {
  return {
    ok: false,
    error_code: errorCode || "REGION_NOT_SELECTED",
    region_selection: {
      schema_version: "graphical_detail_region_selection.v1",
      selected: false,
      text_exported: false,
      selector_exported: false,
      dom_exported: false,
    },
    page_identity: currentPageIdentity(),
  };
}

function removeGraphicalSelectionOverlay(session) {
  if (!session) return;
  const overlay = session.overlay;
  const handleKeydown = session.handleKeydown;
  if (overlay && typeof overlay.removeEventListener === "function") {
    overlay.removeEventListener("mousedown", session.handleMouseDown, true);
    overlay.removeEventListener("mousemove", session.handleMouseMove, true);
    overlay.removeEventListener("mouseup", session.handleMouseUp, true);
    overlay.removeEventListener("click", session.handleBlockPageEvent, true);
    overlay.removeEventListener("dblclick", session.handleBlockPageEvent, true);
    overlay.removeEventListener("contextmenu", session.handleBlockPageEvent, true);
  }
  if (typeof window.removeEventListener === "function" && handleKeydown) {
    window.removeEventListener("keydown", handleKeydown, true);
  }
  if (overlay && typeof overlay.remove === "function") overlay.remove();
}

function suppressGraphicalSelectionTailEvents(stopPageEvent) {
  if (typeof window.addEventListener !== "function" || typeof window.removeEventListener !== "function") return;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    window.removeEventListener("click", blocker, true);
    window.removeEventListener("dblclick", blocker, true);
    window.removeEventListener("contextmenu", blocker, true);
  };
  const blocker = (event) => {
    stopPageEvent(event);
    release();
  };
  window.addEventListener("click", blocker, true);
  window.addEventListener("dblclick", blocker, true);
  window.addEventListener("contextmenu", blocker, true);
  if (typeof setTimeout === "function") setTimeout(release, 0);
}

function startGraphicalDetailRegionSelection(payload = {}) {
  if (!isTopFrame()) return Promise.resolve(graphicalSelectionFailure("UNSUPPORTED_PAGE"));
  if (!document.body || typeof document.createElement !== "function") {
    return Promise.resolve(graphicalSelectionFailure("UNSUPPORTED_PAGE"));
  }
  if (activeGraphicalRegionSelectionSession) {
    return Promise.resolve(graphicalSelectionFailure("CAPTURE_ALREADY_IN_PROGRESS"));
  }
  const viewport = normalizedViewport();
  if (!viewport.width || !viewport.height) return Promise.resolve(graphicalSelectionFailure("UNSUPPORTED_PAGE"));
  const minWidth = Math.max(1, Number(payload.min_width || 80));
  const minHeight = Math.max(1, Number(payload.min_height || 80));
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    const box = document.createElement("div");
    const hint = document.createElement("div");
    overlay.className = "boss-graphical-detail-region-overlay";
    overlay.setAttribute("role", "presentation");
    Object.assign(overlay.style, {
      position: "fixed",
      inset: "0",
      zIndex: "2147483647",
      cursor: "crosshair",
      background: "rgba(8, 127, 130, 0.08)",
      pointerEvents: "auto",
      userSelect: "none",
    });
    box.className = "boss-graphical-detail-region-box";
    Object.assign(box.style, {
      position: "fixed",
      display: "none",
      border: "2px solid #087f82",
      background: "rgba(8, 127, 130, 0.14)",
      pointerEvents: "none",
    });
    hint.className = "boss-graphical-detail-region-hint";
    hint.textContent = "拖拽选择候选人详情区域，Esc 取消";
    Object.assign(hint.style, {
      position: "fixed",
      left: "12px",
      top: "12px",
      padding: "8px 10px",
      borderRadius: "6px",
      color: "#fff",
      background: "rgba(23, 33, 43, 0.92)",
      fontSize: "13px",
      pointerEvents: "none",
    });
    overlay.appendChild(box);
    overlay.appendChild(hint);

    let startX = 0;
    let startY = 0;
    let dragging = false;
    let settled = false;

    const stopPageEvent = (event) => {
      if (!event) return;
      if (typeof event.preventDefault === "function") event.preventDefault();
      if (typeof event.stopPropagation === "function") event.stopPropagation();
    };
    const clamp = (value, min, max) => Math.max(min, Math.min(max, Number(value || 0)));
    const renderBox = (x1, y1, x2, y2) => {
      const left = Math.min(x1, x2);
      const top = Math.min(y1, y2);
      const width = Math.abs(x2 - x1);
      const height = Math.abs(y2 - y1);
      box.style.display = "block";
      box.style.left = `${left}px`;
      box.style.top = `${top}px`;
      box.style.width = `${width}px`;
      box.style.height = `${height}px`;
    };
    const cleanup = () => {
      removeGraphicalSelectionOverlay(activeGraphicalRegionSelectionSession);
      activeGraphicalRegionSelectionSession = null;
    };
    const finish = (response) => {
      if (settled) return;
      settled = true;
      suppressGraphicalSelectionTailEvents(stopPageEvent);
      cleanup();
      resolve(response);
    };
    const handleMouseDown = (event) => {
      stopPageEvent(event);
      dragging = true;
      startX = clamp(event && event.clientX, 0, viewport.width);
      startY = clamp(event && event.clientY, 0, viewport.height);
      renderBox(startX, startY, startX, startY);
    };
    const handleMouseMove = (event) => {
      if (!dragging) return;
      stopPageEvent(event);
      renderBox(startX, startY, clamp(event && event.clientX, 0, viewport.width), clamp(event && event.clientY, 0, viewport.height));
    };
    const handleMouseUp = (event) => {
      if (!dragging) return;
      stopPageEvent(event);
      dragging = false;
      const endX = clamp(event && event.clientX, 0, viewport.width);
      const endY = clamp(event && event.clientY, 0, viewport.height);
      const left = Math.min(startX, endX);
      const top = Math.min(startY, endY);
      const width = Math.abs(endX - startX);
      const height = Math.abs(endY - startY);
      if (width < minWidth || height < minHeight) {
        finish(graphicalSelectionFailure("REGION_TOO_SMALL"));
        return;
      }
      finish({
        ok: true,
        region_selection: {
          schema_version: "graphical_detail_region_selection.v1",
          selected: true,
          region: {
            x: Math.round(left),
            y: Math.round(top),
            width: Math.round(width),
            height: Math.round(height),
            viewport_width: Math.round(viewport.width),
            viewport_height: Math.round(viewport.height),
            device_pixel_ratio: viewport.device_pixel_ratio,
          },
          text_exported: false,
          selector_exported: false,
          dom_exported: false,
        },
        page_identity: currentPageIdentity(),
      });
    };
    const handleKeydown = (event) => {
      if (event && event.key === "Escape") {
        stopPageEvent(event);
        finish(graphicalSelectionFailure("REGION_NOT_SELECTED"));
      }
    };

    activeGraphicalRegionSelectionSession = {
      overlay,
      handleMouseDown,
      handleMouseMove,
      handleMouseUp,
      handleBlockPageEvent: stopPageEvent,
      handleKeydown,
    };
    overlay.addEventListener("mousedown", handleMouseDown, true);
    overlay.addEventListener("mousemove", handleMouseMove, true);
    overlay.addEventListener("mouseup", handleMouseUp, true);
    overlay.addEventListener("click", stopPageEvent, true);
    overlay.addEventListener("dblclick", stopPageEvent, true);
    overlay.addEventListener("contextmenu", stopPageEvent, true);
    if (typeof window.addEventListener === "function") window.addEventListener("keydown", handleKeydown, true);
    document.body.appendChild(overlay);
  });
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

function candidateVisibleFieldCount(payload) {
  if (!payload || typeof payload !== "object") return 0;
  const fields = payload.fields && typeof payload.fields === "object" ? payload.fields : {};
  const fieldCount = Object.keys(fields).reduce((total, key) => {
    const value = fields[key];
    if (Array.isArray(value)) return total + value.filter((item) => item && item.value).length;
    return total + (value && value.value ? 1 : 0);
  }, 0);
  const workCount = Array.isArray(payload.work_experiences)
    ? payload.work_experiences.reduce((total, item) => total + ["company", "role", "department", "tenure", "description"].filter((key) => item && item[key]).length + (Array.isArray(item && item.skill_tags) ? item.skill_tags.length : 0), 0)
    : 0;
  const projectCount = Array.isArray(payload.project_experiences)
    ? payload.project_experiences.reduce((total, item) => total + ["project_name", "role", "tenure", "description"].filter((key) => item && item[key]).length, 0)
    : 0;
  const educationCount = Array.isArray(payload.education_experiences)
    ? payload.education_experiences.reduce((total, item) => total + ["school", "major", "degree", "tenure"].filter((key) => item && item[key]).length, 0)
    : 0;
  return Number(payload.field_count || 0) || fieldCount + workCount + projectCount + educationCount;
}

function contentCandidateVisiblePipeline(raw, candidateVisibleFields) {
  const pipeline = raw && typeof raw === "object" ? { ...raw } : {};
  const count = candidateVisibleFieldCount(candidateVisibleFields);
  const acceptedCount = Number(pipeline.accepted_unique_field_count || pipeline.accepted_field_count || pipeline.extract_accepted_field_count || count || 0);
  const perFieldCandidateCounts = pipeline.per_field_candidate_counts && typeof pipeline.per_field_candidate_counts === "object" ? { ...pipeline.per_field_candidate_counts } : {};
  const perFieldAcceptedCounts = pipeline.per_field_accepted_counts && typeof pipeline.per_field_accepted_counts === "object" ? { ...pipeline.per_field_accepted_counts } : {};
  const rejectionReasonCounts = pipeline.rejection_reason_counts && typeof pipeline.rejection_reason_counts === "object" ? { ...pipeline.rejection_reason_counts } : {};
  return {
    schema_version: "candidate_visible_fields_pipeline.v2",
    captured_at: typeof pipeline.captured_at === "string" ? pipeline.captured_at : "",
    extract_invoked: pipeline.extract_invoked === true,
    qualified_detail_root_count: Number(pipeline.qualified_detail_root_count || 0),
    scanned_visible_node_count: Number(pipeline.scanned_visible_node_count || 0),
    raw_field_candidate_count: Number(pipeline.raw_field_candidate_count || 0),
    eligible_text_block_count: Number(pipeline.eligible_text_block_count || 0),
    parser_version: typeof pipeline.parser_version === "string" ? pipeline.parser_version.slice(0, 80) : "candidate-visible-fields-parser-v2",
    provenance_consistent: pipeline.provenance_consistent !== false,
    identity_zone_candidate_count: Number(pipeline.identity_zone_candidate_count || 0),
    identity_zone_qualified_count: Number(pipeline.identity_zone_qualified_count || 0),
    identity_zone_status: typeof pipeline.identity_zone_status === "string" ? pipeline.identity_zone_status.slice(0, 80) : "UNKNOWN",
    identity_zone_reason_code: typeof pipeline.identity_zone_reason_code === "string" ? pipeline.identity_zone_reason_code.slice(0, 120) : "",
    header_visible_node_count: Number(pipeline.header_visible_node_count || 0),
    interactive_control_excluded_count: Number(pipeline.interactive_control_excluded_count || 0),
    action_control_signal_excluded_count: Number(pipeline.action_control_signal_excluded_count || 0),
    extract_accepted_field_count: Number(pipeline.extract_accepted_field_count || acceptedCount),
    section_count: Number(pipeline.section_count || 0),
    section_count_total: Number(pipeline.section_count_total || pipeline.section_count || 0),
    heading_probe_candidate_count: Number(pipeline.heading_probe_candidate_count || 0),
    recognized_heading_count: Number(pipeline.recognized_heading_count || 0),
    recognized_job_expectation_heading_count: Number(pipeline.recognized_job_expectation_heading_count || 0),
    recognized_personal_description_heading_count: Number(pipeline.recognized_personal_description_heading_count || 0),
    recognized_work_experience_heading_count: Number(pipeline.recognized_work_experience_heading_count || 0),
    recognized_project_experience_heading_count: Number(pipeline.recognized_project_experience_heading_count || 0),
    recognized_education_experience_heading_count: Number(pipeline.recognized_education_experience_heading_count || 0),
    recognized_skills_heading_count: Number(pipeline.recognized_skills_heading_count || 0),
    deduplicated_heading_count: Number(pipeline.deduplicated_heading_count || 0),
    section_boundary_local_wrapper_count: Number(pipeline.section_boundary_local_wrapper_count || 0),
    section_boundary_dom_interval_count: Number(pipeline.section_boundary_dom_interval_count || 0),
    section_discovery_failed_reason: typeof pipeline.section_discovery_failed_reason === "string" ? pipeline.section_discovery_failed_reason.slice(0, 120) : "",
    header_candidate_count: Number(pipeline.header_candidate_count || 0),
    header_token_count: Number(pipeline.header_token_count || 0),
    job_expectation_candidate_count: Number(pipeline.job_expectation_candidate_count || 0),
    personal_description_candidate_count: Number(pipeline.personal_description_candidate_count || 0),
    work_experience_candidate_count: Number(pipeline.work_experience_candidate_count || 0),
    project_experience_candidate_count: Number(pipeline.project_experience_candidate_count || 0),
    education_experience_candidate_count: Number(pipeline.education_experience_candidate_count || 0),
    skills_candidate_count: Number(pipeline.skills_candidate_count || 0),
    section_entry_count_total: Number(pipeline.section_entry_count_total || 0),
    raw_candidate_count_total: Number(pipeline.raw_candidate_count_total || pipeline.raw_field_candidate_count || 0),
    unknown_section_candidate_count: Number(pipeline.unknown_section_candidate_count || 0),
    cross_section_rejected_count: Number(pipeline.cross_section_rejected_count || 0),
    section_scope_rejected_count: Number(pipeline.section_scope_rejected_count || 0),
    rejected_source_count: Number(pipeline.rejected_source_count || 0),
    field_shape_rejected_count: Number(pipeline.field_shape_rejected_count || 0),
    ambiguous_assignment_rejected_count: Number(pipeline.ambiguous_assignment_rejected_count || 0),
    rejected_duplicate_count: Number(pipeline.rejected_duplicate_count || 0),
    per_field_candidate_counts: perFieldCandidateCounts,
    per_field_accepted_counts: perFieldAcceptedCounts,
    rejection_reason_counts: rejectionReasonCounts,
    accepted_field_count: Number(pipeline.accepted_field_count || acceptedCount),
    accepted_unique_field_count: acceptedCount,
    final_unique_field_count: acceptedCount,
    content_payload_field_count: count,
    background_received_field_count: 0,
    session_saved_field_count: 0,
    status_returned_field_count: 0,
    panel_rendered_field_count: 0,
    pipeline_count_conservation_status: acceptedCount === count ? "OK" : "PIPELINE_COUNT_MISMATCH",
    pipeline_count_mismatch_reason: acceptedCount === count ? "" : "CONTENT_PAYLOAD_COUNT_MISMATCH",
    failure_stage: pipeline.failure_stage || (count > 0 ? "" : "CONTENT"),
    failure_code: pipeline.failure_code || (count > 0 ? "" : "NO_CONTENT_VISIBLE_FIELDS"),
    text_exported: false,
    selector_exported: false,
    dom_exported: false,
  };
}

function directFieldReadStatus(reasonCode, extra = {}) {
  const fieldCount = Number(extra.extracted_field_count || 0);
  return {
    schema_version: "candidate_visible_field_read_status.v1",
    reader_invoked: extra.reader_invoked === true,
    content_response_received: extra.content_response_received === true,
    extracted_field_count: fieldCount,
    background_field_count: Number(extra.background_field_count || 0),
    side_panel_field_count: Number(extra.side_panel_field_count || 0),
    reason_code: reasonCode || "UNEXPECTED_READ_ERROR",
    text_exported: false,
    selector_exported: false,
    dom_exported: false,
  };
}

function sendCurrentVisibleCandidateFields(_message, sendResponse) {
  if (!isTopFrame()) {
    sendResponse({
      ok: false,
      error_code: "UNSUPPORTED_PAGE",
      reader_status: directFieldReadStatus("UNSUPPORTED_PAGE"),
      page_identity: currentPageIdentity(),
    });
    return false;
  }
  const scanner = window.BossDomCalibration || {};
  if (typeof scanner.readCurrentVisibleCandidateFields !== "function") {
    sendResponse({
      ok: false,
      error_code: "READER_NOT_AVAILABLE",
      reader_status: directFieldReadStatus("READER_NOT_AVAILABLE"),
      page_identity: currentPageIdentity(),
    });
    return false;
  }
  Promise.resolve()
    .then(() => scanner.readCurrentVisibleCandidateFields(document, window, { captured_at: new Date().toISOString() }))
    .then((result) => {
      const candidateVisibleFields = result && result.candidate_visible_fields ? result.candidate_visible_fields : null;
      const candidateVisiblePipeline = contentCandidateVisiblePipeline(result && result.candidate_visible_fields_pipeline, candidateVisibleFields);
      const count = candidateVisibleFieldCount(candidateVisibleFields);
      const reasonCode = result && result.reason_code ? result.reason_code : (count > 0 ? "OK" : "NO_FIELDS_EXTRACTED");
      const ok = result && result.ok === true && count > 0;
      sendResponse({
        ok,
        error_code: ok ? "" : reasonCode,
        candidate_visible_fields: candidateVisibleFields,
        candidate_visible_fields_pipeline: candidateVisiblePipeline,
        reader_status: directFieldReadStatus(reasonCode, {
          reader_invoked: result && result.reader_invoked === true,
          content_response_received: true,
          extracted_field_count: count,
        }),
        page_identity: currentPageIdentity(),
      });
    })
    .catch(() => sendResponse({
      ok: false,
      error_code: "UNEXPECTED_READ_ERROR",
      reader_status: directFieldReadStatus("UNEXPECTED_READ_ERROR", {
        reader_invoked: true,
        content_response_received: true,
      }),
      page_identity: currentPageIdentity(),
    }));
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
    .then((result) => {
      activePairedOverlaySession = null;
      const envelope = result && result.redacted_report ? result : { redacted_report: result || {}, candidate_visible_fields: null, candidate_visible_fields_pipeline: null };
      const candidateVisibleFields = envelope.candidate_visible_fields || null;
      const candidateVisiblePipeline = contentCandidateVisiblePipeline(envelope.candidate_visible_fields_pipeline, candidateVisibleFields);
      const publicReport = { ...(envelope.redacted_report || {}) };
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
        candidate_visible_fields_pipeline: candidateVisiblePipeline,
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

function sendRedactedDomStructureSample(message, sendResponse) {
  if (!isTopFrame()) {
    sendResponse({ ok: false, error_code: "NON_TOP_FRAME_IGNORED", page_identity: currentPageIdentity() });
    return false;
  }
  const scanner = window.BossDomCalibration || {};
  if (typeof scanner.captureRedactedDomStructureDiagnostic !== "function") {
    sendResponse({ ok: false, error_code: "REDACTED_DOM_STRUCTURE_DIAGNOSTIC_NOT_LOADED", page_identity: currentPageIdentity() });
    return false;
  }
  scanner.captureRedactedDomStructureDiagnostic(document, window, message.payload || {})
    .then((result) => {
      if (!result || result.ok !== true || !result.data) {
        sendResponse({
          ok: false,
          error_code: (result && result.error_code) || "DOM_STRUCTURE_DIAGNOSTIC_FAILED",
          diagnostic_only: true,
          counts_for_evidence: false,
          real_selector_frozen: false,
          page_identity: currentPageIdentity(),
        });
        return;
      }
      sendResponse({
        ok: true,
        data: result.data,
        diagnostic_only: true,
        counts_for_evidence: false,
        real_selector_frozen: false,
        page_identity: currentPageIdentity(),
      });
    })
    .catch((error) => sendResponse({
      ok: false,
      error_code: "DOM_STRUCTURE_DIAGNOSTIC_FAILED",
      error: error && error.message ? error.message : "redacted DOM structure diagnostic failed",
      diagnostic_only: true,
      counts_for_evidence: false,
      real_selector_frozen: false,
      page_identity: currentPageIdentity(),
    }));
  return true;
}

function sendRedactedDomStructureSampleV2(message, sendResponse) {
  if (!isTopFrame()) {
    sendResponse({ ok: false, error_code: "NON_TOP_FRAME_IGNORED", page_identity: currentPageIdentity() });
    return false;
  }
  const scanner = window.BossDomCalibration || {};
  if (typeof scanner.captureRedactedDomStructureDiagnosticV2 !== "function") {
    sendResponse({ ok: false, error_code: "REDACTED_DOM_STRUCTURE_DIAGNOSTIC_V2_NOT_LOADED", page_identity: currentPageIdentity() });
    return false;
  }
  scanner.captureRedactedDomStructureDiagnosticV2(document, window, message.payload || {})
    .then((result) => {
      if (!result || result.ok !== true || !result.data) {
        sendResponse({
          ok: false,
          error_code: (result && result.error_code) || "V2_DOM_STRUCTURE_DIAGNOSTIC_FAILED",
          diagnostic_only: true,
          counts_for_evidence: false,
          real_selector_frozen: false,
          page_identity: currentPageIdentity(),
        });
        return;
      }
      sendResponse({
        ok: true,
        data: result.data,
        diagnostic_only: true,
        counts_for_evidence: false,
        real_selector_frozen: false,
        page_identity: currentPageIdentity(),
      });
    })
    .catch(() => sendResponse({
      ok: false,
      error_code: "V2_DOM_STRUCTURE_DIAGNOSTIC_FAILED",
      diagnostic_only: true,
      counts_for_evidence: false,
      real_selector_frozen: false,
      page_identity: currentPageIdentity(),
    }));
  return true;
}

function sendCurrentCanvasFrame(message, sendResponse) {
  if (!isTopFrame()) {
    sendResponse({
      ...resumeCanvasFailure("RESUME_CANVAS_NOT_FOUND"),
      request_id: message && message.payload ? String(message.payload.request_id || "").slice(0, 80) : "",
      page_identity: currentPageIdentity(),
    });
    return false;
  }
  captureCurrentResumeCanvasFrame(document, window, message.payload || {})
    .then((result) => sendResponse({
      ...result,
      page_identity: currentPageIdentity(),
    }))
    .catch(() => sendResponse({
      ...resumeCanvasFailure("CANVAS_SERIALIZATION_UNAVAILABLE"),
      request_id: message && message.payload ? String(message.payload.request_id || "").slice(0, 80) : "",
      page_identity: currentPageIdentity(),
    }));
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
  if (message.type === "READ_CURRENT_VISIBLE_CANDIDATE_FIELDS") return sendCurrentVisibleCandidateFields(message, sendResponse);
  if (message.type === "CAPTURE_CURRENT_CANVAS_FRAME") return sendCurrentCanvasFrame(message, sendResponse);
  if (message.type === "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE") return sendRedactedDomStructureSample(message, sendResponse);
  if (message.type === "EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2") return sendRedactedDomStructureSampleV2(message, sendResponse);
  if (message.type === "START_GRAPHICAL_DETAIL_REGION_SELECTION") {
    startGraphicalDetailRegionSelection(message.payload || {})
      .then(sendResponse)
      .catch(() => sendResponse(graphicalSelectionFailure("REGION_NOT_SELECTED")));
    return true;
  }
  if (message.type === "PAIRED_OVERLAY_CANCEL") {
    activePairedOverlaySession = null;
    sendResponse({ ok: true, pair_status: "PAIR_CANCELLED", page_identity: currentPageIdentity() });
    return false;
  }
  return false;
});
