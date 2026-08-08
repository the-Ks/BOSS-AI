(function initCalibrationEvidence(root, factory) {
  const exported = factory(root);
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossCalibrationEvidence = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const LEGACY_REPORT_SCHEMA_VERSION = "dom_calibration_report.v1";
  const REPORT_SCHEMA_VERSION = "dom_calibration_report.v2";
  const SAMPLE_SET_SCHEMA_VERSION = "dom_calibration_sample_set.v1";
  const EVIDENCE_STATUS = "CALIBRATION_EVIDENCE_INSUFFICIENT";
  const PHASE_STATUS = "M2_A2_EVIDENCE_COLLECTION_READY";
  const NEXT_REQUIRED_STATUS = "WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS";
  const MAX_STRING_LENGTH = 800;
  const MAX_ARRAY_LENGTH = 80;
  const MAX_OBJECT_KEYS = 160;
  const MAX_DEPTH = 8;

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

  function isPlainObject(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }

  function stableStringify(value) {
    if (Array.isArray(value)) {
      return `[${value.map((item) => stableStringify(item)).join(",")}]`;
    }
    if (isPlainObject(value)) {
      return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
    }
    return JSON.stringify(value);
  }

  function cloneWithoutVolatile(value) {
    if (Array.isArray(value)) return value.map((item) => cloneWithoutVolatile(item));
    if (!isPlainObject(value)) return value;
    return Object.keys(value).sort().reduce((result, key) => {
      if (["captured_at", "privacy_validation_result"].includes(key)) return result;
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
    function visit(item, path, depth) {
      if (item == null || depth > MAX_DEPTH) return;
      if (/^(privacy_rules|filtered_fields|privacy_validation_result)/.test(path)) return;
      if (typeof item === "string") {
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
          const classTokenKey = /stable_class_tokens/i.test(key);
          if (!classTokenKey && /innerhtml|innertext|outerhtml|fulldom|full_card_text|cookie|token|storage|headers|screenshot/i.test(key)) {
            blocked.add(`forbidden_key:${key}`);
          }
          visit(item[key], path ? `${path}.${key}` : key, depth + 1);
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
    if (schemaVersion === REPORT_SCHEMA_VERSION) {
      const keys = new Set(V1_TOP_LEVEL_KEYS);
      V2_EXTRA_TOP_LEVEL_KEYS.forEach((key) => keys.add(key));
      return keys;
    }
    return new Set();
  }

  function validateCalibrationReportInput(report) {
    if (!isPlainObject(report)) return { ok: false, error_code: "REPORT_NOT_OBJECT", errors: ["report must be object"] };
    const schema = report.schema_version;
    if (![LEGACY_REPORT_SCHEMA_VERSION, REPORT_SCHEMA_VERSION].includes(schema)) {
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
    if (schema === REPORT_SCHEMA_VERSION && report.evidence_collection_ready !== true) {
      errors.push("v2 report must declare evidence_collection_ready=true");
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

  function genericAnchorRejected(report) {
    const count = Number(report.greeting_control && report.greeting_control.count ? report.greeting_control.count : 0);
    return selectorList(report, "greeting").some((item) => {
      const expression = String(item && item.expression ? item.expression : "");
      const globalCount = Number(item && (item.global_match_count || item.match_count || 0));
      return expression === "a" && globalCount > Math.max(count, 1);
    });
  }

  function pageClassifierStatus(report) {
    const originOk = report.page_origin === "https://www.zhipin.com";
    const pathSignal = report.path_template === "/web/chat/recommend" || /\/web\/.*recommend/.test(String(report.path_template || ""));
    const structural = Number(report.candidate_card_count || 0) > 0
      || Number(report.greeting_control && report.greeting_control.count ? report.greeting_control.count : 0) > 0;
    if (originOk && pathSignal && structural) return "STRUCTURAL_EVIDENCE_OBSERVED_NOT_FROZEN";
    if (originOk || pathSignal || report.title_type) return "PATH_OR_TITLE_ONLY_INSUFFICIENT";
    return "UNKNOWN";
  }

  async function normalizeReportToSample(report) {
    const validation = validateCalibrationReportInput(report);
    if (!validation.ok) return validation;
    const canonical = stableStringify(cloneWithoutVolatile(report));
    const fingerprint = await sha256Hex(canonical);
    const sampleId = typeof report.sample_id === "string" && report.sample_id
      ? report.sample_id
      : `legacy-${fingerprint.slice(0, 16)}`;
    const cardSelectors = selectorList(report, "cards");
    const greetingSelectors = selectorList(report, "greeting");
    return {
      ok: true,
      sample: {
        sample_id: sampleId,
        report_fingerprint: fingerprint,
        schema_version: report.schema_version,
        captured_at: report.captured_at || "",
        page_origin: report.page_origin || "UNKNOWN",
        path_template: report.path_template || "UNKNOWN",
        page_kind: report.page_kind || "UNKNOWN",
        candidate_card_count: Number(report.candidate_card_count || 0),
        privacy_ok: report.privacy_validation_result && report.privacy_validation_result.ok === true,
        card_selector_expressions: cardSelectors.map((item) => String(item && item.expression ? item.expression : "UNKNOWN")).slice(0, 12),
        greeting_selector_expressions: greetingSelectors.map((item) => String(item && item.expression ? item.expression : "UNKNOWN")).slice(0, 12),
        generic_anchor_rejected: genericAnchorRejected(report),
        page_classifier_status: pageClassifierStatus(report),
        unknowns: Array.isArray(report.unknowns) ? report.unknowns.slice(0, 20) : [],
      },
    };
  }

  function summarizeSamples(samples, duplicateCount = 0) {
    const normalized = Array.isArray(samples) ? samples : [];
    const latest = normalized[normalized.length - 1] || null;
    const unknowns = Array.from(new Set(normalized.flatMap((sample) => sample.unknowns || []))).sort();
    const selectorExpressions = normalized.flatMap((sample) => sample.card_selector_expressions || []);
    const uniqueCardSelectors = Array.from(new Set(selectorExpressions)).filter(Boolean);
    const singleSample = normalized.length < 2;
    const genericAnchorRejectedAny = normalized.some((sample) => sample.generic_anchor_rejected);
    return {
      schema_version: SAMPLE_SET_SCHEMA_VERSION,
      phase_status: PHASE_STATUS,
      evidence_status: EVIDENCE_STATUS,
      next_required_status: NEXT_REQUIRED_STATUS,
      real_selector_frozen: false,
      independent_sample_count: normalized.length,
      duplicate_sample_count: duplicateCount,
      latest_privacy_ok: latest ? latest.privacy_ok === true : false,
      latest_page_kind: latest ? latest.page_kind : "UNKNOWN",
      latest_path_template: latest ? latest.path_template : "UNKNOWN",
      card_boundary_evidence_status: singleSample
        ? "SINGLE_SAMPLE_INSUFFICIENT"
        : "MULTI_SAMPLE_REVIEW_REQUIRED",
      greeting_control_evidence_status: genericAnchorRejectedAny
        ? "GENERIC_ANCHOR_REJECTED"
        : (singleSample ? "SINGLE_SAMPLE_INSUFFICIENT" : "MULTI_SAMPLE_REVIEW_REQUIRED"),
      page_classifier_evidence_status: latest ? latest.page_classifier_status : "UNKNOWN",
      field_evidence_status: singleSample ? "SINGLE_SAMPLE_INSUFFICIENT" : "MULTI_SAMPLE_REVIEW_REQUIRED",
      unique_card_selector_candidate_count: uniqueCardSelectors.length,
      card_selector_candidates: uniqueCardSelectors.slice(0, 12),
      unknowns,
    };
  }

  async function addReportToSampleSet(rawSet, report) {
    const normalized = normalizeSampleSet(rawSet);
    const converted = await normalizeReportToSample(report);
    if (!converted.ok) return converted;
    const sample = converted.sample;
    const duplicate = normalized.samples.some((item) => (
      item.sample_id === sample.sample_id || item.report_fingerprint === sample.report_fingerprint
    ));
    const samples = duplicate ? normalized.samples : normalized.samples.concat([sample]).slice(-MAX_ARRAY_LENGTH);
    const duplicateCount = normalized.duplicate_sample_count + (duplicate ? 1 : 0);
    const next = {
      schema_version: SAMPLE_SET_SCHEMA_VERSION,
      samples,
      duplicate_sample_count: duplicateCount,
      summary: summarizeSamples(samples, duplicateCount),
    };
    return { ok: true, duplicate, sample, sample_set: next, summary: next.summary };
  }

  function normalizeSampleSet(rawSet) {
    if (!isPlainObject(rawSet) || rawSet.schema_version !== SAMPLE_SET_SCHEMA_VERSION) {
      return {
        schema_version: SAMPLE_SET_SCHEMA_VERSION,
        samples: [],
        duplicate_sample_count: 0,
        summary: summarizeSamples([], 0),
      };
    }
    const samples = Array.isArray(rawSet.samples) ? rawSet.samples.slice(-MAX_ARRAY_LENGTH) : [];
    const duplicateCount = Number(rawSet.duplicate_sample_count || 0);
    return {
      schema_version: SAMPLE_SET_SCHEMA_VERSION,
      samples,
      duplicate_sample_count: duplicateCount,
      summary: summarizeSamples(samples, duplicateCount),
    };
  }

  return {
    LEGACY_REPORT_SCHEMA_VERSION,
    REPORT_SCHEMA_VERSION,
    SAMPLE_SET_SCHEMA_VERSION,
    EVIDENCE_STATUS,
    PHASE_STATUS,
    NEXT_REQUIRED_STATUS,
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
    },
  };
});
