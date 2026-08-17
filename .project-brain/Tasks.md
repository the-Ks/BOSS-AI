# Tasks

## 当前任务

### M2-A.4：已加载列表卡片批量读取

- 状态：`REAL_CHROME_VERIFIED`
- 日期：2026-08-17
- 完成证据：真实 Chrome 已确认列表发现、frame 路由、列表值流、已加载卡片批量读取、用户手动滚动后追加和会话去重通过；用户实测首次读取 15 人，手动滚动后累计 45 人，追加/去重正常。
- 当前保护：`#recommend-list`、`li.card-item`、frame 路由、消息链、Side Panel 列表展示和 volatile collection session 不在 M2-A.6 中继续改动。

### M2-A.5：关键词预选 + 匿名 AI 初筛

- 状态：`KEYWORD_AI_PRESCREEN_READY_OFFLINE`
- 日期：2026-08-17
- 完成条件：Side Panel 提供岗位要求和目标关键词；background 通过 `RUN_KEYWORD_AI_PRESCREEN` 调用 `browser_extension/ai_prescreen.js`；关键词预选只读取允许字段；只有关键词命中候选人进入 `candidate_list_ai_prescreen_input.v1`；provider 结果必须通过 `candidate_list_ai_prescreen_result.v1` 严格校验后映射回当前会话候选人；结果只在 background volatile memory 和当前 Side Panel 展示。
- 当前证据：离线测试覆盖关键词分隔/去重/英文大小写、0 关键词不调用 provider、0 命中不调用 provider、45 人列表只发送 11 个命中候选人、10 人批次上限、schema/非 JSON/非法枚举/未知候选人/evidence 泄漏失败、未变化输入复用缓存、岗位要求变化重新调用、并发双击门禁、Side Panel click -> background -> provider -> validator -> UI 渲染链路。
- 安全边界：不访问真实 BOSS 页面、不点击候选人、不自动滚动、不打招呼、不申请或下载简历、不调用真实 AI、不写候选人字段、AI payload 或 AI 结果到 Storage、SQLite、日志、报告、文件、网络或持久缓存。
- 下一步：用户重新加载扩展，在推荐列表读取/追加当前已加载候选人，填写岗位要求和目标关键词，点击“对匹配候选人执行 AI 初筛”，确认关键词命中统计与 provider 未配置/测试 provider 结果显示正确。

### M2-A.6：真实 AI Provider 配置与授权门禁

- 状态：`DEEPSEEK_PROVIDER_READY_OFFLINE`
- 日期：2026-08-17
- 完成条件：Side Panel 提供 DeepSeek API Key 会话配置；Key 只进入 `chrome.storage.session` 或等价 service-worker 会话内存；background service worker 使用 `https://api.deepseek.com/v1/chat/completions` 和 `deepseek-v4-flash` 发起 OpenAI-compatible 请求；发送前执行 allowlist serializer 和二次 PII 脱敏；结果通过 `candidate_list_ai_prescreen_result.v1` 严格校验；批次失败 fail closed 并保留已成功 volatile 结果。
- 当前证据：离线测试覆盖 session key 不进入 local/sync/status/log、清除 key 后不调用 fetch、DeepSeek endpoint/model/header/response_format、10 人批次、PII 脱敏、隐私失败 fetch=0、HTTP/timeout/network/empty/invalid JSON/finish length 映射、重复/未知/缺失候选人失败、部分批次成功保留、Side Panel Key 保存/清除和 AI click 闭环。
- 真实复验：`REAL_CHROME_DEEPSEEK_AI_PRESCREEN_RETEST_NOT_RUN`；本轮未调用真实 DeepSeek。
- 安全边界：不访问真实 BOSS 页面、不点击候选人、不自动滚动、不打招呼、不申请或下载简历、不写候选人字段、AI payload、AI 结果或 API Key 到 Storage local/sync、SQLite、日志、报告、文件或持久缓存；不进入 M2-B。
### M2-B：受控沟通与简历申请

- 状态：`NOT_AUTHORIZED`
- 日期：2026-08-15
- 完成条件：只有用户再次明确授权后才能实现真实打招呼、请求或交换简历、限速、幂等、人工停止和风控处理。
- 当前总闸：`REAL_SEND_NOT_AUTHORIZED_M2B`

### M3：完整简历获取与解析

- 状态：`PLANNED`
- 日期：2026-08-15
- 完成条件：处理用户授权获得的 PDF/附件；不依赖主页详情 Canvas；解析完整履历、项目经历和教育经历。

### M4：AI 完整评分

- 状态：`PLANNED`
- 日期：2026-08-15
- 完成条件：基于完整简历做最终评分、推荐等级、证据和人工复核。

### M5：飞书或企业微信交付

- 状态：`PLANNED`
- 日期：2026-08-15
- 完成条件：交付推荐候选人、简历和最终评分；包含失败重试和审计。

## 已退出当前任务列表

详情 DOM 字段读取、paired 校准、`dom_structure_diagnostic.v1/v2`、render source probe、图形截图、Canvas 分段采集、OCR 和旧 popup 已移动到 [[FROZEN]]，不再作为当前任务推进。
