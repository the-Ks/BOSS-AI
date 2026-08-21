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
    NO_ACTIVE_BOSS_TAB: "请先打开 BOSS 候选人列表页面。",
    CONTENT_SCRIPT_NOT_READY: "页面脚本尚未就绪，请刷新 BOSS 页面后重试。",
    CONTENT_BRIDGE_VERSION_MISMATCH: "页面脚本版本不匹配，请重新加载扩展并刷新页面。",
    LIST_CARD_READER_NOT_READY: "候选人列表读取器尚未就绪。",
    LIST_CARD_READER_NOT_AVAILABLE: "当前页面未加载候选人列表读取器。",
    LIST_CARD_READ_ALREADY_IN_PROGRESS: "候选人列表读取仍在进行。",
    LIST_CARD_READ_FAILED: "候选人列表读取失败。",
    EMPTY_LIST: "当前页面明确为空列表。",
    RECOMMEND_LIST_ROOT_NOT_FOUND: "未找到已确认的推荐列表根节点。",
    RECOMMEND_LIST_CARD_NOT_FOUND: "推荐列表中未找到已确认的候选人卡片。",
    CURRENT_CANDIDATE_LIST_ROOT_NOT_FOUND: "未找到当前可见的候选人列表。",
    CURRENT_CANDIDATE_CARD_NOT_FOUND: "当前可见列表中未找到已加载的候选人卡片。",
    CURRENT_CANDIDATE_LIST_AMBIGUOUS: "当前页面存在多个无法确认的候选人列表，请只保留一个可见列表后重试。",
    TUTORIAL_OPEN_FAILED: "教程页面暂时无法打开，请稍后重试。",
    JOB_PROFILE_NOT_FOUND: "未找到所选岗位配置。",
    JOB_PROFILE_SESSION_UNAVAILABLE: "当前浏览器不支持本次会话保存。",
    DEEPSEEK_DEVICE_STORAGE_UNAVAILABLE: "当前浏览器不支持本设备保存。",
    JOB_REQUIREMENTS_MISSING: "岗位要求不能为空。",
    JOB_OPTIMIZATION_INPUT_MISSING: "请先填写岗位名称、目标关键词或岗位要求。",
    DEEPSEEK_OPTIMIZATION_NOT_SUPPORTED: "当前 AI Provider 不支持岗位要求优化。",
    DEEPSEEK_OPTIMIZATION_INVALID: "AI 未返回可用的岗位要求草稿。",
    DEEPSEEK_OPTIMIZATION_FAILED: "岗位要求优化失败，请稍后手动重试。",
    CANDIDATE_SESSION_ID_NOT_FOUND: "当前候选人已不在本次读取会话中。",
    CANDIDATE_CARD_NOT_FOUND_IN_CURRENT_LIST: "当前 BOSS 列表中未找到该候选人。",
    CANDIDATE_CARD_MATCH_NOT_UNIQUE: "当前列表中存在多个相似候选人，未执行定位。",
    CANDIDATE_LOCATE_FAILED: "候选人定位失败，未执行其他页面操作。",
    UNTRUSTED_EXTENSION_SENDER: "请求来源未获信任，操作已拒绝。",
    LOADED_CARD_FILTER_REJECTED_ALL: "候选人卡片都被已加载有效性规则拒绝。",
    LIST_CARD_SCHEMA_INVALID: "候选人列表响应结构无效，已拒绝。",
    MESSAGE_PORT_CLOSED: "后台与页面通信已断开，请刷新页面。",
    MESSAGE_TIMEOUT: "页面响应超时。",
    ACTIVE_TAB_CHANGED: "读取期间当前标签页变化，已丢弃结果。",
    TAB_NAVIGATED: "页面已导航，已清除本次候选人列表。",
    TAB_CLOSED: "标签页已关闭，已清除本次候选人列表。",
    STALE_LIST_CARD_RESPONSE_IGNORED: "旧读取响应已忽略。",
    AI_PROVIDER_NOT_CONFIGURED: "当前 AI 服务尚未配置，未调用真实 AI。",
    AI_PROVIDER_API_KEY_MISSING: "当前 AI 服务 API Key 未配置，未发起请求。",
    AI_PROVIDER_CONFIG_INVALID: "当前 AI 服务配置无效，未发起请求。",
    AI_PROVIDER_NOT_FOUND: "未找到要切换的 AI 服务。",
    AI_PROVIDER_ENDPOINT_INVALID: "AI 服务 URL 无效；必须使用不含凭据、查询参数或片段的 HTTPS 地址。",
    AI_PROVIDER_MODEL_MISSING: "AI 服务模型名不能为空。",
    AI_PROVIDER_ORIGIN_PERMISSION_REQUIRED: "未获得该 AI 服务域名权限，配置未保存。",
    AI_PROVIDER_DEVICE_STORAGE_UNAVAILABLE: "当前浏览器不支持本设备保存 AI 服务配置。",
    AI_PROVIDER_SESSION_STORAGE_UNAVAILABLE: "当前浏览器不支持本次会话保存 AI 服务配置。",
    AI_PROVIDER_AUTH_FAILED: "AI 服务鉴权失败，请检查当前服务的 Key。",
    AI_PROVIDER_BALANCE_OR_QUOTA_ERROR: "AI 服务余额或额度不足。",
    AI_PROVIDER_RATE_LIMITED: "AI 服务请求被限流，请稍后手动重试。",
    AI_PROVIDER_TIMEOUT: "AI 服务请求超时，未自动重试。",
    AI_PROVIDER_NETWORK_ERROR: "AI 服务网络请求失败。",
    AI_PROVIDER_HTTP_ERROR: "AI 服务 HTTP 请求失败。",
    AI_PROVIDER_EMPTY_RESPONSE: "AI 服务返回为空。",
    AI_PROVIDER_INVALID_JSON: "AI 服务返回不是可解析 JSON。",
    AI_PROVIDER_SCHEMA_INVALID: "AI 服务返回结构不符合协议。",
    AI_PROVIDER_RESULT_INCOMPLETE: "AI 服务返回候选人结果不完整或被截断。",
    AI_PROVIDER_PRIVACY_CHECK_FAILED: "发送前隐私检查失败，已阻止 AI 请求。",
    AI_PROVIDER_OPTIMIZATION_INVALID: "AI 未返回可用的岗位要求草稿。",
    AI_PROVIDER_ERROR: "AI 服务请求失败。",
    AI_PRESCREEN_NOT_RUN: "尚未执行 AI 筛选。",
    AI_PRESCREEN_RUNNING: "正在执行关键词与 AI 筛选。",
    AI_PRESCREEN_ALREADY_IN_PROGRESS: "AI 筛选仍在进行。",
    AI_PRESCREEN_FAILED: "AI 筛选失败，未默认通过。",
    AI_PRESCREEN_PARTIAL_FAILED: "部分候选人 AI 筛选失败。",
    AI_RESPONSE_JSON_PARSE_FAILED: "AI 返回不是合法 JSON。",
    AI_RESPONSE_RESULTS_MISSING: "AI 返回缺少结果列表。",
    AI_RESPONSE_SCHEMA_INVALID: "AI 返回结构不符合协议。",
    AI_RESPONSE_ID_MISSING: "AI 返回条目缺少候选人 ID。",
    AI_RESPONSE_DECISION_INVALID: "AI decision 非法。",
    AI_RESPONSE_MATCH_SCORE_INVALID: "AI 岗位匹配评分必须是 0 至 100 的整数。",
    AI_RESPONSE_DECISION_SCORE_CONFLICT: "AI 决策与岗位匹配评分相互矛盾。",
    AI_RESPONSE_HIGH_SCORE_EVIDENCE_INSUFFICIENT: "AI 高分结果缺少足够的直接职业证据。",
    AI_RESPONSE_REASON_MISSING: "AI 返回条目缺少有效判断理由。",
    AI_RESPONSE_COMMUNICATION_DIRECTIONS_MISSING: "AI 返回缺少建议沟通方向。",
    AI_RESPONSE_CONFIRMATION_POINTS_MISSING: "AI 返回缺少着重确认点。",
    AI_RESPONSE_GUIDANCE_SENSITIVE_ATTRIBUTE: "AI 沟通建议包含不允许使用的敏感属性。",
    AI_RESPONSE_PRIVACY_REJECTED: "AI 返回触发隐私校验，已拒绝。",
    AI_RESPONSE_FOREIGN_ID: "AI 返回未知候选人。",
    AI_RESPONSE_DUPLICATE_ID: "AI 返回重复候选人。",
    AI_RESPONSE_RESULT_INVALID: "AI 返回条目无法归属当前候选人。",
    AI_RESPONSE_BATCH_INCOMPLETE: "AI 未返回全部候选人结果。",
    AI_RESPONSE_EXPECTED_RESULT_MISSING: "AI 未返回全部预期候选人结果。",
    AI_REPAIR_JSON_PARSE_FAILED: "AI 返回格式修复失败。",
    AI_REPAIR_RESULTS_MISSING: "AI 返回格式修复缺少结果列表。",
    AI_REPAIR_SCHEMA_INVALID: "AI 返回格式修复结构无效。",
    AI_REPAIR_ID_MISSING: "AI 返回格式修复缺少候选人 ID。",
    AI_REPAIR_DECISION_INVALID: "AI 返回格式修复包含非法决策。",
    AI_REPAIR_MATCH_SCORE_INVALID: "AI 返回格式修复后的岗位匹配评分仍无效。",
    AI_REPAIR_DECISION_SCORE_CONFLICT: "AI 返回格式修复后的决策与评分仍相互矛盾。",
    AI_REPAIR_HIGH_SCORE_EVIDENCE_INSUFFICIENT: "AI 返回格式修复后的高分结果仍缺少直接职业证据。",
    AI_REPAIR_REASON_MISSING: "AI 返回格式修复缺少判断理由。",
    AI_REPAIR_COMMUNICATION_DIRECTIONS_MISSING: "AI 返回格式修复仍缺少建议沟通方向。",
    AI_REPAIR_CONFIRMATION_POINTS_MISSING: "AI 返回格式修复仍缺少着重确认点。",
    AI_REPAIR_GUIDANCE_SENSITIVE_ATTRIBUTE: "AI 返回格式修复仍包含敏感属性建议。",
    AI_REPAIR_PRIVACY_REJECTED: "AI 返回格式修复触发隐私校验。",
    AI_REPAIR_FOREIGN_ID: "AI 返回格式修复包含未知候选人。",
    AI_REPAIR_DUPLICATE_ID: "AI 返回格式修复包含重复候选人。",
    AI_REPAIR_RESULT_AMBIGUOUS: "AI 返回格式修复返回了多个候选人结果。",
    AI_REPAIR_RESULT_INVALID: "AI 返回格式修复仍不完整。",
    AI_REPAIR_BATCH_INCOMPLETE: "AI 返回格式修复未补齐候选人结果。",
    AI_REPAIR_EXPECTED_RESULT_MISSING: "AI 返回格式修复仍缺少预期候选人结果。",
    AI_REPAIR_RESPONSE_TRUNCATED: "AI 返回格式修复因响应截断未完成。",
    AI_RESULT_NON_JSON: "AI 返回不是合法 JSON。",
    AI_RESULT_SCHEMA_INVALID: "AI 返回结构不符合协议。",
    AI_RESULT_UNKNOWN_FIELD: "AI 返回条目字段不符合协议。",
    AI_RESULT_MISSING_ID: "AI 返回条目缺少候选人 ID。",
    AI_RESULT_DECISION_INVALID: "AI decision 非法。",
    AI_RESULT_REASON_TAGS_INVALID: "AI 理由标签不符合协议。",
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
    KEYWORD_NOT_MATCHED: "未达到关键词命中规则。",
    KEYWORD_RULE_REQUIRES_TWO: "命中至少 2 个需要至少配置 2 个不同关键词。",
    KEYWORD_RULE_REQUIRES_ONE: "全部命中需要至少配置 1 个关键词。",
    AI_RESULTS_INVALIDATED_BY_KEYWORD_RULE: "关键词规则已变化，旧 AI 筛选结果已失效。",
    AI_RESULTS_INVALIDATED_BY_SCREENING_CONFIG: "筛选配置已变化，旧 AI 筛选结果已失效。",
    NO_KEYWORD_MATCHES: "没有候选人达到关键词命中规则，未调用 AI。",
    NO_CANDIDATES: "当前会话没有候选人。",
    REUSED_CACHED_AI_RESULTS: "已复用本次会话中未变化的 AI 筛选结果。",
    M2B_NOT_AUTHORIZED: "M2-B 未授权，禁止真实沟通动作。",
  });

  const FIELD_STATES = Object.freeze({
    PRESENT: "正常",
    MISSING: "缺失",
    TRUNCATED_OR_PARTIAL: "可能截断",
    AMBIGUOUS: "不确定",
  });

  const DECISIONS = Object.freeze({
    RECOMMEND_CONTACT: "推荐沟通",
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

  return {
    reasonText,
    fieldStateText,
    decisionText,
    candidateListStatus,
  };
});
