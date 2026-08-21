importScripts(
  "provider_catalog.js",
  "settings_schema.js",
  "runtime_state.js",
  "audit_log.js",
  "message_protocol.js",
  "ai_prescreen.js",
  "screening_adapter.js",
);

const LOCAL_KEYS = {
  settings: "extension_settings.v1",
  runtime: "extension_runtime_state.v1",
  logs: "extension_audit_log.v1",
  aiProviderConfigsDevice: "ai_provider_configs_device.v1",
  deepseekApiKeyDevice: "deepseek_api_key_device.v1",
  jobProfiles: "extension_job_profiles.v1",
  activeJobProfileKey: "extension_active_job_profile.v1",
};
const SESSION_KEYS = {
  aiProviderConfigsSession: "ai_provider_configs_session.v1",
  deepseekApiKeySession: "deepseek_api_key_session.v1",
  settingsSession: "extension_settings_session.v1",
  jobProfiles: "extension_job_profiles_session.v1",
  activeJobProfileKey: "extension_active_job_profile_session.v1",
};
const JOB_PROFILE_SCHEMA_VERSION = "job_profile.v1";
const JOB_PROFILES_SCHEMA_VERSION = "job_profiles.v1";
const MAX_JOB_PROFILES = 30;
const DEEPSEEK_STORAGE_MODES = new Set(["DEVICE", "SESSION"]);
const EXPECTED_CONTENT_BRIDGE_VERSION = "m2a-content-bridge-list-card-v1";
const MESSAGE_TIMEOUT_MS = 4000;
const LIST_CARD_SCHEMA_VERSION = "candidate_list_loaded_profiles.v2";
const LIST_CARD_PROFILE_SCHEMA_VERSION = "candidate_list_loaded_profile.v2";
const LIST_CARD_SUMMARY_SCHEMA_VERSION = "candidate_list_loaded_profiles_summary.v2";
const LIST_CARD_STATUSES = new Set(["IDLE", "READING", "RESULT_READY", "EMPTY_LIST", "FAILED"]);
const SOURCE_LIST_TYPES = new Set(["RECOMMEND", "LATEST", "UNKNOWN_ACTIVE_LIST"]);
const LIST_CARD_COUNT_KEYS = [
  "recommend_list_root_count",
  "candidate_list_root_count",
  "candidate_list_container_count",
  "active_list_candidate_count",
  "card_item_count",
  "loaded_card_count",
  "hidden_or_placeholder_count",
];
const PROFILE_FIELD_KEYS = [
  "age",
  "work_years",
  "education",
  "job_search_status",
  "expected_city",
  "expected_position",
  "expected_salary",
  "expectation_summary",
  "advantage_summary",
  "skill_tags",
  "work_experiences",
  "education_experiences",
];
const MAX_SESSION_PROFILES = 120;

let memoryCandidateList = emptyCandidateList("NOT_READ");
let memoryAiPrescreen = null;
let candidateListSession = { tab_token: "", session_seed: "" };
let candidateListReadInFlight = false;
let aiPrescreenInFlight = false;
let latestCandidateListRequestId = 0;
let memoryDeepSeekApiKey = "";
let memorySessionSettings = null;
let activeAiRun = null;
let aiRunGeneration = 0;
let aiRequestActive = 0;
const aiRequestWaiters = [];

function setTrustedStorageAccess(area) {
  if (!area || typeof area.setAccessLevel !== "function") return;
  try {
    const result = area.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
    if (result && typeof result.catch === "function") result.catch(() => {});
  } catch (_error) {
    // Older Chrome-like test runtimes may not implement storage access levels.
  }
}

function configureStorageAccessLevels() {
  if (!chrome.storage) return;
  setTrustedStorageAccess(chrome.storage.local);
  setTrustedStorageAccess(chrome.storage.session);
}

configureStorageAccessLevels();

function addChromeEventListener(eventTarget, listener) {
  if (eventTarget && typeof eventTarget.addListener === "function") eventTarget.addListener(listener);
}

function storageGet(area, keys) {
  if (!area || typeof area.get !== "function") return Promise.resolve({});
  return new Promise((resolve) => area.get(keys, resolve));
}

function storageSet(area, values) {
  if (!area || typeof area.set !== "function") return Promise.resolve();
  return new Promise((resolve) => area.set(values, resolve));
}

function storageRemove(area, keys) {
  if (!area) return Promise.resolve();
  return new Promise((resolve) => {
    if (area && typeof area.remove === "function") area.remove(keys, resolve);
    else {
      const values = {};
      (Array.isArray(keys) ? keys : [keys]).forEach((key) => { values[key] = undefined; });
      area.set(values, resolve);
    }
  });
}

function sessionStorageArea() {
  return chrome.storage && chrome.storage.session ? chrome.storage.session : chrome.storage.local;
}

function deepSeekKeyStorageArea() {
  return chrome.storage && chrome.storage.session ? chrome.storage.session : null;
}

function deepSeekDeviceStorageArea() {
  return chrome.storage && chrome.storage.local ? chrome.storage.local : null;
}

function normalizeDeepSeekStorageMode(raw) {
  return DEEPSEEK_STORAGE_MODES.has(raw) ? raw : "DEVICE";
}

function settingsSessionStorageArea() {
  return chrome.storage && chrome.storage.session ? chrome.storage.session : null;
}

function safeJobProfileName(raw, settings) {
  const requested = String(raw || "").replace(/\s+/g, " ").trim().slice(0, 120);
  if (requested) return requested;
  const title = settings && settings.job_profile ? String(settings.job_profile.title || "").trim() : "";
  return title.slice(0, 120);
}

function normalizeJobProfile(raw, storageMode = "DEVICE") {
  const source = raw && typeof raw === "object" ? raw : {};
  const settings = BossExtensionSettingsSchema.normalizeSettings(source.settings || source);
  const profileKey = String(source.profile_key || source.job_key || "").trim().slice(0, 120);
  const name = safeJobProfileName(source.name || source.profile_name, settings);
  if (!profileKey || !name) return null;
  return {
    schema_version: JOB_PROFILE_SCHEMA_VERSION,
    profile_key: profileKey,
    name,
    settings,
    updated_at: typeof source.updated_at === "string" ? source.updated_at.slice(0, 80) : "",
    storage_mode: storageMode === "SESSION" ? "SESSION" : "DEVICE",
  };
}

function profilesFromStored(raw, storageMode) {
  const values = Array.isArray(raw && raw.profiles) ? raw.profiles : (Array.isArray(raw) ? raw : []);
  const profiles = [];
  const seen = new Set();
  values.forEach((value) => {
    const profile = normalizeJobProfile(value, storageMode);
    if (!profile || seen.has(profile.profile_key)) return;
    seen.add(profile.profile_key);
    profiles.push(profile);
  });
  return profiles;
}

async function getJobProfiles() {
  const sessionArea = settingsSessionStorageArea();
  const [localStored, sessionStored] = await Promise.all([
    storageGet(chrome.storage.local, [LOCAL_KEYS.jobProfiles]),
    sessionArea ? storageGet(sessionArea, [SESSION_KEYS.jobProfiles]) : Promise.resolve({}),
  ]);
  const result = [];
  const seen = new Set();
  [...profilesFromStored(sessionStored[SESSION_KEYS.jobProfiles], "SESSION"), ...profilesFromStored(localStored[LOCAL_KEYS.jobProfiles], "DEVICE")].forEach((profile) => {
    if (seen.has(profile.profile_key)) return;
    seen.add(profile.profile_key);
    result.push(profile);
  });
  return result.slice(0, MAX_JOB_PROFILES);
}

async function getProfilesFromArea(area, key, storageMode) {
  if (!area) return [];
  const stored = await storageGet(area, [key]);
  return profilesFromStored(stored[key], storageMode).slice(0, MAX_JOB_PROFILES);
}

async function setProfilesInArea(area, key, profiles, storageMode) {
  if (!area) return [];
  const normalized = (Array.isArray(profiles) ? profiles : [])
    .map((profile) => normalizeJobProfile(profile, storageMode))
    .filter(Boolean)
    .slice(0, MAX_JOB_PROFILES);
  if (!normalized.length) {
    await storageRemove(area, [key]);
    return [];
  }
  await storageSet(area, {
    [key]: {
      schema_version: JOB_PROFILES_SCHEMA_VERSION,
      profiles: normalized,
    },
  });
  return normalized;
}

async function getActiveJobProfileKey() {
  const sessionArea = settingsSessionStorageArea();
  const [localStored, sessionStored] = await Promise.all([
    storageGet(chrome.storage.local, [LOCAL_KEYS.activeJobProfileKey]),
    sessionArea ? storageGet(sessionArea, [SESSION_KEYS.activeJobProfileKey]) : Promise.resolve({}),
  ]);
  const sessionKey = typeof sessionStored[SESSION_KEYS.activeJobProfileKey] === "string" ? sessionStored[SESSION_KEYS.activeJobProfileKey].slice(0, 120) : "";
  if (sessionKey) return sessionKey;
  return typeof localStored[LOCAL_KEYS.activeJobProfileKey] === "string" ? localStored[LOCAL_KEYS.activeJobProfileKey].slice(0, 120) : "";
}

async function getActiveJobProfileState() {
  const profiles = await getJobProfiles();
  const activeKey = await getActiveJobProfileKey();
  const active = profiles.find((profile) => profile.profile_key === activeKey) || null;
  return { profiles, active, active_job_profile_key: active ? active.profile_key : "", active_storage_mode: active ? active.storage_mode : "" };
}

async function readSessionSettings() {
  if (memorySessionSettings) return BossExtensionSettingsSchema.normalizeSettings(memorySessionSettings);
  const area = settingsSessionStorageArea();
  if (!area) return null;
  const stored = await storageGet(area, [SESSION_KEYS.settingsSession]);
  if (!stored[SESSION_KEYS.settingsSession]) return null;
  const migrated = BossExtensionSettingsSchema.migrateSettings(stored[SESSION_KEYS.settingsSession]);
  if (!migrated.ok) return null;
  memorySessionSettings = migrated.settings;
  return migrated.settings;
}

async function writeSessionSettings(settings) {
  const normalized = BossExtensionSettingsSchema.normalizeSettings(settings);
  memorySessionSettings = normalized;
  const area = settingsSessionStorageArea();
  if (area) await storageSet(area, { [SESSION_KEYS.settingsSession]: normalized });
  return normalized;
}

async function clearSessionSettings() {
  memorySessionSettings = null;
  const area = settingsSessionStorageArea();
  if (area) await storageRemove(area, [SESSION_KEYS.settingsSession]);
}

