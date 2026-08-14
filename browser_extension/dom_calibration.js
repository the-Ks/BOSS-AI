(function initDomCalibration(root, factory) {
  const exported = factory(root);
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossDomCalibration = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const LEGACY_REPORT_SCHEMA_VERSION = "dom_calibration_report.v1";
  const OLDER_REPORT_SCHEMA_VERSION = "dom_calibration_report.v2";
  const PREVIOUS_REPORT_SCHEMA_VERSION = "dom_calibration_report.v4";
  const LEGACY_V3_REPORT_SCHEMA_VERSION = "dom_calibration_report.v3";
  const LEGACY_EVIDENCE_SCHEMA_VERSION = "dom_calibration_evidence.v1";
  const PREVIOUS_EVIDENCE_SCHEMA_VERSION = "dom_calibration_evidence.v2";
  const LEGACY_V3_EVIDENCE_SCHEMA_VERSION = "dom_calibration_evidence.v3";
  const REPORT_SCHEMA_VERSION = "dom_calibration_report.v5";
  const EVIDENCE_SCHEMA_VERSION = "dom_calibration_evidence.v4";
  const SCANNER_VERSION = "m2a-readonly-scanner-v9";
  const CARD_BOUNDARY_ALGORITHM_VERSION = "card-boundary-count-only-v2";
  const CARD_EXCLUSION_GATE_VERSION = "candidate-list-card-hard-exclusion-v1";
  const DETAIL_ROOT_ALGORITHM_VERSION = "candidate-detail-root-ancestor-chain-v2";
  const DETAIL_FIELD_ASSIGNMENT_ALGORITHM_VERSION = "candidate-detail-field-structural-assignment-v3";
  const COMPOSITE_PAGE_MODEL_VERSION = "candidate-list-detail-overlay-composite-v1";
  const FIELD_EXECUTION_GATE_VERSION = "qualified-detail-root-field-gate-v1";
  const DETAIL_PRESENCE_GUARD_VERSION = "candidate-detail-presence-hard-negative-v1";
  const DETAIL_FIELD_TRACE_VERSION = "candidate-detail-field-trace-v1";
  const DETAIL_STRUCTURAL_DETECTOR_TRACE_VERSION = "candidate-detail-structural-detector-trace-v2";
  const DETAIL_LAYOUT_SHADOW_DETECTOR_VERSION = "candidate-detail-layout-shadow-detector-v1";
  const PAIRED_OVERLAY_PROBE_VERSION = "candidate-detail-overlay-paired-delta-probe-v2";
  const PAIRED_REGION_CONVERGENCE_VERSION = "candidate-detail-overlay-region-convergence-v1";
  const PAIRED_CANDIDATE_LEDGER_VERSION = "paired-overlay-candidate-ledger-v1";
  const DETAIL_ROOT_PREQUALIFICATION_HINT_VERSION = "candidate-detail-root-prequalification-hint-v1";
  const DOM_STRUCTURE_DIAGNOSTIC_SCHEMA_VERSION = "dom_structure_diagnostic.v1";
  const DOM_STRUCTURE_DIAGNOSTIC_NODE_LIMIT = 1000;
  const DOM_STRUCTURE_DIAGNOSTIC_V2_SCHEMA_VERSION = "dom_structure_diagnostic.v2";
  const DOM_STRUCTURE_DIAGNOSTIC_V2_NODE_LIMIT = 2000;
  const DOM_STRUCTURE_DIAGNOSTIC_V2_ANCESTOR_LIMIT = 12;
  const CANDIDATE_VISIBLE_FIELDS_SCHEMA_VERSION = "candidate_visible_fields.v1";
  const CANDIDATE_VISIBLE_FIELDS_PIPELINE_SCHEMA_VERSION = "candidate_visible_fields_pipeline.v2";
  const LIST_EXTRACTION_MODE = "COUNT_ONLY";
  const FIELD_EVIDENCE_STATUS = "NOT_REQUIRED_FOR_CANDIDATE_LIST";
  const DETAIL_FIELD_EVIDENCE_STATUS = "DETAIL_FIELD_EVIDENCE_INSUFFICIENT";
  const FIELD_STRUCTURAL_DETECTORS = Object.freeze([
    "LABEL_VALUE_PARENT_CHILD_SLOTS",
    "LABEL_VALUE_SIBLING",
    "SECTION_HEADING_FOLLOWING_REGION",
  ]);
  const LAYOUT_SHADOW_DETECTORS = Object.freeze([
    "SAME_CONTAINER_LABEL_VALUE",
    "TOP_COMPOSITE_SUMMARY",
    "HEADING_NESTED_CONTENT_REGION",
  ]);
  const DETAIL_ROOT_NOT_OBSERVED_STATUS = "DETAIL_ROOT_NOT_OBSERVED";
  const DETAIL_ROOT_AMBIGUOUS_STATUS = "DETAIL_ROOT_AMBIGUOUS";
  const DETAIL_ROOT_EVIDENCE_STATUS = "DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN";
  const PHASE_STATUS = "M2_A2_CURRENT_VISIBLE_CANDIDATE_LIST_READY";
  const DETAIL_PHASE_STATUS = "M2_A2_DETECTOR_LEDGER_UI_SEMANTICS_LAYOUT_SHADOW_READY";
  const EVIDENCE_STATUS = "CALIBRATION_EVIDENCE_INSUFFICIENT";
  const NEXT_REQUIRED_STATUS = "WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST";
  const DETAIL_NEXT_REQUIRED_STATUS = "WAITING_FOR_CANDIDATE_DETAIL_LAYOUT_SHADOW_PAIRED_MANUAL_RETEST";
  const SCENE_TAB_ACTIVATION_PROBE_SCHEMA_VERSION = "scene_tab_activation_probe.v1";
  const CURRENT_LIST_SCOPE = "CURRENT_VISIBLE_CANDIDATE_LIST";
  const CURRENT_DETAIL_SCOPE = "CURRENT_VISIBLE_CANDIDATE_DETAIL";
  const LEGACY_DETAIL_SCOPE = "CANDIDATE_DETAIL";
  const MAX_CARDS = 20;
  const MAX_SELECTORS = 12;
  const MAX_REJECTED_CONTAINERS = 30;
  const MAX_FIELD_OBSERVATIONS = 20;
  const MAX_FIELD_TRACE_AUDIT_ROWS = 40;
  const MAX_OVERLAY_AUDIT_RECORDS = 40;
  const MAX_SCENE_TAB_PROBE_CANDIDATES = 6;
  const MAX_SCENE_TAB_PROBE_PARENT_DEPTH = 2;
  const MAX_SCENE_TAB_PROBE_CHILDREN = 4;
  const PAGE_STATES = Object.freeze(["candidate_list", "candidate_detail", "candidate_list_with_detail", "unknown"]);
  const LIST_SCENES = Object.freeze(["CURRENT_JOB_RECOMMENDED", "CURRENT_JOB_LATEST", "OTHER_JOB_LIST"]);
  const CALIBRATION_SCENES = Object.freeze([
    CURRENT_LIST_SCOPE,
    "CURRENT_JOB_RECOMMENDED",
    "CURRENT_JOB_LATEST",
    "OTHER_JOB_LIST",
    CURRENT_DETAIL_SCOPE,
    LEGACY_DETAIL_SCOPE,
    "EMPTY_OR_LOADING",
    "OTHER",
  ]);
  const DETAIL_FIELD_ALLOWLIST = Object.freeze([
    { field_name: "display_name", contract: "CandidateVisibleProfile.display_name", requirement: "optional", evidence_mode: "presence_shape_only" },
    { field_name: "current_title", contract: "CandidateVisibleProfile.current_title", requirement: "required", evidence_mode: "shape_only" },
    { field_name: "expected_title", contract: "CandidateVisibleProfile.expected_title", requirement: "required", evidence_mode: "shape_only" },
    { field_name: "location", contract: "CandidateVisibleProfile.location", requirement: "required", evidence_mode: "shape_only" },
    { field_name: "education", contract: "CandidateVisibleProfile.education", requirement: "required", evidence_mode: "enum_shape_only" },
    { field_name: "experience_years", contract: "CandidateVisibleProfile.experience_years", requirement: "required", evidence_mode: "range_shape_only" },
    { field_name: "salary_expectation", contract: "CandidateVisibleProfile.salary_expectation", requirement: "required", evidence_mode: "range_shape_only" },
    { field_name: "age_or_age_range", contract: "CandidateVisibleProfile.age_or_age_range", requirement: "optional_frozen_for_decisioning", evidence_mode: "presence_filtered" },
    { field_name: "visible_experience_summary", contract: "CandidateVisibleProfile.visible_experience_summary", requirement: "required", evidence_mode: "bounded_shape_only" },
    { field_name: "visible_skills", contract: "CandidateVisibleProfile.visible_skills", requirement: "optional", evidence_mode: "bounded_shape_only" },
    { field_name: "activity_status", contract: "CandidateVisibleProfile.activity_status", requirement: "optional", evidence_mode: "enum_shape_only" },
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
    "Candidate-list scans use COUNT_ONLY mode: detail fields, candidate IDs, job IDs, names, schools, skills, salary, and activity text are not extracted on the list page.",
    "Scene tab activation probe exports only fixed enums, bounded parent/child summaries, safe stable class candidates, and counts; it does not export raw text, full class attributes, selectors, computed colors, pseudo content, or DOM paths.",
    "Candidate-detail field probes export only fixed label/section/shape/relation enums, counts, and booleans; raw labels, values, text, selectors, DOM paths, IDs, and class values are not stored.",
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
  // Tuned for read-only evidence quality: require repeated, card-sized composite
  // ancestors while preserving UNKNOWN when the visible page is ambiguous.
  const BOUNDARY_THRESHOLDS = Object.freeze({
    max_cards: MAX_CARDS,
    max_greeting_anchors: 60,
    max_ancestor_depth: 10,
    min_anchored_family_size: 2,
    min_descendant_elements: 4,
    min_visible_children: 3,
    min_structural_regions: 2,
    min_card_area: 4000,
    max_overlap_ratio: 0.15,
    min_greeting_coverage_ratio: 0.5,
    min_count_only_similarity_score: 4,
    min_count_only_class_overlap_ratio: 0.35,
    max_count_only_area_ratio: 3.2,
    min_count_only_area_ratio: 0.28,
    max_rejected_diagnostics: MAX_REJECTED_CONTAINERS,
  });
  const CARD_BOUNDARY_STATUS = Object.freeze({
    VALID: "VALID",
    INVALID: "INVALID",
    UNKNOWN: "UNKNOWN",
  });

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
    if (scene === "CURRENT_JOB_RECOMMENDED" || scene === "CURRENT_JOB_LATEST") return CURRENT_LIST_SCOPE;
    if (scene === LEGACY_DETAIL_SCOPE || scene === CURRENT_DETAIL_SCOPE) return CURRENT_DETAIL_SCOPE;
    return CALIBRATION_SCENES.includes(scene) ? scene : "OTHER";
  }

  function normalizeRawCalibrationScene(value) {
    const scene = String(value || "").trim();
    return CALIBRATION_SCENES.includes(scene) ? scene : "OTHER";
  }

  function isDetailScene(scene) {
    return scene === CURRENT_DETAIL_SCOPE || scene === LEGACY_DETAIL_SCOPE;
  }

  function listSubtypeFromScannerScene(scannerScene, reasonCode = "") {
    if (scannerScene === "CURRENT_JOB_RECOMMENDED") return "RECOMMENDED";
    if (scannerScene === "CURRENT_JOB_LATEST") return "LATEST";
    if (reasonCode === "scene_tab_state_ambiguous") return "AMBIGUOUS";
    return "UNKNOWN";
  }

  function sceneMatchesPageState(scene, pageState, visibleCardCount, scannerScene = "UNKNOWN") {
    if (scene === CURRENT_LIST_SCOPE) return pageState === "candidate_list";
    if (LIST_SCENES.includes(scene)) {
      return pageState === "candidate_list" && scannerScene === scene;
    }
    if (scene === CURRENT_DETAIL_SCOPE || scene === LEGACY_DETAIL_SCOPE) return pageState === "candidate_detail" || pageState === "candidate_list_with_detail";
    if (scene === "EMPTY_OR_LOADING") return pageState === "unknown" && Number(visibleCardCount || 0) === 0;
    return false;
  }

  function sceneTokenFromStructuralText(text) {
    const raw = String(text || "");
    const value = raw.toLowerCase();
    const recommended = /\b(recommend|recommended|scene-a|alpha)\b/.test(value) || raw.includes("\u63a8\u8350");
    const latest = /\b(latest|recent|scene-b|beta)\b/.test(value) || raw.includes("\u6700\u65b0");
    if (recommended && !latest) return "CURRENT_JOB_RECOMMENDED";
    if (latest && !recommended) return "CURRENT_JOB_LATEST";
    if (recommended && latest) return "CONFLICT";
    return "UNKNOWN";
  }

  function isSceneTabCandidate(element) {
    if (!element) return false;
    const role = attrValue(element, "role").toLowerCase();
    if (role === "tablist") return false;
    if (role === "tab") return true;
    const parentRole = attrValue(element.parentElement, "role").toLowerCase();
    if (parentRole === "tablist") return true;
    const tokenSource = `${attrValue(element, "id")} ${attrValue(element, "class")}`;
    return /(^|[\s_-])(tab|tabs|tabitem|switch|switcher|filter-tab|scene-tab|nav-tab)([\s_-]|$)/i.test(tokenSource);
  }

  function sceneFromTabElement(element) {
    const attrText = [
      attrValue(element, "aria-label"),
      attrValue(element, "title"),
      attrValue(element, "data-scene"),
      attrValue(element, "data-tab"),
      attrValue(element, "data-key"),
      attrValue(element, "data-value"),
      attrValue(element, "id"),
      attrValue(element, "class"),
    ].filter(Boolean).join(" ");
    const ownText = safeString(element && element.textContent ? element.textContent : "", 80);
    return sceneTokenFromStructuralText(`${ownText} ${attrText}`);
  }

  function activeSceneState(element) {
    const ariaSelected = attrValue(element, "aria-selected").toLowerCase();
    if (ariaSelected === "true") return true;
    if (ariaSelected === "false") return false;
    const ariaCurrent = attrValue(element, "aria-current").toLowerCase();
    if (ariaCurrent && !["false", "none", "0"].includes(ariaCurrent)) return true;
    const ariaChecked = attrValue(element, "aria-checked").toLowerCase();
    if (ariaChecked === "true") return true;
    if (ariaChecked === "false") return false;
    const stateAttrs = [
      attrValue(element, "data-active"),
      attrValue(element, "data-selected"),
      attrValue(element, "data-current"),
    ].map((value) => value.toLowerCase()).filter(Boolean);
    if (stateAttrs.some((value) => ["true", "1", "active", "selected", "current", "on"].includes(value))) return true;
    if (stateAttrs.some((value) => ["false", "0", "off", "none"].includes(value))) return false;
    return /(^|[\s_-])(is-active|active|selected|current|checked|on)([\s_-]|$)/i.test(attrValue(element, "class"));
  }

  function collectSceneTabCandidates(documentRef, win) {
    const candidates = [];
    accessibleDocuments(documentRef).forEach((frame) => {
      allElements(frame.document)
        .filter((element) => isVisible(element, win))
        .slice(0, 160)
        .forEach((element) => {
          if (!isSceneTabCandidate(element)) return;
          const scene = sceneFromTabElement(element);
          if (!LIST_SCENES.includes(scene)) return;
          candidates.push({
            element,
            scene,
            active: activeSceneState(element),
            frame_index: frame.index,
            tag: tagName(element) || "UNKNOWN",
            role: attrValue(element, "role") || "UNKNOWN",
          });
        });
    });
    return candidates.sort((a, b) => (
      Number(a.frame_index || 0) - Number(b.frame_index || 0)
      || LIST_SCENES.indexOf(a.scene) - LIST_SCENES.indexOf(b.scene)
      || String(a.tag || "").localeCompare(String(b.tag || ""))
    ));
  }

  const SAFE_TAG_CATEGORIES = Object.freeze(["a", "button", "div", "li", "nav", "section", "span", "ul"]);
  const SAFE_ROLE_CATEGORIES = Object.freeze(["button", "link", "list", "listitem", "navigation", "tab", "tablist"]);

  function safeTagCategory(element) {
    const tag = tagName(element);
    if (!tag) return "UNKNOWN";
    return SAFE_TAG_CATEGORIES.includes(tag) ? tag : "OTHER";
  }

  function safeRoleCategory(element) {
    const role = attrValue(element, "role").toLowerCase();
    if (!role) return "ABSENT";
    return SAFE_ROLE_CATEGORIES.includes(role) ? role : "OTHER";
  }

  function boolAttrEnum(value) {
    const text = String(value || "").trim().toLowerCase();
    if (!text) return "ABSENT";
    if (text === "true") return "TRUE";
    if (text === "false") return "FALSE";
    return "INVALID";
  }

  function currentAttrEnum(value) {
    const text = String(value || "").trim().toLowerCase();
    if (!text) return "ABSENT";
    if (["false", "none", "0"].includes(text)) return "FALSE_LIKE";
    if (/^[a-z0-9_-]{1,24}$/.test(text)) return "PRESENT_TRUE_LIKE";
    return "INVALID";
  }

  function stateAttrEnum(value) {
    const text = String(value || "").trim().toLowerCase();
    if (!text) return "ABSENT";
    if (["true", "1", "active", "selected", "current", "on"].includes(text)) return "TRUE_LIKE";
    if (["false", "0", "off", "none"].includes(text)) return "FALSE_LIKE";
    return "INVALID";
  }

  function activeLikeClassPresent(element) {
    return Array.from(element && element.classList ? element.classList : [])
      .some((item) => /^(is-active|active|selected|current|checked|on|is-selected|is-current)$/i.test(String(item || "")));
  }

  function discardedUnsafeClassCount(element) {
    const stable = new Set(stableClassTokens(element, 20));
    return Array.from(element && element.classList ? element.classList : [])
      .filter((item) => !stable.has(item))
      .filter((item) => !activeLikeClassPresent({ classList: [item] }))
      .length;
  }

  function pseudoIndicatorCategory(element, win, pseudoElement) {
    if (!win || typeof win.getComputedStyle !== "function") return "UNAVAILABLE";
    try {
      const style = win.getComputedStyle(element, pseudoElement);
      if (!style) return "UNAVAILABLE";
      if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse" || style.opacity === "0") return "NOT_VISIBLE";
      const content = String(style.content || "").trim();
      const hasContent = !!content && !["none", "normal", "\"\"", "''"].includes(content.toLowerCase());
      const sizeLike = [style.width, style.height, style.borderBottomWidth]
        .some((value) => Number.parseFloat(String(value || "0")) > 0);
      return hasContent || sizeLike ? "VISIBLE_INDICATOR" : "NOT_VISIBLE";
    } catch (_error) {
      return "UNAVAILABLE";
    }
  }

  function activationSignalCategories(summary) {
    const categories = [];
    if (summary.aria_selected === "TRUE") categories.push("aria_selected_true");
    if (summary.aria_current === "PRESENT_TRUE_LIKE") categories.push("aria_current_true_like");
    if (summary.aria_checked === "TRUE") categories.push("aria_checked_true");
    if (Object.values(summary.state_attributes || {}).some((value) => value === "TRUE_LIKE")) categories.push("state_attribute");
    if (summary.active_like_class_present) categories.push("active_like_class");
    if (summary.pseudo && (summary.pseudo.before === "VISIBLE_INDICATOR" || summary.pseudo.after === "VISIBLE_INDICATOR")) categories.push("pseudo_indicator");
    return categories.slice(0, 8);
  }

  function activationNodeSummary(element, win, relation, depth = 0) {
    const summary = {
      relation,
      depth,
      tag: safeTagCategory(element),
      role: safeRoleCategory(element),
      visible: isVisible(element, win),
      aria_selected: boolAttrEnum(attrValue(element, "aria-selected")),
      aria_current: currentAttrEnum(attrValue(element, "aria-current")),
      aria_checked: boolAttrEnum(attrValue(element, "aria-checked")),
      state_attributes: {
        data_active: stateAttrEnum(attrValue(element, "data-active")),
        data_selected: stateAttrEnum(attrValue(element, "data-selected")),
        data_current: stateAttrEnum(attrValue(element, "data-current")),
      },
      stable_class_tokens: stableClassTokens(element, 4),
      stable_class_count: stableClassTokens(element, 20).length,
      discarded_unsafe_class_count: discardedUnsafeClassCount(element),
      active_like_class_present: activeLikeClassPresent(element),
      current_active_predicate_matches: activeSceneState(element) === true,
      pseudo: {
        before: relation === "self" ? pseudoIndicatorCategory(element, win, "::before") : "NOT_OBSERVED",
        after: relation === "self" ? pseudoIndicatorCategory(element, win, "::after") : "NOT_OBSERVED",
      },
    };
    summary.signal_categories = activationSignalCategories(summary);
    return summary;
  }

  function sceneTabActivationProbe(candidates, win) {
    const limitedCandidates = candidates.slice(0, MAX_SCENE_TAB_PROBE_CANDIDATES);
    const probeCandidates = limitedCandidates.map((candidate) => {
      const element = candidate.element;
      const parents = [];
      let parent = element ? element.parentElement : null;
      for (let depth = 1; parent && depth <= MAX_SCENE_TAB_PROBE_PARENT_DEPTH; depth += 1) {
        parents.push(activationNodeSummary(parent, win, "parent", depth));
        parent = parent.parentElement;
      }
      const rawChildren = Array.from(element && element.children ? element.children : []);
      const childSummaries = rawChildren
        .filter((child) => isVisible(child, win))
        .slice(0, MAX_SCENE_TAB_PROBE_CHILDREN)
        .map((child) => activationNodeSummary(child, win, "child", 1));
      const self = activationNodeSummary(element, win, "self", 0);
      return {
        scene: candidate.scene,
        frame_index: Number(candidate.frame_index || 0),
        frame_kind: Number(candidate.frame_index || 0) === 0 ? "top" : "iframe",
        visible: self.visible === true,
        tag: self.tag,
        role: self.role,
        current_active_predicate_matches: candidate.active === true,
        self,
        parents,
        children: childSummaries,
        parent_signal_categories: Array.from(new Set(parents.flatMap((item) => item.signal_categories || []))).sort(),
        child_signal_categories: Array.from(new Set(childSummaries.flatMap((item) => item.signal_categories || []))).sort(),
        pseudo: self.pseudo,
        discarded_unsafe_class_count: [self].concat(parents, childSummaries)
          .reduce((total, item) => total + Number(item.discarded_unsafe_class_count || 0), 0),
        truncated_parent_count: parent ? 1 : 0,
        truncated_child_count: Math.max(0, rawChildren.length - MAX_SCENE_TAB_PROBE_CHILDREN),
      };
    });
    return {
      probe_schema_version: SCENE_TAB_ACTIVATION_PROBE_SCHEMA_VERSION,
      probe_status: candidates.length ? "OBSERVED" : "NO_CANDIDATES",
      candidate_count: candidates.length,
      emitted_candidate_count: probeCandidates.length,
      truncated_candidate_count: Math.max(0, candidates.length - probeCandidates.length),
      active_predicate_match_count: candidates.filter((candidate) => candidate.active === true).length,
      parent_depth_limit: MAX_SCENE_TAB_PROBE_PARENT_DEPTH,
      child_limit: MAX_SCENE_TAB_PROBE_CHILDREN,
      text_exported: false,
      selector_exported: false,
      computed_color_exported: false,
      candidates: probeCandidates,
    };
  }

  function scannerSceneEvidence(documentRef, win, _href) {
    const candidates = collectSceneTabCandidates(documentRef, win);
    const activationProbe = sceneTabActivationProbe(candidates, win);
    const activeScenes = Array.from(new Set(candidates.filter((item) => item.active === true).map((item) => item.scene)));
    if (activeScenes.length === 1) {
      return {
        scanner_scene: activeScenes[0],
        confidence: "ACTIVE_SCENE_TAB",
        reason_code: "active_scene_tab_detected",
        text_exported: false,
        scene_tab_candidate_count: candidates.length,
        active_scene_tab_count: candidates.filter((item) => item.active === true).length,
        scene_tab_activation_probe: activationProbe,
      };
    }
    return {
      scanner_scene: "UNKNOWN",
      confidence: "UNKNOWN",
      reason_code: activeScenes.length > 1 ? "scene_tab_state_ambiguous" : (candidates.length > 0 ? "scene_tab_state_unavailable" : "scene_subtype_not_detected"),
      text_exported: false,
      scene_tab_candidate_count: candidates.length,
      active_scene_tab_count: candidates.filter((item) => item.active === true).length,
      scene_tab_activation_probe: activationProbe,
    };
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
      .filter((name) => !/^css-type-/i.test(name))
      .filter((name) => !/^(active|selected|current|hover|focus|checked|disabled)$/i.test(name))
      .slice(0, limit);
  }

  function allowedAttributeNames(element) {
    return Array.from(element && element.attributes ? element.attributes : [])
      .map((attribute) => attribute.name)
      .filter((name) => !/^data-v-/i.test(name))
      .filter((name) => !isCandidateIdentityAttributeName(name))
      .filter((name) => /^data-[a-z0-9_-]+$/i.test(name) || /^(role|aria-label|aria-disabled|href|title)$/i.test(name))
      .slice(0, 8);
  }

  function isCandidateIdentityAttributeName(name) {
    return /^data-(candidate|platform-candidate|boss-candidate|geek|uid|user)-?id$/i.test(name)
      || /^data-[a-z0-9_-]*id$/i.test(name);
  }

  function selectorAttributeNames(element) {
    return allowedAttributeNames(element)
      .filter((name) => /^data-[a-z0-9_-]+$/i.test(name))
      .filter((name) => !isCandidateIdentityAttributeName(name))
      .slice(0, 2);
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
    const dataAttrs = selectorAttributeNames(element);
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
    const usesVueScopedStyle = Array.from(element.attributes || []).some((attribute) => /^data-v-/i.test(attribute.name));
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
        unknown_reason: FIELD_EVIDENCE_STATUS,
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
      && isCandidateIdentityAttributeName(attribute.name)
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

  function isGreetingControlElement(element) {
    const tag = tagName(element);
    const role = attrValue(element, "role");
    if (!["button", "a"].includes(tag) && role !== "button") return false;
    return /打招呼|沟通|联系/.test(controlDiscoveryText(element))
      || /greet|hello|chat|contact/i.test(controlDiscoveryText(element));
  }

  function greetingControls(scopeNode) {
    if (!scopeNode || !scopeNode.querySelectorAll) return [];
    let targets = [];
    try {
      targets = Array.from(scopeNode.querySelectorAll("button, a, [role='button']"));
    } catch (_error) {
      return [];
    }
    return targets.filter((element) => isGreetingControlElement(element)).slice(0, 30);
  }

  function containerRejectReason(element, greetingCount) {
    const tag = tagName(element);
    const role = attrValue(element, "role");
    const cls = classText(element);
    if (["html", "body", "main"].includes(tag) || /\b(app|root|page|layout|document|viewport)\b/i.test(cls)) return "page_container";
    if (["nav", "header", "footer", "aside"].includes(tag) || /menu|nav|navbar|header|footer|sidebar/i.test(cls) || role === "navigation" || role === "menu") {
      return "navigation_or_menu";
    }
    if (/candidate-(head|body)|geek-(head|body)/i.test(cls)) return "candidate_subcontainer";
    const hardDetailContainer = /resume|drawer|dialog|modal|overlay|popup/i.test(cls) || role === "dialog";
    const countOnlyCardShape = /(?:^|\s|-)(candidate|geek|card|item|row|result)(?:$|\s|-)|candidate-card|result-card/i.test(cls)
      || ["li", "article"].includes(tag)
      || countOnlyRoleTokens(element).some((roleName) => ["candidate", "card", "item"].includes(roleName));
    if (hardDetailContainer || ((/detail|profile/i.test(cls)) && !countOnlyCardShape)) return "detail_container";
    if (greetingCount > 1) return "contains_multiple_greeting_controls";
    if (tag !== "li" && role !== "listitem" && (/list|recommend-list|candidate-recommend|geek-list/i.test(cls) || role === "list")) return "list_container";
    return "";
  }

  function isNativeListOwner(element) {
    const tag = tagName(element);
    const role = attrValue(element, "role");
    return tag === "ul" || tag === "ol" || role === "list";
  }

  function isDirectListItem(element) {
    if (!element || !element.parentElement) return false;
    const tag = tagName(element);
    const role = attrValue(element, "role");
    return isNativeListOwner(element.parentElement) && (tag === "li" || role === "listitem");
  }

  function compoundDirectListItemOk(element, win) {
    if (!isDirectListItem(element)) return false;
    const children = visibleChildren(element, win).filter((child) => !isGreetingControlElement(child));
    const descendantMetrics = elementCompositeMetrics(element, win);
    const descendantRegions = new Set(
      sortedObjectKeys(descendantMetrics.descendant_histogram)
        .map((key) => String(key).split("|")[1])
        .filter(Boolean)
        .filter((role) => role !== "action" && role !== "inline_region")
    );
    const hasCompoundChild = children.some((child) => {
      const childMetrics = elementCompositeMetrics(child, win);
      return childMetrics.descendant_element_count >= BOUNDARY_THRESHOLDS.min_descendant_elements - 1
        && childMetrics.structural_region_count >= BOUNDARY_THRESHOLDS.min_structural_regions;
    });
    return hasCompoundChild
      && descendantMetrics.descendant_element_count >= BOUNDARY_THRESHOLDS.min_descendant_elements
      && descendantRegions.size >= BOUNDARY_THRESHOLDS.min_structural_regions;
  }

  function candidateSignals(element) {
    const cls = classText(element);
    const signals = [];
    if (hasCandidateIdentityAttribute(element)) signals.push("candidate_attribute_name");
    if (/\b(candidate|geek|card|item)\b/i.test(cls)) signals.push("candidate_class_shape");
    if (greetingControls(element).length === 1) signals.push("single_greeting_control");
    return signals;
  }

  function visibleGreetingControls(scopeNode, win) {
    return greetingControls(scopeNode)
      .filter((element) => isVisible(element, win))
      .slice(0, BOUNDARY_THRESHOLDS.max_greeting_anchors);
  }

  function rectOf(element) {
    if (!element || typeof element.getBoundingClientRect !== "function") {
      return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, area: 0 };
    }
    const rect = element.getBoundingClientRect();
    const width = Math.max(0, Number(rect.width || 0));
    const height = Math.max(0, Number(rect.height || 0));
    const left = Number.isFinite(Number(rect.left)) ? Number(rect.left) : 0;
    const top = Number.isFinite(Number(rect.top)) ? Number(rect.top) : 0;
    const right = Number.isFinite(Number(rect.right)) ? Number(rect.right) : left + width;
    const bottom = Number.isFinite(Number(rect.bottom)) ? Number(rect.bottom) : top + height;
    return { left, top, right, bottom, width, height, area: width * height };
  }

  function overlapRatio(first, second) {
    const a = rectOf(first);
    const b = rectOf(second);
    if (!a.area || !b.area) return 0;
    const width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    const height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const intersection = width * height;
    return intersection / Math.min(a.area, b.area);
  }

  function nonOverlapping(elements) {
    const source = Array.isArray(elements) ? elements : [];
    for (let first = 0; first < source.length; first += 1) {
      for (let second = first + 1; second < source.length; second += 1) {
        if (overlapRatio(source[first], source[second]) > BOUNDARY_THRESHOLDS.max_overlap_ratio) return false;
      }
    }
    return true;
  }

  function hasAncestorConflict(elements) {
    const source = Array.isArray(elements) ? elements : [];
    return source.some((candidate, index) => source.some((other, otherIndex) => (
      index !== otherIndex
      && candidate
      && other
      && (candidate.contains(other) || other.contains(candidate))
    )));
  }

  function countBucket(value) {
    const count = Number(value || 0);
    if (count <= 0) return "0";
    if (count === 1) return "1";
    if (count <= 3) return "2-3";
    if (count <= 6) return "4-6";
    if (count <= 15) return "7-15";
    return "16+";
  }

  function elementCompositeMetrics(element, win) {
    const descendants = allElements(element).filter((item) => item !== element && isVisible(item, win));
    const children = visibleChildren(element, win);
    const signatureChildren = children.filter((child) => !isGreetingControlElement(child));
    const signatureDescendants = descendants.filter((child) => !isGreetingControlElement(child));
    const childRegionSignatures = signatureChildren.map((child) => `${tagName(child)}|${regionRole(child)}`);
    const descendantHistogram = signatureDescendants.reduce((result, child) => {
      const key = `${tagName(child)}|${regionRole(child)}`;
      result[key] = (result[key] || 0) + 1;
      return result;
    }, {});
    return {
      descendant_element_count: descendants.length,
      visible_child_count: children.length,
      structural_region_count: new Set(childRegionSignatures).size,
      signature_descendant_element_count: signatureDescendants.length,
      signature_visible_child_count: signatureChildren.length,
      area: rectOf(element).area,
      child_region_signatures: childRegionSignatures.slice(0, 8),
      descendant_histogram: descendantHistogram,
    };
  }

  function regionRole(element) {
    const tag = tagName(element);
    const cls = classText(element);
    if (isGreetingControlElement(element) || /button|action|operate|greet|hello|chat|contact/i.test(cls)) return "action";
    if (/tag|badge|skill|keyword/i.test(cls)) return "tag_region";
    if (/timeline|time-line|experience|work/i.test(cls)) return "timeline_region";
    if (/title|name|position|job|expect/i.test(cls)) return "headline_region";
    if (/education|salary|location|meta|activity|status|age/i.test(cls)) return "meta_region";
    if (/avatar|photo|image|logo/i.test(cls)) return "media_region";
    if (/card|candidate|geek|item|row|body|content|info|main/i.test(cls)) return "content_region";
    if (["article", "section", "li", "dl"].includes(tag)) return "block_region";
    if (["span", "em", "i", "b", "strong", "small", "label", "time"].includes(tag)) return "inline_region";
    return "generic_region";
  }

  function countOnlyClassTokens(element, limit = 6) {
    return stableClassTokens(element, limit)
      .filter((token) => !/^(tag|badge|skill|keyword|timeline|time-line|status|field|meta|education|experience|salary|activity|label)$/i.test(token))
      .filter((token) => !/\d{2,}/.test(token))
      .sort();
  }

  function countOnlyRoleTokens(element) {
    const cls = classText(element);
    const roles = [];
    if (/candidate|geek/i.test(cls)) roles.push("candidate");
    if (/card/i.test(cls)) roles.push("card");
    if (/item|row|cell/i.test(cls)) roles.push("item");
    if (/core|main|body|content|info/i.test(cls)) roles.push("content");
    if (/shell|wrap|wrapper|slot|container/i.test(cls)) roles.push("wrapper");
    if (!roles.length) roles.push(regionRole(element));
    return Array.from(new Set(roles)).sort();
  }

  function sortedObjectKeys(value) {
    return Object.keys(value || {}).sort();
  }

  function structuralFamilySignature(element, win) {
    const metrics = elementCompositeMetrics(element, win);
    const roles = countOnlyRoleTokens(element).join(".");
    return [
      tagName(element) || "UNKNOWN",
      roles || "no-role",
      `children:${countBucket(metrics.signature_visible_child_count)}`,
      `regions:${countBucket(metrics.structural_region_count)}`,
      `desc:${countBucket(metrics.signature_descendant_element_count)}`,
      `child:${Array.from(new Set(metrics.child_region_signatures)).sort().join("/") || "none"}`,
    ].join("|");
  }

  function countOnlySimilarity(reference, candidate, win) {
    if (!reference || !candidate) return { ok: false, score: 0, reason_code: "missing_element" };
    if (tagName(reference) !== tagName(candidate)) return { ok: false, score: 0, reason_code: "tag_mismatch" };
    const referenceMetrics = elementCompositeMetrics(reference, win);
    const candidateMetrics = elementCompositeMetrics(candidate, win);
    const minArea = Math.min(referenceMetrics.area || 0, candidateMetrics.area || 0);
    const maxArea = Math.max(referenceMetrics.area || 0, candidateMetrics.area || 0);
    const areaRatio = minArea > 0 ? minArea / Math.max(maxArea, 1) : 0;
    if (areaRatio < BOUNDARY_THRESHOLDS.min_count_only_area_ratio) return { ok: false, score: 0, reason_code: "area_scale_mismatch" };

    const referenceClasses = countOnlyClassTokens(reference);
    const candidateClasses = countOnlyClassTokens(candidate);
    const sharedClasses = referenceClasses.filter((token) => candidateClasses.includes(token));
    const classDenominator = Math.max(referenceClasses.length, candidateClasses.length, 1);
    const classOverlapRatio = sharedClasses.length / classDenominator;
    const referenceRoles = countOnlyRoleTokens(reference);
    const candidateRoles = countOnlyRoleTokens(candidate);
    const sharedRoles = referenceRoles.filter((token) => candidateRoles.includes(token));
    const referenceRegions = new Set(referenceMetrics.child_region_signatures.map((item) => item.split("|")[1]).filter(Boolean));
    const candidateRegions = new Set(candidateMetrics.child_region_signatures.map((item) => item.split("|")[1]).filter(Boolean));
    const sharedRegions = Array.from(referenceRegions).filter((item) => candidateRegions.has(item));
    const referenceHistogram = sortedObjectKeys(referenceMetrics.descendant_histogram);
    const candidateHistogram = sortedObjectKeys(candidateMetrics.descendant_histogram);
    const sharedHistogram = referenceHistogram.filter((item) => candidateHistogram.includes(item));

    let score = 0;
    if (classOverlapRatio >= BOUNDARY_THRESHOLDS.min_count_only_class_overlap_ratio) score += 2;
    if (sharedRoles.length > 0) score += 2;
    if (sharedRegions.length >= Math.min(2, Math.max(referenceRegions.size, candidateRegions.size))) score += 2;
    else if (sharedRegions.length > 0) score += 1;
    if (sharedHistogram.length >= 2) score += 1;
    if (areaRatio >= 0.45) score += 1;
    if (Math.abs(referenceMetrics.structural_region_count - candidateMetrics.structural_region_count) <= 2) score += 1;

    return {
      ok: score >= BOUNDARY_THRESHOLDS.min_count_only_similarity_score,
      score,
      reason_code: score >= BOUNDARY_THRESHOLDS.min_count_only_similarity_score ? "" : "count_only_similarity_too_low",
      class_overlap_ratio: Number(classOverlapRatio.toFixed(3)),
      shared_role_count: sharedRoles.length,
      shared_region_count: sharedRegions.length,
      area_ratio: Number(areaRatio.toFixed(3)),
    };
  }

  function compositeBoundaryRejectReason(element, win, greetingCount) {
    const baseReason = containerRejectReason(element, greetingCount);
    if (baseReason) return baseReason;
    const tag = tagName(element);
    const cls = classText(element);
    const metrics = elementCompositeMetrics(element, win);
    const compoundListItemOk = compoundDirectListItemOk(element, win);
    if (["span", "em", "i", "b", "strong", "small", "label", "time"].includes(tag)) return "inline_or_leaf_node";
    if (["a", "button", "input", "textarea", "select"].includes(tag)) return "control_or_input_node";
    if (/tag|badge|skill|keyword|timeline|time-line|status|field|meta|education|experience|salary|activity|label/i.test(cls)) {
      return "field_tag_status_or_timeline_node";
    }
    if (metrics.descendant_element_count < BOUNDARY_THRESHOLDS.min_descendant_elements) return "insufficient_descendant_structure";
    if (!compoundListItemOk && metrics.visible_child_count < BOUNDARY_THRESHOLDS.min_visible_children) return "insufficient_visible_regions";
    if (!compoundListItemOk && metrics.structural_region_count < BOUNDARY_THRESHOLDS.min_structural_regions) return "insufficient_structural_regions";
    if (metrics.area < BOUNDARY_THRESHOLDS.min_card_area) return "too_small_for_candidate_card";
    return "";
  }

  function ancestorChain(element, documentRef) {
    const chain = [];
    let cursor = element ? element.parentElement : null;
    let depth = 0;
    while (cursor && cursor !== documentRef && depth < BOUNDARY_THRESHOLDS.max_ancestor_depth) {
      if (!String(tagName(cursor)).startsWith("#")) chain.push({ element: cursor, depth: depth + 1 });
      cursor = cursor.parentElement;
      depth += 1;
    }
    return chain;
  }

  function directListItemFamilyCount(element, win) {
    if (!isDirectListItem(element)) return 0;
    return visibleChildren(element.parentElement, win)
      .filter((sibling) => sibling !== element)
      .filter((sibling) => isDirectListItem(sibling))
      .filter((sibling) => countOnlySimilarity(element, sibling, win).ok)
      .length + 1;
  }

  function preferredDirectListItemBoundaryFor(control, documentRef, win) {
    const chain = ancestorChain(control, documentRef);
    for (const item of chain) {
      const element = item.element;
      if (!isDirectListItem(element)) continue;
      const scopedGreetings = visibleGreetingControls(element, win);
      if (scopedGreetings.length > 1) continue;
      if (compositeBoundaryRejectReason(element, win, scopedGreetings.length)) continue;
      if (directListItemFamilyCount(element, win) < BOUNDARY_THRESHOLDS.min_anchored_family_size) continue;
      return element;
    }
    return null;
  }

  function listOwnerFor(element, win, documentRef) {
    if (!element || !element.parentElement) return null;
    let cursor = element.parentElement;
    let depth = 0;
    while (cursor && cursor !== documentRef && depth < BOUNDARY_THRESHOLDS.max_ancestor_depth + 2) {
      const cls = classText(cursor);
      const visibleDescendants = allElements(cursor).filter((item) => item !== element && isVisible(item, win));
      const sameFamilyCount = visibleDescendants.filter((item) => countOnlySimilarity(element, item, win).ok).length + 1;
      if (sameFamilyCount >= BOUNDARY_THRESHOLDS.min_anchored_family_size) return cursor;
      const children = visibleChildren(cursor, win);
      if (children.length >= BOUNDARY_THRESHOLDS.min_anchored_family_size && /list|recommend|candidate-list|geek-list/i.test(cls)) {
        return cursor;
      }
      cursor = cursor.parentElement;
      depth += 1;
    }
    return null;
  }

  function nodeIdsFor(documentRef) {
    const ids = new Map();
    allElements(documentRef).forEach((element, index) => ids.set(element, index + 1));
    return ids;
  }

  function uniqueElements(elements) {
    const seen = new Set();
    const result = [];
    (Array.isArray(elements) ? elements : []).forEach((element) => {
      if (!element || seen.has(element)) return;
      seen.add(element);
      result.push(element);
    });
    return result;
  }

  function collectStructuralRejections(documentRef, win, frameIndex) {
    const rejected = [];
    let hiddenCandidateNodeCount = 0;
    allElements(documentRef).forEach((element) => {
      const candidateish = hasCandidateIdentityAttribute(element)
        || hasClassLike(element, /\b(candidate|geek|card|item|recommend|list|menu|timeline|tag|badge)\b/i)
        || greetingControls(element).length > 0;
      if (!candidateish) return;
      if (!isVisible(element, win)) {
        hiddenCandidateNodeCount += 1;
        return;
      }
      const scopedGreetings = visibleGreetingControls(element, win);
      const siblingInfo = homogenousSiblingInfo(element, win);
      const reason = containerRejectReason(element, scopedGreetings.length);
      if (reason) {
        rejected.push(rejectedContainerEvidence(element, reason, {
          frame_index: frameIndex,
          greeting_control_count: scopedGreetings.length,
          visible_sibling_count: siblingInfo.visible_sibling_count,
          homogenous_sibling_count: siblingInfo.count,
          descendant_element_count: elementCompositeMetrics(element, win).descendant_element_count,
          structural_region_count: elementCompositeMetrics(element, win).structural_region_count,
        }));
      }
    });
    return { rejected, hidden_candidate_node_count: hiddenCandidateNodeCount };
  }

  function familyCandidatesForControl(control, documentRef, win, frameIndex, nodeIds, rejected) {
    const candidates = [];
    const preferredListItem = preferredDirectListItemBoundaryFor(control, documentRef, win);
    ancestorChain(control, documentRef).forEach((ancestor) => {
      const element = ancestor.element;
      const scopedGreetings = visibleGreetingControls(element, win);
      const siblingInfo = homogenousSiblingInfo(element, win);
      const metrics = elementCompositeMetrics(element, win);
      if (preferredListItem && preferredListItem !== element && preferredListItem.contains(element)) {
        rejected.push(rejectedContainerEvidence(element, "inside_preferred_compound_list_item", {
          frame_index: frameIndex,
          greeting_control_count: scopedGreetings.length,
          visible_sibling_count: siblingInfo.visible_sibling_count,
          homogenous_sibling_count: siblingInfo.count,
          ancestor_depth: ancestor.depth,
          descendant_element_count: metrics.descendant_element_count,
          structural_region_count: metrics.structural_region_count,
        }));
        return;
      }
      const rejectReason = scopedGreetings.length !== 1
        ? (scopedGreetings.length > 1 ? "contains_multiple_greeting_controls" : "missing_relative_greeting_control")
        : compositeBoundaryRejectReason(element, win, scopedGreetings.length);
      if (rejectReason) {
        rejected.push(rejectedContainerEvidence(element, rejectReason, {
          frame_index: frameIndex,
          greeting_control_count: scopedGreetings.length,
          visible_sibling_count: siblingInfo.visible_sibling_count,
          homogenous_sibling_count: siblingInfo.count,
          ancestor_depth: ancestor.depth,
          descendant_element_count: metrics.descendant_element_count,
          structural_region_count: metrics.structural_region_count,
        }));
        return;
      }
      const listOwner = listOwnerFor(element, win, documentRef);
      if (!listOwner) {
        rejected.push(rejectedContainerEvidence(element, "no_repeated_list_owner", {
          frame_index: frameIndex,
          greeting_control_count: scopedGreetings.length,
          visible_sibling_count: siblingInfo.visible_sibling_count,
          homogenous_sibling_count: siblingInfo.count,
          ancestor_depth: ancestor.depth,
          descendant_element_count: metrics.descendant_element_count,
          structural_region_count: metrics.structural_region_count,
        }));
        return;
      }
      candidates.push({
        element,
        control,
        depth: ancestor.depth,
        list_owner: listOwner,
        list_owner_id: nodeIds.get(listOwner) || 0,
        signature: structuralFamilySignature(element, win),
        sibling_info: siblingInfo,
        metrics,
      });
    });
    return candidates;
  }

  function siblingInstancesForFamily(family, documentRef, win) {
    const owner = family.list_owner;
    if (!owner) return [];
    const reference = family.element;
    return allElements(owner)
      .filter((element) => element !== owner && isVisible(element, win))
      .filter((element) => countOnlySimilarity(reference, element, win).ok)
      .filter((element) => compositeBoundaryRejectReason(element, win, visibleGreetingControls(element, win).length) === "");
  }

  function plausibleUnanchoredCardCandidates(family, instances, win) {
    const owner = family.list_owner;
    if (!owner) return [];
    const known = Array.isArray(instances) ? instances : [];
    return allElements(owner)
      .filter((element) => element !== owner && isVisible(element, win))
      .filter((element) => visibleGreetingControls(element, win).length === 0)
      .filter((element) => compositeBoundaryRejectReason(element, win, 0) === "")
      .filter((element) => candidateSignals(element).length > 0 || countOnlyRoleTokens(element).some((role) => ["candidate", "card", "item", "content", "wrapper"].includes(role)))
      .filter((element) => !known.some((accepted) => accepted === element || accepted.contains(element) || element.contains(accepted)))
      .filter((element) => !known.some((accepted) => overlapRatio(accepted, element) > BOUNDARY_THRESHOLDS.max_overlap_ratio));
  }

  function summarizeFamily(family, controlsInFrame, win) {
    const anchoredElements = uniqueElements(family.items.map((item) => item.element));
    const siblingInstances = uniqueElements(siblingInstancesForFamily(family.items[0], family.document_ref, win));
    const instances = uniqueElements(anchoredElements.concat(siblingInstances));
    const perCardGreetingCounts = instances.map((element) => visibleGreetingControls(element, win).length);
    const anchoredCount = anchoredElements.length;
    const visibleControlCount = controlsInFrame.length;
    const coverageRatio = visibleControlCount ? anchoredCount / visibleControlCount : 0;
    const nonOverlapOk = nonOverlapping(instances);
    const ancestorConflict = hasAncestorConflict(instances);
    const hasInvalidGreetingCount = perCardGreetingCounts.some((count) => count > 1);
    const repeatedEnough = anchoredCount >= BOUNDARY_THRESHOLDS.min_anchored_family_size;
    const coverageOk = coverageRatio >= BOUNDARY_THRESHOLDS.min_greeting_coverage_ratio;
    const ambiguousNoGreetingCandidates = plausibleUnanchoredCardCandidates(family.items[0], instances, win)
      .filter((element) => !countOnlySimilarity(family.items[0].element, element, win).ok);
    const valid = repeatedEnough && coverageOk && nonOverlapOk && !ancestorConflict && !hasInvalidGreetingCount && ambiguousNoGreetingCandidates.length === 0;
    const averageDepth = family.items.reduce((total, item) => total + item.depth, 0) / Math.max(family.items.length, 1);
    const averageRegions = family.items.reduce((total, item) => total + item.metrics.structural_region_count, 0) / Math.max(family.items.length, 1);
    const closenessScore = Math.max(0, BOUNDARY_THRESHOLDS.max_ancestor_depth - Math.round(averageDepth));
    const supplementCount = Math.max(0, instances.length - anchoredElements.length);
    const score = (anchoredCount * 1000) + Math.round(coverageRatio * 100) + (closenessScore * 30) + Math.round(averageRegions * 5) + supplementCount;
    return {
      ...family,
      anchored_elements: anchoredElements,
      instances,
      per_card_greeting_counts: perCardGreetingCounts,
      supplemented_no_greeting_count: supplementCount,
      ambiguous_no_greeting_count: ambiguousNoGreetingCandidates.length,
      anchored_count: anchoredCount,
      visible_control_count: visibleControlCount,
      coverage_ratio: coverageRatio,
      non_overlap_ok: nonOverlapOk,
      ancestor_conflict: ancestorConflict,
      has_invalid_greeting_count: hasInvalidGreetingCount,
      repeated_enough: repeatedEnough,
      coverage_ok: coverageOk,
      no_greeting_determination_ok: ambiguousNoGreetingCandidates.length === 0,
      valid,
      score,
      average_depth: averageDepth,
      average_regions: averageRegions,
    };
  }

  function selectCardBoundaryFamily(documentRef, win, frameIndex) {
    const controls = visibleGreetingControls(documentRef, win);
    const rejected = [];
    const nodeIds = nodeIdsFor(documentRef);
    const groups = new Map();
    controls.forEach((control) => {
      familyCandidatesForControl(control, documentRef, win, frameIndex, nodeIds, rejected).forEach((candidate) => {
        const key = `${candidate.list_owner_id}|${tagName(candidate.element)}|${countOnlyRoleTokens(candidate.element).join(".")}`;
        const existing = groups.get(key) || {
          key,
          signature: candidate.signature,
          list_owner: candidate.list_owner,
          list_owner_id: candidate.list_owner_id,
          document_ref: documentRef,
          items: [],
        };
        existing.items.push(candidate);
        groups.set(key, existing);
      });
    });
    const summaries = Array.from(groups.values()).map((family) => summarizeFamily(family, controls, win));
    const validFamilies = summaries
      .filter((family) => family.valid)
      .sort((first, second) => second.score - first.score);
    const best = validFamilies[0] || null;
    const ambiguousBest = validFamilies.length > 1 && validFamilies[0].score === validFamilies[1].score;
    const noGreetingAmbiguity = !best && summaries.some((family) => Number(family.ambiguous_no_greeting_count || 0) > 0);
    const rawLeafCandidates = allElements(documentRef).filter((element) => {
      const metrics = elementCompositeMetrics(element, win);
      return isVisible(element, win)
        && metrics.descendant_element_count < BOUNDARY_THRESHOLDS.min_descendant_elements
        && (hasClassLike(element, /tag|badge|skill|keyword|timeline|time-line|status|field|item/i) || candidateSignals(element).length > 0);
    }).length;
    return {
      status: best && !ambiguousBest
        ? CARD_BOUNDARY_STATUS.VALID
        : ((ambiguousBest || noGreetingAmbiguity) ? CARD_BOUNDARY_STATUS.UNKNOWN : (controls.length ? CARD_BOUNDARY_STATUS.INVALID : CARD_BOUNDARY_STATUS.UNKNOWN)),
      reason_code: best && !ambiguousBest
        ? ""
        : (controls.length
          ? (ambiguousBest ? "ambiguous_valid_ancestor_families" : (noGreetingAmbiguity ? "unknown_no_greeting_card_membership" : "no_unique_valid_ancestor_family"))
          : "no_visible_greeting_anchor"),
      family: ambiguousBest ? null : best,
      family_summaries: summaries.slice(0, 8).map((family) => ({
        frame_index: frameIndex,
        anchored_count: family.anchored_count,
        instance_count: family.instances.length,
        supplemented_no_greeting_count: family.supplemented_no_greeting_count,
        ambiguous_no_greeting_count: family.ambiguous_no_greeting_count,
        coverage_ratio: Number(family.coverage_ratio.toFixed(3)),
        non_overlap_ok: family.non_overlap_ok,
        ancestor_conflict: family.ancestor_conflict,
        no_greeting_determination_ok: family.no_greeting_determination_ok,
        valid: family.valid,
        score: family.score,
        average_depth_bucket: family.average_depth <= 3 ? "near_control" : (family.average_depth <= 7 ? "mid_ancestor" : "far_ancestor"),
        average_regions_bucket: countBucket(Math.round(family.average_regions)),
        text_exported: false,
      })),
      raw_repeated_leaf_candidate_count: rawLeafCandidates,
      visible_greeting_control_count: controls.length,
      rejected,
    };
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
      ancestor_depth: typeof extra.ancestor_depth === "number" ? extra.ancestor_depth : null,
      descendant_element_count: typeof extra.descendant_element_count === "number" ? extra.descendant_element_count : null,
      structural_region_count: typeof extra.structural_region_count === "number" ? extra.structural_region_count : null,
      text_exported: false,
    };
  }

  function detailValueShape(text, fieldName) {
    const value = safeString(text, 120);
    if (!value) return "EMPTY";
    if (/\d{1,2}\s*\u5c81|\u5e74\u9f84/.test(value)) return "AGE_PRESENT_FILTERED";
    if (/\u672c\u79d1|\u5927\u4e13|\u7855\u58eb|\u535a\u58eb|\u5b66\u5386|\u5b66\u4f4d/.test(value)) return "EDUCATION_ENUM";
    if (/\d+\s*[-~]\s*\d+\s*\u5e74|\d+\s*\u5e74|\u5e74\u4ee5|\u5de5\u4f5c\u5e74\u9650|\u7ecf\u9a8c/.test(value)) return "EXPERIENCE_RANGE";
    if (/\d{1,3}\s*[-~]\s*\d{1,3}\s*K|\d{1,3}K|\u85aa\u8d44|\u85aa\u916c|\u671f\u671b\u85aa\u8d44/i.test(value)) return "SALARY_RANGE_K";
    if (/\u6d3b\u8dc3|\u5728\u7ebf|\u521a\u521a|\u4eca\u65e5|\u6628\u65e5|\u72b6\u6001/.test(value)) return "ACTIVE_STATUS_TEXT";
    if (/\u5730\u70b9|\u57ce\u5e02|\u5730\u533a|\u4f4d\u7f6e|\u6240\u5728\u5730|\u8fdc\u7a0b/.test(value)) return "LOCATION_LIKE";
    if (value.length <= 40) return "SHORT_TEXT_LIKE";
    return "BOUNDED_TEXT_LIKE";
  }

  function stableClassTokenCategories(element, limit = 6) {
    const categories = new Set();
    stableClassTokens(element, limit).forEach((token) => {
      if (/detail|drawer|dialog|modal|profile|resume/.test(token)) categories.add("DETAIL_REGION_CLASS");
      else if (/name|user|geek|candidate/.test(token)) categories.add("CANDIDATE_IDENTITY_CLASS");
      else if (/title|job|position|current|expect|target|want/.test(token)) categories.add("TITLE_FIELD_CLASS");
      else if (/location|city|address|area/.test(token)) categories.add("LOCATION_FIELD_CLASS");
      else if (/education|degree|school/.test(token)) categories.add("EDUCATION_FIELD_CLASS");
      else if (/experience|work|year|career|summary|intro|advantage/.test(token)) categories.add("EXPERIENCE_FIELD_CLASS");
      else if (/salary|pay|compensation/.test(token)) categories.add("SALARY_FIELD_CLASS");
      else if (/skill|tag|keyword|tech/.test(token)) categories.add("SKILL_FIELD_CLASS");
      else if (/activity|status|active|online/.test(token)) categories.add("ACTIVITY_FIELD_CLASS");
      else if (/greet|chat|contact|button|action/.test(token)) categories.add("ACTION_CONTROL_CLASS");
      else if (/container|card|item|content|section|panel|box|wrap|block/.test(token)) categories.add("STRUCTURE_CLASS");
      else categories.add("OTHER_STABLE_CLASS");
    });
    return Array.from(categories).slice(0, limit);
  }

  function detailElementEvidence(element, rootElement, fieldName, frameIndex, assignment = {}) {
    const relation = structuralRelation(element, rootElement);
    return {
      field_name: fieldName,
      tag: tagName(element) || "UNKNOWN",
      role: attrValue(element, "role") || "",
      frame_index: frameIndex,
      structural_candidate_ordinal: assignment.structural_candidate_ordinal || "UNKNOWN",
      stable_class_categories: stableClassTokenCategories(element, 4),
      stable_class_count: stableClassTokens(element, 20).length,
      allowed_attribute_names: allowedAttributeNames(element),
      relation_to_detail_root: relation.relation_to_card === "inside_candidate_card" ? "inside_detail_root" : "outside_detail_root",
      depth_bucket: relation.depth_bucket,
      sibling_same_tag_count: relation.sibling_same_tag_count,
      evidence_type: "detail_field_structure_only",
      selector_candidate_count: 0,
      selector_exported: false,
      value_exported: false,
      example_type: assignment.example_type || detailValueShape(textOf(element), fieldName),
      label_signal_category: assignment.label_signal_category || "NO_LABEL_SIGNAL",
      section_signal_category: assignment.section_signal_category || "NO_SECTION_SIGNAL",
      shape_signal_category: assignment.shape_signal_category || "UNKNOWN_SHAPE",
      relation_signal_category: assignment.relation_signal_category || "NO_RELATION_SIGNAL",
      assignment_status: assignment.assignment_status || "CANDIDATE_ONLY",
      assignment_reason_code: assignment.assignment_reason_code || "",
      candidate_equivalence_group_count: Number(assignment.candidate_equivalence_group_count || 1),
      discarded_unsafe_class_count: discardedUnsafeClassCount(element),
      text_exported: false,
    };
  }

  function directTextOf(element) {
    if (!element) return "";
    if (typeof element._text === "string") return safeString(element._text, 160);
    const nodeList = element.childNodes ? Array.from(element.childNodes) : [];
    const directText = nodeList
      .filter((node) => node && node.nodeType === 3)
      .map((node) => node.textContent || "")
      .join(" ");
    if (directText) return safeString(directText, 160);
    const children = Array.from(element.children || []);
    return children.length ? "" : safeString(element.textContent || "", 160);
  }

  function labelCategoriesFromText(text) {
    const value = safeString(text, 160);
    const categories = [];
    if (!value) return categories;
    if (/\u671f\u671b|\u6c42\u804c|\u60f3\u627e|\u610f\u5411|\u76ee\u6807/.test(value)) categories.push("EXPECTED_TITLE");
    if (/\u5f53\u524d|\u6700\u8fd1|\u5934\u8854|^\u804c\u4f4d$/.test(value)) categories.push("CURRENT_TITLE");
    if (/\u5730\u70b9|\u57ce\u5e02|\u4f4d\u7f6e|\u6240\u5728\u5730/.test(value)) categories.push("LOCATION");
    if (/\u5b66\u5386|\u6559\u80b2|\u5b66\u6821|\u9662\u6821|\u5b66\u4f4d/.test(value)) categories.push("EDUCATION");
    if (/\u5de5\u4f5c\u5e74\u9650|\u5e74\u9650|\u5de5\u9f84|^\u7ecf\u9a8c$/.test(value)) categories.push("EXPERIENCE_YEARS");
    if (/\u671f\u671b\u85aa\u8d44|\u85aa\u8d44|\u85aa\u916c|\u5f85\u9047/.test(value)) categories.push("SALARY_EXPECTATION");
    if (/\u4e2a\u4eba\u4f18\u52bf|\u5de5\u4f5c\u7ecf\u5386|\u9879\u76ee\u7ecf\u5386|\u7ecf\u5386\u6458\u8981|\u4f18\u52bf|\u7b80\u4ecb|\u4ecb\u7ecd|\u5c65\u5386/.test(value)) categories.push("EXPERIENCE_SUMMARY");
    if (/\u6280\u80fd|\u6807\u7b7e|\u5173\u952e\u8bcd|\u6280\u672f/.test(value)) categories.push("SKILLS");
    if (/\u72b6\u6001|\u6d3b\u8dc3|\u5728\u7ebf|\u6700\u8fd1/.test(value)) categories.push("ACTIVITY");
    if (/\u5e74\u9f84/.test(value)) categories.push("AGE");
    if (/\u59d3\u540d|\u5019\u9009\u4eba|\u6c42\u804c\u8005|\u6635\u79f0|\u5934\u50cf/.test(value)) categories.push("IDENTITY");
    return Array.from(new Set(categories));
  }

  function labelCategoriesFromClass(element) {
    const cls = classText(element);
    const categories = [];
    if (/expect|intention|target|want/i.test(cls)) categories.push("EXPECTED_TITLE");
    if (/current|position|headline/i.test(cls) || (/\bjob\b/i.test(cls) && !/expect|target|want/i.test(cls))) categories.push("CURRENT_TITLE");
    if (/location|city|address|area/i.test(cls)) categories.push("LOCATION");
    if (/education|degree|school/i.test(cls)) categories.push("EDUCATION");
    if (/work-year|years?|experience/i.test(cls) && !/summary|intro|advantage|profile|description|career/i.test(cls)) categories.push("EXPERIENCE_YEARS");
    if (/salary|pay|compensation/i.test(cls)) categories.push("SALARY_EXPECTATION");
    if (/summary|career|intro|advantage|profile|description/i.test(cls)) categories.push("EXPERIENCE_SUMMARY");
    if (/skill|keyword|tech|chip/i.test(cls)) categories.push("SKILLS");
    if (/activity|status|active|online/i.test(cls)) categories.push("ACTIVITY");
    if (/\bage\b/i.test(cls)) categories.push("AGE");
    if (/name|user|geek|candidate|identity/i.test(cls)) categories.push("IDENTITY");
    return Array.from(new Set(categories));
  }

  function fieldNameForLabelCategory(category) {
    return {
      IDENTITY: "display_name",
      CURRENT_TITLE: "current_title",
      EXPECTED_TITLE: "expected_title",
      LOCATION: "location",
      EDUCATION: "education",
      EXPERIENCE_YEARS: "experience_years",
      SALARY_EXPECTATION: "salary_expectation",
      AGE: "age_or_age_range",
      EXPERIENCE_SUMMARY: "visible_experience_summary",
      SKILLS: "visible_skills",
      ACTIVITY: "activity_status",
    }[category] || "";
  }

  function fieldLabelCategory(fieldName) {
    return {
      display_name: "IDENTITY",
      current_title: "CURRENT_TITLE",
      expected_title: "EXPECTED_TITLE",
      location: "LOCATION",
      education: "EDUCATION",
      experience_years: "EXPERIENCE_YEARS",
      salary_expectation: "SALARY_EXPECTATION",
      age_or_age_range: "AGE",
      visible_experience_summary: "EXPERIENCE_SUMMARY",
      visible_skills: "SKILLS",
      activity_status: "ACTIVITY",
    }[fieldName] || "UNKNOWN";
  }

  function visibleTextChildren(element, win) {
    return visibleChildren(element, win).filter((child) => {
      if (candidateVisibleActionRejectReason(child, "")) return false;
      return safeString(textOf(child), 160).length > 0;
    });
  }

  function candidateVisibleActionTextSignal(text) {
    const value = safeString(text, 40).replace(/\s+/g, "");
    return /^(收藏|转发|举报|不合适|打招呼|查看全部|关闭)$/.test(value);
  }

  function isActionControl(element) {
    const tag = tagName(element);
    const role = attrValue(element, "role");
    return tag === "button"
      || tag === "a"
      || role === "button"
      || role === "link"
      || role === "menuitem"
      || role === "toolbar"
      || role === "tab"
      || attrValue(element, "tabindex") !== ""
      || attrValue(element, "onclick") !== ""
      || attrValue(element, "aria-haspopup") !== ""
      || hasClassLike(element, /(?:^|[-_\s])(greet|chat|contact|button|btn|action|operate|operation|toolbar|tool|tools|menu|dropdown|send|primary-cta|call-to-action)(?:$|[-_\s])/i);
  }

  function candidateVisibleActionRejectReason(element, text = "") {
    if (!element) return "";
    if (isActionControl(element)) return "INTERACTIVE_NODE";
    let current = element.parentElement;
    while (current) {
      if (isActionControl(current)) return "INTERACTIVE_ANCESTOR";
      current = current.parentElement;
    }
    if (candidateVisibleActionTextSignal(text || candidateVisibleText(element, 40))) return "ACTION_CONTROL_SIGNAL";
    return "";
  }

  function chipListLike(element, win) {
    const children = visibleTextChildren(element, win);
    return children.length >= 2
      && (hasClassLike(element, /skill|tag|keyword|tech|chip|list|group/i)
        || children.filter((child) => hasClassLike(child, /skill|tag|keyword|tech|chip|item/i)).length >= 2);
  }

  function candidateVisiblePayload(capturedAt = nowIso()) {
    return {
      schema_version: CANDIDATE_VISIBLE_FIELDS_SCHEMA_VERSION,
      captured_at: capturedAt,
      source: "VISIBLE_PRE_EXCHANGE_DETAIL",
      fields: {},
      work_experiences: [],
      project_experiences: [],
      education_experiences: [],
      field_count: 0,
      rejected_sensitive_value_count: 0,
      warnings: [],
    };
  }

  function candidateVisibleText(element, limit = 500) {
    if (!element) return "";
    return safeString(textOf(element), limit)
      .replace(/\s+/g, " ")
      .replace(/^[：:，,、\s]+|[：:，,、\s]+$/g, "")
      .trim();
  }

  function candidateDirectText(element, limit = 120) {
    return safeString(directTextOf(element), limit)
      .replace(/\s+/g, " ")
      .replace(/^[：:，,、\s]+|[：:，,、\s]+$/g, "")
      .trim();
  }

  function countAndReplaceSensitive(text, pattern, replacement) {
    let count = 0;
    const value = String(text || "").replace(pattern, () => {
      count += 1;
      return replacement;
    });
    return { value, count };
  }

  function sanitizeCandidateVisibleValue(fieldName, rawValue, limit = 300) {
    let value = safeString(rawValue, limit);
    let rejected = 0;
    [
      /(?:\+?86[-\s]?)?1[3-9]\d{9}/g,
      /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
      /(微信|wechat|weixin|wx)[:：]?\s*[A-Za-z0-9_-]{3,}/ig,
      /\bqq[:：]?\s*\d{5,}/ig,
      /\b(?:cookie|token|authorization|bearer|password|api[_-]?key|验证码)\b\s*[:：]?\s*[A-Za-z0-9._-]*/ig,
      /https?:\/\/\S*[?&](?:token|key|auth|code|cookie)=\S*/ig,
      /<[^>]+>/g,
      /\b(?:document\.querySelector|XPath|localStorage|sessionStorage)\b[^\s，。；;]*/ig,
    ].forEach((pattern) => {
      const result = countAndReplaceSensitive(value, pattern, "");
      value = result.value;
      rejected += result.count;
    });
    value = value
      .replace(/(?:微信|wechat|weixin|wx|邮箱|email|手机号|电话|联系方式|QQ|token|cookie|authorization|password|验证码)\s*[:：]?/ig, "")
      .replace(/[，,、；;：:]\s*([，,、；;：:]\s*)+/g, "，")
      .replace(/\s*[，,、；;：:]\s*$/g, "")
      .replace(/^[，,、；;：:\s]+/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!value) return { value: "", rejected_sensitive_value_count: rejected, warning: `${fieldName || "field"}_empty_after_sanitization` };
    return { value, rejected_sensitive_value_count: rejected, warning: "" };
  }

  function visibleFieldValueLimit(fieldName) {
    if (fieldName === "self_description" || fieldName === "description") return 500;
    if (fieldName === "company" || fieldName === "role" || fieldName === "department") return 120;
    return 160;
  }

  function validCandidateVisibleValue(fieldName, value) {
    if (!value) return false;
    const text = safeString(value, 500);
    const hasDateRange = /\d{4}[./-]?\d{0,2}\s*[-~至]\s*(\d{4}[./-]?\d{0,2}|至今|现在)/.test(text);
    const hasEducationOnlySignal = /学校|院校|大学|学院|专业|学历|学位|本科|硕士|博士|大专|中专|高中|MBA|计算机科学|软件工程/.test(text);
    const hasWorkLikeSignal = /公司|职位|岗位|部门|任职|工作内容|负责|项目|经历|职责/.test(text);
    const hasSalarySignal = /\d{1,3}\s*[-~]\s*\d{1,3}\s*K|\d{1,3}\s*K|面议/i.test(text);
    if (fieldName === "age_display") return /^\d{1,2}\s*岁$|^\d{1,2}\s*[-~至]\s*\d{1,2}\s*岁$/.test(text);
    if (fieldName === "education") return /^(高中|中专|大专|本科|硕士|博士|MBA)(学历|学位)?$|^(统招)?(高中|中专|大专|本科|硕士|博士|MBA)$/.test(text);
    if (fieldName === "work_years") return /^(?:\d{1,2}\s*[-~至]\s*\d{1,2}\s*年|\d{1,2}\s*年(?:以上)?|应届|经验不限)$/.test(text);
    if (fieldName === "expected_salary") return hasSalarySignal && !hasDateRange && !hasEducationOnlySignal;
    if (fieldName === "tenure") return /\d{4}[./-]\d{1,2}\s*[-~至]\s*(\d{4}[./-]\d{1,2}|至今|现在)|\d{4}\s*[-~至]\s*(\d{4}|至今|现在)/.test(value);
    if (fieldName === "expected_locations") {
      return text.length <= 30
        && !hasDateRange
        && !hasEducationOnlySignal
        && !hasWorkLikeSignal
        && !hasSalarySignal
        && !textHasNestedFieldLabels(text)
        && !/[。；;]|[\r\n]/.test(text);
    }
    if (fieldName === "expected_roles" || fieldName === "expected_industries") {
      return text.length <= 40
        && !hasDateRange
        && !hasEducationOnlySignal
        && !hasSalarySignal
        && !textHasNestedFieldLabels(text)
        && !/[。；;]|[\r\n]/.test(text);
    }
    if (fieldName === "display_name") return text.length >= 2 && text.length <= 24 && !hasDateRange && !hasEducationOnlySignal && !hasWorkLikeSignal;
    if (fieldName === "current_role") return text.length <= 50 && !hasDateRange && !hasEducationOnlySignal && !hasSalarySignal;
    if (fieldName === "active_status" || fieldName === "job_status") return text.length <= 60 && !hasDateRange;
    if (fieldName === "self_description") return text.length >= 4 && text.length <= 500 && !textHasNestedFieldLabels(text);
    if (["company", "role", "department", "description", "skill_tags"].includes(fieldName)) return true;
    return true;
  }

  function visibleFieldEntry(fieldName, rawValue, confidence = "HIGH", sourceKind = "SECTION") {
    const sanitized = sanitizeCandidateVisibleValue(fieldName, rawValue, visibleFieldValueLimit(fieldName));
    if (!validCandidateVisibleValue(fieldName, sanitized.value)) {
      return {
        entry: null,
        rejected_sensitive_value_count: sanitized.rejected_sensitive_value_count,
        warning: sanitized.warning || `${fieldName}_failed_format_validation`,
      };
    }
    return {
      entry: {
        value: sanitized.value,
        confidence,
        source_kind: sourceKind,
      },
      rejected_sensitive_value_count: sanitized.rejected_sensitive_value_count,
      warning: sanitized.warning,
    };
  }

  function incrementCandidateVisibleCount(payload) {
    payload.field_count = Object.keys(payload.fields || {}).reduce((total, key) => {
      const value = payload.fields[key];
      if (Array.isArray(value)) return total + value.length;
      return total + (value && value.value ? 1 : 0);
    }, 0) + (payload.work_experiences || []).reduce((total, item) => {
      return total
        + ["company", "role", "department", "tenure", "description"].filter((key) => item[key]).length
        + (Array.isArray(item.skill_tags) ? item.skill_tags.length : 0);
    }, 0) + (payload.project_experiences || []).reduce((total, item) => {
      return total + ["project_name", "role", "tenure", "description"].filter((key) => item && item[key]).length;
    }, 0) + (payload.education_experiences || []).reduce((total, item) => {
      return total + ["school", "major", "degree", "tenure"].filter((key) => item && item[key]).length;
    }, 0);
  }

  function addCandidateVisibleField(payload, fieldName, rawValue, confidence = "HIGH", sourceKind = "SECTION") {
    if (payload._ambiguous_scalar_fields && payload._ambiguous_scalar_fields[fieldName]) return false;
    const result = visibleFieldEntry(fieldName, rawValue, confidence, sourceKind);
    payload.rejected_sensitive_value_count += result.rejected_sensitive_value_count;
    if (result.warning) payload.warnings.push(result.warning);
    if (!result.entry) return false;
    if (payload.fields[fieldName]) {
      if (payload.fields[fieldName].value === result.entry.value) return false;
      if (!payload._ambiguous_scalar_fields) payload._ambiguous_scalar_fields = {};
      payload._ambiguous_scalar_fields[fieldName] = true;
      delete payload.fields[fieldName];
      payload.warnings.push(`${fieldName}_ambiguous_assignment_rejected`);
      incrementCandidateVisibleCount(payload);
      return false;
    }
    payload.fields[fieldName] = result.entry;
    incrementCandidateVisibleCount(payload);
    return true;
  }

  function addCandidateVisibleArrayField(payload, fieldName, rawValue, confidence = "HIGH", sourceKind = "SECTION") {
    let addedCount = 0;
    const values = String(rawValue || "")
      .split(/[，,、/]/)
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 12);
    values.forEach((value) => {
      const result = visibleFieldEntry(fieldName, value, confidence, sourceKind);
      payload.rejected_sensitive_value_count += result.rejected_sensitive_value_count;
      if (result.warning) payload.warnings.push(result.warning);
      if (!result.entry) return;
      if (!payload.fields[fieldName]) payload.fields[fieldName] = [];
      if (!payload.fields[fieldName].some((item) => item.value === result.entry.value)) {
        payload.fields[fieldName].push(result.entry);
        addedCount += 1;
      }
    });
    incrementCandidateVisibleCount(payload);
    return addedCount;
  }

  function candidateVisibleLabelField(labelText) {
    const label = safeString(labelText, 80);
    if (/期望薪资|薪资|待遇/.test(label)) return "expected_salary";
    if (/期望城市|期望地点|城市|地点|地区/.test(label)) return "expected_locations";
    if (/期望岗位|期望职位|意向岗位|目标岗位|求职岗位/.test(label)) return "expected_roles";
    if (/期望行业|意向行业|行业/.test(label)) return "expected_industries";
    if (/姓名|候选人|求职者|昵称/.test(label)) return "display_name";
    if (/活跃|在线|最近/.test(label)) return "active_status";
    if (/年龄/.test(label)) return "age_display";
    if (/学历|教育|学位/.test(label)) return "education";
    if (/工作年限|年限|工龄|^经验$/.test(label)) return "work_years";
    if (/求职状态|当前状态|到岗状态/.test(label)) return "job_status";
    if (/当前职位|当前岗位|现职位|最近职位|^职位$|^岗位$/.test(label)) return "current_role";
    return "";
  }

  function workExperienceLabelField(labelText) {
    const label = safeString(labelText, 80);
    if (/公司|企业|单位/.test(label)) return "company";
    if (/职位|岗位|职务/.test(label)) return "role";
    if (/部门|团队/.test(label)) return "department";
    if (/任职时间|工作时间|在职时间|时间/.test(label)) return "tenure";
    if (/工作内容|职责|描述|内容/.test(label)) return "description";
    return "";
  }

  function textHasNestedFieldLabels(value) {
    const text = safeString(value, 300);
    return (text.match(/姓名|学历|工作年限|期望|薪资|公司|职位|任职时间|工作内容|个人优势/g) || []).length >= 2;
  }

  function candidateVisiblePairLabel(text) {
    const label = safeString(text, 80)
      .replace(/^[：:，,、\s]+|[：:，,、\s]+$/g, "")
      .trim();
    if (!label || label.length > 12 || /\s/.test(label)) return "";
    const exactLabel = /^(期望薪资|薪资|待遇|期望城市|期望地点|城市|地点|地区|期望岗位|期望职位|意向岗位|目标岗位|求职岗位|期望行业|意向行业|行业|姓名|候选人|求职者|昵称|活跃状态|活跃|在线|最近|年龄|学历|教育|学位|工作年限|年限|工龄|经验|求职状态|当前状态|到岗状态|当前职位|当前岗位|现职位|最近职位|职位|岗位|公司|企业|单位|部门|团队|任职时间|工作时间|在职时间|时间|工作内容|职责|描述|内容)$/;
    if (!exactLabel.test(label)) return "";
    return candidateVisibleLabelField(label) || workExperienceLabelField(label) ? label : "";
  }

  function candidateVisiblePairValue(text) {
    const value = safeString(text, 300)
      .replace(/\s+/g, " ")
      .replace(/^[：:，,、\s]+|[：:，,、\s]+$/g, "")
      .trim();
    if (!value || /^[：:，,、·.\-\s]+$/.test(value)) return "";
    if (candidateVisiblePairLabel(value)) return "";
    if (textHasNestedFieldLabels(value)) return "";
    return value;
  }

  function localLabelValuePairs(element, win) {
    const children = visibleTextChildren(element, win);
    const pairs = [];
    children.forEach((child, index) => {
      const label = candidateVisiblePairLabel(candidateVisibleText(child, 80));
      if (!label) return;
      const valueNode = children.slice(index + 1).find((sibling) => {
        const value = candidateVisiblePairValue(candidateVisibleText(sibling, 300));
        return value && value !== label;
      });
      const value = candidateVisiblePairValue(candidateVisibleText(valueNode, 300));
      if (!value || value === label) return;
      pairs.push({ label, value, source_kind: "SAME_CONTAINER_LABEL_VALUE", element });
    });
    return pairs;
  }

  function visibleLabelValuePairs(rootElement, win) {
    return [rootElement].concat(allElements(rootElement))
      .filter((element) => isVisible(element, win))
      .flatMap((element) => {
        const children = visibleTextChildren(element, win);
        if (!children.length) return [];
        const pairs = localLabelValuePairs(element, win);
        const directLabel = candidateVisiblePairLabel(candidateDirectText(element, 80));
        let label = directLabel;
        let value = children.map((child) => candidateVisibleText(child, 300)).filter(Boolean).join(" ");
        let sourceKind = "LABEL_VALUE";
        if (!label && children.length === 2) {
          label = candidateVisiblePairLabel(candidateVisibleText(children[0], 80));
          value = candidateVisibleText(children[1], 300);
          sourceKind = "SAME_CONTAINER_LABEL_VALUE";
        }
        if (label && value && label !== value && !textHasNestedFieldLabels(value)) {
          pairs.push({ label, value, source_kind: sourceKind, element });
        }
        return pairs;
      })
      .filter(Boolean);
  }

  const CANDIDATE_VISIBLE_SECTION_HEADING_ALIASES = Object.freeze({
    JOB_EXPECTATION: Object.freeze(["求职期望", "求职意向", "期望职位", "期望岗位"]),
    PERSONAL_DESCRIPTION: Object.freeze(["个人优势", "个人描述", "自我评价", "自我介绍"]),
    WORK_EXPERIENCE: Object.freeze(["工作经历", "工作经验"]),
    PROJECT_EXPERIENCE: Object.freeze(["项目经历", "项目经验"]),
    EDUCATION_EXPERIENCE: Object.freeze(["教育经历", "教育背景"]),
    SKILLS: Object.freeze(["技能", "专业技能", "技能标签"]),
  });

  function normalizeCandidateVisibleSectionHeadingText(text) {
    return safeString(text, 40)
      .replace(/\s+/g, "")
      .replace(/[：:，,、；;。.!！?？（）()[\]【】<>《》"'“”‘’·•●◆◇▶▼▲_\-—–|/\\]/g, "")
      .replace(/^(展开|收起|更多|查看|编辑|新增|添加)+/g, "")
      .replace(/(展开|收起|更多|查看|编辑|新增|添加)+$/g, "")
      .trim();
  }

  function candidateVisibleSectionKindFromHeading(text) {
    const label = normalizeCandidateVisibleSectionHeadingText(text);
    if (!label || label.length > 8) return "";
    const found = Object.entries(CANDIDATE_VISIBLE_SECTION_HEADING_ALIASES).find(([_kind, aliases]) => aliases.includes(label));
    return found ? found[0] : "";
  }

  function candidateVisibleHasNonHeadingValueChild(element, win, headingText) {
    if (!element) return false;
    const headingLabel = normalizeCandidateVisibleSectionHeadingText(headingText);
    return visibleChildren(element, win).filter((child) => !isActionControl(child)).some((child) => {
      const text = candidateVisibleText(child, 80);
      if (!text) return false;
      const normalized = normalizeCandidateVisibleSectionHeadingText(text);
      if (!normalized || normalized === headingLabel) return false;
      if (candidateVisibleSectionKindFromHeading(text)) return false;
      return true;
    });
  }

  function candidateVisibleElementLooksLikeFieldValueRow(element, win) {
    if (!element) return false;
    const directLabel = candidateVisiblePairLabel(candidateDirectText(element, 80));
    if (!directLabel) return false;
    return visibleTextChildren(element, win).some((child) => candidateVisiblePairValue(candidateVisibleText(child, 300)));
  }

  function candidateVisibleHeadingLocalText(element, win) {
    if (!element || isActionControl(element)) return "";
    const direct = candidateDirectText(element, 40);
    if (candidateVisibleSectionKindFromHeading(direct)) {
      const nonActionChildren = visibleChildren(element, win).filter((child) => !isActionControl(child));
      const hasHeadingSemantics = /^H[1-6]$/.test(tagName(element)) || hasClassLike(element, /heading|title|section|toolbar/i);
      if ((!nonActionChildren.length || hasHeadingSemantics) && !candidateVisibleHasNonHeadingValueChild(element, win, direct)) return direct;
    }
    const children = visibleChildren(element, win).filter((child) => !isActionControl(child));
    if (!children.length || children.length > 4) return "";
    const localParts = children.map((child) => {
      if (candidateVisibleElementLooksLikeFieldValueRow(child, win)) return "";
      const childDirect = candidateDirectText(child, 40);
      if (childDirect) return childDirect;
      if (visibleChildren(child, win).filter((grandchild) => !isActionControl(grandchild)).length <= 2) {
        return candidateVisibleText(child, 40);
      }
      return "";
    }).filter(Boolean);
    const combined = localParts.join("");
    if (combined.length > 24) return "";
    return candidateVisibleSectionKindFromHeading(combined) ? combined : "";
  }

  function candidateVisibleSemanticHeadingElement(element, win) {
    if (!element || isActionControl(element)) return null;
    if (candidateVisibleSectionKindFromHeading(candidateVisibleHeadingLocalText(element, win))) return element;
    return visibleChildren(element, win).find((child) => candidateVisibleSectionKindFromHeading(candidateVisibleHeadingLocalText(child, win))) || null;
  }

  function candidateVisibleHeadingAnchors(rootElement, win, orderedElements, indexByElement) {
    const rawAnchors = orderedElements
      .filter((element) => element && element !== rootElement && isVisible(element, win) && !isActionControl(element))
      .map((element) => {
        if (candidateVisibleElementLooksLikeFieldValueRow(element, win)) return null;
        const text = candidateVisibleHeadingLocalText(element, win);
        const kind = candidateVisibleSectionKindFromHeading(text);
        if (!kind) return null;
        return {
          kind,
          element,
          index: indexByElement.get(element),
        };
      })
      .filter(Boolean);
    const deduped = rawAnchors
      .filter((anchor) => !rawAnchors.some((other) => {
        return other !== anchor
          && other.kind === anchor.kind
          && anchor.element.contains(other.element);
      }))
      .sort((left, right) => Number(left.index || 0) - Number(right.index || 0));
    return { rawAnchors, anchors: deduped };
  }

  function candidateVisibleRect(element) {
    if (!element || typeof element.getBoundingClientRect !== "function") return null;
    try {
      const rect = element.getBoundingClientRect();
      return {
        left: Number(rect.left || 0),
        top: Number(rect.top || 0),
        right: Number(rect.right || 0),
        bottom: Number(rect.bottom || 0),
        width: Number(rect.width || 0),
        height: Number(rect.height || 0),
      };
    } catch (_error) {
      return null;
    }
  }

  function candidateVisibleHorizontalOverlap(leftRect, rightRect) {
    if (!leftRect || !rightRect) return 0;
    return Math.max(0, Math.min(leftRect.right, rightRect.right) - Math.max(leftRect.left, rightRect.left));
  }

  function candidateVisibleElementInHeadingFlow(section, element) {
    if (!section || !section.heading || !element) return true;
    if (section.heading === element || section.heading.contains(element)) return true;
    const headingRect = candidateVisibleRect(section.heading);
    const elementRect = candidateVisibleRect(element);
    if (!headingRect || !elementRect || headingRect.width <= 0 || elementRect.width <= 0) return true;
    if (elementRect.bottom < headingRect.top - 2) return false;
    const nextRect = candidateVisibleRect(section.next_heading || null);
    if (nextRect && nextRect.height > 0 && elementRect.top >= nextRect.top - 2) return false;
    const overlap = candidateVisibleHorizontalOverlap(headingRect, elementRect);
    return overlap > 0 || elementRect.left <= headingRect.right + 80;
  }

  function candidateVisibleWrapperHasBody(wrapper, anchor, nextAnchorIndex, indexByElement, win) {
    const anchorIndex = Number(anchor.index || 0);
    return [wrapper].concat(allElements(wrapper)).some((candidate) => {
      if (!candidate || candidate === anchor.element || anchor.element.contains(candidate) || candidate.contains(anchor.element)) return false;
      if (!isVisible(candidate, win) || isActionControl(candidate)) return false;
      const index = indexByElement.get(candidate);
      if (!Number.isFinite(index) || index <= anchorIndex || index >= nextAnchorIndex) return false;
      return !!candidateVisibleText(candidate, 80);
    });
  }

  function candidateVisibleLocalSectionWrapper(rootElement, anchor, anchors, indexByElement, win) {
    const nextAnchor = anchors.find((item) => Number(item.index || 0) > Number(anchor.index || 0));
    const nextAnchorIndex = nextAnchor ? Number(nextAnchor.index || 0) : Number.POSITIVE_INFINITY;
    let current = anchor.element ? anchor.element.parentElement : null;
    while (current && current !== rootElement) {
      if (isVisible(current, win) && !isActionControl(current)) {
        const containsOtherHeading = anchors.some((other) => other !== anchor && current.contains(other.element));
        if (containsOtherHeading) return null;
        if (candidateVisibleWrapperHasBody(current, anchor, nextAnchorIndex, indexByElement, win)) return current;
      }
      current = current.parentElement;
    }
    return null;
  }

  function buildCandidateVisibleSectionMap(rootElement, win) {
    const orderedElements = [rootElement].concat(allElements(rootElement));
    const indexByElement = new WeakMap();
    orderedElements.forEach((element, index) => indexByElement.set(element, index));
    const headingDiscovery = candidateVisibleHeadingAnchors(rootElement, win, orderedElements, indexByElement);
    const sections = headingDiscovery.anchors.map((anchor, position) => {
      const nextAnchor = headingDiscovery.anchors[position + 1] || null;
      const wrapper = candidateVisibleLocalSectionWrapper(rootElement, anchor, headingDiscovery.anchors, indexByElement, win);
      const boundaryMode = wrapper ? "local_wrapper" : "dom_interval";
      return {
        kind: anchor.kind,
        element: wrapper || anchor.element,
        heading: anchor.element,
        next_heading: nextAnchor ? nextAnchor.element : null,
        index: wrapper ? indexByElement.get(wrapper) : anchor.index,
        anchor_index: anchor.index,
        start_index: anchor.index,
        end_index: nextAnchor ? nextAnchor.index : Number.POSITIVE_INFINITY,
        boundary_mode: boundaryMode,
      };
    });
    const infoByElement = new WeakMap();
    sections
      .filter((section) => section.boundary_mode === "local_wrapper")
      .forEach((section) => infoByElement.set(section.element, section));
    const firstSectionIndex = sections.length
      ? Math.min(...sections.map((section) => {
        return Number.isFinite(section.index) ? section.index : Number(section.start_index || Number.POSITIVE_INFINITY);
      }))
      : Number.POSITIVE_INFINITY;
    const header = { kind: "HEADER", element: rootElement, heading: null, index: 0 };
    const unknown = { kind: "UNKNOWN_SECTION", element: rootElement, heading: null, index: -1 };
    return {
      root: rootElement,
      orderedElements,
      indexByElement,
      sections,
      infoByElement,
      firstSectionIndex,
      header,
      unknown,
      heading_probe_candidate_count: headingDiscovery.rawAnchors.length,
      recognized_heading_count: headingDiscovery.anchors.length,
      deduplicated_heading_count: headingDiscovery.anchors.length,
      heading_kind_counts: headingDiscovery.anchors.reduce((counts, anchor) => {
        incrementCount(counts, anchor.kind);
        return counts;
      }, {}),
      section_boundary_local_wrapper_count: sections.filter((section) => section.boundary_mode === "local_wrapper").length,
      section_boundary_dom_interval_count: sections.filter((section) => section.boundary_mode === "dom_interval").length,
      section_discovery_failed_reason: headingDiscovery.rawAnchors.length > 0 && sections.length === 0 ? "PARSER_SECTION_BOUNDARY_NOT_BUILT" : "",
    };
  }

  function candidateVisibleSectionForElement(element, sectionMap) {
    if (!element || !sectionMap || !sectionMap.root) return { kind: "UNKNOWN_SECTION" };
    let current = element;
    while (current && current !== sectionMap.root) {
      const section = sectionMap.infoByElement.get(current);
      if (section) return section;
      current = current.parentElement;
    }
    const wrapperSection = (sectionMap.sections || []).find((section) => {
      return section.boundary_mode === "local_wrapper"
        && section.element
        && section.element !== element
        && section.element.contains(element);
    });
    if (wrapperSection) return wrapperSection;
    const index = sectionMap.indexByElement.get(element);
    const intervalSection = (sectionMap.sections || []).find((section) => {
      return Number.isFinite(index)
        && index > Number(section.start_index || 0)
        && index < Number(section.end_index || Number.POSITIVE_INFINITY)
        && candidateVisibleElementInHeadingFlow(section, element);
    });
    if (intervalSection) return intervalSection;
    if (Number.isFinite(index) && index < sectionMap.firstSectionIndex) return sectionMap.header;
    return sectionMap.unknown;
  }

  function candidateVisibleElementContainsNestedSection(element, sectionMap, owningSection = null) {
    if (!element || !sectionMap || !Array.isArray(sectionMap.sections)) return false;
    return sectionMap.sections.some((section) => {
      if (owningSection && section.element === owningSection.element) return false;
      return section.element !== element && element.contains(section.element);
    });
  }

  function candidateVisibleSectionStats(sectionMap) {
    const sectionCounts = {};
    (sectionMap.sections || []).forEach((section) => incrementCount(sectionCounts, section.kind));
    return {
      section_count: (sectionMap.sections || []).length + 1,
      section_kind_counts: sectionCounts,
      heading_probe_candidate_count: Number(sectionMap.heading_probe_candidate_count || 0),
      recognized_heading_count: Number(sectionMap.recognized_heading_count || 0),
      recognized_job_expectation_heading_count: Number((sectionMap.heading_kind_counts || {}).JOB_EXPECTATION || 0),
      recognized_personal_description_heading_count: Number((sectionMap.heading_kind_counts || {}).PERSONAL_DESCRIPTION || 0),
      recognized_work_experience_heading_count: Number((sectionMap.heading_kind_counts || {}).WORK_EXPERIENCE || 0),
      recognized_project_experience_heading_count: Number((sectionMap.heading_kind_counts || {}).PROJECT_EXPERIENCE || 0),
      recognized_education_experience_heading_count: Number((sectionMap.heading_kind_counts || {}).EDUCATION_EXPERIENCE || 0),
      recognized_skills_heading_count: Number((sectionMap.heading_kind_counts || {}).SKILLS || 0),
      deduplicated_heading_count: Number(sectionMap.deduplicated_heading_count || 0),
      section_boundary_local_wrapper_count: Number(sectionMap.section_boundary_local_wrapper_count || 0),
      section_boundary_dom_interval_count: Number(sectionMap.section_boundary_dom_interval_count || 0),
      section_discovery_failed_reason: sectionMap.section_discovery_failed_reason || "",
      header_candidate_count: 0,
      job_expectation_candidate_count: 0,
      personal_description_candidate_count: 0,
      work_experience_candidate_count: 0,
      project_experience_candidate_count: 0,
      education_experience_candidate_count: 0,
      skills_candidate_count: 0,
      unknown_section_candidate_count: 0,
      identity_zone_candidate_count: 0,
      identity_zone_qualified_count: 0,
      identity_zone_status: "UNKNOWN",
      identity_zone_reason_code: "",
      header_visible_node_count: 0,
      interactive_control_excluded_count: 0,
      action_control_signal_excluded_count: 0,
      eligible_text_block_count: 0,
      header_token_count: 0,
      section_entry_count_total: 0,
      raw_candidate_count_total: 0,
      per_field_candidate_counts: {},
      per_field_accepted_counts: {},
      rejection_reason_counts: {},
      rejected_source_count: 0,
      rejected_duplicate_count: 0,
      cross_section_rejected_count: 0,
      section_scope_rejected_count: 0,
      field_shape_rejected_count: 0,
      ambiguous_assignment_rejected_count: 0,
      accepted_field_count: 0,
    };
  }

  function recordCandidateVisibleRejection(stats, reasonCode, count = 1) {
    if (!stats || !reasonCode) return;
    if (!stats.rejection_reason_counts || typeof stats.rejection_reason_counts !== "object") stats.rejection_reason_counts = {};
    stats.rejection_reason_counts[reasonCode] = Number(stats.rejection_reason_counts[reasonCode] || 0) + Number(count || 1);
  }

  function candidateVisibleStatsKeyForSection(kind) {
    if (kind === "HEADER") return "header_candidate_count";
    if (kind === "JOB_EXPECTATION") return "job_expectation_candidate_count";
    if (kind === "PERSONAL_DESCRIPTION") return "personal_description_candidate_count";
    if (kind === "WORK_EXPERIENCE") return "work_experience_candidate_count";
    if (kind === "PROJECT_EXPERIENCE") return "project_experience_candidate_count";
    if (kind === "EDUCATION_EXPERIENCE") return "education_experience_candidate_count";
    if (kind === "SKILLS") return "skills_candidate_count";
    return "unknown_section_candidate_count";
  }

  function recordCandidateVisibleAttempt(stats, sectionKind, fieldName = "") {
    if (!stats) return;
    stats.raw_candidate_count_total = Number(stats.raw_candidate_count_total || 0) + 1;
    const key = candidateVisibleStatsKeyForSection(sectionKind);
    stats[key] = Number(stats[key] || 0) + 1;
    if (fieldName) {
      if (!stats.per_field_candidate_counts || typeof stats.per_field_candidate_counts !== "object") stats.per_field_candidate_counts = {};
      stats.per_field_candidate_counts[fieldName] = Number(stats.per_field_candidate_counts[fieldName] || 0) + 1;
    }
  }

  function candidateVisibleFieldAllowedInSection(fieldName, sectionKind) {
    const allowed = {
      display_name: ["HEADER"],
      active_status: ["HEADER"],
      age_display: ["HEADER"],
      education: ["HEADER"],
      work_years: ["HEADER"],
      job_status: ["HEADER"],
      current_role: ["HEADER"],
      expected_locations: ["JOB_EXPECTATION"],
      expected_roles: ["JOB_EXPECTATION"],
      expected_industries: ["JOB_EXPECTATION"],
      expected_salary: ["JOB_EXPECTATION"],
      self_description: ["PERSONAL_DESCRIPTION"],
      skill_tags: ["SKILLS"],
      company: ["WORK_EXPERIENCE"],
      role: ["WORK_EXPERIENCE"],
      department: ["WORK_EXPERIENCE"],
      tenure: ["WORK_EXPERIENCE"],
      description: ["WORK_EXPERIENCE"],
    }[fieldName] || [];
    return allowed.includes(sectionKind);
  }

  function candidateVisibleHasFieldValue(payload, fieldName, rawValue) {
    if (!payload || !fieldName) return false;
    const sanitized = sanitizeCandidateVisibleValue(fieldName, rawValue, visibleFieldValueLimit(fieldName)).value;
    if (!sanitized) return false;
    const existing = payload.fields && payload.fields[fieldName];
    if (Array.isArray(existing)) return existing.some((item) => item && item.value === sanitized);
    return !!(existing && existing.value === sanitized);
  }

  function candidateVisibleMinimalTextBlocks(rootElement, win, sectionMap = null) {
    const ordered = [rootElement].concat(allElements(rootElement));
    const blocks = [];
    const seen = new Set();
    ordered.forEach((element, fallbackIndex) => {
      if (!element || !isVisible(element, win)) return;
      const direct = candidateDirectText(element, 180);
      const visibleTextChildCount = visibleTextChildren(element, win).length;
      if (!direct && visibleTextChildCount > 0) return;
      const text = direct || candidateVisibleText(element, 180);
      if (candidateVisibleActionRejectReason(element, text)) return;
      if (!text || text.length > 180 || textHasNestedFieldLabels(text)) return;
      const rect = candidateVisibleRect(element);
      const index = sectionMap && sectionMap.indexByElement ? sectionMap.indexByElement.get(element) : fallbackIndex;
      const key = `${text}|${Math.round(rect && rect.left || 0)}|${Math.round(rect && rect.top || 0)}`;
      if (seen.has(key)) return;
      seen.add(key);
      blocks.push({
        element,
        text,
        index: Number.isFinite(index) ? index : fallbackIndex,
        rect,
        section: sectionMap ? candidateVisibleSectionForElement(element, sectionMap) : null,
      });
    });
    return blocks.sort((left, right) => Number(left.index || 0) - Number(right.index || 0));
  }

  function candidateVisibleBlocksForSection(sectionMap, section, win) {
    return candidateVisibleMinimalTextBlocks(sectionMap.root, win, sectionMap).filter((block) => {
      if (!block || !block.element || !section) return false;
      if (section.heading && (block.element === section.heading || section.heading.contains(block.element))) return false;
      return block.section && block.section.kind === section.kind && block.section.element === section.element;
    });
  }

  function candidateVisibleBlocksBeforeFirstSection(sectionMap, win) {
    return candidateVisibleMinimalTextBlocks(sectionMap.root, win, sectionMap).filter((block) => {
      if (!Number.isFinite(block.index)) return false;
      return block.index < Number(sectionMap.firstSectionIndex || Number.POSITIVE_INFINITY);
    });
  }

  function candidateVisibleDateRangeLike(text) {
    return /\d{4}[./-]?\d{0,2}\s*[-~至]\s*(\d{4}[./-]?\d{0,2}|至今|现在)/.test(safeString(text, 80));
  }

  function candidateVisibleSalaryLike(text) {
    return /\d{1,3}\s*[-~]\s*\d{1,3}\s*K|\d{1,3}\s*K|面议/i.test(safeString(text, 80));
  }

  function candidateVisibleEducationLike(text) {
    return /^(高中|中专|大专|本科|硕士|博士|MBA)(学历|学位)?$|^(统招)?(高中|中专|大专|本科|硕士|博士|MBA)$/.test(safeString(text, 80));
  }

  function candidateVisibleAgeLike(text) {
    return /^\d{1,2}\s*岁$|^\d{1,2}\s*[-~至]\s*\d{1,2}\s*岁$/.test(safeString(text, 80));
  }

  function candidateVisibleWorkYearsLike(text) {
    return /^(?:\d{1,2}\s*[-~至]\s*\d{1,2}\s*年|\d{1,2}\s*年(?:以上)?|应届|在校生|经验不限)$/.test(safeString(text, 80));
  }

  function candidateVisibleRoleLike(text) {
    return /工程师|开发|算法|产品|运营|测试|设计|架构|经理|主管|顾问|专员|总监|负责人|分析师|研究员/.test(safeString(text, 80));
  }

  function candidateVisibleLocationLike(text) {
    const value = safeString(text, 40);
    if (!value || value.length > 12) return false;
    if (candidateVisibleSalaryLike(value) || candidateVisibleDateRangeLike(value) || candidateVisibleEducationLike(value) || candidateVisibleRoleLike(value)) return false;
    if (/大学|学院|学校|专业|本科|硕士|博士|公司|科技|集团|有限|工作室|项目|系统|企业服务|互联网|电商|金融|教育|医疗|游戏|制造|咨询|行业/.test(value)) return false;
    return /^[\u4e00-\u9fa5]{2,8}(?:市|区|县)?$/.test(value);
  }

  function candidateVisibleDisplayNameLike(text) {
    const value = safeString(text, 40);
    if (value.length < 2 || value.length > 24) return false;
    if (candidateVisibleAgeLike(value) || candidateVisibleEducationLike(value) || candidateVisibleWorkYearsLike(value) || candidateVisibleSalaryLike(value) || candidateVisibleDateRangeLike(value)) return false;
    if (/公司|集团|大学|学院|学校|专业|工程师|开发|项目|系统|负责|在职|离职|应届|到岗/.test(value)) return false;
    return !textHasNestedFieldLabels(value);
  }

  function candidateVisibleJobStatusLike(text) {
    const value = safeString(text, 80);
    return /在职|离职|到岗|考虑机会|求职|应届|暂不考虑|观望|随时/.test(value) && value.length <= 60;
  }

  function candidateVisibleScopedPairs(rootElement, win, sectionMap, stats) {
    return visibleLabelValuePairs(rootElement, win).filter((pair) => {
      return !candidateVisibleActionRejectReason(pair.element, pair.value)
        && !candidateVisibleActionRejectReason(pair.element, pair.label);
    }).map((pair) => {
      const section = candidateVisibleSectionForElement(pair.element, sectionMap);
      return {
        ...pair,
        section_kind: section.kind,
        section,
        crosses_section_boundary: candidateVisibleElementContainsNestedSection(pair.element, sectionMap, section),
      };
    });
  }

  function sectionHeadingElement(element, win) {
    return candidateVisibleSemanticHeadingElement(element, win);
  }

  function sectionHeadingText(element, win) {
    const heading = sectionHeadingElement(element, win);
    return heading ? candidateVisibleHeadingLocalText(heading, win) : "";
  }

  function sectionBodyText(sectionOrElement, win, limit = 500) {
    const section = sectionOrElement && sectionOrElement.element ? sectionOrElement : null;
    const element = section ? section.element : sectionOrElement;
    const heading = section ? section.heading : sectionHeadingElement(element, win);
    const children = visibleChildren(element, win).filter((child) => {
      if (!child || child === heading || (heading && child.contains(heading))) return false;
      return true;
    });
    return children.map((child) => candidateVisibleText(child, limit)).filter(Boolean).join(" ");
  }

  function findCandidateVisibleSections(rootElement, win, pattern) {
    return [rootElement].concat(allElements(rootElement))
      .filter((element) => isVisible(element, win))
      .filter((element) => pattern.test(sectionHeadingText(element, win)))
      .slice(0, 6);
  }

  function addScopedCandidateVisibleField(payload, fieldName, value, confidence, sourceKind, pair, stats, asArray = false) {
    if (!fieldName || !pair) return false;
    recordCandidateVisibleAttempt(stats, pair.section_kind, fieldName);
    if (pair.crosses_section_boundary) {
      stats.cross_section_rejected_count += 1;
      recordCandidateVisibleRejection(stats, "CROSS_SECTION_REJECTED");
      return false;
    }
    if (!candidateVisibleFieldAllowedInSection(fieldName, pair.section_kind)) {
      stats.section_scope_rejected_count += 1;
      stats.rejected_source_count = Number(stats.rejected_source_count || 0) + 1;
      recordCandidateVisibleRejection(stats, "SECTION_MISMATCH");
      return false;
    }
    const duplicateValue = candidateVisibleHasFieldValue(payload, fieldName, value);
    const beforeAmbiguous = !!(payload._ambiguous_scalar_fields && payload._ambiguous_scalar_fields[fieldName]);
    const accepted = asArray
      ? addCandidateVisibleArrayField(payload, fieldName, value, confidence, sourceKind)
      : (addCandidateVisibleField(payload, fieldName, value, confidence, sourceKind) ? 1 : 0);
    if (accepted > 0) {
      stats.accepted_field_count += accepted;
      if (!stats.per_field_accepted_counts || typeof stats.per_field_accepted_counts !== "object") stats.per_field_accepted_counts = {};
      stats.per_field_accepted_counts[fieldName] = Number(stats.per_field_accepted_counts[fieldName] || 0) + accepted;
      return true;
    }
    if (!beforeAmbiguous && payload._ambiguous_scalar_fields && payload._ambiguous_scalar_fields[fieldName]) {
      stats.ambiguous_assignment_rejected_count += 1;
      recordCandidateVisibleRejection(stats, "FIELD_TYPE_AMBIGUOUS");
    } else if (duplicateValue) {
      stats.rejected_duplicate_count = Number(stats.rejected_duplicate_count || 0) + 1;
      recordCandidateVisibleRejection(stats, "DUPLICATE_CANDIDATE");
    } else {
      stats.field_shape_rejected_count += 1;
      recordCandidateVisibleRejection(stats, "FIELD_SHAPE_INVALID");
    }
    return false;
  }

  function candidateVisibleHeaderTokenKind(text) {
    if (candidateVisibleAgeLike(text)) return "age_display";
    if (candidateVisibleEducationLike(text)) return "education";
    if (candidateVisibleWorkYearsLike(text) && !candidateVisibleDateRangeLike(text)) return "work_years";
    if (candidateVisibleJobStatusLike(text)) return "job_status";
    return "";
  }

  function candidateVisibleHeaderIdentityTokenize(text) {
    const value = safeString(text, 180)
      .replace(/\s*[|｜]\s*/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!value) return [];
    const roughParts = value.split(/\s+/).map((item) => item.trim()).filter(Boolean);
    if (roughParts.length > 1) return roughParts.slice(0, 12);
    const tokens = [];
    let rest = value;
    [
      /\d{1,2}\s*岁/g,
      /(?:高中|中专|大专|本科|硕士|博士|MBA)(?:学历|学位)?/g,
      /(?:\d{1,2}\s*[-~至]\s*\d{1,2}\s*年|\d{1,2}\s*年(?:以上)?|应届|在校生|经验不限)/g,
      /(?:在职|离职|到岗|考虑机会|求职|应届|暂不考虑|观望|随时)[^|｜\s]{0,12}/g,
    ].forEach((pattern) => {
      const matches = Array.from(rest.matchAll(pattern)).map((match) => match[0]).filter(Boolean);
      matches.forEach((match) => {
        tokens.push(match.trim());
        rest = rest.replace(match, " ");
      });
    });
    rest.replace(/[|｜，,、;；/]+/g, " ")
      .split(/\s+/)
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((item) => tokens.unshift(item));
    return Array.from(new Set(tokens)).slice(0, 12);
  }

  function candidateVisibleElementNodeCount(element) {
    return element ? 1 + allElements(element).length : 0;
  }

  function candidateVisibleElementTextBlockCount(element, blocks) {
    return blocks.filter((block) => element === block.element || element.contains(block.element)).length;
  }

  function candidateVisibleHeaderAnchorLike(element) {
    if (!element) return false;
    if (tagName(element) === "header") return true;
    if (hasClassLike(element, /avatar|photo|portrait|identity|profile|summary|name|basic|candidate|geek|user/i)) return true;
    return allElements(element).some((child) => hasClassLike(child, /avatar|photo|portrait|identity|profile|summary|name|basic|candidate|geek|user/i));
  }

  function candidateVisibleHeaderPreFilterStats(sectionMap, win, stats) {
    if (!sectionMap || !sectionMap.root) return;
    const firstIndex = Number(sectionMap.firstSectionIndex || Number.POSITIVE_INFINITY);
    const visibleBefore = (sectionMap.orderedElements || []).filter((element) => {
      const index = sectionMap.indexByElement.get(element);
      return Number.isFinite(index) && index < firstIndex && isVisible(element, win);
    });
    stats.header_visible_node_count = visibleBefore.filter((element) => !candidateVisibleActionRejectReason(element, candidateDirectText(element, 60))).length;
    visibleBefore.forEach((element) => {
      const text = candidateDirectText(element, 60) || candidateVisibleText(element, 60);
      if (candidateVisibleActionTextSignal(text)) {
        stats.action_control_signal_excluded_count = Number(stats.action_control_signal_excluded_count || 0) + 1;
        recordCandidateVisibleRejection(stats, "ACTION_CONTROL_SIGNAL");
      }
      const reason = candidateVisibleActionRejectReason(element, text);
      if (reason === "INTERACTIVE_NODE" || reason === "INTERACTIVE_ANCESTOR") {
        stats.interactive_control_excluded_count = Number(stats.interactive_control_excluded_count || 0) + 1;
        recordCandidateVisibleRejection(stats, reason);
      }
    });
  }

  function candidateVisibleIdentityZone(sectionMap, win, stats) {
    candidateVisibleHeaderPreFilterStats(sectionMap, win, stats);
    const blocks = candidateVisibleBlocksBeforeFirstSection(sectionMap, win)
      .filter((block) => !candidateVisiblePairLabel(block.text) && !candidateVisibleSectionKindFromHeading(block.text))
      .filter((block) => !candidateVisibleActionRejectReason(block.element, block.text));
    const zoneMap = new Map();
    blocks.forEach((block) => {
      let current = block.element;
      while (current && current !== sectionMap.root) {
        if (isVisible(current, win) && !candidateVisibleActionRejectReason(current, "")) {
          if (!zoneMap.has(current)) zoneMap.set(current, { element: current, blocks: [] });
          zoneMap.get(current).blocks.push(block);
        }
        current = current.parentElement;
      }
    });
    const rootRect = candidateVisibleRect(sectionMap.root) || { width: 0, height: 0 };
    const rootArea = Math.max(1, Number(rootRect.width || 0) * Number(rootRect.height || 0));
    const candidates = Array.from(zoneMap.values()).map((candidate) => {
      const tokens = candidate.blocks.flatMap((block) => candidateVisibleHeaderIdentityTokenize(block.text));
      const metaKinds = new Set(tokens.map(candidateVisibleHeaderTokenKind).filter(Boolean));
      const nameTokens = tokens.filter((token) => {
        return candidateVisibleDisplayNameLike(token)
          && !candidateVisibleHeaderTokenKind(token)
          && !candidateVisibleActionTextSignal(token)
          && !candidateVisibleSectionKindFromHeading(token);
      });
      const rect = candidateVisibleRect(candidate.element) || { width: 0, height: 0 };
      const area = Math.max(0, Number(rect.width || 0) * Number(rect.height || 0));
      const nodeCount = candidateVisibleElementNodeCount(candidate.element);
      const textBlockCount = candidateVisibleElementTextBlockCount(candidate.element, blocks);
      const textLength = candidate.blocks.reduce((total, block) => total + safeString(block.text, 180).length, 0);
      const bounded = nodeCount <= 32
        && textBlockCount <= 16
        && textLength <= 220
        && (!area || area <= rootArea * 0.55);
      const anchor = candidateVisibleHeaderAnchorLike(candidate.element);
      const qualified = bounded && nameTokens.length === 1 && metaKinds.size >= 2;
      return {
        ...candidate,
        tokens,
        metaKinds,
        nameTokens,
        nodeCount,
        textBlockCount,
        textLength,
        bounded,
        anchor,
        score: (qualified ? 100 : 0) + metaKinds.size * 10 + (anchor ? 5 : 0) - Math.min(20, nodeCount),
        qualified,
      };
    });
    const qualified = candidates.filter((candidate) => candidate.qualified)
      .sort((left, right) => right.score - left.score || left.nodeCount - right.nodeCount || left.textLength - right.textLength);
    stats.identity_zone_candidate_count = candidates.length;
    stats.identity_zone_qualified_count = qualified.length;
    if (!qualified.length) {
      stats.identity_zone_status = "IDENTITY_ZONE_NOT_FOUND";
      stats.identity_zone_reason_code = "IDENTITY_ZONE_NOT_FOUND";
      recordCandidateVisibleRejection(stats, "IDENTITY_ZONE_NOT_FOUND");
      return { status: "IDENTITY_ZONE_NOT_FOUND", blocks: [], tokens: [] };
    }
    if (qualified.length > 1 && qualified[0].score === qualified[1].score && qualified[0].nodeCount === qualified[1].nodeCount) {
      stats.identity_zone_status = "IDENTITY_ZONE_AMBIGUOUS";
      stats.identity_zone_reason_code = "IDENTITY_ZONE_AMBIGUOUS";
      recordCandidateVisibleRejection(stats, "IDENTITY_ZONE_AMBIGUOUS");
      return { status: "IDENTITY_ZONE_AMBIGUOUS", blocks: [], tokens: [] };
    }
    stats.identity_zone_status = "HEADER_IDENTITY_ZONE_QUALIFIED";
    stats.identity_zone_reason_code = "";
    return { status: "HEADER_IDENTITY_ZONE_QUALIFIED", ...qualified[0] };
  }

  function extractHeaderSummaryFields(rootElement, win, payload, sectionMap, stats) {
    const identityZone = candidateVisibleIdentityZone(sectionMap, win, stats);
    const headerBlocks = identityZone.status === "HEADER_IDENTITY_ZONE_QUALIFIED"
      ? identityZone.blocks
      : [];
    const headerTokens = headerBlocks
      .flatMap((block) => candidateVisibleHeaderIdentityTokenize(block.text).map((text) => ({ text, element: block.element })))
      .filter((token) => token.text && !candidateVisibleActionRejectReason(token.element, token.text));
    stats.header_token_count = headerTokens.length;
    let displayNameAssigned = false;
    headerTokens.forEach((token) => {
      const pair = {
        section_kind: "HEADER",
        section: sectionMap.header,
        element: token.element,
        crosses_section_boundary: false,
      };
      const tokenField = candidateVisibleHeaderTokenKind(token.text);
      if (!displayNameAssigned && !tokenField && candidateVisibleDisplayNameLike(token.text)) {
        displayNameAssigned = addScopedCandidateVisibleField(payload, "display_name", token.text, "HIGH", "HEADER_IDENTITY_ZONE_TOKEN", pair, stats, false) || displayNameAssigned;
        return;
      }
      if (tokenField === "age_display") {
        addScopedCandidateVisibleField(payload, "age_display", token.text, "HIGH", "HEADER_IDENTITY_ZONE_TOKEN", pair, stats, false);
        return;
      }
      if (tokenField === "education") {
        addScopedCandidateVisibleField(payload, "education", token.text, "HIGH", "HEADER_IDENTITY_ZONE_TOKEN", pair, stats, false);
        return;
      }
      if (tokenField === "work_years") {
        addScopedCandidateVisibleField(payload, "work_years", token.text, "HIGH", "HEADER_IDENTITY_ZONE_TOKEN", pair, stats, false);
        return;
      }
      if (tokenField === "job_status") {
        addScopedCandidateVisibleField(payload, "job_status", token.text, "MEDIUM", "HEADER_IDENTITY_ZONE_TOKEN", pair, stats, false);
      }
    });
    candidateVisibleScopedPairs(rootElement, win, sectionMap, stats).forEach((pair) => {
      const fieldName = candidateVisibleLabelField(pair.label);
      if (!fieldName) return;
      if (candidateVisibleHasFieldValue(payload, fieldName, pair.value)) {
        stats.rejected_duplicate_count = Number(stats.rejected_duplicate_count || 0) + 1;
        return;
      }
      if (["expected_locations", "expected_roles", "expected_industries"].includes(fieldName)) {
        addScopedCandidateVisibleField(payload, fieldName, pair.value, fieldName === "expected_industries" ? "MEDIUM" : "HIGH", `${pair.section_kind}_${pair.source_kind}`, pair, stats, true);
      } else {
        addScopedCandidateVisibleField(payload, fieldName, pair.value, fieldName === "current_role" ? "MEDIUM" : "HIGH", `${pair.section_kind}_${pair.source_kind}`, pair, stats, false);
      }
    });
  }

  function extractJobExpectationFields(_rootElement, win, payload, sectionMap, stats) {
    (sectionMap.sections || []).filter((section) => section.kind === "JOB_EXPECTATION").slice(0, 1).forEach((section) => {
      const blocks = candidateVisibleBlocksForSection(sectionMap, section, win)
        .filter((block) => !candidateVisiblePairLabel(block.text) && !candidateVisibleSectionKindFromHeading(block.text));
      let roleAssigned = false;
      blocks.forEach((block) => {
        const pair = {
          section_kind: section.kind,
          section,
          element: block.element,
          crosses_section_boundary: false,
        };
        if (candidateVisibleSalaryLike(block.text)) {
          addScopedCandidateVisibleField(payload, "expected_salary", block.text, "HIGH", "JOB_EXPECTATION_TOKEN", pair, stats, false);
          return;
        }
        if (candidateVisibleLocationLike(block.text)) {
          addScopedCandidateVisibleField(payload, "expected_locations", block.text, "HIGH", "JOB_EXPECTATION_TOKEN", pair, stats, true);
          return;
        }
        if (!roleAssigned && candidateVisibleRoleLike(block.text) && !candidateVisibleEducationLike(block.text) && !candidateVisibleDateRangeLike(block.text)) {
          roleAssigned = addScopedCandidateVisibleField(payload, "expected_roles", block.text, "HIGH", "JOB_EXPECTATION_TOKEN", pair, stats, true) || roleAssigned;
        }
      });
    });
  }

  function candidateVisibleSectionBodyText(sectionMap, section, win, limit = 500) {
    const blocks = candidateVisibleBlocksForSection(sectionMap, section, win)
      .filter((block) => !candidateVisiblePairLabel(block.text) && !candidateVisibleSectionKindFromHeading(block.text));
    return blocks.map((block) => block.text).filter(Boolean).join(" ").slice(0, limit).trim();
  }

  function extractHeadingSections(_rootElement, win, payload, sectionMap, stats) {
    (sectionMap.sections || []).filter((section) => section.kind === "PERSONAL_DESCRIPTION").slice(0, 1).forEach((section) => {
      const pair = {
        section_kind: section.kind,
        section,
        crosses_section_boundary: candidateVisibleElementContainsNestedSection(section.element, sectionMap, section),
      };
      const bodyText = candidateVisibleSectionBodyText(sectionMap, section, win, 500);
      addScopedCandidateVisibleField(payload, "self_description", bodyText, "HIGH", `${section.kind}_SECTION_BODY`, pair, stats, false);
    });
    (sectionMap.sections || []).filter((section) => section.kind === "SKILLS").slice(0, 1).forEach((section) => {
      const chips = visibleTextChildren(section.element, win)
        .filter((child) => !(section.heading && (child === section.heading || child.contains(section.heading))))
        .flatMap((child) => visibleTextChildren(child, win).length ? visibleTextChildren(child, win) : [child])
        .map((child) => candidateVisibleText(child, 60))
        .filter((text) => text && !/技能|标签|关键字/.test(text))
        .slice(0, 20);
      const pair = {
        section_kind: section.kind,
        section,
        crosses_section_boundary: candidateVisibleElementContainsNestedSection(section.element, sectionMap, section),
      };
      chips.forEach((chip) => addScopedCandidateVisibleField(payload, "skill_tags", chip, "MEDIUM", `${section.kind}_CHIP`, pair, stats, true));
    });
  }

  function candidateVisibleSectionEntryElements(sectionMap, section, win) {
    const inSection = (element) => {
      const candidateSection = candidateVisibleSectionForElement(element, sectionMap);
      return candidateSection && candidateSection.kind === section.kind && candidateSection.element === section.element;
    };
    const candidates = [section.element].concat(allElements(section.element))
      .filter((element) => element && element !== section.element && element !== section.heading)
      .filter((element) => !(section.heading && section.heading.contains(element)))
      .filter((element) => isVisible(element, win) && !isActionControl(element) && inSection(element))
      .filter((element) => {
        const tag = tagName(element);
        return tag === "article"
          || tag === "li"
          || hasClassLike(element, /card|item|entry|experience|history|project|education|school|work/i);
      })
      .filter((element) => !candidateVisibleElementContainsNestedSection(element, sectionMap, section))
      .sort((left, right) => Number(sectionMap.indexByElement.get(left) || 0) - Number(sectionMap.indexByElement.get(right) || 0));
    const articleEntries = candidates.filter((element) => tagName(element) === "article");
    const explicitEntries = articleEntries.length ? articleEntries : candidates.filter((element) => tagName(element) === "li");
    const pool = explicitEntries.length ? explicitEntries : candidates;
    const deduped = pool.filter((candidate) => {
      const candidateTag = tagName(candidate);
      return !pool.some((other) => {
        if (other === candidate) return false;
        const otherTag = tagName(other);
        if (explicitEntries.length && (candidateTag === "article" || candidateTag === "li")) return false;
        return other.contains(candidate) && candidateVisibleText(other, 300).length <= 300 && otherTag !== "div";
      });
    });
    if (deduped.length) return deduped;
    return candidateVisibleBlocksForSection(sectionMap, section, win).length ? [section.element] : [];
  }

  function candidateVisibleBlocksForEntry(sectionMap, section, entry, win) {
    return candidateVisibleBlocksForSection(sectionMap, section, win)
      .filter((block) => entry === section.element || entry.contains(block.element))
      .filter((block) => !candidateVisiblePairLabel(block.text) && !candidateVisibleSectionKindFromHeading(block.text));
  }

  function addExperienceItemField(payload, item, itemField, rawValue, stats, sourceKind = "EXPERIENCE_TOKEN") {
    const fieldForValidation = {
      company: "company",
      role: "role",
      department: "department",
      tenure: "tenure",
      description: "description",
      project_name: "description",
      school: "company",
      major: "role",
      degree: "education",
    }[itemField] || itemField;
    const result = visibleFieldEntry(fieldForValidation, rawValue, itemField === "description" ? "MEDIUM" : "HIGH", sourceKind);
    payload.rejected_sensitive_value_count += result.rejected_sensitive_value_count;
    if (result.warning) payload.warnings.push(result.warning);
    if (!result.entry) {
      stats.field_shape_rejected_count += 1;
      return false;
    }
    if (item[itemField] === result.entry.value) {
      stats.rejected_duplicate_count = Number(stats.rejected_duplicate_count || 0) + 1;
      return false;
    }
    if (item[itemField] && item[itemField] !== result.entry.value) {
      stats.ambiguous_assignment_rejected_count += 1;
      return false;
    }
    item[itemField] = result.entry.value;
    stats.accepted_field_count += 1;
    return true;
  }

  function classifyWorkExperienceToken(text, item) {
    if (candidateVisibleDateRangeLike(text)) return "tenure";
    if (/负责|参与|主导|建设|研发|设计|维护|交付|平台|系统|业务/.test(text) && text.length >= 6) return "description";
    if (candidateVisibleRoleLike(text)) return "role";
    if (/公司|科技|集团|有限|服务|数据|网络|信息|工作室|中心|银行|咨询/.test(text)) return "company";
    if (!item.company && text.length <= 40 && !candidateVisibleEducationLike(text) && !candidateVisibleSalaryLike(text)) return "company";
    return "";
  }

  function classifyProjectExperienceToken(text, item) {
    if (candidateVisibleDateRangeLike(text)) return "tenure";
    if (!item.project_name && text.length <= 60 && !candidateVisibleEducationLike(text) && !candidateVisibleSalaryLike(text)) return "project_name";
    if (/负责|参与|主导|建设|研发|设计|维护|交付|业务|链路/.test(text) && text.length >= 6) return "description";
    return "";
  }

  function classifyEducationExperienceToken(text, item) {
    if (candidateVisibleDateRangeLike(text)) return "tenure";
    if (candidateVisibleEducationLike(text)) return "degree";
    if (/大学|学院|学校|院校|高中|中学/.test(text)) return "school";
    if (/专业|科学|工程|技术|管理|金融|数学|计算机|软件/.test(text) && !item.major) return "major";
    return "";
  }

  function extractWorkExperienceFromCard(card, win, payload, sectionMap, stats, workSection) {
    const item = {};
    visibleLabelValuePairs(card, win).forEach((pair) => {
      const fieldName = workExperienceLabelField(pair.label);
      if (!fieldName) return;
      recordCandidateVisibleAttempt(stats, workSection.kind);
      if (candidateVisibleElementContainsNestedSection(pair.element, sectionMap, workSection)) {
        stats.cross_section_rejected_count += 1;
        return;
      }
      const result = visibleFieldEntry(fieldName, pair.value, fieldName === "description" ? "MEDIUM" : "HIGH", pair.source_kind);
      payload.rejected_sensitive_value_count += result.rejected_sensitive_value_count;
      if (result.warning) payload.warnings.push(result.warning);
      if (result.entry) {
        item[fieldName] = result.entry.value;
        stats.accepted_field_count += 1;
      } else {
        stats.field_shape_rejected_count += 1;
      }
    });
    candidateVisibleBlocksForEntry(sectionMap, workSection, card, win).forEach((block) => {
      const fieldName = classifyWorkExperienceToken(block.text, item);
      if (!fieldName) return;
      recordCandidateVisibleAttempt(stats, workSection.kind);
      addExperienceItemField(payload, item, fieldName, block.text, stats, "WORK_EXPERIENCE_TOKEN");
    });
    const skillTags = [card].concat(allElements(card))
      .filter((element) => isVisible(element, win))
      .filter((element) => hasClassLike(element, /skill|tag|chip|keyword/i))
      .flatMap((element) => {
        const children = visibleTextChildren(element, win);
        return children.length ? children.map((child) => candidateVisibleText(child, 60)) : [candidateVisibleText(element, 60)];
      })
      .filter((text) => text && !/技能|标签|关键字/.test(text));
    const uniqueSkills = [];
    skillTags.forEach((skill) => {
      const result = visibleFieldEntry("skill_tags", skill, "MEDIUM", "SECTION");
      payload.rejected_sensitive_value_count += result.rejected_sensitive_value_count;
      if (result.warning) payload.warnings.push(result.warning);
      if (result.entry && !uniqueSkills.includes(result.entry.value)) {
        uniqueSkills.push(result.entry.value);
        stats.accepted_field_count += 1;
      }
    });
    if (uniqueSkills.length) item.skill_tags = uniqueSkills.slice(0, 20);
    if (Object.keys(item).length) return item;
    return null;
  }

  function candidateVisibleIntervalSectionElements(sectionMap, section, win) {
    return (sectionMap.orderedElements || []).filter((element) => {
      if (!element || element === section.element || element === section.heading || (section.heading && section.heading.contains(element))) return false;
      if (!isVisible(element, win) || isActionControl(element)) return false;
      const index = sectionMap.indexByElement.get(element);
      if (!Number.isFinite(index) || index <= Number(section.start_index || 0) || index >= Number(section.end_index || Number.POSITIVE_INFINITY)) return false;
      if (!candidateVisibleElementInHeadingFlow(section, element)) return false;
      return !!candidateVisibleText(element, 80);
    });
  }

  function extractWorkExperiences(_rootElement, win, payload, sectionMap, stats) {
    (sectionMap.sections || []).filter((section) => section.kind === "WORK_EXPERIENCE").slice(0, 1).forEach((section) => {
      const cards = candidateVisibleSectionEntryElements(sectionMap, section, win);
      stats.section_entry_count_total = Number(stats.section_entry_count_total || 0) + cards.length;
      cards.forEach((card) => {
        const item = extractWorkExperienceFromCard(card, win, payload, sectionMap, stats, section);
        if (item) payload.work_experiences.push(item);
      });
    });
    payload.work_experiences = payload.work_experiences.slice(0, 8);
    incrementCandidateVisibleCount(payload);
  }

  function extractGenericExperienceSection(sectionMap, win, payload, stats, kind, targetKey, classifier, sourceKind) {
    (sectionMap.sections || []).filter((section) => section.kind === kind).slice(0, 1).forEach((section) => {
      const entries = candidateVisibleSectionEntryElements(sectionMap, section, win);
      stats.section_entry_count_total = Number(stats.section_entry_count_total || 0) + entries.length;
      if (!Array.isArray(payload[targetKey])) payload[targetKey] = [];
      entries.forEach((entry) => {
        const item = {};
        candidateVisibleBlocksForEntry(sectionMap, section, entry, win).forEach((block) => {
          const itemField = classifier(block.text, item);
          if (!itemField) return;
          recordCandidateVisibleAttempt(stats, section.kind);
          addExperienceItemField(payload, item, itemField, block.text, stats, sourceKind);
        });
        if (Object.keys(item).length) payload[targetKey].push(item);
      });
      payload[targetKey] = payload[targetKey].slice(0, 8);
    });
  }

  function validateCandidateVisibleFields(payload) {
    const blocked = [];
    if (!payload || payload.schema_version !== CANDIDATE_VISIBLE_FIELDS_SCHEMA_VERSION) blocked.push("invalid_schema_version");
    const text = JSON.stringify(payload || {});
    if (/(?:\+?86[-\s]?)?1[3-9]\d{9}/.test(text)) blocked.push("phone");
    if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(text)) blocked.push("email");
    if (/(微信|wechat|weixin|wx)[:：]?\s*[A-Za-z0-9_-]{3,}/i.test(text)) blocked.push("wechat");
    if (/\b(cookie|token|authorization|bearer|password|api[_-]?key|验证码)\b/i.test(text)) blocked.push("auth_or_secret");
    if (/<[a-z][\s\S]*>/i.test(text)) blocked.push("html_or_dom");
    if (/\b(?:document\.querySelector|XPath|localStorage|sessionStorage)\b/i.test(text)) blocked.push("selector_or_storage");
    return { ok: blocked.length === 0, blocked_categories: Array.from(new Set(blocked)).sort() };
  }

  function candidateVisibleFieldsPipeline(rootAnalysis, detailRoot, win, payload, options = {}) {
    const qualifiedRoot = rootAnalysis && rootAnalysis.status === DETAIL_ROOT_EVIDENCE_STATUS && detailRoot ? 1 : 0;
    const visibleNodes = detailRoot
      ? [detailRoot].concat(allElements(detailRoot)).filter((element) => isVisible(element, win) && !isActionControl(element)).length
      : 0;
    const acceptedCount = Number(payload && payload.field_count || 0);
    const parserDiagnostics = payload && payload.parser_diagnostics && typeof payload.parser_diagnostics === "object"
      ? payload.parser_diagnostics
      : {};
    const eligibleTextBlockCount = Number(parserDiagnostics.eligible_text_block_count || 0);
    const rawCandidates = Number(parserDiagnostics.raw_candidate_count_total || parserDiagnostics.raw_field_candidate_count || 0);
    const headingCount = Number(parserDiagnostics.recognized_heading_count || 0);
    const headerTokenCount = Number(parserDiagnostics.header_token_count || 0);
    const sectionEntryCount = Number(parserDiagnostics.section_entry_count_total || 0);
    let failureStage = "";
    let failureCode = "";
    if (qualifiedRoot <= 0) {
      failureStage = "DETAIL_ROOT";
      failureCode = rootAnalysis && (rootAnalysis.reason_code || rootAnalysis.status) || "NO_QUALIFIED_DETAIL_ROOT";
    } else if (eligibleTextBlockCount <= 0) {
      failureStage = "VISIBLE_TEXT";
      failureCode = "NO_ELIGIBLE_TEXT_BLOCKS";
    } else if (headingCount <= 0 && headerTokenCount <= 0) {
      failureStage = "SECTION_DISCOVERY";
      failureCode = "NO_SECTION_OR_HEADER_CANDIDATES";
    } else if (rawCandidates <= 0) {
      failureStage = "CANDIDATE_GENERATION";
      failureCode = sectionEntryCount > 0 ? "NO_RAW_FIELD_CANDIDATES" : (parserDiagnostics.section_discovery_failed_reason || "NO_SECTION_LOCAL_ENTRIES");
    } else if (acceptedCount <= 0) {
      failureStage = "FIELD_VALIDATION";
      failureCode = parserDiagnostics.section_discovery_failed_reason
        || (Number(parserDiagnostics.cross_section_rejected_count || 0) > 0 ? "ALL_CANDIDATES_REJECTED_CROSS_SECTION"
          : (Number(parserDiagnostics.section_scope_rejected_count || 0) > 0 ? "ALL_CANDIDATES_REJECTED_SOURCE"
            : (Number(parserDiagnostics.field_shape_rejected_count || 0) > 0 ? "ALL_CANDIDATES_REJECTED_SHAPE"
              : (Number(parserDiagnostics.ambiguous_assignment_rejected_count || 0) > 0 ? "ALL_CANDIDATES_REJECTED_AMBIGUITY" : "ALL_CANDIDATES_REJECTED"))));
    }
    return {
      schema_version: CANDIDATE_VISIBLE_FIELDS_PIPELINE_SCHEMA_VERSION,
      captured_at: options.captured_at || nowIso(),
      extract_invoked: qualifiedRoot > 0,
      qualified_detail_root_count: qualifiedRoot,
      scanned_visible_node_count: visibleNodes,
      raw_field_candidate_count: rawCandidates,
      eligible_text_block_count: eligibleTextBlockCount,
      parser_version: "candidate-visible-fields-parser-v2",
      provenance_consistent: true,
      identity_zone_candidate_count: Number(parserDiagnostics.identity_zone_candidate_count || 0),
      identity_zone_qualified_count: Number(parserDiagnostics.identity_zone_qualified_count || 0),
      identity_zone_status: parserDiagnostics.identity_zone_status || "UNKNOWN",
      identity_zone_reason_code: parserDiagnostics.identity_zone_reason_code || "",
      header_visible_node_count: Number(parserDiagnostics.header_visible_node_count || 0),
      interactive_control_excluded_count: Number(parserDiagnostics.interactive_control_excluded_count || 0),
      action_control_signal_excluded_count: Number(parserDiagnostics.action_control_signal_excluded_count || 0),
      extract_accepted_field_count: acceptedCount,
      section_count: Number(parserDiagnostics.section_count || 0),
      section_count_total: Number(parserDiagnostics.section_count || 0),
      heading_probe_candidate_count: Number(parserDiagnostics.heading_probe_candidate_count || 0),
      recognized_heading_count: Number(parserDiagnostics.recognized_heading_count || 0),
      recognized_job_expectation_heading_count: Number(parserDiagnostics.recognized_job_expectation_heading_count || 0),
      recognized_personal_description_heading_count: Number(parserDiagnostics.recognized_personal_description_heading_count || 0),
      recognized_work_experience_heading_count: Number(parserDiagnostics.recognized_work_experience_heading_count || 0),
      recognized_project_experience_heading_count: Number(parserDiagnostics.recognized_project_experience_heading_count || 0),
      recognized_education_experience_heading_count: Number(parserDiagnostics.recognized_education_experience_heading_count || 0),
      recognized_skills_heading_count: Number(parserDiagnostics.recognized_skills_heading_count || 0),
      deduplicated_heading_count: Number(parserDiagnostics.deduplicated_heading_count || 0),
      section_boundary_local_wrapper_count: Number(parserDiagnostics.section_boundary_local_wrapper_count || 0),
      section_boundary_dom_interval_count: Number(parserDiagnostics.section_boundary_dom_interval_count || 0),
      section_discovery_failed_reason: parserDiagnostics.section_discovery_failed_reason || "",
      header_candidate_count: Number(parserDiagnostics.header_candidate_count || 0),
      header_token_count: headerTokenCount,
      job_expectation_candidate_count: Number(parserDiagnostics.job_expectation_candidate_count || 0),
      personal_description_candidate_count: Number(parserDiagnostics.personal_description_candidate_count || 0),
      work_experience_candidate_count: Number(parserDiagnostics.work_experience_candidate_count || 0),
      project_experience_candidate_count: Number(parserDiagnostics.project_experience_candidate_count || 0),
      education_experience_candidate_count: Number(parserDiagnostics.education_experience_candidate_count || 0),
      skills_candidate_count: Number(parserDiagnostics.skills_candidate_count || 0),
      section_entry_count_total: sectionEntryCount,
      raw_candidate_count_total: rawCandidates,
      unknown_section_candidate_count: Number(parserDiagnostics.unknown_section_candidate_count || 0),
      cross_section_rejected_count: Number(parserDiagnostics.cross_section_rejected_count || 0),
      section_scope_rejected_count: Number(parserDiagnostics.section_scope_rejected_count || 0),
      rejected_source_count: Number(parserDiagnostics.rejected_source_count || 0),
      field_shape_rejected_count: Number(parserDiagnostics.field_shape_rejected_count || 0),
      ambiguous_assignment_rejected_count: Number(parserDiagnostics.ambiguous_assignment_rejected_count || 0),
      rejected_duplicate_count: Number(parserDiagnostics.rejected_duplicate_count || 0),
      per_field_candidate_counts: parserDiagnostics.per_field_candidate_counts && typeof parserDiagnostics.per_field_candidate_counts === "object"
        ? { ...parserDiagnostics.per_field_candidate_counts }
        : {},
      per_field_accepted_counts: parserDiagnostics.per_field_accepted_counts && typeof parserDiagnostics.per_field_accepted_counts === "object"
        ? { ...parserDiagnostics.per_field_accepted_counts }
        : {},
      rejection_reason_counts: parserDiagnostics.rejection_reason_counts && typeof parserDiagnostics.rejection_reason_counts === "object"
        ? { ...parserDiagnostics.rejection_reason_counts }
        : {},
      accepted_field_count: acceptedCount,
      accepted_unique_field_count: acceptedCount,
      final_unique_field_count: acceptedCount,
      content_payload_field_count: 0,
      background_received_field_count: 0,
      session_saved_field_count: 0,
      status_returned_field_count: 0,
      panel_rendered_field_count: 0,
      pipeline_count_conservation_status: "PENDING_TRANSPORT",
      pipeline_count_mismatch_reason: "",
      failure_stage: failureStage,
      failure_code: failureCode,
      text_exported: false,
      selector_exported: false,
      dom_exported: false,
    };
  }

  function extractCandidateVisibleFields(detailRoot, win, options = {}) {
    const payload = candidateVisiblePayload(options.captured_at || nowIso());
    if (!detailRoot || !isVisible(detailRoot, win)) {
      payload.warnings.push("qualified_detail_root_not_available");
      return payload;
    }
    const sectionMap = buildCandidateVisibleSectionMap(detailRoot, win);
    const parserStats = candidateVisibleSectionStats(sectionMap);
    parserStats.eligible_text_block_count = candidateVisibleMinimalTextBlocks(detailRoot, win, sectionMap).length;
    extractHeaderSummaryFields(detailRoot, win, payload, sectionMap, parserStats);
    extractJobExpectationFields(detailRoot, win, payload, sectionMap, parserStats);
    extractHeadingSections(detailRoot, win, payload, sectionMap, parserStats);
    extractWorkExperiences(detailRoot, win, payload, sectionMap, parserStats);
    extractGenericExperienceSection(sectionMap, win, payload, parserStats, "PROJECT_EXPERIENCE", "project_experiences", classifyProjectExperienceToken, "PROJECT_EXPERIENCE_TOKEN");
    extractGenericExperienceSection(sectionMap, win, payload, parserStats, "EDUCATION_EXPERIENCE", "education_experiences", classifyEducationExperienceToken, "EDUCATION_EXPERIENCE_TOKEN");
    payload.warnings = Array.from(new Set(payload.warnings)).slice(0, 20);
    const validation = validateCandidateVisibleFields(payload);
    if (!validation.ok) {
      payload.warnings = Array.from(new Set(payload.warnings.concat(validation.blocked_categories.map((item) => `blocked_${item}`)))).slice(0, 20);
    }
    incrementCandidateVisibleCount(payload);
    parserStats.accepted_field_count = payload.field_count;
    const scopedCandidateTotal = Number(parserStats.header_candidate_count || 0)
      + Number(parserStats.job_expectation_candidate_count || 0)
      + Number(parserStats.personal_description_candidate_count || 0)
      + Number(parserStats.work_experience_candidate_count || 0)
      + Number(parserStats.project_experience_candidate_count || 0)
      + Number(parserStats.education_experience_candidate_count || 0)
      + Number(parserStats.skills_candidate_count || 0)
      + Number(parserStats.unknown_section_candidate_count || 0);
    if (!parserStats.section_discovery_failed_reason && scopedCandidateTotal > 0 && payload.field_count <= 0) {
      if (Number(parserStats.recognized_heading_count || 0) <= 0 && Number(parserStats.header_candidate_count || 0) === scopedCandidateTotal) {
        parserStats.section_discovery_failed_reason = "PARSER_SECTION_HEADING_NOT_FOUND";
      } else if (Number(parserStats.recognized_heading_count || 0) > 0 && Number(parserStats.section_count || 0) <= 1) {
        parserStats.section_discovery_failed_reason = "PARSER_SECTION_BOUNDARY_NOT_BUILT";
      } else if (Number(parserStats.header_candidate_count || 0) === scopedCandidateTotal) {
        parserStats.section_discovery_failed_reason = "PARSER_SECTION_ASSIGNMENT_COLLAPSED_TO_HEADER";
      }
    }
    payload.parser_diagnostics = {
      ...parserStats,
      text_exported: false,
      selector_exported: false,
      dom_exported: false,
    };
    delete payload._ambiguous_scalar_fields;
    return payload;
  }

  function emptyCurrentVisibleCandidateFieldsRead(reasonCode, capturedAt, options = {}) {
    const emptyPayload = candidateVisiblePayload(capturedAt || nowIso());
    const pipeline = candidateVisibleFieldsPipeline({
      status: DETAIL_ROOT_NOT_OBSERVED_STATUS,
      reason_code: reasonCode || "NO_VISIBLE_CANDIDATE_DETAIL",
    }, null, null, emptyPayload, { captured_at: capturedAt || emptyPayload.captured_at });
    return {
      ok: false,
      reason_code: reasonCode || "NO_VISIBLE_CANDIDATE_DETAIL",
      reader_status: "NO_VISIBLE_CANDIDATE_DETAIL",
      candidate_visible_fields: emptyPayload,
      candidate_visible_fields_pipeline: pipeline,
      reader_invoked: options.reader_invoked === true,
      extracted_field_count: 0,
      text_exported: false,
      selector_exported: false,
      dom_exported: false,
    };
  }

  function candidateVisibleDirectReaderCandidates(documentRef, win) {
    return accessibleDocuments(documentRef)
      .flatMap((frame) => normalizeRootInputCandidates(frame.document, win, {
        empty_reason_code: "candidate_detail_not_observed",
      }).map((element) => ({ frame, element })));
  }

  function selectCurrentVisibleCandidateFieldRoot(documentRef, win, capturedAt) {
    const frameDocs = accessibleDocuments(documentRef);
    const allDocs = frameDocs.map((frame) => frame.document);
    const analyses = frameDocs.map((frame) => selectDetailRootAnalysis(frame.document, win, frame.index, allDocs, {
      empty_reason_code: "candidate_detail_not_observed",
    }));
    const evidenceRoots = analyses.filter((analysis) => analysis.status === DETAIL_ROOT_EVIDENCE_STATUS && analysis.root);
    if (evidenceRoots.length === 1) {
      return { ok: true, root: evidenceRoots[0].root, analysis: evidenceRoots[0], payload: null, source: "detail_root_analysis" };
    }
    const semanticCandidates = candidateVisibleDirectReaderCandidates(documentRef, win)
      .map((entry) => {
        const payload = extractCandidateVisibleFields(entry.element, win, { captured_at: capturedAt });
        return {
          ...entry,
          payload,
          field_count: Number(payload && payload.field_count || 0),
        };
      })
      .filter((entry) => entry.field_count > 0)
      .sort((left, right) => right.field_count - left.field_count);
    if (!semanticCandidates.length) {
      return { ok: false, reason_code: evidenceRoots.length > 1 ? "NO_VISIBLE_CANDIDATE_DETAIL" : "NO_VISIBLE_CANDIDATE_DETAIL", analyses };
    }
    const best = semanticCandidates[0];
    const tied = semanticCandidates.filter((entry) => entry.field_count === best.field_count);
    if (tied.length > 1 && !tied.every((entry) => entry.element === best.element || best.element.contains(entry.element) || entry.element.contains(best.element))) {
      return { ok: false, reason_code: "NO_VISIBLE_CANDIDATE_DETAIL", analyses };
    }
    return {
      ok: true,
      root: best.element,
      payload: best.payload,
      source: "direct_semantic_visible_fields",
      analysis: {
        status: DETAIL_ROOT_EVIDENCE_STATUS,
        reason_code: "",
        root: best.element,
        detail_root_unique: true,
        detail_root_qualified: true,
        root_actual_input_count: semanticCandidates.length,
        root_candidate_count: semanticCandidates.length,
        accepted_candidate_count: 1,
        rejected_candidate_count: Math.max(0, semanticCandidates.length - 1),
        root_input_mode: "direct_current_visible_field_reader",
        presence_guard_version: DETAIL_PRESENCE_GUARD_VERSION,
        presence_guard_status: "NOT_REQUIRED_DIRECT_FIELD_READER",
        algorithm_version: DETAIL_ROOT_ALGORITHM_VERSION,
      },
    };
  }

  function readCurrentVisibleCandidateFields(documentRef, win, options = {}) {
    const capturedAt = options.captured_at || nowIso();
    if (!documentRef) return emptyCurrentVisibleCandidateFieldsRead("NO_VISIBLE_CANDIDATE_DETAIL", capturedAt);
    const selected = selectCurrentVisibleCandidateFieldRoot(documentRef, win, capturedAt);
    if (!selected.ok || !selected.root) {
      return emptyCurrentVisibleCandidateFieldsRead(selected.reason_code || "NO_VISIBLE_CANDIDATE_DETAIL", capturedAt, { reader_invoked: true });
    }
    const candidateVisibleFields = selected.payload || extractCandidateVisibleFields(selected.root, win, { captured_at: capturedAt });
    const candidateVisiblePipeline = candidateVisibleFieldsPipeline(selected.analysis, selected.root, win, candidateVisibleFields, { captured_at: capturedAt });
    const extractedFieldCount = Number(candidateVisibleFields && candidateVisibleFields.field_count || 0);
    const ok = extractedFieldCount > 0;
    return {
      ok,
      reason_code: ok ? "OK" : "NO_FIELDS_EXTRACTED",
      reader_status: ok ? "OK" : "NO_FIELDS_EXTRACTED",
      reader_invoked: true,
      candidate_visible_fields: candidateVisibleFields,
      candidate_visible_fields_pipeline: {
        ...candidateVisiblePipeline,
        failure_stage: ok ? "" : (candidateVisiblePipeline.failure_stage || "FIELD_VALIDATION"),
        failure_code: ok ? "" : (candidateVisiblePipeline.failure_code || "NO_FIELDS_EXTRACTED"),
      },
      extracted_field_count: extractedFieldCount,
      text_exported: false,
      selector_exported: false,
      dom_exported: false,
    };
  }

  function detailValueShapeForElement(element, win, fieldName = "") {
    if (!element) return "EMPTY";
    if (chipListLike(element, win)) return "CHIP_LIST_LIKE";
    const direct = directTextOf(element);
    const aggregate = safeString(textOf(element), 240);
    const value = direct || aggregate;
    return detailValueShape(value, fieldName);
  }

  function shapeMatchesField(fieldName, shape) {
    if (fieldName === "display_name") return shape === "SHORT_TEXT_LIKE";
    if (fieldName === "current_title") return shape === "SHORT_TEXT_LIKE";
    if (fieldName === "expected_title") return shape === "SHORT_TEXT_LIKE";
    if (fieldName === "location") return shape === "SHORT_TEXT_LIKE" || shape === "LOCATION_LIKE";
    if (fieldName === "education") return shape === "EDUCATION_ENUM";
    if (fieldName === "experience_years") return shape === "EXPERIENCE_RANGE";
    if (fieldName === "salary_expectation") return shape === "SALARY_RANGE_K" || shape === "SALARY_RANGE";
    if (fieldName === "age_or_age_range") return shape === "AGE_PRESENT_FILTERED";
    if (fieldName === "visible_experience_summary") return shape === "BOUNDED_TEXT_LIKE";
    if (fieldName === "visible_skills") return shape === "CHIP_LIST_LIKE";
    if (fieldName === "activity_status") return shape === "ACTIVE_STATUS_TEXT" || shape === "STATUS_ENUM_LIKE";
    return false;
  }

  function scalarValueElement(element, win) {
    return visibleChildren(element, win).length === 0 && !isActionControl(element);
  }

  function boundedValueElement(element, win) {
    return !isActionControl(element) && (visibleChildren(element, win).length <= 4 || chipListLike(element, win));
  }

  function candidateStrength(relation) {
    if (relation === "LABEL_VALUE_SIBLING") return 100;
    if (relation === "LABEL_VALUE_PARENT_CHILD_SLOTS") return 95;
    if (relation === "SECTION_HEADING_FOLLOWING_REGION") return 85;
    if (relation === "FIELD_CLASS_SELF") return 55;
    return 10;
  }

  function rootRegionBucket(element, rootElement) {
    const relation = structuralRelation(element, rootElement);
    return `${relation.depth_bucket || "unknown_depth"}|${countBucket(relation.sibling_same_tag_count || 0)}`;
  }

  function fieldCandidateAllowed(fieldName, candidate, win) {
    if (!fieldName || !candidate || !candidate.element) return false;
    const shape = candidate.shape_signal_category || detailValueShapeForElement(candidate.element, win, fieldName);
    if (fieldName === "visible_experience_summary" && shape === "SHORT_TEXT_LIKE" && candidate.relation_signal_category === "FIELD_CLASS_SELF") {
      return scalarValueElement(candidate.element, win);
    }
    if (!shapeMatchesField(fieldName, shape)) return false;
    if (["visible_experience_summary", "visible_skills"].includes(fieldName)) return boundedValueElement(candidate.element, win);
    return scalarValueElement(candidate.element, win);
  }

  function incrementCount(target, key, amount = 1) {
    const safeKey = key || "UNKNOWN";
    target[safeKey] = Number(target[safeKey] || 0) + amount;
  }

  function detectorOutcomePriority(outcome) {
    if (outcome === "ACCEPTED") return 3;
    if (outcome === "REJECTED") return 2;
    if (outcome === "NOT_APPLICABLE") return 1;
    return 0;
  }

  function defaultDetectorReason(detector, element, win) {
    if (detector === "LABEL_VALUE_PARENT_CHILD_SLOTS") {
      if (labelCategoriesFromText(directTextOf(element)).length <= 0) return "NO_DIRECT_LABEL_SIGNAL";
      return visibleChildren(element, win).length > 0 ? "NO_PARENT_CHILD_VALUE_ACCEPTED" : "NO_VISIBLE_CHILD_SLOTS";
    }
    if (detector === "LABEL_VALUE_SIBLING") return "NO_PRECEDING_LABEL_SIBLING";
    if (detector === "SECTION_HEADING_FOLLOWING_REGION") return "NO_SECTION_HEADING_SIGNAL";
    return "DETECTOR_NOT_APPLICABLE";
  }

  function ensureDetectorOutcome(detectorOutcomes, ordinal) {
    if (!detectorOutcomes.has(ordinal)) detectorOutcomes.set(ordinal, new Map());
    return detectorOutcomes.get(ordinal);
  }

  function setDetectorOutcome(detectorOutcomes, ordinal, detector, outcome, reasonCode) {
    if (!FIELD_STRUCTURAL_DETECTORS.includes(detector)) return;
    const byDetector = ensureDetectorOutcome(detectorOutcomes, ordinal);
    const existing = byDetector.get(detector);
    if (existing && detectorOutcomePriority(existing.outcome) > detectorOutcomePriority(outcome)) return;
    byDetector.set(detector, {
      detector,
      outcome,
      reason_code: reasonCode || (outcome === "ACCEPTED" ? "" : "DETECTOR_NOT_APPLICABLE"),
    });
  }

  function detectorOutcomesForOrdinal(detectorOutcomes, ordinal) {
    const byDetector = detectorOutcomes.get(ordinal) || new Map();
    return FIELD_STRUCTURAL_DETECTORS.map((detector) => byDetector.get(detector) || {
      detector,
      outcome: "NOT_APPLICABLE",
      reason_code: "DETECTOR_NOT_APPLICABLE",
    });
  }

  function nonNegativeInteger(value) {
    return typeof value === "number" && Number.isInteger(value) && Number.isFinite(value) && value >= 0;
  }

  function countValues(target) {
    return Object.values(target || {}).reduce((sum, count) => sum + Number(count || 0), 0);
  }

  function detectorTraceSummary(rows, discoveredCount, detectors = FIELD_STRUCTURAL_DETECTORS) {
    const detectorIds = Array.isArray(detectors) ? detectors.slice() : [];
    const failureReasons = [];
    const uniqueDetectorIds = new Set(detectorIds);
    const safeDiscoveredCount = nonNegativeInteger(discoveredCount) ? discoveredCount : 0;
    if (!nonNegativeInteger(discoveredCount)) failureReasons.push("INVALID_NON_NEGATIVE_INTEGER");
    if (uniqueDetectorIds.size !== detectorIds.length) failureReasons.push("DETECTOR_ID_NOT_UNIQUE");
    if (!Array.isArray(rows)) failureReasons.push("AUDIT_ROWS_NOT_ARRAY");
    if (Array.isArray(rows) && rows.length !== safeDiscoveredCount) failureReasons.push("DISCOVERED_ROW_COUNT_MISMATCH");

    const detectorOutcomeCounts = {};
    const detectorRejectionReasonCounts = {};
    const detectorLedgers = detectorIds.map((detector) => {
      const outcomeCounts = { ACCEPTED: 0, REJECTED: 0, NOT_APPLICABLE: 0 };
      const reasonCounts = {};
      let invalidOutcomeCount = 0;
      (Array.isArray(rows) ? rows : []).forEach((row) => {
        const outcomes = Array.isArray(row && row.detector_outcomes) ? row.detector_outcomes : [];
        outcomes
          .filter((item) => item && item.detector === detector)
          .forEach((item) => {
            if (Object.prototype.hasOwnProperty.call(outcomeCounts, item.outcome)) {
              outcomeCounts[item.outcome] += 1;
              if (item.outcome !== "ACCEPTED") {
                incrementCount(reasonCounts, item.reason_code || "DETECTOR_REASON_MISSING");
              }
            } else {
              invalidOutcomeCount += 1;
              incrementCount(reasonCounts, "INVALID_DETECTOR_OUTCOME");
            }
          });
      });
      const acceptedCount = outcomeCounts.ACCEPTED;
      const rejectedCount = outcomeCounts.REJECTED;
      const notApplicableCount = outcomeCounts.NOT_APPLICABLE;
      const outcomeCount = acceptedCount + rejectedCount + notApplicableCount + invalidOutcomeCount;
      const reasonTotal = countValues(reasonCounts);
      const detectorFailures = [];
      if (invalidOutcomeCount > 0) detectorFailures.push("INVALID_DETECTOR_OUTCOME");
      if (outcomeCount !== safeDiscoveredCount) detectorFailures.push("PER_DETECTOR_OUTCOME_MISMATCH");
      if (acceptedCount + rejectedCount + notApplicableCount + invalidOutcomeCount !== outcomeCount) detectorFailures.push("PER_DETECTOR_STATUS_MISMATCH");
      if (reasonTotal !== rejectedCount + notApplicableCount + invalidOutcomeCount) detectorFailures.push("PER_DETECTOR_REASON_MISMATCH");
      detectorOutcomeCounts[detector] = {
        ACCEPTED: acceptedCount,
        REJECTED: rejectedCount,
        NOT_APPLICABLE: notApplicableCount,
      };
      detectorRejectionReasonCounts[detector] = reasonCounts;
      return {
        detector_id: detector,
        input_count: safeDiscoveredCount,
        accepted_count: acceptedCount,
        rejected_count: rejectedCount,
        not_applicable_count: notApplicableCount,
        invalid_outcome_count: invalidOutcomeCount,
        outcome_count: outcomeCount,
        reason_counts: reasonCounts,
        invariant_status: detectorFailures.length ? "FAILED" : "OK",
        invariant_failure_reasons: Array.from(new Set(detectorFailures)).sort(),
      };
    });

    detectorLedgers.forEach((ledger) => {
      if (ledger.invariant_status !== "OK") {
        ledger.invariant_failure_reasons.forEach((reason) => failureReasons.push(reason));
      }
    });
    const detectorTypeCount = detectorIds.length;
    const scheduledAttemptTotal = safeDiscoveredCount * detectorTypeCount;
    const executedAttemptTotal = detectorLedgers.reduce((total, ledger) => total + ledger.outcome_count, 0);
    const totalAcceptedCount = detectorLedgers.reduce((total, ledger) => total + ledger.accepted_count, 0);
    const totalRejectedCount = detectorLedgers.reduce((total, ledger) => total + ledger.rejected_count, 0);
    const totalNotApplicableCount = detectorLedgers.reduce((total, ledger) => total + ledger.not_applicable_count, 0);
    const totalInvalidOutcomeCount = detectorLedgers.reduce((total, ledger) => total + ledger.invalid_outcome_count, 0);
    if (detectorTypeCount !== detectorLedgers.length || detectorTypeCount !== uniqueDetectorIds.size) failureReasons.push("DETECTOR_TYPE_COUNT_MISMATCH");
    if (executedAttemptTotal !== scheduledAttemptTotal) failureReasons.push("DISCOVERED_CROSS_PRODUCT_MISMATCH");
    if (executedAttemptTotal !== detectorLedgers.reduce((total, ledger) => total + ledger.outcome_count, 0)) failureReasons.push("TOTAL_ATTEMPT_MISMATCH");
    if (executedAttemptTotal !== totalAcceptedCount + totalRejectedCount + totalNotApplicableCount + totalInvalidOutcomeCount) failureReasons.push("TOTAL_ATTEMPT_MISMATCH");
    const skippedAttemptTotal = Math.max(0, scheduledAttemptTotal - executedAttemptTotal);
    return {
      detector_type_count: detectorTypeCount,
      detector_attempt_total: executedAttemptTotal,
      scheduled_attempt_total: scheduledAttemptTotal,
      executed_attempt_total: executedAttemptTotal,
      skipped_attempt_total: skippedAttemptTotal,
      skip_reason_counts: skippedAttemptTotal > 0 ? { MISSING_DETECTOR_OUTCOME: skippedAttemptTotal } : {},
      total_accepted_count: totalAcceptedCount,
      total_rejected_count: totalRejectedCount,
      total_not_applicable_count: totalNotApplicableCount,
      total_invalid_outcome_count: totalInvalidOutcomeCount,
      detector_ledgers: detectorLedgers,
      detector_outcome_counts: detectorOutcomeCounts,
      detector_rejection_reason_counts: detectorRejectionReasonCounts,
      detector_invariant_status: failureReasons.length ? "FAILED" : "OK",
      detector_invariant_failure_reasons: Array.from(new Set(failureReasons)).sort(),
    };
  }

  function validateDetectorLedgerSummary(summary, discoveredCount, detectors = FIELD_STRUCTURAL_DETECTORS) {
    const failureReasons = [];
    const ledgers = summary && Array.isArray(summary.detector_ledgers) ? summary.detector_ledgers : [];
    const detectorIds = Array.isArray(detectors) ? detectors.slice() : [];
    const uniqueLedgerIds = new Set(ledgers.map((ledger) => ledger && ledger.detector_id));
    const safeDiscoveredCount = nonNegativeInteger(discoveredCount) ? discoveredCount : 0;
    if (!summary || typeof summary !== "object") failureReasons.push("SUMMARY_NOT_OBJECT");
    if (!nonNegativeInteger(discoveredCount)) failureReasons.push("INVALID_NON_NEGATIVE_INTEGER");
    if (uniqueLedgerIds.size !== ledgers.length) failureReasons.push("DETECTOR_ID_NOT_UNIQUE");
    if (summary && summary.detector_type_count !== ledgers.length) failureReasons.push("DETECTOR_TYPE_COUNT_MISMATCH");
    if (summary && summary.detector_type_count !== detectorIds.length) failureReasons.push("DETECTOR_TYPE_COUNT_MISMATCH");
    const expectedIds = new Set(detectorIds);
    ledgers.forEach((ledger) => {
      if (!ledger || typeof ledger !== "object") {
        failureReasons.push("DETECTOR_LEDGER_NOT_OBJECT");
        return;
      }
      if (!expectedIds.has(ledger.detector_id)) failureReasons.push("DETECTOR_ID_MISMATCH");
      [
        ledger.input_count,
        ledger.accepted_count,
        ledger.rejected_count,
        ledger.not_applicable_count,
        ledger.invalid_outcome_count,
        ledger.outcome_count,
      ].forEach((value) => {
        if (!nonNegativeInteger(value)) failureReasons.push("INVALID_NON_NEGATIVE_INTEGER");
      });
      const inputCount = nonNegativeInteger(ledger.input_count) ? ledger.input_count : -1;
      const acceptedCount = nonNegativeInteger(ledger.accepted_count) ? ledger.accepted_count : -1;
      const rejectedCount = nonNegativeInteger(ledger.rejected_count) ? ledger.rejected_count : -1;
      const notApplicableCount = nonNegativeInteger(ledger.not_applicable_count) ? ledger.not_applicable_count : -1;
      const invalidOutcomeCount = nonNegativeInteger(ledger.invalid_outcome_count) ? ledger.invalid_outcome_count : -1;
      const outcomeCount = nonNegativeInteger(ledger.outcome_count) ? ledger.outcome_count : -1;
      const reasonCounts = ledger.reason_counts && typeof ledger.reason_counts === "object" && !Array.isArray(ledger.reason_counts)
        ? ledger.reason_counts
        : {};
      Object.values(reasonCounts).forEach((value) => {
        if (!nonNegativeInteger(value)) failureReasons.push("INVALID_NON_NEGATIVE_INTEGER");
      });
      if (inputCount !== safeDiscoveredCount) failureReasons.push("PER_DETECTOR_INPUT_MISMATCH");
      if (outcomeCount !== inputCount) failureReasons.push("PER_DETECTOR_OUTCOME_MISMATCH");
      if (acceptedCount + rejectedCount + notApplicableCount + invalidOutcomeCount !== outcomeCount) failureReasons.push("PER_DETECTOR_STATUS_MISMATCH");
      if (countValues(reasonCounts) !== rejectedCount + notApplicableCount + invalidOutcomeCount) failureReasons.push("PER_DETECTOR_REASON_MISMATCH");
    });
    const sumOutcomes = ledgers.reduce((total, ledger) => total + (nonNegativeInteger(ledger && ledger.outcome_count) ? ledger.outcome_count : 0), 0);
    const sumAccepted = ledgers.reduce((total, ledger) => total + (nonNegativeInteger(ledger && ledger.accepted_count) ? ledger.accepted_count : 0), 0);
    const sumRejected = ledgers.reduce((total, ledger) => total + (nonNegativeInteger(ledger && ledger.rejected_count) ? ledger.rejected_count : 0), 0);
    const sumNotApplicable = ledgers.reduce((total, ledger) => total + (nonNegativeInteger(ledger && ledger.not_applicable_count) ? ledger.not_applicable_count : 0), 0);
    const sumInvalid = ledgers.reduce((total, ledger) => total + (nonNegativeInteger(ledger && ledger.invalid_outcome_count) ? ledger.invalid_outcome_count : 0), 0);
    const scheduled = safeDiscoveredCount * detectorIds.length;
    if (summary) {
      [
        summary.detector_type_count,
        summary.detector_attempt_total,
        summary.scheduled_attempt_total,
        summary.executed_attempt_total,
        summary.skipped_attempt_total,
        summary.total_accepted_count,
        summary.total_rejected_count,
        summary.total_not_applicable_count,
        summary.total_invalid_outcome_count,
      ].forEach((value) => {
        if (!nonNegativeInteger(value)) failureReasons.push("INVALID_NON_NEGATIVE_INTEGER");
      });
      if (summary.scheduled_attempt_total !== scheduled) failureReasons.push("DISCOVERED_CROSS_PRODUCT_MISMATCH");
      if (summary.detector_attempt_total !== sumOutcomes || summary.executed_attempt_total !== sumOutcomes) failureReasons.push("TOTAL_ATTEMPT_MISMATCH");
      if (summary.total_accepted_count !== sumAccepted) failureReasons.push("TOTAL_ATTEMPT_MISMATCH");
      if (summary.total_rejected_count !== sumRejected) failureReasons.push("TOTAL_ATTEMPT_MISMATCH");
      if (summary.total_not_applicable_count !== sumNotApplicable) failureReasons.push("TOTAL_ATTEMPT_MISMATCH");
      if (summary.total_invalid_outcome_count !== sumInvalid) failureReasons.push("TOTAL_ATTEMPT_MISMATCH");
      if (summary.detector_attempt_total !== sumAccepted + sumRejected + sumNotApplicable + sumInvalid) failureReasons.push("TOTAL_ATTEMPT_MISMATCH");
    }
    return {
      invariant_status: failureReasons.length ? "FAILED" : "OK",
      invariant_failure_reasons: Array.from(new Set(failureReasons)).sort(),
    };
  }

  function fieldTraceAuditRow(element, rootElement, ordinal, outcome = {}, detectorOutcomes = []) {
    const relation = structuralRelation(element, rootElement);
    return {
      ordinal,
      tag: tagName(element) || "UNKNOWN",
      role: attrValue(element, "role") || "",
      depth_bucket: relation.depth_bucket || "UNKNOWN",
      sibling_same_tag_count_bucket: countBucket(relation.sibling_same_tag_count || 0),
      shape_signal_category: detailValueShapeForElement(element, null),
      stage: outcome.stage || "DISCOVERED",
      terminal_outcome: outcome.terminal_outcome || "STRUCTURAL_CANDIDATE_NOT_ACCEPTED",
      rejection_reason_code: outcome.rejection_reason_code || "NO_STRUCTURAL_RELATION_ACCEPTED",
      detector_outcomes: detectorOutcomes,
      text_exported: false,
      selector_exported: false,
      class_exported: false,
      dom_path_exported: false,
    };
  }

  function buildFieldPipelineTrace(discovery, rootElement, win, ordinalFor, assignmentOutcomes = new Map()) {
    const discoveredElements = Array.isArray(discovery.discovered_elements) ? discovery.discovered_elements : [];
    const classified = Array.isArray(discovery.classified) ? discovery.classified : [];
    const classifiedOrdinals = new Set(classified.map((candidate) => ordinalFor(candidate.element)));
    const rows = discoveredElements.map((element) => {
      const ordinal = ordinalFor(element);
      const explicitOutcome = assignmentOutcomes.get(ordinal);
      const outcome = explicitOutcome || (classifiedOrdinals.has(ordinal)
        ? {
          stage: "CLASSIFIED",
          terminal_outcome: "CLASSIFIED_NOT_ASSIGNED",
          rejection_reason_code: "FIELD_ASSIGNMENT_NOT_UNIQUE",
        }
        : {
          stage: "STRUCTURAL_FILTER",
          terminal_outcome: "STRUCTURAL_CANDIDATE_NOT_ACCEPTED",
          rejection_reason_code: "NO_STRUCTURAL_RELATION_ACCEPTED",
        });
      return fieldTraceAuditRow(
        element,
        rootElement,
        ordinal,
        outcome,
        detectorOutcomesForOrdinal(discovery.detector_outcomes || new Map(), ordinal),
      );
    });
    const terminalCounts = {};
    const rejectionCounts = {};
    rows.forEach((row) => {
      incrementCount(terminalCounts, row.terminal_outcome);
      if (row.rejection_reason_code) incrementCount(rejectionCounts, row.rejection_reason_code);
    });
    const terminalTotal = Object.values(terminalCounts).reduce((total, count) => total + Number(count || 0), 0);
    const detectorSummary = detectorTraceSummary(rows, discoveredElements.length);
    const auditExported = Math.min(rows.length, MAX_FIELD_TRACE_AUDIT_ROWS);
    const legacyBranchAttemptCount = Number(discovery.detector_attempt_count || 0);
    return {
      trace_version: DETAIL_FIELD_TRACE_VERSION,
      detector_trace_version: DETAIL_STRUCTURAL_DETECTOR_TRACE_VERSION,
      trace_status: "RECORDED",
      discovered_candidate_count: discoveredElements.length,
      detector_attempt_count: detectorSummary.detector_attempt_total,
      detector_attempt_count_semantics: "node_detector_outcome_total",
      legacy_branch_detector_attempt_count: legacyBranchAttemptCount,
      legacy_branch_detector_attempt_count_deprecated: true,
      structural_candidate_count: Number(discovery.structural_candidate_count || 0),
      classified_candidate_count: classified.length,
      assigned_unique_field_count: Number(discovery.assigned_unique_field_count || 0),
      required_field_missing_count: Number(discovery.required_field_missing_count || 0),
      stage_counts: {
        discovered: discoveredElements.length,
        detector_attempts: detectorSummary.detector_attempt_total,
        legacy_branch_detector_attempts: legacyBranchAttemptCount,
        structural_candidates: Number(discovery.structural_candidate_count || 0),
        classified: classified.length,
        assigned_unique: Number(discovery.assigned_unique_field_count || 0),
        terminal_outcomes_total: terminalTotal,
      },
      terminal_outcome_counts: terminalCounts,
      rejection_reason_counts: rejectionCounts,
      invariant_status: terminalTotal === discoveredElements.length ? "OK" : "BROKEN",
      detector_type_count: detectorSummary.detector_type_count,
      detector_attempt_total: detectorSummary.detector_attempt_total,
      scheduled_attempt_total: detectorSummary.scheduled_attempt_total,
      executed_attempt_total: detectorSummary.executed_attempt_total,
      skipped_attempt_total: detectorSummary.skipped_attempt_total,
      skip_reason_counts: detectorSummary.skip_reason_counts,
      total_accepted_count: detectorSummary.total_accepted_count,
      total_rejected_count: detectorSummary.total_rejected_count,
      total_not_applicable_count: detectorSummary.total_not_applicable_count,
      total_invalid_outcome_count: detectorSummary.total_invalid_outcome_count,
      detector_ledgers: detectorSummary.detector_ledgers,
      detector_outcome_counts: detectorSummary.detector_outcome_counts,
      detector_rejection_reason_counts: detectorSummary.detector_rejection_reason_counts,
      detector_invariant_status: detectorSummary.detector_invariant_status,
      detector_invariant_failure_reasons: detectorSummary.detector_invariant_failure_reasons,
      audit_export_summary: {
        audit_limit: MAX_FIELD_TRACE_AUDIT_ROWS,
        audit_total_count: rows.length,
        audit_exported_count: auditExported,
        audit_omitted_count: Math.max(0, rows.length - auditExported),
        audit_truncated: rows.length > auditExported,
      },
      audit_rows: rows.slice(0, MAX_FIELD_TRACE_AUDIT_ROWS),
      value_exported: false,
      text_exported: false,
      selector_exported: false,
      class_exported: false,
      dom_path_exported: false,
    };
  }

  function notRunFieldPipelineTrace(reasonCode = "NO_QUALIFIED_DETAIL_ROOT") {
    const detectorSummary = detectorTraceSummary([], 0);
    return {
      trace_version: DETAIL_FIELD_TRACE_VERSION,
      detector_trace_version: DETAIL_STRUCTURAL_DETECTOR_TRACE_VERSION,
      trace_status: "NOT_RUN",
      reason_code: reasonCode,
      discovered_candidate_count: 0,
      detector_attempt_count: 0,
      detector_attempt_count_semantics: "node_detector_outcome_total",
      legacy_branch_detector_attempt_count: 0,
      legacy_branch_detector_attempt_count_deprecated: true,
      structural_candidate_count: 0,
      classified_candidate_count: 0,
      assigned_unique_field_count: 0,
      required_field_missing_count: DETAIL_FIELD_ALLOWLIST.filter((field) => field.requirement === "required").length,
      stage_counts: {
        discovered: 0,
        detector_attempts: 0,
        legacy_branch_detector_attempts: 0,
        structural_candidates: 0,
        classified: 0,
        assigned_unique: 0,
        terminal_outcomes_total: 0,
      },
      terminal_outcome_counts: {},
      rejection_reason_counts: {},
      invariant_status: "OK",
      detector_type_count: detectorSummary.detector_type_count,
      detector_attempt_total: detectorSummary.detector_attempt_total,
      scheduled_attempt_total: detectorSummary.scheduled_attempt_total,
      executed_attempt_total: detectorSummary.executed_attempt_total,
      skipped_attempt_total: detectorSummary.skipped_attempt_total,
      skip_reason_counts: detectorSummary.skip_reason_counts,
      total_accepted_count: detectorSummary.total_accepted_count,
      total_rejected_count: detectorSummary.total_rejected_count,
      total_not_applicable_count: detectorSummary.total_not_applicable_count,
      total_invalid_outcome_count: detectorSummary.total_invalid_outcome_count,
      detector_ledgers: detectorSummary.detector_ledgers,
      detector_outcome_counts: detectorSummary.detector_outcome_counts,
      detector_rejection_reason_counts: detectorSummary.detector_rejection_reason_counts,
      detector_invariant_status: "NOT_RUN",
      detector_invariant_failure_reasons: [],
      audit_export_summary: {
        audit_limit: MAX_FIELD_TRACE_AUDIT_ROWS,
        audit_total_count: 0,
        audit_exported_count: 0,
        audit_omitted_count: 0,
        audit_truncated: false,
      },
      audit_rows: [],
      value_exported: false,
      text_exported: false,
      selector_exported: false,
      class_exported: false,
      dom_path_exported: false,
    };
  }

  function notRunDetailLayoutShadowDetector(reasonCode = "NO_QUALIFIED_DETAIL_ROOT") {
    const detectorSummary = detectorTraceSummary([], 0, LAYOUT_SHADOW_DETECTORS);
    return {
      schema_version: DETAIL_LAYOUT_SHADOW_DETECTOR_VERSION,
      status: "NOT_EXECUTED",
      reason_code: reasonCode,
      execution_gate_status: reasonCode === "NO_QUALIFIED_DETAIL_ROOT"
        ? "NOT_EXECUTED_NO_QUALIFIED_DETAIL_ROOT"
        : "NOT_EXECUTED",
      qualified_detail_root_present: false,
      shadow_only: true,
      latest_scan_counted: false,
      authoritative_field_pipeline_affected: false,
      candidate_input_count: 0,
      accepted_relation_total: 0,
      rejected_relation_total: 0,
      not_applicable_total: 0,
      detector_type_count: detectorSummary.detector_type_count,
      detector_attempt_total: 0,
      scheduled_attempt_total: 0,
      executed_attempt_total: 0,
      skipped_attempt_total: 0,
      skip_reason_counts: {},
      detector_ledgers: detectorSummary.detector_ledgers,
      invariant_status: "NOT_RUN",
      invariant_failure_reasons: [],
      audit_total_count: 0,
      audit_exported_count: 0,
      audit_omitted_count: 0,
      audit_truncated: false,
      audit_rows: [],
      privacy: {
        text_exported: false,
        selector_exported: false,
        class_exported: false,
        dom_path_exported: false,
        id_exported: false,
        attribute_value_exported: false,
      },
    };
  }

  function layoutShadowCandidateElements(rootElement) {
    return allElements(rootElement)
      .filter((element) => element !== rootElement)
      .filter((element) => !isActionControl(element));
  }

  function hasValueLikeShape(element, win) {
    return !["EMPTY", "UNKNOWN"].includes(detailValueShapeForElement(element, win));
  }

  function rootAreaRatio(element, rootElement) {
    const rootArea = Math.max(1, rectOf(rootElement).area);
    return rectOf(element).area / rootArea;
  }

  function isScopeTooBroadForShadow(element, rootElement, win) {
    if (!element || !rootElement || element === rootElement) return true;
    const metrics = elementCompositeMetrics(element, win);
    return rootAreaRatio(element, rootElement) > 0.92
      || metrics.descendant_element_count > 180
      || metrics.visible_child_count > 60;
  }

  function visibleNonActionChildren(element, win) {
    return visibleChildren(element, win).filter((child) => !isActionControl(child));
  }

  function labelSignalForElement(element) {
    return labelCategoriesFromText(directTextOf(element)).filter((category) => category !== "IDENTITY");
  }

  function sameContainerLabelValueOutcome(element, rootElement, win) {
    if (!isVisible(element, win)) return { outcome: "REJECTED", reason_code: "NOT_VISIBLE" };
    if (!rootElement || !rootElement.contains(element)) return { outcome: "REJECTED", reason_code: "OUTSIDE_QUALIFIED_DETAIL_ROOT" };
    const parent = element.parentElement;
    if (!parent || parent === rootElement || !rootElement.contains(parent)) return { outcome: "REJECTED", reason_code: "NO_LOCAL_CONTAINER_RELATION" };
    if (isScopeTooBroadForShadow(parent, rootElement, win)) return { outcome: "REJECTED", reason_code: "ANCESTOR_SCOPE_TOO_BROAD" };
    const localChildren = visibleNonActionChildren(parent, win);
    const labelCount = localChildren.filter((child) => child !== element && labelSignalForElement(child).length > 0).length
      + (labelSignalForElement(parent).length > 0 ? 1 : 0);
    if (labelCount <= 0) return { outcome: "REJECTED", reason_code: "NO_LABEL_LIKE_SIGNAL" };
    if (!hasValueLikeShape(element, win)) return { outcome: "REJECTED", reason_code: "NO_VALUE_LIKE_SIGNAL" };
    const valueCount = localChildren.filter((child) => child !== element && hasValueLikeShape(child, win) && labelSignalForElement(child).length <= 0).length
      + (hasValueLikeShape(element, win) ? 1 : 0);
    if (labelCount > 1 && valueCount > 2) return { outcome: "REJECTED", reason_code: "AMBIGUOUS_LOCAL_PAIRS" };
    return { outcome: "ACCEPTED", reason_code: "" };
  }

  function topCompositeSummaryOutcome(element, rootElement, win) {
    if (!isVisible(element, win)) return { outcome: "REJECTED", reason_code: "NOT_VISIBLE" };
    if (!rootElement || !rootElement.contains(element)) return { outcome: "REJECTED", reason_code: "OUTSIDE_QUALIFIED_DETAIL_ROOT" };
    if (isScopeTooBroadForShadow(element, rootElement, win)) return { outcome: "REJECTED", reason_code: "ANCESTOR_SCOPE_TOO_BROAD" };
    const relation = structuralRelation(element, rootElement);
    if (relation.depth_bucket === "page_scoped" || relation.depth_bucket === "deep") return { outcome: "REJECTED", reason_code: "NO_COMPOSITE_SUMMARY_REGION" };
    const children = visibleNonActionChildren(element, win);
    if (children.length < 2) return { outcome: "REJECTED", reason_code: "NO_COMPOSITE_SUMMARY_REGION" };
    const metrics = elementCompositeMetrics(element, win);
    const shapeCount = children.filter((child) => {
      const shape = detailValueShapeForElement(child, win);
      return ["SHORT_TEXT_LIKE", "LOCATION_LIKE", "EDUCATION_ENUM", "EXPERIENCE_RANGE", "SALARY_RANGE_K", "ACTIVE_STATUS_TEXT", "CHIP_LIST_LIKE"].includes(shape);
    }).length;
    if (children.length > 12 || shapeCount > 8) return { outcome: "REJECTED", reason_code: "AMBIGUOUS_COMPOSITE_SUMMARY" };
    if (metrics.structural_region_count < 2 || shapeCount < 2) return { outcome: "REJECTED", reason_code: "INSUFFICIENT_COMPOSITE_SHAPE_SIGNAL" };
    return { outcome: "ACCEPTED", reason_code: "" };
  }

  function headingNestedContentOutcome(element, rootElement, win) {
    if (!isVisible(element, win)) return { outcome: "REJECTED", reason_code: "NOT_VISIBLE" };
    if (!rootElement || !rootElement.contains(element)) return { outcome: "REJECTED", reason_code: "OUTSIDE_QUALIFIED_DETAIL_ROOT" };
    if (isScopeTooBroadForShadow(element, rootElement, win)) return { outcome: "REJECTED", reason_code: "ANCESTOR_SCOPE_TOO_BROAD" };
    const children = visibleNonActionChildren(element, win);
    const headingChildren = children.filter((child) => /^h[1-6]$/.test(tagName(child)) || labelSignalForElement(child).length > 0);
    if (headingChildren.length <= 0) return { outcome: "REJECTED", reason_code: "NO_HEADING_LIKE_SIGNAL" };
    if (headingChildren.length > 3) return { outcome: "REJECTED", reason_code: "AMBIGUOUS_NESTED_REGION" };
    const contentChildren = children.filter((child) => !headingChildren.includes(child));
    if (contentChildren.length <= 0) return { outcome: "REJECTED", reason_code: "NO_NESTED_CONTENT_REGION" };
    const nestedContent = contentChildren.some((child) => allElements(child).some((nested) => nested !== child && isVisible(nested, win) && !isActionControl(nested)))
      || contentChildren.some((child) => hasValueLikeShape(child, win));
    if (!nestedContent) return { outcome: "REJECTED", reason_code: "NO_NESTED_CONTENT_REGION" };
    return { outcome: "ACCEPTED", reason_code: "" };
  }

  function layoutShadowOutcome(detector, element, rootElement, win) {
    if (detector === "SAME_CONTAINER_LABEL_VALUE") return sameContainerLabelValueOutcome(element, rootElement, win);
    if (detector === "TOP_COMPOSITE_SUMMARY") return topCompositeSummaryOutcome(element, rootElement, win);
    if (detector === "HEADING_NESTED_CONTENT_REGION") return headingNestedContentOutcome(element, rootElement, win);
    return { outcome: "NOT_APPLICABLE", reason_code: "DETECTOR_NOT_APPLICABLE" };
  }

  function detailLayoutShadowAuditRow(element, rootElement, win, ordinal, detectorOutcomes) {
    const relation = structuralRelation(element, rootElement);
    const metrics = elementCompositeMetrics(element, win);
    return {
      ordinal,
      inside_qualified_detail_root: !!(rootElement && rootElement.contains(element)),
      visible: isVisible(element, win),
      depth_bucket: relation.depth_bucket || "UNKNOWN",
      shape_signal_category: detailValueShapeForElement(element, win),
      visible_child_count_bucket: countBucket(metrics.visible_child_count),
      descendant_count_bucket: countBucket(metrics.descendant_element_count),
      structural_region_count_bucket: countBucket(metrics.structural_region_count),
      detector_outcomes: detectorOutcomes,
      text_exported: false,
      selector_exported: false,
      class_exported: false,
      dom_path_exported: false,
      id_exported: false,
      attribute_value_exported: false,
    };
  }

  function buildDetailLayoutShadowDetector(rootElement, win, options = {}) {
    if (!rootElement || options.qualified_detail_root_present !== true) {
      return notRunDetailLayoutShadowDetector(options.reason_code || "NO_QUALIFIED_DETAIL_ROOT");
    }
    const candidates = layoutShadowCandidateElements(rootElement);
    const rows = candidates.map((element, index) => {
      const outcomes = LAYOUT_SHADOW_DETECTORS.map((detector) => ({
        detector,
        ...layoutShadowOutcome(detector, element, rootElement, win),
      }));
      return detailLayoutShadowAuditRow(element, rootElement, win, `layout_shadow_candidate_${index + 1}`, outcomes);
    });
    const detectorSummary = detectorTraceSummary(rows, candidates.length, LAYOUT_SHADOW_DETECTORS);
    const auditExported = Math.min(rows.length, MAX_FIELD_TRACE_AUDIT_ROWS);
    const acceptedTotal = detectorSummary.total_accepted_count;
    return {
      schema_version: DETAIL_LAYOUT_SHADOW_DETECTOR_VERSION,
      status: detectorSummary.detector_invariant_status === "OK"
        ? (acceptedTotal > 0 ? "RECORDED" : "RECORDED_NO_RELATION_ACCEPTED")
        : "FAILED",
      execution_gate_status: "EXECUTED_WITH_QUALIFIED_DETAIL_ROOT",
      qualified_detail_root_present: true,
      shadow_only: true,
      latest_scan_counted: false,
      authoritative_field_pipeline_affected: false,
      detector_type_count: detectorSummary.detector_type_count,
      detector_attempt_total: detectorSummary.detector_attempt_total,
      scheduled_attempt_total: detectorSummary.scheduled_attempt_total,
      executed_attempt_total: detectorSummary.executed_attempt_total,
      skipped_attempt_total: detectorSummary.skipped_attempt_total,
      skip_reason_counts: detectorSummary.skip_reason_counts,
      candidate_input_count: candidates.length,
      accepted_relation_total: detectorSummary.total_accepted_count,
      rejected_relation_total: detectorSummary.total_rejected_count,
      not_applicable_total: detectorSummary.total_not_applicable_count,
      detector_ledgers: detectorSummary.detector_ledgers,
      invariant_status: detectorSummary.detector_invariant_status,
      invariant_failure_reasons: detectorSummary.detector_invariant_failure_reasons,
      audit_total_count: rows.length,
      audit_exported_count: auditExported,
      audit_omitted_count: Math.max(0, rows.length - auditExported),
      audit_truncated: rows.length > auditExported,
      audit_rows: rows.slice(0, MAX_FIELD_TRACE_AUDIT_ROWS),
      privacy: {
        text_exported: false,
        selector_exported: false,
        class_exported: false,
        dom_path_exported: false,
        id_exported: false,
        attribute_value_exported: false,
      },
    };
  }

  function addCandidate(candidates, item, rootElement, win) {
    const fieldName = item.field_name || fieldNameForLabelCategory(item.label_signal_category);
    if (!fieldName || !DETAIL_FIELD_ALLOWLIST.some((field) => field.field_name === fieldName)) return false;
    const shape = detailValueShapeForElement(item.element, win, fieldName);
    const candidate = {
      ...item,
      field_name: fieldName,
      shape_signal_category: shape,
      strength: candidateStrength(item.relation_signal_category),
      root_region_bucket: rootRegionBucket(item.element, rootElement),
    };
    if (fieldCandidateAllowed(fieldName, candidate, win)) {
      candidates.push(candidate);
      return true;
    }
    return false;
  }

  function recordAmbiguity(ambiguitiesByField, labelCategory, reasonCode) {
    const fieldName = fieldNameForLabelCategory(labelCategory);
    if (!fieldName) return;
    const existing = ambiguitiesByField.get(fieldName);
    if (!existing || existing.reason_code !== "AMBIGUOUS_LABEL_VALUE_RELATION") {
      ambiguitiesByField.set(fieldName, { reason_code: reasonCode });
    }
  }

  function discoverDetailFieldCandidates(rootElement, win, ordinalFor) {
    const descendants = allElements(rootElement).filter((element) => element !== rootElement && isVisible(element, win));
    const candidates = [];
    const ambiguitiesByField = new Map();
    const shapeOnlyByField = new Map();
    const detectorOutcomes = new Map();
    let detectorAttemptCount = 0;

    descendants.forEach((element) => {
      const ordinal = ordinalFor(element);
      FIELD_STRUCTURAL_DETECTORS.forEach((detector) => {
        setDetectorOutcome(detectorOutcomes, ordinal, detector, "NOT_APPLICABLE", defaultDetectorReason(detector, element, win));
      });
    });

    descendants.forEach((element) => {
      const shape = detailValueShapeForElement(element, win);
      DETAIL_FIELD_ALLOWLIST.forEach((field) => {
        const distinctiveShape = !["SHORT_TEXT_LIKE", "BOUNDED_TEXT_LIKE", "CHIP_LIST_LIKE"].includes(shape);
        if (distinctiveShape && shapeMatchesField(field.field_name, shape)) {
          shapeOnlyByField.set(field.field_name, Number(shapeOnlyByField.get(field.field_name) || 0) + 1);
        }
      });
    });

    descendants.forEach((element) => {
      const directLabels = labelCategoriesFromText(directTextOf(element));
      if (directLabels.length > 0 && visibleChildren(element, win).length > 0) {
        directLabels.forEach((labelCategory) => {
          const fieldName = fieldNameForLabelCategory(labelCategory);
          const valueChildren = [];
          visibleTextChildren(element, win)
            .filter((child) => labelCategoriesFromText(directTextOf(child)).length === 0)
            .forEach((child) => {
              detectorAttemptCount += 1;
              const allowed = fieldCandidateAllowed(fieldName, {
                element: child,
                field_name: fieldName,
                shape_signal_category: detailValueShapeForElement(child, win, fieldName),
              }, win);
              if (allowed) {
                valueChildren.push(child);
              } else {
                setDetectorOutcome(detectorOutcomes, ordinalFor(child), "LABEL_VALUE_PARENT_CHILD_SLOTS", "REJECTED", "VALUE_SHAPE_NOT_ALLOWED_FOR_FIELD");
              }
            });
          if (valueChildren.length === 1) {
            const accepted = addCandidate(candidates, {
              element: valueChildren[0],
              label_signal_category: labelCategory,
              section_signal_category: "NO_SECTION_SIGNAL",
              relation_signal_category: "LABEL_VALUE_PARENT_CHILD_SLOTS",
            }, rootElement, win);
            setDetectorOutcome(
              detectorOutcomes,
              ordinalFor(valueChildren[0]),
              "LABEL_VALUE_PARENT_CHILD_SLOTS",
              accepted ? "ACCEPTED" : "REJECTED",
              accepted ? "" : "FIELD_CANDIDATE_RECHECK_FAILED",
            );
          } else if (valueChildren.length > 1) {
            valueChildren.forEach((child) => {
              setDetectorOutcome(detectorOutcomes, ordinalFor(child), "LABEL_VALUE_PARENT_CHILD_SLOTS", "REJECTED", "AMBIGUOUS_LABEL_VALUE_RELATION");
            });
            recordAmbiguity(ambiguitiesByField, labelCategory, "AMBIGUOUS_LABEL_VALUE_RELATION");
          } else {
            setDetectorOutcome(detectorOutcomes, ordinalFor(element), "LABEL_VALUE_PARENT_CHILD_SLOTS", "REJECTED", "NO_VALUE_SLOT_CANDIDATE");
          }
        });
      }
    });

    descendants.forEach((parent) => {
      const children = visibleTextChildren(parent, win);
      children.forEach((child, childIndex) => {
        const labelCategories = labelCategoriesFromText(directTextOf(child));
        if (!labelCategories.length) return;
        labelCategories.forEach((labelCategory) => {
          const fieldName = fieldNameForLabelCategory(labelCategory);
          const siblings = [];
          children.slice(childIndex + 1)
            .filter((sibling) => labelCategoriesFromText(directTextOf(sibling)).length === 0)
            .forEach((sibling) => {
              detectorAttemptCount += 1;
              const allowed = fieldCandidateAllowed(fieldName, {
                element: sibling,
                field_name: fieldName,
                shape_signal_category: detailValueShapeForElement(sibling, win, fieldName),
              }, win);
              if (allowed) {
                siblings.push(sibling);
              } else {
                setDetectorOutcome(detectorOutcomes, ordinalFor(sibling), "LABEL_VALUE_SIBLING", "REJECTED", "VALUE_SHAPE_NOT_ALLOWED_FOR_FIELD");
              }
            });
          if (siblings.length === 1) {
            const accepted = addCandidate(candidates, {
              element: siblings[0],
              label_signal_category: labelCategory,
              section_signal_category: "NO_SECTION_SIGNAL",
              relation_signal_category: "LABEL_VALUE_SIBLING",
            }, rootElement, win);
            setDetectorOutcome(
              detectorOutcomes,
              ordinalFor(siblings[0]),
              "LABEL_VALUE_SIBLING",
              accepted ? "ACCEPTED" : "REJECTED",
              accepted ? "" : "FIELD_CANDIDATE_RECHECK_FAILED",
            );
          } else if (siblings.length > 1) {
            siblings.forEach((sibling) => {
              setDetectorOutcome(detectorOutcomes, ordinalFor(sibling), "LABEL_VALUE_SIBLING", "REJECTED", "AMBIGUOUS_LABEL_VALUE_RELATION");
            });
            recordAmbiguity(ambiguitiesByField, labelCategory, "AMBIGUOUS_LABEL_VALUE_RELATION");
          }
        });
      });
    });

    descendants.forEach((section) => {
      const children = visibleTextChildren(section, win);
      if (children.length < 2) return;
      const heading = children[0];
      const headingTag = tagName(heading);
      const sectionCategories = (headingTag && /^h[1-6]$/.test(headingTag))
        ? labelCategoriesFromText(directTextOf(heading))
        : [];
      sectionCategories
        .filter((category) => ["EXPERIENCE_SUMMARY", "SKILLS"].includes(category))
        .forEach((sectionCategory) => {
          const fieldName = fieldNameForLabelCategory(sectionCategory);
          const regions = [];
          children.slice(1)
            .forEach((region) => {
              detectorAttemptCount += 1;
              const allowed = fieldCandidateAllowed(fieldName, {
                element: region,
                field_name: fieldName,
                shape_signal_category: detailValueShapeForElement(region, win, fieldName),
              }, win);
              if (allowed) {
                regions.push(region);
              } else {
                setDetectorOutcome(detectorOutcomes, ordinalFor(region), "SECTION_HEADING_FOLLOWING_REGION", "REJECTED", "VALUE_SHAPE_NOT_ALLOWED_FOR_FIELD");
              }
            });
          if (regions.length === 1) {
            const accepted = addCandidate(candidates, {
              element: regions[0],
              label_signal_category: sectionCategory,
              section_signal_category: sectionCategory,
              relation_signal_category: "SECTION_HEADING_FOLLOWING_REGION",
            }, rootElement, win);
            setDetectorOutcome(
              detectorOutcomes,
              ordinalFor(regions[0]),
              "SECTION_HEADING_FOLLOWING_REGION",
              accepted ? "ACCEPTED" : "REJECTED",
              accepted ? "" : "FIELD_CANDIDATE_RECHECK_FAILED",
            );
          } else if (regions.length > 1) {
            regions.forEach((region) => {
              setDetectorOutcome(detectorOutcomes, ordinalFor(region), "SECTION_HEADING_FOLLOWING_REGION", "REJECTED", "AMBIGUOUS_LABEL_VALUE_RELATION");
            });
            recordAmbiguity(ambiguitiesByField, sectionCategory, "AMBIGUOUS_LABEL_VALUE_RELATION");
          }
        });
    });

    descendants.forEach((element) => {
      if (hasClassLike(element, /(?:^|\s|-)label(?:$|\s|-)|caption/i)) return;
      labelCategoriesFromClass(element).forEach((labelCategory) => {
        const fieldName = fieldNameForLabelCategory(labelCategory);
        detectorAttemptCount += 1;
        addCandidate(candidates, {
          element,
          field_name: fieldName,
          label_signal_category: labelCategory,
          section_signal_category: "NO_SECTION_SIGNAL",
          relation_signal_category: "FIELD_CLASS_SELF",
        }, rootElement, win);
      });
    });

    const classified = candidates.map((candidate) => ({
      ...candidate,
      structural_candidate_ordinal: ordinalFor(candidate.element),
      equivalence_key: [
        candidate.field_name,
        ordinalFor(candidate.element),
        candidate.label_signal_category || fieldLabelCategory(candidate.field_name),
        candidate.section_signal_category || "NO_SECTION_SIGNAL",
        candidate.relation_signal_category || "NO_RELATION_SIGNAL",
        candidate.shape_signal_category || "UNKNOWN_SHAPE",
        candidate.root_region_bucket || "UNKNOWN_REGION",
      ].join("|"),
    }));
    return {
      discovered_candidate_count: descendants.length,
      discovered_elements: descendants,
      detector_attempt_count: detectorAttemptCount,
      structural_candidate_count: candidates.length,
      classified,
      detector_outcomes: detectorOutcomes,
      ambiguities_by_field: ambiguitiesByField,
      shape_only_by_field: shapeOnlyByField,
    };
  }

  function findDetailFieldEvidence(rootElement, win, frameIndex, frameDocument, allDocuments) {
    const structuralObservations = [];
    const fields = {};
    const elementOrdinals = new WeakMap();
    let nextOrdinal = 1;
    function ordinalFor(element) {
      if (!elementOrdinals.has(element)) {
        elementOrdinals.set(element, `field_candidate_${nextOrdinal}`);
        nextOrdinal += 1;
      }
      return elementOrdinals.get(element);
    }
    const discovery = discoverDetailFieldCandidates(rootElement, win, ordinalFor);
    const candidatesByField = {};
    const assignmentOutcomes = new Map();
    discovery.classified.forEach((candidate) => {
      const key = `${candidate.field_name}|${ordinalFor(candidate.element)}`;
      const existing = (candidatesByField[candidate.field_name] || []).find((item) => item.dedupe_key === key);
      if (existing) {
        if (candidate.strength > existing.strength) Object.assign(existing, candidate, { dedupe_key: key });
      } else {
        const items = candidatesByField[candidate.field_name] || [];
        items.push({ ...candidate, dedupe_key: key });
        candidatesByField[candidate.field_name] = items;
      }
    });
    Object.keys(candidatesByField).forEach((fieldName) => {
      candidatesByField[fieldName].sort((first, second) => second.strength - first.strength);
    });
    const fieldsByOrdinal = new Map();
    Object.keys(candidatesByField).forEach((fieldName) => {
      (candidatesByField[fieldName] || []).forEach((candidate) => {
        const ordinal = ordinalFor(candidate.element);
        const fieldSet = fieldsByOrdinal.get(ordinal) || new Set();
        fieldSet.add(fieldName);
        fieldsByOrdinal.set(ordinal, fieldSet);
      });
    });
    DETAIL_FIELD_ALLOWLIST.forEach((field) => {
      const matches = (candidatesByField[field.field_name] || []).slice(0, 6);
      const sharedMatches = matches.filter((match) => {
        const fieldSet = fieldsByOrdinal.get(ordinalFor(match.element));
        return fieldSet && fieldSet.size > 1;
      });
      let status = "ABSENT";
      let reasonCode = "FIELD_STRUCTURAL_CANDIDATE_ABSENT";
      if (sharedMatches.length > 0) {
        status = "AMBIGUOUS_SHARED_CANDIDATE";
        reasonCode = "AMBIGUOUS_SHARED_CANDIDATE";
      } else if (matches.length > 1) {
        status = "AMBIGUOUS_MULTIPLE_CANDIDATES";
        reasonCode = "AMBIGUOUS_MULTIPLE_CANDIDATES";
      } else if (matches.length === 1
        && field.field_name === "visible_experience_summary"
        && matches[0].relation_signal_category === "FIELD_CLASS_SELF"
        && matches[0].shape_signal_category === "SHORT_TEXT_LIKE") {
        reasonCode = "INSUFFICIENT_SEMANTIC_STRUCTURE";
      } else if (matches.length === 1) {
        status = "OBSERVED_UNIQUE_NOT_FROZEN";
        reasonCode = "";
      } else if (discovery.ambiguities_by_field.has(field.field_name)) {
        status = "AMBIGUOUS_LABEL_VALUE_RELATION";
        reasonCode = "AMBIGUOUS_LABEL_VALUE_RELATION";
      } else if (Number(discovery.shape_only_by_field.get(field.field_name) || 0) > 0) {
        reasonCode = "INSUFFICIENT_SEMANTIC_STRUCTURE";
      }
      const observations = matches.slice(0, 3).map((match) => detailElementEvidence(match.element, rootElement, field.field_name, frameIndex, {
        structural_candidate_ordinal: ordinalFor(match.element),
        label_signal_category: match.label_signal_category,
        section_signal_category: match.section_signal_category,
        shape_signal_category: match.shape_signal_category,
        relation_signal_category: match.relation_signal_category,
        assignment_status: status,
        assignment_reason_code: reasonCode,
        candidate_equivalence_group_count: (fieldsByOrdinal.get(ordinalFor(match.element)) || new Set()).size,
        example_type: match.shape_signal_category,
      }));
      matches.forEach((match) => {
        const ordinal = ordinalFor(match.element);
        if (status === "OBSERVED_UNIQUE_NOT_FROZEN" && matches.length === 1) {
          assignmentOutcomes.set(ordinal, {
            stage: "ASSIGNED",
            terminal_outcome: "ASSIGNED_UNIQUE_FIELD",
            rejection_reason_code: "",
          });
        } else if (!assignmentOutcomes.has(ordinal)) {
          assignmentOutcomes.set(ordinal, {
            stage: "ASSIGNMENT_REJECTED",
            terminal_outcome: "CLASSIFIED_NOT_ASSIGNED",
            rejection_reason_code: reasonCode || status || "FIELD_ASSIGNMENT_REJECTED",
          });
        }
      });
      fields[field.field_name] = {
        field_name: field.field_name,
        contract: field.contract,
        requirement: field.requirement,
        evidence_mode: field.evidence_mode,
        status,
        assignment_status: status,
        assignment_reason_code: reasonCode,
        structural_candidate_count: matches.length,
        unique_structural_candidate_count: status === "OBSERVED_UNIQUE_NOT_FROZEN" ? 1 : 0,
        shared_candidate_count: sharedMatches.length,
        candidate_equivalence_group_count: Math.max(...matches.map((match) => (fieldsByOrdinal.get(ordinalFor(match.element)) || new Set()).size), 0),
        candidate_count: matches.length,
        value_exported: false,
        example_type: matches[0] ? matches[0].shape_signal_category : "UNKNOWN",
        selector_candidate_count: 0,
        structural_observations: observations,
        observations,
      };
      structuralObservations.push(...observations.map((item) => ({ field_name: field.field_name, ...item })));
    });
    const observedAllowedFieldCount = Object.values(fields).filter((field) => field.status === "OBSERVED_UNIQUE_NOT_FROZEN").length;
    const ambiguousAllowedFieldCount = Object.values(fields).filter((field) => String(field.status || "").startsWith("AMBIGUOUS")).length;
    const requiredFields = DETAIL_FIELD_ALLOWLIST.filter((field) => field.requirement === "required");
    const requiredMissing = requiredFields.filter((field) => fields[field.field_name] && fields[field.field_name].status === "ABSENT");
    const requiredAmbiguous = requiredFields.filter((field) => fields[field.field_name] && String(fields[field.field_name].status || "").startsWith("AMBIGUOUS"));
    const sharedCandidateCount = Array.from(fieldsByOrdinal.values()).filter((fieldSet) => fieldSet.size > 1).length;
    discovery.structural_candidate_count = structuralObservations.length;
    discovery.assigned_unique_field_count = observedAllowedFieldCount;
    discovery.required_field_missing_count = requiredMissing.length;
    const fieldPipelineTrace = buildFieldPipelineTrace(discovery, rootElement, win, ordinalFor, assignmentOutcomes);
    const layoutShadowDetector = buildDetailLayoutShadowDetector(rootElement, win, {
      qualified_detail_root_present: true,
    });
    return {
      fields,
      selector_observations: [],
      structural_observations: structuralObservations.slice(0, MAX_FIELD_OBSERVATIONS),
      observed_allowed_field_count: observedAllowedFieldCount,
      ambiguous_allowed_field_count: ambiguousAllowedFieldCount,
      structural_candidate_count: structuralObservations.length,
      shared_candidate_count: sharedCandidateCount,
      discovered_field_candidate_count: discovery.discovered_candidate_count,
      classified_field_candidate_count: discovery.classified.length,
      assigned_unique_field_count: observedAllowedFieldCount,
      missing_required_field_count: requiredMissing.length,
      ambiguous_required_field_count: requiredAmbiguous.length,
      required_field_missing_count: requiredMissing.length,
      detail_field_qualified: requiredMissing.length === 0 && requiredAmbiguous.length === 0,
      assignment_algorithm_version: DETAIL_FIELD_ASSIGNMENT_ALGORITHM_VERSION,
      field_pipeline_trace: fieldPipelineTrace,
      layout_shadow_detector: layoutShadowDetector,
      unknown_field_discarded_count: 0,
      value_exported: false,
      text_exported: false,
    };
  }

  function notRunDetailFieldEvidence(reasonCode = "NO_QUALIFIED_DETAIL_ROOT") {
    const fields = DETAIL_FIELD_ALLOWLIST.reduce((result, field) => {
      result[field.field_name] = {
        field_name: field.field_name,
        contract: field.contract,
        requirement: field.requirement,
        evidence_mode: field.evidence_mode,
        status: "NOT_RUN",
        assignment_status: "NOT_RUN",
        assignment_reason_code: reasonCode,
        structural_candidate_count: 0,
        unique_structural_candidate_count: 0,
        shared_candidate_count: 0,
        candidate_equivalence_group_count: 0,
        candidate_count: 0,
        value_exported: false,
        example_type: "UNKNOWN",
        selector_candidate_count: 0,
        structural_observations: [],
        observations: [],
      };
      return result;
    }, {});
    const requiredCount = DETAIL_FIELD_ALLOWLIST.filter((field) => field.requirement === "required").length;
    return {
      fields,
      selector_observations: [],
      structural_observations: [],
      observed_allowed_field_count: 0,
      ambiguous_allowed_field_count: 0,
      structural_candidate_count: 0,
      shared_candidate_count: 0,
      discovered_field_candidate_count: 0,
      classified_field_candidate_count: 0,
      assigned_unique_field_count: 0,
      missing_required_field_count: requiredCount,
      ambiguous_required_field_count: 0,
      required_field_missing_count: requiredCount,
      detail_field_qualified: false,
      assignment_algorithm_version: DETAIL_FIELD_ASSIGNMENT_ALGORITHM_VERSION,
      field_probe_execution_status: "NOT_RUN_NO_QUALIFIED_DETAIL_ROOT",
      field_probe_execution_reason_code: reasonCode,
      field_pipeline_trace: notRunFieldPipelineTrace(reasonCode),
      layout_shadow_detector: notRunDetailLayoutShadowDetector(reasonCode),
      unknown_field_discarded_count: 0,
      value_exported: false,
      text_exported: false,
    };
  }

  function findDetailRootCoverageHint(rootElement, win) {
    const fields = DETAIL_FIELD_ALLOWLIST.reduce((result, field) => {
      result[field.field_name] = {
        field_name: field.field_name,
        status: "ABSENT",
        assignment_status: "PRE_ROOT_HINT_ONLY",
        assignment_reason_code: "ROOT_PREQUALIFICATION_HINT_ONLY",
        structural_candidate_count: 0,
        unique_structural_candidate_count: 0,
        shared_candidate_count: 0,
        candidate_equivalence_group_count: 0,
        candidate_count: 0,
        value_exported: false,
        example_type: "UNKNOWN",
        selector_candidate_count: 0,
        structural_observations: [],
        observations: [],
      };
      return result;
    }, {});
    const visibleNodes = [rootElement].concat(allElements(rootElement))
      .filter((element) => element === rootElement || (isVisible(element, win) && !isActionControl(element)));
    const hintedFields = new Set();
    visibleNodes.forEach((element) => {
      labelCategoriesFromText(directTextOf(element)).forEach((category) => {
        const fieldName = fieldNameForLabelCategory(category);
        if (fieldName) hintedFields.add(fieldName);
      });
      labelCategoriesFromClass(element).filter((category) => category !== "IDENTITY").forEach((category) => {
        const fieldName = fieldNameForLabelCategory(category);
        if (fieldName) hintedFields.add(fieldName);
      });
    });
    hintedFields.forEach((fieldName) => {
      if (!fields[fieldName]) return;
      fields[fieldName] = {
        ...fields[fieldName],
        status: "HINT_OBSERVED",
        structural_candidate_count: 1,
        unique_structural_candidate_count: 1,
        candidate_count: 1,
        example_type: "STRUCTURAL_HINT",
      };
    });
    const observedAllowedFieldCount = hintedFields.size;
    const requiredFields = DETAIL_FIELD_ALLOWLIST.filter((field) => field.requirement === "required");
    const requiredMissing = requiredFields.filter((field) => !hintedFields.has(field.field_name));
    return {
      fields,
      selector_observations: [],
      structural_observations: [],
      observed_allowed_field_count: observedAllowedFieldCount,
      ambiguous_allowed_field_count: 0,
      structural_candidate_count: observedAllowedFieldCount,
      shared_candidate_count: 0,
      discovered_field_candidate_count: 0,
      classified_field_candidate_count: 0,
      assigned_unique_field_count: 0,
      missing_required_field_count: requiredMissing.length,
      ambiguous_required_field_count: 0,
      required_field_missing_count: requiredMissing.length,
      detail_field_qualified: false,
      assignment_algorithm_version: DETAIL_ROOT_PREQUALIFICATION_HINT_VERSION,
      pre_root_hint_uses_field_v3: false,
      field_probe_execution_status: "PRE_ROOT_HINT_ONLY",
      field_probe_execution_reason_code: "ROOT_PREQUALIFICATION_HINT_ONLY",
      unknown_field_discarded_count: 0,
      value_exported: false,
      text_exported: false,
    };
  }

  function detailRootCoverage(fieldEvidence) {
    return Number(fieldEvidence && fieldEvidence.observed_allowed_field_count || 0)
      + Number(fieldEvidence && fieldEvidence.ambiguous_allowed_field_count || 0);
  }

  function detailRootCandidateEvidence(element, win, frameIndex, fieldEvidence, ordinal = "root_candidate_unknown") {
    const metrics = elementCompositeMetrics(element, win);
    const greetings = visibleGreetingControls(element, win);
    const platform = platformIdFromElement(element);
    return {
      root_candidate_ordinal: ordinal,
      tag: tagName(element) || "UNKNOWN",
      role: attrValue(element, "role") || "",
      frame_index: frameIndex,
      stable_class_categories: stableClassTokenCategories(element, 4),
      stable_class_count: stableClassTokens(element, 20).length,
      allowed_attribute_names: allowedAttributeNames(element),
      descendant_element_count: metrics.descendant_element_count,
      visible_child_count: metrics.visible_child_count,
      structural_region_count: metrics.structural_region_count,
      observed_allowed_field_count: fieldEvidence.observed_allowed_field_count,
      ambiguous_allowed_field_count: fieldEvidence.ambiguous_allowed_field_count,
      required_field_missing_count: Number(fieldEvidence.required_field_missing_count || 0),
      coverage_signature_category: detailRootCoverage(fieldEvidence) >= 5 ? "MAX_FIELD_FAMILY_COVERAGE" : (detailRootCoverage(fieldEvidence) > 0 ? "PARTIAL_FIELD_FAMILY_COVERAGE" : "NO_FIELD_FAMILY_COVERAGE"),
      greeting_control_count: greetings.length,
      platform_id_attribute_observed: platform.name ? true : false,
      platform_id_value_exported: false,
      raw_value_stored: false,
      text_exported: false,
    };
  }

  function detailRootRejectReason(element, win, fieldEvidence) {
    const tag = tagName(element);
    const cls = classText(element);
    const metrics = elementCompositeMetrics(element, win);
    if (["html", "body", "main"].includes(tag) || /\b(app|root|page|layout|document|viewport)\b/i.test(cls)) return "candidate_detail_scope_mismatch";
    if (/candidate-list|geek-list|recommend-list|list-container/i.test(cls)) return "candidate_detail_scope_mismatch";
    if (/chat|conversation|message-list|im-list/i.test(cls)) return "candidate_detail_scope_mismatch";
    if (metrics.descendant_element_count > 260 || metrics.visible_child_count > 80) return "candidate_detail_structure_insufficient";
    if (metrics.descendant_element_count < 2 || metrics.area <= 0) return "candidate_detail_structure_insufficient";
    if (detailRootCoverage(fieldEvidence) < 1 || visibleGreetingControls(element, win).length < 1) return "candidate_detail_structure_insufficient";
    return "";
  }

  function listContextFromBoundary(boundary) {
    const family = boundary && boundary.family ? boundary.family : null;
    const instances = family && Array.isArray(family.instances) ? family.instances : [];
    const anchored = family && Array.isArray(family.anchored_elements) ? family.anchored_elements : [];
    const owners = family && family.list_owner ? [family.list_owner] : [];
    return {
      status: boundary && boundary.status ? boundary.status : "UNKNOWN",
      card_elements: uniqueElements(instances.concat(anchored)),
      list_owners: uniqueElements(owners),
    };
  }

  function hasIndependentDetailPresenceSignal(element) {
    const cls = classText(element);
    const role = attrValue(element, "role");
    const overlayish = /(?:^|\s|-)(drawer|dialog|modal|overlay|panel|popup)(?:$|\s|-)/i.test(cls);
    const detailish = /candidate-detail|geek-detail|profile-detail|resume-detail/i.test(cls);
    const cardish = /(?:^|\s|-)(card|item|row|result|list)(?:$|\s|-)|candidate-card|result-card/i.test(cls)
      || countOnlyRoleTokens(element).some((roleName) => ["card", "item"].includes(roleName));
    return role === "dialog" || overlayish || (detailish && !cardish);
  }

  function presenceGuardReason(element, options = {}) {
    const rootInputMode = options.root_input_mode || (Array.isArray(options.candidate_elements) ? "paired_delta_candidates" : "document_discovery");
    if (rootInputMode === "paired_delta_candidates") return "";
    const listContext = options.list_context || {};
    const cardElements = Array.isArray(listContext.card_elements) ? listContext.card_elements : [];
    const listOwners = Array.isArray(listContext.list_owners) ? listContext.list_owners : [];
    if (cardElements.some((card) => element === card || card.contains(element))) return "candidate_detail_presence_guard_list_card";
    if (cardElements.filter((card) => element.contains(card)).length > 0) return "candidate_detail_presence_guard_list_container";
    if (listOwners.some((owner) => element === owner || owner.contains(element))) return "candidate_detail_presence_guard_list_scope";
    if (listOwners.some((owner) => element.contains(owner))) return "candidate_detail_presence_guard_page_shell";
    if (!hasIndependentDetailPresenceSignal(element)) return "candidate_detail_presence_not_observed";
    return "";
  }

  function isPresenceGuardReason(reasonCode) {
    return /^candidate_detail_presence_/i.test(String(reasonCode || ""));
  }

  function annotateDetailRootRelations(candidates) {
    const accepted = candidates.map((candidate, index) => ({
      ...candidate,
      ordinal: `root_candidate_${index + 1}`,
    }));
    accepted.forEach((candidate) => {
      const contains = accepted.filter((other) => other !== candidate && candidate.element.contains(other.element));
      const containedBy = accepted.filter((other) => other !== candidate && other.element.contains(candidate.element));
      const nearestParent = containedBy
        .slice()
        .sort((first, second) => elementCompositeMetrics(first.element, null).descendant_element_count - elementCompositeMetrics(second.element, null).descendant_element_count)[0];
      candidate.evidence.root_candidate_ordinal = candidate.ordinal;
      candidate.evidence.same_frame = true;
      candidate.evidence.same_anchor_family = true;
      candidate.evidence.contains_candidate_count = contains.length;
      candidate.evidence.contained_by_candidate_count = containedBy.length;
      candidate.evidence.nearest_candidate_parent_ordinal = nearestParent ? nearestParent.ordinal : "NONE";
      candidate.evidence.ancestor_depth_delta_bucket = containedBy.length === 0 ? "outermost" : (contains.length === 0 ? "innermost" : "middle");
      candidate.evidence.candidate_chain_id = "detail_root_chain_1";
      candidate.evidence.chain_position_bucket = containedBy.length === 0 ? "outer" : (contains.length === 0 ? "inner" : "middle");
      candidate.evidence.is_connected = true;
      candidate.evidence.is_visible = true;
      candidate.evidence.root_algorithm_version = DETAIL_ROOT_ALGORITHM_VERSION;
    });
    return accepted;
  }

  function relationComparable(first, second) {
    return first.element.contains(second.element) || second.element.contains(first.element);
  }

  function selectFromDetailRootChain(accepted) {
    if (accepted.length === 1) return { ok: true, selected: accepted[0], reason_code: "" };
    if (!accepted.every((candidate) => accepted.every((other) => candidate === other || relationComparable(candidate, other)))) {
      return { ok: false, reason_code: "candidate_detail_root_ambiguous", audit_reason_code: "candidate_detail_root_disjoint" };
    }
    const chain = accepted.slice().sort((first, second) => {
      const firstContainedBy = accepted.filter((other) => other !== first && other.element.contains(first.element)).length;
      const secondContainedBy = accepted.filter((other) => other !== second && other.element.contains(second.element)).length;
      if (firstContainedBy !== secondContainedBy) return firstContainedBy - secondContainedBy;
      return Number(second.evidence.descendant_element_count || 0) - Number(first.evidence.descendant_element_count || 0);
    });
    for (let index = 0; index < chain.length - 1; index += 1) {
      if (!chain[index].element.contains(chain[index + 1].element)) {
        return { ok: false, reason_code: "candidate_detail_root_ambiguous", audit_reason_code: "candidate_detail_root_chain_unresolved" };
      }
    }
    const coverages = chain.map((candidate) => detailRootCoverage(candidate.field_evidence));
    const maxCoverage = Math.max(...coverages);
    if (!Number.isFinite(maxCoverage) || maxCoverage < 1) {
      return { ok: false, reason_code: "candidate_detail_structure_insufficient", audit_reason_code: "candidate_detail_root_no_field_family_coverage" };
    }
    const maxIndexes = coverages.map((coverage, index) => (coverage === maxCoverage ? index : -1)).filter((index) => index >= 0);
    const contiguous = maxIndexes.every((value, index) => index === 0 || value === maxIndexes[index - 1] + 1);
    if (!contiguous) {
      return { ok: false, reason_code: "candidate_detail_root_ambiguous", audit_reason_code: "candidate_detail_root_chain_unresolved" };
    }
    const middleMaxIndex = maxIndexes.find((index) => chain[index]
      && chain[index].evidence
      && chain[index].evidence.chain_position_bucket === "middle");
    const selectedIndex = Number.isInteger(middleMaxIndex) ? middleMaxIndex : maxIndexes[maxIndexes.length - 1];
    return { ok: true, selected: chain[selectedIndex], reason_code: "" };
  }

  function normalizeRootInputCandidates(documentRef, win, options = {}) {
    if (Array.isArray(options.candidate_elements)) {
      return uniqueElements(options.candidate_elements)
        .filter((element) => element && (!element.ownerDocument || element.ownerDocument === documentRef))
        .filter((element) => isVisible(element, win));
    }
    return allElements(documentRef).filter((element) => {
      if (!isVisible(element, win)) return false;
      const cls = classText(element);
      const role = attrValue(element, "role");
      return /candidate-detail|geek-detail|detail-card|profile-detail|resume-detail|drawer|dialog|modal/i.test(cls)
        || role === "dialog";
    });
  }

  function selectDetailRootAnalysis(documentRef, win, frameIndex, allDocuments, options = {}) {
    const rootInputMode = Array.isArray(options.candidate_elements) ? "paired_delta_candidates" : "document_discovery";
    const candidateElements = normalizeRootInputCandidates(documentRef, win, options);
    const candidates = candidateElements.map((element, index) => {
      const coverageHint = findDetailRootCoverageHint(element, win);
      const guardReason = presenceGuardReason(element, { ...options, root_input_mode: rootInputMode });
      const reasonCode = guardReason || detailRootRejectReason(element, win, coverageHint);
      const evidence = detailRootCandidateEvidence(element, win, frameIndex, coverageHint, `root_candidate_${index + 1}`);
      evidence.root_input_mode = rootInputMode;
      evidence.presence_guard_version = DETAIL_PRESENCE_GUARD_VERSION;
      evidence.presence_guard_status = rootInputMode === "paired_delta_candidates"
        ? "NOT_APPLIED_PAIRED_PROVENANCE"
        : (guardReason ? "REJECTED" : "PASS");
      evidence.presence_guard_reason_code = guardReason;
      const score = (coverageHint.observed_allowed_field_count * 100)
        + (Math.min(evidence.greeting_control_count, 2) * 30)
        + Math.min(evidence.structural_region_count, 8)
        - Math.round(evidence.descendant_element_count / 60);
      return { element, field_evidence: coverageHint, reason_code: reasonCode, evidence, score };
    });
    const emptyFieldEvidence = notRunDetailFieldEvidence("NO_QUALIFIED_DETAIL_ROOT");
    const accepted = candidates.filter((candidate) => !candidate.reason_code).sort((first, second) => second.score - first.score);
    if (!candidates.length) {
      return {
        status: DETAIL_ROOT_NOT_OBSERVED_STATUS,
        reason_code: options.empty_reason_code || "candidate_detail_not_observed",
        audit_reason_code: options.audit_reason_code || "",
        root: null,
        field_evidence: emptyFieldEvidence,
        candidates: [],
        rejected_candidates: [],
        detail_root_unique: false,
        detail_root_qualified: false,
        root_actual_input_count: candidateElements.length,
        root_candidate_count: candidates.length,
        accepted_candidate_count: 0,
        rejected_candidate_count: 0,
        root_input_mode: rootInputMode,
        presence_guard_version: DETAIL_PRESENCE_GUARD_VERSION,
        presence_guard_status: rootInputMode === "paired_delta_candidates" ? "NOT_APPLIED_PAIRED_PROVENANCE" : "NO_CANDIDATES",
        algorithm_version: DETAIL_ROOT_ALGORITHM_VERSION,
      };
    }
    if (!accepted.length) {
      const presenceOnly = candidates.length > 0 && candidates.every((candidate) => isPresenceGuardReason(candidate.reason_code));
      const reasonCode = presenceOnly ? "candidate_detail_presence_not_observed" : "candidate_detail_structure_insufficient";
      const auditReasonCode = presenceOnly ? "candidate_detail_presence_guard_rejected_all_candidates" : "candidate_detail_root_all_candidates_rejected";
      return {
        status: DETAIL_ROOT_NOT_OBSERVED_STATUS,
        reason_code: reasonCode,
        audit_reason_code: options.audit_reason_code || auditReasonCode,
        root: null,
        field_evidence: notRunDetailFieldEvidence(presenceOnly ? "DETAIL_PRESENCE_GUARD_REJECTED" : "NO_ACCEPTED_DETAIL_ROOT_CANDIDATE"),
        candidates: [],
        rejected_candidates: candidates.map((candidate) => ({ ...candidate.evidence, reason_code: candidate.reason_code })).slice(0, 8),
        detail_root_unique: false,
        detail_root_qualified: false,
        root_actual_input_count: candidateElements.length,
        root_candidate_count: candidates.length,
        accepted_candidate_count: 0,
        rejected_candidate_count: candidates.length,
        root_input_mode: rootInputMode,
        presence_guard_version: DETAIL_PRESENCE_GUARD_VERSION,
        presence_guard_status: presenceOnly ? "REJECTED_ALL_CANDIDATES" : "PASS",
        algorithm_version: DETAIL_ROOT_ALGORITHM_VERSION,
      };
    }
    const related = annotateDetailRootRelations(accepted);
    const chainSelection = selectFromDetailRootChain(related);
    if (!chainSelection.ok) {
      const fallback = related.slice().sort((first, second) => second.score - first.score)[0] || related[0];
      return {
        status: DETAIL_ROOT_AMBIGUOUS_STATUS,
        reason_code: chainSelection.reason_code || "candidate_detail_root_ambiguous",
        audit_reason_code: chainSelection.audit_reason_code || "candidate_detail_root_chain_unresolved",
        root: null,
        field_evidence: notRunDetailFieldEvidence(chainSelection.reason_code || "DETAIL_ROOT_AMBIGUOUS"),
        candidates: related.map((candidate) => candidate.evidence).slice(0, 8),
        rejected_candidates: candidates.filter((candidate) => candidate.reason_code).map((candidate) => ({ ...candidate.evidence, reason_code: candidate.reason_code })).slice(0, 8),
        detail_root_unique: false,
        detail_root_qualified: false,
        root_actual_input_count: candidateElements.length,
        root_candidate_count: candidates.length,
        accepted_candidate_count: accepted.length,
        rejected_candidate_count: candidates.filter((candidate) => candidate.reason_code).length,
        root_input_mode: rootInputMode,
        presence_guard_version: DETAIL_PRESENCE_GUARD_VERSION,
        presence_guard_status: rootInputMode === "paired_delta_candidates" ? "NOT_APPLIED_PAIRED_PROVENANCE" : "PASS",
        algorithm_version: DETAIL_ROOT_ALGORITHM_VERSION,
      };
    }
    const selected = chainSelection.selected;
    const selectedFieldEvidence = findDetailFieldEvidence(selected.element, win, frameIndex, documentRef, allDocuments);
    return {
      status: DETAIL_ROOT_EVIDENCE_STATUS,
      reason_code: "",
      root: selected.element,
      field_evidence: selectedFieldEvidence,
      candidates: related.map((candidate) => candidate.evidence).slice(0, 8),
      rejected_candidates: candidates.filter((candidate) => candidate.reason_code).map((candidate) => ({ ...candidate.evidence, reason_code: candidate.reason_code })).slice(0, 8),
      selected_root_ordinal: selected.ordinal,
      detail_root_unique: true,
      detail_root_qualified: true,
      root_actual_input_count: candidateElements.length,
      root_candidate_count: candidates.length,
      accepted_candidate_count: accepted.length,
      rejected_candidate_count: candidates.filter((candidate) => candidate.reason_code).length,
      selected_root_exported: false,
      real_selector_frozen: false,
      root_input_mode: rootInputMode,
      presence_guard_version: DETAIL_PRESENCE_GUARD_VERSION,
      presence_guard_status: rootInputMode === "paired_delta_candidates" ? "NOT_APPLIED_PAIRED_PROVENANCE" : "PASS",
      algorithm_version: DETAIL_ROOT_ALGORITHM_VERSION,
    };
  }

  function pairId(value) {
    const existing = String(value || "").trim();
    if (/^pair-[a-z0-9-]{8,80}$/i.test(existing)) return existing;
    return `pair-${Date.now().toString(36)}-${randomHex(4)}`;
  }

  function blockedPairedProbe(pairIdValue, status, reasonCode, extra = {}) {
    const response = {
      ok: false,
      pair_id: pairIdValue || "",
      pair_status: status,
      error_code: reasonCode,
      reason_code: reasonCode,
      probe_version: PAIRED_OVERLAY_PROBE_VERSION,
      card_exclusion_gate: CARD_EXCLUSION_GATE_VERSION,
      real_selector_frozen: false,
      privacy_validation_result: { ok: true, blocked_categories: [] },
      ...extra,
    };
    response.privacy_validation_result = validateReportPrivacy(response);
    return response;
  }

  function publicFrameContinuity(frames) {
    return frameStructureSummary(frames).map((frame) => ({
      index: frame.index,
      kind: frame.kind,
      safely_accessible: frame.safely_accessible === true,
    }));
  }

  function summarizeCardFamilyState(frameStates) {
    const validFrames = frameStates.filter((frame) => frame.card_boundary_status === CARD_BOUNDARY_STATUS.VALID);
    const cardCount = frameStates.reduce((total, frame) => total + Number(frame.card_count || 0), 0);
    return {
      gate_version: CARD_EXCLUSION_GATE_VERSION,
      status: validFrames.length > 0 ? "READY" : "BLOCKED_NEEDS_REAL_PAGE_EVIDENCE",
      valid_frame_count: validFrames.length,
      card_count_bucket: countBucket(cardCount),
      card_boundary_unknown_count: frameStates.filter((frame) => frame.card_boundary_status === CARD_BOUNDARY_STATUS.UNKNOWN).length,
      card_boundary_invalid_count: frameStates.filter((frame) => frame.card_boundary_status === CARD_BOUNDARY_STATUS.INVALID).length,
      list_cards_are_detail_candidates: false,
      list_card_descendants_are_detail_candidates: false,
      text_exported: false,
      selector_exported: false,
      class_exported: false,
    };
  }

  function collectPairedFrameStates(documentRef, win) {
    const frameDocs = accessibleDocuments(documentRef);
    const allDocs = frameDocs.map((frame) => frame.document);
    return frameDocs.map((frame) => {
      const boundary = selectCardBoundaryFamily(frame.document, win, frame.index);
      const elements = allElements(frame.document);
      const visibility = new WeakMap();
      elements.forEach((element) => visibility.set(element, { visible: isVisible(element, win) }));
      const cardElements = boundary.family ? uniqueElements(boundary.family.instances || []).slice(0, MAX_CARDS) : [];
      const cardFamilySignatures = uniqueElements(cardElements).map((element) => ({
        tag: tagName(element),
        roles: countOnlyRoleTokens(element).join("."),
      }));
      return {
        index: frame.index,
        document_ref: frame.document,
        all_documents: allDocs,
        visibility,
        card_boundary_status: boundary.status,
        card_boundary_reason_code: boundary.reason_code || "",
        card_elements: cardElements,
        card_family_signatures: cardFamilySignatures,
        list_owner: boundary.family ? boundary.family.list_owner : null,
        card_count: cardElements.length,
        raw_repeated_leaf_candidate_count: Number(boundary.raw_repeated_leaf_candidate_count || 0),
      };
    });
  }

  function frameContinuityStatus(baselinePrivate, documentRef) {
    const currentDocs = accessibleDocuments(documentRef);
    if (!baselinePrivate || !Array.isArray(baselinePrivate.frame_states)) return { ok: false, status: "PAIR_CONTEXT_CHANGED", reason_code: "missing_baseline_private_state" };
    if (currentDocs.length !== baselinePrivate.frame_states.length) return { ok: false, status: "PAIR_CONTEXT_CHANGED", reason_code: "frame_count_changed" };
    for (let index = 0; index < currentDocs.length; index += 1) {
      if (currentDocs[index].document !== baselinePrivate.frame_states[index].document_ref) {
        return { ok: false, status: "PAIR_CONTEXT_CHANGED", reason_code: "frame_document_replaced" };
      }
    }
    return { ok: true, status: "CONTEXT_CONTINUOUS", reason_code: "" };
  }

  function summarizePairedSurface(snapshot, frameStates, phase) {
    return {
      phase,
      base_surface_state: snapshot.base_surface_state || "UNKNOWN",
      detail_overlay_state: snapshot.detail_overlay_state || "UNKNOWN",
      page_kind: snapshot.page_kind || "unknown",
      accessible_frame_count: frameStates.length,
      frame_structure_summary: publicFrameContinuity(snapshot.frames || []),
      list_card_exclusion_summary: summarizeCardFamilyState(frameStates),
      raw_repeated_leaf_candidate_count_bucket: countBucket(frameStates.reduce((total, frame) => total + Number(frame.raw_repeated_leaf_candidate_count || 0), 0)),
      text_exported: false,
      selector_exported: false,
      class_exported: false,
    };
  }

  function documentDiscoveryPresenceGuardShadow(snapshot, phase) {
    const root = snapshot && snapshot.detail_root_analysis ? snapshot.detail_root_analysis : {};
    return {
      phase,
      root_input_mode: root.root_input_mode || "document_discovery",
      presence_guard_version: root.presence_guard_version || DETAIL_PRESENCE_GUARD_VERSION,
      presence_guard_status: root.presence_guard_status || "UNKNOWN",
      detail_overlay_state: snapshot && snapshot.detail_overlay_state ? snapshot.detail_overlay_state : "UNKNOWN",
      page_kind: snapshot && snapshot.page_kind ? snapshot.page_kind : "unknown",
      detail_root_status: root.status || "UNKNOWN",
      detail_root_reason_code: root.reason_code || "",
      root_candidate_count: Number(root.root_candidate_count || 0),
      accepted_candidate_count: Number(root.accepted_candidate_count || 0),
      rejected_candidate_count: Number(root.rejected_candidate_count || 0),
      latest_scan_counted: false,
      diagnostic_counts_for_evidence: false,
      text_exported: false,
      selector_exported: false,
      class_exported: false,
      dom_path_exported: false,
    };
  }

  function elementAuditShape(element, win, frameIndex, ordinal, extra = {}) {
    const metrics = elementCompositeMetrics(element, win);
    return {
      ordinal,
      frame_index: frameIndex,
      tag: tagName(element) || "UNKNOWN",
      role: attrValue(element, "role") || "",
      visibility_delta: extra.visibility_delta || "UNKNOWN",
      reason_code: extra.reason_code || "",
      audit_stage: extra.audit_stage || "UNKNOWN",
      terminal_outcome: extra.terminal_outcome || "",
      mapped_region_ordinal: extra.mapped_region_ordinal || "",
      root_input_ordinal: extra.root_input_ordinal || "",
      raw_candidate_ordinal: extra.raw_candidate_ordinal || "",
      structural_region_count_bucket: countBucket(metrics.structural_region_count),
      descendant_count_bucket: countBucket(metrics.descendant_element_count),
      visible_child_count_bucket: countBucket(metrics.visible_child_count),
      greeting_control_count_bucket: countBucket(visibleGreetingControls(element, win).length),
      hard_exclusion_passed: extra.hard_exclusion_passed === true,
      forwarded_to_detail_root_v2: extra.forwarded_to_detail_root_v2 === true,
      text_exported: false,
      selector_exported: false,
      class_exported: false,
      coordinate_exported: false,
      computed_style_exported: false,
    };
  }

  function isTrivialOverlayLeaf(element) {
    const tag = tagName(element);
    const role = attrValue(element, "role");
    return ["a", "button", "span", "strong", "em", "i", "b", "small", "label", "svg", "path", "img", "input", "textarea", "select", "h1", "h2", "h3", "h4", "h5", "h6"].includes(tag)
      || role === "button";
  }

  function matchesBaselineCardFamilyShape(element, frameState) {
    const signatures = Array.isArray(frameState && frameState.card_family_signatures) ? frameState.card_family_signatures : [];
    if (!element || !signatures.length) return false;
    const signature = {
      tag: tagName(element),
      roles: countOnlyRoleTokens(element).join("."),
    };
    return signatures.some((item) => item.tag === signature.tag && item.roles === signature.roles);
  }

  function elementOrAncestorMatchesBaselineCardFamily(element, frameState) {
    let current = element;
    const boundary = frameState && frameState.list_owner ? frameState.list_owner : null;
    while (current) {
      if (matchesBaselineCardFamilyShape(current, frameState)) return true;
      if (current === boundary) return false;
      current = current.parentElement;
    }
    return false;
  }

  function hardExclusionReason(element, frameState, win) {
    if (!frameState || frameState.card_boundary_status !== CARD_BOUNDARY_STATUS.VALID) return "card_boundary_unknown_fail_closed";
    if (!element || !isVisible(element, win)) return "hidden_or_disconnected";
    if (frameState.card_elements.some((card) => card === element || card.contains(element))) return "list_card_or_descendant";
    if (elementOrAncestorMatchesBaselineCardFamily(element, frameState)) return "list_card_family_shape";
    const containedCards = frameState.card_elements.filter((card) => element.contains(card)).length;
    if (containedCards >= 2) return "list_aggregate_contains_multiple_cards";
    if (frameState.list_owner && (element === frameState.list_owner || element.contains(frameState.list_owner))) return "list_aggregate_container";
    const tag = tagName(element);
    const cls = classText(element);
    const role = attrValue(element, "role");
    if (tag === "iframe") return "iframe_boundary_not_detail_root";
    if (["html", "body", "main"].includes(tag) || /\b(app|root|page|layout|document|viewport)\b/i.test(cls)) return "app_shell_or_document";
    if (tag !== "li" && role !== "listitem" && (/list|recommend-list|candidate-recommend|geek-list/i.test(cls) || role === "list")) return "list_aggregate_container";
    return "";
  }

  function projectedOverlayRegionForElement(element, frameState, win) {
    let current = element;
    let best = null;
    const boundary = frameState && frameState.list_owner ? frameState.list_owner : null;
    while (current && current !== frameState.document_ref) {
      if (current === boundary) break;
      const hardReason = hardExclusionReason(current, frameState, win);
      const metrics = elementCompositeMetrics(current, win);
      const tag = tagName(current);
      if (!hardReason
        && !isTrivialOverlayLeaf(current)
        && tag !== "iframe"
        && metrics.descendant_element_count >= 2
        && metrics.area > 0) {
        best = current;
      }
      current = current.parentElement;
    }
    if (!best) return { ok: false, reason_code: "trivial_leaf_without_region" };
    return { ok: true, element: best, reason_code: "" };
  }

  function pairedDeltaElementsForFrame(frameState, win) {
    const all = allElements(frameState.document_ref);
    const candidates = [];
    let unchangedVisibleCount = 0;
    all.forEach((element) => {
      const visibleNow = isVisible(element, win);
      const baseline = frameState.visibility.get(element);
      if (!visibleNow) return;
      const visibilityDelta = !baseline ? "NEWLY_CONNECTED" : (baseline.visible === false ? "BECAME_VISIBLE" : "UNCHANGED_VISIBLE");
      if (visibilityDelta === "UNCHANGED_VISIBLE") {
        unchangedVisibleCount += 1;
        return;
      }
      candidates.push({ element, visibility_delta: visibilityDelta });
    });
    return { candidates, unchanged_visible_count: unchangedVisibleCount };
  }

  function collectOverlayCandidateAudit(baselinePrivate, documentRef, win) {
    const continuity = frameContinuityStatus(baselinePrivate, documentRef);
    if (!continuity.ok) {
      return {
        ok: false,
        context_continuity_status: continuity.status,
        context_continuity_reason_code: continuity.reason_code,
        candidate_audit: [],
        audit_export_summary: {
          audit_truncated: false,
          audit_limit: MAX_OVERLAY_AUDIT_RECORDS,
          audit_total_count: 0,
          audit_exported_count: 0,
          audit_omitted_count: 0,
          audit_ordering_rule: "raw_delta_discovery_order",
        },
        candidate_ledger_summary: {
          ledger_version: PAIRED_CANDIDATE_LEDGER_VERSION,
          mapping_complete: true,
          invariant_status: "OK",
          unmapped_count: 0,
        },
        forwarded_by_frame: new Map(),
        structural_delta_summary: { delta_status: "CONTEXT_CHANGED", delta_candidate_count: 0 },
      };
    }

    const fullAudit = [];
    const forwardedByFrame = new Map();
    const regionBucketsByFrame = new Map();
    let discoveredCount = 0;
    let hardExcludedCount = 0;
    let projectionRejectedCount = 0;
    let hardExclusionPassedCount = 0;
    let projectedToRegionCount = 0;
    let rejectedCount = 0;
    let noDeltaVisibleCount = 0;
    baselinePrivate.frame_states.forEach((frameState) => {
      const delta = pairedDeltaElementsForFrame(frameState, win);
      noDeltaVisibleCount += delta.unchanged_visible_count;
      delta.candidates.forEach((item) => {
        discoveredCount += 1;
        const ordinal = `overlay_candidate_${discoveredCount}`;
        const hardReason = hardExclusionReason(item.element, frameState, win);
        if (hardReason) {
          hardExcludedCount += 1;
          rejectedCount += 1;
          fullAudit.push(elementAuditShape(item.element, win, frameState.index, ordinal, {
            visibility_delta: item.visibility_delta,
            reason_code: hardReason,
            audit_stage: "HARD_EXCLUDED",
            terminal_outcome: "HARD_EXCLUDED",
          }));
          return;
        }
        hardExclusionPassedCount += 1;
        const projection = projectedOverlayRegionForElement(item.element, frameState, win);
        if (!projection.ok) {
          projectionRejectedCount += 1;
          rejectedCount += 1;
          fullAudit.push(elementAuditShape(item.element, win, frameState.index, ordinal, {
            visibility_delta: item.visibility_delta,
            reason_code: projection.reason_code,
            audit_stage: "REGION_PROJECTION_REJECTED",
            hard_exclusion_passed: true,
            terminal_outcome: "REGION_PROJECTION_REJECTED",
          }));
          return;
        }
        projectedToRegionCount += 1;
        let frameRegions = regionBucketsByFrame.get(frameState.index);
        if (!frameRegions) {
          frameRegions = [];
          regionBucketsByFrame.set(frameState.index, frameRegions);
        }
        let bucket = frameRegions.find((itemBucket) => itemBucket.element === projection.element);
        if (!bucket) {
          bucket = {
            element: projection.element,
            region_ordinal: `overlay_region_${frameState.index}_${frameRegions.length + 1}`,
            raw_ordinals: [],
            visibility_deltas: new Set(),
          };
          frameRegions.push(bucket);
        }
        bucket.raw_ordinals.push(ordinal);
        bucket.visibility_deltas.add(item.visibility_delta);
        fullAudit.push(elementAuditShape(item.element, win, frameState.index, ordinal, {
          visibility_delta: item.visibility_delta,
          reason_code: "",
          audit_stage: "PROJECTED_TO_FRAME_LOCAL_REGION",
          terminal_outcome: "MAPPED_TO_REGION",
          mapped_region_ordinal: bucket.region_ordinal,
          hard_exclusion_passed: true,
        }));
      });
    });

    const forwardingMap = [];
    regionBucketsByFrame.forEach((buckets, frameIndex) => {
      const rootInputs = [];
      buckets.forEach((bucket, index) => {
        const rootInputOrdinal = `root_input_${frameIndex}_${index + 1}`;
        rootInputs.push(bucket.element);
        forwardingMap.push({
          region_ordinal: bucket.region_ordinal,
          root_input_ordinal: rootInputOrdinal,
          frame_index: frameIndex,
          mapped_raw_candidate_count: bucket.raw_ordinals.length,
          raw_candidate_ordinals: bucket.raw_ordinals.slice(0, 20),
          raw_candidate_ordinals_truncated: bucket.raw_ordinals.length > 20,
          visibility_delta_categories: Array.from(bucket.visibility_deltas).sort(),
          forwarded_to_detail_root_v2: true,
          text_exported: false,
          selector_exported: false,
          class_exported: false,
          coordinate_exported: false,
        });
      });
      forwardedByFrame.set(frameIndex, rootInputs);
    });
    const rootActualInputCount = Array.from(forwardedByFrame.values()).reduce((total, items) => total + items.length, 0);
    const collapsedCount = Math.max(0, hardExclusionPassedCount - rootActualInputCount - projectionRejectedCount);
    const reasonCounts = {};
    fullAudit.forEach((item) => {
      const key = item.reason_code || item.audit_stage || "UNKNOWN";
      reasonCounts[key] = (reasonCounts[key] || 0) + 1;
    });
    const terminalOutcomeCounts = {};
    fullAudit.forEach((item) => {
      const key = item.terminal_outcome || "UNKNOWN";
      terminalOutcomeCounts[key] = (terminalOutcomeCounts[key] || 0) + 1;
    });
    const auditExportedCount = Math.min(fullAudit.length, MAX_OVERLAY_AUDIT_RECORDS);
    const auditOmittedCount = Math.max(0, fullAudit.length - auditExportedCount);
    const invariantOk = discoveredCount === fullAudit.length
      && projectedToRegionCount === Number(terminalOutcomeCounts.MAPPED_TO_REGION || 0)
      && rootActualInputCount === forwardingMap.length;
    return {
      ok: true,
      context_continuity_status: "CONTEXT_CONTINUOUS",
      context_continuity_reason_code: "",
      candidate_audit: fullAudit.slice(0, MAX_OVERLAY_AUDIT_RECORDS),
      audit_export_summary: {
        audit_truncated: auditOmittedCount > 0,
        audit_limit: MAX_OVERLAY_AUDIT_RECORDS,
        audit_total_count: fullAudit.length,
        audit_exported_count: auditExportedCount,
        audit_omitted_count: auditOmittedCount,
        audit_ordering_rule: "raw_delta_discovery_order",
      },
      region_convergence_summary: {
        convergence_version: PAIRED_REGION_CONVERGENCE_VERSION,
        raw_delta_discovered_count: discoveredCount,
        delta_eligible_count: hardExclusionPassedCount,
        hard_excluded_count: hardExcludedCount,
        region_projection_rejected_count: projectionRejectedCount,
        projected_to_region_count: projectedToRegionCount,
        collapsed_descendant_or_equivalent_count: collapsedCount,
        root_actual_input_count: rootActualInputCount,
        mapping_complete: invariantOk,
        competing_disjoint_region_policy: "FAIL_CLOSED_IN_ROOT_V2",
        text_exported: false,
        selector_exported: false,
        class_exported: false,
        coordinate_exported: false,
      },
      candidate_ledger_summary: {
        ledger_version: PAIRED_CANDIDATE_LEDGER_VERSION,
        raw_candidate_count: discoveredCount,
        ledger_record_count: fullAudit.length,
        terminal_outcome_counts: terminalOutcomeCounts,
        stage_counts: {
          raw_delta_discovery: discoveredCount,
          hard_excluded: hardExcludedCount,
          hard_exclusion_passed: hardExclusionPassedCount,
          region_projection_rejected: projectionRejectedCount,
          mapped_to_region: projectedToRegionCount,
          root_actual_input: rootActualInputCount,
        },
        mapping_complete: invariantOk,
        unmapped_count: invariantOk ? 0 : Math.max(0, discoveredCount - fullAudit.length),
        invariant_status: invariantOk ? "OK" : "INTERNAL_PAIRED_CANDIDATE_LEDGER_INVARIANT_VIOLATION",
        full_ledger_persisted: false,
        dom_handle_persisted: false,
        weakmap_persisted: false,
        mutation_record_persisted: false,
      },
      root_forwarding_map: forwardingMap.slice(0, 20),
      root_forwarding_map_summary: {
        map_version: PAIRED_CANDIDATE_LEDGER_VERSION,
        root_actual_input_count: rootActualInputCount,
        mapped_region_count: forwardingMap.length,
        raw_candidate_mapped_count: projectedToRegionCount,
        map_exported_count: Math.min(forwardingMap.length, 20),
        map_truncated: forwardingMap.length > 20,
        mapping_complete: invariantOk,
        text_exported: false,
        selector_exported: false,
        class_exported: false,
      },
      forwarded_by_frame: forwardedByFrame,
      structural_delta_summary: {
        delta_status: discoveredCount > 0 ? "DELTA_OBSERVED" : "NO_STRUCTURAL_DELTA",
        discovered_candidate_count: discoveredCount,
        rejected_candidate_count: rejectedCount,
        hard_excluded_candidate_count: hardExcludedCount,
        legacy_hard_exclusion_passed_count: hardExclusionPassedCount,
        projected_to_region_count: projectedToRegionCount,
        collapsed_descendant_or_equivalent_count: collapsedCount,
        root_actual_input_count: rootActualInputCount,
        forwarded_candidate_count: rootActualInputCount,
        unchanged_visible_count_bucket: countBucket(noDeltaVisibleCount),
        rejection_reason_counts: reasonCounts,
        deduplicated_candidate_count: collapsedCount,
        text_exported: false,
        selector_exported: false,
        class_exported: false,
      },
    };
  }

  function selectPairedDetailRootAnalysis(baselinePrivate, documentRef, win, overlayAudit) {
    const frameDocs = accessibleDocuments(documentRef);
    const allDocs = frameDocs.map((frame) => frame.document);
    const rootActualInputCount = overlayAudit && overlayAudit.root_forwarding_map_summary
      ? Number(overlayAudit.root_forwarding_map_summary.root_actual_input_count || 0)
      : 0;
    if (overlayAudit && overlayAudit.candidate_ledger_summary && overlayAudit.candidate_ledger_summary.invariant_status !== "OK") {
      return {
        status: DETAIL_ROOT_NOT_OBSERVED_STATUS,
        reason_code: "INTERNAL_PAIRED_CANDIDATE_LEDGER_INVARIANT_VIOLATION",
        audit_reason_code: "INTERNAL_PAIRED_CANDIDATE_LEDGER_INVARIANT_VIOLATION",
        root: null,
        field_evidence: notRunDetailFieldEvidence("INTERNAL_PAIRED_CANDIDATE_LEDGER_INVARIANT_VIOLATION"),
        candidates: [],
        rejected_candidates: [],
        detail_root_unique: false,
        detail_root_qualified: false,
        root_actual_input_count: rootActualInputCount,
        root_candidate_count: 0,
        accepted_candidate_count: 0,
        rejected_candidate_count: 0,
        root_input_mode: "paired_delta_candidates",
        algorithm_version: DETAIL_ROOT_ALGORITHM_VERSION,
      };
    }
    const analyses = frameDocs.map((frame) => {
      const forwarded = overlayAudit.forwarded_by_frame.get(frame.index) || [];
      return selectDetailRootAnalysis(frame.document, win, frame.index, allDocs, {
        candidate_elements: forwarded,
        empty_reason_code: forwarded.length ? "candidate_detail_structure_insufficient" : "paired_overlay_no_forwarded_candidate",
        audit_reason_code: forwarded.length ? "" : "paired_overlay_candidates_not_forwarded",
      });
    });
    const valid = analyses.filter((analysis) => analysis.status === DETAIL_ROOT_EVIDENCE_STATUS);
    const observed = analyses.filter((analysis) => analysis.status === DETAIL_ROOT_EVIDENCE_STATUS || analysis.status === DETAIL_ROOT_AMBIGUOUS_STATUS);
    if (valid.length === 1 && observed.length === 1) return valid[0];
    if (observed.length > 1 || valid.length > 1) {
      return {
        status: DETAIL_ROOT_AMBIGUOUS_STATUS,
        reason_code: "candidate_detail_root_ambiguous",
        audit_reason_code: "paired_overlay_cross_frame_or_disjoint_roots",
        root: null,
        field_evidence: notRunDetailFieldEvidence("candidate_detail_root_ambiguous"),
        candidates: analyses.flatMap((analysis) => analysis.candidates || []).slice(0, 8),
        rejected_candidates: analyses.flatMap((analysis) => analysis.rejected_candidates || []).slice(0, 8),
        detail_root_unique: false,
        detail_root_qualified: false,
        root_actual_input_count: rootActualInputCount,
        root_candidate_count: analyses.reduce((total, analysis) => total + Number(analysis.root_candidate_count || 0), 0),
        accepted_candidate_count: analyses.reduce((total, analysis) => total + Number(analysis.accepted_candidate_count || 0), 0),
        rejected_candidate_count: analyses.reduce((total, analysis) => total + Number(analysis.rejected_candidate_count || 0), 0),
        root_input_mode: "paired_delta_candidates",
        algorithm_version: DETAIL_ROOT_ALGORITHM_VERSION,
      };
    }
    const rejected = analyses.filter((analysis) => Array.isArray(analysis.rejected_candidates) && analysis.rejected_candidates.length > 0);
    return rejected[0] || analyses[0] || {
      status: DETAIL_ROOT_NOT_OBSERVED_STATUS,
      reason_code: "paired_overlay_no_forwarded_candidate",
      audit_reason_code: "paired_overlay_candidates_not_forwarded",
      root: null,
      field_evidence: notRunDetailFieldEvidence("paired_overlay_no_forwarded_candidate"),
      candidates: [],
      rejected_candidates: [],
      detail_root_unique: false,
      detail_root_qualified: false,
      root_actual_input_count: rootActualInputCount,
      root_candidate_count: 0,
      accepted_candidate_count: 0,
      rejected_candidate_count: 0,
      root_input_mode: "paired_delta_candidates",
      algorithm_version: DETAIL_ROOT_ALGORITHM_VERSION,
    };
  }

  async function capturePairedOverlayBaseline(documentRef, win, options = {}) {
    const id = pairId(options.pair_id);
    const capturedAt = options.captured_at || nowIso();
    const snapshot = readDocumentSnapshot(documentRef, win, { calibration_scene: CURRENT_LIST_SCOPE });
    const frameStates = collectPairedFrameStates(documentRef, win);
    const cardSummary = summarizeCardFamilyState(frameStates);
    const baselinePresenceShadow = documentDiscoveryPresenceGuardShadow(snapshot, "baseline");
    if (snapshot.detail_overlay_state === "UNIQUE_QUALIFIED" || snapshot.detail_overlay_state === "AMBIGUOUS" || snapshot.page_kind === "candidate_list_with_detail") {
      return blockedPairedProbe(id, "BASELINE_REJECTED_DETAIL_ALREADY_VISIBLE", "baseline_detail_overlay_already_visible", {
        baseline_summary: summarizePairedSurface(snapshot, frameStates, "baseline"),
      });
    }
    if (cardSummary.status !== "READY") {
      return blockedPairedProbe(id, "BLOCKED_NEEDS_REAL_PAGE_EVIDENCE", "baseline_card_family_not_established", {
        baseline_summary: summarizePairedSurface(snapshot, frameStates, "baseline"),
      });
    }
    const publicResult = {
      ok: true,
      pair_id: id,
      pair_status: "BASELINE_CAPTURED_WAITING_FOR_USER_OPEN_DETAIL",
      probe_version: PAIRED_OVERLAY_PROBE_VERSION,
      card_exclusion_gate: CARD_EXCLUSION_GATE_VERSION,
      captured_at: capturedAt,
      context_binding: {
        origin: pageOrigin((win && win.location && win.location.href) || ""),
        path_template: sanitizePathTemplate((win && win.location && win.location.href) || ""),
        frame_structure_summary: publicFrameContinuity(snapshot.frames || []),
        document_continuity_required: true,
        text_exported: false,
      },
      baseline_summary: summarizePairedSurface(snapshot, frameStates, "baseline"),
      document_discovery_presence_guard_shadow: {
        diagnostic_version: "document-discovery-presence-guard-shadow-v1",
        baseline: baselinePresenceShadow,
        latest_scan_counted: false,
        diagnostic_counts_for_evidence: false,
        text_exported: false,
        selector_exported: false,
        class_exported: false,
        dom_path_exported: false,
      },
      evidence_request: {
        status: "WAITING_FOR_USER_MANUAL_OPEN_DETAIL",
        user_action: "OPEN_ONE_CANDIDATE_DETAIL_OVERLAY_MANUALLY",
        expected_artifact: "PAIRED_AFTER_CAPTURE",
        one_capture_sufficient: true,
        text_exported: false,
      },
      real_selector_frozen: false,
      privacy_validation_result: { ok: true, blocked_categories: [] },
    };
    publicResult.privacy_validation_result = validateReportPrivacy(publicResult);
    Object.defineProperty(publicResult, "_private_session", {
      value: {
        pair_id: id,
        document_ref: documentRef,
        origin: publicResult.context_binding.origin,
        path_template: publicResult.context_binding.path_template,
        frame_states: frameStates,
        presence_guard_shadow: baselinePresenceShadow,
        captured_at: capturedAt,
      },
      enumerable: false,
    });
    return publicResult;
  }

  async function capturePairedOverlayAfter(documentRef, win, baselinePrivate, options = {}) {
    const id = pairId(options.pair_id || (baselinePrivate && baselinePrivate.pair_id));
    if (!baselinePrivate || baselinePrivate.pair_id !== id) {
      return blockedPairedProbe(id, "PAIR_CONTEXT_CHANGED", "missing_or_mismatched_baseline");
    }
    const href = (win && win.location && win.location.href) || "";
    if (pageOrigin(href) !== baselinePrivate.origin || sanitizePathTemplate(href) !== baselinePrivate.path_template) {
      return blockedPairedProbe(id, "PAIR_CONTEXT_CHANGED", "origin_or_path_changed");
    }
    const overlayAudit = collectOverlayCandidateAudit(baselinePrivate, documentRef, win);
    if (!overlayAudit.ok) {
      return blockedPairedProbe(id, overlayAudit.context_continuity_status, overlayAudit.context_continuity_reason_code, {
        paired_overlay_probe: {
          probe_version: PAIRED_OVERLAY_PROBE_VERSION,
          pair_id: id,
          pair_status: overlayAudit.context_continuity_status,
          context_continuity_status: overlayAudit.context_continuity_status,
          context_continuity_reason_code: overlayAudit.context_continuity_reason_code,
          latest_scan_counted: false,
          real_selector_frozen: false,
        },
      });
    }
    const rootAnalysis = selectPairedDetailRootAnalysis(baselinePrivate, documentRef, win, overlayAudit);
    const candidateVisibleRoot = rootAnalysis.status === DETAIL_ROOT_EVIDENCE_STATUS && rootAnalysis.root ? rootAnalysis.root : null;
    const candidateVisibleFields = candidateVisibleRoot
      ? extractCandidateVisibleFields(candidateVisibleRoot, win, { captured_at: options.captured_at || nowIso() })
      : candidateVisiblePayload(options.captured_at || nowIso());
    const candidateVisiblePipeline = candidateVisibleFieldsPipeline(rootAnalysis, candidateVisibleRoot, win, candidateVisibleFields, {
      captured_at: options.captured_at || nowIso(),
    });
    const afterSnapshot = readDocumentSnapshot(documentRef, win, { calibration_scene: CURRENT_DETAIL_SCOPE });
    const afterPresenceShadow = documentDiscoveryPresenceGuardShadow(afterSnapshot, "after");
    afterSnapshot.detail_root_analysis = rootAnalysis;
    afterSnapshot.detail_overlay_state = rootAnalysis.status === DETAIL_ROOT_EVIDENCE_STATUS
      ? "UNIQUE_QUALIFIED"
      : (overlayAudit.structural_delta_summary.forwarded_candidate_count > 0 ? "CANDIDATES_OBSERVED_UNQUALIFIED" : "NOT_OBSERVED");
    afterSnapshot.page_kind = effectivePageKind(afterSnapshot.base_surface_state || "CANDIDATE_LIST", afterSnapshot.detail_overlay_state);
    const report = await buildCalibrationReport(afterSnapshot, {
      calibration_scene: CURRENT_DETAIL_SCOPE,
      captured_at: options.captured_at || nowIso(),
      sample_id: options.sample_id,
    });
    const pairStatus = overlayAudit.structural_delta_summary.discovered_candidate_count <= 0
      ? "AFTER_REJECTED_NO_STRUCTURAL_DELTA"
      : "PAIRED_EVIDENCE_READY";
    report.phase_status = DETAIL_PHASE_STATUS;
    report.next_required_status = DETAIL_NEXT_REQUIRED_STATUS;
    report.real_selector_frozen = false;
    report.calibration_evidence_obtained = false;
    report.paired_overlay_probe = {
      probe_version: PAIRED_OVERLAY_PROBE_VERSION,
      pair_id: id,
      pair_status: pairStatus,
      baseline_attempt_status: "SUCCESS",
      after_attempt_status: "SUCCESS",
      context_continuity_status: overlayAudit.context_continuity_status,
      context_continuity_reason_code: overlayAudit.context_continuity_reason_code,
      baseline_summary: {
        origin_matches_after: true,
        path_template_matches_after: true,
        frame_structure_summary: publicFrameContinuity(afterSnapshot.frames || []),
        list_card_exclusion_summary: summarizeCardFamilyState(baselinePrivate.frame_states),
        text_exported: false,
      },
      after_summary: summarizePairedSurface(afterSnapshot, baselinePrivate.frame_states, "after"),
      document_discovery_presence_guard_shadow: {
        diagnostic_version: "document-discovery-presence-guard-shadow-v1",
        baseline: baselinePrivate.presence_guard_shadow || {},
        after: afterPresenceShadow,
        latest_scan_counted: false,
        diagnostic_counts_for_evidence: false,
        text_exported: false,
        selector_exported: false,
        class_exported: false,
        dom_path_exported: false,
      },
      structural_delta_summary: overlayAudit.structural_delta_summary,
      region_convergence_summary: overlayAudit.region_convergence_summary,
      candidate_ledger_summary: overlayAudit.candidate_ledger_summary,
      audit_export_summary: overlayAudit.audit_export_summary,
      list_card_exclusion_summary: summarizeCardFamilyState(baselinePrivate.frame_states),
      overlay_candidate_audit: overlayAudit.candidate_audit,
      root_forwarding_map_summary: overlayAudit.root_forwarding_map_summary,
      root_forwarding_map: overlayAudit.root_forwarding_map,
      root_v2_input_summary: {
        root_algorithm_version: DETAIL_ROOT_ALGORITHM_VERSION,
        root_input_mode: "paired_delta_candidates",
        actual_input_count: Number(rootAnalysis.root_actual_input_count || overlayAudit.structural_delta_summary.root_actual_input_count || 0),
        source_region_count: Number(overlayAudit.root_forwarding_map_summary && overlayAudit.root_forwarding_map_summary.mapped_region_count || 0),
        input_contract: "FRAME_LOCAL_REGION_CANDIDATES_ONLY",
        excludes_list_cards: true,
        excludes_list_card_descendants: true,
        excludes_iframe_boundary: true,
        excludes_trivial_leaves: true,
        text_exported: false,
        selector_exported: false,
        class_exported: false,
      },
      root_v2_output_summary: {
        root_algorithm_version: DETAIL_ROOT_ALGORITHM_VERSION,
        root_status: rootAnalysis.status || "UNKNOWN",
        root_reason_code: rootAnalysis.reason_code || "",
        root_audit_reason_code: rootAnalysis.audit_reason_code || "",
        root_candidate_count: Number(rootAnalysis.root_candidate_count || 0),
        accepted_candidate_count: Number(rootAnalysis.accepted_candidate_count || 0),
        rejected_candidate_count: Number(rootAnalysis.rejected_candidate_count || 0),
        selected_root_exported: false,
        real_selector_frozen: false,
      },
      root_v2_forwarding_summary: {
        root_algorithm_version: DETAIL_ROOT_ALGORITHM_VERSION,
        root_input_mode: "paired_delta_candidates",
        forwarded_candidate_count: overlayAudit.structural_delta_summary.forwarded_candidate_count,
        legacy_hard_exclusion_passed_count: overlayAudit.structural_delta_summary.legacy_hard_exclusion_passed_count,
        root_actual_input_count: Number(rootAnalysis.root_actual_input_count || overlayAudit.structural_delta_summary.root_actual_input_count || 0),
        root_status: rootAnalysis.status || "UNKNOWN",
        root_reason_code: rootAnalysis.reason_code || "",
        root_audit_reason_code: rootAnalysis.audit_reason_code || "",
        field_gate: FIELD_EXECUTION_GATE_VERSION,
        text_exported: false,
      },
      root_field_dependency_audit: {
        dependency_status: "NO_CIRCULAR_DEPENDENCY",
        pre_root_hint_probe_version: DETAIL_ROOT_PREQUALIFICATION_HINT_VERSION,
        pre_root_hint_uses_field_v3: false,
        pre_root_hint_reads_field_v3_output: false,
        pre_root_hint_produces_field_evidence: false,
        field_v3_runs_before_root_qualified: false,
        field_v3_source_scope: "UNIQUE_QUALIFIED_DETAIL_ROOT_ONLY",
        field_v3_runs_when_no_unique_root: false,
        root_qualification_uses_pre_root_hint: true,
        field_execution_gate: FIELD_EXECUTION_GATE_VERSION,
        text_exported: false,
      },
      field_gate_summary: {
        field_execution_gate: FIELD_EXECUTION_GATE_VERSION,
        field_probe_execution_status: rootAnalysis.status === DETAIL_ROOT_EVIDENCE_STATUS ? "EXECUTED_WITH_QUALIFIED_DETAIL_ROOT" : "NOT_RUN_NO_QUALIFIED_DETAIL_ROOT",
        no_unique_root_means_field_v3_not_run: rootAnalysis.status !== DETAIL_ROOT_EVIDENCE_STATUS,
        discovered_field_candidate_count: rootAnalysis.status === DETAIL_ROOT_EVIDENCE_STATUS ? Number(rootAnalysis.field_evidence && rootAnalysis.field_evidence.discovered_field_candidate_count || 0) : 0,
        classified_field_candidate_count: rootAnalysis.status === DETAIL_ROOT_EVIDENCE_STATUS ? Number(rootAnalysis.field_evidence && rootAnalysis.field_evidence.classified_field_candidate_count || 0) : 0,
        assigned_unique_field_count: rootAnalysis.status === DETAIL_ROOT_EVIDENCE_STATUS ? Number(rootAnalysis.field_evidence && rootAnalysis.field_evidence.assigned_unique_field_count || 0) : 0,
        text_exported: false,
      },
      evidence_request: {
        status: "NOT_REQUIRED_EVIDENCE_ALREADY_CAPTURED",
        blocked_at: "",
        required_evidence: "NONE",
        user_action: "NONE",
        expected_artifact: "dom_calibration_report.v5_with_paired_overlay_probe",
        one_capture_sufficient: true,
        what_will_be_decided_afterward: "ONE_MANUAL_RETEST_AFTER_CANDIDATE_CONVERGENCE_FIX",
        text_exported: false,
      },
      privacy_flags: {
        raw_text_exported: false,
        selector_exported: false,
        class_exported: false,
        xpath_exported: false,
        coordinate_exported: false,
        computed_style_exported: false,
        candidate_identifier_exported: false,
        session_correlation_exported: false,
      },
      latest_scan_counted: false,
      paired_diagnostic_evidence_obtained: true,
      real_selector_frozen: false,
    };
    report.calibration_context = {
      ...(report.calibration_context || {}),
      scanner_version: SCANNER_VERSION,
      paired_overlay_probe_version: PAIRED_OVERLAY_PROBE_VERSION,
      paired_region_convergence_version: PAIRED_REGION_CONVERGENCE_VERSION,
      paired_candidate_ledger_version: PAIRED_CANDIDATE_LEDGER_VERSION,
      detail_root_prequalification_hint_version: DETAIL_ROOT_PREQUALIFICATION_HINT_VERSION,
      card_exclusion_gate: CARD_EXCLUSION_GATE_VERSION,
      detail_structural_detector_trace_version: DETAIL_STRUCTURAL_DETECTOR_TRACE_VERSION,
      paired_probe_latest_scan_counted: false,
      paired_diagnostic_evidence_obtained: true,
    };
    report.candidate_visible_fields_pipeline = candidateVisiblePipeline;
    report.privacy_validation_result = validateReportPrivacy(report);
    return {
      ok: true,
      redacted_report: report,
      candidate_visible_fields: candidateVisibleFields,
      candidate_visible_fields_pipeline: candidateVisiblePipeline,
    };
  }

  function redactedDomStructureBlocked(errorCode, extra = {}) {
    return {
      ok: false,
      error_code: errorCode || "DOM_STRUCTURE_DIAGNOSTIC_FAILED",
      schema_version: DOM_STRUCTURE_DIAGNOSTIC_SCHEMA_VERSION,
      diagnostic_only: true,
      counts_for_evidence: false,
      real_selector_frozen: false,
      ...extra,
    };
  }

  function diagnosticTagEnum(element) {
    const tag = tagName(element).toUpperCase();
    if (["DIV", "SPAN", "BUTTON", "A", "SECTION", "HEADER", "ARTICLE", "UL", "OL", "LI", "P", "H1", "H2", "H3", "H4", "IMG"].includes(tag)) return tag;
    return "OTHER_TAG";
  }

  function diagnosticRoleEnum(element) {
    const role = attrValue(element, "role").toLowerCase();
    if (role === "button") return "BUTTON";
    if (role === "link") return "LINK";
    if (role === "dialog") return "DIALOG";
    if (role === "toolbar") return "TOOLBAR";
    if (role === "tab") return "TAB";
    if (role === "menuitem") return "MENUITEM";
    if (role) return "OTHER_ROLE";
    return "NO_ROLE";
  }

  function diagnosticAriaSignals(element) {
    const signals = [];
    if (attrValue(element, "aria-label")) signals.push("HAS_ARIA_LABEL");
    const expanded = attrValue(element, "aria-expanded").toLowerCase();
    if (expanded === "true") signals.push("ARIA_EXPANDED_TRUE");
    if (expanded === "false") signals.push("ARIA_EXPANDED_FALSE");
    const hidden = attrValue(element, "aria-hidden").toLowerCase();
    if (hidden === "true") signals.push("ARIA_HIDDEN_TRUE");
    if (hidden === "false") signals.push("ARIA_HIDDEN_FALSE");
    const selected = attrValue(element, "aria-selected").toLowerCase();
    if (selected === "true") signals.push("ARIA_SELECTED_TRUE");
    if (selected === "false") signals.push("ARIA_SELECTED_FALSE");
    if (attrValue(element, "aria-current")) signals.push("ARIA_CURRENT_PRESENT");
    if (attrValue(element, "aria-haspopup")) signals.push("ARIA_HASPOPUP_PRESENT");
    return Array.from(new Set(signals)).sort();
  }

  function diagnosticClassSignals(element) {
    const cls = classText(element);
    const signals = [];
    if (/profile|avatar|identity|name|summary|geek|candidate|user/i.test(cls)) signals.push("CLASS_PROFILE_LIKE");
    if (/header|head|title|top/i.test(cls)) signals.push("CLASS_HEADER_LIKE");
    if (/section|block|experience|expect|education|skill/i.test(cls)) signals.push("CLASS_SECTION_LIKE");
    if (/action|operate|operation|toolbar|button|btn|greet|chat|contact|menu|dropdown|close|favorite|collect/i.test(cls)) signals.push("CLASS_ACTION_LIKE");
    if (/content|body|desc|description|intro|advantage|text|copy|detail/i.test(cls)) signals.push("CLASS_CONTENT_LIKE");
    if (/list|item|card|row|cell/i.test(cls)) signals.push("CLASS_LIST_LIKE");
    if (/card|panel|modal|drawer|dialog|popup|overlay/i.test(cls)) signals.push("CLASS_CARD_LIKE");
    return signals.length ? Array.from(new Set(signals)).sort() : ["CLASS_UNKNOWN"];
  }

  function rawClassTokens(element) {
    return String(attrValue(element, "class") || "")
      .split(/\s+/)
      .map((item) => item.trim())
      .filter(Boolean)
      .filter((item, index, list) => list.indexOf(item) === index)
      .slice(0, 16);
  }

  async function diagnosticClassTokenHashes(element, salt) {
    const hashes = [];
    for (const token of rawClassTokens(element)) {
      const digest = await sha256Hex(`${salt}:${token}`);
      hashes.push(`c_${digest.slice(0, 6)}`);
    }
    return hashes;
  }

  function diagnosticInteractiveReason(element) {
    const tag = tagName(element);
    const role = diagnosticRoleEnum(element);
    if (tag === "button") return "TAG_BUTTON";
    if (tag === "a") return "TAG_LINK";
    if (role === "BUTTON") return "ROLE_BUTTON";
    if (role === "LINK") return "ROLE_LINK";
    if (role === "TOOLBAR") return "TOOLBAR_SIGNAL";
    if (role === "MENUITEM") return "ROLE_MENUITEM";
    if (role === "TAB") return "ROLE_TAB";
    if (attrValue(element, "tabindex")) return "FOCUSABLE";
    if (attrValue(element, "aria-haspopup")) return "ARIA_HASPOPUP";
    if (hasClassLike(element, /(?:^|[-_\s])(greet|chat|contact|button|btn|action|operate|operation|toolbar|tool|tools|menu|dropdown|send|primary-cta|call-to-action)(?:$|[-_\s])/i)) return "ACTION_CLASS_SIGNAL";
    let current = element.parentElement;
    while (current) {
      if (isActionControl(current)) return "INTERACTIVE_ANCESTOR";
      current = current.parentElement;
    }
    return "NOT_INTERACTIVE";
  }

  function diagnosticSectionSubtype(text) {
    const kind = candidateVisibleSectionKindFromHeading(text);
    if (kind === "JOB_EXPECTATION") return "JOB_EXPECTATION";
    if (kind === "PERSONAL_DESCRIPTION") return "PERSONAL_DESCRIPTION";
    if (kind === "WORK_EXPERIENCE") return "WORK_EXPERIENCE";
    if (kind === "PROJECT_EXPERIENCE") return "PROJECT_EXPERIENCE";
    if (kind === "EDUCATION_EXPERIENCE") return "EDUCATION_EXPERIENCE";
    if (kind === "SKILLS") return "SKILLS";
    return "";
  }

  function diagnosticTextInfo(element, win) {
    const aggregate = candidateVisibleText(element, 300);
    const direct = candidateDirectText(element, 160);
    const text = direct || aggregate;
    const subtype = diagnosticSectionSubtype(text);
    if (!text) return { text_type_enum: "EMPTY", section_heading_subtype_enum: "" };
    if (candidateVisibleActionTextSignal(text) || candidateVisibleActionRejectReason(element, text)) {
      return { text_type_enum: "ACTION_TEXT", section_heading_subtype_enum: "" };
    }
    if (subtype) return { text_type_enum: "SECTION_HEADING", section_heading_subtype_enum: subtype };
    if (candidateVisiblePairLabel(text)) return { text_type_enum: "LABEL", section_heading_subtype_enum: "" };
    const shape = detailValueShape(text, "");
    if (shape === "AGE_PRESENT_FILTERED") return { text_type_enum: "AGE", section_heading_subtype_enum: "" };
    if (shape === "EDUCATION_ENUM") return { text_type_enum: "EDUCATION", section_heading_subtype_enum: "" };
    if (shape === "EXPERIENCE_RANGE") return { text_type_enum: "WORK_YEARS", section_heading_subtype_enum: "" };
    if (shape === "ACTIVE_STATUS_TEXT" || shape === "STATUS_ENUM_LIKE") return { text_type_enum: "EMPLOYMENT_STATUS", section_heading_subtype_enum: "" };
    if (labelCategoriesFromClass(element).includes("IDENTITY") && shape === "SHORT_TEXT_LIKE") {
      return { text_type_enum: "NAME_LIKE", section_heading_subtype_enum: "" };
    }
    if (shape === "BOUNDED_TEXT_LIKE" || text.length > 40) return { text_type_enum: "TEXT_BLOCK", section_heading_subtype_enum: "" };
    if (shape === "SHORT_TEXT_LIKE" || shape === "SALARY_RANGE_K" || shape === "SALARY_RANGE" || shape === "LOCATION_LIKE") {
      return { text_type_enum: "VALUE", section_heading_subtype_enum: "" };
    }
    if (visibleChildren(element, win).length > 0 && aggregate) return { text_type_enum: "TEXT_BLOCK", section_heading_subtype_enum: "" };
    return { text_type_enum: "UNKNOWN_TEXT_TYPE", section_heading_subtype_enum: "" };
  }

  function diagnosticHeadingGate(textInfo, interactiveReason) {
    if (interactiveReason && interactiveReason !== "NOT_INTERACTIVE") return {
      heading_probe_gate_status: "EXCLUDED_BEFORE_HEADING_PROBE",
      heading_probe_reason_code: interactiveReason,
    };
    if (textInfo.text_type_enum === "SECTION_HEADING") return {
      heading_probe_gate_status: "SECTION_HEADING_CANDIDATE",
      heading_probe_reason_code: "",
    };
    return {
      heading_probe_gate_status: "NOT_HEADING_CANDIDATE",
      heading_probe_reason_code: "",
    };
  }

  function isDiagnosticSectionCandidate(element, nodeInfo) {
    if (!nodeInfo) return false;
    if (nodeInfo.text_type_enum === "SECTION_HEADING") return true;
    if (["SECTION", "ARTICLE", "H1", "H2", "H3", "H4"].includes(nodeInfo.tag_enum)) return true;
    return nodeInfo.class_signal_enums.includes("CLASS_SECTION_LIKE");
  }

  function isDiagnosticIdentityCandidate(element, nodeInfo) {
    if (!nodeInfo) return false;
    if (nodeInfo.text_type_enum === "NAME_LIKE") return true;
    if (nodeInfo.class_signal_enums.includes("CLASS_PROFILE_LIKE") || nodeInfo.class_signal_enums.includes("CLASS_HEADER_LIKE")) return true;
    return labelCategoriesFromClass(element).includes("IDENTITY");
  }

  function nearestDiagnosticAncestorId(element, idByElement, predicate) {
    let current = element;
    while (current) {
      const id = idByElement.get(current);
      if (id && predicate(current)) return id;
      current = current.parentElement;
    }
    return "";
  }

  function validateDomStructureDiagnostic(report) {
    const allowedTopLevel = new Set([
      "schema_version",
      "captured_at",
      "diagnostic_only",
      "counts_for_evidence",
      "real_selector_frozen",
      "capture_scope",
      "authorized_use",
      "prohibited_use",
      "one_shot",
      "privacy",
      "summary",
      "nodes",
    ]);
    const allowedNodeKeys = new Set([
      "node_id",
      "tag_enum",
      "parent_node_id",
      "children_node_ids",
      "sibling_ordinal",
      "depth_from_detail_root",
      "child_count",
      "visible",
      "interactive",
      "interactive_reason_enum",
      "role_enum",
      "aria_signal_enums",
      "text_type_enum",
      "section_heading_subtype_enum",
      "class_signal_enums",
      "class_token_hashes",
      "nearest_detail_root_node_id",
      "nearest_section_candidate_node_id",
      "nearest_identity_zone_candidate_node_id",
      "identity_zone_candidate_signal",
      "section_candidate_signal",
      "heading_probe_gate_status",
      "heading_probe_reason_code",
    ]);
    const topLevelExtras = Object.keys(report || {}).filter((key) => !allowedTopLevel.has(key));
    if (topLevelExtras.length) return { ok: false, error_code: "DIAGNOSTIC_SERIALIZER_NON_ALLOWLIST_KEY" };
    if (!Array.isArray(report.nodes)) return { ok: false, error_code: "DIAGNOSTIC_NODES_NOT_ARRAY" };
    if (report.nodes.length > DOM_STRUCTURE_DIAGNOSTIC_NODE_LIMIT) return { ok: false, error_code: "DIAGNOSTIC_NODE_LIMIT_EXCEEDED" };
    const ids = new Set();
    let rootCount = 0;
    for (const node of report.nodes) {
      const extraKeys = Object.keys(node || {}).filter((key) => !allowedNodeKeys.has(key));
      if (extraKeys.length) return { ok: false, error_code: "DIAGNOSTIC_NODE_NON_ALLOWLIST_KEY" };
      if (!/^n\d{3,}$/.test(String(node.node_id || ""))) return { ok: false, error_code: "DIAGNOSTIC_NODE_ID_INVALID" };
      if (ids.has(node.node_id)) return { ok: false, error_code: "DIAGNOSTIC_NODE_ID_DUPLICATE" };
      ids.add(node.node_id);
      if (!node.parent_node_id) rootCount += 1;
    }
    if (rootCount !== 1) return { ok: false, error_code: "DETAIL_ROOT_NOT_UNIQUE" };
    const byId = new Map(report.nodes.map((node) => [node.node_id, node]));
    for (const node of report.nodes) {
      const children = Array.isArray(node.children_node_ids) ? node.children_node_ids : [];
      if (children.length !== Number(node.child_count || 0)) return { ok: false, error_code: "DIAGNOSTIC_NODE_RELATION_BROKEN" };
      if (node.parent_node_id && !byId.has(node.parent_node_id)) return { ok: false, error_code: "DIAGNOSTIC_NODE_RELATION_BROKEN" };
      if (node.parent_node_id) {
        const parent = byId.get(node.parent_node_id);
        if (!parent || !Array.isArray(parent.children_node_ids) || !parent.children_node_ids.includes(node.node_id)) {
          return { ok: false, error_code: "DIAGNOSTIC_NODE_RELATION_BROKEN" };
        }
      }
      for (const childId of children) {
        const child = byId.get(childId);
        if (!child || child.parent_node_id !== node.node_id) return { ok: false, error_code: "DIAGNOSTIC_NODE_RELATION_BROKEN" };
      }
    }
    return { ok: true };
  }

  async function buildRedactedDomStructureDiagnostic(detailRoot, win, options = {}) {
    if (!detailRoot) return redactedDomStructureBlocked("DETAIL_ROOT_NOT_UNIQUE");
    if (!isVisible(detailRoot, win)) return redactedDomStructureBlocked("DETAIL_ROOT_NOT_VISIBLE");
    const elements = [detailRoot].concat(allElements(detailRoot));
    if (elements.length > DOM_STRUCTURE_DIAGNOSTIC_NODE_LIMIT) return redactedDomStructureBlocked("DIAGNOSTIC_NODE_LIMIT_EXCEEDED", {
      summary: { node_count: elements.length, node_limit: DOM_STRUCTURE_DIAGNOSTIC_NODE_LIMIT },
    });
    const idByElement = new Map();
    elements.forEach((element, index) => idByElement.set(element, `n${String(index + 1).padStart(3, "0")}`));
    const salt = randomHex(16);
    const infoByElement = new Map();
    for (const element of elements) {
      const textInfo = diagnosticTextInfo(element, win);
      const interactiveReason = diagnosticInteractiveReason(element);
      const classSignals = diagnosticClassSignals(element);
      infoByElement.set(element, {
        tag_enum: diagnosticTagEnum(element),
        visible: isVisible(element, win),
        interactive: interactiveReason !== "NOT_INTERACTIVE",
        interactive_reason_enum: interactiveReason,
        role_enum: diagnosticRoleEnum(element),
        aria_signal_enums: diagnosticAriaSignals(element),
        text_type_enum: textInfo.text_type_enum,
        section_heading_subtype_enum: textInfo.section_heading_subtype_enum || "",
        class_signal_enums: classSignals,
        class_token_hashes: await diagnosticClassTokenHashes(element, salt),
      });
    }
    const nodes = elements.map((element) => {
      const id = idByElement.get(element);
      const parentId = element === detailRoot ? "" : (idByElement.get(element.parentElement) || "");
      const scopedChildren = Array.from(element.children || []).filter((child) => idByElement.has(child));
      let depth = 0;
      let current = element;
      while (current && current !== detailRoot) {
        depth += 1;
        current = current.parentElement;
      }
      const siblings = parentId && element.parentElement
        ? Array.from(element.parentElement.children || []).filter((child) => idByElement.has(child))
        : [element];
      const info = infoByElement.get(element);
      const headingGate = diagnosticHeadingGate(info, info.interactive_reason_enum);
      return {
        node_id: id,
        tag_enum: info.tag_enum,
        parent_node_id: parentId,
        children_node_ids: scopedChildren.map((child) => idByElement.get(child)),
        sibling_ordinal: Math.max(1, siblings.indexOf(element) + 1),
        depth_from_detail_root: depth,
        child_count: scopedChildren.length,
        visible: info.visible,
        interactive: info.interactive,
        interactive_reason_enum: info.interactive_reason_enum,
        role_enum: info.role_enum,
        aria_signal_enums: info.aria_signal_enums,
        text_type_enum: info.text_type_enum,
        section_heading_subtype_enum: info.section_heading_subtype_enum,
        class_signal_enums: info.class_signal_enums,
        class_token_hashes: info.class_token_hashes,
        nearest_detail_root_node_id: "n001",
        nearest_section_candidate_node_id: nearestDiagnosticAncestorId(element, idByElement, (candidate) => isDiagnosticSectionCandidate(candidate, infoByElement.get(candidate))),
        nearest_identity_zone_candidate_node_id: nearestDiagnosticAncestorId(element, idByElement, (candidate) => isDiagnosticIdentityCandidate(candidate, infoByElement.get(candidate))),
        identity_zone_candidate_signal: isDiagnosticIdentityCandidate(element, info) ? "IDENTITY_ZONE_CANDIDATE_SIGNAL" : "NO_IDENTITY_ZONE_SIGNAL",
        section_candidate_signal: isDiagnosticSectionCandidate(element, info) ? "SECTION_CANDIDATE_SIGNAL" : "NO_SECTION_SIGNAL",
        ...headingGate,
      };
    });
    const textTypeCounts = {};
    const classSignalCounts = {};
    nodes.forEach((node) => {
      incrementCount(textTypeCounts, node.text_type_enum);
      (node.class_signal_enums || []).forEach((signal) => incrementCount(classSignalCounts, signal));
    });
    const report = {
      schema_version: DOM_STRUCTURE_DIAGNOSTIC_SCHEMA_VERSION,
      captured_at: options.captured_at || nowIso(),
      diagnostic_only: true,
      counts_for_evidence: false,
      real_selector_frozen: false,
      capture_scope: "CURRENT_UNIQUE_QUALIFIED_DETAIL_ROOT_ONLY",
      authorized_use: ["IDENTITY_ZONE_DIAGNOSIS", "SECTION_HEADING_ENTRY_DIAGNOSIS"],
      prohibited_use: ["SELECTOR_FREEZE", "FIELD_CLOSURE_PROOF", "M2B_AUTHORIZATION", "AUTOMATIC_SCREENING", "REAL_GREETING"],
      one_shot: {
        schema_authorization: "v1",
        consumed_after_export: true,
      },
      privacy: {
        raw_text_exported: false,
        raw_class_exported: false,
        selector_exported: false,
        dom_path_exported: false,
        coordinates_exported: false,
        attribute_values_exported: false,
        class_hash_salt_exported: false,
      },
      summary: {
        node_count: nodes.length,
        visible_node_count: nodes.filter((node) => node.visible === true).length,
        interactive_node_count: nodes.filter((node) => node.interactive === true).length,
        text_type_counts: textTypeCounts,
        class_signal_counts: classSignalCounts,
        identity_zone_candidate_relation_count: nodes.filter((node) => node.identity_zone_candidate_signal === "IDENTITY_ZONE_CANDIDATE_SIGNAL").length,
        section_candidate_relation_count: nodes.filter((node) => node.section_candidate_signal === "SECTION_CANDIDATE_SIGNAL").length,
      },
      nodes,
    };
    const validation = validateDomStructureDiagnostic(report);
    if (!validation.ok) return redactedDomStructureBlocked(validation.error_code || "DOM_STRUCTURE_DIAGNOSTIC_INVALID");
    return { ok: true, data: report };
  }

  async function captureRedactedDomStructureDiagnostic(documentRef, win, options = {}) {
    const frameDocs = accessibleDocuments(documentRef);
    const allDocs = frameDocs.map((frame) => frame.document);
    const analyses = frameDocs.map((frame) => selectDetailRootAnalysis(frame.document, win, frame.index, allDocs, {
      empty_reason_code: "candidate_detail_not_observed",
    }));
    const valid = analyses.filter((analysis) => analysis.status === DETAIL_ROOT_EVIDENCE_STATUS && analysis.root);
    if (valid.length !== 1) return redactedDomStructureBlocked("DETAIL_ROOT_NOT_UNIQUE", {
      detail_root_statuses: analyses.map((analysis) => analysis.status || "UNKNOWN").slice(0, 8),
    });
    return buildRedactedDomStructureDiagnostic(valid[0].root, win, options);
  }

  function redactedDomStructureBlockedV2(errorCode, extra = {}) {
    return {
      ok: false,
      error_code: errorCode || "V2_EXPANDED_SCOPE_NOT_FOUND",
      schema_version: DOM_STRUCTURE_DIAGNOSTIC_V2_SCHEMA_VERSION,
      diagnostic_only: true,
      counts_for_evidence: false,
      real_selector_frozen: false,
      ...extra,
    };
  }

  function diagnosticV2DirectTextFragments(element) {
    const direct = candidateDirectText(element, 160);
    return direct ? [direct] : [];
  }

  function diagnosticV2TextTypeForFragment(text, element) {
    const value = safeString(text, 160);
    if (!value) return { text_type_enum: "EMPTY", section_heading_subtype_enum: "" };
    const subtype = diagnosticSectionSubtype(value);
    if (candidateVisibleActionTextSignal(value) || candidateVisibleActionRejectReason(element, value)) {
      return { text_type_enum: "ACTION_TEXT", section_heading_subtype_enum: "" };
    }
    if (subtype) return { text_type_enum: "SECTION_HEADING", section_heading_subtype_enum: subtype };
    const shape = detailValueShape(value, "");
    if (shape === "AGE_PRESENT_FILTERED") return { text_type_enum: "AGE", section_heading_subtype_enum: "" };
    if (shape === "EDUCATION_ENUM") return { text_type_enum: "EDUCATION", section_heading_subtype_enum: "" };
    if (shape === "EXPERIENCE_RANGE") return { text_type_enum: "WORK_YEARS", section_heading_subtype_enum: "" };
    if (shape === "ACTIVE_STATUS_TEXT" || shape === "STATUS_ENUM_LIKE") return { text_type_enum: "EMPLOYMENT_STATUS", section_heading_subtype_enum: "" };
    if (labelCategoriesFromClass(element).includes("IDENTITY") && shape === "SHORT_TEXT_LIKE") {
      return { text_type_enum: "NAME_LIKE", section_heading_subtype_enum: "" };
    }
    if (candidateVisiblePairLabel(value)) return { text_type_enum: "LABEL", section_heading_subtype_enum: "" };
    if (shape === "BOUNDED_TEXT_LIKE" || value.length > 40) return { text_type_enum: "TEXT_BLOCK", section_heading_subtype_enum: "" };
    if (shape === "SHORT_TEXT_LIKE" || shape === "SALARY_RANGE_K" || shape === "SALARY_RANGE" || shape === "LOCATION_LIKE") {
      return { text_type_enum: "VALUE", section_heading_subtype_enum: "" };
    }
    return { text_type_enum: "UNKNOWN_TEXT_TYPE", section_heading_subtype_enum: "" };
  }

  function diagnosticV2DirectTextInfo(element) {
    const fragments = diagnosticV2DirectTextFragments(element);
    if (!fragments.length) {
      return {
        direct_text_fragment_count: 0,
        direct_text_type_enums: ["EMPTY"],
        direct_section_heading_subtype_enums: [],
      };
    }
    const classified = fragments.map((fragment) => diagnosticV2TextTypeForFragment(fragment, element));
    return {
      direct_text_fragment_count: fragments.length,
      direct_text_type_enums: Array.from(new Set(classified.map((item) => item.text_type_enum || "UNKNOWN_TEXT_TYPE"))).sort(),
      direct_section_heading_subtype_enums: Array.from(new Set(classified.map((item) => item.section_heading_subtype_enum).filter(Boolean))).sort(),
    };
  }

  function diagnosticV2CountDirectInfo(elements, infoByElement) {
    const textCounts = {};
    const subtypeCounts = {};
    elements.forEach((element) => {
      const info = infoByElement.get(element) || diagnosticV2DirectTextInfo(element);
      (info.direct_text_type_enums || []).forEach((type) => incrementCount(textCounts, type));
      (info.direct_section_heading_subtype_enums || []).forEach((subtype) => incrementCount(subtypeCounts, subtype));
    });
    return { textCounts, subtypeCounts };
  }

  function diagnosticV2ElementSet(scopeRoot) {
    return [scopeRoot].concat(allElements(scopeRoot));
  }

  function diagnosticV2Descendants(element, scopedElements) {
    return scopedElements.filter((candidate) => candidate !== element && element.contains(candidate));
  }

  function diagnosticV2ScopeRejectReason(element) {
    const role = attrValue(element, "role").toLowerCase();
    const cls = classText(element);
    if (role === "navigation" || role === "menu" || /(?:^|[\s_-])(app|page|layout|document|viewport|nav|navbar|menu|sidebar)(?:$|[\s_-])/i.test(cls)) {
      return "V2_SCOPE_APP_SHELL_REJECTED";
    }
    if (/candidate-list|geek-list|recommend-list|chat|conversation|message-list|im-list/i.test(cls)) {
      return "V2_SCOPE_UNRELATED_REGION_REJECTED";
    }
    return "";
  }

  function diagnosticV2IdentityClusterCandidates(scopeRoot, win, infoByElement) {
    const scopedElements = diagnosticV2ElementSet(scopeRoot).filter((element) => isVisible(element, win));
    return scopedElements.map((element) => {
      const descendants = [element].concat(diagnosticV2Descendants(element, scopedElements));
      const safeTextElements = descendants.filter((item) => {
        if (!isVisible(item, win)) return false;
        const direct = candidateDirectText(item, 80);
        return !candidateVisibleActionRejectReason(item, direct);
      });
      const typeSet = new Set();
      safeTextElements.forEach((item) => {
        const info = infoByElement.get(item) || diagnosticV2DirectTextInfo(item);
        (info.direct_text_type_enums || []).forEach((type) => typeSet.add(type));
      });
      const nodeCount = descendants.length;
      const hasAge = typeSet.has("AGE");
      const hasEducationOrYears = typeSet.has("EDUCATION") || typeSet.has("WORK_YEARS");
      const qualified = hasAge
        && hasEducationOrYears
        && nodeCount <= 48
        && isVisible(element, win)
        && !candidateVisibleActionRejectReason(element, candidateDirectText(element, 80));
      return {
        element,
        members: safeTextElements.filter((item) => {
          const info = infoByElement.get(item) || diagnosticV2DirectTextInfo(item);
          return (info.direct_text_type_enums || []).some((type) => ["NAME_LIKE", "AGE", "EDUCATION", "WORK_YEARS", "EMPLOYMENT_STATUS"].includes(type));
        }),
        qualified,
        nodeCount,
      };
    }).filter((candidate) => candidate.members.length > 0)
      .sort((left, right) => left.nodeCount - right.nodeCount);
  }

  function diagnosticV2ScopeStats(scopeRoot, v1SelectedRoot, win) {
    const scopedElements = diagnosticV2ElementSet(scopeRoot);
    const infoByElement = new Map(scopedElements.map((element) => [element, diagnosticV2DirectTextInfo(element)]));
    const identityCandidates = diagnosticV2IdentityClusterCandidates(scopeRoot, win, infoByElement);
    const qualifiedIdentity = identityCandidates.filter((candidate) => candidate.qualified);
    const counts = diagnosticV2CountDirectInfo(scopedElements, infoByElement);
    const formalSubtypes = sortedObjectKeys(counts.subtypeCounts).filter((subtype) => subtype !== "OTHER_SECTION_HEADING");
    return {
      scopedElements,
      infoByElement,
      identity_cluster_candidate_count: identityCandidates.length,
      identity_cluster_qualified_count: qualifiedIdentity.length,
      identity_clusters: qualifiedIdentity,
      recognized_formal_section_subtypes: formalSubtypes,
      recognized_formal_section_subtype_count: formalSubtypes.length,
      contains_v1_selected_root: scopeRoot === v1SelectedRoot || scopeRoot.contains(v1SelectedRoot),
      experience_overview_branch_count: v1SelectedRoot && scopeRoot.contains(v1SelectedRoot) ? 1 : 0,
    };
  }

  function diagnosticV2ResolveScope(v1SelectedRoot, win) {
    if (!v1SelectedRoot) {
      return {
        ok: false,
        error_code: "DETAIL_ROOT_NOT_UNIQUE",
        scope_resolution: {
          ancestor_levels_examined: 0,
          qualified_scope_candidate_count: 0,
          selected_ancestor_distance_from_v1_root: 0,
          selected_scope_node_id: "",
          v1_selected_root_node_id: "",
          contains_v1_selected_root: false,
          identity_cluster_candidate_count: 0,
          identity_cluster_qualified_count: 0,
          recognized_formal_section_subtypes: [],
          recognized_formal_section_subtype_count: 0,
          experience_overview_branch_count: 0,
          app_shell_rejected_count: 0,
          unrelated_region_rejected_count: 0,
          scope_status: "FAILED",
          scope_reason_code: "DETAIL_ROOT_NOT_UNIQUE",
        },
      };
    }
    let current = v1SelectedRoot.parentElement;
    let distance = 1;
    let ancestorLevelsExamined = 0;
    let qualifiedScopeCandidateCount = 0;
    let appShellRejectedCount = 0;
    let unrelatedRegionRejectedCount = 0;
    let lastStats = null;
    while (current && distance <= DOM_STRUCTURE_DIAGNOSTIC_V2_ANCESTOR_LIMIT) {
      ancestorLevelsExamined += 1;
      if (["html", "body"].includes(tagName(current)) || tagName(current) === "#document") break;
      const rejectReason = diagnosticV2ScopeRejectReason(current);
      if (rejectReason === "V2_SCOPE_APP_SHELL_REJECTED") appShellRejectedCount += 1;
      if (rejectReason === "V2_SCOPE_UNRELATED_REGION_REJECTED") unrelatedRegionRejectedCount += 1;
      if (rejectReason) {
        return {
          ok: false,
          error_code: rejectReason,
          scope_resolution: {
            ancestor_levels_examined: ancestorLevelsExamined,
            qualified_scope_candidate_count: qualifiedScopeCandidateCount,
            selected_ancestor_distance_from_v1_root: 0,
            selected_scope_node_id: "",
            v1_selected_root_node_id: "",
            contains_v1_selected_root: false,
            identity_cluster_candidate_count: lastStats ? lastStats.identity_cluster_candidate_count : 0,
            identity_cluster_qualified_count: lastStats ? lastStats.identity_cluster_qualified_count : 0,
            recognized_formal_section_subtypes: lastStats ? lastStats.recognized_formal_section_subtypes : [],
            recognized_formal_section_subtype_count: lastStats ? lastStats.recognized_formal_section_subtype_count : 0,
            experience_overview_branch_count: lastStats ? lastStats.experience_overview_branch_count : 0,
            app_shell_rejected_count: appShellRejectedCount,
            unrelated_region_rejected_count: unrelatedRegionRejectedCount,
            scope_status: "FAILED",
            scope_reason_code: rejectReason,
          },
        };
      }
      if (!isVisible(current, win)) {
        current = current.parentElement;
        distance += 1;
        continue;
      }
      const nodeCount = 1 + allElements(current).length;
      if (nodeCount > DOM_STRUCTURE_DIAGNOSTIC_V2_NODE_LIMIT) {
        return {
          ok: false,
          error_code: "V2_DIAGNOSTIC_NODE_LIMIT_EXCEEDED",
          scope_resolution: {
            ancestor_levels_examined: ancestorLevelsExamined,
            qualified_scope_candidate_count: qualifiedScopeCandidateCount,
            selected_ancestor_distance_from_v1_root: 0,
            selected_scope_node_id: "",
            v1_selected_root_node_id: "",
            contains_v1_selected_root: current.contains(v1SelectedRoot),
            identity_cluster_candidate_count: 0,
            identity_cluster_qualified_count: 0,
            recognized_formal_section_subtypes: [],
            recognized_formal_section_subtype_count: 0,
            experience_overview_branch_count: 0,
            app_shell_rejected_count: appShellRejectedCount,
            unrelated_region_rejected_count: unrelatedRegionRejectedCount,
            scope_status: "FAILED",
            scope_reason_code: "V2_DIAGNOSTIC_NODE_LIMIT_EXCEEDED",
          },
        };
      }
      const stats = diagnosticV2ScopeStats(current, v1SelectedRoot, win);
      lastStats = stats;
      const qualified = stats.contains_v1_selected_root === true
        && stats.identity_cluster_qualified_count >= 1
        && stats.recognized_formal_section_subtype_count >= 2;
      if (qualified) {
        qualifiedScopeCandidateCount += 1;
        return {
          ok: true,
          scopeRoot: current,
          stats,
          selectedDistance: distance,
          scope_resolution: {
            ancestor_levels_examined: ancestorLevelsExamined,
            qualified_scope_candidate_count: qualifiedScopeCandidateCount,
            selected_ancestor_distance_from_v1_root: distance,
            selected_scope_node_id: "",
            v1_selected_root_node_id: "",
            contains_v1_selected_root: true,
            identity_cluster_candidate_count: stats.identity_cluster_candidate_count,
            identity_cluster_qualified_count: stats.identity_cluster_qualified_count,
            recognized_formal_section_subtypes: stats.recognized_formal_section_subtypes,
            recognized_formal_section_subtype_count: stats.recognized_formal_section_subtype_count,
            experience_overview_branch_count: stats.experience_overview_branch_count,
            app_shell_rejected_count: appShellRejectedCount,
            unrelated_region_rejected_count: unrelatedRegionRejectedCount,
            scope_status: "QUALIFIED",
            scope_reason_code: "",
          },
        };
      }
      current = current.parentElement;
      distance += 1;
    }
    return {
      ok: false,
      error_code: "V2_EXPANDED_SCOPE_NOT_FOUND",
      scope_resolution: {
        ancestor_levels_examined: ancestorLevelsExamined,
        qualified_scope_candidate_count: qualifiedScopeCandidateCount,
        selected_ancestor_distance_from_v1_root: 0,
        selected_scope_node_id: "",
        v1_selected_root_node_id: "",
        contains_v1_selected_root: false,
        identity_cluster_candidate_count: lastStats ? lastStats.identity_cluster_candidate_count : 0,
        identity_cluster_qualified_count: lastStats ? lastStats.identity_cluster_qualified_count : 0,
        recognized_formal_section_subtypes: lastStats ? lastStats.recognized_formal_section_subtypes : [],
        recognized_formal_section_subtype_count: lastStats ? lastStats.recognized_formal_section_subtype_count : 0,
        experience_overview_branch_count: lastStats ? lastStats.experience_overview_branch_count : 0,
        app_shell_rejected_count: appShellRejectedCount,
        unrelated_region_rejected_count: unrelatedRegionRejectedCount,
        scope_status: "FAILED",
        scope_reason_code: "V2_EXPANDED_SCOPE_NOT_FOUND",
      },
    };
  }

  function diagnosticV2RelationshipEnums(element, context) {
    const relations = new Set();
    const { scopeRoot, v1SelectedRoot, identityRootSet, identityMemberSet, formalHeadingSet } = context;
    if (element === scopeRoot) relations.add("V2_SCOPE_ROOT");
    if (element !== v1SelectedRoot && element.contains(v1SelectedRoot)) relations.add("ANCESTOR_OF_V1_SELECTED_ROOT");
    if (element === v1SelectedRoot) relations.add("V1_SELECTED_ROOT");
    if (element === v1SelectedRoot || (v1SelectedRoot && v1SelectedRoot.contains(element))) relations.add("EXPERIENCE_OVERVIEW_BRANCH");
    if (identityRootSet.has(element)) relations.add("IDENTITY_CLUSTER_ROOT");
    if (identityMemberSet.has(element)) relations.add("IDENTITY_CLUSTER_MEMBER");
    if (formalHeadingSet.has(element)) relations.add("FORMAL_SECTION_HEADING");
    if (!formalHeadingSet.has(element) && diagnosticV2Descendants(element, context.elements).some((child) => formalHeadingSet.has(child))) relations.add("FORMAL_SECTION_CONTENT");
    const interactiveReason = diagnosticInteractiveReason(element);
    if (interactiveReason !== "NOT_INTERACTIVE") relations.add("ACTION_BRANCH");
    if (!relations.size) relations.add("UNCLASSIFIED_BRANCH");
    return Array.from(relations).sort();
  }

  function validateDomStructureDiagnosticV2(report) {
    const allowedTopLevel = new Set([
      "schema_version",
      "captured_at",
      "diagnostic_only",
      "counts_for_evidence",
      "real_selector_frozen",
      "capture_scope",
      "v1_selected_root_included",
      "scope_resolution",
      "privacy",
      "summary",
      "diagnostic_markers",
      "one_shot",
      "nodes",
    ]);
    const allowedScopeKeys = new Set([
      "ancestor_levels_examined",
      "qualified_scope_candidate_count",
      "selected_ancestor_distance_from_v1_root",
      "selected_scope_node_id",
      "v1_selected_root_node_id",
      "contains_v1_selected_root",
      "identity_cluster_candidate_count",
      "identity_cluster_qualified_count",
      "recognized_formal_section_subtypes",
      "recognized_formal_section_subtype_count",
      "experience_overview_branch_count",
      "app_shell_rejected_count",
      "unrelated_region_rejected_count",
      "scope_status",
      "scope_reason_code",
    ]);
    const allowedNodeKeys = new Set([
      "node_id",
      "tag_enum",
      "parent_node_id",
      "children_node_ids",
      "sibling_ordinal",
      "depth_from_v2_scope_root",
      "child_count",
      "visible",
      "interactive",
      "interactive_reason_enum",
      "role_enum",
      "aria_signal_enums",
      "class_signal_enums",
      "class_token_hashes",
      "direct_text_fragment_count",
      "direct_text_type_enums",
      "direct_section_heading_subtype_enums",
      "descendant_text_type_counts",
      "descendant_formal_section_subtype_counts",
      "relationship_enums",
    ]);
    const allowedTextTypes = new Set(["NAME_LIKE", "AGE", "EDUCATION", "WORK_YEARS", "EMPLOYMENT_STATUS", "SECTION_HEADING", "LABEL", "VALUE", "ACTION_TEXT", "TEXT_BLOCK", "EMPTY", "UNKNOWN_TEXT_TYPE"]);
    const allowedSectionSubtypes = new Set(["JOB_EXPECTATION", "PERSONAL_DESCRIPTION", "WORK_EXPERIENCE", "PROJECT_EXPERIENCE", "EDUCATION_EXPERIENCE", "SKILLS", "OTHER_SECTION_HEADING"]);
    const allowedRelations = new Set(["V2_SCOPE_ROOT", "ANCESTOR_OF_V1_SELECTED_ROOT", "V1_SELECTED_ROOT", "IDENTITY_CLUSTER_ROOT", "IDENTITY_CLUSTER_MEMBER", "FORMAL_SECTION_HEADING", "FORMAL_SECTION_CONTENT", "EXPERIENCE_OVERVIEW_BRANCH", "ACTION_BRANCH", "UNCLASSIFIED_BRANCH"]);
    const topLevelExtras = Object.keys(report || {}).filter((key) => !allowedTopLevel.has(key));
    if (topLevelExtras.length) return { ok: false, error_code: "V2_DIAGNOSTIC_SERIALIZER_NON_ALLOWLIST_KEY" };
    const scopeExtras = Object.keys((report && report.scope_resolution) || {}).filter((key) => !allowedScopeKeys.has(key));
    if (scopeExtras.length) return { ok: false, error_code: "V2_SCOPE_RESOLUTION_NON_ALLOWLIST_KEY" };
    if (!Array.isArray(report.nodes)) return { ok: false, error_code: "V2_DIAGNOSTIC_NODES_NOT_ARRAY" };
    if (report.nodes.length > DOM_STRUCTURE_DIAGNOSTIC_V2_NODE_LIMIT) return { ok: false, error_code: "V2_DIAGNOSTIC_NODE_LIMIT_EXCEEDED" };
    if (report.schema_version !== DOM_STRUCTURE_DIAGNOSTIC_V2_SCHEMA_VERSION) return { ok: false, error_code: "V2_DIAGNOSTIC_SCHEMA_INVALID" };
    if (report.diagnostic_only !== true || report.counts_for_evidence !== false || report.real_selector_frozen !== false) {
      return { ok: false, error_code: "V2_DIAGNOSTIC_AUTHORIZATION_FLAGS_INVALID" };
    }
    const ids = new Set();
    let rootCount = 0;
    let v2RootRelationCount = 0;
    let v1RootRelationCount = 0;
    for (const node of report.nodes) {
      let invalidCode = "";
      const extraKeys = Object.keys(node || {}).filter((key) => !allowedNodeKeys.has(key));
      if (extraKeys.length) return { ok: false, error_code: "V2_DIAGNOSTIC_NODE_NON_ALLOWLIST_KEY" };
      if (!/^n\d{3,}$/.test(String(node.node_id || ""))) return { ok: false, error_code: "V2_DIAGNOSTIC_NODE_ID_INVALID" };
      if (ids.has(node.node_id)) return { ok: false, error_code: "V2_DIAGNOSTIC_NODE_ID_DUPLICATE" };
      ids.add(node.node_id);
      if (!node.parent_node_id) rootCount += 1;
      (node.direct_text_type_enums || []).forEach((item) => {
        if (!allowedTextTypes.has(item)) invalidCode = "V2_DIAGNOSTIC_TEXT_ENUM_INVALID";
      });
      (node.direct_section_heading_subtype_enums || []).forEach((item) => {
        if (!allowedSectionSubtypes.has(item)) invalidCode = "V2_DIAGNOSTIC_SECTION_ENUM_INVALID";
      });
      Object.keys(node.descendant_text_type_counts || {}).forEach((item) => {
        if (!allowedTextTypes.has(item)) invalidCode = "V2_DIAGNOSTIC_TEXT_ENUM_INVALID";
      });
      Object.keys(node.descendant_formal_section_subtype_counts || {}).forEach((item) => {
        if (!allowedSectionSubtypes.has(item)) invalidCode = "V2_DIAGNOSTIC_SECTION_ENUM_INVALID";
      });
      (node.relationship_enums || []).forEach((item) => {
        if (!allowedRelations.has(item)) invalidCode = "V2_DIAGNOSTIC_RELATION_ENUM_INVALID";
      });
      if (invalidCode) return { ok: false, error_code: invalidCode };
      if ((node.relationship_enums || []).includes("V2_SCOPE_ROOT")) v2RootRelationCount += 1;
      if ((node.relationship_enums || []).includes("V1_SELECTED_ROOT")) v1RootRelationCount += 1;
    }
    if (rootCount !== 1 || v2RootRelationCount !== 1 || v1RootRelationCount !== 1) return { ok: false, error_code: "V2_DIAGNOSTIC_ROOT_RELATION_INVALID" };
    const byId = new Map(report.nodes.map((node) => [node.node_id, node]));
    for (const node of report.nodes) {
      const children = Array.isArray(node.children_node_ids) ? node.children_node_ids : [];
      if (children.length !== Number(node.child_count || 0)) return { ok: false, error_code: "V2_DIAGNOSTIC_NODE_RELATION_BROKEN" };
      if (node.parent_node_id && !byId.has(node.parent_node_id)) return { ok: false, error_code: "V2_DIAGNOSTIC_NODE_RELATION_BROKEN" };
      if (node.parent_node_id) {
        const parent = byId.get(node.parent_node_id);
        if (!parent || !Array.isArray(parent.children_node_ids) || !parent.children_node_ids.includes(node.node_id)) {
          return { ok: false, error_code: "V2_DIAGNOSTIC_NODE_RELATION_BROKEN" };
        }
      }
      for (const childId of children) {
        const child = byId.get(childId);
        if (!child || child.parent_node_id !== node.node_id) return { ok: false, error_code: "V2_DIAGNOSTIC_NODE_RELATION_BROKEN" };
      }
    }
    const privacy = validateReportPrivacy(report);
    if (!privacy.ok) return { ok: false, error_code: "V2_DIAGNOSTIC_PRIVACY_INVALID" };
    return { ok: true };
  }

  async function buildExpandedRedactedDomStructureDiagnosticV2(v1SelectedRoot, win, options = {}) {
    const resolved = diagnosticV2ResolveScope(v1SelectedRoot, win);
    if (!resolved.ok) {
      return redactedDomStructureBlockedV2(resolved.error_code, {
        scope_resolution: resolved.scope_resolution,
      });
    }
    const scopeRoot = resolved.scopeRoot;
    const elements = resolved.stats.scopedElements;
    if (elements.length > DOM_STRUCTURE_DIAGNOSTIC_V2_NODE_LIMIT) {
      return redactedDomStructureBlockedV2("V2_DIAGNOSTIC_NODE_LIMIT_EXCEEDED", {
        scope_resolution: {
          ...resolved.scope_resolution,
          scope_status: "FAILED",
          scope_reason_code: "V2_DIAGNOSTIC_NODE_LIMIT_EXCEEDED",
        },
      });
    }
    const idByElement = new Map();
    elements.forEach((element, index) => idByElement.set(element, `n${String(index + 1).padStart(3, "0")}`));
    const salt = randomHex(16);
    const infoByElement = resolved.stats.infoByElement;
    const identityRootSet = new Set(resolved.stats.identity_clusters.map((cluster) => cluster.element));
    const identityMemberSet = new Set(resolved.stats.identity_clusters.flatMap((cluster) => cluster.members));
    const formalHeadingSet = new Set(elements.filter((element) => {
      const info = infoByElement.get(element) || diagnosticV2DirectTextInfo(element);
      return (info.direct_section_heading_subtype_enums || []).length > 0;
    }));
    const classInfoByElement = new Map();
    for (const element of elements) {
      classInfoByElement.set(element, {
        class_signal_enums: diagnosticClassSignals(element),
        class_token_hashes: await diagnosticClassTokenHashes(element, salt),
      });
    }
    const nodes = elements.map((element) => {
      const id = idByElement.get(element);
      const parentId = element === scopeRoot ? "" : (idByElement.get(element.parentElement) || "");
      const scopedChildren = Array.from(element.children || []).filter((child) => idByElement.has(child));
      let depth = 0;
      let current = element;
      while (current && current !== scopeRoot) {
        depth += 1;
        current = current.parentElement;
      }
      const siblings = parentId && element.parentElement
        ? Array.from(element.parentElement.children || []).filter((child) => idByElement.has(child))
        : [element];
      const info = infoByElement.get(element) || diagnosticV2DirectTextInfo(element);
      const descendantCounts = diagnosticV2CountDirectInfo(diagnosticV2Descendants(element, elements), infoByElement);
      const interactiveReason = diagnosticInteractiveReason(element);
      const classInfo = classInfoByElement.get(element);
      return {
        node_id: id,
        tag_enum: diagnosticTagEnum(element),
        parent_node_id: parentId,
        children_node_ids: scopedChildren.map((child) => idByElement.get(child)),
        sibling_ordinal: Math.max(1, siblings.indexOf(element) + 1),
        depth_from_v2_scope_root: depth,
        child_count: scopedChildren.length,
        visible: isVisible(element, win),
        interactive: interactiveReason !== "NOT_INTERACTIVE",
        interactive_reason_enum: interactiveReason,
        role_enum: diagnosticRoleEnum(element),
        aria_signal_enums: diagnosticAriaSignals(element),
        class_signal_enums: classInfo.class_signal_enums,
        class_token_hashes: classInfo.class_token_hashes,
        direct_text_fragment_count: info.direct_text_fragment_count,
        direct_text_type_enums: info.direct_text_type_enums,
        direct_section_heading_subtype_enums: info.direct_section_heading_subtype_enums,
        descendant_text_type_counts: descendantCounts.textCounts,
        descendant_formal_section_subtype_counts: descendantCounts.subtypeCounts,
        relationship_enums: diagnosticV2RelationshipEnums(element, {
          scopeRoot,
          v1SelectedRoot,
          identityRootSet,
          identityMemberSet,
          formalHeadingSet,
          elements,
        }),
      };
    });
    const summaryTextCounts = {};
    const summarySectionCounts = {};
    nodes.forEach((node) => {
      (node.direct_text_type_enums || []).forEach((type) => incrementCount(summaryTextCounts, type));
      (node.direct_section_heading_subtype_enums || []).forEach((subtype) => incrementCount(summarySectionCounts, subtype));
    });
    const scopeResolution = {
      ...resolved.scope_resolution,
      selected_scope_node_id: idByElement.get(scopeRoot) || "",
      v1_selected_root_node_id: idByElement.get(v1SelectedRoot) || "",
      contains_v1_selected_root: scopeRoot.contains(v1SelectedRoot),
    };
    const report = {
      schema_version: DOM_STRUCTURE_DIAGNOSTIC_V2_SCHEMA_VERSION,
      captured_at: options.captured_at || nowIso(),
      diagnostic_only: true,
      counts_for_evidence: false,
      real_selector_frozen: false,
      capture_scope: "MINIMAL_COMMON_ANCESTOR_OF_IDENTITY_DETAIL_AND_V1_ROOT",
      v1_selected_root_included: scopeRoot.contains(v1SelectedRoot),
      scope_resolution: scopeResolution,
      privacy: {
        raw_text_exported: false,
        raw_class_exported: false,
        selector_exported: false,
        dom_path_exported: false,
        coordinates_exported: false,
        attribute_values_exported: false,
        class_hash_salt_exported: false,
        link_or_media_url_exported: false,
        platform_identifier_exported: false,
        extension_persistence_exported: false,
      },
      summary: {
        node_count: nodes.length,
        node_limit: DOM_STRUCTURE_DIAGNOSTIC_V2_NODE_LIMIT,
        visible_node_count: nodes.filter((node) => node.visible === true).length,
        interactive_node_count: nodes.filter((node) => node.interactive === true).length,
        direct_text_type_counts: summaryTextCounts,
        formal_section_subtype_counts: summarySectionCounts,
        identity_cluster_qualified_count: resolved.stats.identity_cluster_qualified_count,
        experience_overview_branch_count: resolved.stats.experience_overview_branch_count,
      },
      diagnostic_markers: [
        "DIAGNOSTIC_ONLY_NOT_SELECTOR_EVIDENCE",
        "V2_SCOPE_NOT_AUTHORITATIVE_DETAIL_ROOT",
      ],
      one_shot: {
        schema_authorization: "v2",
        consumed_after_export: true,
        independent_from_v1: true,
      },
      nodes,
    };
    const validation = validateDomStructureDiagnosticV2(report);
    if (!validation.ok) return redactedDomStructureBlockedV2(validation.error_code || "V2_DOM_STRUCTURE_DIAGNOSTIC_INVALID");
    return { ok: true, data: report };
  }

  async function captureRedactedDomStructureDiagnosticV2(documentRef, win, options = {}) {
    const frameDocs = accessibleDocuments(documentRef);
    const allDocs = frameDocs.map((frame) => frame.document);
    const analyses = frameDocs.map((frame) => selectDetailRootAnalysis(frame.document, win, frame.index, allDocs, {
      empty_reason_code: "candidate_detail_not_observed",
    }));
    const valid = analyses.filter((analysis) => analysis.status === DETAIL_ROOT_EVIDENCE_STATUS && analysis.root);
    if (valid.length !== 1) return redactedDomStructureBlockedV2("DETAIL_ROOT_NOT_UNIQUE", {
      detail_root_statuses: analyses.map((analysis) => analysis.status || "UNKNOWN").slice(0, 8),
    });
    return buildExpandedRedactedDomStructureDiagnosticV2(valid[0].root, win, options);
  }

  function likelyDetailRegion(documentRef, win) {
    return selectDetailRootAnalysis(documentRef, win, 0, [documentRef]).status === DETAIL_ROOT_EVIDENCE_STATUS;
  }

  function analyzeFrame(documentRef, win, frameIndex, allDocuments) {
    const structuralRejections = collectStructuralRejections(documentRef, win, frameIndex);
    const boundary = selectCardBoundaryFamily(documentRef, win, frameIndex);
    const detailRootAnalysis = selectDetailRootAnalysis(documentRef, win, frameIndex, allDocuments, {
      list_context: listContextFromBoundary(boundary),
    });
    const family = boundary.family;
    const acceptedElements = family ? family.instances.slice(0, BOUNDARY_THRESHOLDS.max_cards) : [];
    const cards = acceptedElements.map((element) => {
      const siblingInfo = homogenousSiblingInfo(element, win);
      const selector = selectorEvidence(element, "candidate_card_boundary", "relative_node", {
        frame_index: frameIndex,
        frame_document: documentRef,
        card_element: element,
        all_documents: allDocuments,
      });
      const controls = visibleGreetingControls(element, win).slice(0, 1).map((control) => ({
        selector: selectorEvidence(control, "greeting_control", "relative_to_card", {
          frame_index: frameIndex,
          frame_document: documentRef,
          card_element: element,
          all_documents: allDocuments,
        }),
        visible: isVisible(control, win),
        disabled: isDisabled(control),
        frame_index: frameIndex,
      }));
      const metrics = elementCompositeMetrics(element, win);
      return {
        selector,
        element,
        frame_index: frameIndex,
        greeting_control_count: controls.length,
        field_observations: [],
        greeting_controls: controls,
        boundary_diagnostics: {
          parent_tag: siblingInfo.parent_tag,
          homogenous_sibling_count: siblingInfo.count,
          visible_sibling_count: siblingInfo.visible_sibling_count,
          signals: candidateSignals(element).slice(0, 6),
          descendant_element_count: metrics.descendant_element_count,
          structural_region_count: metrics.structural_region_count,
          boundary_algorithm_version: CARD_BOUNDARY_ALGORITHM_VERSION,
          text_exported: false,
        },
      };
    });
    const rejected = structuralRejections.rejected.concat(boundary.rejected)
      .slice(0, BOUNDARY_THRESHOLDS.max_rejected_diagnostics);
    return {
      cards,
      rejected_containers: rejected.slice(0, MAX_REJECTED_CONTAINERS),
      hidden_candidate_node_count: structuralRejections.hidden_candidate_node_count,
      detail_region_visible: detailRootAnalysis.status === DETAIL_ROOT_EVIDENCE_STATUS || detailRootAnalysis.status === DETAIL_ROOT_AMBIGUOUS_STATUS,
      detail_root_analysis: detailRootAnalysis,
      visible_greeting_control_count: boundary.visible_greeting_control_count,
      card_boundary_status: boundary.status,
      card_boundary_reason_code: boundary.reason_code,
      raw_repeated_leaf_candidate_count: boundary.raw_repeated_leaf_candidate_count,
      candidate_family_summaries: boundary.family_summaries,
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
      && isCandidateIdentityAttributeName(attribute.name)
    ));
    return found ? { name: found.name, value_format: valueFormat(found.value) } : { name: "", value_format: "UNKNOWN" };
  }

  function classifyPageState(cards, frameAnalyses) {
    const visibleCardCount = cards.length;
    const detailVisible = frameAnalyses.some((analysis) => analysis.detail_region_visible);
    const listStructureVisible = visibleCardCount >= BOUNDARY_THRESHOLDS.min_anchored_family_size
      || frameAnalyses.some((analysis) => Number(analysis.visible_greeting_control_count || 0) >= BOUNDARY_THRESHOLDS.min_anchored_family_size);
    if (listStructureVisible && detailVisible) return "candidate_list_with_detail";
    if (listStructureVisible) return "candidate_list";
    if (detailVisible) return "candidate_detail";
    return "unknown";
  }

  function detailOverlayStateFromAnalyses(detailAnalyses, selectedDetailAnalysis, ambiguousDetailRoot) {
    if (selectedDetailAnalysis) return "UNIQUE_QUALIFIED";
    if (ambiguousDetailRoot) return "AMBIGUOUS";
    const nonPresenceRejected = (detailAnalyses || []).some((analysis) => (
      Array.isArray(analysis.rejected_candidates)
      && analysis.rejected_candidates.some((candidate) => !isPresenceGuardReason(candidate.reason_code))
    ));
    if (nonPresenceRejected) {
      return "CANDIDATES_OBSERVED_UNQUALIFIED";
    }
    if ((detailAnalyses || []).some((analysis) => analysis && analysis.reason_code === "candidate_detail_inaccessible")) {
      return "INACCESSIBLE";
    }
    return "NOT_OBSERVED";
  }

  function effectivePageKind(baseSurfaceState, detailOverlayState) {
    const hasList = baseSurfaceState === "CANDIDATE_LIST";
    const hasQualifiedDetail = detailOverlayState === "UNIQUE_QUALIFIED";
    if (hasList && hasQualifiedDetail) return "candidate_list_with_detail";
    if (hasQualifiedDetail) return "candidate_detail";
    if (hasList) return "candidate_list";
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
        selector_candidate_count: Number(field.selector_candidate_count || (Array.isArray(field.selector_candidates) ? field.selector_candidates.length : 0)),
        structural_candidate_count: Number(field.structural_candidate_count || 0),
        unique_structural_candidate_count: Number(field.unique_structural_candidate_count || 0),
        shared_candidate_count: Number(field.shared_candidate_count || 0),
        candidate_equivalence_group_count: Number(field.candidate_equivalence_group_count || 0),
        assignment_status: field.assignment_status || field.unknown_reason || "UNKNOWN",
        assignment_reason_code: field.assignment_reason_code || "",
        example_type: field.example_type || "UNKNOWN",
        value_exported: false,
        text_exported: false,
        selector_exported: false,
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

  function fieldMapFromDetailEvidence(detailFieldEvidence) {
    const fields = initialFieldMap();
    const detailFields = detailFieldEvidence && detailFieldEvidence.fields ? detailFieldEvidence.fields : {};
    Object.keys(detailFields).forEach((fieldName) => {
      if (!fields[fieldName]) return;
      const field = detailFields[fieldName] || {};
      fields[fieldName] = {
        found: field.status === "OBSERVED_UNIQUE_NOT_FROZEN",
        source: "detail_structure_only",
        selector_candidates: [],
        selector_candidate_count: 0,
        structural_candidate_count: Number(field.structural_candidate_count || 0),
        unique_structural_candidate_count: Number(field.unique_structural_candidate_count || 0),
        shared_candidate_count: Number(field.shared_candidate_count || 0),
        candidate_equivalence_group_count: Number(field.candidate_equivalence_group_count || 0),
        assignment_status: field.assignment_status || field.status || "UNKNOWN",
        assignment_reason_code: field.assignment_reason_code || "",
        example_type: field.example_type || "UNKNOWN",
        confidence: field.status === "OBSERVED_UNIQUE_NOT_FROZEN" ? "LOW" : "UNKNOWN",
        unknown_reason: field.status || "ABSENT",
      };
    });
    return fields;
  }

  async function buildCalibrationReport(snapshot, options = {}) {
    const capturedAt = options.captured_at || nowIso();
    const rawManualScene = normalizeRawCalibrationScene(options.calibration_scene || snapshot.calibration_scene);
    const manualScene = normalizeCalibrationScene(options.calibration_scene || snapshot.calibration_scene);
    const detailMode = isDetailScene(manualScene);
    const detailRootAnalysis = snapshot.detail_root_analysis || {
      status: "UNKNOWN",
      reason_code: "candidate_detail_not_observed",
      candidates: [],
      rejected_candidates: [],
      field_evidence: { fields: {}, selector_observations: [], observed_allowed_field_count: 0, ambiguous_allowed_field_count: 0 },
    };
    const detailRootObserved = detailRootAnalysis.status === DETAIL_ROOT_EVIDENCE_STATUS;
    const detailRootObservedOrAmbiguous = detailRootObserved || detailRootAnalysis.status === DETAIL_ROOT_AMBIGUOUS_STATUS;
    const detailRootQualified = detailRootAnalysis.status === DETAIL_ROOT_EVIDENCE_STATUS && detailRootAnalysis.detail_root_qualified === true;
    const detailFieldEvidence = detailMode && detailRootQualified
      ? detailRootAnalysis.field_evidence
      : (detailMode ? notRunDetailFieldEvidence(detailRootAnalysis.reason_code || "NO_QUALIFIED_DETAIL_ROOT") : null);
    const detailLayoutShadowDetector = detailMode && detailFieldEvidence && detailFieldEvidence.layout_shadow_detector
      ? detailFieldEvidence.layout_shadow_detector
      : notRunDetailLayoutShadowDetector(detailRootAnalysis.reason_code || "NO_QUALIFIED_DETAIL_ROOT");
    const fields = detailMode ? fieldMapFromDetailEvidence(detailFieldEvidence) : initialFieldMap();
    const cards = detailMode ? [] : (Array.isArray(snapshot.cards) ? snapshot.cards.slice(0, MAX_CARDS) : []);
    const rawCardBoundaryStatus = Object.values(CARD_BOUNDARY_STATUS).includes(snapshot.card_boundary_status)
      ? snapshot.card_boundary_status
      : (cards.length ? CARD_BOUNDARY_STATUS.VALID : CARD_BOUNDARY_STATUS.UNKNOWN);
    const cardBoundaryStatus = detailMode ? CARD_BOUNDARY_STATUS.UNKNOWN : rawCardBoundaryStatus;
    const cardBoundaryValid = !detailMode && cardBoundaryStatus === CARD_BOUNDARY_STATUS.VALID && cards.length > 0;
    const trustedVisibleCardCount = cardBoundaryValid ? cards.length : "UNKNOWN";
    const fieldEvidenceStatus = detailMode ? DETAIL_FIELD_EVIDENCE_STATUS : FIELD_EVIDENCE_STATUS;
    const fieldProbeExecutionStatus = detailMode
      ? (detailRootQualified ? "EXECUTED_WITH_QUALIFIED_DETAIL_ROOT" : "NOT_RUN_NO_QUALIFIED_DETAIL_ROOT")
      : "NOT_REQUIRED_FOR_CANDIDATE_LIST";
    const fieldProbeExecutionReasonCode = detailMode
      ? (detailRootQualified ? "" : (detailRootAnalysis.reason_code || "NO_QUALIFIED_DETAIL_ROOT"))
      : "NOT_REQUIRED_FOR_CANDIDATE_LIST";
    const listExtractionMode = LIST_EXTRACTION_MODE;
    const cardSelectorCandidates = [];

    cards.forEach((card) => {
      const selector = card.selector || selectorEvidence(null, "candidate_card_boundary");
      cardSelectorCandidates.push(selector);
    });

    const greetingControlsData = detailMode ? [] : (Array.isArray(snapshot.greeting_controls) ? snapshot.greeting_controls : [])
      .filter((control) => control && control.selector && control.selector.structure_relation
        && control.selector.structure_relation.relation_to_card === "inside_candidate_card");
    const greetingSelectors = dedupeSelectors(greetingControlsData.map((control) => control.selector).filter(Boolean));
    const pathTemplate = sanitizePathTemplate(snapshot.href || "");
    const pageKind = PAGE_STATES.includes(snapshot.page_kind) ? snapshot.page_kind : "unknown";
    const scannerScene = LIST_SCENES.includes(snapshot.scanner_scene) ? snapshot.scanner_scene : "UNKNOWN";
    const scannerSceneEvidence = snapshot.scanner_scene_evidence || { scanner_scene: scannerScene, confidence: "UNKNOWN", reason_code: "scene_subtype_not_detected", text_exported: false };
    const listScope = !detailMode && manualScene === CURRENT_LIST_SCOPE ? CURRENT_LIST_SCOPE : "OTHER";
    const listScopeMatch = !detailMode && listScope === CURRENT_LIST_SCOPE && pageKind === "candidate_list";
    const detailScope = detailMode ? CURRENT_DETAIL_SCOPE : "OTHER";
    const detailScopeMatch = detailMode && detailRootObservedOrAmbiguous && (pageKind === "candidate_detail" || pageKind === "candidate_list_with_detail");
    const listSubtype = listSubtypeFromScannerScene(scannerScene, scannerSceneEvidence.reason_code || "");
    const pageOriginValue = pageOrigin(snapshot.href || "");
    const frames = Array.isArray(snapshot.frames) ? snapshot.frames : [];
    const frameSummaryValue = frameStructureSummary(frames);
    const rejectedContainers = detailMode ? [] : (Array.isArray(snapshot.rejected_containers) ? snapshot.rejected_containers.slice(0, MAX_REJECTED_CONTAINERS) : []);
    const sceneMatch = detailMode ? detailScopeMatch : sceneMatchesPageState(manualScene, pageKind, cardBoundaryValid ? cards.length : 0, scannerScene);
    const perCardCounts = cards.map((card, index) => ({
      card_index: index,
      frame_index: typeof card.frame_index === "number" ? card.frame_index : 0,
      greeting_control_count: Number(card.greeting_control_count || 0),
    }));
    const perCardCountsValid = cardBoundaryValid && perCardCounts.every((item) => item.greeting_control_count === 0 || item.greeting_control_count === 1);
    const genericAnchorRejected = greetingSelectors.some((selector) => (
      ["a", "button"].includes(String(selector.expression || ""))
      && Number(selector.global_match_count || selector.match_count || 0) > Math.max(greetingControlsData.length, 1)
    ));
    const cardBoundaryEvidenceStatus = detailMode
      ? "LIST_COUNT_ONLY_NOT_APPLICABLE_FOR_DETAIL"
      : (!sceneMatch
        ? "SCENE_MISMATCH_NOT_COUNTED"
        : (cardBoundaryValid
        ? "CARD_BOUNDARY_OBSERVED_NOT_FROZEN"
        : (cardBoundaryStatus === CARD_BOUNDARY_STATUS.INVALID ? "CANDIDATE_CARD_BOUNDARY_INVALID" : "UNKNOWN")));
    const detailScanCounted = detailMode && detailScopeMatch;
    const scanCounted = !detailMode && sceneMatch && cardBoundaryValid && perCardCountsValid && !genericAnchorRejected;
    const latestNotCountedReason = scanCounted || detailScanCounted ? "" : (
      detailMode
        ? (detailRootAnalysis.reason_code || "candidate_detail_scope_mismatch")
        : (!cardBoundaryValid
          ? "candidate_card_boundary_not_valid"
          : (genericAnchorRejected ? "generic_anchor_rejected" : "manual_scene_does_not_match_scanner_page_state"))
    );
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
      card_count_bucket: cardBoundaryValid ? visibleCardBucket(cards.length) : "UNKNOWN",
      list_extraction_mode: listExtractionMode,
      candidate_card_boundary_status: cardBoundaryStatus,
      card_boundary_algorithm_version: CARD_BOUNDARY_ALGORITHM_VERSION,
      detail_scope: detailScope,
      detail_scope_match: detailScopeMatch,
      detail_root_status: detailRootAnalysis.status || "UNKNOWN",
      detail_root_reason_code: detailRootAnalysis.reason_code || "",
      detail_root_algorithm_version: detailRootAnalysis.algorithm_version || DETAIL_ROOT_ALGORITHM_VERSION,
      detail_field_assignment_algorithm_version: detailFieldEvidence ? detailFieldEvidence.assignment_algorithm_version || DETAIL_FIELD_ASSIGNMENT_ALGORITHM_VERSION : DETAIL_FIELD_ASSIGNMENT_ALGORITHM_VERSION,
      detail_field_statuses: detailMode && detailFieldEvidence && detailFieldEvidence.fields
        ? Object.keys(detailFieldEvidence.fields).sort().map((fieldName) => ({
          field_name: fieldName,
          status: detailFieldEvidence.fields[fieldName].status,
          example_type: detailFieldEvidence.fields[fieldName].example_type,
        }))
        : [],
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
    const detailRootCandidates = Array.isArray(detailRootAnalysis.candidates) ? detailRootAnalysis.candidates.slice(0, 8) : [];
    let detailRootRejectedCandidates = Array.isArray(detailRootAnalysis.rejected_candidates) ? detailRootAnalysis.rejected_candidates.slice(0, 8) : [];
    let detailRootAuditReasonCode = detailRootAnalysis.audit_reason_code || "";
    if ((snapshot.detail_overlay_state || "") === "CANDIDATES_OBSERVED_UNQUALIFIED"
      && detailRootCandidates.length === 0
      && detailRootRejectedCandidates.length === 0) {
      detailRootAuditReasonCode = "INTERNAL_OVERLAY_AUDIT_INVARIANT_VIOLATION";
      detailRootRejectedCandidates = [{
        root_candidate_ordinal: "UNKNOWN",
        tag: "UNKNOWN",
        role: "",
        frame_index: 0,
        reason_code: detailRootAuditReasonCode,
        root_input_mode: detailRootAnalysis.root_input_mode || "document_discovery",
        text_exported: false,
      }];
    }
    const report = {
      schema_version: REPORT_SCHEMA_VERSION,
      report_family: "dom_calibration_report",
      source_report_schema_version: PREVIOUS_REPORT_SCHEMA_VERSION,
      evidence_schema_version: EVIDENCE_SCHEMA_VERSION,
      sample_id: options.sample_id || sampleId(capturedAt),
      captured_at: capturedAt,
      page_kind: pageKind,
      scanner_page_state: pageKind,
      composite_page_model: COMPOSITE_PAGE_MODEL_VERSION,
      base_surface_state: snapshot.base_surface_state || "UNKNOWN",
      detail_overlay_state: snapshot.detail_overlay_state || "UNKNOWN",
      field_execution_gate: FIELD_EXECUTION_GATE_VERSION,
      list_scope: listScope,
      list_scope_match: listScopeMatch,
      detail_scope: detailScope,
      detail_scope_match: detailScopeMatch,
      list_subtype: listSubtype,
      list_subtype_reason_code: scannerSceneEvidence.reason_code || "scene_subtype_not_detected",
      list_subtype_required_for_counting: false,
      page_origin: pageOriginValue,
      path_template: pathTemplate,
      title_type: classifyTitle(snapshot.title || ""),
      frame_count: frames.length,
      frames,
      list_extraction_mode: listExtractionMode,
      field_evidence_status: fieldEvidenceStatus,
      candidate_card_boundary_status: cardBoundaryStatus,
      card_boundary_algorithm_version: CARD_BOUNDARY_ALGORITHM_VERSION,
      card_instances_detected: cardBoundaryValid,
      visible_candidate_card_count: trustedVisibleCardCount,
      hidden_candidate_node_count: Number(snapshot.hidden_candidate_node_count || 0),
      candidate_card_count: trustedVisibleCardCount,
      candidate_card_selector_candidates: dedupeSelectors(cardSelectorCandidates),
      real_candidate_card_selector: "UNKNOWN",
      fields,
      platform_id: {
        attribute_name: "UNKNOWN",
        exists: false,
        value_format: "UNKNOWN",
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
        raw_scene: rawManualScene,
        scanner_scene: scannerScene,
        scanner_scene_confidence: scannerSceneEvidence.confidence || "UNKNOWN",
        scene_match: sceneMatch,
        list_scope: listScope,
        list_scope_match: listScopeMatch,
        detail_scope: detailScope,
        detail_scope_match: detailScopeMatch,
        list_subtype_required_for_counting: false,
        scene_mismatch_reason: sceneMatch ? "" : "manual_scene_does_not_match_scanner_page_state",
        scene_value_is_fixed_enum: true,
        saved_user_text: false,
      },
      calibration_context: {
        manual_scene: manualScene,
        raw_manual_scene: rawManualScene,
        scanner_scene: scannerScene,
        scanner_scene_reason_code: scannerSceneEvidence.reason_code || "scene_subtype_not_detected",
        list_scope: listScope,
        list_scope_match: listScopeMatch,
        detail_scope: detailScope,
        detail_scope_match: detailScopeMatch,
        detail_root_status: detailRootAnalysis.status || "UNKNOWN",
        detail_root_reason_code: detailRootAnalysis.reason_code || "",
        detail_root_algorithm_version: detailRootAnalysis.algorithm_version || DETAIL_ROOT_ALGORITHM_VERSION,
        detail_field_assignment_algorithm_version: detailFieldEvidence ? detailFieldEvidence.assignment_algorithm_version || DETAIL_FIELD_ASSIGNMENT_ALGORITHM_VERSION : DETAIL_FIELD_ASSIGNMENT_ALGORITHM_VERSION,
        detail_presence_guard_version: DETAIL_PRESENCE_GUARD_VERSION,
        detail_presence_guard_status: detailRootAnalysis.presence_guard_status || "UNKNOWN",
        detail_field_trace_version: DETAIL_FIELD_TRACE_VERSION,
        detail_structural_detector_trace_version: DETAIL_STRUCTURAL_DETECTOR_TRACE_VERSION,
        detail_field_trace_status: detailFieldEvidence && detailFieldEvidence.field_pipeline_trace ? detailFieldEvidence.field_pipeline_trace.trace_status : "NOT_AVAILABLE",
        detail_layout_shadow_detector_version: DETAIL_LAYOUT_SHADOW_DETECTOR_VERSION,
        detail_layout_shadow_detector_status: detailLayoutShadowDetector.status || "UNKNOWN",
        detail_layout_shadow_detector_invariant_status: detailLayoutShadowDetector.invariant_status || "UNKNOWN",
        detail_layout_shadow_detector_attempt_total: Number(detailLayoutShadowDetector.detector_attempt_total || 0),
        detail_layout_shadow_latest_scan_counted: false,
        detail_layout_shadow_authoritative_field_pipeline_affected: false,
        composite_page_model: COMPOSITE_PAGE_MODEL_VERSION,
        base_surface_state: snapshot.base_surface_state || "UNKNOWN",
        detail_overlay_state: snapshot.detail_overlay_state || "UNKNOWN",
        field_execution_gate: FIELD_EXECUTION_GATE_VERSION,
        field_probe_execution_status: fieldProbeExecutionStatus,
        field_probe_execution_reason_code: fieldProbeExecutionReasonCode,
        list_subtype: listSubtype,
        list_subtype_reason_code: scannerSceneEvidence.reason_code || "scene_subtype_not_detected",
        list_subtype_required_for_counting: false,
        scene_tab_candidate_count: Number(scannerSceneEvidence.scene_tab_candidate_count || 0),
        active_scene_tab_count: Number(scannerSceneEvidence.active_scene_tab_count || 0),
        scene_tab_activation_probe_status: scannerSceneEvidence.scene_tab_activation_probe
          ? scannerSceneEvidence.scene_tab_activation_probe.probe_status
          : "UNKNOWN",
        scanner_page_state: pageKind,
        scene_match: sceneMatch,
        path_template: pathTemplate,
        frame_structure_summary: frameSummaryValue,
        visible_card_count_bucket: cardBoundaryValid ? visibleCardBucket(cards.length) : "UNKNOWN",
        redacted_structure_fingerprint: structureHash,
        scanner_version: SCANNER_VERSION,
        report_schema_version: REPORT_SCHEMA_VERSION,
        evidence_schema_version: EVIDENCE_SCHEMA_VERSION,
        list_extraction_mode: listExtractionMode,
        card_boundary_algorithm_version: CARD_BOUNDARY_ALGORITHM_VERSION,
        candidate_card_boundary_status: cardBoundaryStatus,
      },
      detail_layout_shadow_detector: detailLayoutShadowDetector,
      candidate_card_evidence: {
        status: cardBoundaryEvidenceStatus,
        boundary_status: cardBoundaryStatus,
        boundary_reason_code: snapshot.card_boundary_reason_code || "",
        algorithm_version: CARD_BOUNDARY_ALGORITHM_VERSION,
        expected_card_count: cardBoundaryValid ? Number(snapshot.expected_candidate_card_count || cards.length || 0) : "UNKNOWN",
        visible_card_count: trustedVisibleCardCount,
        observed_card_count: trustedVisibleCardCount,
        card_instances_detected: cardBoundaryValid,
        hidden_candidate_node_count: Number(snapshot.hidden_candidate_node_count || 0),
        global_candidate_match_count: cardBoundaryValid ? Number(snapshot.global_candidate_match_count || cards.length || 0) : "UNKNOWN",
        frame_candidate_match_counts: snapshot.frame_candidate_match_counts || groupCountsByFrame(cards),
        selector_observations: dedupeSelectors(cardSelectorCandidates),
        selector_expression_counts: selectorStatusCounts(cardSelectorCandidates),
        rejected_containers: rejectedContainers,
        rejected_container_summary: summarizeRejectedContainers(rejectedContainers),
        raw_repeated_leaf_candidate_count: Number(snapshot.raw_repeated_leaf_candidate_count || 0),
        rejected_candidate_family_count: Number(snapshot.rejected_candidate_family_count || 0),
        candidate_family_summaries: detailMode ? [] : (Array.isArray(snapshot.candidate_family_summaries) ? snapshot.candidate_family_summaries : []),
        common_parent_evidence: commonParentEvidence,
        per_card_boundary_diagnostics: boundaryDiagnostics,
        common_boundary: {
          selector: "UNKNOWN",
          status: cardBoundaryStatus,
          frozen: false,
        },
      },
      greeting_control_evidence: {
        status: !cardBoundaryValid ? "CANDIDATE_CARD_BOUNDARY_INVALID" : (genericAnchorRejected ? "GENERIC_ANCHOR_REJECTED" : EVIDENCE_STATUS),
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
        scanner_scene: scannerScene,
        scanner_scene_reason_code: scannerSceneEvidence.reason_code || "scene_subtype_not_detected",
        scene_tab_candidate_count: Number(scannerSceneEvidence.scene_tab_candidate_count || 0),
        active_scene_tab_count: Number(scannerSceneEvidence.active_scene_tab_count || 0),
        scene_tab_activation_probe_status: scannerSceneEvidence.scene_tab_activation_probe
          ? scannerSceneEvidence.scene_tab_activation_probe.probe_status
          : "UNKNOWN",
        manual_scene: manualScene,
        scene_match: sceneMatch,
        origin: pageOriginValue,
        normalized_path: pathTemplate,
        title_signal: classifyTitle(snapshot.title || ""),
        path_or_title_alone_sufficient: false,
        hidden_list_ignored: true,
        frozen: false,
      },
      scene_tab_activation_probe: scannerSceneEvidence.scene_tab_activation_probe || sceneTabActivationProbe([], null),
      detail_root_evidence: {
        status: detailRootAnalysis.status || "UNKNOWN",
        reason_code: detailRootAnalysis.reason_code || "",
        audit_reason_code: detailRootAuditReasonCode,
        algorithm_version: detailRootAnalysis.algorithm_version || DETAIL_ROOT_ALGORITHM_VERSION,
        scope: detailScope,
        scope_match: detailScopeMatch,
        candidates: detailRootCandidates,
        rejected_candidates: detailRootRejectedCandidates,
        selected_root_ordinal: detailRootAnalysis.selected_root_ordinal || "UNKNOWN",
        detail_root_unique: detailRootAnalysis.detail_root_unique === true,
        detail_root_qualified: detailRootAnalysis.detail_root_qualified === true,
        root_input_mode: detailRootAnalysis.root_input_mode || "document_discovery",
        presence_guard_version: DETAIL_PRESENCE_GUARD_VERSION,
        presence_guard_status: detailRootAnalysis.presence_guard_status || "UNKNOWN",
        selected_root_exported: false,
        real_selector_frozen: false,
        text_exported: false,
      },
      detail_field_allowlist: DETAIL_FIELD_ALLOWLIST.map((field) => ({ ...field })),
      field_evidence: {
        ...evidenceFieldMap(fields),
        status: fieldEvidenceStatus,
        list_page_requires_fields: false,
        detail_page_requires_fields: detailMode,
        field_probe_execution_status: fieldProbeExecutionStatus,
        field_probe_execution_reason_code: fieldProbeExecutionReasonCode,
        field_execution_gate: FIELD_EXECUTION_GATE_VERSION,
        selector_observations: detailMode && detailFieldEvidence ? detailFieldEvidence.selector_observations : [],
        structural_observations: detailMode && detailFieldEvidence ? detailFieldEvidence.structural_observations : [],
        observed_allowed_field_count: detailFieldEvidence ? Number(detailFieldEvidence.observed_allowed_field_count || 0) : 0,
        ambiguous_allowed_field_count: detailFieldEvidence ? Number(detailFieldEvidence.ambiguous_allowed_field_count || 0) : 0,
        structural_candidate_count: detailFieldEvidence ? Number(detailFieldEvidence.structural_candidate_count || 0) : 0,
        shared_candidate_count: detailFieldEvidence ? Number(detailFieldEvidence.shared_candidate_count || 0) : 0,
        discovered_field_candidate_count: detailFieldEvidence ? Number(detailFieldEvidence.discovered_field_candidate_count || 0) : 0,
        classified_field_candidate_count: detailFieldEvidence ? Number(detailFieldEvidence.classified_field_candidate_count || 0) : 0,
        assigned_unique_field_count: detailFieldEvidence ? Number(detailFieldEvidence.assigned_unique_field_count || 0) : 0,
        required_field_missing_count: detailFieldEvidence ? Number(detailFieldEvidence.required_field_missing_count || 0) : 0,
        missing_required_field_count: detailFieldEvidence ? Number(detailFieldEvidence.missing_required_field_count || 0) : 0,
        ambiguous_required_field_count: detailFieldEvidence ? Number(detailFieldEvidence.ambiguous_required_field_count || 0) : 0,
        detail_field_qualified: detailFieldEvidence ? detailFieldEvidence.detail_field_qualified === true : false,
        assignment_algorithm_version: detailFieldEvidence ? detailFieldEvidence.assignment_algorithm_version || DETAIL_FIELD_ASSIGNMENT_ALGORITHM_VERSION : DETAIL_FIELD_ASSIGNMENT_ALGORITHM_VERSION,
        field_pipeline_trace: detailFieldEvidence && detailFieldEvidence.field_pipeline_trace
          ? detailFieldEvidence.field_pipeline_trace
          : notRunFieldPipelineTrace(fieldProbeExecutionReasonCode || "NO_QUALIFIED_DETAIL_ROOT"),
        layout_shadow_detector: detailLayoutShadowDetector,
        unknown_field_discarded_count: detailFieldEvidence ? Number(detailFieldEvidence.unknown_field_discarded_count || 0) : 0,
        whole_card_selector_rejected: false,
        value_exported: false,
        text_exported: false,
      },
      phase_status: detailMode ? DETAIL_PHASE_STATUS : PHASE_STATUS,
      next_required_status: detailMode ? DETAIL_NEXT_REQUIRED_STATUS : NEXT_REQUIRED_STATUS,
      evidence_status: EVIDENCE_STATUS,
      evidence_collection_ready: true,
      selector_status: EVIDENCE_STATUS,
      real_selector_frozen: false,
      calibration_evidence_obtained: false,
      multi_sample_guidance: {
        single_sample_can_freeze: false,
        repeated_same_report_counts_as_independent: false,
        required_action: detailMode ? DETAIL_NEXT_REQUIRED_STATUS : NEXT_REQUIRED_STATUS,
      },
      evidence_summary: {
        independent_sample_count: scanCounted ? 1 : 0,
        legacy_sample_count: 0,
        invalidated_algorithm_sample_count: 0,
        valid_count_only_sample_count: scanCounted ? 1 : 0,
        detail_independent_sample_count: detailScanCounted ? 1 : 0,
        valid_candidate_detail_sample_count: detailScanCounted ? 1 : 0,
        list_calibration_status: "NOT_STARTED",
        detail_calibration_status: detailMode ? (detailScanCounted ? "DETAIL_SAMPLE_OBSERVED_REVIEW_REQUIRED" : "WAITING_FOR_FIRST_MANUAL_SAMPLE") : "NOT_STARTED",
        latest_manual_scene: manualScene,
        latest_raw_manual_scene: rawManualScene,
        latest_scanner_scene: scannerScene,
        latest_scanner_page_state: pageKind,
        latest_scene_match: sceneMatch,
        latest_list_scope: listScope,
        latest_list_scope_match: listScopeMatch,
        latest_detail_scope: detailScope,
        latest_detail_scope_match: detailScopeMatch,
        latest_list_subtype: listSubtype,
        counted_list_scopes: scanCounted ? [CURRENT_LIST_SCOPE] : [],
        legacy_counted_manual_scenes: [],
        latest_scan_counted: scanCounted,
        latest_detail_scan_counted: detailScanCounted,
        current_attempt_counted: scanCounted || detailScanCounted,
        current_paired_diagnostic_counted: false,
        latest_authoritative_detail_scan_counted: detailScanCounted ? true : "UNKNOWN",
        layout_shadow_manual_retest_completed: false,
        layout_shadow_latest_scan_counted: false,
        layout_shadow_authoritative_field_pipeline_affected: false,
        latest_not_counted_reason: latestNotCountedReason,
        latest_visible_card_count: trustedVisibleCardCount,
        latest_card_boundary_status: cardBoundaryStatus,
        latest_detail_root_status: detailRootAnalysis.status || "UNKNOWN",
        latest_detail_root_reason_code: detailRootAnalysis.reason_code || "",
        card_boundary_evidence_status: cardBoundaryEvidenceStatus,
        greeting_control_evidence_status: detailMode
          ? (detailRootObserved ? "DETAIL_GREETING_CONTROL_OBSERVED_NOT_FROZEN" : (detailRootAnalysis.reason_code || "candidate_detail_not_observed"))
          : (!cardBoundaryValid ? "CANDIDATE_CARD_BOUNDARY_INVALID" : (genericAnchorRejected ? "GENERIC_ANCHOR_REJECTED" : "SINGLE_SAMPLE_INSUFFICIENT")),
        page_classifier_evidence_status: pageKind === "unknown" ? "STRUCTURAL_EVIDENCE_CONFLICT_OR_LOADING" : "STRUCTURAL_EVIDENCE_OBSERVED_NOT_FROZEN",
        field_evidence_status: fieldEvidenceStatus,
        list_extraction_mode: listExtractionMode,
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
    const validAnalyses = analyses.filter((analysis) => analysis.card_boundary_status === CARD_BOUNDARY_STATUS.VALID && Array.isArray(analysis.cards) && analysis.cards.length > 0);
    const detailAnalyses = analyses.map((analysis) => analysis.detail_root_analysis).filter(Boolean);
    const validDetailAnalyses = detailAnalyses.filter((analysis) => analysis.status === DETAIL_ROOT_EVIDENCE_STATUS);
    const observedDetailAnalyses = detailAnalyses.filter((analysis) => analysis.status === DETAIL_ROOT_EVIDENCE_STATUS || analysis.status === DETAIL_ROOT_AMBIGUOUS_STATUS);
    const rejectedDetailAnalyses = detailAnalyses.filter((analysis) => Array.isArray(analysis.rejected_candidates) && analysis.rejected_candidates.length > 0);
    const selectedDetailAnalysis = validDetailAnalyses.length === 1 && observedDetailAnalyses.length === 1 ? validDetailAnalyses[0] : null;
    const ambiguousDetailRoot = validDetailAnalyses.length > 1 || detailAnalyses.some((analysis) => analysis.reason_code === "candidate_detail_root_ambiguous");
    const selectedAnalysis = validAnalyses.length === 1 ? validAnalyses[0] : null;
    const ambiguousBoundary = validAnalyses.length > 1;
    const cards = selectedAnalysis ? selectedAnalysis.cards.slice(0, MAX_CARDS) : [];
    const hasValidBoundary = !!selectedAnalysis;
    const structuralPageKind = ambiguousBoundary ? "unknown" : classifyPageState(cards, analyses);
    const baseSurfaceState = ambiguousBoundary
      ? "UNKNOWN"
      : (["candidate_list", "candidate_list_with_detail"].includes(structuralPageKind) ? "CANDIDATE_LIST" : "OTHER");
    const detailOverlayState = detailOverlayStateFromAnalyses(detailAnalyses, selectedDetailAnalysis, ambiguousDetailRoot);
    const pageKind = ambiguousBoundary ? "unknown" : effectivePageKind(baseSurfaceState, detailOverlayState);
    const scopedControls = cards.flatMap((card) => card.greeting_controls || []);
    const pageScopedGreetingCount = frameDocs.reduce((total, frame) => total + visibleGreetingControls(frame.document, win).length, 0);
    const hasInvalidBoundary = !hasValidBoundary && analyses.some((analysis) => analysis.card_boundary_status === CARD_BOUNDARY_STATUS.INVALID);
    const cardBoundaryStatus = hasValidBoundary
      ? CARD_BOUNDARY_STATUS.VALID
      : (ambiguousBoundary ? CARD_BOUNDARY_STATUS.UNKNOWN : (hasInvalidBoundary ? CARD_BOUNDARY_STATUS.INVALID : CARD_BOUNDARY_STATUS.UNKNOWN));
    const boundaryReason = ambiguousBoundary
      ? "multiple_valid_frames_without_unique_list"
      : (analyses.map((analysis) => analysis.card_boundary_reason_code).filter(Boolean)[0] || "");
    const sceneEvidence = scannerSceneEvidence(documentRef, win, href);
    return {
      href,
      title: documentRef.title || "",
      calibration_scene: normalizeCalibrationScene(options.calibration_scene),
      scanner_scene: sceneEvidence.scanner_scene,
      scanner_scene_evidence: sceneEvidence,
      page_kind: pageKind,
      base_surface_state: baseSurfaceState,
      detail_overlay_state: detailOverlayState,
      frames,
      cards,
      greeting_controls: scopedControls,
      rejected_containers: analyses.flatMap((analysis) => analysis.rejected_containers).slice(0, MAX_REJECTED_CONTAINERS),
      hidden_candidate_node_count: analyses.reduce((total, analysis) => total + analysis.hidden_candidate_node_count, 0),
      page_scoped_greeting_control_count: pageScopedGreetingCount,
      global_candidate_match_count: hasValidBoundary ? cards.length : "UNKNOWN",
      frame_candidate_match_counts: hasValidBoundary ? groupCountsByFrame(cards) : {},
      card_boundary_status: cardBoundaryStatus,
      card_boundary_reason_code: boundaryReason,
      detail_root_analysis: (observedDetailAnalyses.length > 1 ? {
        status: DETAIL_ROOT_AMBIGUOUS_STATUS,
        reason_code: "candidate_detail_root_ambiguous",
        audit_reason_code: "candidate_detail_root_cross_frame",
        candidates: detailAnalyses.flatMap((analysis) => analysis.candidates || []).slice(0, 8),
        rejected_candidates: detailAnalyses.flatMap((analysis) => analysis.rejected_candidates || []).slice(0, 8),
        field_evidence: notRunDetailFieldEvidence("candidate_detail_root_ambiguous"),
        detail_root_unique: false,
        detail_root_qualified: false,
        algorithm_version: DETAIL_ROOT_ALGORITHM_VERSION,
      } : selectedDetailAnalysis || observedDetailAnalyses[0] || rejectedDetailAnalyses[0] || detailAnalyses[0] || {
        status: DETAIL_ROOT_NOT_OBSERVED_STATUS,
        reason_code: "candidate_detail_not_observed",
        candidates: [],
        rejected_candidates: [],
        field_evidence: notRunDetailFieldEvidence("candidate_detail_not_observed"),
      }),
      raw_repeated_leaf_candidate_count: analyses.reduce((total, analysis) => total + Number(analysis.raw_repeated_leaf_candidate_count || 0), 0),
      rejected_candidate_family_count: analyses.reduce((total, analysis) => total + (Array.isArray(analysis.candidate_family_summaries) ? analysis.candidate_family_summaries.filter((item) => item.valid !== true).length : 0), 0),
      candidate_family_summaries: analyses.flatMap((analysis) => analysis.candidate_family_summaries || []).slice(0, 8),
      platform_id_attribute_name: "UNKNOWN",
      platform_id_value_format: "UNKNOWN",
    };
  }

  async function scanDomCalibration(documentRef, win, options = {}) {
    const snapshot = readDocumentSnapshot(documentRef, win, options);
    return buildCalibrationReport(snapshot, options);
  }

  function validateReportPrivacy(value) {
    const blocked = new Set();
    function isSafeDigestPath(path) {
      return /(?:^|\.|_)(fingerprint|hash)(?:$|\.|_|\[)/i.test(path)
        || /(?:^|\.)hashed_samples(?:$|\.|\[)/i.test(path);
    }
    function isDigestLike(value) {
      const text = String(value || "").trim();
      return /^[a-f0-9]{16,128}$/i.test(text)
        || /^sha256:[a-f0-9]{64}$/i.test(text)
        || /^digest:[a-f0-9]{16,128}$/i.test(text);
    }
    function visit(item, path) {
      if (item == null) return;
      if (/^(privacy_rules|filtered_fields|privacy_validation_result)/.test(path)) return;
      if (typeof item === "string") {
        if (isSafeDigestPath(path) && isDigestLike(item)) return;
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
          const nextPath = path ? `${path}.${key}` : key;
          const classTokenKey = /stable_class_tokens|class_token_hashes/i.test(key);
          const parserLedgerMetricKey = /^candidate_visible_fields_pipeline(?:\.|$)/.test(nextPath)
            && (/(_count|_counts|_status|_reason|_reason_code|_stage|_version)$/.test(key)
              || /^(schema_version|captured_at|parser_version|provenance_consistent|text_exported|selector_exported|dom_exported)$/.test(key));
          if (!classTokenKey && !parserLedgerMetricKey && /innerhtml|innertext|outerhtml|fulldom|full_card_text|candidate_text|candidate_name|job_name|company_name|cookie|token|storage|headers|screenshot/i.test(key)) {
            blocked.add(`forbidden_key:${key}`);
          }
          visit(item[key], nextPath);
        });
      }
    }
    visit(value, "");
    return { ok: blocked.size === 0, blocked_categories: Array.from(blocked).sort() };
  }

  return {
    LEGACY_REPORT_SCHEMA_VERSION,
    LEGACY_V3_REPORT_SCHEMA_VERSION,
    PREVIOUS_REPORT_SCHEMA_VERSION,
    REPORT_SCHEMA_VERSION,
    LEGACY_EVIDENCE_SCHEMA_VERSION,
    PREVIOUS_EVIDENCE_SCHEMA_VERSION,
    LEGACY_V3_EVIDENCE_SCHEMA_VERSION,
    EVIDENCE_SCHEMA_VERSION,
    SCANNER_VERSION,
    CARD_BOUNDARY_ALGORITHM_VERSION,
    CARD_EXCLUSION_GATE_VERSION,
    DETAIL_PRESENCE_GUARD_VERSION,
    DETAIL_FIELD_TRACE_VERSION,
    DETAIL_STRUCTURAL_DETECTOR_TRACE_VERSION,
    DETAIL_LAYOUT_SHADOW_DETECTOR_VERSION,
    DOM_STRUCTURE_DIAGNOSTIC_SCHEMA_VERSION,
    DOM_STRUCTURE_DIAGNOSTIC_V2_SCHEMA_VERSION,
    CANDIDATE_VISIBLE_FIELDS_SCHEMA_VERSION,
    PAIRED_OVERLAY_PROBE_VERSION,
    PAIRED_REGION_CONVERGENCE_VERSION,
    PAIRED_CANDIDATE_LEDGER_VERSION,
    LIST_EXTRACTION_MODE,
    FIELD_EVIDENCE_STATUS,
    DETAIL_FIELD_EVIDENCE_STATUS,
    DETAIL_ROOT_EVIDENCE_STATUS,
    DETAIL_FIELD_ALLOWLIST,
    PHASE_STATUS,
    EVIDENCE_STATUS,
    NEXT_REQUIRED_STATUS,
    FILTERED_FIELDS,
    PRIVACY_RULES,
    CALIBRATION_SCENES,
    CURRENT_LIST_SCOPE,
    CURRENT_DETAIL_SCOPE,
    PAGE_STATES,
    sanitizePathTemplate,
    validateReportPrivacy,
    validateCandidateVisibleFields,
    extractCandidateVisibleFields,
    readCurrentVisibleCandidateFields,
    buildCalibrationReport,
    scanDomCalibration,
    capturePairedOverlayBaseline,
    capturePairedOverlayAfter,
    captureRedactedDomStructureDiagnostic,
    captureRedactedDomStructureDiagnosticV2,
    _test: {
      exampleType,
      readDocumentSnapshot,
      selectorEvidence,
      isVisible,
      normalizeCalibrationScene,
      sceneMatchesPageState,
      visibleCardBucket,
      selectDetailRootAnalysis,
      detectorTraceSummary,
      validateDetectorLedgerSummary,
      buildDetailLayoutShadowDetector,
      notRunDetailLayoutShadowDetector,
      sanitizeCandidateVisibleValue,
      validateCandidateVisibleFields,
      extractCandidateVisibleFields,
      readCurrentVisibleCandidateFields,
      capturePairedOverlayBaseline,
      capturePairedOverlayAfter,
      captureRedactedDomStructureDiagnostic,
      captureRedactedDomStructureDiagnosticV2,
      buildRedactedDomStructureDiagnostic,
      buildExpandedRedactedDomStructureDiagnosticV2,
      validateDomStructureDiagnostic,
      validateDomStructureDiagnosticV2,
      resetSessionForTests() {},
    },
  };
});
