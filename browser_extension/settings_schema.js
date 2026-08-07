(function initSettingsSchema(root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossExtensionSettingsSchema = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const SCHEMA_VERSION = "extension_settings.v1";
  const MAX_TEXT = 160;
  const MAX_LONG_TEXT = 1200;
  const MAX_ITEMS = 20;
  const AI_CONNECTION_STATES = new Set(["unconfigured", "cloud_adapter_later", "direct_provider_later"]);
  const AUTOMATION_MODES = new Set(["manual", "dry_run_only"]);

  const DEFAULT_SETTINGS = Object.freeze({
    schema_version: SCHEMA_VERSION,
    job_profile: {
      job_key: "UNKNOWN",
      title: "",
      must_have: [],
      nice_to_have: [],
    },
    screening_policy: {
      policy_version: "m2a1r-policy-placeholder",
      locations: [],
      min_education: "",
      min_experience_years: null,
      max_experience_years: null,
      expected_title_keywords: [],
      salary_min_k: null,
      salary_max_k: null,
      age_screening_enabled: false,
    },
    automation_preferences: {
      mode: "dry_run_only",
      allow_automatic_screening: false,
      allow_real_greeting: false,
    },
    ai_connection: {
      state: "unconfigured",
      adapter_boundary: "AI_CONNECTION_NOT_CONFIGURED",
      endpoint_label: "",
      model_label: "",
    },
    privacy_preferences: {
      export_redacted_json: true,
      include_selector_evidence: true,
      retain_last_report_in_extension: true,
    },
    ui_preferences: {
      language: "zh-CN",
      show_privacy_notice: true,
    },
  });

  const ALLOWED_TOP_KEYS = new Set(Object.keys(DEFAULT_SETTINGS));
  const LEGACY_LOCAL_PANEL_KEYS = new Set([
    "panel_url",
    "runner_url",
    "csrf_token",
    "local_dashboard_url",
    "extension_runner_url",
  ]);

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function isPlainObject(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }

  function text(value, limit = MAX_TEXT) {
    const result = String(value || "").replace(/\s+/g, " ").trim();
    return result.length > limit ? result.slice(0, limit) : result;
  }

  function limitedStringArray(value, limit = MAX_ITEMS) {
    if (!Array.isArray(value)) return [];
    const items = [];
    const seen = new Set();
    for (const raw of value) {
      const item = text(raw);
      const key = item.toLowerCase();
      if (!item || seen.has(key)) continue;
      items.push(item);
      seen.add(key);
      if (items.length >= limit) break;
    }
    return items;
  }

  function nullableNumber(value) {
    if (value === null || value === "" || typeof value === "undefined") return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function unknownKeys(value, allowed) {
    if (!isPlainObject(value)) return [];
    return Object.keys(value).filter((key) => !allowed.has(key));
  }

  function validateNoUnknown(raw) {
    if (!isPlainObject(raw)) return ["settings must be an object"];
    const topUnknowns = unknownKeys(raw, ALLOWED_TOP_KEYS).filter((key) => !LEGACY_LOCAL_PANEL_KEYS.has(key));
    const errors = topUnknowns.map((key) => `unknown top-level field: ${key}`);
    const nested = [
      ["job_profile", Object.keys(DEFAULT_SETTINGS.job_profile)],
      ["screening_policy", Object.keys(DEFAULT_SETTINGS.screening_policy)],
      ["automation_preferences", Object.keys(DEFAULT_SETTINGS.automation_preferences)],
      ["ai_connection", Object.keys(DEFAULT_SETTINGS.ai_connection)],
      ["privacy_preferences", Object.keys(DEFAULT_SETTINGS.privacy_preferences)],
      ["ui_preferences", Object.keys(DEFAULT_SETTINGS.ui_preferences)],
    ];
    for (const [section, keys] of nested) {
      if (!Object.prototype.hasOwnProperty.call(raw, section)) continue;
      unknownKeys(raw[section], new Set(keys)).forEach((key) => errors.push(`unknown ${section} field: ${key}`));
    }
    return errors;
  }

  function normalizeSettings(raw = {}) {
    const source = isPlainObject(raw) ? raw : {};
    const base = clone(DEFAULT_SETTINGS);
    const jobProfile = isPlainObject(source.job_profile) ? source.job_profile : {};
    const screeningPolicy = isPlainObject(source.screening_policy) ? source.screening_policy : {};
    const automation = isPlainObject(source.automation_preferences) ? source.automation_preferences : {};
    const ai = isPlainObject(source.ai_connection) ? source.ai_connection : {};
    const privacy = isPlainObject(source.privacy_preferences) ? source.privacy_preferences : {};
    const ui = isPlainObject(source.ui_preferences) ? source.ui_preferences : {};

    base.job_profile = {
      job_key: text(jobProfile.job_key || base.job_profile.job_key, 120),
      title: text(jobProfile.title),
      must_have: limitedStringArray(jobProfile.must_have),
      nice_to_have: limitedStringArray(jobProfile.nice_to_have),
    };
    base.screening_policy = {
      policy_version: text(screeningPolicy.policy_version || base.screening_policy.policy_version, 120),
      locations: limitedStringArray(screeningPolicy.locations),
      min_education: text(screeningPolicy.min_education),
      min_experience_years: nullableNumber(screeningPolicy.min_experience_years),
      max_experience_years: nullableNumber(screeningPolicy.max_experience_years),
      expected_title_keywords: limitedStringArray(screeningPolicy.expected_title_keywords),
      salary_min_k: nullableNumber(screeningPolicy.salary_min_k),
      salary_max_k: nullableNumber(screeningPolicy.salary_max_k),
      age_screening_enabled: false,
    };
    base.automation_preferences = {
      mode: AUTOMATION_MODES.has(automation.mode) ? automation.mode : "dry_run_only",
      allow_automatic_screening: false,
      allow_real_greeting: false,
    };
    base.ai_connection = {
      state: AI_CONNECTION_STATES.has(ai.state) ? ai.state : "unconfigured",
      adapter_boundary: text(ai.adapter_boundary || "AI_CONNECTION_NOT_CONFIGURED", 120),
      endpoint_label: text(ai.endpoint_label),
      model_label: text(ai.model_label),
    };
    base.privacy_preferences = {
      export_redacted_json: privacy.export_redacted_json !== false,
      include_selector_evidence: privacy.include_selector_evidence !== false,
      retain_last_report_in_extension: privacy.retain_last_report_in_extension !== false,
    };
    base.ui_preferences = {
      language: text(ui.language || "zh-CN", 16),
      show_privacy_notice: ui.show_privacy_notice !== false,
    };
    return base;
  }

  function validateSettings(raw) {
    const errors = validateNoUnknown(raw);
    if (!isPlainObject(raw)) return { ok: false, errors, settings: clone(DEFAULT_SETTINGS) };
    if (raw.schema_version !== SCHEMA_VERSION) errors.push(`schema_version must be ${SCHEMA_VERSION}`);
    if (raw.screening_policy && raw.screening_policy.age_screening_enabled === true) {
      errors.push("age_screening_enabled is frozen and must remain false");
    }
    if (raw.automation_preferences) {
      if (raw.automation_preferences.allow_real_greeting === true) {
        errors.push("allow_real_greeting is not authorized before M2-B");
      }
      if (raw.automation_preferences.allow_automatic_screening === true) {
        errors.push("allow_automatic_screening is blocked until screening engine migration");
      }
      if (raw.automation_preferences.mode && !AUTOMATION_MODES.has(raw.automation_preferences.mode)) {
        errors.push("automation_preferences.mode is invalid");
      }
    }
    if (raw.ai_connection && raw.ai_connection.state && !AI_CONNECTION_STATES.has(raw.ai_connection.state)) {
      errors.push("ai_connection.state is invalid");
    }
    const normalized = normalizeSettings(raw);
    return { ok: errors.length === 0, errors, settings: normalized };
  }

  function migrateSettings(raw) {
    if (!isPlainObject(raw)) return { ok: true, errors: [], settings: clone(DEFAULT_SETTINGS), migrated_legacy_fields: [] };
    const migratedLegacyFields = Object.keys(raw).filter((key) => LEGACY_LOCAL_PANEL_KEYS.has(key));
    const copy = {};
    Object.keys(raw).forEach((key) => {
      if (!LEGACY_LOCAL_PANEL_KEYS.has(key)) copy[key] = raw[key];
    });
    if (!copy.schema_version) copy.schema_version = SCHEMA_VERSION;
    const validation = validateSettings(copy);
    return { ...validation, migrated_legacy_fields: migratedLegacyFields };
  }

  function settingsSummary(settings) {
    const normalized = normalizeSettings(settings);
    return {
      schema_version: normalized.schema_version,
      job_key: normalized.job_profile.job_key || "UNKNOWN",
      policy_version: normalized.screening_policy.policy_version,
      ai_state: normalized.ai_connection.state,
      automation_mode: normalized.automation_preferences.mode,
      allow_automatic_screening: false,
      allow_real_greeting: false,
      age_screening_enabled: false,
    };
  }

  return {
    SCHEMA_VERSION,
    DEFAULT_SETTINGS,
    normalizeSettings,
    validateSettings,
    migrateSettings,
    settingsSummary,
    _test: {
      MAX_TEXT,
      MAX_LONG_TEXT,
      MAX_ITEMS,
      LEGACY_LOCAL_PANEL_KEYS,
    },
  };
});