async function getSettings() {
  const profileState = await getActiveJobProfileState();
  if (profileState.active) return profileState.active.settings;
  const sessionSettings = await readSessionSettings();
  if (sessionSettings) return sessionSettings;
  const stored = await storageGet(chrome.storage.local, [LOCAL_KEYS.settings]);
  const migrated = BossExtensionSettingsSchema.migrateSettings(stored[LOCAL_KEYS.settings]);
  if (!migrated.ok) {
    const normalized = BossExtensionSettingsSchema.normalizeSettings(stored[LOCAL_KEYS.settings]);
    const keywordRule = BossExtensionSettingsSchema.keywordRuleValidation(normalized);
    if (!keywordRule.ok && keywordRule.error_code === "KEYWORD_RULE_REQUIRES_TWO") return normalized;
    return BossExtensionSettingsSchema.normalizeSettings();
  }
  if (migrated.migrated_legacy_fields.length) {
    await addLog("warn", "legacy_settings_ignored", `Ignored legacy local-panel fields: ${migrated.migrated_legacy_fields.join(", ")}`);
  }
  return migrated.settings;
}

async function saveSettings(raw, options = {}) {
  const existing = await getSettings();
  const requested = raw && typeof raw === "object" ? raw : {};
  const normalized = BossExtensionSettingsSchema.normalizeSettings(requested);
  const existingJobKey = existing && existing.job_profile && existing.job_profile.job_key;
  const requestedJobKey = requested.job_profile && requested.job_profile.job_key;
  const hasExplicitProfileKey = Object.prototype.hasOwnProperty.call(options, "profile_key");
  const requestedProfileKey = hasExplicitProfileKey ? String(options.profile_key || "").trim() : "";
  const jobKey = hasExplicitProfileKey && !requestedProfileKey
    ? makeStableJobKey(normalized)
    : (requestedJobKey && requestedJobKey !== "UNKNOWN"
      ? requestedJobKey
      : (existingJobKey && existingJobKey !== "UNKNOWN" ? existingJobKey : makeStableJobKey(normalized)));
  const prepared = {
    ...requested,
    schema_version: requested.schema_version || BossExtensionSettingsSchema.SCHEMA_VERSION,
    job_profile: { ...(requested.job_profile || {}), job_key: jobKey },
  };
  const validation = BossExtensionSettingsSchema.validateSettings(prepared);
  if (!validation.ok) return { ok: false, errors: validation.errors };
  const keywordCount = validation.settings.screening_policy.expected_title_keywords.length;
  const requirementCount = validation.settings.job_profile.must_have.length;
  if (!keywordCount || !requirementCount) {
    return {
      ok: false,
      errors: [
        ...(!keywordCount ? ["目标关键词不能为空"] : []),
        ...(!requirementCount ? ["岗位要求不能为空"] : []),
      ],
    };
  }
  const keywordRule = BossExtensionSettingsSchema.keywordRuleValidation(validation.settings);
  if (!keywordRule.ok) return { ok: false, errors: [keywordRule.message] };
  const previousSettings = BossExtensionSettingsSchema.normalizeSettings(existing);
  const previousSignature = screeningSettingsSignature(previousSettings);
  const nextSignature = screeningSettingsSignature(validation.settings);
  const persistLocal = options.persist_local !== false;
  const profileName = safeJobProfileName(options.profile_name, validation.settings);
  const profileState = await getActiveJobProfileState();
  let profileKey = hasExplicitProfileKey
    ? String(options.profile_key || "").trim().slice(0, 120)
    : profileState.active_job_profile_key;
  if (!profileName) return { ok: false, errors: ["请填写岗位配置名称"] };
  profileKey = profileKey || `job-profile-${makeRequestId("profile")}`;
  const profileStorageMode = persistLocal ? "DEVICE" : "SESSION";
  const targetArea = persistLocal ? chrome.storage.local : settingsSessionStorageArea();
  const targetProfilesKey = persistLocal ? LOCAL_KEYS.jobProfiles : SESSION_KEYS.jobProfiles;
  const targetActiveKey = persistLocal ? LOCAL_KEYS.activeJobProfileKey : SESSION_KEYS.activeJobProfileKey;
  if (!targetArea) return { ok: false, errors: ["当前浏览器不支持会话保存"] };
  const targetProfiles = await getProfilesFromArea(targetArea, targetProfilesKey, profileStorageMode);
  const profile = normalizeJobProfile({
    profile_key: profileKey,
    name: profileName,
    settings: validation.settings,
    updated_at: new Date().toISOString(),
  }, profileStorageMode);
  await setProfilesInArea(
    targetArea,
    targetProfilesKey,
    [profile, ...targetProfiles.filter((item) => item.profile_key !== profileKey)],
    profileStorageMode,
  );
  const otherArea = persistLocal ? settingsSessionStorageArea() : chrome.storage.local;
  const otherProfilesKey = persistLocal ? SESSION_KEYS.jobProfiles : LOCAL_KEYS.jobProfiles;
  const otherMode = persistLocal ? "SESSION" : "DEVICE";
  const otherProfiles = await getProfilesFromArea(otherArea, otherProfilesKey, otherMode);
  await setProfilesInArea(otherArea, otherProfilesKey, otherProfiles.filter((item) => item.profile_key !== profileKey), otherMode);
  await storageSet(targetArea, { [targetActiveKey]: profileKey });
  if (persistLocal) {
    await storageSet(chrome.storage.local, { [LOCAL_KEYS.settings]: validation.settings, [LOCAL_KEYS.activeJobProfileKey]: profileKey });
    await clearSessionSettings();
    await storageRemove(settingsSessionStorageArea(), [SESSION_KEYS.activeJobProfileKey]);
  } else {
    await writeSessionSettings(validation.settings);
    await storageRemove(chrome.storage.local, [LOCAL_KEYS.settings]);
    const localActive = await storageGet(chrome.storage.local, [LOCAL_KEYS.activeJobProfileKey]);
    if (localActive[LOCAL_KEYS.activeJobProfileKey] === profileKey) {
      const localRemaining = await getProfilesFromArea(chrome.storage.local, LOCAL_KEYS.jobProfiles, "DEVICE");
      if (localRemaining.length) await storageSet(chrome.storage.local, { [LOCAL_KEYS.activeJobProfileKey]: localRemaining[0].profile_key });
      else await storageRemove(chrome.storage.local, [LOCAL_KEYS.activeJobProfileKey]);
    }
  }
  if (previousSignature !== nextSignature) {
    memoryAiPrescreen = BossAIPrescreen.emptyState("AI_RESULTS_INVALIDATED_BY_SCREENING_CONFIG");
  }
  await addLog("info", "settings_saved", "Extension settings saved");
  return { ok: true, settings: validation.settings, job_profiles: await getJobProfiles(), active_job_profile_key: profileKey, persisted_locally: persistLocal };
}

async function selectJobProfile(profileKey) {
  const key = String(profileKey || "").trim().slice(0, 120);
  const profiles = await getJobProfiles();
  const profile = profiles.find((item) => item.profile_key === key);
  if (!profile) return { ok: false, error_code: "JOB_PROFILE_NOT_FOUND", job_profiles: profiles };
  const area = profile.storage_mode === "SESSION" ? settingsSessionStorageArea() : chrome.storage.local;
  const activeKey = profile.storage_mode === "SESSION" ? SESSION_KEYS.activeJobProfileKey : LOCAL_KEYS.activeJobProfileKey;
  if (!area) return { ok: false, error_code: "JOB_PROFILE_SESSION_UNAVAILABLE", job_profiles: profiles };
  await storageSet(area, { [activeKey]: profile.profile_key });
  if (profile.storage_mode === "SESSION") await writeSessionSettings(profile.settings);
  else {
    await clearSessionSettings();
    await storageSet(chrome.storage.local, { [LOCAL_KEYS.settings]: profile.settings, [LOCAL_KEYS.activeJobProfileKey]: profile.profile_key });
    await storageRemove(settingsSessionStorageArea(), [SESSION_KEYS.activeJobProfileKey]);
  }
  memoryAiPrescreen = BossAIPrescreen.emptyState("AI_RESULTS_INVALIDATED_BY_SCREENING_CONFIG");
  await addLog("info", "job_profile_selected", "Saved job profile selected");
  return { ok: true, settings: profile.settings, job_profiles: profiles, active_job_profile_key: profile.profile_key };
}

async function deleteJobProfile(profileKey) {
  const key = String(profileKey || "").trim().slice(0, 120);
  const profiles = await getJobProfiles();
  const target = profiles.find((item) => item.profile_key === key);
  if (!target) return { ok: false, error_code: "JOB_PROFILE_NOT_FOUND", job_profiles: profiles };
  const targetArea = target.storage_mode === "SESSION" ? settingsSessionStorageArea() : chrome.storage.local;
  const targetListKey = target.storage_mode === "SESSION" ? SESSION_KEYS.jobProfiles : LOCAL_KEYS.jobProfiles;
  const targetProfiles = await getProfilesFromArea(targetArea, targetListKey, target.storage_mode);
  await setProfilesInArea(targetArea, targetListKey, targetProfiles.filter((item) => item.profile_key !== key), target.storage_mode);
  const activeKey = await getActiveJobProfileKey();
  let nextActiveKey = activeKey;
  if (activeKey === key) {
    const nextProfiles = (await getJobProfiles()).filter((item) => item.profile_key !== key);
    const next = nextProfiles[0];
    nextActiveKey = next ? next.profile_key : "";
    await storageRemove(chrome.storage.local, [LOCAL_KEYS.activeJobProfileKey]);
    await storageRemove(settingsSessionStorageArea(), [SESSION_KEYS.activeJobProfileKey]);
    if (next) {
      const nextArea = next.storage_mode === "SESSION" ? settingsSessionStorageArea() : chrome.storage.local;
      const nextActive = next.storage_mode === "SESSION" ? SESSION_KEYS.activeJobProfileKey : LOCAL_KEYS.activeJobProfileKey;
      await storageSet(nextArea, { [nextActive]: next.profile_key });
      if (next.storage_mode === "SESSION") await writeSessionSettings(next.settings);
      else await storageSet(chrome.storage.local, { [LOCAL_KEYS.settings]: next.settings });
    } else {
      await clearSessionSettings();
      await storageRemove(chrome.storage.local, [LOCAL_KEYS.settings]);
    }
    memoryAiPrescreen = BossAIPrescreen.emptyState("AI_RESULTS_INVALIDATED_BY_SCREENING_CONFIG");
  }
  await addLog("info", "job_profile_deleted", "Saved job profile deleted");
  const settings = await getSettings();
  return { ok: true, settings, job_profiles: await getJobProfiles(), active_job_profile_key: nextActiveKey };
}

