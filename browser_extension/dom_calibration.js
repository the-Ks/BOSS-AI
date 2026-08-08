(function initDomCalibration(root, factory) {
  const exported = factory(root);
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossDomCalibration = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const LEGACY_REPORT_SCHEMA_VERSION = "dom_calibration_report.v1";
  const REPORT_SCHEMA_VERSION = "dom_calibration_report.v2";
  const EVIDENCE_SCHEMA_VERSION = "dom_calibration_evidence.v1";
  const SCANNER_VERSION = "m2a-readonly-scanner-v2";
  const PHASE_STATUS = "M2_A2_EVIDENCE_COLLECTION_READY";
  const EVIDENCE_STATUS = "CALIBRATION_EVIDENCE_INSUFFICIENT";
  const NEXT_REQUIRED_STATUS = "WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS";
  const MAX_CARDS = 8;
  const MAX_SELECTORS = 8;
  const FIELD_NAMES = [
    "platform_candidate_id",
    "display_name",
    "current_title",
    "expected_title",
    "location",
    "education",
    "experience_years",
    "salary_expectation",
    "age_or_age_range",
    "visible_experience_summary",
    "visible_skills",
    "activity_status",
    "candidate_card_boundary",
    "greeting_control_present",
    "greeting_control_visible",
    "greeting_control_disabled",
  ];
  const PRIVACY_RULES = [
    "No full DOM, innerHTML, complete page text, complete card text, screenshots, Cookie, Token, Storage, or request headers.",
    "Names are represented as MASKED_NAME or hash/type evidence only.",
    "Platform IDs are session-salted hashes; raw values and the session secret are never exported.",
    "Phone, email, WeChat-like handles, exact age text, URL query, and URL fragment are filtered.",
    "Selectors record attribute names, tag/role/structure, frame and global hit counts, confidence, and UNKNOWN reasons; they are not frozen in M2-A.2.",
    "Greeting control evidence is relative to a candidate-card boundary; generic full-page anchors are never operational selectors.",
    "Age evidence may be observed for display compatibility only; it is not used for AI input, candidate keys, snapshot hashes, or automatic hard filters.",
  ];
  const FILTERED_FIELDS = [
    "full_dom",
    "innerHTML",
    "innerText",
    "full_card_text",
    "phone",
    "email",
    "wechat",
    "exact_age_text",
    "cookie",
    "token",
    "storage",
    "headers",
    "screenshot",
    "url_query",
    "url_fragment",
  ];

  let sessionSecret = "";
  let previousHashedPlatformIds = [];

  function safeString(value, limit = 240) {
    const text = String(value || "").replace(/\s+/g, " ").trim();
    return text.length > limit ? `${text.slice(0, limit)}...` : text;
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function randomHex(byteCount = 8) {
    const bytes = new Uint8Array(byteCount);
    if (root.crypto && typeof root.crypto.getRandomValues === "function") {
      root.crypto.getRandomValues(bytes);
    } else if (typeof require === "function") {
      const crypto = require("crypto");
      const value = crypto.randomBytes(byteCount);
      for (let index = 0; index < bytes.length; index += 1) bytes[index] = value[index];
    } else {
      for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes).map((item) => item.toString(16).padStart(2, "0")).join("");
  }

  function sampleId(capturedAt) {
    return `m2a2-${String(capturedAt || nowIso()).replace(/[^0-9TZ]/g, "").slice(0, 16)}-${randomHex(6)}`;
  }

  function getSessionSecret() {
    if (sessionSecret) return sessionSecret;
    const bytes = new Uint8Array(32);
    if (root.crypto && typeof root.crypto.getRandomValues === "function") {
      root.crypto.getRandomValues(bytes);
    } else if (typeof require === "function") {
      const crypto = require("crypto");
      const value = crypto.randomBytes(32);
      for (let index = 0; index < bytes.length; index += 1) bytes[index] = value[index];
    } else {
      for (let index = 0; index < bytes.length; index += 1) {
        bytes[index] = Math.floor(Math.random() * 256);
      }
    }
    sessionSecret = Array.from(bytes).map((item) => item.toString(16).padStart(2, "0")).join("");
    return sessionSecret;
  }

  function fallbackHashHex(value) {
    let first = 2166136261;
    let second = 16777619;
    const text = String(value);
    for (let index = 0; index < text.length; index += 1) {
      const code = text.charCodeAt(index);
      first ^= code;
      first = Math.imul(first, 16777619);
      second ^= code + index;
      second = Math.imul(second, 2166136261);
    }
    return `${(first >>> 0).toString(16).padStart(8, "0")}${(second >>> 0).toString(16).padStart(8, "0")}`;
  }

  async function sha256Hex(value) {
    const text = String(value);
    if (root.crypto && root.crypto.subtle && typeof TextEncoder !== "undefined") {
      const data = new TextEncoder().encode(text);
      const digest = await root.crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(digest)).map((item) => item.toString(16).padStart(2, "0")).join("");
    }
    if (typeof require === "function") {
      const crypto = require("crypto");
      return crypto.createHash("sha256").update(text, "utf8").digest("hex");
    }
    return fallbackHashHex(text);
  }

  async function hashPlatformId(rawValue) {
    if (!rawValue) return "";
    return sha256Hex(`${getSessionSecret()}:${String(rawValue)}`);
  }

  function sanitizePathTemplate(rawUrl) {
    try {
      const url = new URL(String(rawUrl || ""), "https://unknown.local/");
      const segments = url.pathname.split("/").map((segment) => {
        if (!segment) return segment;
        if (/^\d{3,}$/.test(segment)) return "{numeric_id}";
        if (/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(segment)) return "{uuid}";
        if (/^[A-Za-z0-9_-]{16,}$/.test(segment)) return "{opaque_id}";
        if (/^\d+[A-Za-z_-]+\d+/.test(segment)) return "{mixed_id}";
        return segment;
      });
      return segments.join("/") || "/";
    } catch (_error) {
      return "UNKNOWN";
    }
  }

  function pageOrigin(rawUrl) {
    try {
      return new URL(String(rawUrl || ""), "https://unknown.local/").origin;
    } catch (_error) {
      return "UNKNOWN";
    }
  }

  function classifyTitle(title) {
    const value = safeString(title, 120);
    if (!value) return "EMPTY_TITLE";
    if (/BOSS|直聘|招聘|候选|牛人|推荐/.test(value)) return "BOSS_RECRUITING_TITLE";
    return "NON_EMPTY_TITLE";
  }

  function valueFormat(value) {
    const text = String(value || "");
    if (!text) return "UNKNOWN";
    if (/^\d+$/.test(text)) return "NUMERIC";
    if (/^[0-9a-f-]{16,}$/i.test(text)) return "HEX_OR_UUID_LIKE";
    if (/^[A-Za-z0-9_-]+$/.test(text)) return "OPAQUE_TOKEN";
    return "MIXED";
  }

  function exampleType(value, fieldName = "") {
    const text = safeString(value, 120);
    if (!text) return "UNKNOWN";
    if (fieldName === "display_name") return "MASKED_NAME";
    if (fieldName === "age_or_age_range") return "AGE_PRESENT_FILTERED";
    if (/^\d{1,3}\s*[-~]\s*\d{1,3}\s*K$/i.test(text) || /\d{1,3}K/.test(text)) return "SALARY_RANGE_K";
    if (/\d+\s*[-~]\s*\d+\s*年|年以/.test(text)) return "EXPERIENCE_RANGE";
    if (/本科|大专|硕士|博士|学历/.test(text)) return "EDUCATION_ENUM";
    if (/活跃|在线|刚刚|今日|昨日/.test(text)) return "ACTIVE_STATUS_TEXT";
    if (/\S/.test(text)) return "NON_EMPTY_TEXT";
    return "UNKNOWN";
  }

  function textOf(element) {
    if (!element) return "";
    return safeString(element.textContent || "", 800);
  }

  function isVisible(element, win) {
    if (!element || typeof element.getBoundingClientRect !== "function") return false;
    try {
      const style = win && typeof win.getComputedStyle === "function" ? win.getComputedStyle(element) : null;
      const rect = element.getBoundingClientRect();
      return (!style || (style.display !== "none" && style.visibility !== "hidden"))
        && rect.width >= 0
        && rect.height >= 0;
    } catch (_error) {
      return false;
    }
  }

  function isDisabled(element) {
    return !!(element && (
      element.disabled
      || element.getAttribute("disabled") != null
      || element.getAttribute("aria-disabled") === "true"
    ));
  }

  function looksDynamic(value) {
    const text = String(value || "");
    return /[0-9a-f]{8,}|_[0-9]+|-\d{3,}|css-[a-z0-9]{6,}|^_[A-Za-z0-9]{5,}$/i.test(text);
  }

  function countMatches(node, expression) {
    if (!node || !node.querySelectorAll) return 0;
    try {
      return node.querySelectorAll(expression).length;
    } catch (_error) {
      return 0;
    }
  }

  function structuralRelation(element, cardElement = null) {
    if (!element || !element.parentElement) {
      return {
        parent_tag: "UNKNOWN",
        depth_bucket: "UNKNOWN",
        sibling_same_tag_count: 0,
        relation_to_card: cardElement ? "card_relation_unknown" : "page_scoped",
      };
    }
    const tag = String(element.tagName || "").toLowerCase();
    let depth = 0;
    let cursor = element;
    while (cursor && cursor.parentElement && depth < 20) {
      depth += 1;
      cursor = cursor.parentElement;
      if (cardElement && cursor === cardElement) break;
    }
    const siblings = Array.from(element.parentElement.children || [])
      .filter((item) => String(item.tagName || "").toLowerCase() === tag).length;
    return {
      parent_tag: String(element.parentElement.tagName || "").toLowerCase() || "UNKNOWN",
      depth_bucket: depth <= 2 ? "shallow" : (depth <= 6 ? "medium" : "deep"),
      sibling_same_tag_count: siblings,
      relation_to_card: cardElement ? (cardElement.contains(element) ? "inside_candidate_card" : "outside_candidate_card") : "page_scoped",
    };
  }

  function selectorEvidence(element, fieldSource = "UNKNOWN", kind = "relative_node", scope = {}) {
    if (!element || !element.tagName) {
      return {
        selector_type: kind,
        expression: "UNKNOWN",
        match_count: 0,
        global_match_count: 0,
        frame_match_count: 0,
        within_card_match_count: 0,
        frame_index: typeof scope.frame_index === "number" ? scope.frame_index : 0,
        tag: "UNKNOWN",
        role: "",
        stable_class_tokens: [],
        allowed_attribute_names: [],
        structure_relation: structuralRelation(null, scope.card_element || null),
        unique: false,
        field_source: fieldSource,
        stability_judgement: "UNKNOWN",
        evidence: "No element available",
        contains_suspected_dynamic_value: false,
        confidence: "UNKNOWN",
        unknown_reason: "element_missing",
        frozen: false,
      };
    }
    const doc = element.ownerDocument || root.document;
    const frameDocument = scope.frame_document || doc;
    const cardElement = scope.card_element || null;
    const allDocuments = Array.isArray(scope.all_documents) && scope.all_documents.length ? scope.all_documents : [doc];
    const tag = String(element.tagName || "").toLowerCase();
    const role = element.getAttribute && element.getAttribute("role");
    const allowedAttrs = Array.from(element.attributes || [])
      .map((attribute) => attribute.name)
      .filter((name) => /^data-[a-z0-9_-]+$/i.test(name) || /^(role|aria-label|aria-disabled|href|title)$/i.test(name))
      .slice(0, 8);
    const dataAttrs = allowedAttrs.filter((name) => /^data-[a-z0-9_-]+$/i.test(name)).slice(0, 2);
    const classes = Array.from(element.classList || [])
      .filter((name) => /^[A-Za-z_-][A-Za-z0-9_-]{1,40}$/.test(name))
      .filter((name) => !looksDynamic(name))
      .slice(0, 4);
    let expression = tag || "element";
    let selectorType = "tag";
    if (dataAttrs.length) {
      expression = `${tag}${dataAttrs.map((name) => `[${name}]`).join("")}`;
      selectorType = "attribute";
    } else if (role) {
      expression = `${tag}[role="${safeString(role, 40)}"]`;
      selectorType = "role";
    } else if (classes.length) {
      expression = `${tag}.${classes.join(".")}`;
      selectorType = "class_combo";
    }
    const globalMatchCount = allDocuments.reduce((total, item) => total + countMatches(item, expression), 0);
    const frameMatchCount = countMatches(frameDocument, expression);
    const withinCardMatchCount = cardElement ? countMatches(cardElement, expression) : 0;
    const dynamic = Array.from(element.attributes || []).some((attribute) => looksDynamic(attribute.value));
    return {
      selector_type: selectorType,
      expression,
      match_count: globalMatchCount,
      global_match_count: globalMatchCount,
      frame_match_count: frameMatchCount,
      within_card_match_count: withinCardMatchCount,
      frame_index: typeof scope.frame_index === "number" ? scope.frame_index : 0,
      tag,
      role: role ? safeString(role, 40) : "",
      stable_class_tokens: classes,
      allowed_attribute_names: allowedAttrs,
      structure_relation: structuralRelation(element, cardElement),
      unique: globalMatchCount === 1,
      field_source: fieldSource,
      stability_judgement: dataAttrs.length ? "CANDIDATE_STABLE_ATTRIBUTE_NAME_ONLY" : "NEEDS_MULTI_SAMPLE_REVIEW",
      evidence: "Observed by read-only scanner; evidence only, not frozen in M2-A.2.",
      contains_suspected_dynamic_value: dynamic,
      confidence: dataAttrs.length ? "MEDIUM" : "LOW",
      unknown_reason: NEXT_REQUIRED_STATUS,
      frozen: false,
    };
  }

  function initialFieldMap() {
    const fields = {};
    FIELD_NAMES.forEach((field) => {
      fields[field] = {
        found: false,
        source: "UNKNOWN",
        selector_candidates: [],
        example_type: "UNKNOWN",
        confidence: "UNKNOWN",
        unknown_reason: "not_observed_or_not_calibrated",
      };
    });
    return fields;
  }

  function recordField(fields, fieldName, options = {}) {
    if (!fields[fieldName]) return;
    fields[fieldName] = {
      found: true,
      source: options.source || "text",
      selector_candidates: (options.selector ? [options.selector] : []).slice(0, MAX_SELECTORS),
      example_type: options.example_type || exampleType(options.value, fieldName),
      confidence: options.confidence || "LOW",
      unknown_reason: NEXT_REQUIRED_STATUS,
    };
  }

  function frameSummary(documentRef) {
    const frames = Array.from(documentRef.querySelectorAll ? documentRef.querySelectorAll("iframe") : []).slice(0, 20);
    const summary = [{ index: 0, same_origin: true, safely_accessible: true, kind: "top" }];
    frames.forEach((frame, index) => {
      let accessible = false;
      try {
        accessible = !!frame.contentDocument;
      } catch (_error) {
        accessible = false;
      }
      summary.push({ index: index + 1, same_origin: accessible, safely_accessible: accessible, kind: "iframe" });
    });
    return summary;
  }

  function accessibleDocuments(documentRef) {
    const documents = [{ index: 0, document: documentRef }];
    const frames = Array.from(documentRef.querySelectorAll ? documentRef.querySelectorAll("iframe") : []).slice(0, 20);
    frames.forEach((frame, index) => {
      try {
        if (frame.contentDocument) documents.push({ index: index + 1, document: frame.contentDocument });
      } catch (_error) {
        // Cross-origin frames are recorded in frameSummary only.
      }
    });
    return documents;
  }

  function candidateElements(documentRef) {
    if (!documentRef.querySelectorAll) return [];
    const candidates = [];
    const selectors = [
      "[data-candidate-id]",
      "[data-platform-candidate-id]",
      "[data-boss-candidate-id]",
      "[data-geek-id]",
      "[data-uid]",
      "[class*='candidate']",
      "[class*='geek']",
      "[class*='card']",
    ];
    selectors.forEach((selector) => {
      try {
        Array.from(documentRef.querySelectorAll(selector)).forEach((element) => {
          if (!candidates.includes(element)) candidates.push(element);
        });
      } catch (_error) {
        // Keep scanning other selectors.
      }
    });
    return candidates.slice(0, MAX_CARDS);
  }

  function greetingControls(scopeNode) {
    if (!scopeNode.querySelectorAll) return [];
    const targets = Array.from(scopeNode.querySelectorAll("button, a, [role='button']")).filter((element) => (
      /打招呼|沟通|联系/.test(textOf(element)) || /greet|hello|chat/i.test(
        `${element.getAttribute("aria-label") || ""} ${element.getAttribute("class") || ""}`,
      )
    ));
    return targets.slice(0, 20);
  }

  function groupCountsByFrame(items) {
    return items.reduce((result, item) => {
      const key = String(typeof item.frame_index === "number" ? item.frame_index : 0);
      result[key] = (result[key] || 0) + 1;
      return result;
    }, {});
  }

  function selectorStatusCounts(selectors) {
    const expressions = selectors.map((item) => String(item && item.expression ? item.expression : "UNKNOWN"));
    return expressions.reduce((result, expression) => {
      result[expression] = (result[expression] || 0) + 1;
      return result;
    }, {});
  }

  function evidenceFieldMap(fields) {
    return Object.keys(fields).reduce((result, fieldName) => {
      const field = fields[fieldName] || {};
      result[fieldName] = {
        found: field.found === true,
        source: field.source || "UNKNOWN",
        selector_candidate_count: Array.isArray(field.selector_candidates) ? field.selector_candidates.length : 0,
        value_exported: false,
        confidence: field.confidence || "UNKNOWN",
        unknown_reason: field.unknown_reason || NEXT_REQUIRED_STATUS,
      };
      return result;
    }, {});
  }

  async function buildCalibrationReport(snapshot, options = {}) {
    const fields = initialFieldMap();
    const cardSelectorCandidates = [];
    const hashedPlatformIds = [];
    const cards = Array.isArray(snapshot.cards) ? snapshot.cards.slice(0, MAX_CARDS) : [];
    for (const card of cards) {
      const selector = card.selector || {
        selector_type: "UNKNOWN",
        expression: "UNKNOWN",
        match_count: 0,
        unique: false,
        field_source: "candidate_card_boundary",
        stability_judgement: "UNKNOWN",
        evidence: "No selector evidence",
        contains_suspected_dynamic_value: false,
        confidence: "UNKNOWN",
        unknown_reason: NEXT_REQUIRED_STATUS,
        frozen: false,
      };
      cardSelectorCandidates.push(selector);
      recordField(fields, "candidate_card_boundary", { source: "relative_node", selector, confidence: "LOW" });
      if (card.platform_id) {
        const hashed = await hashPlatformId(card.platform_id);
        hashedPlatformIds.push(hashed);
        recordField(fields, "platform_candidate_id", {
          source: "attribute",
          selector,
          value: card.platform_id,
          example_type: "HASHED_PLATFORM_ID",
          confidence: "MEDIUM",
        });
      }
      Object.keys(card.fields || {}).forEach((fieldName) => {
        if (FIELD_NAMES.includes(fieldName) && fieldName !== "platform_candidate_id") {
          recordField(fields, fieldName, {
            source: (card.sources && card.sources[fieldName]) || "text",
            selector,
            value: card.fields[fieldName],
            confidence: "LOW",
          });
        }
      });
    }

    const greetingControlsData = Array.isArray(snapshot.greeting_controls) ? snapshot.greeting_controls : [];
    if (greetingControlsData.length) {
      const selector = greetingControlsData[0].selector || {
        selector_type: "UNKNOWN",
        expression: "UNKNOWN",
        match_count: greetingControlsData.length,
        unique: greetingControlsData.length === 1,
        field_source: "greeting_control",
        stability_judgement: "UNKNOWN",
        evidence: "No selector evidence",
        contains_suspected_dynamic_value: false,
        confidence: "LOW",
        unknown_reason: NEXT_REQUIRED_STATUS,
        frozen: false,
      };
      recordField(fields, "greeting_control_present", { source: "relative_node", selector, value: "present" });
      if (greetingControlsData.some((control) => control.visible)) {
        recordField(fields, "greeting_control_visible", { source: "relative_node", selector, value: "visible" });
      }
      if (greetingControlsData.some((control) => control.disabled)) {
        recordField(fields, "greeting_control_disabled", { source: "relative_node", selector, value: "disabled" });
      }
    }

    const pathTemplate = sanitizePathTemplate(snapshot.href || "");
    const pageKind = snapshot.page_kind === "candidate_list" ? "candidate_list" : "UNKNOWN";
    const currentHashes = Array.from(new Set(hashedPlatformIds));
    const stableAcrossRepeatedScan = previousHashedPlatformIds.length > 0
      && currentHashes.length > 0
      && currentHashes.every((item) => previousHashedPlatformIds.includes(item));
    previousHashedPlatformIds = currentHashes.slice();
    const capturedAt = options.captured_at || nowIso();
    const greetingSelectors = greetingControlsData.map((control) => control.selector).filter(Boolean).slice(0, MAX_SELECTORS);
    const genericAnchorRejected = greetingSelectors.some((selector) => (
      selector.expression === "a"
      && Number(selector.global_match_count || selector.match_count || 0) > Math.max(greetingControlsData.length, 1)
    ));
    const pageOriginValue = pageOrigin(snapshot.href || "");
    const structuralSentinelCount = cards.length + greetingControlsData.length;
    const pageClassifierStatus = pageOriginValue === "https://www.zhipin.com"
      && pathTemplate === "/web/chat/recommend"
      && structuralSentinelCount > 0
      ? "STRUCTURAL_EVIDENCE_OBSERVED_NOT_FROZEN"
      : "PATH_OR_TITLE_ONLY_INSUFFICIENT";
    const cardStateClasses = Array.from(new Set(cardSelectorCandidates.flatMap((selector) => (
      Array.isArray(selector.stable_class_tokens) ? selector.stable_class_tokens : []
    )))).slice(0, MAX_SELECTORS);
    const report = {
      schema_version: REPORT_SCHEMA_VERSION,
      report_family: "dom_calibration_report",
      source_report_schema_version: LEGACY_REPORT_SCHEMA_VERSION,
      evidence_schema_version: EVIDENCE_SCHEMA_VERSION,
      sample_id: options.sample_id || sampleId(capturedAt),
      captured_at: capturedAt,
      page_kind: pageKind,
      page_origin: pageOriginValue,
      path_template: pathTemplate,
      title_type: classifyTitle(snapshot.title || ""),
      frame_count: Array.isArray(snapshot.frames) ? snapshot.frames.length : 0,
      frames: Array.isArray(snapshot.frames) ? snapshot.frames : [],
      candidate_card_count: cards.length,
      candidate_card_selector_candidates: cardSelectorCandidates.slice(0, MAX_SELECTORS),
      fields,
      platform_id: {
        attribute_name: snapshot.platform_id_attribute_name || "UNKNOWN",
        exists: currentHashes.length > 0,
        value_format: snapshot.platform_id_value_format || (cards.find((card) => card.platform_id) ? valueFormat(cards.find((card) => card.platform_id).platform_id) : "UNKNOWN"),
        hashed_samples: currentHashes.slice(0, 3),
        stable_across_repeated_scan: stableAcrossRepeatedScan,
      },
      greeting_control: {
        selector_candidates: greetingSelectors,
        count: greetingControlsData.length,
        visible_count: greetingControlsData.filter((control) => control.visible).length,
        disabled_count: greetingControlsData.filter((control) => control.disabled).length,
      },
      candidate_card_evidence: {
        status: EVIDENCE_STATUS,
        expected_card_count: Number(snapshot.expected_candidate_card_count || cards.length || 0),
        observed_card_count: cards.length,
        global_candidate_match_count: Number(snapshot.global_candidate_match_count || cards.length || 0),
        frame_candidate_match_counts: snapshot.frame_candidate_match_counts || groupCountsByFrame(cards),
        selector_observations: cardSelectorCandidates.slice(0, MAX_SELECTORS),
        selector_expression_counts: selectorStatusCounts(cardSelectorCandidates),
        state_class_comparison: {
          status: cardStateClasses.length > 1 ? "STATE_CLASS_VARIANTS_UNCONFIRMED" : "INSUFFICIENT_VARIATION",
          stable_class_tokens_observed: cardStateClasses,
          common_stable_boundary: "UNKNOWN",
          reason: "Single-sample or insufficient multi-sample evidence cannot freeze candidate-card boundary.",
        },
        common_boundary: {
          selector: "UNKNOWN",
          status: "UNKNOWN",
          frozen: false,
        },
      },
      greeting_control_evidence: {
        status: genericAnchorRejected ? "GENERIC_ANCHOR_REJECTED" : EVIDENCE_STATUS,
        relative_to_card_required: true,
        selector_observations: greetingSelectors,
        per_card_counts: cards.map((card, index) => ({
          card_index: index,
          frame_index: typeof card.frame_index === "number" ? card.frame_index : 0,
          greeting_control_count: Number(card.greeting_control_count || 0),
        })),
        generic_anchor_rejected: genericAnchorRejected,
        frozen: false,
      },
      page_classifier_evidence: {
        status: pageClassifierStatus,
        origin: pageOriginValue,
        normalized_path: pathTemplate,
        title_signal: classifyTitle(snapshot.title || ""),
        structural_sentinel_count: structuralSentinelCount,
        path_or_title_alone_sufficient: false,
        frozen: false,
      },
      field_evidence: evidenceFieldMap(fields),
      phase_status: PHASE_STATUS,
      next_required_status: NEXT_REQUIRED_STATUS,
      evidence_status: EVIDENCE_STATUS,
      evidence_collection_ready: true,
      selector_status: EVIDENCE_STATUS,
      real_selector_frozen: false,
      calibration_evidence_obtained: false,
      multi_sample_guidance: {
        single_sample_can_freeze: false,
        repeated_same_report_counts_as_independent: false,
        required_action: NEXT_REQUIRED_STATUS,
      },
      evidence_summary: {
        independent_sample_count: 1,
        card_boundary_evidence_status: "SINGLE_SAMPLE_INSUFFICIENT",
        greeting_control_evidence_status: genericAnchorRejected ? "GENERIC_ANCHOR_REJECTED" : "SINGLE_SAMPLE_INSUFFICIENT",
        page_classifier_evidence_status: pageClassifierStatus,
        field_evidence_status: "SINGLE_SAMPLE_INSUFFICIENT",
      },
      privacy_rules: PRIVACY_RULES.slice(),
      filtered_fields: FILTERED_FIELDS.slice(),
      unknowns: [
        "real_candidate_card_selector",
        "real_platform_id_attribute",
        "real_greeting_control_selector",
        "real_field_selectors",
        "real_page_kind_classifier",
      ],
      scanner_version: SCANNER_VERSION,
      privacy_validation_result: { ok: true, blocked_categories: [] },
    };
    report.privacy_validation_result = validateReportPrivacy(report);
    return report;
  }

  function inferFieldValues(cardText) {
    const fields = {};
    const sources = {};
    if (/本科|大专|硕士|博士/.test(cardText)) {
      fields.education = "EDUCATION_ENUM";
      sources.education = "text";
    }
    if (/\d+\s*[-~]\s*\d+\s*年|\d+\s*年/.test(cardText)) {
      fields.experience_years = "EXPERIENCE_RANGE";
      sources.experience_years = "text";
    }
    if (/\d{1,3}\s*[-~]\s*\d{1,3}\s*K|\d{1,3}K/.test(cardText)) {
      fields.salary_expectation = "SALARY_RANGE_K";
      sources.salary_expectation = "text";
    }
    if (/活跃|在线|刚刚/.test(cardText)) {
      fields.activity_status = "ACTIVE_STATUS_TEXT";
      sources.activity_status = "text";
    }
    if (/岁/.test(cardText)) {
      fields.age_or_age_range = "AGE_PRESENT_FILTERED";
      sources.age_or_age_range = "text";
    }
    if (cardText) {
      fields.visible_experience_summary = "NON_EMPTY_TEXT";
      sources.visible_experience_summary = "text";
    }
    return { fields, sources };
  }

  function platformIdFromElement(element) {
    const attrs = Array.from(element.attributes || []);
    const found = attrs.find((attribute) => (
      /^data-(candidate|platform-candidate|boss-candidate|geek|uid|user)-?id$/i.test(attribute.name)
      || /^data-id$/i.test(attribute.name)
    ));
    return found ? { name: found.name, value: String(found.value || "") } : { name: "", value: "" };
  }

  function readDocumentSnapshot(documentRef, win) {
    const href = (win && win.location && win.location.href) || "";
    const frames = frameSummary(documentRef);
    const frameDocs = accessibleDocuments(documentRef);
    const allDocuments = frameDocs.map((frame) => frame.document);
    const cardsWithElements = [];
    frameDocs.forEach((frame) => {
      candidateElements(frame.document).forEach((element) => {
        if (cardsWithElements.length < MAX_CARDS) cardsWithElements.push({ frame_index: frame.index, document: frame.document, element });
      });
    });
    const cards = cardsWithElements.map((entry) => {
      const id = platformIdFromElement(entry.element);
      const cardText = textOf(entry.element);
      const inferred = inferFieldValues(cardText);
      const selector = selectorEvidence(entry.element, "candidate_card_boundary", "relative_node", {
        frame_index: entry.frame_index,
        frame_document: entry.document,
        all_documents: allDocuments,
      });
      const scopedControls = greetingControls(entry.element).map((element) => ({
        selector: selectorEvidence(element, "greeting_control", "relative_to_card", {
          frame_index: entry.frame_index,
          frame_document: entry.document,
          card_element: entry.element,
          all_documents: allDocuments,
        }),
        visible: isVisible(element, win),
        disabled: isDisabled(element),
        frame_index: entry.frame_index,
      }));
      return {
        selector,
        platform_id: id.value,
        frame_index: entry.frame_index,
        greeting_control_count: scopedControls.length,
        fields: inferred.fields,
        sources: inferred.sources,
        greeting_controls: scopedControls,
      };
    });
    const scopedControls = cards.flatMap((card) => card.greeting_controls || []);
    const controls = scopedControls.length
      ? scopedControls
      : frameDocs.flatMap((frame) => greetingControls(frame.document).map((element) => ({
        selector: selectorEvidence(element, "greeting_control", "page_scoped_unusable", {
          frame_index: frame.index,
          frame_document: frame.document,
          all_documents: allDocuments,
        }),
        visible: isVisible(element, win),
        disabled: isDisabled(element),
        frame_index: frame.index,
      }))).slice(0, 20);
    const looksCandidateList = /zhipin\.com/i.test(href)
      && /recommend|geek|job/i.test(href)
      && (cards.length > 0 || controls.length > 0);
    const firstId = cards.find((card) => card.platform_id);
    const firstElementWithId = cardsWithElements.find((entry) => platformIdFromElement(entry.element).value);
    return {
      href,
      title: documentRef.title || "",
      page_kind: looksCandidateList ? "candidate_list" : "UNKNOWN",
      frames,
      cards,
      greeting_controls: controls,
      global_candidate_match_count: cards.length,
      frame_candidate_match_counts: groupCountsByFrame(cards),
      platform_id_attribute_name: firstId && firstElementWithId ? platformIdFromElement(firstElementWithId.element).name : "UNKNOWN",
      platform_id_value_format: firstId ? valueFormat(firstId.platform_id) : "UNKNOWN",
    };
  }

  async function scanDomCalibration(documentRef, win, options = {}) {
    const snapshot = readDocumentSnapshot(documentRef, win);
    return buildCalibrationReport(snapshot, options);
  }

  function validateReportPrivacy(value) {
    const blocked = new Set();
    function visit(item, path) {
      if (item == null) return;
      if (/^(privacy_rules|filtered_fields|privacy_validation_result)/.test(path)) return;
      if (typeof item === "string") {
        if (/(?:\+?86[-\s]?)?1[3-9]\d{9}/.test(item)) blocked.add("phone");
        if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(item)) blocked.add("email");
        if (/(微信|wechat|weixin|wx)[:：]?\s*[A-Za-z0-9_-]{3,}/i.test(item)) blocked.add("wechat");
        if (/\b(cookie|token|authorization|bearer|storage|set-cookie)\b/i.test(item)) blocked.add("auth_or_storage");
        if (/<[a-z][\s\S]*>/i.test(item)) blocked.add("html_or_dom");
        if (/[?&][A-Za-z0-9_-]+=/.test(item) || /#\w+/.test(item)) blocked.add("url_query_or_fragment");
        if (/\d{1,2}\s*岁/.test(item)) blocked.add("exact_age_text");
        if (item.length > 1000) blocked.add("overlong_text");
      } else if (Array.isArray(item)) {
        item.forEach((child, index) => visit(child, `${path}[${index}]`));
      } else if (typeof item === "object") {
        Object.keys(item).forEach((key) => {
          const classTokenKey = /stable_class_tokens/i.test(key);
          if (!classTokenKey && /innerhtml|innertext|outerhtml|fulldom|full_card_text|cookie|token|storage|headers|screenshot/i.test(key)) {
            blocked.add(`forbidden_key:${key}`);
          }
          visit(item[key], path ? `${path}.${key}` : key);
        });
      }
    }
    visit(value, "");
    return { ok: blocked.size === 0, blocked_categories: Array.from(blocked).sort() };
  }

  return {
    LEGACY_REPORT_SCHEMA_VERSION,
    REPORT_SCHEMA_VERSION,
    EVIDENCE_SCHEMA_VERSION,
    SCANNER_VERSION,
    PHASE_STATUS,
    EVIDENCE_STATUS,
    NEXT_REQUIRED_STATUS,
    FILTERED_FIELDS,
    PRIVACY_RULES,
    sanitizePathTemplate,
    validateReportPrivacy,
    buildCalibrationReport,
    scanDomCalibration,
    _test: {
      exampleType,
      hashPlatformId,
      readDocumentSnapshot,
      selectorEvidence,
      resetSessionForTests(secret = "") {
        sessionSecret = secret;
        previousHashedPlatformIds = [];
      },
    },
  };
});
