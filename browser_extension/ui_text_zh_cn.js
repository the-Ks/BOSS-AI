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
    AI_PROVIDER_NOT_CONFIGURED: "AI Provider 尚未配置，未调用真实 AI。",
    AI_PRESCREEN_NOT_RUN: "尚未执行 AI 初筛。",
    AI_PRESCREEN_RUNNING: "正在执行关键词与 AI 初筛。",
    AI_PRESCREEN_ALREADY_IN_PROGRESS: "AI 初筛仍在进行。",
    AI_PRESCREEN_FAILED: "AI 初筛失败，未默认通过。",
    AI_PRESCREEN_PARTIAL_FAILED: "部分候选人 AI 初筛失败。",
    AI_RESULT_NON_JSON: "AI 返回不是合法 JSON。",
    AI_RESULT_SCHEMA_INVALID: "AI 返回结构不符合协议。",
    AI_RESULT_UNKNOWN_FIELD: "AI 返回条目字段不符合协议。",
    AI_RESULT_MISSING_ID: "AI 返回条目缺少候选人 ID。",
    AI_RESULT_DECISION_INVALID: "AI decision 非法。",
    AI_RESULT_CONFIDENCE_INVALID: "AI confidence 非法。",
    AI_RESULT_MISSING_CANDIDATE: "AI 未返回全部候选人结果。",
    AI_RESULT_DUPLICATE_CANDIDATE: "AI 返回重复候选人。",
    AI_RESULT_UNKNOWN_CANDIDATE: "AI 返回未知候选人。",
    AI_RESULT_EVIDENCE_NOT_IN_INPUT: "AI evidence 含输入之外的信息。",
    DEEPSEEK_API_KEY_MISSING: "DeepSeek API Key 未配置，未发起请求。",
    DEEPSEEK_AUTH_FAILED: "DeepSeek 鉴权失败，请检查本次会话 Key。",
    DEEPSEEK_BALANCE_OR_QUOTA_ERROR: "DeepSeek 余额或额度不足。",
    DEEPSEEK_RATE_LIMITED: "DeepSeek 请求被限流，请稍后手动重试。",
    DEEPSEEK_TIMEOUT: "DeepSeek 请求超时，未自动重试。",
    DEEPSEEK_NETWORK_ERROR: "DeepSeek 网络请求失败。",
    DEEPSEEK_HTTP_ERROR: "DeepSeek HTTP 请求失败。",
    DEEPSEEK_EMPTY_RESPONSE: "DeepSeek 返回为空。",
    DEEPSEEK_INVALID_JSON: "DeepSeek 返回不是可解析 JSON。",
    DEEPSEEK_SCHEMA_INVALID: "DeepSeek 返回结构不符合协议。",
    DEEPSEEK_RESULT_INCOMPLETE: "DeepSeek 返回候选人结果不完整或不一致。",
    DEEPSEEK_CONTRACT_REPAIR_RUNNING: "正在修复 AI 返回格式。",
    DEEPSEEK_CONTRACT_REPAIR_FAILED: "AI 返回格式修复失败。",
    DEEPSEEK_PRIVACY_CHECK_FAILED: "发送前隐私检查失败，已阻止 AI 请求。",
    KEYWORDS_NOT_CONFIGURED: "目标关键词未配置，未调用 AI。",
    KEYWORD_NOT_MATCHED: "未命中目标关键词。",
    NO_KEYWORD_MATCHES: "没有候选人命中目标关键词，未调用 AI。",
    NO_CANDIDATES: "当前会话没有候选人。",
    REUSED_CACHED_AI_RESULTS: "已复用本次会话中未变化的 AI 初筛结果。",
    M2B_NOT_AUTHORIZED: "M2-B 未授权，禁止真实沟通动作。",
  });

  const FIELD_STATES = Object.freeze({
    PRESENT: "已读取",
    MISSING: "缺失",
    TRUNCATED_OR_PARTIAL: "可能截断",
    AMBIGUOUS: "不确定",
  });

  const DECISIONS = Object.freeze({
    RECOMMEND_CONTACT: "推荐沟通",
    NEEDS_REVIEW: "人工复核",
    CLEAR_MISMATCH: "明确不匹配",
  });

  function reasonText(code) {
    return REASONS[code] || code || "未知状态";
  }

  function fieldStateText(state) {
    return FIELD_STATES[state] || state || "未知";
  }

  function decisionText(decision) {
    return DECISIONS[decision] || decision || "未执行";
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
    decisionText,
    candidateListStatus,
    routeSummary,
  };
});
