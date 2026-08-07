(function initTabController(root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossTabController = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const ALLOWED_BOSS_ORIGINS = Object.freeze([
    "https://www.zhipin.com",
  ]);
  const MANIFEST_HOST_PERMISSION = "https://*.zhipin.com/*";
  const DEFAULT_BOSS_URL = "https://www.zhipin.com/";

  function parseUrl(value) {
    try {
      return new URL(String(value || ""));
    } catch (_error) {
      return null;
    }
  }

  function isAllowedBossUrl(value) {
    const url = parseUrl(value);
    return !!url
      && url.protocol === "https:"
      && (url.hostname === "zhipin.com" || url.hostname.endsWith(".zhipin.com"));
  }

  function safeTabSummary(tab) {
    return {
      tab_id: tab && tab.id != null ? tab.id : null,
      window_id: tab && tab.windowId != null ? tab.windowId : null,
      origin: tab && tab.url ? new URL(tab.url).origin : "",
      title: tab && tab.title ? String(tab.title).slice(0, 120) : "",
      page_kind: "UNKNOWN",
    };
  }

  function sortTabs(tabs) {
    return (Array.isArray(tabs) ? tabs : [])
      .filter((tab) => tab && tab.id != null && tab.windowId != null && isAllowedBossUrl(tab.url || ""))
      .sort((left, right) => Number(left.id) - Number(right.id));
  }

  async function queryAllowedBossTabs(chromeApi) {
    const tabs = await chromeApi.tabs.query({ url: MANIFEST_HOST_PERMISSION });
    return sortTabs(tabs);
  }

  async function activateTab(chromeApi, tab) {
    await chromeApi.tabs.update(tab.id, { active: true });
    if (chromeApi.windows && typeof chromeApi.windows.update === "function") {
      await chromeApi.windows.update(tab.windowId, { focused: true }).catch(() => {});
    }
    return tab;
  }

  async function openOrReuseBossTab(chromeApi) {
    const existing = await queryAllowedBossTabs(chromeApi);
    if (existing.length > 0) {
      const selected = await activateTab(chromeApi, existing[0]);
      return { action: "reused", tab: safeTabSummary(selected), scanned: false, side_effects: [] };
    }
    const created = await chromeApi.tabs.create({ url: DEFAULT_BOSS_URL, active: true });
    return { action: "created", tab: safeTabSummary(created), scanned: false, side_effects: [] };
  }

  function rejectExternalUrl(value) {
    return !isAllowedBossUrl(value);
  }

  return {
    ALLOWED_BOSS_ORIGINS,
    MANIFEST_HOST_PERMISSION,
    DEFAULT_BOSS_URL,
    isAllowedBossUrl,
    queryAllowedBossTabs,
    openOrReuseBossTab,
    rejectExternalUrl,
    _test: {
      sortTabs,
      safeTabSummary,
    },
  };
});
