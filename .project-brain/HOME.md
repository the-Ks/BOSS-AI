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

- 2026-08-20 多 AI 服务离线实现：Side Panel 支持 DeepSeek、OpenAI、Moonshot/Kimi、智谱 GLM、通义千问和自定义 OpenAI-compatible 服务；每项独立保存 URL、模型、Key 和 DEVICE/SESSION 模式，已配置服务可直接切换。自定义或改写 URL 仅接受公网 HTTPS，并按规范化 origin 请求可选 host 权限；真实 Chrome 和真实服务兼容性仍待用户手动复验。
- 2026-08-19 客户反馈跟进：分支 `codex/customer-feedback-followup` 正在收口缺 Key 顶部配置提示、岗位多配置与当前岗位选择、DEVICE/SESSION 岗位保存范围、未保存切换保护、岗位要求 AI 优化可编辑草稿，以及当前 BOSS 列表内候选人定位。定位优先使用会话候选人键，回退要求姓名加至少两个独立字段，无法唯一确认时不动作；本轮真实 BOSS/DeepSeek 仍未运行。

- 阶段：V1 真实使用收口，活动列表、逐候选人渐进式 AI 筛选、多 AI 服务配置、配置界面清理和 DeepSeek API Key 九步图文教程已完成离线实现；真实 Chrome/AI 服务复验待用户执行。
- 当前权威路线：用户手动滚动 BOSS 候选人列表 -> 读取/追加当前已加载卡片 -> 本地关键词命中规则（任意 1 个 / 至少 2 个 / 全部） -> 当前已配置 AI 服务二分类筛选 -> 推荐沟通/不推荐/待筛选/处理失败分组 -> 展示具体理由 -> 用户人工决定。
- 当前实现：`browser_extension/list_card_reader.js` 按可见列表容器和活动“推荐/最新”标签选择当前列表，保留 `li.card-item` 卡片边界并输出 `source_list_type`；`#recommend-list` 仅作为已知推荐根兼容信号。`provider_catalog.js` 管理内置服务和公网 HTTPS 自定义 URL 校验；`background.js` 以当前 tab 为边界在 volatile memory 中维护候选人 collection session，并在 trusted context 中按服务和 DEVICE/SESSION 模式管理 Key；`browser_extension/ai_prescreen.js` 使用 v2 输入、v3 输出 schema，通过 DeepSeek 专用适配和通用 OpenAI-compatible 适配执行逐候选人筛选，每人最多一次定向 contract repair。核心失败保留匿名阶段/原因码，Side Panel 不显示原始响应、完整 payload 或 Key；Side Panel 只渲染当前一张候选人卡，按分组和稳定候选人键导航。资料缺失仍不改写为能力缺失。
- 本轮教程：`deepseek_key_tutorial.html` 提供九步本地图文指引；九张素材位于 `browser_extension/assets/deepseek-key-tutorial/`，二维码、余额/消费/账户信息和完整 API Key 已做不可恢复脱敏。页面最后保留 API Keys 和 DeepSeek 官网外链，均使用新标签页与 `noopener noreferrer`，不新增脚本、网络请求、权限或 host。
- 已废弃：详情 DOM 字段读取、paired 详情校准、`dom_structure_diagnostic.v1/v2`、render source probe、图形截图、手动框选、Canvas 分段采集、OCR 和旧 popup 均标记为 `ABANDONED_BY_PRODUCT_DECISION`，生产代码已删除。
- 权限：Manifest permissions 保持 `tabs`、`storage`、`sidePanel`；静态 host 仅含 BOSS 与五个内置 AI 服务，`optional_host_permissions` 用于用户明确保存的单个 HTTPS origin；不声明 `activeTab`、`cookies`、`debugger`、`downloads`、`scripting`、`webRequest` 或 `alarms`。
- 数据生命周期：候选人字段值和 AI 结果只允许存在于 content response、background volatile memory 和当前 Side Panel；各服务 Key 仅保存到 `chrome.storage.local` 的 DEVICE 模式或 `chrome.storage.session` 的 SESSION 模式，两者均限制为 trusted contexts，绝不进入 sync、日志、报告、导出或 AI payload；AI payload 只在用户点击且当前服务已配置时发送到其已授权 host。
- 当前限制：真实 Chrome + 真实 AI 服务复验尚未运行；真实沟通、简历申请、完整简历解析、终筛评分和通知交付尚未实现或授权。
- 安全边界：本轮未访问真实 BOSS 页面，未调用真实 AI，未读取真实 Key/Storage/登录态，未点击候选人，未滚动，未打招呼，未申请或下载简历，未 push；现有 `origin` 保持不变。
- 当前状态标记：`MULTI_PROVIDER_CONFIG_READY_OFFLINE`、`ACTIVE_PROVIDER_SWITCH_WITHOUT_KEY_REENTRY`、`CUSTOM_PROVIDER_HTTPS_ORIGIN_GUARDED`、`AI_PROVIDER_KEYS_NOT_RETURNED`、`V1_SCREENING_ASSISTANT_UI_CLOSED_OFFLINE`、`ACTIVE_BOSS_LIST_SOURCE_SELECTION_READY_OFFLINE`、`PROGRESSIVE_SINGLE_CANDIDATE_SCREENING_READY_OFFLINE`、`MAX_TWO_CONCURRENT_AI_REQUESTS`、`PER_CANDIDATE_REPAIR_ISOLATED`、`OUT_OF_ORDER_RESULTS_ID_SAFE`、`PROGRESS_STATE_VOLATILE_ONLY`、`AI_INPUT_SCHEMA_V2_UNCHANGED`、`AI_RESULT_SCHEMA_V3_UNCHANGED`、`ACTIVE_LIST_READER_UNCHANGED`、`ILLUSTRATED_TUTORIAL_UNCHANGED`、`REAL_AI_PROVIDER_RETEST_NOT_RUN`、`REAL_CHROME_PROGRESSIVE_RETEST_NOT_RUN`、`REAL_SELECTOR_FROZEN_FALSE`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。
- 最近更新：2026-08-20 完成多 AI 服务目录、独立配置、活动服务切换、自定义 URL 权限和 OpenAI-compatible 适配的离线实现；真实 Chrome/AI 服务复验待用户执行。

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
