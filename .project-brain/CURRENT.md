# CURRENT

## 2026-08-21：AI 评分与沟通建议安全收口（离线实现）

- 工作区：`D:\work\014`；实施分支：`codex/ai-score-communication-guidance`；本轮基线为 `8d93677fba53faebd0d21d8724f0c41d44313f37`，不 push。
- 当前 AI 输出已升级为 `candidate_list_ai_prescreen_result.v4`：每位候选人保留 0-100 整数 `match_score`、二分类 decision、reason/evidence、`communication_directions` 和 `confirmation_points`。评分只用于沟通优先级，不表示录用概率；`CLEAR_MISMATCH` 必须低于 40，75 分以上必须有至少两条直接职业证据。
- Side Panel 在候选人卡内显示评分、评分层级、建议沟通方向和着重确认点；`RECOMMEND_CONTACT` 不会因为低分被静默改为淘汰，真实沟通仍未启用。
- 缓存复用只接受与当前候选人 `session_candidate_id`、输入 fingerprint、v4 schema 和完整展示字段一致的合法结果；旧 schema、缺字段、隐私字段、错 ID 或敏感沟通建议缓存会重新请求。
- 沟通建议在展示截断前检查年龄、性别、民族、婚育、健康等敏感属性；建议字段仍只存在于 content response、background/Side Panel volatile memory，不写 Storage、日志、报告、文件或 AI 之外的网络。
- 本轮未访问真实 BOSS 页面、未调用真实 DeepSeek、未读取 Key/Cookie/登录态、未执行候选人页面动作；`real_selector_frozen = false`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B` 保持不变。

## 2026-08-20：多 AI 服务与自定义 API URL（离线实现）

- 工作区：`D:\work\014`；实施分支：`codex/multi-provider-ai-config`；基线提交：`55512a108fc33b76a1f1ecdc990a4e100774a232`。`origin` 仍为用户已授权的 GitHub 仓库，本轮尚未 push。
- 当前服务：Side Panel 支持 DeepSeek、OpenAI、Moonshot/Kimi、智谱 GLM、通义千问和自定义 OpenAI-compatible 服务；API URL、模型、API Key 与 DEVICE/SESSION 保存方式在同一配置模块管理。
- 活动服务：每个服务保留独立配置；最后保存的服务成为活动服务。切换到已配置服务时由受信任 Side Panel 消息更新 background 的 `active_provider_id`，不需要重新输入 Key；未配置服务只展示表单，不改变活动服务。清除活动服务后回退到仍已配置的服务，全部清除后回到未配置 DeepSeek 状态。
- URL 与权限：内置服务使用 Manifest 静态 host；自定义或改写后的服务仅接受公网 HTTPS URL，拒绝环回、私网、保留 IP、本地域名、凭据、查询参数和片段，并只按规范化 origin 请求可选 host 权限。权限拒绝或 `chrome.permissions` 不可用时不保存配置。
- 隐私：Key 只存在于 `chrome.storage.local` DEVICE 或 `chrome.storage.session` SESSION 的 trusted context，不进入 `storage.sync`、状态响应、日志、候选人数据、AI payload 或安装包。DeepSeek 旧版 Key 存储继续兼容。
- 运行边界：AI 筛选和岗位要求优化只使用当前活动服务；切换供应商本身不访问 BOSS 页面、不调用 AI、不改变候选人 volatile session。DeepSeek 教程仅在 DeepSeek 被选中时显示。
- 真实状态：本轮未访问真实 BOSS 页面、未读取浏览器 Storage/登录态/Key、未调用任何真实 AI、未执行招聘动作；真实 Chrome 多服务配置和真实供应商请求待用户手动验收，M2-B 仍未授权。
- 离线验证：82 项 Python unittest、compileall、两个 Node 入口、12 个扩展 JavaScript 语法、2 个 tracked JSON、Manifest/host、隐私/动作边界和 diff 检查通过；`python -m boss_automation run --send` 按预期非零并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。

## 2026-08-19：客户反馈跟进修复（本地离线实现）

- 工作区：`D:\work\014`；实施分支：`codex/customer-feedback-followup`；`origin` 已按用户授权指向 `https://github.com/the-Ks/BOSS-AI.git`，本轮不新增 remote、不 push。
- 目标闭合：DeepSeek Key 缺失时 Side Panel 顶部提示并可打开配置；已配置状态通过 `[hidden]` 显式隐藏提示横幅；岗位配置支持多个命名岗位、当前岗位选择、DEVICE/SESSION 保存范围和未保存切换保护；岗位要求支持独立 AI 优化草稿；候选人卡提供当前 BOSS 列表内定位。
- 岗位草稿：AI 优化只写入下方独立可编辑草稿区，原岗位要求保持不变；用户点击“采用草稿”后才回填岗位要求，点击保存后才进入岗位配置。
- 岗位 dirty：使用规范化表单签名与加载基线比较；新建空白岗位不默认 dirty，用户改动后恢复原值也不触发未保存确认。
- 岗位配置状态：本设备岗位写入 `chrome.storage.local`，会话岗位写入 `chrome.storage.session`；候选人字段、AI payload、AI 结果仍不进入任一存储区。当前岗位由 active profile key 决定，只有当前岗位参与 AI 筛选。
- 定位边界：优先使用当前读取会话 `session_candidate_key`；回退定位必须匹配姓名与至少两个独立可见字段。重名无法唯一确认时 fail closed；显式定位只在当前活动 BOSS 列表中滚动和短暂高亮，不导航、不翻页、不打开详情、不发送消息。
- 反馈边界：岗位保存、Key 保存/迁移/清除、岗位要求优化均有 Side Panel 成功/失败反馈；Key 不回显、不输出长度/前后缀；岗位要求优化只产生可编辑草稿，用户保存后才写入岗位配置。
- 优化上下文：岗位要求草稿请求同时传递用户填写的岗位名称、目标关键词和岗位要求；至少有一项输入即可生成草稿。三者只作为用户明确意图数据参与整理，Provider 不得自行推导或新增未提供的招聘条件；原岗位要求仍不会自动覆盖，需用户采用后再保存。
- 界面布局：配置区宽屏使用不等宽列，岗位与关键词区占主要空间，DeepSeek 配置区按内容收缩并从顶部对齐；窄 Side Panel 在 720px 以下改为上下布局。DeepSeek 控件改为纵向排列，教程入口下移到模块底部；标题旁显示绿色勾/红色叉，状态正文不显示模型名。岗位保存说明与关键词规则默认收起，由字段旁图标按钮展开，规则无效时自动展开错误。
- 真实状态：本轮未访问真实 BOSS 页面，未调用真实 DeepSeek，真实列表定位仍待用户手动复验；M2-B 仍未授权。

