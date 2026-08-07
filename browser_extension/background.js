importScripts("screening_protocol.js");

const PANEL_URL = "http://127.0.0.1:8765";
const BOSS_HOST = "zhipin.com";

let attached = null;
let commandPollInFlight = false;
let restorePromise = null;
let directRunning = false;
let directEventChain = Promise.resolve();
let csrfToken = null;
let lastCalibrationReport = null;

function isBossUrl(value) {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return host === BOSS_HOST || host.endsWith(`.${BOSS_HOST}`);
  } catch (_error) {
    return false;
  }
}

function publicAttachment() {
  return attached
    ? { connected: true, tab_id: attached.tabId, window_id: attached.windowId, host: BOSS_HOST, direct_running: directRunning }
    : { connected: false, tab_id: null, window_id: null, host: "", direct_running: false };
}

function panelEndpointError(path) {
  return `本地面板没有加载新接口：${path}。请关闭旧面板进程，并从项目目录重新启动本地面板。`;
}

async function parsePanelResponse(response, path) {
  let data = {};
  let raw = "";
  try {
    raw = await response.text();
    data = raw ? JSON.parse(raw) : {};
  } catch (_error) {
    data = {};
  }
  if (!response.ok) {
    const message = String(data.error || raw || "本地面板请求失败");
    if (response.status === 404 || message === "not found") throw new Error(panelEndpointError(path));
    throw new Error(message);
  }
  return data;
}

async function ensureCsrfToken() {
  if (csrfToken) return csrfToken;
  const data = await panelGet("/api/extension/token");
  csrfToken = String(data.csrf_token || "");
  if (!csrfToken) throw new Error("本地面板没有返回安全令牌，请重启面板");
  return csrfToken;
}

function panelConnectionError() {
  return new Error("连接不到本地面板。请先启动或重启 127.0.0.1:8765 的本地面板。");
}

