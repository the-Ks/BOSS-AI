(function initDomCalibration(root, factory) {
  const exported = factory(root);
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossDomCalibration = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const LEGACY_REPORT_SCHEMA_VERSION = "dom_calibration_report.v1";
  const PREVIOUS_REPORT_SCHEMA_VERSION = "dom_calibration_report.v2";
  const REPORT_SCHEMA_VERSION = "dom_calibration_report.v3";
  const LEGACY_EVIDENCE_SCHEMA_VERSION = "dom_calibration_evidence.v1";
  const EVIDENCE_SCHEMA_VERSION = "dom_calibration_evidence.v2";
  const SCANNER_VERSION = "m2a-readonly-scanner-v3";
  const PHASE_STATUS = "M2_A2_EVIDENCE_COLLECTION_READY";
  const EVIDENCE_STATUS = "CALIBRATION_EVIDENCE_INSUFFICIENT";
  const NEXT_REQUIRED_STATUS = "WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS";
  const MAX_CARDS = 20;
  const MAX_SELECTORS = 12;
  const MAX_REJECTED_CONTAINERS = 30;
  const MAX_FIELD_OBSERVATIONS = 20;
  const PAGE_STATES = Object.freeze(["candidate_list", "candidate_detail", "candidate_list_with_detail", "unknown"]);
  const LIST_SCENES = Object.freeze(["CURRENT_JOB_RECOMMENDED", "CURRENT_JOB_LATEST", "OTHER_JOB_LIST"]);
  const CALIBRATION_SCENES = Object.freeze([
    "CURRENT_JOB_RECOMMENDED",
    "CURRENT_JOB_LATEST",
    "OTHER_JOB_LIST",
    "CANDIDATE_DETAIL",
    "EMPTY_OR_LOADING",
    "OTHER",
  ]);
  const FIELD_NAMES = Object.freeze([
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
  ]);
  const PRIVACY_RULES = Object.freeze([
    "No full DOM, innerHTML, complete page text, complete card text, screenshots, Cookie, Token, Storage, request headers, raw URL query, or URL fragment.",
    "Manual calibration scene is a fixed enum only; job names, candidate names, company names, page text, and platform IDs are not stored for scene evidence.",
    "Selectors record tag, stable class candidates, allowed attribute names, relative structure, frame and hit counts, confidence, and UNKNOWN reasons; they are not frozen in M2-A.2.",
    "Vue data-v-* scoped-style attributes are ignored as stable selector evidence.",
    "Greeting control evidence is relative to one accepted candidate-card boundary; page-scoped controls are discovery signals only.",
    "Field evidence must be a narrower descendant inside one card; whole-card or list-container selectors do not increase confidence.",
    "Age evidence may be observed for display compatibility only; it is not used for automatic recruiting decisions.",
  ]);
  const FILTERED_FIELDS = Object.freeze([
    "full_dom",
    "innerHTML",
    "innerText",
    "full_card_text",
    "candidate_text",
    "candidate_name",
    "job_name",
    "company_name",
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
    "platform_id_value",
  ]);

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

  function isPlainObject(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }

  function stableStringify(value) {
    if (Array.isArray(value)) return `[${value.map((item) => stableStringify(item)).join(",")}]`;
    if (isPlainObject(value)) {
      return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
    }
    return JSON.stringify(value);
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
    if (/^\d{1,3}\s*[-~]\s*\d{1,3}\s*K$/i.test(text) || /\d{1,3}K/i.test(text)) return "SALARY_RANGE_K";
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

  function normalizeCalibrationScene(value) {
    const scene = String(value || "").trim();
    return CALIBRATION_SCENES.includes(scene) ? scene : "OTHER";
  }

  function sceneMatchesPageState(scene, pageState, visibleCardCount) {
    if (LIST_SCENES.includes(scene)) return pageState === "candidate_list";
    if (scene === "CANDIDATE_DETAIL") return pageState === "candidate_detail" || pageState === "candidate_list_with_detail";
    if (scene === "EMPTY_OR_LOADING") return pageState === "unknown" && Number(visibleCardCount || 0) === 0;
    return false;
  }

  function visibleCardBucket(count) {
    const value = Number(count || 0);
    if (value <= 0) return "0";
    if (value === 1) return "1";
    if (value <= 3) return "2-3";
    if (value <= 8) return "4-8";
    if (value <= 15) return "9-15";
    return "16+";
  }

  function tagName(element) {
    return String(element && element.tagName ? element.tagName : "").toLowerCase();
  }

  function attrValue(element, name) {
    return element && typeof element.getAttribute === "function" ? String(element.getAttribute(name) || "") : "";
  }

  function isVisible(element, win) {
    if (!element || typeof element.getBoundingClientRect !== "function") return false;
    try {
      const style = win && typeof win.getComputedStyle === "function" ? win.getComputedStyle(element) : null;
      const rect = element.getBoundingClientRect();
      return (!style || (
        style.display !== "none"
        && style.visibility !== "hidden"
        && style.visibility !== "collapse"
        && style.opacity !== "0"
      ))
        && Number(rect.width || 0) > 0
        && Number(rect.height || 0) > 0;
    } catch (_error) {
      return false;
    }
  }

  function isDisabled(element) {
    return !!(element && (
      element.disabled
      || attrValue(element, "disabled") !== ""
      || attrValue(element, "aria-disabled") === "true"
    ));
  }

  function looksDynamic(value) {
    const text = String(value || "");
    return /[0-9a-f]{8,}|_[0-9]+|-\d{3,}|css-[a-z0-9]{6,}|^_[A-Za-z0-9]{5,}$/i.test(text);
  }

  function allElements(scopeNode) {
    if (!scopeNode || typeof scopeNode.querySelectorAll !== "function") return [];
    try {
      return Array.from(scopeNode.querySelectorAll("*"));
    } catch (_error) {
      return [];
    }
  }

  function countMatches(node, expression) {
    if (!node || !node.querySelectorAll || !expression || expression === "UNKNOWN") return 0;
    try {
      return node.querySelectorAll(expression).length;
    } catch (_error) {
      return 0;
    }
  }

  function stableClassTokens(element, limit = 4) {
    return Array.from(element && element.classList ? element.classList : [])
      .filter((name) => /^[A-Za-z_-][A-Za-z0-9_-]{1,40}$/.test(name))
      .filter((name) => !looksDynamic(name))
      .filter((name) => !/^(active|selected|current|hover|focus|checked|disabled)$/i.test(name))
      .slice(0, limit);
  }

  function allowedAttributeNames(element) {
    return Array.from(element && element.attributes ? element.attributes : [])
      .map((attribute) => attribute.name)
      .filter((name) => !/^data-v-/i.test(name))
      .filter((name) => /^data-[a-z0-9_-]+$/i.test(name) || /^(role|aria-label|aria-disabled|href|title)$/i.test(name))
      .slice(0, 8);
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
    const tag = tagName(element);
    let depth = 0;
    let cursor = element;
    while (cursor && cursor.parentElement && depth < 20) {
      depth += 1;
      cursor = cursor.parentElement;
      if (cardElement && cursor === cardElement) break;
    }
    const siblings = Array.from(element.parentElement.children || [])
      .filter((item) => tagName(item) === tag).length;
    return {
      parent_tag: tagName(element.parentElement) || "UNKNOWN",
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
    const tag = tagName(element) || "element";
    const role = attrValue(element, "role");
    const allowedAttrs = allowedAttributeNames(element);
    const dataAttrs = allowedAttrs.filter((name) => /^data-[a-z0-9_-]+$/i.test(name)).slice(0, 2);
    const classes = stableClassTokens(element, 4);
    let expression = "UNKNOWN";
    let selectorType = "UNKNOWN";
    if (dataAttrs.length) {
      expression = `${tag}${dataAttrs.map((name) => `[${name}]`).join("")}`;
      selectorType = "attribute_name";
    } else if (role) {
      expression = `${tag}[role="${safeString(role, 40)}"]`;
      selectorType = "role";
    } else if (classes.length) {
      expression = `${tag}.${classes.join(".")}`;
      selectorType = "class_combo";
    } else if (!["a", "button", "div", "span", "li", "section", "main", "body"].includes(tag)) {
      expression = tag;
      selectorType = "tag";
    }
    const globalMatchCount = allDocuments.reduce((total, item) => total + countMatches(item, expression), 0);
    const frameMatchCount = countMatches(frameDocument, expression);
    const withinCardMatchCount = cardElement ? countMatches(cardElement, expression) : 0;
    const dynamic = Array.from(element.attributes || []).some((attribute) => looksDynamic(attribute.value));
    const usesVueScopedStyle = allowedAttributeNames(element).some((name) => /^data-v-/i.test(name));
    const isGenericControl = ["a", "button"].includes(expression);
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
      stability_judgement: dataAttrs.length && !usesVueScopedStyle && !isGenericControl
        ? "ATTRIBUTE_NAME_OBSERVED_NOT_FROZEN"
        : "NEEDS_MULTI_SAMPLE_REVIEW",
      evidence: "Observed by read-only scanner; evidence only, not frozen in M2-A.2.",
      contains_suspected_dynamic_value: dynamic,
      confidence: dataAttrs.length || classes.length ? "LOW" : "UNKNOWN",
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

  function dedupeSelectors(selectors) {
    const seen = new Set();
    const result = [];
    (Array.isArray(selectors) ? selectors : []).forEach((selector) => {
      const key = stableStringify({
        expression: selector && selector.expression,
        frame_index: selector && selector.frame_index,
        field_source: selector && selector.field_source,
        relation: selector && selector.structure_relation && selector.structure_relation.relation_to_card,
      });
      if (!seen.has(key)) {
        seen.add(key);
        result.push(selector);
      }
    });
    return result.slice(0, MAX_SELECTORS);
  }

  function selectorEquals(a, b) {
    return !!a && !!b
      && a.expression === b.expression
      && Number(a.frame_index || 0) === Number(b.frame_index || 0);
  }

  function recordField(fields, fieldName, options = {}) {
    if (!fields[fieldName]) return;
    const selector = options.selector || null;
    const cardSelector = options.card_selector || null;
    const relation = selector && selector.structure_relation ? selector.structure_relation.relation_to_card : "UNKNOWN";
    const invalidWholeCard = selector && cardSelector && selectorEquals(selector, cardSelector);
    const invalidRelation = options.require_card_relative === true && relation !== "inside_candidate_card";
    if (invalidWholeCard || invalidRelation) {
      fields[fieldName] = {
        found: false,
        source: options.source || "UNKNOWN",
        selector_candidates: [],
        example_type: options.example_type || exampleType(options.value, fieldName),
        confidence: "UNKNOWN",
        unknown_reason: invalidWholeCard ? "field_selector_matches_card_boundary" : "field_selector_not_inside_candidate_card",
      };
      return;
    }
    fields[fieldName] = {
      found: true,
      source: options.source || "text",
      selector_candidates: (selector ? [selector] : []).slice(0, MAX_SELECTORS),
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

  function classText(element) {
    return `${attrValue(element, "class")} ${stableClassTokens(element, 8).join(" ")}`;
  }

  function hasClassLike(element, pattern) {
    return pattern.test(classText(element));
  }

  function hasCandidateIdentityAttribute(element) {
    return Array.from(element && element.attributes ? element.attributes : []).some((attribute) => (
      !/^data-v-/i.test(attribute.name)
      && /^data-(candidate|platform-candidate|boss-candidate|geek|uid|user|id)/i.test(attribute.name)
    ));
  }

  function visibleChildren(element, win) {
    return Array.from(element && element.children ? element.children : []).filter((child) => isVisible(child, win));
  }

  function siblingSignature(element) {
    const classPart = stableClassTokens(element, 3).sort().join(".");
    return `${tagName(element)}|${classPart}`;
  }

  function homogenousSiblingInfo(element, win) {
    if (!element || !element.parentElement) {
      return { count: 0, visible_sibling_count: 0, parent_tag: "UNKNOWN", signature: "UNKNOWN" };
    }
    const signature = siblingSignature(element);
    const siblings = visibleChildren(element.parentElement, win);
    return {
      count: siblings.filter((sibling) => siblingSignature(sibling) === signature).length,
      visible_sibling_count: siblings.length,
      parent_tag: tagName(element.parentElement) || "UNKNOWN",
      signature,
    };
  }

  function controlDiscoveryText(element) {
    return `${textOf(element)} ${attrValue(element, "aria-label")} ${attrValue(element, "title")} ${attrValue(element, "class")}`;
  }

  function greetingControls(scopeNode) {
    if (!scopeNode || !scopeNode.querySelectorAll) return [];
    let targets = [];
    try {
      targets = Array.from(scopeNode.querySelectorAll("button, a, [role='button']"));
    } catch (_error) {
      return [];
    }
    return targets.filter((element) => (
      /打招呼|沟通|联系/.test(controlDiscoveryText(element))
      || /greet|hello|chat|contact/i.test(controlDiscoveryText(element))
    )).slice(0, 30);
  }

  function containerRejectReason(element, greetingCount) {
    const tag = tagName(element);
    const role = attrValue(element, "role");
    const cls = classText(element);
    if (["html", "body", "main"].includes(tag) || /\b(app|root|page|layout|wrapper|container)\b/i.test(cls)) return "page_container";
    if (["nav", "header", "footer", "aside"].includes(tag) || /menu|nav|navbar|header|footer|sidebar/i.test(cls) || role === "navigation" || role === "menu") {
      return "navigation_or_menu";
    }
    if (/candidate-(head|body)|geek-(head|body)/i.test(cls)) return "candidate_subcontainer";
    if (/detail|profile|resume|drawer|dialog|modal/i.test(cls) || role === "dialog") return "detail_container";
    if (greetingCount > 1) return "contains_multiple_greeting_controls";
    if (/list|recommend-list|candidate-recommend|geek-list/i.test(cls) || role === "list") return "list_container";
    return "";
  }

  function candidateSignals(element) {
    const cls = classText(element);
    const text = textOf(element);
    const signals = [];
    if (hasCandidateIdentityAttribute(element)) signals.push("candidate_attribute_name");
    if (/\b(candidate|geek|card|item)\b/i.test(cls)) signals.push("candidate_class_shape");
    if (/本科|大专|硕士|博士|\d+\s*[-~]\s*\d+\s*年|\d{1,3}\s*[-~]\s*\d{1,3}\s*K|活跃|在线|刚刚/.test(text)) {
      signals.push("profile_text_shape_local_only");
    }
    if (greetingControls(element).length === 1) signals.push("single_greeting_control");
    return signals;
  }

  function rejectedContainerEvidence(element, reason, extra = {}) {
    return {
      tag: tagName(element) || "UNKNOWN",
      stable_class_tokens: stableClassTokens(element, 4),
      role: attrValue(element, "role"),
      reason_code: reason,
      frame_index: typeof extra.frame_index === "number" ? extra.frame_index : 0,
      greeting_control_count: Number(extra.greeting_control_count || 0),
      visible_sibling_count: Number(extra.visible_sibling_count || 0),
      homogenous_sibling_count: Number(extra.homogenous_sibling_count || 0),
      text_exported: false,
    };
  }

  function likelyDetailRegion(documentRef, win) {
    return allElements(documentRef).some((element) => {
      if (!isVisible(element, win)) return false;
      const cls = classText(element);
      const role = attrValue(element, "role");
      if (/candidate-list|geek-list|recommend-list/i.test(cls)) return false;
      return /candidate-detail|geek-detail|detail-card|profile-detail|resume-detail|drawer|dialog|modal/i.test(cls)
        || role === "dialog";
    });
  }

  function analyzeFrame(documentRef, win, frameIndex, allDocuments) {
    const rejected = [];
    const prelim = [];
    let hiddenCandidateNodeCount = 0;
    allElements(documentRef).forEach((element) => {
      const candidateish = hasCandidateIdentityAttribute(element)
        || hasClassLike(element, /\b(candidate|geek|card|item|recommend|list|menu)\b/i)
        || greetingControls(element).length > 0;
      if (!candidateish) return;
      const visible = isVisible(element, win);
      if (!visible) {
        hiddenCandidateNodeCount += 1;
        return;
      }
      const scopedGreetings = greetingControls(element);
      const siblingInfo = homogenousSiblingInfo(element, win);
      const rejectReason = containerRejectReason(element, scopedGreetings.length);
      if (rejectReason) {
        rejected.push(rejectedContainerEvidence(element, rejectReason, {
          frame_index: frameIndex,
          greeting_control_count: scopedGreetings.length,
          visible_sibling_count: siblingInfo.visible_sibling_count,
          homogenous_sibling_count: siblingInfo.count,
        }));
        return;
      }
      const signals = candidateSignals(element);
      if (siblingInfo.count < 2 || signals.length === 0) {
        rejected.push(rejectedContainerEvidence(element, siblingInfo.count < 2 ? "not_repeated_homogenous_sibling" : "insufficient_candidate_shape", {
          frame_index: frameIndex,
          greeting_control_count: scopedGreetings.length,
          visible_sibling_count: siblingInfo.visible_sibling_count,
          homogenous_sibling_count: siblingInfo.count,
        }));
        return;
      }
      prelim.push({ element, siblingInfo, scopedGreetings, signals });
    });
    const leafLevel = prelim.filter((candidate) => !prelim.some((other) => (
      other !== candidate
      && candidate.element.contains(other.element)
    )));
    const cards = leafLevel.slice(0, MAX_CARDS).map((candidate) => {
      const selector = selectorEvidence(candidate.element, "candidate_card_boundary", "relative_node", {
        frame_index: frameIndex,
        frame_document: documentRef,
        all_documents: allDocuments,
      });
      const fieldObservations = inferFieldObservations(candidate.element, win, frameIndex, documentRef, allDocuments, selector);
      const controls = candidate.scopedGreetings.slice(0, 1).map((element) => ({
        selector: selectorEvidence(element, "greeting_control", "relative_to_card", {
          frame_index: frameIndex,
          frame_document: documentRef,
          card_element: candidate.element,
          all_documents: allDocuments,
        }),
        visible: isVisible(element, win),
        disabled: isDisabled(element),
        frame_index: frameIndex,
      }));
      return {
        selector,
        element: candidate.element,
        frame_index: frameIndex,
        greeting_control_count: controls.length,
        field_observations: fieldObservations,
        greeting_controls: controls,
        boundary_diagnostics: {
          parent_tag: candidate.siblingInfo.parent_tag,
          homogenous_sibling_count: candidate.siblingInfo.count,
          visible_sibling_count: candidate.siblingInfo.visible_sibling_count,
          signals: candidate.signals.slice(0, 6),
          text_exported: false,
        },
      };
    });
    return {
      cards,
      rejected_containers: rejected.slice(0, MAX_REJECTED_CONTAINERS),
      hidden_candidate_node_count: hiddenCandidateNodeCount,
      detail_region_visible: likelyDetailRegion(documentRef, win),
    };
  }

  function fieldPattern(fieldName) {
    if (fieldName === "education") return /本科|大专|硕士|博士|学历/;
    if (fieldName === "experience_years") return /\d+\s*[-~]\s*\d+\s*年|\d+\s*年|年以/;
    if (fieldName === "salary_expectation") return /\d{1,3}\s*[-~]\s*\d{1,3}\s*K|\d{1,3}K/i;
    if (fieldName === "activity_status") return /活跃|在线|刚刚|今日|昨日/;
    if (fieldName === "age_or_age_range") return /\d{1,2}\s*岁|年龄/;
    if (fieldName === "expected_title") return /期望|求职|想找|意向/;
    if (fieldName === "location") return /北京|上海|深圳|广州|杭州|成都|武汉|南京|苏州|远程/;
    return null;
  }

  function inferFieldObservations(cardElement, win, frameIndex, frameDocument, allDocuments, cardSelector) {
    const observations = [];
    const descendants = allElements(cardElement).filter((element) => element !== cardElement && isVisible(element, win));
    ["education", "experience_years", "salary_expectation", "activity_status", "age_or_age_range", "expected_title", "location"].forEach((fieldName) => {
      const pattern = fieldPattern(fieldName);
      const found = pattern ? descendants.find((element) => pattern.test(textOf(element))) : null;
      if (!found) return;
      const selector = selectorEvidence(found, fieldName, "field_relative_to_card", {
        frame_index: frameIndex,
        frame_document: frameDocument,
        card_element: cardElement,
        all_documents: allDocuments,
      });
      if (!selectorEquals(selector, cardSelector)) {
        observations.push({
          field_name: fieldName,
          selector,
          example_type: exampleType(textOf(found), fieldName),
          source: "text_shape_local_only",
        });
      }
    });
    return observations.slice(0, MAX_FIELD_OBSERVATIONS);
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
    if (/\d{1,3}\s*[-~]\s*\d{1,3}\s*K|\d{1,3}K/i.test(cardText)) {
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
    return { fields, sources };
  }

  function platformIdFromElement(element) {
    const attrs = Array.from(element && element.attributes ? element.attributes : []);
    const found = attrs.find((attribute) => (
      !/^data-v-/i.test(attribute.name)
      && (/^data-(candidate|platform-candidate|boss-candidate|geek|uid|user)-?id$/i.test(attribute.name)
        || /^data-id$/i.test(attribute.name))
    ));
    return found ? { name: found.name, value_format: valueFormat(found.value) } : { name: "", value_format: "UNKNOWN" };
  }

  function classifyPageState(cards, frameAnalyses) {
    const visibleCardCount = cards.length;
    const detailVisible = frameAnalyses.some((analysis) => analysis.detail_region_visible);
    if (visibleCardCount >= 2 && detailVisible) return "candidate_list_with_detail";
    if (visibleCardCount >= 2) return "candidate_list";
    if (detailVisible && visibleCardCount < 2) return "candidate_detail";
    return "unknown";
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

  function frameStructureSummary(frames) {
    return (Array.isArray(frames) ? frames : []).map((frame) => ({
      index: Number(frame.index || 0),
      kind: frame.kind || "UNKNOWN",
      safely_accessible: frame.safely_accessible === true,
    })).slice(0, 20);
  }

  async function structuralFingerprint(payload) {
    const canonical = stableStringify(payload);
    const hash = await sha256Hex(canonical);
    return hash.slice(0, 32);
  }

  function summarizeRejectedContainers(items) {
    const counts = {};
    (Array.isArray(items) ? items : []).forEach((item) => {
      const key = item.reason_code || "UNKNOWN";
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }

  async function buildCalibrationReport(snapshot, options = {}) {
    const fields = initialFieldMap();
    const capturedAt = options.captured_at || nowIso();
    const manualScene = normalizeCalibrationScene(options.calibration_scene || snapshot.calibration_scene);
    const cards = Array.isArray(snapshot.cards) ? snapshot.cards.slice(0, MAX_CARDS) : [];
    const cardSelectorCandidates = [];
    const fieldSelectorObservations = [];

    cards.forEach((card) => {
      const selector = card.selector || selectorEvidence(null, "candidate_card_boundary");
      cardSelectorCandidates.push(selector);
      recordField(fields, "candidate_card_boundary", { source: "relative_node", selector, confidence: "LOW" });
      if (card.platform_id || card.platform_id_attribute_name) {
        recordField(fields, "platform_candidate_id", {
          source: "attribute_name_only",
          selector,
          value: "PLATFORM_ID_VALUE_NOT_STORED",
          example_type: "PLATFORM_ID_ATTRIBUTE_NAME_ONLY",
          confidence: "LOW",
        });
      }
      (Array.isArray(card.field_observations) ? card.field_observations : []).forEach((observation) => {
        if (!FIELD_NAMES.includes(observation.field_name)) return;
        fieldSelectorObservations.push(observation.selector);
        recordField(fields, observation.field_name, {
          source: observation.source || "text_shape_local_only",
          selector: observation.selector,
          card_selector: selector,
          value: observation.example_type || "",
          example_type: observation.example_type,
          confidence: "LOW",
          require_card_relative: true,
        });
      });
      Object.keys(card.fields || {}).forEach((fieldName) => {
        if (FIELD_NAMES.includes(fieldName) && fieldName !== "platform_candidate_id") {
          recordField(fields, fieldName, {
            source: (card.sources && card.sources[fieldName]) || "text_shape_local_only",
            selector,
            card_selector: selector,
            value: card.fields[fieldName],
            confidence: "LOW",
            require_card_relative: true,
          });
        }
      });
    });

    const greetingControlsData = (Array.isArray(snapshot.greeting_controls) ? snapshot.greeting_controls : [])
      .filter((control) => control && control.selector && control.selector.structure_relation
        && control.selector.structure_relation.relation_to_card === "inside_candidate_card");
    const greetingSelectors = dedupeSelectors(greetingControlsData.map((control) => control.selector).filter(Boolean));
    if (greetingSelectors.length) {
      recordField(fields, "greeting_control_present", { source: "relative_node", selector: greetingSelectors[0], value: "present", require_card_relative: true });
      if (greetingControlsData.some((control) => control.visible)) {
        recordField(fields, "greeting_control_visible", { source: "relative_node", selector: greetingSelectors[0], value: "visible", require_card_relative: true });
      }
      if (greetingControlsData.some((control) => control.disabled)) {
        recordField(fields, "greeting_control_disabled", { source: "relative_node", selector: greetingSelectors[0], value: "disabled", require_card_relative: true });
      }
    }

    const pathTemplate = sanitizePathTemplate(snapshot.href || "");
    const pageKind = PAGE_STATES.includes(snapshot.page_kind) ? snapshot.page_kind : "unknown";
    const pageOriginValue = pageOrigin(snapshot.href || "");
    const frames = Array.isArray(snapshot.frames) ? snapshot.frames : [];
    const frameSummaryValue = frameStructureSummary(frames);
    const rejectedContainers = Array.isArray(snapshot.rejected_containers) ? snapshot.rejected_containers.slice(0, MAX_REJECTED_CONTAINERS) : [];
    const sceneMatch = sceneMatchesPageState(manualScene, pageKind, cards.length);
    const perCardCounts = cards.map((card, index) => ({
      card_index: index,
      frame_index: typeof card.frame_index === "number" ? card.frame_index : 0,
      greeting_control_count: Number(card.greeting_control_count || 0),
    }));
    const genericAnchorRejected = greetingSelectors.some((selector) => (
      ["a", "button"].includes(String(selector.expression || ""))
      && Number(selector.global_match_count || selector.match_count || 0) > Math.max(greetingControlsData.length, 1)
    ));
    const boundaryDiagnostics = cards.map((card, index) => ({
      card_index: index,
      frame_index: typeof card.frame_index === "number" ? card.frame_index : 0,
      ...(card.boundary_diagnostics || {}),
      greeting_control_count: Number(card.greeting_control_count || 0),
      text_exported: false,
    }));
    const commonParentEvidence = boundaryDiagnostics.length
      ? {
        parent_tag: boundaryDiagnostics[0].parent_tag || "UNKNOWN",
        homogenous_sibling_count: Math.max(...boundaryDiagnostics.map((item) => Number(item.homogenous_sibling_count || 0))),
        visible_sibling_count: Math.max(...boundaryDiagnostics.map((item) => Number(item.visible_sibling_count || 0))),
        text_exported: false,
      }
      : {
        parent_tag: "UNKNOWN",
        homogenous_sibling_count: 0,
        visible_sibling_count: 0,
        text_exported: false,
      };
    const structureHash = await structuralFingerprint({
      page_kind: pageKind,
      path_template: pathTemplate,
      frames: frameSummaryValue,
      card_count_bucket: visibleCardBucket(cards.length),
      card_selectors: cardSelectorCandidates.map((selector) => ({
        expression: selector.expression,
        tag: selector.tag,
        stable_class_tokens: selector.stable_class_tokens,
        allowed_attribute_names: selector.allowed_attribute_names,
      })),
      greeting_selectors: greetingSelectors.map((selector) => ({
        expression: selector.expression,
        tag: selector.tag,
        stable_class_tokens: selector.stable_class_tokens,
        allowed_attribute_names: selector.allowed_attribute_names,
        within_card_match_count: selector.within_card_match_count,
      })),
    });
    const report = {
      schema_version: REPORT_SCHEMA_VERSION,
      report_family: "dom_calibration_report",
      source_report_schema_version: PREVIOUS_REPORT_SCHEMA_VERSION,
      evidence_schema_version: EVIDENCE_SCHEMA_VERSION,
      sample_id: options.sample_id || sampleId(capturedAt),
      captured_at: capturedAt,
      page_kind: pageKind,
      scanner_page_state: pageKind,
      page_origin: pageOriginValue,
      path_template: pathTemplate,
      title_type: classifyTitle(snapshot.title || ""),
      frame_count: frames.length,
      frames,
      visible_candidate_card_count: cards.length,
      hidden_candidate_node_count: Number(snapshot.hidden_candidate_node_count || 0),
      candidate_card_count: cards.length,
      candidate_card_selector_candidates: dedupeSelectors(cardSelectorCandidates),
      fields,
      platform_id: {
        attribute_name: snapshot.platform_id_attribute_name || "UNKNOWN",
        exists: !!snapshot.platform_id_attribute_name,
        value_format: snapshot.platform_id_value_format || "UNKNOWN",
        hashed_samples: [],
        stable_across_repeated_scan: false,
        raw_value_stored: false,
      },
      greeting_control: {
        selector_candidates: greetingSelectors,
        count: greetingControlsData.length,
        visible_count: greetingControlsData.filter((control) => control.visible).length,
        disabled_count: greetingControlsData.filter((control) => control.disabled).length,
        page_scoped_discovery_count: Number(snapshot.page_scoped_greeting_control_count || 0),
      },
      manual_calibration: {
        scene: manualScene,
        scene_match: sceneMatch,
        scene_mismatch_reason: sceneMatch ? "" : "manual_scene_does_not_match_scanner_page_state",
        scene_value_is_fixed_enum: true,
        saved_user_text: false,
      },
      calibration_context: {
        manual_scene: manualScene,
        scanner_page_state: pageKind,
        scene_match: sceneMatch,
        path_template: pathTemplate,
        frame_structure_summary: frameSummaryValue,
        visible_card_count_bucket: visibleCardBucket(cards.length),
        redacted_structure_fingerprint: structureHash,
        scanner_version: SCANNER_VERSION,
        report_schema_version: REPORT_SCHEMA_VERSION,
        evidence_schema_version: EVIDENCE_SCHEMA_VERSION,
      },
      candidate_card_evidence: {
        status: EVIDENCE_STATUS,
        expected_card_count: Number(snapshot.expected_candidate_card_count || cards.length || 0),
        visible_card_count: cards.length,
        observed_card_count: cards.length,
        hidden_candidate_node_count: Number(snapshot.hidden_candidate_node_count || 0),
        global_candidate_match_count: Number(snapshot.global_candidate_match_count || cards.length || 0),
        frame_candidate_match_counts: snapshot.frame_candidate_match_counts || groupCountsByFrame(cards),
        selector_observations: dedupeSelectors(cardSelectorCandidates),
        selector_expression_counts: selectorStatusCounts(cardSelectorCandidates),
        rejected_containers: rejectedContainers,
        rejected_container_summary: summarizeRejectedContainers(rejectedContainers),
        common_parent_evidence: commonParentEvidence,
        per_card_boundary_diagnostics: boundaryDiagnostics,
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
        per_card_counts: perCardCounts,
        page_scoped_selector_used: false,
        generic_anchor_rejected: genericAnchorRejected,
        real_greeting_control_selector: "UNKNOWN",
        frozen: false,
      },
      page_classifier_evidence: {
        status: pageKind === "unknown" ? "STRUCTURAL_EVIDENCE_CONFLICT_OR_LOADING" : "STRUCTURAL_EVIDENCE_OBSERVED_NOT_FROZEN",
        scanner_page_state: pageKind,
        manual_scene: manualScene,
        scene_match: sceneMatch,
        origin: pageOriginValue,
        normalized_path: pathTemplate,
        title_signal: classifyTitle(snapshot.title || ""),
        path_or_title_alone_sufficient: false,
        hidden_list_ignored: true,
        frozen: false,
      },
      field_evidence: {
        ...evidenceFieldMap(fields),
        selector_observations: dedupeSelectors(fieldSelectorObservations),
        whole_card_selector_rejected: Object.values(fields).some((field) => field.unknown_reason === "field_selector_matches_card_boundary"),
      },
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
        independent_sample_count: sceneMatch ? 1 : 0,
        legacy_sample_count: 0,
        latest_manual_scene: manualScene,
        latest_scanner_page_state: pageKind,
        latest_scene_match: sceneMatch,
        latest_scan_counted: sceneMatch,
        latest_visible_card_count: cards.length,
        card_boundary_evidence_status: "SINGLE_SAMPLE_INSUFFICIENT",
        greeting_control_evidence_status: genericAnchorRejected ? "GENERIC_ANCHOR_REJECTED" : "SINGLE_SAMPLE_INSUFFICIENT",
        page_classifier_evidence_status: pageKind === "unknown" ? "STRUCTURAL_EVIDENCE_CONFLICT_OR_LOADING" : "STRUCTURAL_EVIDENCE_OBSERVED_NOT_FROZEN",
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

  function readDocumentSnapshot(documentRef, win, options = {}) {
    const href = (win && win.location && win.location.href) || "";
    const frames = frameSummary(documentRef);
    const frameDocs = accessibleDocuments(documentRef);
    const allDocuments = frameDocs.map((frame) => frame.document);
    const analyses = frameDocs.map((frame) => analyzeFrame(frame.document, win, frame.index, allDocuments));
    const cards = analyses.flatMap((analysis) => analysis.cards).slice(0, MAX_CARDS);
    const firstCardWithId = cards.find((card) => platformIdFromElement(card.element).name);
    const idInfo = firstCardWithId ? platformIdFromElement(firstCardWithId.element) : { name: "UNKNOWN", value_format: "UNKNOWN" };
    const pageKind = classifyPageState(cards, analyses);
    const scopedControls = cards.flatMap((card) => card.greeting_controls || []);
    const pageScopedGreetingCount = frameDocs.reduce((total, frame) => total + greetingControls(frame.document).length, 0);
    return {
      href,
      title: documentRef.title || "",
      calibration_scene: normalizeCalibrationScene(options.calibration_scene),
      page_kind: pageKind,
      frames,
      cards,
      greeting_controls: scopedControls,
      rejected_containers: analyses.flatMap((analysis) => analysis.rejected_containers).slice(0, MAX_REJECTED_CONTAINERS),
      hidden_candidate_node_count: analyses.reduce((total, analysis) => total + analysis.hidden_candidate_node_count, 0),
      page_scoped_greeting_control_count: pageScopedGreetingCount,
      global_candidate_match_count: cards.length,
      frame_candidate_match_counts: groupCountsByFrame(cards),
      platform_id_attribute_name: idInfo.name || "UNKNOWN",
      platform_id_value_format: idInfo.value_format || "UNKNOWN",
    };
  }

  async function scanDomCalibration(documentRef, win, options = {}) {
    const snapshot = readDocumentSnapshot(documentRef, win, options);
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
          if (!classTokenKey && /innerhtml|innertext|outerhtml|fulldom|full_card_text|candidate_text|candidate_name|job_name|company_name|cookie|token|storage|headers|screenshot/i.test(key)) {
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
    PREVIOUS_REPORT_SCHEMA_VERSION,
    REPORT_SCHEMA_VERSION,
    LEGACY_EVIDENCE_SCHEMA_VERSION,
    EVIDENCE_SCHEMA_VERSION,
    SCANNER_VERSION,
    PHASE_STATUS,
    EVIDENCE_STATUS,
    NEXT_REQUIRED_STATUS,
    FILTERED_FIELDS,
    PRIVACY_RULES,
    CALIBRATION_SCENES,
    PAGE_STATES,
    sanitizePathTemplate,
    validateReportPrivacy,
    buildCalibrationReport,
    scanDomCalibration,
    _test: {
      exampleType,
      readDocumentSnapshot,
      selectorEvidence,
      isVisible,
      normalizeCalibrationScene,
      sceneMatchesPageState,
      visibleCardBucket,
      resetSessionForTests() {},
    },
  };
});
