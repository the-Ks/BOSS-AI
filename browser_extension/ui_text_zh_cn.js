(function initBossUiTextZhCn(root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossUiTextZhCn = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const REASONS = Object.freeze({
    OK: "已完成。",
    NOT_READ: "尚未读取当前已加载候选人列表。",
    READING: "正在读取当前已加载候选人列表。",
    CLEARED: "已清除本次候选人列表。",
    NO_ACTIVE_BOSS_TAB: "没有唯一的当前 BOSS 标签页。",
    CONTENT_SCRIPT_NOT_READY: "页面脚本尚未就绪，请刷新 BOSS 页面后重试。",
    CONTENT_BRIDGE_VERSION_MISMATCH: "页面脚本版本不匹配，请重新加载扩展并刷新页面。",
    LIST_CARD_READER_NOT_READY: "候选人列表读取器尚未就绪。",
    LIST_CARD_READER_NOT_AVAILABLE: "当前页面未加载候选人列表读取器。",
    LIST_CARD_READ_ALREADY_IN_PROGRESS: "候选人列表读取仍在进行。",
    LIST_CARD_READ_FAILED: "候选人列表读取失败。",
    EMPTY_LIST: "当前页面明确为空列表。",
    RECOMMEND_LIST_ROOT_NOT_FOUND: "未找到已确认的推荐列表根节点。",
    RECOMMEND_LIST_CARD_NOT_FOUND: "推荐列表中未找到已确认的候选人卡片。",
    LOADED_CARD_FILTER_REJECTED_ALL: "候选人卡片都被已加载有效性规则拒绝。",
    LIST_CARD_SCHEMA_INVALID: "候选人列表响应结构无效，已拒绝。",
    MESSAGE_PORT_CLOSED: "后台与页面通信已断开，请刷新页面。",
    MESSAGE_TIMEOUT: "页面响应超时。",
    ACTIVE_TAB_CHANGED: "读取期间当前标签页变化，已丢弃结果。",
    TAB_NAVIGATED: "页面已导航，已清除本次候选人列表。",
    TAB_CLOSED: "标签页已关闭，已清除本次候选人列表。",
    STALE_LIST_CARD_RESPONSE_IGNORED: "旧读取响应已忽略。",
    AI_PRESCREEN_NOT_RUN: "本阶段不运行 AI 初筛。",
  });

  const FIELD_STATES = Object.freeze({
    PRESENT: "已读取",
    MISSING: "缺失",
    TRUNCATED_OR_PARTIAL: "可能截断",
    AMBIGUOUS: "不确定",
  });

  function reasonText(code) {
    return REASONS[code] || code || "未知状态";
  }

  function fieldStateText(state) {
    return FIELD_STATES[state] || state || "未知";
  }

  function candidateListStatus(summary = {}) {
    const count = Number(summary.session_total_count || summary.loaded_candidate_count || 0);
    if (summary.status === "RESULT_READY" || summary.status === "READY") return `当前会话累计 ${count} 张已加载候选人卡片。`;
    if (summary.status === "READING") return reasonText("READING");
    if (summary.status === "EMPTY_LIST") return reasonText("EMPTY_LIST");
    if (summary.status === "FAILED") return `读取失败：${reasonText(summary.reason_code || "LIST_CARD_READ_FAILED")}`;
    if (summary.status === "IDLE") return reasonText(summary.reason_code || "NOT_READ");
    return reasonText(summary.reason_code || summary.status || "NOT_READ");
  }

  function routeSummary() {
    return "候选人列表卡片初筛 -> 授权后沟通/申请简历 -> 完整简历解析 -> AI 终筛 -> 飞书或企业微信交付";
  }

  return {
    reasonText,
    fieldStateText,
    candidateListStatus,
    routeSummary,
  };
});
