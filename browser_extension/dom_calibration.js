(function initDomCalibration(root, factory) {
  const exported = factory(root);
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossDomCalibration = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const REPORT_SCHEMA_VERSION = "dom_calibration_report.v1";
  const SCANNER_VERSION = "m2a-readonly-scanner-v1";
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
    "Selectors record attribute names, tag/role/structure, hit counts, confidence, and UNKNOWN reasons; they are not frozen in M2-A.1.",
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

  function selectorEvidence(element, fieldSource = "UNKNOWN", kind = "relative_node") {
    if (!element || !element.tagName) {
      return {
        selector_type: kind,
        expression: "UNKNOWN",
        match_count: 0,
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
    const tag = String(element.tagName || "").toLowerCase();
    const role = element.getAttribute && element.getAttribute("role");
    const dataAttrs = Array.from(element.attributes || [])
      .map((attribute) => attribute.name)
      .filter((name) => /^data-[a-z0-9_-]+$/i.test(name))
      .slice(0, 2);
    const classes = Array.from(element.classList || [])
      .filter((name) => /^[A-Za-z_-][A-Za-z0-9_-]{1,40}$/.test(name))
      .filter((name) => !looksDynamic(name))
      .slice(0, 2);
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
    let matchCount = 0;
    try {
      matchCount = doc.querySelectorAll(expression).length;
    } catch (_error) {
      matchCount = 0;
    }
    const dynamic = Array.from(element.attributes || []).some((attribute) => looksDynamic(attribute.value));
    return {
      selector_type: selectorType,
      expression,
      match_count: matchCount,
      unique: matchCount === 1,
      field_source: fieldSource,
      stability_judgement: dataAttrs.length ? "CANDIDATE_STABLE_ATTRIBUTE_NAME_ONLY" : "NEEDS_REAL_REPORT_REVIEW",
      evidence: "Observed by read-only scanner; not frozen without user-exported real report.",
      contains_suspected_dynamic_value: dynamic,
      confidence: dataAttrs.length ? "MEDIUM" : "LOW",
      unknown_reason: "WAITING_FOR_MANUAL_CALIBRATION_EXPORT",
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
      unknown_reason: "WAITING_FOR_MANUAL_CALIBRATION_EXPORT",
    };
  }

  function frameSummary(documentRef) {
    const frames = Array.from(documentRef.querySelectorAll ? documentRef.querySelectorAll("iframe") : []).slice(0, 20);
    return frames.map((frame, index) => {
      let accessible = false;
      try {
        accessible = !!frame.contentDocument;
      } catch (_error) {
        accessible = false;
      }
      return { index, same_origin: accessible, safely_accessible: accessible };
    });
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

  function greetingControls(documentRef) {
    if (!documentRef.querySelectorAll) return [];
    const targets = Array.from(documentRef.querySelectorAll("button, a, [role='button']")).filter((element) => (
      /打招呼|沟通|联系/.test(textOf(element)) || /greet|hello|chat/i.test(
        `${element.getAttribute("aria-label") || ""} ${element.getAttribute("class") || ""}`,
      )
    ));
    return targets.slice(0, 20);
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
        unknown_reason: "WAITING_FOR_MANUAL_CALIBRATION_EXPORT",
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
        unknown_reason: "WAITING_FOR_MANUAL_CALIBRATION_EXPORT",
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
    const report = {
      schema_version: REPORT_SCHEMA_VERSION,
      captured_at: options.captured_at || nowIso(),
      page_kind: pageKind,
      page_origin: pageOrigin(snapshot.href || ""),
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
        selector_candidates: greetingControlsData.map((control) => control.selector).filter(Boolean).slice(0, MAX_SELECTORS),
        count: greetingControlsData.length,
        visible_count: greetingControlsData.filter((control) => control.visible).length,
        disabled_count: greetingControlsData.filter((control) => control.disabled).length,
      },
      selector_status: "WAITING_FOR_MANUAL_CALIBRATION_EXPORT",
      real_selector_frozen: false,
      calibration_evidence_obtained: false,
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
    const cards = candidateElements(documentRef).map((element) => {
      const id = platformIdFromElement(element);
      const cardText = textOf(element);
      const inferred = inferFieldValues(cardText);
      const selector = selectorEvidence(element, "candidate_card_boundary", "relative_node");
      return {
        selector,
        platform_id: id.value,
        fields: inferred.fields,
        sources: inferred.sources,
      };
    });
    const controls = greetingControls(documentRef).map((element) => ({
      selector: selectorEvidence(element, "greeting_control", "relative_node"),
      visible: isVisible(element, win),
      disabled: isDisabled(element),
    }));
    const looksCandidateList = /zhipin\.com/i.test(href)
      && /recommend|geek|job/i.test(href)
      && (cards.length > 0 || controls.length > 0);
    const firstId = cards.find((card) => card.platform_id);
    return {
      href,
      title: documentRef.title || "",
      page_kind: looksCandidateList ? "candidate_list" : "UNKNOWN",
      frames,
      cards,
      greeting_controls: controls,
      platform_id_attribute_name: firstId ? platformIdFromElement(candidateElements(documentRef)[0]).name : "UNKNOWN",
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
          if (/innerhtml|innertext|outerhtml|fulldom|full_card_text|cookie|token|storage|headers|screenshot/i.test(key)) {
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
    REPORT_SCHEMA_VERSION,
    SCANNER_VERSION,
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
