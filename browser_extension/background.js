const PANEL_URL = "http://127.0.0.1:8765";
const BOSS_HOST = "zhipin.com";

let attached = null;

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
    ? { connected: true, tab_id: attached.tabId, window_id: attached.windowId, host: BOSS_HOST }
    : { connected: false, tab_id: null, window_id: null, host: "" };
}

async function panelPost(path, payload) {
  const response = await fetch(`${PANEL_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "本地面板请求失败");
  return data;
}

async function findBossTabs() {
  const tabs = await chrome.tabs.query({});
  return tabs.filter((tab) => tab.id != null && tab.windowId != null && isBossUrl(tab.url || ""));
}

async function scanAndAttach() {
  const tabs = await findBossTabs();
  if (tabs.length === 0) throw new Error("没有找到 BOSS 直聘标签页，请先打开 BOSS 页面");
  if (tabs.length > 1) throw new Error("检测到多个 BOSS 直聘标签页，请只保留一个");

  const tab = tabs[0];
  await chrome.tabs.update(tab.id, { active: true });
  attached = { tabId: tab.id, windowId: tab.windowId };
  const result = await panelPost("/api/extension/attach", {
    tab_id: tab.id,
    window_id: tab.windowId,
    url: tab.url,
  });
  return { ...result, tab_title: tab.title || "BOSS 直聘" };
}

async function sendHeartbeat() {
  if (!attached) return;
  try {
    await panelPost("/api/extension/heartbeat", { tab_id: attached.tabId });
  } catch (_error) {
    attached = null;
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message && message.type === "scan_boss_tabs") {
    scanAndAttach()
      .then((result) => sendResponse({ ok: true, attachment: result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message && message.type === "extension_status") {
    sendResponse({ ok: true, attachment: publicAttachment() });
    return false;
  }
  if (message && message.type === "page_heartbeat") {
    if (attached && _sender && _sender.tab && _sender.tab.id === attached.tabId) sendHeartbeat();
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
