(function initCalibrationEvidence(root, factory) {
  const exported = factory(root);
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossCalibrationEvidence = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const LEGACY_REPORT_SCHEMA_VERSION = "dom_calibration_report.v1";
  const OLDER_REPORT_SCHEMA_VERSION = "dom_calibration_report.v2";
  const LEGACY_V3_REPORT_SCHEMA_VERSION = "dom_calibration_report.v3";
  const PREVIOUS_REPORT_SCHEMA_VERSION = "dom_calibration_report.v4";
  const REPORT_SCHEMA_VERSION = "dom_calibration_report.v5";
  const SAMPLE_SET_SCHEMA_VERSION = "dom_calibration_sample_set.v4";
  const PREVIOUS_SAMPLE_SET_SCHEMA_VERSION = "dom_calibration_sample_set.v3";
  const OLDER_SAMPLE_SET_SCHEMA_VERSION = "dom_calibration_sample_set.v2";
  const LEGACY_SAMPLE_SET_SCHEMA_VERSION = "dom_calibration_sample_set.v1";
  const EVIDENCE_STATUS = "CALIBRATION_EVIDENCE_INSUFFICIENT";
  const PHASE_STATUS = "M2_A2_CURRENT_VISIBLE_CANDIDATE_LIST_READY";
  const DETAIL_PHASE_STATUS = "M2_A2_DETECTOR_LEDGER_UI_SEMANTICS_LAYOUT_SHADOW_READY";
  const NEXT_REQUIRED_STATUS = "WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST";
  const ADDITIONAL_EVIDENCE_REQUIRED_STATUS = "WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST";
  const DETAIL_NEXT_REQUIRED_STATUS = "WAITING_FOR_CANDIDATE_DETAIL_LAYOUT_SHADOW_PAIRED_MANUAL_RETEST";
  const MAX_STRING_LENGTH = 800;
  const MAX_ARRAY_LENGTH = 100;
  const MAX_OBJECT_KEYS = 180;
  const MAX_DEPTH = 9;
  const LIST_SCENES = Object.freeze(["CURRENT_JOB_RECOMMENDED", "CURRENT_JOB_LATEST", "OTHER_JOB_LIST"]);
  const CURRENT_LIST_SCOPE = "CURRENT_VISIBLE_CANDIDATE_LIST";
  const CURRENT_DETAIL_SCOPE = "CURRENT_VISIBLE_CANDIDATE_DETAIL";
  const LEGACY_DETAIL_SCOPE = "CANDIDATE_DETAIL";
  const LIST_COMPLETE_SAMPLE_TARGET = 2;
  const CURRENT_SCANNER_VERSION = "m2a-readonly-scanner-v9";
  const INVALIDATED_SCANNER_VERSION = "m2a-readonly-scanner-v3";
  const CURRENT_CARD_BOUNDARY_ALGORITHM_VERSION = "card-boundary-count-only-v2";
  const LIST_EXTRACTION_MODE = "COUNT_ONLY";
  const FIELD_EVIDENCE_STATUS = "NOT_REQUIRED_FOR_CANDIDATE_LIST";
  const DETAIL_FIELD_EVIDENCE_STATUS = "DETAIL_FIELD_EVIDENCE_INSUFFICIENT";
  const LEGACY_DETAIL_ROOT_EVIDENCE_STATUS = "DETAIL_ROOT_OBSERVED_NOT_FROZEN";
  const DETAIL_ROOT_NOT_OBSERVED_STATUS = "DETAIL_ROOT_NOT_OBSERVED";
  const DETAIL_ROOT_AMBIGUOUS_STATUS = "DETAIL_ROOT_AMBIGUOUS";
  const DETAIL_ROOT_EVIDENCE_STATUS = "DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN";
  const INVALIDATED_ALGORITHM_REASON = "INVALIDATED_BY_CARD_BOUNDARY_ALGORITHM_UPDATE";
  const PREVIOUS_ANCESTOR_ALGORITHM_REASON = "PREVIOUS_ANCESTOR_ALGORITHM_NOT_COUNTED";
  const POST_COMPLETION_LIST_OBSERVATION_REASON = "POST_COMPLETION_LIST_OBSERVATION_NOT_COUNTED";

  const V1_TOP_LEVEL_KEYS = new Set([
    "schema_version",
    "captured_at",
    "page_kind",
    "page_origin",
    "path_template",
    "title_type",
    "frame_count",
    "frames",
    "candidate_card_count",
    "candidate_card_selector_candidates",
    "fields",
    "platform_id",
    "greeting_control",
    "selector_status",
    "real_selector_frozen",
    "calibration_evidence_obtained",
    "privacy_rules",
    "filtered_fields",
    "unknowns",
    "scanner_version",
    "privacy_validation_result",
  ]);

  const V2_EXTRA_TOP_LEVEL_KEYS = new Set([
    "report_family",
    "sample_id",
    "evidence_schema_version",
    "phase_status",
    "next_required_status",
    "evidence_status",
    "evidence_collection_ready",
    "source_report_schema_version",
    "candidate_card_evidence",
    "greeting_control_evidence",
    "page_classifier_evidence",
    "field_evidence",
    "evidence_summary",
    "multi_sample_guidance",
  ]);

  const V3_EXTRA_TOP_LEVEL_KEYS = new Set([
    "scanner_page_state",
    "visible_candidate_card_count",
    "hidden_candidate_node_count",
    "manual_calibration",
    "calibration_context",
  ]);

  const V4_EXTRA_TOP_LEVEL_KEYS = new Set([
    "candidate_card_boundary_status",
    "card_boundary_algorithm_version",
    "card_instances_detected",
    "real_candidate_card_selector",
  ]);

  const V5_EXTRA_TOP_LEVEL_KEYS = new Set([
    "list_extraction_mode",
    "field_evidence_status",
    "scene_tab_activation_probe",
    "list_scope",
    "list_scope_match",
    "list_subtype",
    "list_subtype_reason_code",
    "list_subtype_required_for_counting",
    "detail_scope",
    "detail_scope_match",
    "detail_root_evidence",
    "detail_field_allowlist",
    "composite_page_model",
    "base_surface_state",
    "detail_overlay_state",
    "field_execution_gate",
    "paired_overlay_probe",
    "detail_layout_shadow_detector",
    "candidate_visible_fields_pipeline",
  ]);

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

  function cloneWithoutVolatile(value) {
    if (Array.isArray(value)) return value.map((item) => cloneWithoutVolatile(item));
    if (!isPlainObject(value)) return value;
    return Object.keys(value).sort().reduce((result, key) => {
      if (["captured_at", "privacy_validation_result", "sample_id", "evidence_summary"].includes(key)) return result;
      result[key] = cloneWithoutVolatile(value[key]);
      return result;
    }, {});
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

  function privacyScan(value) {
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
    function visit(item, path, depth) {
      if (item == null || depth > MAX_DEPTH) return;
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
        if (item.length > MAX_STRING_LENGTH) blocked.add("overlong_text");
      } else if (Array.isArray(item)) {
        item.forEach((child, index) => visit(child, `${path}[${index}]`, depth + 1));
      } else if (isPlainObject(item)) {
        Object.keys(item).forEach((key) => {
          const nextPath = path ? `${path}.${key}` : key;
          const classTokenKey = /stable_class_tokens/i.test(key);
          const parserLedgerMetricKey = /^candidate_visible_fields_pipeline(?:\.|$)/.test(nextPath)
            && (/(_count|_counts|_status|_reason|_reason_code|_stage|_version)$/.test(key)
              || /^(schema_version|captured_at|parser_version|provenance_consistent|text_exported|selector_exported|dom_exported)$/.test(key));
          if (!classTokenKey && !parserLedgerMetricKey && /innerhtml|innertext|outerhtml|fulldom|full_card_text|candidate_text|candidate_name|job_name|company_name|cookie|token|storage|headers|screenshot/i.test(key)) {
            blocked.add(`forbidden_key:${key}`);
          }
          visit(item[key], nextPath, depth + 1);
        });
      }
    }
    visit(value, "", 0);
    return { ok: blocked.size === 0, blocked_categories: Array.from(blocked).sort() };
  }

  function validateShapeLimits(value, path = "", depth = 0, errors = []) {
    if (depth > MAX_DEPTH) {
      errors.push(`${path || "root"} exceeds max depth`);
      return errors;
    }
    if (typeof value === "string" && value.length > MAX_STRING_LENGTH) {
      errors.push(`${path || "root"} exceeds max string length`);
      return errors;
    }
    if (Array.isArray(value)) {
      if (value.length > MAX_ARRAY_LENGTH) errors.push(`${path || "root"} exceeds max array length`);
      value.forEach((item, index) => validateShapeLimits(item, `${path}[${index}]`, depth + 1, errors));
      return errors;
    }
    if (isPlainObject(value)) {
      const keys = Object.keys(value);
      if (keys.length > MAX_OBJECT_KEYS) errors.push(`${path || "root"} exceeds max object keys`);
      keys.forEach((key) => validateShapeLimits(value[key], path ? `${path}.${key}` : key, depth + 1, errors));
    }
    return errors;
  }

  function allowedTopLevelKeys(schemaVersion) {
    if (schemaVersion === LEGACY_REPORT_SCHEMA_VERSION) return V1_TOP_LEVEL_KEYS;
    if ([OLDER_REPORT_SCHEMA_VERSION, LEGACY_V3_REPORT_SCHEMA_VERSION, PREVIOUS_REPORT_SCHEMA_VERSION, REPORT_SCHEMA_VERSION].includes(schemaVersion)) {
      const keys = new Set(V1_TOP_LEVEL_KEYS);
      V2_EXTRA_TOP_LEVEL_KEYS.forEach((key) => keys.add(key));
      if ([LEGACY_V3_REPORT_SCHEMA_VERSION, PREVIOUS_REPORT_SCHEMA_VERSION, REPORT_SCHEMA_VERSION].includes(schemaVersion)) {
        V3_EXTRA_TOP_LEVEL_KEYS.forEach((key) => keys.add(key));
      }
      if ([PREVIOUS_REPORT_SCHEMA_VERSION, REPORT_SCHEMA_VERSION].includes(schemaVersion)) {
        V4_EXTRA_TOP_LEVEL_KEYS.forEach((key) => keys.add(key));
      }
      if (schemaVersion === REPORT_SCHEMA_VERSION) {
        V5_EXTRA_TOP_LEVEL_KEYS.forEach((key) => keys.add(key));
      }
      return keys;
    }
    return new Set();
  }

  function validateCalibrationReportInput(report) {
    if (!isPlainObject(report)) return { ok: false, error_code: "REPORT_NOT_OBJECT", errors: ["report must be object"] };
    const schema = report.schema_version;
    if (![LEGACY_REPORT_SCHEMA_VERSION, OLDER_REPORT_SCHEMA_VERSION, LEGACY_V3_REPORT_SCHEMA_VERSION, PREVIOUS_REPORT_SCHEMA_VERSION, REPORT_SCHEMA_VERSION].includes(schema)) {
      return { ok: false, error_code: "UNSUPPORTED_REPORT_SCHEMA", errors: [`unsupported schema_version ${schema || "UNKNOWN"}`] };
    }
    const allowed = allowedTopLevelKeys(schema);
    const unknownKeys = Object.keys(report).filter((key) => !allowed.has(key));
    const limitErrors = validateShapeLimits(report);
    const declaredPrivacy = report.privacy_validation_result || { ok: false, blocked_categories: ["missing_privacy_validation_result"] };
    const computedPrivacy = privacyScan(report);
    const errors = [];
    if (unknownKeys.length) errors.push(`unknown top-level fields: ${unknownKeys.join(", ")}`);
    if (limitErrors.length) errors.push(...limitErrors);
    if (!declaredPrivacy || declaredPrivacy.ok !== true || computedPrivacy.ok !== true) errors.push("privacy validation failed");
    if (report.real_selector_frozen === true) errors.push("real_selector_frozen must remain false in M2-A.2");
    if (schema === OLDER_REPORT_SCHEMA_VERSION && report.evidence_collection_ready !== true) {
      errors.push("v2 report must declare evidence_collection_ready=true");
    }
    if (schema === LEGACY_V3_REPORT_SCHEMA_VERSION || schema === PREVIOUS_REPORT_SCHEMA_VERSION || schema === REPORT_SCHEMA_VERSION) {
      if (report.evidence_collection_ready !== true) errors.push(`${schema} report must declare evidence_collection_ready=true`);
      if (!isPlainObject(report.manual_calibration)) errors.push(`${schema} report must include manual_calibration`);
      if (!isPlainObject(report.calibration_context)) errors.push(`${schema} report must include calibration_context`);
    }
    if (schema === REPORT_SCHEMA_VERSION) {
      if (report.scanner_version !== CURRENT_SCANNER_VERSION) errors.push("v5 scanner_version is not current");
      if (report.card_boundary_algorithm_version !== CURRENT_CARD_BOUNDARY_ALGORITHM_VERSION) errors.push("v5 card boundary algorithm version is not current");
      if (report.list_extraction_mode !== LIST_EXTRACTION_MODE) errors.push("v5 list_extraction_mode must be COUNT_ONLY");
      if (![FIELD_EVIDENCE_STATUS, DETAIL_FIELD_EVIDENCE_STATUS].includes(report.field_evidence_status)) errors.push("v5 field_evidence_status is invalid");
      if (!["VALID", "INVALID", "UNKNOWN"].includes(report.candidate_card_boundary_status)) errors.push("v5 candidate_card_boundary_status is invalid");
      if (report.candidate_card_boundary_status !== "VALID" && report.visible_candidate_card_count !== "UNKNOWN") {
        errors.push("v5 invalid or unknown card boundary must use UNKNOWN visible_candidate_card_count");
      }
      if (report.candidate_card_boundary_status === "VALID" && !Number.isFinite(Number(report.visible_candidate_card_count))) {
        errors.push("v5 valid card boundary must include numeric visible_candidate_card_count");
      }
    }
    if (errors.length) {
      return {
        ok: false,
        error_code: errors.some((item) => item.includes("privacy")) ? "PRIVACY_VALIDATION_FAILED" : "CALIBRATION_REPORT_REJECTED",
        errors,
        blocked_categories: Array.from(new Set([]
          .concat(declaredPrivacy && declaredPrivacy.blocked_categories ? declaredPrivacy.blocked_categories : [])
          .concat(computedPrivacy.blocked_categories || []))).sort(),
      };
    }
    return { ok: true, schema_version: schema };
  }

  function selectorList(report, key) {
    if (key === "cards") {
      const v2 = report.candidate_card_evidence && report.candidate_card_evidence.selector_observations;
      return Array.isArray(v2) ? v2 : (Array.isArray(report.candidate_card_selector_candidates) ? report.candidate_card_selector_candidates : []);
    }
    if (key === "greeting") {
      const v2 = report.greeting_control_evidence && report.greeting_control_evidence.selector_observations;
      if (Array.isArray(v2)) return v2;
      const legacy = report.greeting_control && report.greeting_control.selector_candidates;
      return Array.isArray(legacy) ? legacy : [];
    }
    return [];
  }

  function isUsableSelectorExpression(expression) {
    const value = String(expression || "").trim();
    if (!value) return false;
    if (/^(UNKNOWN|NULL|NONE|N\/A|NA)$/i.test(value)) return false;
    if (/(_not_|_failed|invalid|unsupported|reason)$/i.test(value)) return false;
    return true;
  }

  function genericAnchorRejected(report) {
    const count = Number(report.greeting_control && report.greeting_control.count ? report.greeting_control.count : 0);
    return selectorList(report, "greeting").some((item) => {
      const expression = String(item && item.expression ? item.expression : "");
      const globalCount = Number(item && (item.global_match_count || item.match_count || 0));
      return ["a", "button"].includes(expression) && globalCount > Math.max(count, 1);
    });
  }

  function pageClassifierStatus(report) {
    if (report.schema_version === REPORT_SCHEMA_VERSION && report.page_classifier_evidence) {
      return report.page_classifier_evidence.status || "UNKNOWN";
    }
    const originOk = report.page_origin === "https://www.zhipin.com";
    const pathSignal = report.path_template === "/web/chat/recommend" || /\/web\/.*recommend/.test(String(report.path_template || ""));
    const structural = Number(report.candidate_card_count || 0) > 0
      || Number(report.greeting_control && report.greeting_control.count ? report.greeting_control.count : 0) > 0;
    if (originOk && pathSignal && structural) return "STRUCTURAL_EVIDENCE_OBSERVED_NOT_FROZEN";
    if (originOk || pathSignal || report.title_type) return "PATH_OR_TITLE_ONLY_INSUFFICIENT";
    return "UNKNOWN";
  }

  function sceneMatchesPageState(scene, pageState, visibleCardCount, scannerScene = "UNKNOWN") {
    if (scene === CURRENT_LIST_SCOPE) return pageState === "candidate_list";
    if (LIST_SCENES.includes(scene)) return pageState === "candidate_list" && scannerScene === scene;
    if (isDetailScene(scene)) return pageState === "candidate_detail" || pageState === "candidate_list_with_detail";
    if (scene === "EMPTY_OR_LOADING") return pageState === "unknown" && Number(visibleCardCount || 0) === 0;
    return false;
  }

  function isDetailScene(scene) {
    return scene === CURRENT_DETAIL_SCOPE || scene === LEGACY_DETAIL_SCOPE;
  }

  function normalizeManualScene(value) {
    const scene = String(value || "").trim();
    if (scene === "CURRENT_JOB_RECOMMENDED" || scene === "CURRENT_JOB_LATEST") return CURRENT_LIST_SCOPE;
    if (isDetailScene(scene)) return CURRENT_DETAIL_SCOPE;
    if (scene === CURRENT_LIST_SCOPE || scene === "EMPTY_OR_LOADING" || scene === "OTHER") return scene;
    return "OTHER";
  }

  function normalizeListScope(value) {
    return String(value || "").trim() === CURRENT_LIST_SCOPE ? CURRENT_LIST_SCOPE : "OTHER";
  }

  function normalizeDetailScope(value) {
    return isDetailScene(String(value || "").trim()) ? CURRENT_DETAIL_SCOPE : "OTHER";
  }

  function listSubtypeFromScannerScene(scannerScene, reasonCode = "") {
    if (scannerScene === "CURRENT_JOB_RECOMMENDED") return "RECOMMENDED";
    if (scannerScene === "CURRENT_JOB_LATEST") return "LATEST";
    if (reasonCode === "scene_tab_state_ambiguous") return "AMBIGUOUS";
    return "UNKNOWN";
  }

  function currentListScopeMatch(report, rawManualScene, manualScene, scannerPageState, visibleCount, scannerScene) {
    const context = report.calibration_context || {};
    if (report.list_scope === CURRENT_LIST_SCOPE || context.list_scope === CURRENT_LIST_SCOPE || rawManualScene === CURRENT_LIST_SCOPE) {
      return scannerPageState === "candidate_list";
    }
    return LIST_SCENES.includes(rawManualScene)
      && report.manual_calibration
      && report.manual_calibration.scene_match === true
      && sceneMatchesPageState(rawManualScene, scannerPageState, visibleCount === "UNKNOWN" ? 0 : visibleCount, scannerScene);
  }

  function normalizedSampleContextKey(sample) {
    if (!sample || sample.counts_for_current_evidence !== true) return "";
    const context = sample.context_key || {};
    return stableStringify({
      list_scope: normalizeListScope(sample.list_scope || context.list_scope || sample.manual_scene),
      scanner_page_state: sample.scanner_page_state || context.scanner_page_state || "unknown",
      path_template: sample.path_template || context.path_template || "UNKNOWN",
      frame_structure_summary: context.frame_structure_summary || [],
      visible_card_count_bucket: context.visible_card_count_bucket || "UNKNOWN",
      redacted_structure_fingerprint: context.redacted_structure_fingerprint || String(sample.report_fingerprint || "").slice(0, 32),
      scanner_version: sample.scanner_version || context.scanner_version || "UNKNOWN",
      report_schema_version: sample.schema_version || context.report_schema_version || "UNKNOWN",
      evidence_schema_version: sample.evidence_schema_version || context.evidence_schema_version || "UNKNOWN",
      card_boundary_algorithm_version: sample.card_boundary_algorithm_version || context.card_boundary_algorithm_version || "UNKNOWN",
      list_extraction_mode: sample.list_extraction_mode || context.list_extraction_mode || "UNKNOWN",
    });
  }

  function normalizedDetailSampleContextKey(sample) {
    if (!sample || sample.counts_for_candidate_detail_evidence !== true) return "";
    const context = sample.detail_context_key || sample.context_key || {};
    return stableStringify({
      detail_scope: normalizeDetailScope(sample.detail_scope || context.detail_scope || sample.manual_scene),
      scanner_page_state: sample.scanner_page_state || context.scanner_page_state || "unknown",
      path_template: sample.path_template || context.path_template || "UNKNOWN",
      frame_structure_summary: context.frame_structure_summary || [],
      redacted_structure_fingerprint: context.redacted_structure_fingerprint || String(sample.report_fingerprint || "").slice(0, 32),
      detail_root_status: sample.detail_root_status || context.detail_root_status || "UNKNOWN",
      detail_field_evidence_status: sample.detail_field_evidence_status || context.detail_field_evidence_status || "UNKNOWN",
      detail_field_assignment_algorithm_version: sample.detail_field_assignment_algorithm_version || context.detail_field_assignment_algorithm_version || "UNKNOWN",
      scanner_version: sample.scanner_version || context.scanner_version || "UNKNOWN",
      report_schema_version: sample.schema_version || context.report_schema_version || "UNKNOWN",
      evidence_schema_version: sample.evidence_schema_version || context.evidence_schema_version || "UNKNOWN",
    });
  }

  function trustedVisibleCardCount(report) {
    const value = report && report.visible_candidate_card_count;
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value !== "UNKNOWN" && Number.isFinite(Number(value))) return Number(value);
    return "UNKNOWN";
  }

  function legacyNotCountedReason(report) {
    if (report && report.schema_version === LEGACY_V3_REPORT_SCHEMA_VERSION && report.scanner_version === INVALIDATED_SCANNER_VERSION) {
      return INVALIDATED_ALGORITHM_REASON;
    }
    if (report && report.schema_version === PREVIOUS_REPORT_SCHEMA_VERSION) return PREVIOUS_ANCESTOR_ALGORITHM_REASON;
    return "legacy_scanner_schema_not_counted";
  }

  function legacySampleFromReport(report, fingerprint) {
    const sampleId = typeof report.sample_id === "string" && report.sample_id
      ? report.sample_id
      : `legacy-${fingerprint.slice(0, 16)}`;
    const reason = legacyNotCountedReason(report);
    return {
      sample_id: sampleId,
      report_fingerprint: fingerprint,
      schema_version: report.schema_version,
      scanner_version: report.scanner_version || "UNKNOWN",
      card_boundary_algorithm_version: report.card_boundary_algorithm_version || "UNKNOWN",
      list_extraction_mode: report.list_extraction_mode || "UNKNOWN",
      field_evidence_status: report.field_evidence_status || "UNKNOWN",
      captured_at: report.captured_at || "",
      page_origin: report.page_origin || "UNKNOWN",
      path_template: report.path_template || "UNKNOWN",
      page_kind: report.page_kind || "UNKNOWN",
      scanner_page_state: report.page_kind || "UNKNOWN",
      manual_scene: "LEGACY_UNSPECIFIED",
      scene_match: false,
      counts_for_current_evidence: false,
      not_counted_reason: reason,
      invalidated_by_algorithm_update: reason === INVALIDATED_ALGORITHM_REASON,
      previous_ancestor_algorithm_sample: reason === PREVIOUS_ANCESTOR_ALGORITHM_REASON,
      candidate_card_boundary_status: report.candidate_card_boundary_status || "UNKNOWN",
      context_key_hash: `legacy-${fingerprint.slice(0, 32)}`,
      candidate_card_count: Number(report.candidate_card_count || 0),
      visible_candidate_card_count: trustedVisibleCardCount(report) === "UNKNOWN" ? Number(report.candidate_card_count || 0) : trustedVisibleCardCount(report),
      privacy_ok: report.privacy_validation_result && report.privacy_validation_result.ok === true,
      card_selector_expressions: selectorList(report, "cards").map((item) => String(item && item.expression ? item.expression : "UNKNOWN")).filter(isUsableSelectorExpression).slice(0, 12),
      greeting_selector_expressions: selectorList(report, "greeting").map((item) => String(item && item.expression ? item.expression : "UNKNOWN")).filter(isUsableSelectorExpression).slice(0, 12),
      generic_anchor_rejected: genericAnchorRejected(report),
      page_classifier_status: pageClassifierStatus(report),
      unknowns: Array.isArray(report.unknowns) ? report.unknowns.slice(0, 20) : [],
    };
  }

  async function currentSampleFromReport(report, fingerprint) {
    const context = report.calibration_context || {};
    const manual = report.manual_calibration || {};
    const scannerPageState = context.scanner_page_state || report.scanner_page_state || report.page_kind || "unknown";
    const scannerScene = context.scanner_scene || manual.scanner_scene || "UNKNOWN";
    const scannerSceneReasonCode = context.scanner_scene_reason_code || report.list_subtype_reason_code || "scene_subtype_not_detected";
    const visibleCount = trustedVisibleCardCount(report);
    const rawManualScene = context.raw_manual_scene || manual.raw_scene || context.manual_scene || manual.scene || "OTHER";
    const manualScene = normalizeManualScene(context.manual_scene || manual.scene || rawManualScene);
    const detailScope = normalizeDetailScope(report.detail_scope || context.detail_scope || manual.detail_scope || rawManualScene || manualScene);
    const isDetailReport = detailScope === CURRENT_DETAIL_SCOPE || manualScene === CURRENT_DETAIL_SCOPE;
    const listScope = !isDetailReport && currentListScopeMatch(report, rawManualScene, manualScene, scannerPageState, visibleCount, scannerScene) ? CURRENT_LIST_SCOPE : normalizeListScope(context.list_scope || report.list_scope || manual.list_scope);
    const listScopeMatch = !isDetailReport && listScope === CURRENT_LIST_SCOPE && scannerPageState === "candidate_list";
    const listSubtype = context.list_subtype || report.list_subtype || listSubtypeFromScannerScene(scannerScene, scannerSceneReasonCode);
    const detailRoot = report.detail_root_evidence || {};
    const rootStatus = String(detailRoot.status || "UNKNOWN");
    const detailRootObservedForScope = [DETAIL_ROOT_EVIDENCE_STATUS, DETAIL_ROOT_AMBIGUOUS_STATUS, LEGACY_DETAIL_ROOT_EVIDENCE_STATUS].includes(rootStatus);
    const detailRootQualified = rootStatus === DETAIL_ROOT_EVIDENCE_STATUS && detailRoot.detail_root_qualified === true;
    const detailFieldQualified = detailRootQualified && report.field_evidence && report.field_evidence.detail_field_qualified === true;
    const pairedDiagnostic = !!(report.paired_overlay_probe && typeof report.paired_overlay_probe === "object");
    const detailScopeMatch = isDetailReport
      && (report.detail_scope_match === true || manual.scene_match === true)
      && (scannerPageState === "candidate_detail" || scannerPageState === "candidate_list_with_detail")
      && detailRootObservedForScope;
    const sceneMatch = listScopeMatch || detailScopeMatch;
    const boundaryStatus = report.candidate_card_boundary_status
      || (report.candidate_card_evidence && report.candidate_card_evidence.boundary_status)
      || "UNKNOWN";
    const visibleCountTrusted = typeof visibleCount === "number" && Number.isFinite(visibleCount);
    const perCardCounts = report.greeting_control_evidence && Array.isArray(report.greeting_control_evidence.per_card_counts)
      ? report.greeting_control_evidence.per_card_counts.map((item) => Number(item.greeting_control_count || 0)).slice(0, 30)
      : [];
    const perCardCountsValid = perCardCounts.length > 0 && perCardCounts.every((count) => count === 0 || count === 1);
    const pageScopedSelectorUsed = report.greeting_control_evidence && report.greeting_control_evidence.page_scoped_selector_used === true;
    const privacyOk = report.privacy_validation_result && report.privacy_validation_result.ok === true;
    const boundaryCountsForEvidence = privacyOk
      && !pairedDiagnostic
      && boundaryStatus === "VALID"
      && visibleCountTrusted
      && perCardCountsValid
      && !pageScopedSelectorUsed
      && report.list_extraction_mode === LIST_EXTRACTION_MODE
      && report.field_evidence_status === FIELD_EVIDENCE_STATUS
      && report.scanner_version === CURRENT_SCANNER_VERSION
      && report.card_boundary_algorithm_version === CURRENT_CARD_BOUNDARY_ALGORITHM_VERSION;
    const detailObservationCountsForEvidence = privacyOk
      && !pairedDiagnostic
      && detailScopeMatch
      && report.field_evidence_status === DETAIL_FIELD_EVIDENCE_STATUS
      && report.scanner_version === CURRENT_SCANNER_VERSION
      && report.evidence_schema_version === "dom_calibration_evidence.v4"
      && report.real_selector_frozen !== true;
    const detailRootCountsForEvidence = detailObservationCountsForEvidence && detailRootQualified;
    const detailFieldCountsForEvidence = detailRootCountsForEvidence && detailFieldQualified;
    let notCountedReason = "";
    if (isDetailReport) {
      if (pairedDiagnostic) notCountedReason = "PAIRED_OVERLAY_DIAGNOSTIC_NOT_COUNTED";
      else if (!privacyOk) notCountedReason = "candidate_detail_privacy_validation_failed";
      else if (!detailScopeMatch) notCountedReason = detailRoot.reason_code || "candidate_detail_scope_mismatch";
      else if (report.field_evidence_status !== DETAIL_FIELD_EVIDENCE_STATUS) notCountedReason = "candidate_detail_structure_insufficient";
    } else if (!privacyOk) notCountedReason = "privacy_validation_failed";
    else if (boundaryStatus !== "VALID") notCountedReason = "candidate_card_boundary_not_valid";
    else if (!visibleCountTrusted) notCountedReason = "trusted_visible_card_count_unknown";
    else if (!perCardCountsValid) notCountedReason = "per_card_greeting_counts_invalid";
    else if (pageScopedSelectorUsed) notCountedReason = "page_scoped_greeting_selector_used";
    else if (report.list_extraction_mode !== LIST_EXTRACTION_MODE) notCountedReason = "list_extraction_mode_not_count_only";
    else if (report.field_evidence_status !== FIELD_EVIDENCE_STATUS) notCountedReason = "field_evidence_not_count_only";
    else if (!sceneMatch) notCountedReason = "manual_scene_does_not_match_scanner_page_state";
    const contextKey = {
      list_scope: listScope,
      scanner_page_state: scannerPageState,
      path_template: context.path_template || report.path_template || "UNKNOWN",
      frame_structure_summary: context.frame_structure_summary || [],
      visible_card_count_bucket: context.visible_card_count_bucket || "UNKNOWN",
      redacted_structure_fingerprint: context.redacted_structure_fingerprint || fingerprint.slice(0, 32),
      scanner_version: context.scanner_version || report.scanner_version || "UNKNOWN",
      report_schema_version: report.schema_version,
      evidence_schema_version: report.evidence_schema_version || "UNKNOWN",
      card_boundary_algorithm_version: context.card_boundary_algorithm_version || report.card_boundary_algorithm_version || "UNKNOWN",
      list_extraction_mode: context.list_extraction_mode || report.list_extraction_mode || "UNKNOWN",
    };
    const detailContextKey = {
      detail_scope: detailScope,
      scanner_page_state: scannerPageState,
      path_template: context.path_template || report.path_template || "UNKNOWN",
      frame_structure_summary: context.frame_structure_summary || [],
      redacted_structure_fingerprint: context.redacted_structure_fingerprint || fingerprint.slice(0, 32),
      detail_root_status: detailRoot.status || "UNKNOWN",
      detail_root_reason_code: detailRoot.reason_code || "",
      detail_field_evidence_status: report.field_evidence_status || "UNKNOWN",
      detail_field_assignment_algorithm_version: report.field_evidence && report.field_evidence.assignment_algorithm_version ? report.field_evidence.assignment_algorithm_version : "UNKNOWN",
      observed_allowed_field_count: report.field_evidence ? Number(report.field_evidence.observed_allowed_field_count || 0) : 0,
      scanner_version: context.scanner_version || report.scanner_version || "UNKNOWN",
      report_schema_version: report.schema_version,
      evidence_schema_version: report.evidence_schema_version || "UNKNOWN",
    };
    const contextKeyHash = await sha256Hex(stableStringify(contextKey));
    const detailContextKeyHash = await sha256Hex(stableStringify(detailContextKey));
    return {
      sample_id: typeof report.sample_id === "string" && report.sample_id ? report.sample_id : `count-only-${fingerprint.slice(0, 16)}`,
      sample_kind: isDetailReport ? "candidate_detail_readonly" : "candidate_list_count_only",
      report_fingerprint: fingerprint,
      schema_version: report.schema_version,
      scanner_version: report.scanner_version || "UNKNOWN",
      evidence_schema_version: report.evidence_schema_version || "UNKNOWN",
      card_boundary_algorithm_version: report.card_boundary_algorithm_version || "UNKNOWN",
      list_extraction_mode: report.list_extraction_mode || "UNKNOWN",
      field_evidence_status: report.field_evidence_status || "UNKNOWN",
      captured_at: report.captured_at || "",
      page_origin: report.page_origin || "UNKNOWN",
      path_template: report.path_template || "UNKNOWN",
      page_kind: report.page_kind || "unknown",
      scanner_page_state: scannerPageState,
      scanner_scene: scannerScene,
      manual_scene: manualScene,
      raw_manual_scene: rawManualScene,
      list_scope: listScope,
      list_scope_match: listScopeMatch,
      detail_scope: detailScope,
      detail_scope_match: detailScopeMatch,
      list_subtype: listSubtype,
      list_subtype_reason_code: scannerSceneReasonCode,
      list_subtype_required_for_counting: false,
      scene_match: sceneMatch,
      counts_for_current_evidence: !isDetailReport && listScopeMatch && boundaryCountsForEvidence,
      counts_for_candidate_detail_evidence: isDetailReport && detailObservationCountsForEvidence,
      counts_for_candidate_detail_root_evidence: isDetailReport && detailRootCountsForEvidence,
      counts_for_candidate_detail_field_evidence: isDetailReport && detailFieldCountsForEvidence,
      current_attempt_counted: (!isDetailReport && listScopeMatch && boundaryCountsForEvidence) || (isDetailReport && detailObservationCountsForEvidence),
      current_paired_diagnostic_counted: false,
      layout_shadow_latest_scan_counted: false,
      layout_shadow_authoritative_field_pipeline_affected: false,
      paired_diagnostic_evidence_obtained: pairedDiagnostic && report.paired_overlay_probe.paired_diagnostic_evidence_obtained === true,
      not_counted_reason: (!isDetailReport && listScopeMatch && boundaryCountsForEvidence) || (isDetailReport && detailObservationCountsForEvidence) ? "" : notCountedReason,
      context_key_hash: contextKeyHash,
      context_key: contextKey,
      detail_context_key_hash: detailContextKeyHash,
      detail_context_key: detailContextKey,
      candidate_card_boundary_status: boundaryStatus,
      detail_root_status: detailRoot.status || "UNKNOWN",
      detail_root_reason_code: detailRoot.reason_code || "",
      detail_field_evidence_status: report.field_evidence_status || "UNKNOWN",
      detail_field_assignment_algorithm_version: report.field_evidence && report.field_evidence.assignment_algorithm_version ? report.field_evidence.assignment_algorithm_version : "UNKNOWN",
      composite_page_model: report.composite_page_model || context.composite_page_model || "UNKNOWN",
      base_surface_state: report.base_surface_state || context.base_surface_state || "UNKNOWN",
      detail_overlay_state: report.detail_overlay_state || context.detail_overlay_state || "UNKNOWN",
      field_execution_gate: report.field_execution_gate || context.field_execution_gate || "UNKNOWN",
      field_probe_execution_status: report.field_evidence && report.field_evidence.field_probe_execution_status ? report.field_evidence.field_probe_execution_status : "UNKNOWN",
      field_probe_execution_reason_code: report.field_evidence && report.field_evidence.field_probe_execution_reason_code ? report.field_evidence.field_probe_execution_reason_code : "",
      detail_observed_allowed_field_count: report.field_evidence ? Number(report.field_evidence.observed_allowed_field_count || 0) : 0,
      candidate_card_count: visibleCount,
      visible_candidate_card_count: visibleCount,
      hidden_candidate_node_count: Number(report.hidden_candidate_node_count || 0),
      privacy_ok: privacyOk,
      card_selector_expressions: selectorList(report, "cards").map((item) => String(item && item.expression ? item.expression : "UNKNOWN")).filter(isUsableSelectorExpression).slice(0, 12),
      greeting_selector_expressions: selectorList(report, "greeting").map((item) => String(item && item.expression ? item.expression : "UNKNOWN")).filter(isUsableSelectorExpression).slice(0, 12),
      per_card_greeting_counts: perCardCounts,
      generic_anchor_rejected: genericAnchorRejected(report),
      page_classifier_status: pageClassifierStatus(report),
      unknowns: Array.isArray(report.unknowns) ? report.unknowns.slice(0, 20) : [],
    };
  }

  async function normalizeReportToSample(report) {
    const validation = validateCalibrationReportInput(report);
    if (!validation.ok) return validation;
    const canonical = stableStringify(cloneWithoutVolatile(report));
    const fingerprint = await sha256Hex(canonical);
    if (report.schema_version !== REPORT_SCHEMA_VERSION) {
      return { ok: true, sample: legacySampleFromReport(report, fingerprint) };
    }
    return { ok: true, sample: await currentSampleFromReport(report, fingerprint) };
  }

  function listCalibrationStatus(currentSamples) {
    if (currentSamples.length >= LIST_COMPLETE_SAMPLE_TARGET) return "COMPLETE";
    if (currentSamples.length > 0) return "WAITING_FOR_MORE_SAMPLES";
    return "NOT_STARTED";
  }

  function detailCalibrationStatus(detailSamples, currentSamples) {
    if (detailSamples.length > 0) return "DETAIL_SAMPLE_OBSERVED_REVIEW_REQUIRED";
    return listCalibrationStatus(currentSamples) === "COMPLETE" ? "WAITING_FOR_FIRST_MANUAL_SAMPLE" : "NOT_STARTED";
  }

  function nextSuggestedScene(currentSamples) {
    if (listCalibrationStatus(currentSamples) === "COMPLETE") return CURRENT_DETAIL_SCOPE;
    return currentSamples.length > 0
      ? "ANOTHER_INDEPENDENT_CURRENT_VISIBLE_CANDIDATE_LIST_SAMPLE"
      : CURRENT_LIST_SCOPE;
  }

  function uniqueCurrentSamples(samples) {
    return uniqueCurrentSampleCandidates(samples).slice(0, LIST_COMPLETE_SAMPLE_TARGET);
  }

  function sampleSortKey(sample) {
    return `${sample && sample.captured_at ? sample.captured_at : ""}|${sample && sample.sample_id ? sample.sample_id : ""}|${sampleIdentity(sample)}`;
  }

  function latestSample(samples) {
    const items = Array.isArray(samples) ? samples.filter(Boolean).slice() : [];
    if (!items.length) return null;
    return items.sort((first, second) => sampleSortKey(first).localeCompare(sampleSortKey(second)))[items.length - 1];
  }

  function uniqueCurrentSampleCandidates(samples) {
    const seen = new Set();
    return samples.filter((sample) => {
      if (!sample.counts_for_current_evidence) return false;
      const key = normalizedSampleContextKey(sample) || sample.context_key_hash;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).sort((first, second) => {
      return sampleSortKey(first).localeCompare(sampleSortKey(second));
    });
  }

  function sampleIdentity(sample) {
    if (!sample) return "";
    return sample.report_fingerprint || sample.sample_id || sample.context_key_hash || sample.detail_context_key_hash || "";
  }

  function sampleInSet(sample, items) {
    const identity = sampleIdentity(sample);
    if (!identity) return false;
    return (items || []).some((item) => sampleIdentity(item) === identity);
  }

  function postCompletionListObservationSamples(samples, acceptedCurrentSamples) {
    const acceptedIdentities = new Set((acceptedCurrentSamples || []).map(sampleIdentity).filter(Boolean));
    const seen = new Set();
    const result = [];
    (samples || []).forEach((sample) => {
      const identity = sampleIdentity(sample);
      if (!identity || acceptedIdentities.has(identity) || seen.has(identity)) return;
      const isCurrentCandidate = sample.counts_for_current_evidence === true;
      const isMarkedObservation = sample.post_completion_list_observation === true
        || sample.not_counted_reason === POST_COMPLETION_LIST_OBSERVATION_REASON;
      if (!isCurrentCandidate && !isMarkedObservation) return;
      result.push({
        ...sample,
        counts_for_current_evidence: false,
        post_completion_list_observation: true,
        not_counted_reason: POST_COMPLETION_LIST_OBSERVATION_REASON,
      });
      seen.add(identity);
    });
    return result;
  }

  function uniqueDetailSamplesForFlag(samples, flagName) {
    const seen = new Set();
    return samples.filter((sample) => {
      if (sample[flagName] !== true) return false;
      const key = normalizedDetailSampleContextKey(sample) || sample.detail_context_key_hash;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function uniqueDetailSamples(samples) {
    return uniqueDetailSamplesForFlag(samples, "counts_for_candidate_detail_evidence");
  }

  function summarizeSamples(samples, duplicateCount = 0, duplicateBreakdown = {}) {
    const normalized = Array.isArray(samples) ? samples : [];
    const latest = latestSample(normalized);
    const currentCandidates = uniqueCurrentSampleCandidates(normalized);
    const currentSamples = currentCandidates.slice(0, LIST_COMPLETE_SAMPLE_TARGET);
    const postCompletionListObservations = postCompletionListObservationSamples(normalized, currentSamples);
    const detailSamples = uniqueDetailSamples(normalized);
    const detailRootSamples = uniqueDetailSamplesForFlag(normalized, "counts_for_candidate_detail_root_evidence");
    const detailFieldSamples = uniqueDetailSamplesForFlag(normalized, "counts_for_candidate_detail_field_evidence");
    const currentListStatus = listCalibrationStatus(currentSamples);
    const currentDetailStatus = detailCalibrationStatus(detailSamples, currentSamples);
    const listComplete = currentListStatus === "COMPLETE";
    const invalidatedAlgorithmCount = normalized.filter((sample) => (
      sample.invalidated_by_algorithm_update === true
      || sample.not_counted_reason === INVALIDATED_ALGORITHM_REASON
    )).length;
    const legacyCount = normalized.filter((sample) => (
      sample.counts_for_current_evidence !== true
      && sample.schema_version !== REPORT_SCHEMA_VERSION
      && sample.not_counted_reason !== INVALIDATED_ALGORITHM_REASON
      && sample.invalidated_by_algorithm_update !== true
    )).length;
    const notCountedCurrentCount = normalized.filter((sample) => sample.schema_version === REPORT_SCHEMA_VERSION && sample.counts_for_current_evidence !== true).length;
    const unknowns = Array.from(new Set(normalized.flatMap((sample) => sample.unknowns || []))).sort();
    const selectorExpressions = currentSamples.flatMap((sample) => sample.card_selector_expressions || []);
    const uniqueCardSelectors = Array.from(new Set(selectorExpressions)).filter(isUsableSelectorExpression);
    const singleSample = currentSamples.length < 2;
    const genericAnchorRejectedAny = currentSamples.some((sample) => sample.generic_anchor_rejected);
    const anyPerCardTooWide = currentSamples.some((sample) => (sample.per_card_greeting_counts || []).some((count) => count > 1));
    const latestPostCompletionListObservation = latest ? sampleInSet(latest, postCompletionListObservations) : false;
    const latestScanCounted = latest ? sampleInSet(latest, currentSamples) : false;
    const latestBoundaryStatus = latest
      ? (latest.candidate_card_boundary_status || (latest.invalidated_by_algorithm_update ? "INVALID" : "UNKNOWN"))
      : "UNKNOWN";
    const boundaryStatusIsInvalid = latest
      && latest.counts_for_current_evidence !== true
      && (latestBoundaryStatus !== "VALID" || latest.not_counted_reason === INVALIDATED_ALGORITHM_REASON);
    const countedListScopes = Array.from(new Set(currentSamples.map((sample) => normalizeListScope(sample.list_scope || sample.manual_scene)).filter((scope) => scope === CURRENT_LIST_SCOPE))).sort();
    const legacyCountedManualScenes = Array.from(new Set(currentSamples
      .map((sample) => sample.raw_manual_scene || sample.manual_scene)
      .filter((scene) => LIST_SCENES.includes(scene)))).sort();
    const latestAuthoritativeDetailSample = latestSample(normalized.filter((sample) => (
      sample.sample_kind === "candidate_detail_readonly"
      && sample.paired_diagnostic_evidence_obtained !== true
    )));
    const latestAuthoritativeDetailScanCounted = latestAuthoritativeDetailSample
      ? latestAuthoritativeDetailSample.counts_for_candidate_detail_evidence === true
      : "UNKNOWN";
    const historicalPairedDiagnosticObtained = normalized.some((sample) => sample.paired_diagnostic_evidence_obtained === true);
    const currentImplementationRetestCompleted = normalized.some((sample) => sample.current_implementation_manual_retest_completed === true);
    return {
      schema_version: SAMPLE_SET_SCHEMA_VERSION,
      phase_status: listComplete ? DETAIL_PHASE_STATUS : PHASE_STATUS,
      evidence_status: EVIDENCE_STATUS,
      next_required_status: listComplete
        ? DETAIL_NEXT_REQUIRED_STATUS
        : (currentSamples.length > 0 ? ADDITIONAL_EVIDENCE_REQUIRED_STATUS : NEXT_REQUIRED_STATUS),
      real_selector_frozen: false,
      list_calibration_status: currentListStatus,
      detail_calibration_status: currentDetailStatus,
      independent_sample_count: currentSamples.length,
      valid_count_only_sample_count: currentSamples.length,
      post_completion_list_observation_count: postCompletionListObservations.length,
      detail_independent_sample_count: detailSamples.length,
      valid_candidate_detail_sample_count: detailSamples.length,
      detail_observation_sample_count: detailSamples.length,
      detail_root_qualified_sample_count: detailRootSamples.length,
      detail_field_qualified_sample_count: detailFieldSamples.length,
      list_extraction_mode: LIST_EXTRACTION_MODE,
      duplicate_sample_count: duplicateCount,
      list_duplicate_sample_count: Number(duplicateBreakdown.list_duplicate_sample_count || 0),
      detail_duplicate_sample_count: Number(duplicateBreakdown.detail_duplicate_sample_count || 0),
      legacy_sample_count: legacyCount,
      invalidated_algorithm_sample_count: invalidatedAlgorithmCount,
      not_counted_current_sample_count: notCountedCurrentCount,
      legacy_sample_warning: legacyCount > 0,
      invalidated_algorithm_sample_warning: invalidatedAlgorithmCount > 0,
      latest_privacy_ok: latest ? latest.privacy_ok === true : false,
      latest_page_kind: latest ? latest.page_kind : "unknown",
      latest_scanner_page_state: latest ? latest.scanner_page_state : "unknown",
      latest_manual_scene: latest ? latest.manual_scene : "OTHER",
      latest_raw_manual_scene: latest ? (latest.raw_manual_scene || latest.manual_scene || "OTHER") : "OTHER",
      latest_scene_match: latest ? latest.scene_match === true : false,
      latest_list_scope: latest ? normalizeListScope(latest.list_scope || latest.manual_scene) : "OTHER",
      latest_list_scope_match: latest ? latest.list_scope_match === true : false,
      latest_detail_scope: latest ? normalizeDetailScope(latest.detail_scope || latest.manual_scene) : "OTHER",
      latest_detail_scope_match: latest ? latest.detail_scope_match === true : false,
      latest_list_subtype: latest ? (latest.list_subtype || "UNKNOWN") : "UNKNOWN",
      latest_scan_counted: latestScanCounted,
      latest_post_completion_list_observation: latestPostCompletionListObservation,
      latest_detail_scan_counted: latest ? latest.counts_for_candidate_detail_evidence === true : false,
      current_attempt_counted: latest ? (latestScanCounted || latest.counts_for_candidate_detail_evidence === true) : false,
      latest_authoritative_detail_scan_counted: latestAuthoritativeDetailScanCounted,
      current_paired_diagnostic_counted: false,
      layout_shadow_manual_retest_completed: false,
      layout_shadow_latest_scan_counted: false,
      layout_shadow_authoritative_field_pipeline_affected: false,
      latest_detail_root_qualified: latest ? latest.counts_for_candidate_detail_root_evidence === true : false,
      latest_detail_field_qualified: latest ? latest.counts_for_candidate_detail_field_evidence === true : false,
      paired_diagnostic_evidence_obtained: historicalPairedDiagnosticObtained || currentImplementationRetestCompleted,
      historical_paired_diagnostic_evidence_obtained: historicalPairedDiagnosticObtained,
      current_implementation_manual_retest_completed: currentImplementationRetestCompleted,
      latest_not_counted_reason: latestPostCompletionListObservation
        ? POST_COMPLETION_LIST_OBSERVATION_REASON
        : (latest && latest.counts_for_current_evidence !== true && latest.counts_for_candidate_detail_evidence !== true ? latest.not_counted_reason : ""),
      latest_visible_card_count: latest ? (latest.visible_candidate_card_count || latest.candidate_card_count || "UNKNOWN") : "UNKNOWN",
      latest_card_boundary_status: latestBoundaryStatus,
      latest_detail_root_status: latest ? latest.detail_root_status || "UNKNOWN" : "UNKNOWN",
      latest_detail_root_reason_code: latest ? latest.detail_root_reason_code || "" : "",
      latest_path_template: latest ? latest.path_template : "UNKNOWN",
      counted_list_scopes: countedListScopes,
      counted_manual_scenes: countedListScopes,
      legacy_counted_manual_scenes: legacyCountedManualScenes,
      next_suggested_scene: nextSuggestedScene(currentSamples),
      card_boundary_evidence_status: boundaryStatusIsInvalid
        ? "CANDIDATE_CARD_BOUNDARY_INVALID"
        : (listComplete ? "LIST_COUNT_ONLY_CALIBRATION_COMPLETE" : (singleSample ? "SINGLE_SAMPLE_INSUFFICIENT" : "MULTI_SAMPLE_REVIEW_REQUIRED")),
      greeting_control_evidence_status: genericAnchorRejectedAny
        ? "GENERIC_ANCHOR_REJECTED"
        : (boundaryStatusIsInvalid ? "CANDIDATE_CARD_BOUNDARY_INVALID" : (anyPerCardTooWide ? "CARD_BOUNDARY_TOO_WIDE" : (listComplete ? "LIST_COUNT_ONLY_CALIBRATION_COMPLETE" : (singleSample ? "SINGLE_SAMPLE_INSUFFICIENT" : "MULTI_SAMPLE_REVIEW_REQUIRED")))),
      page_classifier_evidence_status: latest ? latest.page_classifier_status : "UNKNOWN",
      field_evidence_status: listComplete ? DETAIL_FIELD_EVIDENCE_STATUS : FIELD_EVIDENCE_STATUS,
      unique_card_selector_candidate_count: uniqueCardSelectors.length,
      card_selector_candidates: uniqueCardSelectors.slice(0, 12),
      unknowns,
    };
  }

  async function addReportToSampleSet(rawSet, report) {
    const normalized = normalizeSampleSet(rawSet);
    const converted = await normalizeReportToSample(report);
    if (!converted.ok) return converted;
    let sample = converted.sample;
    const acceptedCurrentSamples = uniqueCurrentSamples(normalized.samples);
    const currentCandidateDuplicate = sample.counts_for_current_evidence === true && normalized.samples.some((item) => (
      item.counts_for_current_evidence === true
      && (normalizedSampleContextKey(item) || item.context_key_hash) === (normalizedSampleContextKey(sample) || sample.context_key_hash)
    ));
    if (sample.counts_for_current_evidence === true
      && !currentCandidateDuplicate
      && acceptedCurrentSamples.length >= LIST_COMPLETE_SAMPLE_TARGET) {
      sample = {
        ...sample,
        counts_for_current_evidence: false,
        post_completion_list_observation: true,
        not_counted_reason: POST_COMPLETION_LIST_OBSERVATION_REASON,
      };
    }
    const duplicate = normalized.samples.some((item) => {
      if (sample.counts_for_current_evidence && item.counts_for_current_evidence) {
        return (normalizedSampleContextKey(item) || item.context_key_hash) === (normalizedSampleContextKey(sample) || sample.context_key_hash);
      }
      if (sample.counts_for_candidate_detail_evidence && item.counts_for_candidate_detail_evidence) {
        return (normalizedDetailSampleContextKey(item) || item.detail_context_key_hash) === (normalizedDetailSampleContextKey(sample) || sample.detail_context_key_hash);
      }
      if (sample.post_completion_list_observation === true && item.post_completion_list_observation === true) {
        return sampleIdentity(item) === sampleIdentity(sample);
      }
      if (!sample.counts_for_current_evidence && sample.schema_version !== REPORT_SCHEMA_VERSION) {
        return item.report_fingerprint === sample.report_fingerprint;
      }
      return false;
    });
    const samples = duplicate ? normalized.samples : normalized.samples.concat([sample]).slice(-MAX_ARRAY_LENGTH);
    const duplicateCount = normalized.duplicate_sample_count + (duplicate ? 1 : 0);
    const listDuplicateCount = normalized.list_duplicate_sample_count + (duplicate && sample.counts_for_current_evidence ? 1 : 0);
    const detailDuplicateCount = normalized.detail_duplicate_sample_count + (duplicate && sample.counts_for_candidate_detail_evidence ? 1 : 0);
    const duplicateBreakdown = {
      list_duplicate_sample_count: listDuplicateCount,
      detail_duplicate_sample_count: detailDuplicateCount,
    };
    const next = {
      schema_version: SAMPLE_SET_SCHEMA_VERSION,
      samples,
      duplicate_sample_count: duplicateCount,
      list_duplicate_sample_count: listDuplicateCount,
      detail_duplicate_sample_count: detailDuplicateCount,
      summary: summarizeSamples(samples, duplicateCount, duplicateBreakdown),
    };
    return { ok: true, duplicate, sample, sample_set: next, summary: next.summary };
  }

  function migrateLegacySampleSet(rawSet) {
    if (!isPlainObject(rawSet) || ![LEGACY_SAMPLE_SET_SCHEMA_VERSION, OLDER_SAMPLE_SET_SCHEMA_VERSION, PREVIOUS_SAMPLE_SET_SCHEMA_VERSION].includes(rawSet.schema_version)) return null;
    const legacySamples = Array.isArray(rawSet.samples) ? rawSet.samples.map((sample) => ({
      ...sample,
      schema_version: sample.schema_version || LEGACY_REPORT_SCHEMA_VERSION,
      scanner_version: sample.scanner_version || "UNKNOWN",
      scanner_page_state: sample.page_kind || "UNKNOWN",
      raw_manual_scene: sample.manual_scene || "LEGACY_UNSPECIFIED",
      manual_scene: normalizeManualScene(sample.manual_scene || "LEGACY_UNSPECIFIED"),
      list_scope: "OTHER",
      list_scope_match: false,
      list_subtype: "UNKNOWN",
      list_subtype_required_for_counting: false,
      scene_match: false,
      counts_for_current_evidence: false,
      not_counted_reason: sample.schema_version === LEGACY_V3_REPORT_SCHEMA_VERSION && sample.scanner_version === INVALIDATED_SCANNER_VERSION
        ? INVALIDATED_ALGORITHM_REASON
        : (sample.schema_version === PREVIOUS_REPORT_SCHEMA_VERSION ? PREVIOUS_ANCESTOR_ALGORITHM_REASON : "legacy_sample_set_migrated_not_counted"),
      invalidated_by_algorithm_update: sample.schema_version === LEGACY_V3_REPORT_SCHEMA_VERSION && sample.scanner_version === INVALIDATED_SCANNER_VERSION,
      previous_ancestor_algorithm_sample: sample.schema_version === PREVIOUS_REPORT_SCHEMA_VERSION,
      candidate_card_boundary_status: sample.candidate_card_boundary_status
        || (sample.schema_version === LEGACY_V3_REPORT_SCHEMA_VERSION && sample.scanner_version === INVALIDATED_SCANNER_VERSION ? "INVALID" : "UNKNOWN"),
      context_key_hash: sample.report_fingerprint ? `legacy-${String(sample.report_fingerprint).slice(0, 32)}` : `legacy-${String(sample.sample_id || "unknown")}`,
    })).slice(-MAX_ARRAY_LENGTH) : [];
    const duplicateCount = Number(rawSet.duplicate_sample_count || 0);
    const duplicateBreakdown = {
      list_duplicate_sample_count: Number(rawSet.list_duplicate_sample_count || 0),
      detail_duplicate_sample_count: Number(rawSet.detail_duplicate_sample_count || 0),
    };
    return {
      schema_version: SAMPLE_SET_SCHEMA_VERSION,
      samples: legacySamples,
      duplicate_sample_count: duplicateCount,
      ...duplicateBreakdown,
      summary: summarizeSamples(legacySamples, duplicateCount, duplicateBreakdown),
    };
  }

  function normalizeSampleSet(rawSet) {
    const migrated = migrateLegacySampleSet(rawSet);
    if (migrated) return migrated;
    if (!isPlainObject(rawSet) || rawSet.schema_version !== SAMPLE_SET_SCHEMA_VERSION) {
      return {
        schema_version: SAMPLE_SET_SCHEMA_VERSION,
        samples: [],
        duplicate_sample_count: 0,
        list_duplicate_sample_count: 0,
        detail_duplicate_sample_count: 0,
        summary: summarizeSamples([], 0, { list_duplicate_sample_count: 0, detail_duplicate_sample_count: 0 }),
      };
    }
    const samples = Array.isArray(rawSet.samples) ? rawSet.samples.slice(-MAX_ARRAY_LENGTH) : [];
    const duplicateCount = Number(rawSet.duplicate_sample_count || 0);
    const duplicateBreakdown = {
      list_duplicate_sample_count: Number(rawSet.list_duplicate_sample_count || 0),
      detail_duplicate_sample_count: Number(rawSet.detail_duplicate_sample_count || 0),
    };
    return {
      schema_version: SAMPLE_SET_SCHEMA_VERSION,
      samples,
      duplicate_sample_count: duplicateCount,
      ...duplicateBreakdown,
      summary: summarizeSamples(samples, duplicateCount, duplicateBreakdown),
    };
  }

  return {
    LEGACY_REPORT_SCHEMA_VERSION,
    OLDER_REPORT_SCHEMA_VERSION,
    LEGACY_V3_REPORT_SCHEMA_VERSION,
    PREVIOUS_REPORT_SCHEMA_VERSION,
    REPORT_SCHEMA_VERSION,
    SAMPLE_SET_SCHEMA_VERSION,
    PREVIOUS_SAMPLE_SET_SCHEMA_VERSION,
    OLDER_SAMPLE_SET_SCHEMA_VERSION,
    LEGACY_SAMPLE_SET_SCHEMA_VERSION,
    LIST_EXTRACTION_MODE,
    FIELD_EVIDENCE_STATUS,
    DETAIL_FIELD_EVIDENCE_STATUS,
    DETAIL_ROOT_EVIDENCE_STATUS,
    CURRENT_SCANNER_VERSION,
    CURRENT_CARD_BOUNDARY_ALGORITHM_VERSION,
    EVIDENCE_STATUS,
    PHASE_STATUS,
    DETAIL_PHASE_STATUS,
    NEXT_REQUIRED_STATUS,
    ADDITIONAL_EVIDENCE_REQUIRED_STATUS,
    DETAIL_NEXT_REQUIRED_STATUS,
    CURRENT_LIST_SCOPE,
    CURRENT_DETAIL_SCOPE,
    LIST_COMPLETE_SAMPLE_TARGET,
    validateCalibrationReportInput,
    normalizeReportToSample,
    addReportToSampleSet,
    normalizeSampleSet,
    summarizeSamples,
    _test: {
      privacyScan,
      stableStringify,
      cloneWithoutVolatile,
      genericAnchorRejected,
      pageClassifierStatus,
      sceneMatchesPageState,
      uniqueCurrentSamples,
      uniqueDetailSamples,
    },
  };
});
