# 014 项目第二大脑

> 项目知识入口。先看这里，再进入具体笔记。

## 项目地图

- [[Project Overview]]：目标、范围、技术栈和当前状态
- [[CURRENT]]：当前权威状态、基线和验证结果
- [[Tasks]]：当前任务、下一步和完成条件
- [[Decisions]]：重要取舍及其理由
- [[FROZEN]]：已退出主流程的旧路线
- [[Learnings]]：验证过的发现、经验和可复用方法
- [[Questions]]：尚未解决的疑问、风险和待确认事项
- [[Session Log]]：工作会话与验证证据索引

## 当前快照

- 阶段：M2-A.6U AI 自动二分类与候选人界面压缩，离线验证通过；真实 Chrome/DeepSeek 复验待用户执行。
- 当前权威路线：候选人列表已加载卡片字段读取 -> 本地关键词预选 -> DeepSeek 匿名结构化简要资料 AI 初筛 -> `RECOMMEND_CONTACT / CLEAR_MISMATCH` -> 用户确认后再进入授权沟通和申请简历 -> 完整简历解析 -> AI 完整评分 -> 飞书或企业微信通知/交付。
- 当前实现：`browser_extension/list_card_reader.js` 只通过 `#recommend-list` 和其下 `li.card-item` 读取当前 DOM 已加载的全部有效列表卡片；`background.js` 以当前 tab 为边界在 volatile memory 中维护候选人 collection session，并在 trusted context 中按 DEVICE/SESSION 模式管理 DeepSeek Key；`browser_extension/ai_prescreen.js` 使用 v2 输入/输出 schema，排除年龄等非职业判断字段，缺少明确冲突时默认推荐，按 5 人顺序批处理并允许单次 contract repair；Side Panel 只渲染当前一张候选人卡，基本信息与求职期望双栏，AI 统计和候选人 AI 详情默认折叠。
- 已废弃：详情 DOM 字段读取、paired 详情校准、`dom_structure_diagnostic.v1/v2`、render source probe、图形截图、手动框选、Canvas 分段采集、OCR 和旧 popup 均标记为 `ABANDONED_BY_PRODUCT_DECISION`，生产代码已删除。
- 权限：Manifest 保持 `tabs`、`storage`、`sidePanel`；host 权限为 `https://*.zhipin.com/*` 和 `https://api.deepseek.com/*`；不再声明 `activeTab`。
- 数据生命周期：候选人字段值和 AI 结果只允许存在于 content response、background volatile memory 和当前 Side Panel；DeepSeek API Key 仅保存到 `chrome.storage.local` 的 DEVICE 模式或 `chrome.storage.session` 的 SESSION 模式，local/session 均限制为 trusted contexts，绝不进入 sync、日志、报告、导出或 AI payload；AI payload 只在用户点击且 Key 已配置时发送到 DeepSeek 精确 host。
- 当前限制：真实 Chrome + 真实 DeepSeek 复验尚未运行；真实沟通、简历申请、完整简历解析、终筛评分和通知交付尚未实现或授权。
- 安全边界：本轮未访问真实 BOSS 页面，未调用真实 AI，未点击候选人，未滚动，未打招呼，未申请或下载简历，未 push，未创建 remote。
- 当前状态标记：`M2_A4_REAL_CHROME_PASS`、`ALL_LOADED_CARD_COLLECTION_PASS`、`MANUAL_SCROLL_BATCH_APPEND_PASS`、`SESSION_DEDUP_PASS`、`REAL_DEEPSEEK_CONTRACT_REPAIR_PASS`、`REAL_DEEPSEEK_FINAL_FAILURE_ZERO`、`AUTOMATED_TWO_WAY_PRESCREEN_READY_OFFLINE`、`NEEDS_REVIEW_REMOVED_FROM_CURRENT_PRODUCT`、`CONFIDENCE_REMOVED_FROM_CURRENT_UI`、`INCOMPLETE_DATA_BIASES_TO_RECOMMEND_CONTACT`、`SENSITIVE_ATTRIBUTES_EXCLUDED_FROM_AI_PAYLOAD`、`AI_STATS_COLLAPSED_BY_DEFAULT`、`CANDIDATE_AI_DETAILS_COLLAPSED_BY_DEFAULT`、`BASIC_AND_EXPECTATION_TWO_COLUMN_LAYOUT_READY`、`SUCCESS_STATUS_SUFFIX_REMOVED`、`JOB_KEY_HIDDEN_AND_AUTO_GENERATED`、`DEEPSEEK_KEY_DEVICE_PERSISTENCE_READY_OFFLINE`、`DEEPSEEK_KEY_SESSION_MODE_RETAINED`、`DEEPSEEK_KEY_TRUSTED_CONTEXTS_ONLY`、`DEEPSEEK_KEY_NOT_SYNCED_NOT_LOGGED_NOT_EXPORTED`、`CANDIDATE_DATA_STORAGE_BOUNDARY_UNCHANGED`、`PII_REDACTION_BEFORE_AI_READY`、`DEEPSEEK_BATCH_SIZE_REDUCED_TO_FIVE`、`DEEPSEEK_PARTIAL_RESULT_SALVAGE_READY_OFFLINE`、`DEEPSEEK_SINGLE_CONTRACT_REPAIR_READY_OFFLINE`、`DEEPSEEK_RAW_RESPONSE_NOT_PERSISTED`、`SINGLE_CANDIDATE_PAGE_VIEW_READY_OFFLINE`、`ONLY_ONE_CANDIDATE_CARD_RENDERED`、`PREVIOUS_NEXT_CANDIDATE_NAVIGATION_READY`、`CURRENT_CANDIDATE_PRESERVED_ACROSS_AI_UPDATES`、`LONG_PROFILE_TEXT_COLLAPSED_BY_DEFAULT`、`CANDIDATE_NAVIGATION_HAS_NO_BOSS_OR_AI_ACTION`、`REAL_DEEPSEEK_CALL_NOT_RUN`、`BOSS_FILTER_CONTROLS_NOT_USED`、`LIST_CARD_COLLECTION_UNCHANGED`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。
- 最近更新：2026-08-17 进入 M2-A.6U AI 自动二分类与候选人界面压缩。

## 使用原则

1. 当前事实写入 [[CURRENT]] 和 [[Project Overview]]。
2. 产品取舍写入 [[Decisions]]。
3. 有效任务写入 [[Tasks]]。
4. 退出主流程的旧路线写入 [[FROZEN]]。
5. 历史日志不冒充当前状态。