function makeStableJobKey(settings) {
  const normalized = BossExtensionSettingsSchema.normalizeSettings(settings || {});
  const seed = JSON.stringify({
    title: normalized.job_profile.title,
    locations: normalized.screening_policy.locations,
    keywords: normalized.screening_policy.expected_title_keywords,
    must_have: normalized.job_profile.must_have,
  });
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `job-auto-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

function screeningSettingsSignature(settings) {
  const normalized = BossExtensionSettingsSchema.normalizeSettings(settings || {});
  return JSON.stringify({
    job_profile: normalized.job_profile,
    screening_policy: normalized.screening_policy,
  });
}

async function getRuntimeState() {
  const stored = await storageGet(sessionStorageArea(), [LOCAL_KEYS.runtime]);
  return BossRuntimeState.normalizeState(stored[LOCAL_KEYS.runtime]);
}

async function setRuntimeState(nextState) {
  const normalized = BossRuntimeState.normalizeState(nextState);
  await storageSet(sessionStorageArea(), { [LOCAL_KEYS.runtime]: normalized });
  return normalized;
}

async function getLogs() {
  const stored = await storageGet(chrome.storage.local, [LOCAL_KEYS.logs]);
  return BossAuditLog.normalizeLogs(stored[LOCAL_KEYS.logs]);
}

async function addLog(level, event, message, extra = {}) {
  const logs = BossAuditLog.appendLog(await getLogs(), level, event, message, extra);
  await storageSet(chrome.storage.local, { [LOCAL_KEYS.logs]: logs });
  return logs;
}

async function clearLogs() {
  await storageSet(chrome.storage.local, { [LOCAL_KEYS.logs]: [] });
  return [];
}

function sanitizeApiKey(raw) {
  return String(raw || "").trim();
}

function aiProviderCatalog() {
  return globalThis.BossProviderCatalog;
}

function emptyAiProviderStore() {
  return { schema_version: "ai_provider_configs.v1", active_provider_id: "deepseek", providers: {} };
}

function normalizeAiProviderStore(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const catalog = aiProviderCatalog();
  const normalized = emptyAiProviderStore();
  const providers = source.providers && typeof source.providers === "object" ? source.providers : {};
  const knownIds = new Set((catalog && Array.isArray(catalog.PROVIDER_PRESETS) ? catalog.PROVIDER_PRESETS : []).map((item) => item.provider_id));
  Object.keys(providers).forEach((providerId) => {
    if (!knownIds.has(providerId)) return;
    const value = providers[providerId] && typeof providers[providerId] === "object" ? providers[providerId] : {};
    const validation = catalog.validateProviderConfig({ ...value, provider_id: providerId });
    const key = sanitizeApiKey(value.api_key);
    if (!validation.ok || !key) return;
    normalized.providers[providerId] = { ...validation.config, api_key: key };
  });
  const active = String(source.active_provider_id || "").trim();
  if (knownIds.has(active)) normalized.active_provider_id = active;
  return normalized;
}

function hasConfiguredProvider(store, providerId) {
  const id = String(providerId || "").trim();
  return Boolean(id && store && store.providers && store.providers[id] && store.providers[id].api_key);
}

function activeAiProviderIdFromStores(localStore, sessionStore) {
  const catalog = aiProviderCatalog();
  const candidates = [
    String(sessionStore && sessionStore.active_provider_id || "").trim(),
    String(localStore && localStore.active_provider_id || "").trim(),
  ];
  for (const providerId of candidates) {
    if (hasConfiguredProvider(localStore, providerId) || hasConfiguredProvider(sessionStore, providerId)) return providerId;
  }
  const presets = catalog && Array.isArray(catalog.PROVIDER_PRESETS) ? catalog.PROVIDER_PRESETS : [];
  const fallback = presets.find((item) => hasConfiguredProvider(localStore, item.provider_id) || hasConfiguredProvider(sessionStore, item.provider_id));
  return fallback ? fallback.provider_id : "deepseek";
}

async function readAiProviderStore(area, key) {
  if (!area) return emptyAiProviderStore();
  const stored = await storageGet(area, [key]);
  return normalizeAiProviderStore(stored[key]);
}

async function writeAiProviderStore(area, key, store) {
  if (!area) return;
  const normalized = normalizeAiProviderStore(store);
  if (!Object.keys(normalized.providers).length && normalized.active_provider_id === "deepseek") {
    await storageRemove(area, [key]);
    return;
  }
  await storageSet(area, { [key]: normalized });
}

function providerStatusShape(config) {
  const resolved = config || {};
  const configured = !!resolved.api_key;
  const status = configured
    ? (resolved.storage_mode === "SESSION" ? "CONFIGURED_SESSION" : "CONFIGURED_DEVICE")
    : "NOT_CONFIGURED";
  return {
    provider: resolved.provider_name || "AI 服务",
    provider_id: resolved.provider_id || "deepseek",
    provider_kind: resolved.provider_kind || "openai_compatible",
    configured,
    status,
    storage_mode: configured ? resolved.storage_mode : "NOT_CONFIGURED",
    key_is_returned: false,
    model: resolved.model || "",
    model_identifier: resolved.model || "",
    endpoint: resolved.endpoint || "",
    origin_pattern: resolved.origin_pattern || "",
  };
}

async function resolveAiProviderConfig(providerId = "") {
  const localArea = deepSeekDeviceStorageArea();
  const sessionArea = deepSeekKeyStorageArea();
  const catalog = aiProviderCatalog();
  const [localStore, sessionStore, localLegacy, sessionLegacy] = await Promise.all([
    readAiProviderStore(localArea, LOCAL_KEYS.aiProviderConfigsDevice),
    readAiProviderStore(sessionArea, SESSION_KEYS.aiProviderConfigsSession),
    localArea ? storageGet(localArea, [LOCAL_KEYS.deepseekApiKeyDevice]) : Promise.resolve({}),
    sessionArea ? storageGet(sessionArea, [SESSION_KEYS.deepseekApiKeySession]) : Promise.resolve({}),
  ]);
  const requested = String(providerId || activeAiProviderIdFromStores(localStore, sessionStore)).trim() || "deepseek";
  const normalizedId = catalog.normalizeProviderId(requested);
  const sessionConfig = sessionStore.providers[normalizedId];
  const localConfig = localStore.providers[normalizedId];
  if (localConfig && localConfig.api_key) {
    if (sessionConfig && sessionArea) {
      const cleanedSession = { ...sessionStore, providers: { ...sessionStore.providers } };
      delete cleanedSession.providers[normalizedId];
      await writeAiProviderStore(sessionArea, SESSION_KEYS.aiProviderConfigsSession, cleanedSession);
    }
    return { ...localConfig, storage_mode: "DEVICE" };
  }
  if (sessionConfig && sessionConfig.api_key) return { ...sessionConfig, storage_mode: "SESSION" };
  if (normalizedId === "deepseek") {
    const localKey = sanitizeApiKey(localLegacy[LOCAL_KEYS.deepseekApiKeyDevice]);
    const sessionKey = sanitizeApiKey(sessionLegacy[SESSION_KEYS.deepseekApiKeySession] || memoryDeepSeekApiKey);
    const preset = catalog.providerPreset("deepseek");
    if (localKey) {
      if (sessionKey && sessionArea) await storageRemove(sessionArea, [SESSION_KEYS.deepseekApiKeySession]);
      memoryDeepSeekApiKey = "";
      return { ...catalog.normalizeProviderConfig(preset), api_key: localKey, storage_mode: "DEVICE" };
    }
    if (sessionKey) return { ...catalog.normalizeProviderConfig(preset), api_key: sessionKey, storage_mode: "SESSION" };
  }
  const preset = catalog.providerPreset(normalizedId);
  return { ...catalog.normalizeProviderConfig(preset), api_key: "", storage_mode: "NOT_CONFIGURED" };
}

async function selectedAiProviderId() {
  const localArea = deepSeekDeviceStorageArea();
  const sessionArea = deepSeekKeyStorageArea();
  const [localStore, sessionStore, localLegacy, sessionLegacy] = await Promise.all([
    readAiProviderStore(localArea, LOCAL_KEYS.aiProviderConfigsDevice),
    readAiProviderStore(sessionArea, SESSION_KEYS.aiProviderConfigsSession),
    localArea ? storageGet(localArea, [LOCAL_KEYS.deepseekApiKeyDevice]) : Promise.resolve({}),
    sessionArea ? storageGet(sessionArea, [SESSION_KEYS.deepseekApiKeySession]) : Promise.resolve({}),
  ]);
  const legacyDeepSeekConfigured = Boolean(
    sanitizeApiKey(localLegacy[LOCAL_KEYS.deepseekApiKeyDevice])
      || sanitizeApiKey(sessionLegacy[SESSION_KEYS.deepseekApiKeySession])
      || sanitizeApiKey(memoryDeepSeekApiKey),
  );
  const isConfigured = (providerId) => hasConfiguredProvider(localStore, providerId)
    || hasConfiguredProvider(sessionStore, providerId)
    || (providerId === "deepseek" && legacyDeepSeekConfigured);
  const activeCandidates = [sessionStore.active_provider_id, localStore.active_provider_id]
    .map((value) => String(value || "").trim());
  const selected = activeCandidates.find((providerId) => isConfigured(providerId));
  if (selected) return selected;
  const fallback = aiProviderCatalog().PROVIDER_PRESETS.find((item) => isConfigured(item.provider_id));
  return fallback ? fallback.provider_id : "deepseek";
}

async function aiProviderStatus(providerId = "") {
  const resolved = await resolveAiProviderConfig(providerId || await selectedAiProviderId());
  return providerStatusShape(resolved);
}

async function allAiProviderStatuses() {
  const catalog = aiProviderCatalog();
  const statuses = await Promise.all(catalog.PROVIDER_PRESETS.map((item) => aiProviderStatus(item.provider_id)));
  const activeProviderId = await selectedAiProviderId();
  return { active_provider_id: activeProviderId, active_provider: statuses.find((item) => item.provider_id === activeProviderId) || statuses[0], providers: statuses };
}

async function selectAiProvider(providerId = "") {
  const catalog = aiProviderCatalog();
  const requestedId = String(providerId || "").trim();
  const knownProvider = catalog.PROVIDER_PRESETS.find((item) => item.provider_id === requestedId);
  const providerState = await allAiProviderStatuses();
  if (!knownProvider) {
    return {
      ok: false,
      error_code: "AI_PROVIDER_NOT_FOUND",
      ai_provider: providerState.active_provider,
      ai_providers: providerState.providers,
      deepseek_provider: await deepSeekProviderStatus(),
    };
  }

  const resolved = await resolveAiProviderConfig(requestedId);
  if (!resolved.api_key) {
    return {
      ok: false,
      error_code: "AI_PROVIDER_NOT_CONFIGURED",
      ai_provider: providerState.active_provider,
      ai_providers: providerState.providers,
      deepseek_provider: await deepSeekProviderStatus(),
    };
  }

  const localArea = deepSeekDeviceStorageArea();
  const sessionArea = deepSeekKeyStorageArea();
  const [localStore, sessionStore] = await Promise.all([
    readAiProviderStore(localArea, LOCAL_KEYS.aiProviderConfigsDevice),
    readAiProviderStore(sessionArea, SESSION_KEYS.aiProviderConfigsSession),
  ]);
  localStore.active_provider_id = requestedId;
  sessionStore.active_provider_id = requestedId;
  await Promise.all([
    writeAiProviderStore(localArea, LOCAL_KEYS.aiProviderConfigsDevice, localStore),
    writeAiProviderStore(sessionArea, SESSION_KEYS.aiProviderConfigsSession, sessionStore),
  ]);

  const nextState = await allAiProviderStatuses();
  return {
    ok: true,
    ai_provider: nextState.active_provider,
    ai_providers: nextState.providers,
    deepseek_provider: await deepSeekProviderStatus(),
  };
}

async function saveAiProviderConfig(raw = {}) {
  const source = raw && typeof raw === "object" ? raw : {};
  const catalog = aiProviderCatalog();
  const validation = catalog.validateProviderConfig(source);
  const providerId = validation.config.provider_id;
  const key = sanitizeApiKey(source.api_key);
  if (!validation.ok) return { ok: false, error_code: validation.error_code, ai_provider: await aiProviderStatus(providerId), deepseek_provider: await deepSeekProviderStatus() };
  if (!key) return { ok: false, error_code: providerId === "deepseek" ? "DEEPSEEK_API_KEY_MISSING" : "AI_PROVIDER_API_KEY_MISSING", ai_provider: await aiProviderStatus(providerId), deepseek_provider: await deepSeekProviderStatus() };
  const mode = normalizeDeepSeekStorageMode(source.storage_mode);
  const targetArea = mode === "DEVICE" ? deepSeekDeviceStorageArea() : deepSeekKeyStorageArea();
  const targetKey = mode === "DEVICE" ? LOCAL_KEYS.aiProviderConfigsDevice : SESSION_KEYS.aiProviderConfigsSession;
  if (!targetArea) return { ok: false, error_code: mode === "DEVICE" ? "AI_PROVIDER_DEVICE_STORAGE_UNAVAILABLE" : "AI_PROVIDER_SESSION_STORAGE_UNAVAILABLE", ai_provider: await aiProviderStatus(providerId), deepseek_provider: await deepSeekProviderStatus() };
  const targetStore = await readAiProviderStore(targetArea, targetKey);
  targetStore.providers[providerId] = { ...validation.config, api_key: key };
  targetStore.active_provider_id = providerId;
  await writeAiProviderStore(targetArea, targetKey, targetStore);
  const otherArea = mode === "DEVICE" ? deepSeekKeyStorageArea() : deepSeekDeviceStorageArea();
  const otherKey = mode === "DEVICE" ? SESSION_KEYS.aiProviderConfigsSession : LOCAL_KEYS.aiProviderConfigsDevice;
  const otherStore = await readAiProviderStore(otherArea, otherKey);
  delete otherStore.providers[providerId];
  otherStore.active_provider_id = providerId;
  await writeAiProviderStore(otherArea, otherKey, otherStore);
  if (providerId === "deepseek") {
    if (mode === "DEVICE") {
      await storageSet(deepSeekDeviceStorageArea(), { [LOCAL_KEYS.deepseekApiKeyDevice]: key });
      await storageRemove(deepSeekKeyStorageArea(), [SESSION_KEYS.deepseekApiKeySession]);
    } else {
      await storageSet(deepSeekKeyStorageArea(), { [SESSION_KEYS.deepseekApiKeySession]: key });
      await storageRemove(deepSeekDeviceStorageArea(), [LOCAL_KEYS.deepseekApiKeyDevice]);
    }
  }
  memoryDeepSeekApiKey = "";
  await addLog("info", mode === "DEVICE" ? "ai_provider_saved_device" : "ai_provider_saved_session", "AI provider configured", { provider_id: providerId });
  return { ok: true, ai_provider: await aiProviderStatus(providerId), deepseek_provider: await deepSeekProviderStatus() };
}

async function setAiProviderStorageMode(rawMode, providerId = "") {
  const current = await resolveAiProviderConfig(providerId || await selectedAiProviderId());
  if (!current.api_key) return { ok: false, error_code: current.provider_id === "deepseek" ? "DEEPSEEK_API_KEY_MISSING" : "AI_PROVIDER_API_KEY_MISSING", ai_provider: providerStatusShape(current), deepseek_provider: await deepSeekProviderStatus() };
  const targetMode = normalizeDeepSeekStorageMode(rawMode);
  if (current.storage_mode === targetMode) return { ok: true, ai_provider: providerStatusShape(current), deepseek_provider: await deepSeekProviderStatus() };
  return saveAiProviderConfig({ ...current, api_key: current.api_key, storage_mode: targetMode });
}

async function clearAiProviderConfig(providerId = "") {
  const id = aiProviderCatalog().normalizeProviderId(providerId || await selectedAiProviderId());
  const localArea = deepSeekDeviceStorageArea();
  const sessionArea = deepSeekKeyStorageArea();
  const [localStore, sessionStore] = await Promise.all([
    readAiProviderStore(localArea, LOCAL_KEYS.aiProviderConfigsDevice),
    readAiProviderStore(sessionArea, SESSION_KEYS.aiProviderConfigsSession),
  ]);
  delete localStore.providers[id];
  delete sessionStore.providers[id];
  const fallbackProviderId = activeAiProviderIdFromStores(localStore, sessionStore);
  localStore.active_provider_id = fallbackProviderId;
  sessionStore.active_provider_id = fallbackProviderId;
  await Promise.all([
    writeAiProviderStore(localArea, LOCAL_KEYS.aiProviderConfigsDevice, localStore),
    writeAiProviderStore(sessionArea, SESSION_KEYS.aiProviderConfigsSession, sessionStore),
  ]);
  if (id === "deepseek") {
    await storageRemove(localArea, [LOCAL_KEYS.deepseekApiKeyDevice]);
    await storageRemove(sessionArea, [SESSION_KEYS.deepseekApiKeySession]);
    memoryDeepSeekApiKey = "";
  }
  await addLog("info", "ai_provider_cleared", "AI provider key cleared", { provider_id: id });
  return { ok: true, ai_provider: await aiProviderStatus(), deepseek_provider: await deepSeekProviderStatus() };
}

async function getDeepSeekApiKey() {
  return (await resolveAiProviderConfig("deepseek")).api_key;
}

async function deepSeekProviderStatus() {
  return aiProviderStatus("deepseek");
}

async function resolveDeepSeekApiKey() {
  const resolved = await resolveAiProviderConfig("deepseek");
  return { api_key: resolved.api_key, storage_mode: resolved.storage_mode };
}

async function saveDeepSeekApiKey(rawKey, rawMode, extra = {}) {
  return saveAiProviderConfig({ ...extra, provider_id: "deepseek", api_key: rawKey, storage_mode: rawMode });
}

async function setDeepSeekKeyStorageMode(rawMode) {
  return setAiProviderStorageMode(rawMode, "deepseek");
}

async function clearDeepSeekApiKey() {
  return clearAiProviderConfig("deepseek");
}

async function makeConfiguredAiProvider() {
  const resolved = await resolveAiProviderConfig();
  const fetchImpl = typeof fetch === "function" ? fetch.bind(globalThis) : null;
  if (resolved.provider_id === "deepseek") {
    return BossAIPrescreen.makeDeepSeekProvider({
      apiKey: resolved.api_key,
      endpoint: resolved.endpoint,
      model: resolved.model,
      storageMode: resolved.storage_mode,
      fetchImpl,
    });
  }
  return BossAIPrescreen.makeOpenAICompatibleProvider({
    apiKey: resolved.api_key,
    endpoint: resolved.endpoint,
    model: resolved.model,
    providerId: resolved.provider_id,
    providerKind: resolved.provider_kind,
    providerName: resolved.provider_name,
    supportsJsonObject: resolved.supports_json_object,
    storageMode: resolved.storage_mode,
    fetchImpl,
  });
}

async function makeDeepSeekProvider() {
  return makeConfiguredAiProvider();
}

function emptyAnonymousCounts() {
  return LIST_CARD_COUNT_KEYS.reduce((result, key) => {
    result[key] = 0;
    return result;
  }, {});
}

function sanitizeAnonymousCounts(raw = {}) {
  const counts = emptyAnonymousCounts();
  LIST_CARD_COUNT_KEYS.forEach((key) => {
    const value = Number(raw && raw[key]);
    counts[key] = Number.isFinite(value) && value > 0 ? value : 0;
  });
  return counts;
}

function statusForReason(reasonCode) {
  if (reasonCode === "READING") return "READING";
  if (reasonCode === "EMPTY_LIST") return "EMPTY_LIST";
  if (["NOT_READ", "CLEARED", "ACTIVE_TAB_CHANGED", "TAB_NAVIGATED", "TAB_CLOSED"].includes(reasonCode)) return "IDLE";
  return "FAILED";
}

function emptyCandidateList(reasonCode = "NOT_READ", status = "", failureStage = "") {
  const safeStatus = LIST_CARD_STATUSES.has(status) ? status : statusForReason(reasonCode);
  return {
    schema_version: LIST_CARD_SCHEMA_VERSION,
    captured_at: "",
    source: "CURRENT_LOADED_CANDIDATE_LIST",
    source_list_type: "UNKNOWN_ACTIVE_LIST",
    loaded_candidate_count: 0,
    batch_loaded_count: 0,
    batch_valid_count: 0,
    new_candidate_count: 0,
    updated_candidate_count: 0,
    duplicate_candidate_count: 0,
    session_total_count: 0,
    profiles: [],
    status: safeStatus,
    reason_code: reasonCode,
    failure_stage: safeStatus === "FAILED" ? (failureStage || "BACKGROUND") : "",
    anonymous_counts: emptyAnonymousCounts(),
    values_storage_scope: "background_volatile_memory",
    writes_storage: false,
    writes_logs: false,
    writes_reports: false,
    writes_network: false,
    ai_prescreen_run: false,
    real_action_performed: false,
  };
}

function noValidFrameResponse(response) {
  if (!response) return true;
  return ["MESSAGE_TIMEOUT", "MESSAGE_PORT_CLOSED"].includes(response.error_code);
}

function sanitizeField(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const value = Array.isArray(source.value)
    ? source.value.map((item) => String(item || "").replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 12)
    : String(source.value || "").replace(/\s+/g, " ").trim().slice(0, 240);
  const state = ["PRESENT", "MISSING", "TRUNCATED_OR_PARTIAL", "AMBIGUOUS"].includes(source.state)
    ? source.state
    : (Array.isArray(value) ? (value.length ? "PRESENT" : "MISSING") : (value ? "PRESENT" : "MISSING"));
  return {
    state,
    value,
    reason_code: typeof source.reason_code === "string" && source.reason_code ? source.reason_code.slice(0, 80) : (state === "MISSING" ? "FIELD_NOT_VISIBLE" : "OK"),
  };
}

function sanitizeProfile(raw, fallbackIndex) {
  const source = raw && typeof raw === "object" ? raw : {};
  const fields = source.fields && typeof source.fields === "object" ? source.fields : {};
  const jobSearchStatus = sanitizeField(fields.job_search_status || fields.job_status);
  const workExperiences = sanitizeField(fields.work_experiences || fields.recent_work_summary);
  const educationExperiences = sanitizeField(fields.education_experiences || fields.education_summary);
  return {
    schema_version: LIST_CARD_PROFILE_SCHEMA_VERSION,
    session_candidate_key: typeof source.session_candidate_key === "string" && source.session_candidate_key
      ? source.session_candidate_key.slice(0, 80)
      : `session-candidate-${String(fallbackIndex + 1).padStart(3, "0")}`,
    session_candidate_key_source: typeof source.session_candidate_key_source === "string" ? source.session_candidate_key_source.slice(0, 80) : "session_ordinal",
    display_name: sanitizeField(source.display_name),
    fields: {
      age: sanitizeField(fields.age),
      work_years: sanitizeField(fields.work_years),
      education: sanitizeField(fields.education),
      job_search_status: jobSearchStatus,
      job_status: jobSearchStatus,
      expected_city: sanitizeField(fields.expected_city),
      expected_position: sanitizeField(fields.expected_position),
      expected_salary: sanitizeField(fields.expected_salary),
      expectation_summary: sanitizeField(fields.expectation_summary),
      advantage_summary: sanitizeField(fields.advantage_summary),
      skill_tags: sanitizeField(fields.skill_tags),
      work_experiences: workExperiences,
      education_experiences: educationExperiences,
      recent_work_summary: workExperiences,
      education_summary: educationExperiences,
    },
    prescreen_status: "NOT_RUN",
    raw_platform_id_exported: false,
    storage_exported: false,
    log_exported: false,
  };
}

function nonNegativeNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function normalizeCandidateList(raw, fallbackReasonCode = "OK") {
  if (!raw || typeof raw !== "object" || raw.schema_version !== LIST_CARD_SCHEMA_VERSION || !Array.isArray(raw.profiles)) {
    return emptyCandidateList("LIST_CARD_SCHEMA_INVALID", "FAILED");
  }
  const profiles = raw.profiles.slice(0, MAX_SESSION_PROFILES).map(sanitizeProfile);
  const rawStatus = LIST_CARD_STATUSES.has(raw.status) ? raw.status : "";
  const reasonCode = typeof raw.reason_code === "string" && raw.reason_code ? raw.reason_code.slice(0, 80) : fallbackReasonCode;
  const sourceListType = SOURCE_LIST_TYPES.has(raw.source_list_type) ? raw.source_list_type : "UNKNOWN_ACTIVE_LIST";
  let status = rawStatus || (profiles.length > 0 ? "RESULT_READY" : statusForReason(reasonCode));
  if (status === "RESULT_READY" && profiles.length === 0) {
    status = "FAILED";
  }
  const keepProfiles = status === "RESULT_READY" || status === "READING" || status === "FAILED";
  const normalized = {
    ...emptyCandidateList(reasonCode, status),
    captured_at: typeof raw.captured_at === "string" ? raw.captured_at.slice(0, 80) : new Date().toISOString(),
    source_list_type: sourceListType,
    loaded_candidate_count: profiles.length,
    profiles: keepProfiles ? profiles : [],
    status,
    reason_code: status === "RESULT_READY" ? "OK" : reasonCode,
    failure_stage: typeof raw.failure_stage === "string" ? raw.failure_stage.slice(0, 80) : (status === "FAILED" ? "CARD_DISCOVERY" : ""),
    anonymous_counts: sanitizeAnonymousCounts(raw.anonymous_counts),
    batch_loaded_count: nonNegativeNumber(raw.batch_loaded_count),
    batch_valid_count: nonNegativeNumber(raw.batch_valid_count),
    new_candidate_count: nonNegativeNumber(raw.new_candidate_count),
    updated_candidate_count: nonNegativeNumber(raw.updated_candidate_count),
    duplicate_candidate_count: nonNegativeNumber(raw.duplicate_candidate_count),
    session_total_count: nonNegativeNumber(raw.session_total_count) || profiles.length,
    values_storage_scope: "background_volatile_memory",
  };
  if (normalized.status === "FAILED" && !normalized.reason_code) normalized.reason_code = "LIST_CARD_READ_FAILED";
  if (normalized.status === "RESULT_READY" && normalized.loaded_candidate_count === 0) {
    return emptyCandidateList("CURRENT_CANDIDATE_CARD_NOT_FOUND", "FAILED");
  }
  return normalized;
}

function fieldHasValue(field) {
  if (!field || typeof field !== "object" || field.state === "MISSING") return false;
  if (Array.isArray(field.value)) return field.value.length > 0;
  return String(field.value || "").trim() !== "";
}

function mergeField(existing, incoming) {
  const oldField = sanitizeField(existing);
  const newField = sanitizeField(incoming);
  if (fieldHasValue(newField)) return newField;
  if (fieldHasValue(oldField)) return oldField;
  return newField;
}

function mergeProfile(existing, incoming) {
  if (!existing) return sanitizeProfile(incoming, 0);
  const oldProfile = sanitizeProfile(existing, 0);
  const newProfile = sanitizeProfile(incoming, 0);
  const fields = {};
  PROFILE_FIELD_KEYS.forEach((key) => {
    fields[key] = mergeField(oldProfile.fields && oldProfile.fields[key], newProfile.fields && newProfile.fields[key]);
  });
  fields.job_status = fields.job_search_status;
  fields.recent_work_summary = fields.work_experiences;
  fields.education_summary = fields.education_experiences;
  return {
    ...oldProfile,
    display_name: mergeField(oldProfile.display_name, newProfile.display_name),
    fields,
    prescreen_status: "NOT_RUN",
    raw_platform_id_exported: false,
    storage_exported: false,
    log_exported: false,
  };
}

function withFailureStatus(reasonCode, failureStage = "BACKGROUND", counts = null) {
  const previous = normalizeCandidateList(memoryCandidateList, memoryCandidateList && memoryCandidateList.reason_code ? memoryCandidateList.reason_code : "OK");
  const hasProfiles = Array.isArray(previous.profiles) && previous.profiles.length > 0;
  return {
    ...(hasProfiles ? previous : emptyCandidateList(reasonCode, "FAILED", failureStage)),
    status: "FAILED",
    reason_code: reasonCode,
    failure_stage: failureStage,
    captured_at: new Date().toISOString(),
    anonymous_counts: counts ? sanitizeAnonymousCounts(counts) : sanitizeAnonymousCounts(previous.anonymous_counts),
    session_total_count: hasProfiles ? previous.profiles.length : 0,
    loaded_candidate_count: hasProfiles ? previous.profiles.length : 0,
    values_storage_scope: "background_volatile_memory",
  };
}

function ensureCandidateListSession(tabTokenValue) {
  if (candidateListSession.tab_token !== tabTokenValue || !candidateListSession.session_seed) {
    candidateListSession = {
      tab_token: tabTokenValue,
      session_seed: makeRequestId("list-session"),
    };
    memoryCandidateList = emptyCandidateList("NOT_READ");
  }
  return candidateListSession;
}

function mergeCandidateBatch(batch) {
  const previous = normalizeCandidateList(memoryCandidateList, memoryCandidateList && memoryCandidateList.reason_code ? memoryCandidateList.reason_code : "OK");
  const byKey = new Map();
  const order = [];
  previous.profiles.forEach((profile) => {
    const key = profile && profile.session_candidate_key;
    if (!key || byKey.has(key)) return;
    byKey.set(key, profile);
    order.push(key);
  });
  let newCount = 0;
  let duplicateCount = 0;
  let updatedCount = 0;
  batch.profiles.forEach((profile) => {
    const key = profile && profile.session_candidate_key;
    if (!key) return;
    if (byKey.has(key)) {
      duplicateCount += 1;
      updatedCount += 1;
      byKey.set(key, mergeProfile(byKey.get(key), profile));
    } else {
      newCount += 1;
      byKey.set(key, sanitizeProfile(profile, order.length));
      order.push(key);
    }
  });
  const profiles = order.slice(0, MAX_SESSION_PROFILES).map((key) => byKey.get(key)).filter(Boolean);
  const merged = {
    ...emptyCandidateList("OK", "RESULT_READY"),
    captured_at: batch.captured_at || new Date().toISOString(),
    source_list_type: SOURCE_LIST_TYPES.has(batch.source_list_type) ? batch.source_list_type : "UNKNOWN_ACTIVE_LIST",
    loaded_candidate_count: profiles.length,
    batch_loaded_count: batch.batch_loaded_count || (batch.anonymous_counts && batch.anonymous_counts.card_item_count) || batch.profiles.length,
    batch_valid_count: batch.batch_valid_count || batch.profiles.length,
    new_candidate_count: newCount,
    updated_candidate_count: updatedCount,
    duplicate_candidate_count: duplicateCount,
    session_total_count: profiles.length,
    profiles,
    status: "RESULT_READY",
    reason_code: "OK",
    failure_stage: "",
    anonymous_counts: sanitizeAnonymousCounts(batch.anonymous_counts),
    values_storage_scope: "background_volatile_memory",
  };
  memoryCandidateList = merged;
  return merged;
}

function candidateListSummary(list = memoryCandidateList) {
  const normalized = normalizeCandidateList(list, list && list.reason_code ? list.reason_code : "OK");
  const missingOrPartial = normalized.profiles.reduce((count, profile) => {
    const fields = profile.fields || {};
    return count + PROFILE_FIELD_KEYS.filter((key) => {
      const state = fields[key] && fields[key].state;
      return state === "MISSING" || state === "TRUNCATED_OR_PARTIAL" || state === "AMBIGUOUS";
    }).length;
  }, 0);
  return {
    schema_version: LIST_CARD_SUMMARY_SCHEMA_VERSION,
    status: normalized.status,
    reason_code: normalized.reason_code,
    failure_stage: normalized.failure_stage || "",
    loaded_candidate_count: normalized.loaded_candidate_count,
    batch_loaded_count: normalized.batch_loaded_count,
    batch_valid_count: normalized.batch_valid_count,
    new_candidate_count: normalized.new_candidate_count,
    updated_candidate_count: normalized.updated_candidate_count,
    duplicate_candidate_count: normalized.duplicate_candidate_count,
    session_total_count: normalized.session_total_count || normalized.loaded_candidate_count,
    source_list_type: normalized.source_list_type,
    missing_or_partial_field_count: missingOrPartial,
    anonymous_counts: sanitizeAnonymousCounts(normalized.anonymous_counts),
    ai_prescreen_run: memoryAiPrescreen && memoryAiPrescreen.status && memoryAiPrescreen.status !== "NOT_RUN",
    values_storage_scope: "background_volatile_memory",
    writes_storage: false,
  };
}

function cloneCandidateListSnapshot(list) {
  try {
    return JSON.parse(JSON.stringify(list || emptyCandidateList("NOT_READ")));
  } catch (_error) {
    return emptyCandidateList("SNAPSHOT_FAILED");
  }
}

function cancelActiveAiRun(reasonCode = "CLEARED") {
  if (activeAiRun && !activeAiRun.settled) {
    activeAiRun.cancelled = true;
    activeAiRun.cancel_reason = reasonCode;
    aiRunGeneration += 1;
    activeAiRun = null;
  }
  aiPrescreenInFlight = false;
}

function acquireAiRequestSlot() {
  return new Promise((resolve) => {
    const grant = () => {
      aiRequestActive += 1;
      resolve(() => {
        aiRequestActive = Math.max(0, aiRequestActive - 1);
        const next = aiRequestWaiters.shift();
        if (next) next();
      });
    };
    if (aiRequestActive < 2) grant();
    else aiRequestWaiters.push(grant);
  });
}

function isCurrentAiRun(run) {
  return Boolean(run && activeAiRun === run && !run.cancelled && run.generation === aiRunGeneration);
}

function safeAiProgress(run, state) {
  const progress = state && state.progress ? state.progress : {};
  return {
    run_id: run.run_id,
    run_status: ["RUNNING", "COMPLETED", "FAILED", "CANCELLED"].includes(progress.run_status) ? progress.run_status : "RUNNING",
    total_count: Math.max(0, Number(progress.total_count || 0)),
    completed_count: Math.max(0, Number(progress.completed_count || 0)),
    in_flight_count: Math.max(0, Number(progress.in_flight_count || 0)),
    queued_count: Math.max(0, Number(progress.queued_count || 0)),
    failed_count: Math.max(0, Number(progress.failed_count || 0)),
    keyword_skipped_count: Math.max(0, Number(progress.keyword_skipped_count || 0)),
    changed_session_candidate_id: typeof progress.changed_session_candidate_id === "string" ? progress.changed_session_candidate_id : "",
    changed_candidate_state: typeof progress.changed_candidate_state === "string" ? progress.changed_candidate_state : "",
  };
}

function broadcastAiProgress(run, state) {
  if (!isCurrentAiRun(run)) return;
  const progress = safeAiProgress(run, state);
  memoryAiPrescreen = { ...state, run_id: run.run_id, progress };
  if (!chrome.runtime || typeof chrome.runtime.sendMessage !== "function") return;
  try {
    const message = BossMessageProtocol.makeMessage("AI_SCREENING_PROGRESS_UPDATED", "background", progress);
    const result = chrome.runtime.sendMessage(message, () => {
      if (chrome.runtime && chrome.runtime.lastError) return;
    });
    if (result && typeof result.catch === "function") result.catch(() => {});
  } catch (_error) {
    // The Side Panel may be closed; volatile progress remains available to GET_STATUS.
  }
}

function clearCandidateList(reasonCode = "CLEARED") {
  cancelActiveAiRun(reasonCode);
  latestCandidateListRequestId += 1;
  candidateListReadInFlight = false;
  candidateListSession = { tab_token: "", session_seed: "" };
  memoryCandidateList = emptyCandidateList(reasonCode);
  memoryAiPrescreen = BossAIPrescreen.emptyState("NOT_RUN");
  return memoryCandidateList;
}

function makeRequestId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 10)}`;
}

