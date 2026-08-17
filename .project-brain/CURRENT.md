# CURRENT

## 2026-08-17：当前权威状态

- 权威工作区：`D:\work\014`
- Git 顶层目录：`D:/work/014`（规范化为 `D:\work\014`）
- 当前实施分支：`codex/m2-a6u-automated-prescreen-and-compact-view`
- 当前阶段：M2-A.6U AI 自动二分类与候选人界面压缩，离线代码与自动化验证通过；真实 Chrome/DeepSeek 复验仍待用户执行。
- 正式入口：`browser_extension/manifest.json` -> Side Panel。
- 产品定位：BOSS 自动化单体 Chromium 扩展；用户最终只安装和使用一个浏览器扩展。
- 当前权威路线：候选人列表已加载卡片字段读取 -> 本地关键词预选 -> DeepSeek 匿名结构化简要资料 AI 初筛 -> `RECOMMEND_CONTACT / CLEAR_MISMATCH` -> 用户确认后再进入授权沟通和申请简历 -> 获得完整简历 -> 简历解析 -> AI 完整评分 -> 飞书或企业微信通知/交付。
- M2-A.4 真实 Chrome 结论：列表发现、frame 路由、列表值流、全部已加载卡片读取、用户手动滚动后追加和会话去重已经通过；用户实测为首次读取 15 人，手动滚动后累计 45 人，追加/去重正常。
- 当前实现：Side Panel 点击“读取/追加当前已加载候选人”后，background 获取当前活动 BOSS tab，content 执行 readiness probe 并调用 `BossListCardReader.readLoadedCandidateListCards(document, window)`；读取器只使用 `#recommend-list` 和 `#recommend-list li.card-item` 发现当前 DOM 已加载的全部有效卡片；background 以当前 tab 为边界在 volatile memory 保存 collection session，重复读取时追加、去重、更新非缺失字段并保持首次出现顺序。
- M2-A.6R 新增实现：Side Panel 提供“记住在本设备（推荐）”和“仅本次浏览器会话”两种 DeepSeek API Key 保存模式；DEVICE 写入 `chrome.storage.local`，SESSION 写入 `chrome.storage.session`，local 优先，模式切换会迁移并清理另一存储区，清除会同时删除两者；background 通过 `RUN_KEYWORD_AI_PRESCREEN` 由 service worker 发起 DeepSeek OpenAI-compatible Chat Completions 请求；固定 endpoint 为 `https://api.deepseek.com/v1/chat/completions`，固定 model 为 `deepseek-v4-flash`。
- M2-A.6F/M2-A.6U 新增实现：DeepSeek 使用 `candidate_list_ai_prescreen_input.v2` 和 `candidate_list_ai_prescreen_result.v2` 的 `{ schema, results }`；每批最多 5 人并按顺序执行，合法条目按 `session_candidate_id` 独立保存，缺失/非法条目只允许一次最多 5 人的 contract repair，初始成功结果不重复发送；鉴权、额度、限流、HTTP 500、网络和超时 fail closed。信息不完整但没有明确职业冲突时默认 `RECOMMEND_CONTACT`，只有明确冲突才 `CLEAR_MISMATCH`。Side Panel 只渲染一张候选人卡，基本信息与求职期望双栏，AI 统计和候选人 AI 详情默认折叠。
- 当前 schema：`candidate_list_loaded_profiles.v2`、`candidate_list_loaded_profile.v2`、`candidate_list_ai_prescreen_input.v2`、`candidate_list_ai_prescreen_result.v2`、`candidate_list_ai_prescreen_state.v2`。
- 关键词规则：支持英文逗号、中文逗号、英文/中文分号和换行分隔；去首尾空白、忽略空项、英文不区分大小写、自动去重；未配置关键词 fail closed，不调用 provider。
- 关键词匹配字段：`expected_position`、`expected_summary`、`advantage_summary`、`skill_tags`、`work_experience`、`education_experience`。禁止使用姓名、头像、原始平台 ID、URL、selector、XPath、Cookie、Token、Storage、控件文字或完整 HTML。
- AI 输入字段：`session_candidate_id`、工作年限、学历、求职状态、期望城市/岗位/薪资、期望摘要、优势简介、技能标签、工作/教育经历、命中关键词、缺失字段和截断字段。年龄、姓名、头像、性别、民族、婚育、照片和平台身份信息不进入 payload；payload 由 allowlist serializer 构造，不直接序列化完整 profile。
- 二次脱敏：发送 DeepSeek 前，用当前 display name 精确替换姓名，并将手机号、邮箱、URL、微信、QQ 等联系方式替换为固定 redaction token；隐私校验不通过时整批不发送。
- AI 输出约束：`decision` 只允许 `RECOMMEND_CONTACT`、`CLEAR_MISMATCH`；不接受 v1、第三类人工复核决策、置信度字段或高中低等级；`evidence` 只能引用输入 payload 中已有匿名字段或命中关键词；未知 ID、重复 ID、缺字段、非法枚举和额外字段不得被猜测或映射。
- Provider 边界：API Key 缺失为 `DEEPSEEK_API_KEY_MISSING` / `AI_PROVIDER_NOT_CONFIGURED`，不发起网络请求；空响应、协议 JSON、截断和结构错误可进入一次 contract repair；DeepSeek 鉴权、额度、限流、HTTP 500、超时、网络和隐私失败均 fail closed；失败不会清空已读取的候选人 collection session。
- 缓存语义：同一会话候选人、岗位要求、关键词、prompt version、provider id/model 和匿名输入未变化时复用已完成 AI 初筛结果，不重复调用 provider；候选人资料、岗位要求或关键词变化允许重新判断；单批最多 5 人，部分批次成功后续失败时保留已成功 volatile 结果，contract diagnostics 只保存匿名计数。
- 字段范围：年龄、工作年限、学历、求职状态、期望城市、期望岗位、期望薪资、优势简介、技能标签、最近公司及岗位摘要、学校及专业摘要；活跃状态不再读取、不展示、不进入列表初筛输入。
- 数据生命周期：候选人字段值和 AI 结果只允许存在于 content response、background volatile memory 和当前 Side Panel；DeepSeek API Key 只允许存在于 `chrome.storage.local` 的 DEVICE 模式或 `chrome.storage.session` 的 SESSION 模式，local/session 均设置为 `TRUSTED_CONTEXTS`，local 优先；Key 不进入 sync、日志、状态响应、报告、文件或 AI payload。岗位要求和目标关键词属于用户配置，可按现有设置规范保存。
- 真实动作边界：本轮不点击候选人、不打开详情、不自动滚动、不输入、不刷新、不导航、不打招呼、不申请或下载简历、不发送通知。
- 已删除生产路线：详情 DOM 字段读取、paired 详情校准、`dom_structure_diagnostic.v1/v2`、render source probe、图形截图、手动框选、Canvas `toBlob` 分段采集、OCR、旧 popup 和 `screening_protocol.js`。
- 权限：Manifest permissions 为 `tabs`、`storage`、`sidePanel`；host permissions 为 `https://*.zhipin.com/*` 和 `https://api.deepseek.com/*`；不声明 `activeTab`、`cookies`、`debugger`、`downloads`、`scripting`、`webRequest`、`alarms` 或 `<all_urls>`。
- M1/Python 状态：Python M1、SQLite、Dashboard、`ExtensionRunner` 保留为迁移参考和安全回归，不是最终用户运行前置条件。
- 远程状态：未配置 remote；不 push、不部署。
- 当前验证：81 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_extension_standalone_test.js` 与 `node tests\node_list_card_reader_test.js` 通过；12 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限和 host 权限保持 `tabs`、`storage`、`sidePanel`、`https://*.zhipin.com/*`、`https://api.deepseek.com/*`；production storage/privacy/page-action/forbidden-API/BOM/连续问号扫描通过；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。真实 DeepSeek 仍不调用。
- 当前状态标记：`REAL_DEEPSEEK_CONTRACT_REPAIR_PASS`、`REAL_DEEPSEEK_FINAL_FAILURE_ZERO`、`AUTOMATED_TWO_WAY_PRESCREEN_READY_OFFLINE`、`NEEDS_REVIEW_REMOVED_FROM_CURRENT_PRODUCT`、`CONFIDENCE_REMOVED_FROM_CURRENT_UI`、`INCOMPLETE_DATA_BIASES_TO_RECOMMEND_CONTACT`、`SENSITIVE_ATTRIBUTES_EXCLUDED_FROM_AI_PAYLOAD`、`AI_STATS_COLLAPSED_BY_DEFAULT`、`CANDIDATE_AI_DETAILS_COLLAPSED_BY_DEFAULT`、`BASIC_AND_EXPECTATION_TWO_COLUMN_LAYOUT_READY`、`SUCCESS_STATUS_SUFFIX_REMOVED`、`JOB_KEY_HIDDEN_AND_AUTO_GENERATED`、`DEEPSEEK_KEY_DEVICE_PERSISTENCE_READY_OFFLINE`、`DEEPSEEK_KEY_SESSION_MODE_RETAINED`、`DEEPSEEK_KEY_TRUSTED_CONTEXTS_ONLY`、`DEEPSEEK_KEY_NOT_SYNCED_NOT_LOGGED_NOT_EXPORTED`、`CANDIDATE_DATA_STORAGE_BOUNDARY_UNCHANGED`、`PII_REDACTION_BEFORE_AI_READY`、`DEEPSEEK_BATCH_SIZE_REDUCED_TO_FIVE`、`DEEPSEEK_PARTIAL_RESULT_SALVAGE_READY_OFFLINE`、`DEEPSEEK_SINGLE_CONTRACT_REPAIR_READY_OFFLINE`、`DEEPSEEK_RAW_RESPONSE_NOT_PERSISTED`、`SINGLE_CANDIDATE_PAGE_VIEW_READY_OFFLINE`、`ONLY_ONE_CANDIDATE_CARD_RENDERED`、`PREVIOUS_NEXT_CANDIDATE_NAVIGATION_READY`、`CURRENT_CANDIDATE_PRESERVED_ACROSS_AI_UPDATES`、`LONG_PROFILE_TEXT_COLLAPSED_BY_DEFAULT`、`CANDIDATE_NAVIGATION_HAS_NO_BOSS_OR_AI_ACTION`、`REAL_DEEPSEEK_CALL_NOT_RUN`、`BOSS_FILTER_CONTROLS_NOT_USED`、`LIST_CARD_COLLECTION_UNCHANGED`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。

## 仍为 UNKNOWN

- 真实 BOSS 列表卡片在所有页面变体下的稳定结构覆盖率。
- M2-A.6 DeepSeek 真实调用尚未由用户重新加载扩展、输入本机 Key 后在真实 Chrome 中复验。
- 真实页面是否提供可用且允许使用的稳定候选人 ID；当前生产读取使用会话级匿名 key。
- M2-B 真实打招呼、回复识别、简历申请和平台状态 selector。
- 第一版通知渠道选择飞书还是企业微信。

## 下一步唯一真实验收

重新加载扩展 -> 刷新 BOSS 推荐列表 -> 不打开候选人详情 -> 点击“读取/追加当前已加载候选人”确认列表累计仍正常 -> 在 Side Panel 输入 DeepSeek API Key，先验证默认“记住在本设备（推荐）”并重新打开/重启浏览器后状态仍为已配置，再按需切换“仅本次浏览器会话” -> 填写岗位要求和目标关键词 -> 点击“对匹配候选人执行 AI 初筛” -> 确认 v2 二分类、AI 统计折叠、单候选人导航、双栏字段和技术失败显示正确；不得点击候选人、不得打招呼、不得申请简历。
