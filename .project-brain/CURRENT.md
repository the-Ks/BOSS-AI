# CURRENT

## 2026-08-17：当前权威状态

- 权威工作区：`D:\work\014`
- Git 顶层目录：`D:/work/014`（规范化为 `D:\work\014`）
- 当前实施分支：`codex/m2-a5-keyword-ai-prescreen`
- 当前阶段：M2-A.5 关键词预选 + 匿名 AI 初筛离线实现。
- 正式入口：`browser_extension/manifest.json` -> Side Panel。
- 产品定位：BOSS 自动化单体 Chromium 扩展；用户最终只安装和使用一个浏览器扩展。
- 当前权威路线：候选人列表已加载卡片字段读取 -> 本地关键词预选 -> 匿名结构化简要资料 AI 初筛 -> `RECOMMEND_CONTACT / NEEDS_REVIEW / CLEAR_MISMATCH` -> 人工确认 -> 用户单独授权后打招呼和申请简历 -> 获得完整简历 -> 简历解析 -> AI 完整评分 -> 飞书或企业微信通知/交付。
- M2-A.4 真实 Chrome 结论：列表发现、frame 路由、列表值流、全部已加载卡片读取、用户手动滚动后追加和会话去重已经通过；用户实测为首次读取 15 人，手动滚动后累计 45 人，追加/去重正常。
- 当前实现：Side Panel 点击“读取/追加当前已加载候选人”后，background 获取当前活动 BOSS tab，content 执行 readiness probe 并调用 `BossListCardReader.readLoadedCandidateListCards(document, window)`；读取器只使用 `#recommend-list` 和 `#recommend-list li.card-item` 发现当前 DOM 已加载的全部有效卡片；background 以当前 tab 为边界在 volatile memory 保存 collection session，重复读取时追加、去重、更新非缺失字段并保持首次出现顺序。
- M2-A.5 新增实现：Side Panel 提供“岗位要求”和“目标关键词”；background 通过 `RUN_KEYWORD_AI_PRESCREEN` 调用 `browser_extension/ai_prescreen.js`；本地关键词预选只检查允许字段；只有关键词命中者进入匿名 AI payload；AI 结果映射回当前会话候选人并在 Side Panel 卡片上展示。
- 当前 schema：`candidate_list_loaded_profiles.v2`、`candidate_list_loaded_profile.v2`、`candidate_list_ai_prescreen_input.v1`、`candidate_list_ai_prescreen_result.v1`、`candidate_list_ai_prescreen_state.v1`。
- 关键词规则：支持英文逗号、中文逗号、英文/中文分号和换行分隔；去首尾空白、忽略空项、英文不区分大小写、自动去重；未配置关键词 fail closed，不调用 provider。
- 关键词匹配字段：`expected_position`、`expected_summary`、`advantage_summary`、`skill_tags`、`work_experience`、`education_experience`。禁止使用姓名、头像、原始平台 ID、URL、selector、XPath、Cookie、Token、Storage、控件文字或完整 HTML。
- AI 输入字段：`session_candidate_id`、年龄、工作年限、学历、求职状态、期望城市/岗位/薪资、期望摘要、优势简介、技能标签、工作/教育经历、命中关键词、缺失字段和截断字段。payload 由 allowlist serializer 构造，不直接序列化完整 profile。
- AI 输出约束：`decision` 只允许 `RECOMMEND_CONTACT`、`NEEDS_REVIEW`、`CLEAR_MISMATCH`；`confidence` 只允许 `HIGH`、`MEDIUM`、`LOW`；`evidence` 只能引用输入 payload 中已有匿名字段或命中关键词。
- Provider 边界：当前真实 provider 未配置，生产状态显示 `AI_PROVIDER_NOT_CONFIGURED`；测试使用 deterministic fake provider；本轮未调用真实 AI、未联网。
- 失败策略：0 人命中、provider 未配置、provider 异常、超时、非 JSON、schema 错误、非法枚举、缺失/重复/未知候选人结果和 evidence 泄漏均 fail closed；失败不会清空已读取的候选人 collection session。
- 缓存语义：同一会话候选人、岗位要求、关键词、prompt version、provider id 和匿名输入未变化时复用已完成 AI 初筛结果，不重复调用 provider；候选人资料或岗位要求变化允许重新判断。
- 字段范围：年龄、工作年限、学历、求职状态、期望城市、期望岗位、期望薪资、优势简介、技能标签、最近公司及岗位摘要、学校及专业摘要；活跃状态不再读取、不展示、不进入列表初筛输入。
- 数据生命周期：候选人字段值、AI payload 和 AI 结果只允许存在于 content response、background volatile memory 和当前 Side Panel；不写 `chrome.storage.*`、SQLite、日志、JSON 报告、文件或网络。岗位要求和目标关键词属于用户配置，可按现有设置规范保存。
- 真实动作边界：本轮不点击候选人、不打开详情、不自动滚动、不输入、不刷新、不导航、不打招呼、不申请或下载简历、不发送通知。
- 已删除生产路线：详情 DOM 字段读取、paired 详情校准、`dom_structure_diagnostic.v1/v2`、render source probe、图形截图、手动框选、Canvas `toBlob` 分段采集、OCR、旧 popup 和 `screening_protocol.js`。
- 权限：Manifest permissions 为 `tabs`、`storage`、`sidePanel`；host permissions 为 `https://*.zhipin.com/*`；不声明 `activeTab`、`cookies`、`debugger`、`downloads`、`scripting`、`webRequest`、`alarms` 或 `<all_urls>`。
- M1/Python 状态：Python M1、SQLite、Dashboard、`ExtensionRunner` 保留为迁移参考和安全回归，不是最终用户运行前置条件。
- 远程状态：未配置 remote；不 push、不部署。
- 当前验证：81 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_extension_standalone_test.js` 与 `node tests\node_list_card_reader_test.js` 通过；12 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`；生产扩展 loopback、forbidden Chrome API、页面动作、候选人字段/AI payload Storage/log/report/export、危险调试形状、UTF-8/BOM/连续问号扫描通过；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 当前状态标记：`M2_A4_REAL_CHROME_PASS`、`ALL_LOADED_CARD_COLLECTION_PASS`、`MANUAL_SCROLL_BATCH_APPEND_PASS`、`SESSION_DEDUP_PASS`、`KEYWORD_PRESELECTION_READY_OFFLINE`、`ANONYMIZED_AI_PAYLOAD_READY_OFFLINE`、`AI_PRESCREEN_PIPELINE_READY_OFFLINE`、`REAL_AI_NOT_RUN`、`BOSS_FILTER_CONTROLS_NOT_USED`、`LIST_CARD_COLLECTION_UNCHANGED`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。

## 仍为 UNKNOWN

- 真实 BOSS 列表卡片在所有页面变体下的稳定结构覆盖率。
- M2-A.5 关键词预选 + 匿名 AI 初筛尚未由用户重新加载扩展后做真实 Chrome 复验。
- 真实页面是否提供可用且允许使用的稳定候选人 ID；当前生产读取使用会话级匿名 key。
- 真实 AI provider 的 endpoint/model/key 和授权方式仍未配置；当前不得联网。
- M2-B 真实打招呼、回复识别、简历申请和平台状态 selector。
- 第一版通知渠道选择飞书还是企业微信。

## 下一步唯一真实验收

重新加载扩展 -> 刷新 BOSS 推荐列表 -> 不打开候选人详情 -> 点击“读取/追加当前已加载候选人”确认列表累计仍正常 -> 填写岗位要求和目标关键词 -> 点击“对匹配候选人执行 AI 初筛” -> 确认 Side Panel 显示关键词命中/未命中统计、provider 未配置或测试 provider 结果、候选人卡片上的本地关键词状态和 AI 结果；不得点击候选人、不得打招呼、不得申请简历。
