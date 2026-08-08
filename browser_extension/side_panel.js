const fields = {
  phaseLine: document.getElementById("phaseLine"),
  runtimeBadge: document.getElementById("runtimeBadge"),
  pageStatus: document.getElementById("pageStatus"),
  calibrationStatus: document.getElementById("calibrationStatus"),
  sampleCount: document.getElementById("sampleCount"),
  privacyStatus: document.getElementById("privacyStatus"),
  cardEvidence: document.getElementById("cardEvidence"),
  greetingEvidence: document.getElementById("greetingEvidence"),
  pageEvidence: document.getElementById("pageEvidence"),
  unknownItems: document.getElementById("unknownItems"),
  screeningStatus: document.getElementById("screeningStatus"),
  automationAllowed: document.getElementById("automationAllowed"),
  greetingAllowed: document.getElementById("greetingAllowed"),
  jobKey: document.getElementById("jobKey"),
  jobTitle: document.getElementById("jobTitle"),
  locations: document.getElementById("locations"),
  titleKeywords: document.getElementById("titleKeywords"),
  mustHave: document.getElementById("mustHave"),
  previewBox: document.getElementById("previewBox"),
  logs: document.getElementById("logs"),
};

function message(type, payload = {}) {
  return BossMessageProtocol.makeMessage(type, "side_panel", payload);
}

function send(type, payload = {}) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message(type, payload), (response) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error_code: "RUNTIME_MESSAGE_FAILED", error: chrome.runtime.lastError.message });
        return;
      }
      resolve(response || { ok: false, error_code: "EMPTY_BACKGROUND_RESPONSE" });
    });
  });
}

function listFromInput(value) {
  return String(value || "")
    .split(/[,\n，]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 20);
}

function settingsFromForm() {
  return BossExtensionSettingsSchema.normalizeSettings({
    schema_version: BossExtensionSettingsSchema.SCHEMA_VERSION,
    job_profile: {
      job_key: fields.jobKey.value,
      title: fields.jobTitle.value,
      must_have: listFromInput(fields.mustHave.value),
      nice_to_have: [],
    },
    screening_policy: {
      policy_version: "m2a1r-policy-placeholder",
      locations: listFromInput(fields.locations.value),
      expected_title_keywords: listFromInput(fields.titleKeywords.value),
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
    },
  });
}

function fillSettings(settings) {
  const normalized = BossExtensionSettingsSchema.normalizeSettings(settings);
  fields.jobKey.value = normalized.job_profile.job_key === "UNKNOWN" ? "" : normalized.job_profile.job_key;
  fields.jobTitle.value = normalized.job_profile.title;
  fields.locations.value = normalized.screening_policy.locations.join(", ");
  fields.titleKeywords.value = normalized.screening_policy.expected_title_keywords.join(", ");
  fields.mustHave.value = normalized.job_profile.must_have.join("\n");
}

function renderLogs(logs) {
  fields.logs.textContent = "";
  (Array.isArray(logs) ? logs : []).slice(-30).reverse().forEach((log) => {
    const item = document.createElement("li");
    item.textContent = `${log.at || ""} ${log.level || "info"} ${log.event || ""}: ${log.message || ""}`;
    fields.logs.appendChild(item);
  });
}

function renderStatus(payload) {
  const runtime = payload.runtime || BossRuntimeState.defaultRuntimeState();
  const summary = payload.last_report_summary || {};
  fillSettings(payload.settings);
  fields.phaseLine.textContent = `${runtime.phase} · ${runtime.stage_status}`;
  fields.runtimeBadge.textContent = runtime.runtime_state;
  fields.pageStatus.textContent = `${runtime.page_status.page_kind || "UNKNOWN"}${runtime.page_status.tab_id ? ` · tab ${runtime.page_status.tab_id}` : ""}`;
  fields.calibrationStatus.textContent = summary.report_available
    ? `${summary.selector_status || runtime.stage_status} · privacy ${summary.privacy_ok ? "PASS" : "BLOCKED"}`
    : runtime.stage_status;
  fields.sampleCount.textContent = String(summary.independent_sample_count || 0);
  fields.privacyStatus.textContent = summary.report_available
    ? (summary.privacy_ok ? "PASS" : `BLOCKED ${(summary.blocked_categories || []).join(", ")}`)
    : "UNKNOWN";
  fields.cardEvidence.textContent = summary.card_boundary_evidence_status || "UNKNOWN";
  fields.greetingEvidence.textContent = summary.greeting_control_evidence_status || "UNKNOWN";
  fields.pageEvidence.textContent = summary.page_classifier_evidence_status || "UNKNOWN";
  fields.unknownItems.textContent = (summary.unknowns && summary.unknowns.length)
    ? summary.unknowns.join(", ")
    : "real_candidate_card_selector, real_greeting_control_selector, real_field_selectors";
  fields.screeningStatus.textContent = runtime.screening_engine.reason;
  fields.automationAllowed.textContent = runtime.permissions.automatic_screening_allowed ? "允许" : "不允许";
  fields.greetingAllowed.textContent = runtime.permissions.real_greeting_allowed ? "允许" : "不允许";
  renderLogs(payload.logs);
}

function renderPreview(value) {
  fields.previewBox.textContent = typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

async function refresh() {
  const response = await send("GET_STATUS");
  if (!response.ok) {
    renderPreview(response);
    return;
  }
  renderStatus(response);
}

async function saveSettings() {
  const settings = settingsFromForm();
  const response = await send("SAVE_SETTINGS", { settings });
  renderPreview(response.ok ? { saved: true, settings_summary: BossExtensionSettingsSchema.settingsSummary(response.settings) } : response);
  await refresh();
}

async function openBoss() {
  const response = await send("OPEN_OR_REUSE_BOSS_PAGE");
  renderPreview(response);
  await refresh();
}

async function readonlyScan() {
  const response = await send("READONLY_SCAN");
  renderPreview(response.ok ? response.report_summary : response);
  await refresh();
}

async function privacyPreview() {
  const response = await send("GET_PRIVACY_PREVIEW");
  renderPreview(response.ok ? response.preview : response);
}

async function exportJson() {
  const response = await send("EXPORT_REDACTED_JSON");
  if (!response.ok) {
    renderPreview(response);
    return;
  }
  const blob = new Blob([response.json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = response.filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  renderPreview({ exported: response.filename, preview: response.preview });
}

async function control(type) {
  const response = await send(type);
  renderPreview(response);
  await refresh();
}

document.getElementById("saveSettings").addEventListener("click", saveSettings);
document.getElementById("openBoss").addEventListener("click", openBoss);
document.getElementById("readonlyScan").addEventListener("click", readonlyScan);
document.getElementById("privacyPreview").addEventListener("click", privacyPreview);
document.getElementById("exportJson").addEventListener("click", exportJson);
document.getElementById("pause").addEventListener("click", () => control("PAUSE"));
document.getElementById("resume").addEventListener("click", () => control("RESUME"));
document.getElementById("clearLogs").addEventListener("click", () => control("CLEAR_LOGS"));
document.getElementById("startScreening").addEventListener("click", () => control("START_AUTO_SCREENING"));

refresh();