function tabToken(tab) {
  return `${tab && tab.id != null ? tab.id : ""}|${tab && tab.windowId != null ? tab.windowId : ""}|${tab && tab.url ? tab.url : ""}`;
}

function isAllowedBossUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return url.protocol === "https:"
      && (url.hostname === "zhipin.com" || url.hostname.endsWith(".zhipin.com"));
  } catch (_error) {
    return false;
  }
}

async function queryActiveAllowedBossTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const allowed = (Array.isArray(tabs) ? tabs : []).filter((tab) => isAllowedBossUrl(tab && tab.url));
  if (allowed.length !== 1) throw new Error("NO_ACTIVE_BOSS_TAB");
  return allowed[0];
}

async function verifyActiveBossTabUnchanged(originalToken) {
  try {
    const tab = await queryActiveAllowedBossTab();
    if (tabToken(tab) !== originalToken) return { ok: false, error_code: "ACTIVE_TAB_CHANGED", tab };
    return { ok: true, tab };
  } catch (_error) {
    return { ok: false, error_code: "NO_ACTIVE_BOSS_TAB" };
  }
}

function sendTabMessage(tabId, message, options = {}) {
  const timeoutMs = Number(options.timeout_ms || MESSAGE_TIMEOUT_MS);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => finish({ ok: false, error_code: "MESSAGE_TIMEOUT" }), timeoutMs);
    try {
      chrome.tabs.sendMessage(tabId, message, {}, (response) => {
        const lastError = chrome.runtime && chrome.runtime.lastError;
        if (lastError) {
          finish({ ok: false, error_code: "MESSAGE_PORT_CLOSED", message: String(lastError.message || "") });
          return;
        }
        finish(response);
      });
    } catch (_error) {
      finish({ ok: false, error_code: "MESSAGE_SEND_FAILED" });
    }
  });
}