async function panelPost(path, payload) {
  let response;
  try {
    const token = await ensureCsrfToken();
    response = await fetch(`${PANEL_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": token },
      body: JSON.stringify(payload),
    });
  } catch (_error) {
    throw panelConnectionError();
  }
  return parsePanelResponse(response, path);
}

async function panelGet(path) {
  let response;
  try {
    response = await fetch(`${PANEL_URL}${path}`);
  } catch (_error) {
    throw panelConnectionError();
  }
  return parsePanelResponse(response, path);
}

async function findBossTabs() {
  const tabs = await chrome.tabs.query({});
  return tabs.filter((tab) => tab.id != null && tab.windowId != null && isBossUrl(tab.url || ""));
}

async function attachTab(tab, activate) {
  if (!tab || tab.id == null || tab.windowId == null || !isBossUrl(tab.url || "")) {
    throw new Error("没有找到有效的 BOSS 直聘标签页");
  }
  if (activate) await chrome.tabs.update(tab.id, { active: true });
  const result = await panelPost("/api/extension/attach", {
    tab_id: tab.id,
    window_id: tab.windowId,
    url: tab.url,
  });
  attached = { tabId: tab.id, windowId: tab.windowId, title: tab.title || "BOSS 直聘" };
  pollCommand();
  return { ...result, tab_title: attached.title };
}

async function scanAndAttach() {
  const tabs = await findBossTabs();
  if (tabs.length === 0) throw new Error("没有找到 BOSS 直聘标签页，请先打开 BOSS 页面");
  if (tabs.length > 1) throw new Error("检测到多个 BOSS 直聘标签页，请只保留一个");
  return attachTab(tabs[0], true);
}

async function restoreAttachment() {
  if (attached) return publicAttachment();
  if (restorePromise) return restorePromise;
  restorePromise = (async () => {
    const tabs = await findBossTabs();
    if (tabs.length !== 1) return publicAttachment();
    return attachTab(tabs[0], false);
  })().finally(() => {
    restorePromise = null;
  });
  return restorePromise;
}

async function sendHeartbeat() {
  if (!attached) return;
  try {
    await panelPost("/api/extension/heartbeat", { tab_id: attached.tabId });
  } catch (_error) {
    attached = null;
  }
}

function directTaskConfig(config) {
  const labels = {
    education: "院校",
    activity: "活跃度[单选]",
    recent_viewed: "近期没有看过",
    resume_exchange: "是否与同事交换简历",
    major: "专业",
    job_hopping: "跳槽频率[单选]",
    experience: "经验要求",
  };
  const systemFilters = {};
  for (const [key, value] of Object.entries(config.system_filters || {})) {
    if (String(value).trim() && String(value).trim() !== "不限" && labels[key]) {
      systemFilters[labels[key]] = String(value).trim();
    }
  }
  return {
    job_search: {
      query: String((config.job_search || {}).query || "").trim(),
      city: String((config.job_search || {}).city || "").trim(),
    },
    system_filters: systemFilters,
    profile_keywords: Array.isArray(config.profile_keywords) ? config.profile_keywords : [],
    keyword_mode: config.keyword_mode || "any",
    limits: { ...config.limits },
    safety: { stop_on_risk: config.safety ? config.safety.stop_on_risk !== false : true },
  };
}

async function sendPageMessage(message) {
  return new Promise((resolve) => {
    if (!attached) {
      resolve({ ok: false, kind: "contract", error: "扩展尚未连接 BOSS 标签页" });
      return;
    }
    chrome.tabs.sendMessage(attached.tabId, message, (response) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, kind: "contract", error: "当前 BOSS 页面未加载扩展脚本，请刷新该标签页后重试" });
        return;
      }
      resolve(response || { ok: false, kind: "contract", error: "页面未返回扩展命令结果" });
    });
  });
}

async function startDirectDryRun() {
  const tabs = await findBossTabs();
  if (tabs.length === 0) throw new Error("没有找到 BOSS 直聘标签页，请先打开 BOSS 页面");
  if (tabs.length > 1) throw new Error("检测到多个 BOSS 直聘标签页，请只保留一个");
  await attachTab(tabs[0], true);
  const config = await panelGet("/api/config");
  const started = await panelPost("/api/extension/direct-start", { tab_id: attached.tabId });
  if (!started || !started.ok) throw new Error("本地面板未接受插件演练");
  const response = await sendPageMessage({ type: "boss_direct_start", config: directTaskConfig(config) });
  if (!response || !response.ok) {
    await panelPost("/api/extension/direct-event", {
      tab_id: attached.tabId,
      event: "risk_stopped",
      message: (response && response.error) || "当前 BOSS 页面未能启动插件演练",
    }).catch(() => {});
    throw new Error((response && response.error) || "当前 BOSS 页面未能启动插件演练");
  }
  directRunning = true;
  return { ...publicAttachment(), started: true };
}

async function probeBossPage() {
  const tabs = await findBossTabs();
  if (tabs.length === 0) throw new Error("没有找到 BOSS 直聘标签页，请先打开 BOSS 页面");
  if (tabs.length > 1) throw new Error("检测到多个 BOSS 直聘标签页，请只保留一个");
  await attachTab(tabs[0], true);
  const response = await sendPageMessage({ type: "boss_dom_probe" });
  if (!response || !response.ok) {
    throw new Error((response && response.error) || "当前 BOSS 页面控件采集失败");
  }
  const saved = await panelPost("/api/extension/dom-probe", {
    tab_id: attached.tabId,
    data: response.data || {},
  });
  return { ...publicAttachment(), probe: saved };
}

async function readonlyCalibrateBossPage() {
  const tabs = await findBossTabs();
  if (tabs.length === 0) throw new Error("没有找到 BOSS 直聘标签页，请先打开候选人列表/推荐页");
  if (tabs.length > 1) throw new Error("检测到多个 BOSS 直聘标签页，请只保留一个");
  await attachTab(tabs[0], false);
  const response = await sendPageMessage({ type: "boss_readonly_calibration_scan" });
  if (!response || !response.ok) {
    throw new Error((response && response.error) || "只读扫描失败");
  }
  const report = response.data || {};
  if (!report.privacy_validation_result || !report.privacy_validation_result.ok) {
    throw new Error("隐私校验未通过，已禁止导出脱敏报告");
  }
  lastCalibrationReport = report;
  return { ...publicAttachment(), calibration_report: report };
}

async function screenLatestCalibrationWithM1() {
  if (!lastCalibrationReport) {
    return {
      ...publicAttachment(),
      screening_result: BossScreeningProtocol.failClosedResult("", "NO_CALIBRATION_REPORT", "请先执行只读扫描"),
    };
  }
  if (lastCalibrationReport.page_kind !== "candidate_list" || !lastCalibrationReport.calibration_evidence_obtained) {
    return {
      ...publicAttachment(),
      screening_result: BossScreeningProtocol.failClosedResult(
        "",
        "WAITING_FOR_MANUAL_CALIBRATION_EXPORT",
        "尚未获得用户人工导出的真实脱敏校准报告，M1 dry-run 已安全阻止",
      ),
    };
  }
  const request = BossScreeningProtocol.buildScreeningRequest({
    page_source_kind: "boss_candidate_list",
    extension_candidate_id: `calibration-${Date.now()}`,
    visible_fields: {},
  });
  const response = await panelPost("/api/extension/screen-candidate", {
    tab_id: attached && attached.tabId,
    request,
  });
  return {
    ...publicAttachment(),
    screening_result: BossScreeningProtocol.normalizeScreeningResult(response, request.request_id),
  };
}

async function stopDirectRun() {
  const response = await sendPageMessage({ type: "boss_direct_stop" });
  if (!response || !response.ok) throw new Error((response && response.error) || "插件未能停止页面演练");
  return { ...publicAttachment(), stopped: true };
}

async function postCommandResult(command, response) {
  try {
    await panelPost("/api/extension/result", {
      tab_id: attached && attached.tabId,
      command_id: command.id,
      ok: !!(response && response.ok),
      kind: response && response.kind,
      error: response && response.error,
      data: response && response.data,
    });
  } catch (_error) {
    // The task may have been stopped while the page was finishing a command.
  }
}

function sendPageCommand(command) {
  return new Promise((resolve) => {
    if (!attached) {
      resolve({ ok: false, kind: "contract", error: "扩展尚未连接 BOSS 标签页" });
      return;
    }
    chrome.tabs.sendMessage(
      attached.tabId,
      { type: "boss_task_command", action: command.action, payload: command.payload || {} },
      (response) => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, kind: "contract", error: "当前 BOSS 页面未加载扩展脚本，请刷新该标签页后重试" });
          return;
        }
        resolve(response || { ok: false, kind: "contract", error: "页面未返回扩展命令结果" });
      },
    );
  });
}

async function pollCommand() {
  if (!attached || commandPollInFlight) return;
  commandPollInFlight = true;
  try {
    const command = await panelGet(`/api/extension/next?tab_id=${encodeURIComponent(attached.tabId)}`);
    if (command && command.command) {
      const response = await sendPageCommand(command.command);
      await postCommandResult(command.command, response);
    }
  } catch (_error) {
    // Heartbeat/attachment state remains the source of truth in the panel.
  } finally {
    commandPollInFlight = false;
  }
}

async function syncAttachment() {
  try {
    if (!attached) await restoreAttachment();
    if (attached) {
      await sendHeartbeat();
      const control = await panelGet(`/api/extension/direct-control?tab_id=${encodeURIComponent(attached.tabId)}`);
      if (control && control.stop_requested && directRunning) await stopDirectRun();
      await pollCommand();
    }
  } catch (_error) {
    // The next alarm or page heartbeat will retry the local bridge.
  }
}

setInterval(syncAttachment, 5000);
setInterval(pollCommand, 1000);
try {
  chrome.alarms.create("boss-bridge-sync", { periodInMinutes: 0.5 });
} catch (_error) {
  // The alarm will be created again when the service worker starts next time.
}
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm && alarm.name === "boss-bridge-sync") syncAttachment();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message && message.type === "scan_boss_tabs") {
    scanAndAttach()
      .then((result) => sendResponse({ ok: true, attachment: result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message && message.type === "extension_status") {
    restoreAttachment()
      .then((attachment) => sendResponse({ ok: true, attachment }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message && message.type === "start_direct_dry_run") {
    startDirectDryRun()
      .then((result) => sendResponse({ ok: true, attachment: result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message && message.type === "probe_boss_page") {
    probeBossPage()
      .then((result) => sendResponse({ ok: true, attachment: result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message && message.type === "readonly_calibrate_boss_page") {
    readonlyCalibrateBossPage()
      .then((result) => sendResponse({ ok: true, attachment: result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message && message.type === "m1_dry_run_from_readonly_scan") {
    screenLatestCalibrationWithM1()
      .then((result) => sendResponse({ ok: true, attachment: result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message && message.type === "stop_direct_run") {
    stopDirectRun()
      .then((result) => sendResponse({ ok: true, attachment: result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message && message.type === "page_heartbeat") {
    const tab = _sender && _sender.tab;
    if (attached && tab && tab.id === attached.tabId) {
      syncAttachment();
    } else if (!attached && tab && isBossUrl(tab.url || "")) {
      // MV3 service workers can sleep. Re-register the unique BOSS tab without
      // storing cookies, profiles, or browser state in extension storage.
      restoreAttachment().catch(() => {});
    }
    return false;
  }
  if (message && message.type === "boss_direct_event") {
    const tab = _sender && _sender.tab;
    if (!tab || !isBossUrl(tab.url || "")) return false;
    const event = String(message.event || "");
    const eventMessage = String(message.message || "").slice(0, 500);
    directEventChain = directEventChain
      .catch(() => {})
      .then(async () => {
        if (!attached) await restoreAttachment();
        if (!attached || tab.id !== attached.tabId) return;
        directRunning = !["completed", "risk_stopped", "stopped"].includes(event);
        await panelPost("/api/extension/direct-event", {
          tab_id: attached.tabId,
          event,
          message: eventMessage,
        });
      })
      .catch(() => {});
    return false;
  }
  if (message && message.type === "detach_boss_tab") {
    const tabId = attached && attached.tabId;
    attached = null;
    panelPost("/api/extension/detach", { tab_id: tabId }).catch(() => {});
    sendResponse({ ok: true, attachment: publicAttachment() });
    return false;
  }
  return false;
});

chrome.tabs.onRemoved.addListener((tabId) => {
  if (!attached || attached.tabId !== tabId) return;
  attached = null;
  panelPost("/api/extension/detach", { tab_id: tabId }).catch(() => {});
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (!attached || attached.tabId !== tabId || !changeInfo.url) return;
  if (!isBossUrl(changeInfo.url)) {
    attached = null;
    panelPost("/api/extension/detach", { tab_id: tabId }).catch(() => {});
  }
});