## 2026-08-18：当前权威状态

- 权威工作区：`D:\work\014`
- Git 顶层目录：`D:/work/014`（规范化为 `D:\work\014`）
- 当前实施分支：`codex/customer-feedback-followup`
- 当前阶段：V1 真实使用收口；本轮完成逐候选人渐进式 AI 筛选、DeepSeek API Key 九步本地图文教程和脱敏素材，真实 Chrome/DeepSeek 复验仍待用户执行。
- 正式入口：`browser_extension/manifest.json` -> Side Panel。
- 产品定位：BOSS 自动化单体 Chromium 扩展；用户最终只安装和使用一个浏览器扩展。
- 当前权威路线：用户手动滚动 BOSS 候选人列表 -> 读取/追加当前已加载卡片 -> 本地关键词命中规则（任意 1 个 / 至少 2 个 / 全部） -> DeepSeek 二分类 AI 筛选 -> 推荐沟通/不推荐/待筛选/处理失败分组 -> 展示具体理由 -> 用户人工决定。
- M2-A.4 真实 Chrome 结论：列表发现、frame 路由、列表值流、全部已加载卡片读取、用户手动滚动后追加和会话去重已经通过；用户实测为首次读取 15 人，手动滚动后累计 45 人，追加/去重正常。
- 当前实现：Side Panel 点击“读取/追加当前已加载候选人”后，background 获取当前活动 BOSS tab，content 执行 readiness probe 并调用 `BossListCardReader.readLoadedCandidateListCards(document, window)`；读取器按可见列表容器和活动“推荐/最新”标签选择当前列表，保留 `li.card-item` 卡片边界并输出 `source_list_type`，`#recommend-list` 仅作为已知推荐根兼容信号；background 以当前 tab 为边界在 volatile memory 保存 collection session，重复读取时追加、去重、更新非缺失字段并保持首次出现顺序。多个可见列表无法唯一确认时返回 `CURRENT_CANDIDATE_LIST_AMBIGUOUS`，不猜测。
- M2-A.6R 新增实现：Side Panel 提供“记住在本设备（推荐）”和“仅本次浏览器会话”两种 DeepSeek API Key 保存模式；DEVICE 写入 `chrome.storage.local`，SESSION 写入 `chrome.storage.session`，local 优先，模式切换会迁移并清理另一存储区，清除会同时删除两者；background 通过 `RUN_KEYWORD_AI_PRESCREEN` 由 service worker 发起 DeepSeek OpenAI-compatible Chat Completions 请求；固定 endpoint 为 `https://api.deepseek.com/v1/chat/completions`，固定 model 为 `deepseek-v4-flash`。
- M2-A.6F/V1 新增实现：DeepSeek 使用 `candidate_list_ai_prescreen_input.v2` 和 `candidate_list_ai_prescreen_result.v3`；生产每次请求只带一个候选人，最多两个初始或 repair 请求全局并行，进度按候选人实时发布；支持 BOM、单层 fence、一次额外 JSON 字符串层、直接数组和 `data.results`/`result.results` 包装；合法核心结果按 `session_candidate_id` 独立保存，展示字段安全归一化，缺失/非法核心条目逐一最多 repair 一次，repair 每次只带一个候选人并使用 `thinking: {"type":"disabled"}`，携带匿名字段级 `validation_errors`，初始成功结果不重复发送，单个候选人隐私或合同失败不清空其他有效结果；鉴权、额度、限流、HTTP 500、网络和超时 fail closed。缺少或脏 `reason_tags` 时由本地从已批准输入生成最多 3 个展示标签；缺失/空/超长/非字符串或非逐字匹配 evidence 不再使候选人失败，最多保留 6 条、每条 160 字符，必要时从已批准字段生成 fallback；reason 非空且隐私安全时最多安全截断到 600 字符。AI user payload 包含完整 `target_keywords`、`keyword_match_rule`、候选人 `matched_keywords` 和 `unmatched_keywords`。信息不完整但没有明确职业冲突时默认 `RECOMMEND_CONTACT`，只有明确冲突才 `CLEAR_MISMATCH`。Side Panel 只渲染一张候选人卡，按四组导航，当前候选人跨 AI 更新保持不变；独立全局 AI 统计模块已移除，候选人卡内 AI 信息保留。
- 当前 schema：`candidate_list_loaded_profiles.v2`、`candidate_list_loaded_profile.v2`、`candidate_list_ai_prescreen_input.v2`、`candidate_list_ai_prescreen_result.v3`、`candidate_list_ai_prescreen_state.v3`。
- DeepSeek API Key 教程：`browser_extension/deepseek_key_tutorial.html` 现在包含九步快速/图文指引，素材全部为 `browser_extension/assets/deepseek-key-tutorial/` 内的本地 PNG；二维码、账户/消费数据、手机号片段和完整 API Key 已做不可恢复覆盖或裁切，仓库不保存原始截图。页面最后保留 API Keys 外链和 DeepSeek 官网外链，均为新标签页、`noopener noreferrer`；教程不新增脚本、网络请求、权限或 host。
- 当前新增闭合：最终 AI 失败结果保留有限枚举 `failure_stage`；Side Panel 技术详情显示“失败阶段”和固定匿名原因代码，不显示原始响应或候选人 payload；不同候选人的 repair 错误按各自 `validation_errors` 隔离。
- 关键词规则：支持英文逗号、中文逗号、英文/中文分号和换行分隔；去首尾空白、忽略空项、英文不区分大小写、自动去重；默认 `MATCH_ANY_ONE`，另支持 `MATCH_AT_LEAST_TWO` 和 `MATCH_ALL`；至少 2 个规则在关键词不足时显式失败，不静默降级；规则进入输入 fingerprint，筛选配置变化会使旧 volatile AI 结果失效。
- 关键词匹配字段：`expected_position`、`expected_summary`、`advantage_summary`、`skill_tags`、`work_experience`、`education_experience`。禁止使用姓名、头像、原始平台 ID、URL、selector、XPath、Cookie、Token、Storage、控件文字或完整 HTML。
- AI 输入字段：`session_candidate_id`、工作年限、学历、求职状态、期望城市/岗位/薪资、期望摘要、优势简介、技能标签、工作/教育经历、`matched_keywords`、`unmatched_keywords`、缺失字段和截断字段；user payload 另含完整 `target_keywords` 与 `keyword_match_rule`。年龄、姓名、头像、性别、民族、婚育、照片和平台身份信息不进入 payload；payload 由 allowlist serializer 构造，不直接序列化完整 profile。
- 二次脱敏：发送 DeepSeek 前，用当前 display name 精确替换姓名，并将手机号、邮箱、URL、微信、QQ 等联系方式替换为固定 redaction token；隐私校验不通过时整批不发送。
- AI 输出约束：`session_candidate_id` 必须属于当前批次；`decision` 只允许 `RECOMMEND_CONTACT`、`CLEAR_MISMATCH`；reason 必须非空且隐私安全，最多安全截断到 600 字符；不接受 v1、第三类人工复核决策、置信度字段或高中低等级。`reason_tags` 与 `evidence` 为容错展示字段，分别最多 3 个/6 条，tags 每个最多 18 字符、evidence 每条最多 160 字符；缺失、超长、非字符串和自然归纳安全清理或 fallback，敏感内容仍拒绝；未知 ID、核心重复冲突、缺字段和非法枚举进入具体定向 repair 或 fail closed，普通多余字段仅按 allowlist 丢弃。
- Provider 边界：API Key 缺失为 `DEEPSEEK_API_KEY_MISSING` / `AI_PROVIDER_NOT_CONFIGURED`，不发起网络请求；空响应、协议 JSON、截断和结构错误可进入一次 contract repair，repair system prompt 独立且 user payload 只包含匿名固定错误枚举；DeepSeek 鉴权、额度、限流、HTTP 500、超时、网络和隐私失败均 fail closed；失败不会清空已读取的候选人 collection session。
- 缓存语义：同一会话候选人、岗位要求、关键词、命中规则、prompt version、provider id/model 和匿名输入未变化时复用已完成 AI 筛选结果，不重复调用 provider；筛选配置变化使旧 volatile 结果失效；渐进 run 的进度、候选人状态和结果只保存在 background/Side Panel volatile memory，部分候选人失败时保留其他已完成结果，contract diagnostics 只保存匿名计数。
- 字段范围：年龄、工作年限、学历、求职状态、期望城市、期望岗位、期望薪资、优势简介、技能标签、最近公司及岗位摘要、学校及专业摘要；活跃状态不再读取、不展示、不进入列表筛选输入。
- 数据生命周期：候选人字段值和 AI 结果只允许存在于 content response、background volatile memory 和当前 Side Panel；DeepSeek API Key 只允许存在于 `chrome.storage.local` 的 DEVICE 模式或 `chrome.storage.session` 的 SESSION 模式，local/session 均设置为 `TRUSTED_CONTEXTS`，local 优先；Key 不进入 sync、日志、状态响应、报告、文件或 AI payload。岗位要求和目标关键词属于用户配置，可按现有设置规范保存。
- 真实动作边界：本轮不自动点击候选人、不打开详情、不自动滚动、不输入、不刷新、不导航、不打招呼、不申请或下载简历、不发送通知；只有用户明确点击定位按钮时，才允许在当前列表内滚动并短暂高亮匹配卡片。
- 已删除生产路线：详情 DOM 字段读取、paired 详情校准、`dom_structure_diagnostic.v1/v2`、render source probe、图形截图、手动框选、Canvas `toBlob` 分段采集、OCR、旧 popup 和 `screening_protocol.js`。
- 权限：Manifest permissions 为 `tabs`、`storage`、`sidePanel`；host permissions 为 `https://*.zhipin.com/*` 和 `https://api.deepseek.com/*`；不声明 `activeTab`、`cookies`、`debugger`、`downloads`、`scripting`、`webRequest`、`alarms` 或 `<all_urls>`。
- M1/Python 状态：Python M1、SQLite、Dashboard、`ExtensionRunner` 保留为迁移参考和安全回归，不是最终用户运行前置条件。
- 远程状态：`origin` 为用户授权的 GitHub 仓库；本轮不 push、不部署。
- 本轮验证：82 项 `python -m unittest discover -s tests -v`、`python -m compileall boss_automation tests`、两个 Node 入口、11 个扩展 JS `node --check`、2 个 tracked JSON、Manifest/host、生产隐私/禁用 API 扫描、`git diff --check` 和 `git diff --cached --check` 均通过；`python -m boss_automation run --send` 按预期非零并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`；真实 DeepSeek 仍不调用。
- 当前状态标记：`V1_SCREENING_ASSISTANT_UI_CLOSED_OFFLINE`、`ACTIVE_BOSS_LIST_SOURCE_SELECTION_READY_OFFLINE`、`PROGRESSIVE_SINGLE_CANDIDATE_SCREENING_READY_OFFLINE`、`ONE_CANDIDATE_PER_DEEPSEEK_REQUEST`、`MAX_TWO_CONCURRENT_AI_REQUESTS`、`FIRST_RESULT_VISIBLE_BEFORE_RUN_COMPLETION`、`PER_CANDIDATE_REPAIR_ISOLATED`、`OUT_OF_ORDER_RESULTS_ID_SAFE`、`PROGRESS_STATE_VOLATILE_ONLY`、`DEEPSEEK_SINGLETON_REPAIR_READY_OFFLINE`、`DEEPSEEK_REPAIR_THINKING_DISABLED`、`DEEPSEEK_EVIDENCE_VALIDATOR_CONFLICT_FIXED_OFFLINE`、`CORE_AI_FIELDS_STRICT_VALIDATION_RETAINED`、`DISPLAY_FIELDS_TOLERANT_NORMALIZATION_READY`、`LONG_REASON_SAFE_TRUNCATION_READY`、`EVIDENCE_LOCAL_FALLBACK_READY`、`PER_FIELD_REPAIR_ERRORS_READY`、`PER_CANDIDATE_RESULT_ISOLATION_READY`、`GLOBAL_AI_STATS_MODULE_NOT_RESTORED`、`LARGE_AI_STATS_MODULE_NOT_RESTORED`、`STREAMING_JSON_NOT_USED`、`AI_INPUT_SCHEMA_V2_UNCHANGED`、`AI_RESULT_SCHEMA_V3_UNCHANGED`、`ACTIVE_LIST_READER_UNCHANGED`、`ILLUSTRATED_TUTORIAL_UNCHANGED`、`DEEPSEEK_KEY_TUTORIAL_READY_OFFLINE`、`TARGET_KEYWORDS_INCLUDED_IN_AI_PAYLOAD`、`AI_FAILURE_STAGE_AND_CODE_VISIBLE_OFFLINE`、`COMMUNICATION_PAGE_OUT_OF_SCOPE`、`REAL_DEEPSEEK_CALL_NOT_RUN`、`REAL_CHROME_PROGRESSIVE_RETEST_NOT_RUN`、`REAL_DEEPSEEK_PROGRESSIVE_RETEST_NOT_RUN`、`REAL_SELECTOR_FROZEN_FALSE`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。

## 本轮教程状态

- `ILLUSTRATED_DEEPSEEK_KEY_TUTORIAL_READY_OFFLINE`
- `DEEPSEEK_HOME_LINK_UPDATED`
- `TUTORIAL_IMAGES_LOCAL_ONLY`
- `LOGIN_QR_REDACTED`
- `ACCOUNT_DATA_REDACTED`
- `RAW_API_KEY_IMAGE_NOT_COMMITTED`
- `API_KEY_TEXT_FULLY_REDACTED`

## 仍为 UNKNOWN

- 真实 BOSS 列表卡片在所有页面变体下的稳定结构覆盖率。
- M2-A.6/V1 DeepSeek 真实调用尚未由用户重新加载扩展、输入本机 Key 后在真实 Chrome 中复验。
- 真实页面是否提供可用且允许使用的稳定候选人 ID；当前生产读取使用会话级匿名 key。
- M2-B 真实打招呼、回复识别、简历申请和平台状态 selector。
- 第一版通知渠道选择飞书还是企业微信。

## 下一步唯一真实验收

重新加载扩展 -> 刷新 BOSS“推荐”或“最新”列表 -> 不打开候选人详情 -> 点击“读取/追加”确认当前活动列表累计仍正常且来源类型正确 -> 在 Side Panel 输入 DeepSeek API Key，先验证默认“本设备”保存方式并重新打开/重启浏览器后状态仍为已配置，再按需切换“本次会话” -> 填写岗位要求、目标关键词和命中规则 -> 点击“AI 筛选” -> 确认四组分组、v3 理由标签、单候选人导航、双栏字段、候选人卡内 AI 信息和技术失败显示正确；点击“获取 API Key 教程”确认本地教程在新标签页打开；不得点击候选人、不得打招呼、不得申请简历。