function candidateLocateHints(profile) {
  const fields = profile && profile.fields ? profile.fields : {};
  const valueOf = (field) => {
    if (!field || field.state === "MISSING") return "";
    return Array.isArray(field.value) ? field.value.join(" ") : String(field.value || "");
  };
  return {
    display_name: valueOf(profile && profile.display_name),
    age: valueOf(fields.age),
    work_years: valueOf(fields.work_years),
    education: valueOf(fields.education),
    expected_city: valueOf(fields.expected_city),
    expected_position: valueOf(fields.expected_position),
    expected_salary: valueOf(fields.expected_salary),
  };
}

async function locateCandidateCard(payload = {}) {
  const targetKey = typeof payload.session_candidate_key === "string" ? payload.session_candidate_key.slice(0, 120) : "";
  const profile = memoryCandidateList && Array.isArray(memoryCandidateList.profiles)
    ? memoryCandidateList.profiles.find((item) => item && item.session_candidate_key === targetKey)
    : null;
  if (!profile) return { ok: false, error_code: "CANDIDATE_SESSION_ID_NOT_FOUND" };
  try {
    const tab = await queryActiveAllowedBossTab();
    const originalToken = tabToken(tab);
    const response = await sendTabMessage(tab.id, BossMessageProtocol.makeMessage("LOCATE_CANDIDATE_CARD", "background", {
      session_seed: candidateListSession.session_seed,
      session_candidate_key: targetKey,
      match_hints: candidateLocateHints(profile),
    }), { timeout_ms: MESSAGE_TIMEOUT_MS });
    const unchanged = await verifyActiveBossTabUnchanged(originalToken);
    if (!unchanged.ok) return { ok: false, error_code: unchanged.error_code };
    if (!response || response.ok !== true) {
      return { ok: false, error_code: (response && response.error_code) || "CANDIDATE_CARD_NOT_FOUND_IN_CURRENT_LIST", locate: response && response.locate };
    }
    return { ok: true, locate: response.locate || null };
  } catch (error) {
    return { ok: false, error_code: error && error.message === "NO_ACTIVE_BOSS_TAB" ? "NO_ACTIVE_BOSS_TAB" : "CANDIDATE_LOCATE_FAILED" };
  }
}

