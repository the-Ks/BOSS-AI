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

- 2026-08-19 客户反馈跟进：分支 `codex/customer-feedback-followup` 正在收口缺 Key 顶部配置提示、岗位多配置与当前岗位选择、DEVICE/SESSION 岗位保存范围、未保存切换保护、岗位要求 AI 优化可编辑草稿，以及当前 BOSS 列表内候选人定位。定位优先使用会话候选人键，回退要求姓名加至少两个独立字段，无法唯一确认时不动作；本轮真实 BOSS/DeepSeek 仍未运行。

- 阶段：V1 真实使用收口，活动列表、逐候选人渐进式 AI 筛选、配置界面清理和 DeepSeek API Key 九步图文教程已完成离线实现；真实 Chrome/DeepSeek 复验待用户执行。
- 当前权威路线：用户手动滚动 BOSS 候选人列表 -> 读取/追加当前已加载卡片 -> 本地关键词命中规则（任意 1 个 / 至少 2 个 / 全部） -> DeepSeek 二分类 AI 筛选 -> 推荐沟通/不推荐/待筛选/处理失败分组 -> 展示具体理由 -> 用户人工决定。
- 当前实现：`browser_extension/list_card_reader.js` 按可见列表容器和活动“推荐/最新”标签选择当前列表，保留 `li.card-item` 卡片边界并输出 `source_list_type`；`#recommend-list` 仅作为已知推荐根兼容信号。`background.js` 以当前 tab 为边界在 volatile memory 中维护候选人 collection session，并在 trusted context 中按 DEVICE/SESSION 模式管理 DeepSeek Key；`browser_extension/ai_prescreen.js` 使用 v2 输入、v3 输出 schema，支持 BOM/fence/包装变体、完整目标关键词与命中规则进入 AI payload、reason/evidence 安全容错、本地 evidence fallback、逐候选人核心字段隔离、5 人顺序批处理和每人最多一次的单候选定向 contract repair；repair 请求使用 `thinking: {"type":"disabled"}`。核心失败保留匿名阶段/原因码，Side Panel 技术详情显示失败阶段和原因代码但不显示原始响应；Side Panel 只渲染当前一张候选人卡，按分组和稳定候选人键导航，候选人卡内保留 AI 信息，独立全局 AI 统计模块已移除；配置提供本地 API Key 教程页。资料缺失仍不改写为能力缺失。
- 本轮教程：`deepseek_key_tutorial.html` 提供九步本地图文指引；九张素材位于 `browser_extension/assets/deepseek-key-tutorial/`，二维码、余额/消费/账户信息和完整 API Key 已做不可恢复脱敏。页面最后保留 API Keys 和 DeepSeek 官网外链，均使用新标签页与 `noopener noreferrer`，不新增脚本、网络请求、权限或 host。
- 已废弃：详情 DOM 字段读取、paired 详情校准、`dom_structure_diagnostic.v1/v2`、render source probe、图形截图、手动框选、Canvas 分段采集、OCR 和旧 popup 均标记为 `ABANDONED_BY_PRODUCT_DECISION`，生产代码已删除。
- 权限：Manifest 保持 `tabs`、`storage`、`sidePanel`；host 权限为 `https://*.zhipin.com/*` 和 `https://api.deepseek.com/*`；不再声明 `activeTab`。
- 数据生命周期：候选人字段值和 AI 结果只允许存在于 content response、background volatile memory 和当前 Side Panel；DeepSeek API Key 仅保存到 `chrome.storage.local` 的 DEVICE 模式或 `chrome.storage.session` 的 SESSION 模式，local/session 均限制为 trusted contexts，绝不进入 sync、日志、报告、导出或 AI payload；AI payload 只在用户点击且 Key 已配置时发送到 DeepSeek 精确 host。
- 当前限制：真实 Chrome + 真实 DeepSeek 复验尚未运行；真实沟通、简历申请、完整简历解析、终筛评分和通知交付尚未实现或授权。
- 安全边界：本轮未访问真实 BOSS 页面，未调用真实 AI，未点击候选人，未滚动，未打招呼，未申请或下载简历，未 push，未创建 remote。
- 当前状态标记：`V1_SCREENING_ASSISTANT_UI_CLOSED_OFFLINE`、`ACTIVE_BOSS_LIST_SOURCE_SELECTION_READY_OFFLINE`、`PROGRESSIVE_SINGLE_CANDIDATE_SCREENING_READY_OFFLINE`、`ONE_CANDIDATE_PER_DEEPSEEK_REQUEST`、`MAX_TWO_CONCURRENT_AI_REQUESTS`、`FIRST_RESULT_VISIBLE_BEFORE_RUN_COMPLETION`、`PER_CANDIDATE_REPAIR_ISOLATED`、`OUT_OF_ORDER_RESULTS_ID_SAFE`、`PROGRESS_STATE_VOLATILE_ONLY`、`DEEPSEEK_SINGLETON_REPAIR_READY_OFFLINE`、`DEEPSEEK_REPAIR_THINKING_DISABLED`、`GLOBAL_AI_STATS_MODULE_REMOVED`、`DEEPSEEK_KEY_TUTORIAL_READY_OFFLINE`、`DEEPSEEK_EVIDENCE_VALIDATOR_CONFLICT_FIXED_OFFLINE`、`CORE_AI_FIELDS_STRICT_VALIDATION_RETAINED`、`DISPLAY_FIELDS_TOLERANT_NORMALIZATION_READY`、`LONG_REASON_SAFE_TRUNCATION_READY`、`EVIDENCE_LOCAL_FALLBACK_READY`、`PER_FIELD_REPAIR_ERRORS_READY`、`PER_CANDIDATE_RESULT_ISOLATION_READY`、`TARGET_KEYWORDS_INCLUDED_IN_AI_PAYLOAD`、`AI_FAILURE_STAGE_AND_CODE_VISIBLE_OFFLINE`、`AI_RESULT_SCHEMA_V3_UNCHANGED`、`SINGLE_CANDIDATE_PAGE_VIEW_READY_OFFLINE`、`LARGE_AI_STATS_MODULE_NOT_RESTORED`、`STREAMING_JSON_NOT_USED`、`AI_INPUT_SCHEMA_V2_UNCHANGED`、`ACTIVE_LIST_READER_UNCHANGED`、`ILLUSTRATED_TUTORIAL_UNCHANGED`、`REAL_DEEPSEEK_PROGRESSIVE_RETEST_NOT_RUN`、`REAL_CHROME_PROGRESSIVE_RETEST_NOT_RUN`、`REAL_SELECTOR_FROZEN_FALSE`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。
- 最近更新：2026-08-18 收口活动列表来源选择、单候选渐进式筛选、Side Panel 配置显示；离线验证完成后真实 Chrome/DeepSeek 复验待用户执行。

## 本轮教程状态

- `ILLUSTRATED_DEEPSEEK_KEY_TUTORIAL_READY_OFFLINE`
- `DEEPSEEK_HOME_LINK_UPDATED`
- `TUTORIAL_IMAGES_LOCAL_ONLY`
- `LOGIN_QR_REDACTED`
- `ACCOUNT_DATA_REDACTED`
- `RAW_API_KEY_IMAGE_NOT_COMMITTED`
- `API_KEY_TEXT_FULLY_REDACTED`

## 使用原则

1. 当前事实写入 [[CURRENT]] 和 [[Project Overview]]。
2. 产品取舍写入 [[Decisions]]。
3. 有效任务写入 [[Tasks]]。
4. 退出主流程的旧路线写入 [[FROZEN]]。
5. 历史日志不冒充当前状态。