function normalizeJobOptimizationContext(rawContext = {}) {
  const source = rawContext && typeof rawContext === "object" ? rawContext : {};
  const rawKeywords = Array.isArray(source.target_keywords)
    ? source.target_keywords
    : String(source.target_keywords || "").split(/[，,;；\r\n]+/);
  const seen = new Set();
  const targetKeywords = [];
  rawKeywords.forEach((item) => {
    const keyword = String(item || "").replace(/\s+/g, " ").trim().slice(0, 120);
    const key = keyword.toLocaleLowerCase();
    if (!keyword || seen.has(key) || targetKeywords.length >= 24) return;
    seen.add(key);
    targetKeywords.push(keyword);
  });
  return {
    job_title: String(source.job_title || "").replace(/\s+/g, " ").trim().slice(0, 160),
    target_keywords: targetKeywords,
  };
}

async function optimizeJobRequirements(rawRequirements, rawContext = {}) {
  const source = String(rawRequirements || "").replace(/\s+/g, " ").trim().slice(0, 1200);
  const context = normalizeJobOptimizationContext(rawContext);
  if (!source && !context.job_title && !context.target_keywords.length) {
    return { ok: false, error_code: "JOB_OPTIMIZATION_INPUT_MISSING" };
  }
  try {
    const provider = globalThis.__BossAIPrescreenProvider || await makeDeepSeekProvider();
    if (!provider || typeof provider.optimizeRequirements !== "function") return { ok: false, error_code: "DEEPSEEK_OPTIMIZATION_NOT_SUPPORTED" };
    const result = await provider.optimizeRequirements(source, context);
    const optimized = String(result && result.optimized_requirements || "").replace(/\s+/g, " ").trim().slice(0, 1200);
    if (!optimized) return { ok: false, error_code: "DEEPSEEK_OPTIMIZATION_INVALID" };
    return { ok: true, optimized_requirements: optimized };
  } catch (error) {
    const code = error && error.code ? String(error.code) : "DEEPSEEK_OPTIMIZATION_FAILED";
    return { ok: false, error_code: code.startsWith("DEEPSEEK_") ? code : "DEEPSEEK_OPTIMIZATION_FAILED" };
  }
}

async function waitForReadiness(tab, payload = {}) {
  const response = await sendTabMessage(tab.id, BossMessageProtocol.makeMessage("READINESS_PROBE", "background", payload), { timeout_ms: MESSAGE_TIMEOUT_MS });
  const readiness = response && response.readiness ? response.readiness : {};
  if (!response || response.ok !== true) return { ok: false, error_code: (response && response.error_code) || "CONTENT_SCRIPT_NOT_READY", response };
  if (readiness.content_bridge_version !== EXPECTED_CONTENT_BRIDGE_VERSION) return { ok: false, error_code: "CONTENT_BRIDGE_VERSION_MISMATCH", response };
  if (readiness.supported_candidate_list_reader !== true) return { ok: false, error_code: "LIST_CARD_READER_NOT_READY", response };
  return { ok: true, response };
}

async function readCurrentCandidateListCards(payload = {}) {
  if (candidateListReadInFlight) {
    return {
      ok: false,
      error_code: "LIST_CARD_READ_ALREADY_IN_PROGRESS",
      candidate_list: memoryCandidateList,
      candidate_list_summary: candidateListSummary(memoryCandidateList),
    };
  }
  const requestId = typeof payload.request_id === "string" && payload.request_id ? payload.request_id.slice(0, 80) : makeRequestId("list-read");
  latestCandidateListRequestId += 1;
  const requestOrdinal = latestCandidateListRequestId;
  candidateListReadInFlight = true;
  try {
    const tab = await queryActiveAllowedBossTab();
    const originalToken = tabToken(tab);
    const session = ensureCandidateListSession(originalToken);
    const previous = normalizeCandidateList(memoryCandidateList, memoryCandidateList && memoryCandidateList.reason_code ? memoryCandidateList.reason_code : "OK");
    memoryCandidateList = {
      ...previous,
      status: "READING",
      reason_code: "READING",
      failure_stage: "",
      captured_at: previous.captured_at || new Date().toISOString(),
      session_total_count: previous.profiles.length,
      loaded_candidate_count: previous.profiles.length,
    };
    const readiness = await waitForReadiness(tab, { request_id: requestId });
    if (!readiness.ok) {
      memoryCandidateList = withFailureStatus(readiness.error_code, "BACKGROUND");
      return { ok: false, request_id: requestId, error_code: readiness.error_code, candidate_list: memoryCandidateList, candidate_list_summary: candidateListSummary(memoryCandidateList) };
    }
    const unchangedBefore = await verifyActiveBossTabUnchanged(originalToken);
    if (!unchangedBefore.ok) {
      memoryCandidateList = clearCandidateList(unchangedBefore.error_code);
      return { ok: false, request_id: requestId, error_code: unchangedBefore.error_code, candidate_list: memoryCandidateList, candidate_list_summary: candidateListSummary(memoryCandidateList) };
    }
    const response = await sendTabMessage(
      tab.id,
      BossMessageProtocol.makeMessage("READ_CURRENT_CANDIDATE_LIST_CARDS", "background", {
        request_id: requestId,
        session_seed: session.session_seed,
      }),
      { timeout_ms: MESSAGE_TIMEOUT_MS },
    );
    const unchangedAfter = await verifyActiveBossTabUnchanged(originalToken);
    if (!unchangedAfter.ok) {
      memoryCandidateList = clearCandidateList(unchangedAfter.error_code);
      return { ok: false, request_id: requestId, error_code: unchangedAfter.error_code, candidate_list: memoryCandidateList, candidate_list_summary: candidateListSummary(memoryCandidateList) };
    }
    if (requestOrdinal !== latestCandidateListRequestId) {
      return { ok: false, request_id: requestId, error_code: "STALE_LIST_CARD_RESPONSE_IGNORED", candidate_list: memoryCandidateList, candidate_list_summary: candidateListSummary(memoryCandidateList) };
    }
    if (!response || !response.candidate_list) {
      const reasonCode = noValidFrameResponse(response)
        ? "CURRENT_CANDIDATE_LIST_ROOT_NOT_FOUND"
        : ((response && response.error_code) || "LIST_CARD_READ_FAILED");
      memoryCandidateList = withFailureStatus(reasonCode, reasonCode === "CURRENT_CANDIDATE_LIST_ROOT_NOT_FOUND" ? "CARD_DISCOVERY" : "BACKGROUND");
      return { ok: false, request_id: requestId, error_code: memoryCandidateList.reason_code, candidate_list: memoryCandidateList, candidate_list_summary: candidateListSummary(memoryCandidateList) };
    }
    const normalized = normalizeCandidateList(response.candidate_list, (response && response.error_code) || "OK");
    if (normalized.status === "FAILED") {
      memoryCandidateList = withFailureStatus(normalized.reason_code, normalized.failure_stage || "CARD_DISCOVERY", normalized.anonymous_counts);
      return { ok: false, request_id: requestId, error_code: normalized.reason_code, candidate_list: memoryCandidateList, candidate_list_summary: candidateListSummary(memoryCandidateList) };
    }
    if (normalized.status === "EMPTY_LIST") {
      memoryCandidateList = normalized;
      return { ok: true, request_id: requestId, candidate_list: memoryCandidateList, candidate_list_summary: candidateListSummary(memoryCandidateList) };
    }
    memoryCandidateList = mergeCandidateBatch(normalized);
    await addLog("info", "candidate_list_read", "Candidate list cards read", {
      batch_loaded_count: memoryCandidateList.batch_loaded_count,
      batch_valid_count: memoryCandidateList.batch_valid_count,
      new_candidate_count: memoryCandidateList.new_candidate_count,
      updated_candidate_count: memoryCandidateList.updated_candidate_count,
      duplicate_candidate_count: memoryCandidateList.duplicate_candidate_count,
      session_total_count: memoryCandidateList.session_total_count,
      source_list_type: memoryCandidateList.source_list_type,
      request_id: requestId,
    });
    return {
      ok: true,
      request_id: requestId,
      candidate_list: memoryCandidateList,
      candidate_list_summary: candidateListSummary(memoryCandidateList),
    };
  } catch (error) {
    const reasonCode = error && error.message === "NO_ACTIVE_BOSS_TAB" ? "NO_ACTIVE_BOSS_TAB" : "LIST_CARD_READ_FAILED";
    memoryCandidateList = reasonCode === "NO_ACTIVE_BOSS_TAB"
      ? clearCandidateList(reasonCode)
      : withFailureStatus(reasonCode, "BACKGROUND");
    return { ok: false, request_id: requestId, error_code: reasonCode, candidate_list: memoryCandidateList, candidate_list_summary: candidateListSummary(memoryCandidateList) };
  } finally {
    if (requestOrdinal === latestCandidateListRequestId) candidateListReadInFlight = false;
  }
}

function aiPrescreenState() {
  if (!memoryAiPrescreen) memoryAiPrescreen = BossAIPrescreen.emptyState("NOT_RUN");
  return memoryAiPrescreen;
}

async function runKeywordAiPrescreen() {
  if (aiPrescreenInFlight || (activeAiRun && !activeAiRun.settled)) {
    return {
      ok: false,
      error_code: "AI_PRESCREEN_ALREADY_IN_PROGRESS",
      ai_prescreen: aiPrescreenState(),
      candidate_list: memoryCandidateList,
      candidate_list_summary: candidateListSummary(memoryCandidateList),
    };
  }
  const run = {
    run_id: makeRequestId("ai-run"),
    generation: aiRunGeneration + 1,
    candidate_snapshot: cloneCandidateListSnapshot(memoryCandidateList),
    previous_ai_prescreen: BossAIPrescreen.emptyState("NOT_RUN"),
    cancelled: false,
    settled: false,
  };
  aiRunGeneration = run.generation;
  activeAiRun = run;
  aiPrescreenInFlight = true;
  try {
    run.settings = await getSettings();
    run.provider = globalThis.__BossAIPrescreenProvider || await makeDeepSeekProvider();
    run.previous_ai_prescreen = aiPrescreenState();
    if (!isCurrentAiRun(run)) {
      run.settled = true;
      if (activeAiRun === run) {
        activeAiRun = null;
        aiPrescreenInFlight = false;
      }
      return { ok: false, error_code: "AI_PRESCREEN_CANCELLED", ai_prescreen: aiPrescreenState(), candidate_list: memoryCandidateList, candidate_list_summary: candidateListSummary(memoryCandidateList) };
    }
    memoryAiPrescreen = {
      ...run.previous_ai_prescreen,
      status: "RUNNING",
      reason_code: "AI_PRESCREEN_RUNNING",
      run_id: run.run_id,
      provider_status: run.provider.provider_status || "AI_PROVIDER_NOT_CONFIGURED",
      model_identifier: run.provider.model_identifier || BossAIPrescreen.DEEPSEEK_MODEL,
      updated_at: new Date().toISOString(),
      progress: {
        run_id: run.run_id,
        run_status: "RUNNING",
        total_count: Array.isArray(run.candidate_snapshot.profiles) ? run.candidate_snapshot.profiles.length : 0,
        completed_count: 0,
        in_flight_count: 0,
        queued_count: Array.isArray(run.candidate_snapshot.profiles) ? run.candidate_snapshot.profiles.length : 0,
        failed_count: 0,
        keyword_skipped_count: 0,
        changed_session_candidate_id: "",
        changed_candidate_state: "",
      },
    };
    broadcastAiProgress(run, memoryAiPrescreen);
    void (async () => {
      try {
        const result = await BossAIPrescreen.runKeywordAiPrescreen({
          candidateList: run.candidate_snapshot,
          settings: run.settings,
          previousState: run.previous_ai_prescreen,
          provider: run.provider,
          run_id: run.run_id,
          shouldCancel: () => !isCurrentAiRun(run),
          acquireRequest: acquireAiRequestSlot,
          onProgress: (state) => broadcastAiProgress(run, state),
        });
        if (!isCurrentAiRun(run)) return;
        memoryAiPrescreen = { ...result, run_id: run.run_id, progress: safeAiProgress(run, result) };
        broadcastAiProgress(run, memoryAiPrescreen);
        await addLog("info", "ai_prescreen_completed", "Keyword AI prescreen completed", {
          status: result.status,
          reason_code: result.reason_code,
          keyword_matched_count: result.summary.keyword_matched_count,
          ai_failed_count: result.summary.ai_failed_count,
          recommend_contact_count: result.summary.recommend_contact_count,
          clear_mismatch_count: result.summary.clear_mismatch_count,
        });
      } catch (_error) {
        if (!isCurrentAiRun(run)) return;
        memoryAiPrescreen = {
          ...BossAIPrescreen.emptyState("AI_PRESCREEN_FAILED"),
          status: "FAILED",
          reason_code: "AI_PRESCREEN_FAILED",
          run_id: run.run_id,
          updated_at: new Date().toISOString(),
          progress: safeAiProgress(run, { progress: { run_id: run.run_id, run_status: "FAILED" } }),
        };
        broadcastAiProgress(run, memoryAiPrescreen);
      } finally {
        run.settled = true;
        if (activeAiRun === run) {
          activeAiRun = null;
          aiPrescreenInFlight = false;
        }
      }
    })();
    return {
      ok: true,
      accepted: true,
      run_id: run.run_id,
      ai_prescreen: memoryAiPrescreen,
      candidate_list: memoryCandidateList,
      candidate_list_summary: candidateListSummary(memoryCandidateList),
    };
  } catch (_error) {
    if (!isCurrentAiRun(run)) {
      run.settled = true;
      if (activeAiRun === run) {
        activeAiRun = null;
        aiPrescreenInFlight = false;
      }
      return { ok: false, error_code: "AI_PRESCREEN_CANCELLED", ai_prescreen: aiPrescreenState(), candidate_list: memoryCandidateList, candidate_list_summary: candidateListSummary(memoryCandidateList) };
    }
    memoryAiPrescreen = {
      ...BossAIPrescreen.emptyState("AI_PRESCREEN_FAILED"),
      status: "FAILED",
      reason_code: "AI_PRESCREEN_FAILED",
      run_id: run.run_id,
      updated_at: new Date().toISOString(),
      progress: safeAiProgress(run, { progress: { run_id: run.run_id, run_status: "FAILED" } }),
    };
    broadcastAiProgress(run, memoryAiPrescreen);
    run.settled = true;
    if (activeAiRun === run) {
      activeAiRun = null;
      aiPrescreenInFlight = false;
    }
    return {
      ok: false,
      error_code: "AI_PRESCREEN_FAILED",
      ai_prescreen: memoryAiPrescreen,
      candidate_list: memoryCandidateList,
      candidate_list_summary: candidateListSummary(memoryCandidateList),
    };
  }
}

async function statusPayload() {
  const [settings, runtime, logs, aiProviders, deepseekProvider, jobProfileState] = await Promise.all([
    getSettings(),
    getRuntimeState(),
    getLogs(),
    allAiProviderStatuses(),
    deepSeekProviderStatus(),
    getActiveJobProfileState(),
  ]);
  return {
    ok: true,
    settings,
    settings_summary: BossExtensionSettingsSchema.settingsSummary(settings),
    job_profiles: jobProfileState.profiles,
    active_job_profile_key: jobProfileState.active_job_profile_key,
    active_job_storage_mode: jobProfileState.active_storage_mode,
    runtime,
    screening_engine: BossScreeningAdapter.currentStatus(),
    permissions: {
      automatic_screening_allowed: false,
      real_greeting_allowed: false,
    },
    candidate_list: memoryCandidateList,
    candidate_list_summary: candidateListSummary(memoryCandidateList),
    ai_prescreen: aiPrescreenState(),
    ai_provider: aiProviders.active_provider,
    ai_providers: aiProviders.providers,
    deepseek_provider: deepseekProvider,
    logs,
  };
}

async function setPaused(paused) {
  const runtime = BossRuntimeState.normalizeState(await getRuntimeState());
  runtime.paused = paused === true;
  runtime.runtime_state = runtime.paused ? "PAUSED" : "IDLE";
  await setRuntimeState(runtime);
  await addLog("info", runtime.paused ? "paused" : "resumed", runtime.paused ? "Extension paused" : "Extension resumed");
  return { ok: true, runtime };
}

async function openDeepSeekKeyTutorial() {
  if (!chrome.tabs || typeof chrome.tabs.create !== "function" || !chrome.runtime || typeof chrome.runtime.getURL !== "function") {
    return { ok: false, error_code: "TUTORIAL_OPEN_FAILED" };
  }
  const url = chrome.runtime.getURL("deepseek_key_tutorial.html");
  const extensionId = chrome.runtime && chrome.runtime.id ? String(chrome.runtime.id) : "";
  if (!url || !url.startsWith(`chrome-extension://${extensionId}/deepseek_key_tutorial.html`)) {
    return { ok: false, error_code: "TUTORIAL_OPEN_FAILED" };
  }
  try {
    await chrome.tabs.create({ url });
  } catch (_error) {
    return { ok: false, error_code: "TUTORIAL_OPEN_FAILED" };
  }
  return { ok: true, tutorial: "deepseek_key_tutorial.html" };
}

function isTrustedExtensionSender(sender = {}) {
  if (sender && sender.tab) return false;
  const runtimeId = chrome.runtime && chrome.runtime.id;
  if (sender.id && runtimeId && sender.id !== runtimeId) return false;
  const url = String((sender && sender.url) || "");
  if (url) {
    if (runtimeId) return url.startsWith(`chrome-extension://${runtimeId}/`);
    return url.startsWith("chrome-extension://");
  }
  return !sender.id || !runtimeId || sender.id === runtimeId;
}

async function handleSidePanelMessage(message, sender = {}) {
  const validation = BossMessageProtocol.validateMessage(message, "side_panel");
  if (!validation.ok) return { ok: false, error_code: validation.error };
  if (!isTrustedExtensionSender(sender)) return { ok: false, error_code: "UNTRUSTED_EXTENSION_SENDER" };
  switch (message.type) {
    case "GET_STATUS":
      return statusPayload();
    case "SAVE_SETTINGS":
      return saveSettings(message.payload && message.payload.settings, {
        profile_key: message.payload && message.payload.profile_key,
        profile_name: message.payload && message.payload.profile_name,
        persist_local: !(message.payload && message.payload.persist_local === false),
      });
    case "SELECT_JOB_PROFILE":
      return selectJobProfile(message.payload && message.payload.profile_key);
    case "DELETE_JOB_PROFILE":
      return deleteJobProfile(message.payload && message.payload.profile_key);
    case "READ_CURRENT_CANDIDATE_LIST_CARDS":
      return readCurrentCandidateListCards(message.payload || {});
    case "CLEAR_CANDIDATE_LIST_CARDS":
      return { ok: true, candidate_list: clearCandidateList("CLEARED"), candidate_list_summary: candidateListSummary(memoryCandidateList), ai_prescreen: aiPrescreenState() };
    case "LOCATE_CANDIDATE_CARD":
      return locateCandidateCard(message.payload || {});
    case "OPTIMIZE_JOB_REQUIREMENTS":
      return optimizeJobRequirements(message.payload && message.payload.requirements, message.payload || {});
    case "SAVE_DEEPSEEK_API_KEY":
      return saveDeepSeekApiKey(message.payload && message.payload.api_key, message.payload && message.payload.storage_mode, message.payload || {});
    case "SET_DEEPSEEK_KEY_STORAGE_MODE":
      return setDeepSeekKeyStorageMode(message.payload && message.payload.storage_mode);
    case "CLEAR_DEEPSEEK_API_KEY":
      return clearDeepSeekApiKey();
    case "GET_DEEPSEEK_PROVIDER_STATUS":
      return { ok: true, deepseek_provider: await deepSeekProviderStatus() };
    case "SAVE_AI_PROVIDER_CONFIG":
      return saveAiProviderConfig(message.payload || {});
    case "SET_AI_PROVIDER_STORAGE_MODE":
      return setAiProviderStorageMode(message.payload && message.payload.storage_mode, message.payload && message.payload.provider_id);
    case "CLEAR_AI_PROVIDER_CONFIG":
      return clearAiProviderConfig(message.payload && message.payload.provider_id);
    case "GET_AI_PROVIDER_STATUS":
      {
        const providerState = await allAiProviderStatuses();
        return { ok: true, ai_provider: providerState.active_provider, ai_providers: providerState.providers };
      }
    case "SELECT_AI_PROVIDER":
      return selectAiProvider(message.payload && message.payload.provider_id);
    case "OPEN_DEEPSEEK_KEY_TUTORIAL":
      return openDeepSeekKeyTutorial();
    case "RUN_KEYWORD_AI_PRESCREEN":
      return runKeywordAiPrescreen();
    case "CLEAR_LOGS":
      return { ok: true, logs: await clearLogs() };
    case "PAUSE":
      return setPaused(true);
    case "RESUME":
      return setPaused(false);
    case "START_AUTO_SCREENING":
      await addLog("warn", "screening_start_blocked", BossRuntimeState.SCREENING_BLOCK_REASON);
      return BossScreeningAdapter.startAutoScreening();
    default:
      return { ok: false, error_code: "UNKNOWN_MESSAGE_TYPE" };
  }
}

addChromeEventListener(chrome.runtime && chrome.runtime.onMessage, (message, sender, sendResponse) => {
  if (message && message.type === "AI_SCREENING_PROGRESS_UPDATED" && message.sender === "background") return false;
  handleSidePanelMessage(message, sender)
    .then(sendResponse)
    .catch((error) => {
      addLog("error", "background_error", error && error.message ? error.message : "background error").catch(() => {});
      sendResponse({ ok: false, error_code: "BACKGROUND_ERROR" });
    });
  return true;
});

addChromeEventListener(chrome.runtime && chrome.runtime.onInstalled, () => {
  if (chrome.sidePanel && typeof chrome.sidePanel.setPanelBehavior === "function") {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }
});

addChromeEventListener(chrome.runtime && chrome.runtime.onStartup, () => {
  if (chrome.sidePanel && typeof chrome.sidePanel.setPanelBehavior === "function") {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }
});

addChromeEventListener(chrome.tabs && chrome.tabs.onActivated, () => {
  clearCandidateList("ACTIVE_TAB_CHANGED");
});

addChromeEventListener(chrome.tabs && chrome.tabs.onUpdated, (_tabId, changeInfo) => {
  if (changeInfo && changeInfo.status === "loading") clearCandidateList("TAB_NAVIGATED");
});

addChromeEventListener(chrome.tabs && chrome.tabs.onRemoved, () => {
  clearCandidateList("TAB_CLOSED");
});
