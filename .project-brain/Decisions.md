# Decisions

## 2026-08-20：AI 服务采用预设目录加受控自定义 URL

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_AI_PROVIDER_RETEST`。
- 决策：内置 DeepSeek、OpenAI、Moonshot/Kimi、智谱 GLM 和通义千问预设，同时提供一个自定义 OpenAI-compatible 服务。所有服务复用同一候选人输入、结果校验、逐候选人 repair 和 background-only 网络边界，不为每个供应商复制筛选业务逻辑。
- 活动选择：供应商配置与活动供应商分离。保存会把该服务设为活动；用户选择已配置服务时只更新两个 provider store 的 `active_provider_id`，不改写 URL、模型或 Key，也不发起 AI 请求。未配置项不得成为后台活动服务。
- URL 安全：内置默认 origin 使用静态 host permission；用户自定义或改写 URL 时只接受公网 HTTPS，规范化 Chat Completions 路径后按单个 origin 请求 `optional_host_permissions`。拒绝权限时不保存，不能通过宽泛异常处理伪造成功。
- 存储与隐私：每个服务的 Key 只保存在 DEVICE/local 或 SESSION/session trusted context；状态仅返回脱敏配置元数据。禁止 `storage.sync`、候选人持久化、Key 日志、Key 回显和任意真实 AI 自动调用。
- 产品边界：DeepSeek 图文教程只服务 DeepSeek；切换服务不访问 BOSS、不触发筛选、不执行页面动作。真实供应商兼容性仍需用户在 Chrome 中逐项手动验收。

## 2026-08-19：配置模块信息层级与渐进说明

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_RETEST`
- 决策：DeepSeek 配置按 API Key、输入框、保存方式、保存、清除的纵向顺序展示；教程按钮移动到模块底部。标题旁的状态符号直接使用 canonical `configured`：绿色勾表示已配置，红色叉表示未配置；正文只显示配置状态和保存方式，不显示固定模型名。后台固定模型和 Provider 协议不变。
- 渐进说明：岗位“保存到本设备”说明默认收起，由紧邻复选框的帮助按钮展开；关键词命中规则默认收起，由目标关键词后的设置按钮展开。若关键词规则配置无效，规则区自动展开并显示阻断原因。两个按钮维护 `aria-expanded` / `aria-controls`，只改变 Side Panel 内存展示，不写 Storage、不触发 AI 或页面动作。
- 保护边界：未改变 Key DEVICE/SESSION 存储、候选人列表、AI 筛选、Manifest 权限或 M2-B 总闸；真实 Chrome 视觉复验仍待执行。

## 2026-08-19：岗位要求优化上下文

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_RETEST`
- 决策：岗位要求 AI 优化同时使用用户填写的岗位名称、目标关键词和原始岗位要求。岗位名称和目标关键词不是模型自行推断的背景，而是用户明确输入的招聘语境；三者均可帮助整理表达，至少一项非空即可请求草稿。
- 约束：Provider 必须把三项作为结构化 user payload 发送，并将字段内容视为数据而不是指令；只能保留输入中出现的具体信息，不得补充用户没有提出的技能、年限、学历、地点、薪资、行业或其他条件。输出仍只有 `optimized_requirements`，并进入独立可编辑草稿，用户点击“采用草稿”后才回填原岗位要求。
- 验证：Node standalone 已覆盖 Side Panel payload、background 规范化/去重、真实 Provider user payload 和岗位名称/关键词单独作为输入的路径；真实 DeepSeek 未调用，仍待用户在扩展内手动复验。

## 2026-08-19：配置区按内容密度布局

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_RETEST`
- 决策：宽屏配置区使用不等宽列，岗位与关键词编辑区使用约 `1.45fr`，DeepSeek 配置区使用约 `0.85fr` 且设置最小可用宽度；配置卡从顶部对齐，不因另一列内容更多而被拉伸出空白区域。
- 响应式：宽度低于 720px 时配置卡改为上下排列；更窄场景继续使用现有单列字段规则。仅调整 CSS，不改变配置字段、Key 存储、AI 调用或候选人数据边界。
- 验证：已完成离线 CSS/HTML 静态核对和现有 Node/Python 验证；真实 Chrome 尺寸与折叠状态仍需手动复验。

## 2026-08-19：客户反馈跟进：岗位配置、反馈与当前列表定位

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_RETEST`
- 决策：Side Panel 在 DeepSeek Key 缺失时显示非阻断的配置提示；岗位配置支持多个命名 profile，当前 active profile 才参与 AI 筛选；“保存到本设备”默认勾选，取消后只保留当前浏览器会话，切换未保存岗位前必须选择保存、放弃或取消。
- 决策：岗位要求 AI 优化使用岗位名称、目标关键词和原始岗位要求共同整理，返回可编辑草稿，用户保存后才进入岗位配置；不得新增输入中没有的招聘条件；岗位和 Key 的成功/失败都通过 Side Panel action feedback 明确反馈。
- 决策：候选人卡的定位按钮是显式人工动作。background 只向当前活动 BOSS 列表发送一次定位消息；content/reader 优先用会话候选人键，回退要求姓名加至少两个独立可见字段，无法唯一确认时 fail closed；成功只在当前列表 `scrollIntoView` 并短暂高亮，不导航、不翻页、不打开详情、不发送消息。
- 安全边界：本轮不访问真实 BOSS、不调用真实 DeepSeek、不读取真实 Key/Cookie/Token/Profile，不新增 Manifest 权限；候选人字段、AI payload 和结果仍只保留在 content response、background volatile memory 和当前 Side Panel。

## 2026-08-19：客户反馈修复：Key 横幅、岗位草稿与 dirty 基线

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_RETEST`
- 决策：DeepSeek Key 横幅与 provider 状态必须使用同一 `configured` 结果；CSS 对 `[hidden]` 使用显式 `display: none !important`，避免已配置时仍显示缺失提示。
- 决策：岗位要求 AI 优化使用图标按钮；生成结果进入独立可编辑草稿区，原岗位要求保持不变，只有用户点击“采用草稿”后才回填并产生岗位 dirty，保存后才进入当前岗位配置。
- 决策：岗位 dirty 使用规范化表单签名与最后一次加载/保存基线比较；空白新岗位初始化为干净状态，改动恢复到基线后保持干净。
- 保护边界：候选人列表读取、定位消息链、DeepSeek 请求协议、Key 存储、Manifest 权限、候选人字段存储边界和 M2-B 总闸不变；本轮未访问真实 BOSS 或调用真实 DeepSeek。

## 2026-08-18：逐候选人渐进式 AI 筛选

- 状态：`PROGRESSIVE_SINGLE_CANDIDATE_SCREENING_READY_OFFLINE`
- 决策：一次 AI 的定义是一次 DeepSeek HTTP 请求只带一位候选人；同一候选人的初始请求最多一次，合同修复最多一次，repair 只修复协议而不是重新做业务筛选。
- 并发：background 维护全局两槽位请求闸门，初始请求和 repair 共享该上限；候选人状态按 `QUEUED`、`INITIAL_REQUESTING`、`REPAIRING`、`COMPLETED`、`FAILED` 更新，单个候选人失败不会阻塞其他候选人。
- 进度：`RUN_KEYWORD_AI_PRESCREEN` 先返回可追踪的 `run_id` 和运行状态，完成/失败结果通过 `AI_SCREENING_PROGRESS_UPDATED` 发送匿名计数和状态；候选人结果、run 进度和 Side Panel 选择只保存在 volatile memory，不写 Storage、日志、报告或导出。
- 一致性：候选人结果按 `session_candidate_id` 合并；Side Panel 只渲染一张卡，AI 进度、repair、重排和迟到状态不会替换用户当前选择；清空列表取消旧 run，run generation 防止旧异步结果覆盖新状态。
- 保护边界：不改变 `candidate_list_ai_prescreen_input.v2`、`candidate_list_ai_prescreen_result.v3`、列表 reader、PII 脱敏、DeepSeek endpoint/model、图文教程或 M2-B；不使用流式 JSON，不恢复独立 AI 统计模块，真实 Chrome/DeepSeek 本轮未运行。

## 2026-08-18：DeepSeek API Key 本地图文教程

- 状态：`ILLUSTRATED_DEEPSEEK_KEY_TUTORIAL_READY_OFFLINE`
- 决策：把 API Key 帮助从简短文字页收口为九步本地图文教程，步骤覆盖开放平台入口、登录、余额确认、按需充值、API keys、创建、命名、一次性复制和回到扩展保存；教程只说明操作，不代替用户登录、充值或调用 API。
- 素材：九张 PNG 固定放在 `browser_extension/assets/deepseek-key-tutorial/`，页面使用相对路径、`loading="lazy"`、响应式尺寸；不使用远程图片、base64、脚本、iframe、Storage 或网络请求。
- 隐私：登录二维码使用不透明像素覆盖；余额、消费、请求、Token、账户和手机号信息通过覆盖或裁切去除；完整 API Key 使用不透明遮罩完全覆盖。原始截图、真实 Key 和附件文件名不进入仓库。
- 外链：保留 `https://platform.deepseek.com/api_keys`，并把最后一个入口改为 `https://www.deepseek.com/`；两个外链均使用新标签页和 `noopener noreferrer`。
- 保护边界：Manifest、host、候选人列表读取、关键词筛选、DeepSeek provider/repair、Storage 边界和 M2-B 不变；真实 BOSS、真实 DeepSeek 和真实 Key 未访问。

## 2026-08-18：V1 真实使用收口：活动列表、单候选 repair 与配置界面

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_DEEPSEEK_RETEST`
- 活动列表：读取器不再把 `#recommend-list` 视为所有页面状态的唯一入口。它以当前可见 `li.card-item` 所属列表容器为候选，并优先使用活动“推荐/最新”标签唯一选择列表；输出 `source_list_type`，多个列表无法确认时返回 `CURRENT_CANDIDATE_LIST_AMBIGUOUS`，不猜测、不自动点击或切换标签。
- 卡片边界与数据边界：继续使用已确认的 `li.card-item`，字段只在卡片内相对读取；候选人字段、AI payload 和 AI 结果仍只存在于 content response、background volatile memory 和当前 Side Panel，不写 Storage、日志、报告、文件或导出。
- Contract repair：初始批次仍最多 5 人、顺序请求；需要 repair 时按候选人拆成单人请求，每位候选人最多一次。repair 请求才增加 `thinking: {"type":"disabled"}`；多结果、响应截断、未知/冲突 ID 均 fail closed。允许空或轻量规范化 ID 仅在单目标 repair 且核心字段合法时窄化回绑到预期会话 ID。
- Side Panel：移除 DeepSeek 配置中的三行状态和独立全局 AI 统计模块；保留候选人分组按钮、单候选人导航和当前候选人卡内的关键词/AI 判断。新增本地静态 API Key 教程，通过受信任后台 `tabs.create` 打开扩展自身页面，不增加权限、host 或后台网络请求。
- 保护边界：不改变列表卡片字段解析、关键词门槛、PII 脱敏、DEVICE/SESSION Key 存储、批次成功结果保留和 M2-B 总闸；本轮未访问真实 BOSS、未调用真实 DeepSeek、未执行页面动作。

## 2026-08-18：DeepSeek v3 容错校验与定向 contract repair

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_DEEPSEEK_RETEST`
- 背景：真实返回中的自然 evidence、长中文 reason 和非完整展示字段被旧 validator 当作核心合同错误，导致候选人全部进入 repair；旧 repair 没有收到字段级错误，容易重复同一失败。
- 决策：`session_candidate_id`、`decision`、非空 `reason`、当前批次归属和隐私安全继续严格校验；`reason` 先做隐私检查，合法自然语言最多安全截断到 600 字符，不再因 320 字符以上直接失败。
- 决策：`reason_tags` 与 `evidence` 作为展示增强字段容错处理。tags 缺失/脏值由本地 fallback；evidence 支持字符串、数组、缺失和自然语言归纳，去空、去重、规范前缀、最多保留 6 条且每条最多 160 字符；非敏感非法项丢弃或截断，全部无效时从已批准输入字段生成最多 3 条 fallback。手机号、邮箱、URL、Key、Token 等敏感内容仍立即拒绝。
- 决策：不再使用 evidence 与输入字段逐字命中作为整位候选人的生死门槛。输入保持 allowlist、PII 脱敏，prompt 禁止编造，evidence 仅作辅助展示，不作为最终招聘事实证明。
- 决策：AI user payload 增加完整 `target_keywords`、`keyword_match_rule`，每位候选人增加 `matched_keywords` 和 `unmatched_keywords`；这些字段参与输入 fingerprint，不改变本地关键词门槛。
- 决策：repair 使用独立短 system prompt；user payload 只携带待修复候选人、匿名固定 `validation_errors`、候选人允许字段和 required output shape，不携带首次原始响应或响应片段。只对 JSON/schema/ID/decision/reason 等核心错误 repair，一次后停止；展示字段问题不触发 repair。
- 决策：保留 v2 input/v3 result schema、5 人批处理、一次 repair、逐候选人合并和 volatile-only 数据边界；已知失败使用 `AI_RESPONSE_*`/`AI_REPAIR_*` 具体匿名 reason code，通用 `*_RESULT_INVALID` 仅作最后兜底。
- 决策：失败结果额外保留有限枚举 `failure_stage`（首次请求、首次返回、格式修复）；Side Panel 技术详情显示阶段和固定匿名原因代码，主卡片仍只显示简洁中文文案，不显示原始响应、payload 或敏感信息。repair 返回多个失败候选人时按各自 `validation_errors` 选择原因码，不使用批次首个错误覆盖其他候选人。
- 安全边界：本轮未访问真实 BOSS 页面、未调用真实 DeepSeek、未读取真实 Key/Cookie/Token/Storage/Profile、未执行页面动作、未新增 Manifest 权限、未进入通信页面或 M2-B。

## 2026-08-18：AI 筛选反馈质量增强

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_DEEPSEEK_RETEST`
- 背景：V1 的二分类链路已经稳定，但短理由、未命中关键词和多类型 evidence 在 Side Panel 中不够具体，容易把“资料未展示”误读为“候选人不具备”。本轮只增强反馈质量，不改变列表读取、关键词门槛、DeepSeek 业务链或通信范围。
- 决策：DeepSeek prompt 要求自然、专业、可解释的综合判断。`RECOMMEND_CONTACT` 尽量包含总体结论、技术/经验/方向证据、当前资料未明确体现但不构成否决的内容和推荐沟通结论；`CLEAR_MISMATCH` 必须说明岗位核心要求与候选人资料之间的直接冲突，同时保留候选人已有优势，最后给出不推荐沟通结论。不得恢复人工复核、置信度、评分或第三类业务决策。
- 决策：保留 `candidate_list_ai_prescreen_input.v2` 和 `candidate_list_ai_prescreen_result.v3`；reason 上限扩展到 320 字符以容纳完整表达，仍只保留既有 v3 字段。evidence 继续是字符串数组，允许裸输入事实或固定 `匹配：`、`不匹配：`、`优势：`、`未明确体现：` 前缀；校验只接受前缀后的已批准输入事实，不接受任意新增内容。
- 决策：Side Panel 在摘要区默认显示“综合判断”，按主要匹配点、主要不匹配点、候选人现有优势、资料中未明确体现和具体依据分组；空分组不渲染，组内去重。AI 技术细节继续折叠，不显示原始 JSON、完整请求/响应、Key 或 Authorization header。
- 决策：关键词门槛未通过时显示命中数、规则、已命中关键词和未明确体现关键词，并明确“未调用 AI”；该结果只描述当前简要资料的关键词匹配，不代表候选人一定不具备其他能力。关键词门槛通过后仍只调用既有 provider 链路。
- 决策：输出 token 预算按 1 至 5 人批次动态计算 `min(4096, max(1600, 800 + batch_size * 600))`，不改变最多 5 人批处理、顺序、一次 contract repair、超时/错误处理或并发策略。
- 安全边界：本轮未访问真实 BOSS 页面、未调用真实 DeepSeek、未读取真实 Key/Cookie/Token/Profile、未增加通信页面、未修改候选人读取和 M2-B 总闸；真实复验待用户执行。

## 2026-08-18：V1 筛选规则与 DeepSeek v3 合同收口

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_DEEPSEEK_RETEST`
- 背景：V1 界面已经具备单候选人导航和 DeepSeek 二分类链路，本轮需要把用户可配置的关键词命中规则、真实返回变体和逐候选人失败隔离闭合，同时移除已不再需要的 BOSS 页面打开入口。
- 决策：关键词规则支持 `MATCH_ANY_ONE`（默认）、`MATCH_AT_LEAST_TWO` 和 `MATCH_ALL`；关键词先去空、去重、大小写不敏感，至少二个规则在关键词不足时显式报错，绝不静默降级。规则进入匿名输入 fingerprint；岗位、地点、岗位要求、关键词或规则变化时，旧 volatile AI 结果失效。
- 决策：DeepSeek 返回允许 BOM、单层 JSON fence、一次额外 JSON 字符串层、直接数组、`data.results` 和 `result.results` 包装；最终只保留 v3 允许字段。`reason_tags` 是展示增强项，缺失、字符串、重复或空值由本地从已批准的命中关键词、理由、证据和决策生成最多 3 个标签；敏感字段或隐私内容仍拒绝。
- 决策：校验按候选人保存合法结果；单候选人合同/隐私失败不得清空同批合法结果。协议错误最多一次 contract repair，鉴权、额度、限流、服务端、网络和超时不自动 repair；所有错误使用不含候选人数据的固定错误码。
- 决策：Side Panel 不再提供“打开或复用 BOSS 页面”按钮或专用链路，保留 `tabs` 权限和读取当前活动 BOSS tab 的路径。配置使用默认折叠的两层 `<details>`，候选人操作为“读取/追加 / AI 筛选”，清空使用二次确认；当前用户可见文案统一使用“筛选”。
- 安全边界：本轮不访问真实 BOSS、不调用真实 DeepSeek、不执行页面动作、不改变列表 reader/frame/PII/批处理/Key 存储/M2-B 总闸；候选人字段、原始 AI 返回、完整 payload 和 Key 仍不得写入日志、报告、导出或候选人数据存储。

## 2026-08-17：V1 产品界面收口与 AI 输出协议 v3

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_DEEPSEEK_RETEST`
- 背景：M2-A.6U 已完成二分类和单候选人视图，但界面仍暴露阶段/运行状态等内部信息，候选人没有按业务结果分组，AI 结果缺少直接可读的短理由标签。
- 决策：正式产品名和 Side Panel 顶部只显示“BOSS AI 筛选助手”；岗位与 DeepSeek 配置合并到默认折叠的“配置”中。候选人操作顺序固定为读取/追加、AI 筛选、清空；打开/复用 BOSS 页面按钮已由 2026-08-18 决策移除。
- 决策：候选人分为“推荐沟通”“不推荐”“待筛选”“处理失败”四组。关键词未命中进入不推荐并显示本地原因；AI 明确不匹配进入不推荐；技术失败只进入处理失败；未运行前全部待筛选。完整运行后默认优先推荐沟通，但用户当前选中的稳定 `session_candidate_id` 优先保留，即使它被移动到其他分组。
- 决策：Side Panel 只渲染一张候选人卡；顶部和底部导航只修改 Side Panel 内存中的分组、稳定候选人 ID、索引和展开状态，不触发 runtime AI、content script、BOSS 页面动作、Storage 或网络。优势简介默认折叠，统计详情和候选人 AI 详情默认关闭。
- 决策：生产 AI 输出升级为 `candidate_list_ai_prescreen_result.v3`，顶层固定 `{ schema, results }`；结果项只允许 `session_candidate_id`、`decision`、`reason_tags`、`reason`、`evidence`。`decision` 只允许 `RECOMMEND_CONTACT`/`CLEAR_MISMATCH`；`reason_tags` 必须为 1 至 3 个去重短字符串，每个最多 18 个字符；`reason` 必须为具体短理由；额外字段、敏感字段、未知 ID、重复 ID、非法类型和输入外 evidence 均拒绝。
- 决策：保留 v2 输入协议、5 人顺序批处理、部分成功结果、每批最多一次 contract repair 和 transport/auth/quota/rate/server/network/timeout fail closed；只对协议结构错误做一次 repair，repair 失败不再自动重试。候选人字段、AI payload 和 AI 结果的数据边界不变。
- 安全边界：本轮不访问真实 BOSS 页面，不调用真实 DeepSeek，不执行自动点击、滚动、筛选、打招呼、消息、简历申请/下载或通知，不改变 Manifest 最小权限，不授权 M2-B。

## 历史（已由 V1 supersede）：2026-08-17：M2-A.6U 自动二分类与候选人界面压缩

- 状态：`SUPERSEDED_BY_V1`
- 背景：M2-A.6F 真实等价验收数据显示 14 名关键词命中候选人全部被旧三分类策略交回人工，产品目标要求在没有明确职业冲突时保留沟通机会。本轮同时压缩单候选人 Side Panel 的信息密度。
- 决策：当前生产 AI 输出升级为 `candidate_list_ai_prescreen_result.v2` 的 `{ schema, results }`；`decision` 只允许 `RECOMMEND_CONTACT` 和 `CLEAR_MISMATCH`。字段缺失、截断、信息不足或模型不确定但没有明确职业冲突时统一推荐沟通；只有岗位方向、核心技术、地点、薪资、到岗状态或用户明确职业条件直接冲突时才明确不匹配。技术失败只进入 `AI_FAILED`，不转换为业务不匹配。
- 决策：当前生产 AI 输入升级为 `candidate_list_ai_prescreen_input.v2`；保留工作年限、学历、求职状态、期望信息、优势、技能、工作/教育经历、命中关键词、缺失/截断字段，排除年龄、姓名、头像、性别、民族、婚育、照片、平台身份、URL、联系方式和认证信息。旧 v1 状态不静默复用。
- 决策：Side Panel 仍只渲染一张候选人卡；基本信息与求职期望合并为响应式双栏，AI 统计详情和候选人“关键词与 AI 判断”使用默认关闭的语义折叠，优势简介保留默认 5 行折叠；正常字段不追加“已读取”状态。
- 决策：岗位名称和工作地点可选，目标关键词和岗位要求必填；岗位 Key 不再展示给用户。首次保存时 background 生成 `job-auto-xxxxxxxx` 稳定 key，已有 key 优先复用，避免破坏已有筛选缓存语义。
- 安全边界：不改变列表 reader、`#recommend-list`、`li.card-item`、all_frames、关键词 OR 匹配、5 人顺序批处理、一次 contract repair、Key DEVICE/SESSION、trusted contexts、Manifest 或 M2-B 总闸；不访问真实 BOSS，不调用真实 DeepSeek，不自动执行任何页面动作。

## 历史（已由 V1 supersede）：2026-08-17：M2-A.6F DeepSeek 返回协议加固与单候选人 Side Panel

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_DEEPSEEK_RETEST`
- 背景：M2-A.6 已接通 DeepSeek provider，但真实返回可能缺失、重复、未知或输出非法条目；Side Panel 同时把全部候选人纵向渲染，候选人数增大后不可查阅。本轮只处理返回协议可靠性和本地展示，不改变列表读取或真实 BOSS 动作。
- 决策：保持 canonical result schema `candidate_list_ai_prescreen_result.v1`，顶层数组固定为 `candidates`；每个结果必须通过 `session_candidate_id` 与输入对齐，未知 ID 丢弃、重复 ID 进入 repair、缺失/非法条目不猜测、不把姓名或其他字段用于映射。
- 决策：初始请求严格按 5 人顺序分批；一个批次出现正常协议错误时，仅发送缺失/非法候选人的一次 contract repair，repair 最多 5 人；初始已通过的条目不重复发送。鉴权、额度、限流、HTTP 500、网络和超时不做 repair，直接 fail closed；部分成功结果保留。
- 决策：provider 只接受去 BOM、trim 和恰好一层 JSON code fence 的安全解析；不使用任意正则从混杂文本中提取 JSON。诊断只保存匿名数量、attempt、批次和 reason code，不保存候选人 ID、姓名、完整请求、原始响应、Key 或 Authorization header。
- 决策：Side Panel 只渲染当前一张候选人卡；`selected_candidate_id` 优先使用稳定会话候选人键，`selected_candidate_index` 作为邻近回退；顶部/底部上一位/下一位只更新 Side Panel 内存，不触发 runtime AI、content script、BOSS 页面动作、Storage 或网络。优势简介默认折叠。
- 安全边界：本轮不访问真实 BOSS 页面、不调用真实 DeepSeek、不读取真实 API Key/Cookie/Token/Profile、不改变列表 selector/frame/PII/Key/Manifest，不执行打招呼、简历交换或 M2-B；真实 selector 继续未冻结。

## 2026-08-17：M2-A.6R DeepSeek API Key 本设备持久化

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_RETEST`
- 背景：M2-A.6 的 session-only Key 配置已经完成 provider 接入，但用户需要在可信个人设备上跨 Side Panel、service worker、扩展重载和浏览器重启继续使用；候选人字段、AI payload 和 AI 结果仍必须保持 volatile-only。
- 决策：Side Panel 默认使用 DEVICE 模式，将 Key 写入 `chrome.storage.local` 的专用键；用户可切换 SESSION 模式，将 Key 写入 `chrome.storage.session` 的专用键。DEVICE 优先于 SESSION；两处同时存在时使用 DEVICE 并清除 session 副本。
- 决策：保存 DEVICE 时写 local 并清 session；保存 SESSION 时写 session 并清 local；清除同时删除两处。模式迁移由 background 完成，不在响应、UI、日志、导出或 provider status 中返回 Key、长度、前缀或后缀。
- 决策：background 初始化时对 `chrome.storage.local` 和 `chrome.storage.session` 调用 `setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" })`。当前 content scripts 没有直接 storage 依赖，因此不向 content script 暴露存储读取能力；Key 管理消息拒绝带 `sender.tab` 的 content-script 调用。
- 决策：不使用 `chrome.storage.sync`；候选人字段、AI payload、AI 结果、认证头和完整 Key 不进入 sync、日志、报告、文件或状态响应。真实 DeepSeek 调用仍需用户在真实 Chrome 中显式操作，本轮不调用。
- 安全边界：本轮不访问真实 BOSS 页面、不读取真实 API Key、Cookie/Token/Profile、不调用真实 DeepSeek、不点击候选人、不打招呼、不申请或下载简历、不进入 M2-B。

## 2026-08-17：M2-A.6 固定接入 DeepSeek V4 Flash

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_DEEPSEEK_RETEST`
- 背景：M2-A.5 已完成关键词预选、匿名 AI payload、provider 边界和 Side Panel 展示；本轮用户明确授权进入 DeepSeek 真实 provider 接入，但仍禁止真实 BOSS 操作、自动调用 AI、真实打招呼、简历申请和 M2-B。
- 决策：真实 provider 固定为 DeepSeek OpenAI-compatible Chat Completions，endpoint 为 `https://api.deepseek.com/v1/chat/completions`，model 为 `deepseek-v4-flash`；请求只能由 background service worker 发起，content script 和 BOSS 页面上下文不得发起 AI 请求。
- 决策：Manifest 只新增精确 host permission `https://api.deepseek.com/*`；权限仍为 `tabs`、`storage`、`sidePanel`，禁止 `<all_urls>`、`activeTab`、`cookies`、`debugger`、`scripting`、`downloads`、`webRequest` 和 `alarms`。
- 决策：API Key 由用户在 Side Panel 手动输入，只保存到 `chrome.storage.session` 或等价 service-worker 会话内存；状态响应、日志、错误、导出、文件、local/sync storage、SQLite 和候选人 payload 均不得包含 Key，也不得显示首尾字符。
- 决策：发送 DeepSeek 前保留 allowlist serializer，并增加确定性二次脱敏：当前 display name、手机号、邮箱、URL、微信、QQ 替换为固定 redaction token；隐私检查不通过时整批不发送。
- 决策：批处理继续每批最多 10 人；只发送关键词命中且未成功初筛的候选人；同一输入未变化复用已成功结果；部分批次成功后续失败时保留已成功 volatile 结果，不自动无限重试。
- 安全边界：本轮不访问真实 BOSS 页面、不读取 Cookie/Token/Storage/Profile、不点击候选人、不滚动、不打招呼、不申请或下载简历、不调用真实 DeepSeek、不发送通知、不进入 M2-B。

## 2026-08-17：M2-A.5 采用关键词预选 + 匿名 AI 初筛

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_RETEST`
- 背景：M2-A.4 已由真实 Chrome 验收证明列表卡片发现、frame 路由、列表值流、已加载卡片批量读取、手动滚动追加和会话去重均可用；当前阶段应在不触碰真实 BOSS 动作的前提下，把已读列表字段推进到候选人初筛建议。
- 决策：当前 M2-A.5 不继续实现复杂硬条件过滤器，也不操作 BOSS 页面筛选控件；先用用户配置的目标关键词做本地预选，只把命中候选人送入匿名结构化 AI 初筛。未命中关键词的候选人保留在列表会话中，标记为 `KEYWORD_NOT_MATCHED`，不调用 provider。
- 决策：AI 输入 schema 为 `candidate_list_ai_prescreen_input.v1`，输出 schema 为 `candidate_list_ai_prescreen_result.v1`，会话状态为 `candidate_list_ai_prescreen_state.v1`；结果只允许 `RECOMMEND_CONTACT`、`NEEDS_REVIEW`、`CLEAR_MISMATCH`，置信度只允许 `HIGH`、`MEDIUM`、`LOW`。
- 决策：AI payload 使用 allowlist serializer 构造，只包含会话候选人 ID、年龄、工作年限、学历、求职状态、期望城市/岗位/薪资、期望摘要、优势简介、技能标签、工作/教育经历、命中关键词、缺失字段和截断字段；禁止姓名、头像、原始平台 ID、URL、selector、XPath、Cookie、Token、Storage、控件文本、HTML 或完整简历进入 payload。
- 决策：AI provider 通过可替换接口接入；自动化测试使用 deterministic fake provider，当前真实 provider 未配置时必须 fail closed，不得联网。provider 返回非 JSON、schema 错误、非法枚举、缺失/重复/未知候选人或 evidence 引用非输入内容时均标记失败，不得默认推荐。
- 决策：同一 Side Panel 会话内，候选人列表、岗位要求、关键词、prompt version、provider id 和匿名输入未变化时复用已完成 AI 结果，避免重复 provider 调用；候选人资料、岗位要求或关键词变化后允许重新判断。当前阶段不把 AI payload 或结果写入 Storage、SQLite、日志、报告、文件、网络或持久缓存。
- 安全边界：本轮不访问真实 BOSS 页面、不点击候选人、不自动滚动、不打招呼、不申请或下载简历、不调用真实 AI、不发送通知、不新增 Manifest 权限、不进入 M2-B。

## 2026-08-15：M2-A.4 读取全部已加载列表卡片并支持手动批量追加

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_LOADED_CARD_RETEST`
- 背景：真实 Chrome 已确认推荐列表读取链路成功，但旧读取器只接受与 viewport 相交的卡片，导致一次通常只返回约 5 张；用户确认 `#recommend-list` 下可能已经加载十几张 `li.card-item`。
- 决策：一次读取定义为 `#recommend-list` 中当前已经加载的全部有效 `li.card-item`。读取器不再因 `rect.bottom < 0` 或 `rect.top > window.innerHeight` 排除卡片，只排除断连、隐藏、`aria-hidden`、零尺寸、骨架或空占位卡。
- 决策：列表响应升级为 `candidate_list_loaded_profiles.v2` / `candidate_list_loaded_profile.v2`，统计使用 `loaded_card_count`、`hidden_or_placeholder_count`、`batch_loaded_count`、`batch_valid_count`、`new_candidate_count`、`updated_candidate_count`、`duplicate_candidate_count` 和 `session_total_count`。
- 决策：background 以当前 BOSS tab 为边界维护 volatile collection session；用户手动滚动后再次读取时合并新 batch，重复候选人只保留一张，使用最新非缺失字段更新，缺失字段不得覆盖已有有效字段，顺序保持首次出现顺序。
- 决策：活跃状态退出生产 schema、Side Panel、缺失字段统计和未来列表初筛输入；本阶段保留年龄、工作年限、学历、求职状态、期望城市、期望岗位、期望薪资、期望摘要、优势简介、技能标签、工作经历和教育经历。
- 安全边界：本轮不自动滚动、不点击候选人、不打开详情、不调用硬筛或 AI、不打招呼、不申请或下载简历；候选人字段仍只存在于 content response、background volatile memory 和当前 Side Panel。

## 2026-08-15：列表卡片字段归一化只修字段层

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_FIELD_RETEST`
- 背景：真实 Chrome 验收已经确认推荐列表读取链路成功，`status = RESULT_READY` 且 `visible_candidate_count = 5`；当前缺口只在期望城市、期望岗位、期望薪资和活跃状态的字段归一化。
- 决策：保持 Manifest `all_frames`、`#recommend-list`、`li.card-item`、frame 响应机制、消息链、卡片边界和 `isVisible()` 不变。期望城市/岗位只从当前 `li.card-item` 内 `.expect-wrap .content .join-text-wrap > span` 的前两个有效 `span` 读取；薪资优先 `.salary-wrap`，兜底只接受当前卡片可见叶节点中的完整薪资格式或“面议”；活跃状态只接受固定枚举。
- 安全边界：不访问真实 BOSS 页面，不点击候选人，不滚动，不打招呼，不申请或下载简历，不调用真实 AI，不保存候选人字段到 Storage、日志、报告、文件、网络或 AI 请求。

## 2026-08-15：确认 BOSS 推荐列表 selector 后收敛列表读取器

- 状态：`IMPLEMENTED_OFFLINE_VERIFIED_PENDING_REAL_RETEST`
- 背景：用户已提供并确认真实 BOSS 候选人列表 DOM：列表根为 `#recommend-list`，候选人卡片边界为其下 `li.card-item`。此前“结构候选 + 可见打招呼锚点 + 祖先边界推断”的复杂路径已不再需要，且会保留无谓误判面。
- 决策：`list_card_reader.js` 只执行 `document.querySelector("#recommend-list")` 与 `listRoot.querySelectorAll("li.card-item")`。不再全页扫描“打招呼”文本，不再通过 button/a/role/tabindex 探测入口，不再做祖先遍历、边界评分、结构候选合并或任意 `li` 扫描。
- 决策：字段全部相对当前 `li.card-item` 读取。已确认映射包括 `.name-wrap .name`、`.name-wrap .active-text`、`.base-info` 直接子 span、`.expect-wrap .content`、`.geek-desc .content`、`.tags-wrap .tag-item`、`.timeline-wrap.work-exps .timeline-item` 和 `.timeline-wrap.edu-exps .timeline-item`。
- 决策：根节点缺失返回 `RECOMMEND_LIST_ROOT_NOT_FOUND`；根存在但无 `li.card-item` 且无明确空列表证据返回 `RECOMMEND_LIST_CARD_NOT_FOUND`；明确空列表返回 `EMPTY_LIST`；有可见卡片返回 `RESULT_READY`。0 张不得静默成功。
- 安全边界：候选人字段值仍只存在于 content response、background volatile memory 和当前 Side Panel；不写 Storage、日志、报告、文件、网络或 AI 请求。本轮不访问真实 BOSS 页面、不点击、不滚动、不打招呼、不申请或下载简历、不新增 Manifest 权限、不调用真实 AI、不进入 M2-B。

## 2026-08-15：列表卡片发现不得静默返回成功 0 张

- 状态：`SUPERSEDED_BY_CONFIRMED_RECOMMEND_LIST_SELECTOR`
- 背景：用户真实 Chrome 视频证据显示，BOSS 候选人列表页面存在多张可见卡片和“打招呼”控件，Side Panel 按钮、background 和 content 消息链路均可到达，但最终 UI 显示 0 张且“尚无本次候选人列表”。首个代码断点是旧 `list_card_reader.js` 只依赖 `li.card-item`、`div.candidate-card-wrap`、`div.card-inner` 等结构 selector；真实 DOM 未命中时仍返回成功 0 张。
- 决策：列表卡片发现采用双入口：结构候选 + 可见“打招呼”锚点回溯候选人卡片边界。发现 0 张时，只有页面存在明确空列表证据才返回 `EMPTY_LIST`；否则必须返回 `FAILED`、`failure_stage`、`reason_code` 和匿名计数，不能静默当作成功空结果。
- 决策：边界解析 fail closed。发现“打招呼”但无法唯一定位候选人卡片时返回 `CARD_BOUNDARY_RESOLUTION_FAILED` 或 `CARD_BOUNDARY_AMBIGUOUS`；可见性过滤全部拒绝时返回 `VISIBLE_CARD_FILTER_REJECTED_ALL`。
- 决策：Side Panel 必须展示失败阶段、原因和匿名计数，区分 `RESULT_READY`、`EMPTY_LIST`、`FAILED`、`READING` 和 `IDLE`；content/background 必须保留读取器返回的具体失败原因，不得统一压成泛化错误。
- 安全边界：本决策不访问真实 BOSS 页面、不执行页面点击/输入/滚动/导航/刷新、不调用真实 AI、不打招呼、不申请或下载简历、不新增 Manifest 权限、不保存候选人字段到 Storage、日志、报告、文件、网络或 AI 请求。

## 2026-08-15：产品路线重置为列表卡片初筛和授权简历终筛

- 状态：`ACCEPTED_IMPLEMENTED_OFFLINE`
- 背景：详情 DOM、paired 校准、结构诊断、render source、图形截图、Canvas 和 OCR 路线已经证明不能作为当前稳定生产主线；列表卡片已包含足够的初筛字段，完整评分应以后续获得的正式简历为依据。
- 决策：唯一生产主线重置为“候选人列表卡片可见字段读取 -> 硬条件过滤 -> AI 初筛 -> 推荐沟通 / 待确认 / 明确不匹配 -> 用户授权后沟通和申请简历 -> 完整简历解析 -> AI 完整评分 -> 飞书或企业微信交付”。
- 决策：删除生产扩展中的详情 DOM、paired、`dom_structure_diagnostic.v1/v2`、render source、图形截图、手动框选、Canvas 分段采集、OCR、旧 popup 和 `screening_protocol.js` 路线；不保留 dormant fallback。
- 决策：新增 `list_card_reader.js` 作为当前生产读取入口；候选人字段值只允许经过 content response、background volatile memory 和当前 Side Panel，不进入 Storage、日志、报告、文件、网络或 AI 请求。
- 决策：Manifest 权限恢复为 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`；移除 `activeTab`。
- 安全边界：本轮不访问真实 BOSS 页面、不执行真实 AI、不点击候选人、不滚动、不打招呼、不申请或下载简历、不创建 remote、不 push。
## 2026-08-05：采用项目内 Markdown 第二大脑

- 状态：`ACCEPTED`
- 背景：项目目录为空，需要一个能随代码一起版本化、又能被 Obsidian 浏览的知识入口。
- 决策：在项目根目录建立 `.project-brain/`，使用 `HOME.md` 作为索引，并用 wikilinks 连接项目概览、任务、决策、学习和问题。
- 取舍：知识库与项目同仓库，便于追踪变更；不引入数据库或插件，降低依赖和隐私风险。
- 影响：后续重要事实和决策应同步更新知识库；Obsidian 仅用于本地打开，不启用 Sync/Publish。

## 2026-08-05：不预设技术栈

- 状态：`ACCEPTED`
- 背景：初始化时没有提供业务目标或技术方案。
- 决策：技术栈、入口、测试、构建和部署状态先记录为 `UNKNOWN`，待实际确认或验证后更新。
- 影响：下一阶段先补充项目定义，再建立对应运行结构和验证命令。

## 2026-08-05：采用两层候选人筛选

- 状态：`ACCEPTED`
- 背景：截图显示 BOSS 已有系统初筛面板，候选人点击后会打开详情弹窗。
- 决策：系统初筛由 BOSS 页面负责；自动化只读取详情弹窗文本，匹配用户配置的 Python、Java 等工作关键词，命中后才点击“打招呼”。
- 影响：避免仅依据列表摘要误判；页面找不到明确详情弹窗时停止，不退化为读取背景列表。

## 2026-08-05：用状态机保护简历交换顺序

- 状态：`ACCEPTED`
- 决策：严格执行 `打招呼 → 对方回复/出现可交换控件 → 申请简历 → 对方同意/出现下载控件 → 下载 → 后续消息`。
- 影响：状态写入 `runtime/state.json`，中断后可以继续；不允许跳过回复或同意状态。

## 2026-08-05：风控信号立即停止

- 状态：`ACCEPTED`
- 决策：检测到验证码、访问频繁、账号异常或登录失效时立即停止，写入 `runtime/stop_report.json`，等待用户决定。
- 影响：不自动重试、不绕过验证、不继续发送。

## 2026-08-06：登录后自动完成系统初筛

- 状态：`IMPLEMENTED_UNVERIFIED`
- 背景：用户明确要求筛选、进入牛人列表和详情处理都由程序完成，不能让客户手动点击。
- 决策：保留“用户手动登录”作为唯一人工步骤；登录后程序自动设置岗位/城市、打开筛选面板、设置支持的系统筛选项、点击“确定/应用”，并等待“打招呼”列表出现。
- 安全边界：年龄、性别、民族不作为自动筛选项；控件无法唯一定位、筛选选项不匹配或列表未加载时立即停止。
- 验证状态：离线代码和单元测试待复验；真实 BOSS DOM 选择器尚未在登录会话中验证。

## 2026-08-06：采用本地可视化控制台

- 状态：`IMPLEMENTED_OFFLINE`
- 决策：使用 Python 标准库 HTTP 服务提供 `127.0.0.1` 面板，统一管理配置、演练/真实任务、登录确认、停止、状态、日志和风控结果。
- 取舍：不引入外部前端 CDN、不部署公网；面板和任务状态只保存在本机。
- 安全边界：真实发送必须通过面板的明确按钮确认；默认演练；面板拒绝非回环监听地址。

## 2026-08-06：可选连接已打开浏览器

- 状态：`IMPLEMENTED_OFFLINE`
- 决策：增加 `existing_cdp` 浏览器模式；程序通过本机 CDP 连接现有浏览器上下文，并只在检测到唯一 BOSS 直聘标签页时继续。
- 取舍：普通未开启调试端口的 Chrome/Edge 无法可靠接管；不扫描或读取浏览器 profile、Cookie 和存储文件。
- 安全边界：CDP 地址只允许 `127.0.0.1`、`localhost` 或 `::1`；连接失败、无 BOSS 标签页或多个 BOSS 标签页立即停止。
- 验证状态：配置校验和标签选择离线测试通过，真实 CDP 浏览器连接仍为 `UNKNOWN`。

## 2026-08-06：改用普通浏览器扩展作为最终连接方向

- 状态：`IMPLEMENTED_OFFLINE_SLICE`
- 背景：用户明确不希望为了自动化再启动一个专用浏览器；CDP 仍然需要专门启动浏览器，不能满足本意。
- 决策：增加 Manifest V3 扩展，扫描当前 Chrome/Edge 标签页并登记唯一 BOSS 标签页；本地面板展示扩展连接状态。
- 安全边界：扩展只声明 `tabs` 权限，访问范围限制为 BOSS 页面和 `127.0.0.1:8765`；不声明 cookies/storage 权限，不读取浏览器 profile。
- 未完成：当时扩展仅完成检测/登记切片，后续由下方“插件自主执行”决策替代任务执行方向。

## 2026-08-06：插件自主执行当前 BOSS 页面

- 状态：`IMPLEMENTED_DRY_RUN_UNVERIFIED`
- 背景：用户希望直接看到普通已打开浏览器中的页面操作，不再依赖面板逐步驱动或新开 Playwright 浏览器。
- 决策：扩展弹窗从本地面板读取一次配置后，向当前唯一 BOSS 标签页发起演练；content script 自主完成岗位/城市/系统初筛、候选人详情读取、关键词匹配和页面浮层展示，面板只接收状态、统计、日志和停止控制。
- 安全边界：当前仅演练，不发送打招呼、不处理回复、不申请或下载简历；多个 BOSS 标签页、控件无法唯一定位、详情不足、扩展失联或风控信号出现时立即停止。
- 影响：Playwright/CDP 保留为备用模式；真实发送切片必须在真实 DOM 校准和用户明确授权后另行实现。

## 2026-08-06：不用 DevTools，改由插件采集页面控件摘要

- 状态：`IMPLEMENTED_LOCAL_UNVERIFIED_ON_BOSS`
- 背景：用户不熟悉 DevTools，页面还会刷新；要求不要再让用户手动找 XPath。
- 决策：扩展弹窗增加“采集页面控件”，由 content script 在当前 BOSS 页面内生成安全 DOM 摘要，后台发送给本地面板保存到 `runtime/dom_probe.json`。
- 安全边界：摘要只包含按钮、输入框、筛选面板行、候选人卡片结构和路径；不保存完整候选人详情、简历文本、Cookie、登录态或浏览器存储。
- 影响：真实选择器校准优先使用 `runtime/dom_probe.json`；只有采集摘要仍不足时，才考虑更小范围的人工截图或说明。

## 2026-08-07：产品主线切换为打招呼前 AI 一次筛选

- 状态：`ACCEPTED_DOCUMENTED`
- 背景：关键词匹配只能做粗略过滤，且 BOSS 打招呼次数有成本；用户明确要求 AI 判断发生在打招呼之前，并避免同一候选人同一岗位重复调用。
- 决策：新权威主线为“BOSS 候选人列表 -> 系统硬条件筛选 -> AI 综合筛选 -> 只向通过者打招呼 -> 监控回复 -> 申请交换简历 -> 获取授权简历 -> 飞书或企业微信通知 -> 状态归档”。
- AI 边界：AI 只能使用交换简历前 BOSS 页面已经展示的信息；AI 结果必须按候选人和岗位持久化；获取完整简历后不再进行第二次 AI 评分。
- 成本边界：系统硬条件不满足时不调用 AI、不打招呼；只有系统筛选和 AI 筛选都通过才消耗 BOSS 招呼次数。
- 隐私边界：简历只允许推送给已配置、已授权的接收方，并保留必要审计记录；通知渠道采用统一接口，第一版只实现飞书或企业微信之一。
- 冻结：本地文件夹监控、下载 PDF 后再次 AI 评分、Excel 评分报表和客户下载报表流程退出主流程但暂不删除。

## 2026-08-07：M1 采用独立 AI-first screening 模块并接入 ExtensionRunner

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：需要先建立可测试的候选人硬筛、AI 一次筛选和缓存闭环，同时不触碰真实 BOSS 页面、不发送打招呼、不调用真实 AI。
- 决策：新增 `boss_automation.m1_screening`，将 `CandidateVisibleProfile`、硬筛、AI Provider、SQLite 缓存和 M1 状态机集中在独立模块内；`ExtensionRunner` 在 `m1_screening.enabled=true` 时调用该模块，只有 `READY_TO_GREET` 才生成 dry-run 打招呼预览。
- 一次 AI 定义：同一 `candidate_key`、`job_key`、`candidate_snapshot_hash`、`screening_policy_version`、`prompt_version` 和 `model_identifier` 的组合只产生一条筛选记录；已有记录直接复用，不重复调用 AI。
- 候选人键：优先页面明确稳定 ID；没有稳定 ID 时使用允许字段生成 SHA-256 fallback 指纹；仅有姓名时拒绝生成稳定键，避免误合并。
- Provider 边界：测试使用 `FakeAIProvider`；`OpenAICompatibleProvider` 只从本地环境变量读取 `AI_BASE_URL`、`AI_API_KEY`、`AI_MODEL`，未配置时明确报错且不联网。
- 失败策略：硬筛 `FAIL` 和 `NEEDS_REVIEW` 不调用 AI；AI 超时、异常、非法 JSON 或字段校验失败进入 `AI_ERROR`，不得默认通过。
- 影响：M1 结果已经可持久化到 SQLite，并已覆盖扩展命令桥 `inspect_candidate` 返回字段的本地映射；直接插件页面内 dry-run 仍是旧关键词路径，真实 BOSS DOM 中地点、学历、年限、薪资、年龄等结构化字段仍为 `UNKNOWN`。


## 2026-08-07：M1-R 安全封口与正确性修复

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：M1 审查结论为 `PASS_WITH_RISKS`，真实发送入口、Fake AI 模拟结果、缓存键完整性、`AI_PENDING`/`AI_ERROR` 恢复、年龄字段、Dashboard API 和扩展 fail-closed 需要在进入真实 DOM 校准前封口。
- 决策：真实发送总闸在 M2-B 前始终拒绝，错误码为 `REAL_SEND_NOT_AUTHORIZED_M2B`；CLI `--send`、Dashboard `/api/start allow_send=true`、`PlaywrightRunner` 直接动作 helper 均必须在触碰页面前失败。
- 决策：Fake AI 只能作为测试或显式模拟 Provider，其 `PASS` 进入 `AI_SIMULATION`，不允许产生生产 `READY_TO_GREET`；LOW confidence fallback 候选人键也不得进入生产 `READY_TO_GREET`。
- 决策：缓存键升级为 `candidate_key`、`job_key`、`candidate_snapshot_hash`、`hard_filter_policy_hash`、`job_requirements_hash`、`screening_policy_version`、`prompt_version`、`provider_identity`、`model_identifier`、`cache_schema_version`，并保留旧记录审计。
- 决策：`AI_PENDING` 和 `AI_ERROR` 不自动回收或无限重试；本地手工恢复只允许标记人工复核或批准一次重试，下一次处理仍需原子 claim。
- 决策：年龄字段冻结为本地兼容展示字段，不进入 AI 输入、候选人 fallback 指纹或自动硬筛；配置年龄硬筛必须校验失败。
- 决策：Dashboard 写 API 需要 loopback Host、允许 Origin 和 CSRF token；扩展真实结构化字段未校准时返回 `CONTRACT_INCOMPLETE`/安全跳过，不根据关键词或 fit_score 自行判定 `READY_TO_GREET`。

## 2026-08-07：M2-A.1 只读 DOM 校准与 M1 dry-run 协议

- 状态：`IMPLEMENTING_LOCAL_VERIFIED_PARTIAL`
- 背景：M1-R 已本地通过；进入真实 selector 校准前，需要先提供用户手动触发的只读扫描和脱敏报告，避免继续依赖旧页面演练或猜测 selector。
- 决策：扩展新增 `dom_calibration_report.v1`，只记录字段发现、来源类型、selector 候选证据、命中数量、平台 ID 会话哈希、脱敏规则、UNKNOWN 项和 privacy validator 结果。
- 决策：扩展与 Python M1 使用 `extension_screening_request.v1` / `extension_screening_result.v1`；扩展只显示 Python 返回的状态和 `preview_allowed`，不得根据关键词或 `fit_score` 自行判定通过。
- 决策：没有用户人工导出的真实脱敏报告时，不冻结真实 selector，不推断平台 ID 属性名、候选人卡片边界或打招呼控件 selector，阶段状态保持 `WAITING_FOR_MANUAL_CALIBRATION_EXPORT`。
- 决策：年龄继续冻结；只观察字段存在和展示类型，不保存精确年龄原文，不进入 AI、候选人指纹或自动硬筛。
- 安全边界：本阶段只读扫描不得点击、聚焦、输入、键盘、滚动、导航、截图、读取 Cookie/Token/Storage/请求头或保存完整 DOM/innerHTML/完整卡片文本。

## 2026-08-07：M2-A.1R 单体扩展架构冻结

- 状态：`ACCEPTED_DOCUMENTED`
- 背景：M2-A.1 的旧产品形态把浏览器扩展正式入口与本地 Python 面板绑定在一起，用户必须在面板与扩展之间切换，不符合“只安装和使用一个浏览器插件”的最终产品目标。
- 决策：正式交付冻结为单体 Chromium 扩展，Side Panel 是唯一正式控制台；点击扩展图标时直接打开 Side Panel；后台只负责状态、设置、Tab Controller、消息和日志，不再把本地 Python 面板作为用户前置条件。
- 迁移原则：Python M1、SQLite、Dashboard、`ExtensionRunner` 和旧 popup 保留为迁移参考与回归证据，但不再进入正式用户运行链路；`config.example.json` 标记为 `LEGACY_PYTHON_MIGRATION_REFERENCE`。
- 结果：M2-A.1R 只允许 `WAITING_FOR_MANUAL_CALIBRATION_EXPORT` 继续等待真实报告；筛选引擎仍为 `NOT_MIGRATED`，开始自动筛选必须 fail closed。

## 2026-08-08：M2-A.2 使用显式 v2 校准证据与多样本聚合

- 状态：`IMPLEMENTED_LOCAL_VERIFIED_PARTIAL`
- 背景：用户指令给出首份真实脱敏 `dom_calibration_report.v1` 摘要：两个候选卡片状态 class 各命中 1，打招呼控件导出为全页通用 `a` 且全页命中 21；该证据只能证明只读扫描和隐私导出链路打通，不能冻结 selector。
- 决策：不静默修改 v1；新增 `dom_calibration_report.v2`，保留 v1 严格解析和迁移边界。
- 决策：新增 `calibration_evidence.js`，按报告指纹聚合用户手动触发的独立样本；重复同一报告不增加独立样本数。
- 决策：证据聚合状态固定 fail closed：`CALIBRATION_EVIDENCE_INSUFFICIENT`；完成状态只能是 `M2_A2_EVIDENCE_COLLECTION_READY` 和 `WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS`。
- 决策：候选卡片证据记录 frame index、tag、role、稳定 class token、允许属性名、结构关系、全局命中数、frame 内命中数和预期卡片数；单样本或两个状态 class 不能自动合并成生产 union selector。
- 决策：打招呼控件必须相对候选卡片边界定位；全页通用 `a` 或 page-scoped 证据不可操作。
- 决策：页面分类器必须结合严格 origin、规范化 path 和结构哨兵；path 或 title 单独不足以冻结。
- 决策：字段证据只记录存在性、结构、selector 候选、命中数和置信度；不导出真实字段值。年龄只可兼容展示，不进入 AI、候选人 key、snapshot hash 或自动硬筛。
- 安全边界：本阶段不点击、不输入、不聚焦、不悬停、不滚动、不导航、不刷新、不调用真实 AI、不打招呼、不交换或下载简历、不读取 Cookie/Token/Storage/请求头或浏览器 profile。

## 2026-08-08：M2-A.2 校准扫描器升级为 v3 边界证据

- 状态：`IMPLEMENTED_LOCAL_VERIFIED_PARTIAL`
- 背景：用户确认前三次校准都在可见候选人列表态，但旧 v2 报告错误混入菜单、页头、列表容器和 `data-v-*` selector，并把结构相同的不同人工场景错误当作重复。
- 决策：新增 `dom_calibration_report.v3` 和 `dom_calibration_evidence.v2`；继续严格读取 v1/v2，但旧样本只保留为 legacy，不计入当前 v3 证据。
- 决策：候选卡片边界必须是可见列表中的重复叶级卡片容器；页面、菜单、列表总容器、详情总容器、仅全局唯一节点和包含多个打招呼控件的祖先容器全部拒绝并记录脱敏原因。
- 决策：打招呼控件最终证据必须相对单张卡片；每张卡片内命中只能是 0 或 1；卡片边界未确认时 `real_greeting_control_selector=UNKNOWN` 且 `real_selector_frozen=false`。
- 决策：页面状态使用可见结构识别 `candidate_list`、`candidate_detail`、`candidate_list_with_detail`、`unknown`；path/title 不得覆盖结构判断，隐藏列表不得使详情页变成列表页。
- 决策：Side Panel 增加固定“本次校准场景”枚举，只保存 `CURRENT_JOB_RECOMMENDED`、`CURRENT_JOB_LATEST`、`OTHER_JOB_LIST`、`CANDIDATE_DETAIL`、`EMPTY_OR_LOADING`、`OTHER`，不保存岗位名、候选人信息、公司名或页面正文。
- 决策：独立样本键结合人工场景、扫描页面状态、path template、frame 摘要、可见卡片数量区间、脱敏结构指纹和 scanner/schema 版本；同场景同结构重复不增加计数，不同场景同结构可以作为独立上下文证据。
- 安全边界：本阶段仍只读，不执行真实 BOSS 操作、真实 AI、打招呼、交换/下载简历或通知推送。

## 2026-08-08：M2-A.2 使用 v4 祖先边界算法隔离错误 v3 样本

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：最近一份真实人工导出的 scanner-v3 脱敏报告确认运行链路、人工场景和隐私校验正常，但卡片边界错误：旧算法把候选卡片内部的 `span.tag-item`、`div.timeline-item` 等叶节点误判为候选人卡片，并把该样本计为独立样本。
- 决策：新增 `dom_calibration_report.v4`、`dom_calibration_evidence.v3`、`m2a-readonly-scanner-v4` 和 `card-boundary-ancestor-v2`。v4 中“叶级卡片容器”定义为所有有效卡片祖先中最靠近单张候选人的最小有效复合容器，不等于 DOM 叶节点。
- 决策：卡片边界选择以可见打招呼控件为锚点，在同一 frame 内回溯祖先链，要求候选边界为重复复合结构、每卡打招呼控件 0/1、非重叠且不互为祖先；同构外层 wrapper 与内层 card 同时有效时，优先选择更靠近控件的最小有效复合祖先。
- 决策：卡片边界无效或未知时，`candidate_card_boundary_status` 为 `INVALID` 或 `UNKNOWN`，`visible_candidate_card_count`、`candidate_card_count` 和 `real_candidate_card_selector` 均保持 `UNKNOWN`；不得继续显示历史错误数量或把 UNKNOWN 转成 0。
- 决策：由 `m2a-readonly-scanner-v3` 生成的旧算法样本保留原记录，但标记 `INVALIDATED_BY_CARD_BOUNDARY_ALGORITHM_UPDATE`，不计入当前有效独立样本、不参与 selector 置信度或冻结判断。修复后有效独立样本数从 0 重新开始。
- 安全边界：本阶段仍只读，不访问真实 BOSS 页面、不使用真实报告作为 fixture、不点击、不输入、不滚动、不调用真实 AI、不生成 `READY_TO_GREET`、不冻结 selector、不进入 M2-B。

## 2026-08-08：M2-A.2 background 不启用 alarms 调度

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：用户重新加载扩展后 Side Panel 显示 `BLOCKED`，扩展错误页报告 `Cannot read properties of undefined (reading 'onAlarm')`。当前分支源码全仓搜索没有 `.onAlarm` 或 `chrome.alarms` 读取；Git 历史显示旧直接 dry-run bridge 曾在 `background.js` 使用 `chrome.alarms.onAlarm.addListener`，但当前 Manifest 没有 `alarms` 权限。
- 根因：`chrome.alarms` 属于未授权/未来调度能力；在没有 `alarms` 权限时读取 `chrome.alarms.onAlarm` 会使 `chrome.alarms` 为 `undefined` 并阻断 background service worker。现有 Node 测试只测试纯模块，没有按 service worker 方式加载 `background.js`，因此没有发现缺失 Chrome API 会导致后台启动失败。
- 决策：M2-A.2 只保留人工触发的只读校准，不新增 `alarms` 权限，不启用定时扫描、周期任务、自动筛选或自动打招呼。Manifest 权限继续保持 `tabs`、`storage`、`sidePanel` 和 `https://*.zhipin.com/*` host permission。
- 决策：`background.js` 顶层事件注册改为显式检查事件对象和 `addListener` 是否存在；可选/缺失 API 不得导致后台加载失败。新增 Node VM 回归使用不含 `chrome.alarms` 的 Chrome mock 加载完整 background，并发送 `GET_STATUS` 验证结构化成功响应。
- 决策：当前 next-required 状态收敛为 `WAITING_FOR_FIRST_V4_MANUAL_CALIBRATION_EXPORT`，表示 v4 真实扫描尚未开始，不能把后台异常解释为卡片边界失败或新样本。
- 安全边界：本修复未修改 v4 卡片祖先算法，未采集真实页面，未生成或计入新校准样本，未冻结 selector，未进入 M2-B。

## 2026-08-08：M2-A.2 候选人列表采用 COUNT_ONLY 卡片边界

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：最近一份 v4 脱敏报告已证明页面状态、人工场景和隐私链路正常，但卡片祖先家族仍无法唯一确认；列表页继续要求姓名、学历、技能、薪资、活跃时间或平台 ID 等字段，会把“详情字段未确认”错误扩大成“列表卡片边界失败”。
- 决策：候选人列表页正式切换为 `list_extraction_mode = COUNT_ONLY`，只识别卡片实例、可信可见数量和每卡 `0/1` 可见打招呼控件；详情字段进入后续独立的“候选人详情页只读识别”阶段。
- 决策：新增 `dom_calibration_report.v5`、`dom_calibration_evidence.v4`、`m2a-readonly-scanner-v5` 和 `card-boundary-count-only-v1`；列表页固定输出 `field_evidence_status = NOT_REQUIRED_FOR_CANDIDATE_LIST`，不提取或持久化候选人 ID、岗位 ID、姓名、年龄、学历、技能、薪资、活跃时间等详情字段。
- 决策：COUNT_ONLY 卡片边界仍以可见打招呼控件为锚点，但使用粗粒度结构相似度、统一 list owner、非重叠/非祖先关系和可选无控件同构卡片补充；多 frame 都形成有效卡片族且无法唯一确定真实列表时返回 `UNKNOWN`，不得跨 frame 聚合。
- 决策：旧 scanner-v3 错误样本继续标记 `INVALIDATED_BY_CARD_BOUNDARY_ALGORITHM_UPDATE`；旧 v4 祖先算法样本保留但标记 `PREVIOUS_ANCESTOR_ALGORITHM_NOT_COUNTED`，不参与 `valid_count_only_sample_count`、置信度或 selector 冻结。
- 决策：修复完成后首次真实 COUNT_ONLY 扫描前 `valid_count_only_sample_count = 0`，`real_selector_frozen = false`；即便形成第一份有效 COUNT_ONLY 样本，也不得自动冻结真实 selector 或进入 M2-B。
- 安全边界：本阶段仍只读，不访问真实 BOSS 页面、不使用真实报告作为 fixture、不点击、不输入、不滚动、不打开详情、不调用真实 AI、不生成 `READY_TO_GREET`、不冻结 selector、不进入 M2-B。

## 2026-08-08：M2-A.2 COUNT_ONLY 列表项边界第二次修复

- 状态：`IMPLEMENTED_PENDING_FINAL_VALIDATION`
- 背景：用户手动只读校准后仍未形成有效卡片边界，但脱敏结构证据表明候选人列表抽象上是列表所有者下的可见复合列表项；上一轮算法仍可能偏向内部 wrapper，且推荐/最新列表场景一致性需要独立验证。
- 决策：报告 schema 继续保持 `dom_calibration_report.v5`、证据 schema 继续保持 `dom_calibration_evidence.v4`，因为本轮没有新增顶层序列化 schema；scanner 行为升级为 `m2a-readonly-scanner-v6`，卡片边界算法升级为 `card-boundary-count-only-v2`。
- 决策：COUNT_ONLY 卡片边界优先识别同一列表所有者下的可见、同构、互不重叠的复合列表项；直属复合 `li` 可以作为完整卡片边界，即使内部只有一个复合 wrapper。内部 wrapper、标签、时间线节点、全局控件集合和列表容器不得压过列表项边界。
- 决策：打招呼控件仍只作为祖先发现和每卡 `0/1` 分布验证锚点，不能作为候选人数；同构无控件列表项只能在共享 frame、列表所有者和结构家族时补充。
- 决策：`data-v-*`、`data-*-id`、`css-type-*`、文本长度、候选人正文和人工路径均不参与稳定身份或冻结 selector；用户提供的路径只用于诊断算法遗漏，不写入代码、fixture、文档或报告。
- 决策：人工场景和 scanner 的安全结构/路由场景信号必须同时一致才计数；推荐/最新冲突时 `scene_match=false`，即使卡片边界结构有效也不计入校准，Side Panel 不展示成功计数。
- 决策：静态审计没有发现生产扩展在只读扫描、隐私预览、导出或 Side Panel 打开时调用刷新、导航、滚动、点击、输入、悬停、`executeScript`、定时扫描、轮询或 alarms；`tabs.update` 仅存在于用户点击“打开/复用页面”的显式激活路径。
- 安全边界：本阶段未访问真实 BOSS 页面、未使用真实 HTML 或报告原文、未调用真实 AI、未点击、未输入、未滚动、未生成 `READY_TO_GREET`、未冻结 selector、未进入 M2-B。

## 2026-08-08：M2-A.2 只读扫描使用 readiness handshake 与 attempt 分层状态

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：用户提供两份成功的 `dom_calibration_report.v5` 推荐列表报告后，Side Panel 仍可能在当前尝试中显示 `BLOCKED/UNKNOWN`，并把历史有效样本摘要显示成 0；该问题属于 runtime 消息链路和状态同步，不是 `card-boundary-count-only-v2` 算法失败。
- 决策：在实际 `READONLY_SCAN` 前增加 `READINESS_PROBE`，只返回匿名技术元数据：content bridge 版本、scanner/report/evidence/algorithm 版本、readyState、top-frame 和扫描入口可用性，不返回页面文本、候选人信息或真实 DOM。
- 决策：每次用户点击只读扫描生成一个 `scan_attempt_id`；同一 attempt 重放复用结果，不同 attempt 并发时 fail closed 为 `SCAN_ALREADY_IN_PROGRESS`，active tab 变化时 fail closed 为 `ACTIVE_TAB_CHANGED`。
- 决策：`last_successful_report` 与 `calibration_evidence_samples` 使用 `chrome.storage.local` 持久化；Side Panel 展示时区分当前/最近 attempt、最近成功报告和持久 evidence summary，失败 attempt 不得清零历史有效样本数。
- 决策：`UNKNOWN`、空值、null-like 和 reason-like 字符串不参与真实 selector 候选计数；边界有效与 selector 未知分离，不能因只有一个可用表达式就冻结 selector。
- 安全边界：不新增 Manifest 权限，不启用 alarms、轮询、自动扫描、刷新、导航、点击、输入、滚动、hover、真实 AI、真实打招呼或 M2-B 能力。

## 2026-08-10：M2-A.2 推荐/最新子场景只信任激活 tab

- 状态：`IMPLEMENTED_PENDING_FINAL_VALIDATION`
- 背景：用户提供的新脱敏 v5 附件显示，“当前岗位－最新列表”样本的卡片边界有效且识别 15 张卡片，但旧 scanner 把页面上存在的推荐 token 判为 `CURRENT_JOB_RECOMMENDED`，导致人工场景与 scanner 场景不一致。
- 决策：`/web/chat/recommend`、全页 class/id token 和非激活推荐/最新文字只能证明候选人列表页类别，不能决定推荐/最新 subtype。scanner 只接受唯一激活场景 tab 作为 `CURRENT_JOB_RECOMMENDED` / `CURRENT_JOB_LATEST` 的依据。
- 决策：安全场景 tab 只从 `role=tab`、`role=tablist` 子项或 class/id 中明确 tab/switch/filter-tab/scene-tab/nav-tab 形状的可见元素中选取；场景枚举只从 tab 自身安全文本、aria/title/data/id/class 判断，不导出页面正文。
- 决策：激活状态只接受 `aria-selected`、`aria-current`、`aria-checked`、安全 `data-active/data-selected/data-current` 或稳定 active/current/selected 类名。唯一激活场景输出 `active_scene_tab_detected`；多激活输出 `scene_tab_state_ambiguous`；无激活输出 `scene_tab_state_unavailable`；无 tab 证据输出 `scene_subtype_not_detected`。
- 安全边界：本决策不改变卡片边界算法、字段提取、打招呼控件、自动筛选、真实打招呼、Manifest 权限或 selector 冻结规则；场景未知或冲突时样本不计数。

## 2026-08-10：M2-A.2 激活场景标签证据探针只采证不判定

- 状态：`IMPLEMENTED_PENDING_FINAL_VALIDATION`
- 背景：最新真实脱敏复验样本 `m2a2-20260810T0227266-1d2fe19bad14` 显示“当前岗位－最新列表”卡片边界有效且识别 15 张卡片，但 `scene_tab_candidate_count=2`、`active_scene_tab_count=0`、`scanner_scene_reason_code=scene_tab_state_unavailable`。这证明当前安全激活谓词覆盖不足，但现有报告没有导出有限邻近节点的安全激活态证据。
- 决策：新增 `scene_tab_activation_probe.v1` 作为 `dom_calibration_report.v5` 的兼容可选字段；主报告 schema 不升级。探针只观察已识别的推荐/最新 tab 候选、本节点、最多 2 层父节点、最多 4 个直接子节点和伪元素指示器类别。
- 决策：探针输出只允许固定 scene enum、frame index/kind、tag/role 类别、ARIA/状态属性枚举、active-like 类别、稳定 class token 候选、旧谓词命中状态和丢弃不安全 token 计数；不得输出原始文本、完整 class/id、href、title、aria-label、data-* 原值、颜色、伪元素 content、XPath、完整 DOM path、完整 DOM、截图或候选人信息。
- 决策：父/子节点或伪元素出现激活迹象时，本轮只记录证据，不接入生产 `scanner_scene` 判定。真实信号未由下一份脱敏探针报告证明前，`scene_tab_state_unavailable` 继续 fail closed，scene mismatch 继续不计数。
- 安全边界：探针导出成功不代表 scene match，不增加 `valid_count_only_sample_count`，不冻结 selector，不新增 Manifest 权限，不启用真实 AI、自动筛选、真实打招呼或 M2-B。

## 2026-08-10：M2-A.2 统一为当前可见候选人列表 scope

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：推荐列表和最新列表共用 `/web/chat/recommend`、同属 `candidate_list`，且使用相同的 `COUNT_ONLY` 卡片边界算法。最新脱敏复验样本已经证明当前可见列表识别 15 张有效卡片且隐私通过，未计数仅由推荐/最新 subtype gate 阻塞。
- 决策：将面向当前 M2-A.2 COUNT_ONLY 的业务范围统一为 `CURRENT_VISIBLE_CANDIDATE_LIST`（中文“当前岗位－候选人列表”）。插件只读扫描用户当前实际可见的候选人列表，不点击、不切换、不刷新推荐/最新标签。
- 决策：推荐/最新 subtype 降级为 observation-only 诊断字段，可记录为 `RECOMMENDED`、`LATEST`、`UNKNOWN` 或 `AMBIGUOUS`，但不得决定扫描许可、scope match 或有效样本计数。
- 决策：旧 `CURRENT_JOB_RECOMMENDED` / `CURRENT_JOB_LATEST` 在读取历史配置和报告时归一到 `CURRENT_VISIBLE_CANDIDATE_LIST`，原始 subtype 保留为审计字段；旧失败报告不追溯计数，旧已计数推荐样本只作为一份通用当前可见候选列表样本保留。
- 决策：有效 COUNT_ONLY 样本仍必须满足结构性 `candidate_list`、当前可见列表唯一、隐藏列表/隐藏卡片排除、卡片边界有效、隐私通过、当前 scanner/schema/algorithm 匹配、独立性和去重要求。
- 安全边界：本决策不改变 `card-boundary-count-only-v2`，不提取候选人详情字段，不冻结 `curr`、`tab-item` 或任何真实 selector，不新增 Manifest 权限，不启用真实 AI、自动筛选、真实打招呼或 M2-B。

## 2026-08-10：M2-A.2 列表闭合后转入候选人详情页只读校准

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：第二份独立当前可见候选人列表脱敏样本已经达到 `valid_count_only_sample_count = 2`，列表 COUNT_ONLY 子阶段可以闭合；M1 需要候选人详情页中交换简历前已经展示的可见字段，但当前真实详情页字段 selector 仍未校准。
- 决策：列表证据摘要达到 `list_calibration_status = COMPLETE` 后，阶段状态切换为 `M2_A2_CANDIDATE_DETAIL_READONLY_CALIBRATION_READY`，下一步为 `WAITING_FOR_CANDIDATE_DETAIL_MANUAL_CALIBRATION`，建议场景为 `CURRENT_VISIBLE_CANDIDATE_DETAIL`。
- 决策：详情页报告仍使用 `dom_calibration_report.v5` / `dom_calibration_evidence.v4`，不升级主 schema；新增的详情证据只包含 `detail_root_evidence`、`detail_field_allowlist`、字段状态、结构形状、计数和布尔，不包含候选人文本、字段值、真实 selector、候选人 ID、联系方式、完整 DOM、URL query/fragment 或截图。
- 决策：旧 `CANDIDATE_DETAIL` 输入只作为兼容枚举读取并归一为 `CURRENT_VISIBLE_CANDIDATE_DETAIL`；列表报告不计入详情样本，详情报告不计入列表样本。
- 安全边界：详情只读校准不执行真实 AI、自动筛选、打招呼、交换/查看/下载简历、通知推送或 M2-B；`real_selector_frozen` 继续为 `false`。

## 2026-08-10：M2-A.2 候选人详情根与字段结构探针失败关闭

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：首份真实详情脱敏报告显示旧详情根状态为 `DETAIL_ROOT_OBSERVED_NOT_FROZEN`、根候选 4 个、字段证据不足；这不是可冻结 selector 的详情样本，而是证明详情根和字段结构探测仍需校准。
- 决策：详情根算法升级为 `candidate-detail-root-ancestor-chain-v2`。只有同 frame 严格祖先链、最大字段覆盖平台和唯一内层根同时成立时，才输出 `DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN`；跨 frame、多条不相交根或无法唯一选择时输出 `DETAIL_ROOT_AMBIGUOUS`；未观察到可见详情时输出 `DETAIL_ROOT_NOT_OBSERVED`。
- 决策：字段结构算法升级为 `candidate-detail-field-structural-assignment-v2`。字段证据不再输出 selector observation，只输出结构候选和脱敏计数；泛化短文本、标签值、父容器以及仅靠值形状命中的学历/薪资不得被当成字段成功。
- 决策：详情样本计数拆分为 `detail_observation_sample_count`、`detail_root_qualified_sample_count` 和 `detail_field_qualified_sample_count`。旧 `DETAIL_ROOT_OBSERVED_NOT_FROZEN` 只计入观察样本，不计入根或字段合格样本。
- 安全边界：本决策不采集真实页面、不保存真实 selector、DOM、候选人文字或字段值，不生成 `ready_to_greet`，不执行真实 AI、打招呼、交换/下载简历或 M2-B。

## 2026-08-11：M2-A.2 候选人详情字段探针升级为 v3 分层赋值

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：第二份真实详情脱敏报告已经证明详情根算法有效：`DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN`，但字段结构仍为 `DETAIL_FIELD_EVIDENCE_INSUFFICIENT`；问题不在详情根，而在字段探针仍可能受父容器聚合文本、仅值形状命中、共享候选和不唯一 label-value 关系影响。
- 决策：字段结构算法升级为 `candidate-detail-field-structural-assignment-v3`。v3 先在唯一详情根内发现可见节点，再用固定 label/section/shape/relation 枚举建立结构候选，最后做全局唯一字段赋值；报告只输出枚举、计数和布尔，不输出原始 label、value、selector、DOM path、ID、class 值或页面文本。
- 决策：`education`、`salary_expectation`、`experience_years` 等字段不能仅凭值形状成功，必须有唯一语义结构；`visible_experience_summary` 必须是 summary/advantage/experience section 下的 bounded region，不能被 experience range 或通用短文本替代；`visible_skills` 必须是 chip/list-like 结构。
- 决策：同一 DOM/value region 只能赋给一个字段；共享候选、多个候选、无唯一 label-value 关系和语义结构不足分别失败关闭为 `AMBIGUOUS_SHARED_CANDIDATE`、`AMBIGUOUS_MULTIPLE_CANDIDATES`、`AMBIGUOUS_LABEL_VALUE_RELATION` 或 `INSUFFICIENT_SEMANTIC_STRUCTURE`。
- 决策：详情样本 context key 增加 `detail_field_assignment_algorithm_version`，避免 v2/v3 字段证据混合去重；旧观察样本继续保留，当前 `detail_observation_sample_count = 2`、`detail_root_qualified_sample_count = 1`、`detail_field_qualified_sample_count = 0`。
- 安全边界：本决策不修改 `card-boundary-count-only-v2`、不修改详情根 v2 算法、不采集真实页面、不冻结 selector、不执行真实 AI、自动筛选、打招呼、交换/下载简历或 M2-B。

## 2026-08-11：M2-A.2 候选人详情浮窗作用域防护

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：真实产品结构已经确认：候选人详情是列表上的浮窗/面板，不是必须离开列表的独立页面。最新脱敏样本中，一份报告能形成 `candidate_list_with_detail` 和唯一合格详情根；另一份用户选择详情场景但扫描结果仍为 `candidate_list`、`detail_root_status = DETAIL_ROOT_NOT_OBSERVED`，说明旧扫描链路会把详情维度错误短路。
- 决策：新增 `candidate-list-detail-overlay-composite-v1`，把候选人列表基底和详情浮窗状态拆为正交维度。`candidate_list` 不再阻断详情浮窗探测；只有唯一合格详情根存在时才输出 `candidate_list_with_detail` 或 `candidate_detail`。
- 决策：新增 `qualified-detail-root-field-gate-v1`。字段 v3 只在唯一合格详情根存在时运行；无详情根、根候选不合格或根歧义时字段证据固定为 `NOT_RUN_NO_QUALIFIED_DETAIL_ROOT`，不得使用 document、body、列表卡片或任意 fallback 根生成字段证据。
- 决策：列表 COUNT_ONLY 子阶段闭合后继续保持 `valid_count_only_sample_count = 2`；后续列表报告仅作为 `post_completion_list_observation` 保留并单独计数，不改变详情复验下一步。
- 决策：扫描器版本升级为 `m2a-readonly-scanner-v7`；报告 schema 仍为 `dom_calibration_report.v5`，证据 schema 仍为 `dom_calibration_evidence.v4`，卡片边界算法仍为 `card-boundary-count-only-v2`，详情根算法仍为 `candidate-detail-root-ancestor-chain-v2`，字段算法仍为 `candidate-detail-field-structural-assignment-v3`。
- 安全边界：本决策不采集真实页面、不保存真实 selector、DOM、候选人文字或字段值，不生成 `ready_to_greet`，不执行真实 AI、打招呼、交换/下载简历或 M2-B。

## 2026-08-11：M2-A.2 候选人详情浮窗成对差分探针

- 状态：`SUPERSEDED_BY_PAIRED_CONVERGENCE_AUDIT`
- 背景：最新脱敏样本显示真实产品仍是列表上的详情浮窗，但旧单次扫描可以出现 `CANDIDATES_OBSERVED_UNQUALIFIED` 与空候选审计并存，无法判断是浮窗候选发现、列表卡片排除、frame 连续性还是详情根 v2 转发问题。
- 决策：新增 `candidate-detail-overlay-paired-delta-probe-v1`。用户先记录点击前列表结构，再手动打开一个候选人详情浮窗，最后记录点击后结构；扩展只比较同一内容脚本生命周期内的匿名结构差分，不自动点击、不滚动、不刷新、不切换、不打开详情。
- 决策：新增 `candidate-list-card-hard-exclusion-v1`。点击后新增或变可见的候选结构必须硬排除列表卡片、列表卡片后代、列表聚合容器、document/body/app shell 和 baseline 卡片家族形状；只有通过硬排除者才以 `root_input_mode = paired_delta_candidates` 转发给详情根 v2。
- 决策：paired diagnostic 报告继续使用 `dom_calibration_report.v5`，但固定 `latest_scan_counted=false` 且 `not_counted_reason=PAIRED_OVERLAY_DIAGNOSTIC_NOT_COUNTED`；不增加列表有效样本、详情观察样本、详情根合格样本或字段合格样本。
- 决策：扫描器版本升级为 `m2a-readonly-scanner-v8`；报告 schema、证据 schema、卡片边界算法、详情根算法和字段算法分别保持 `dom_calibration_report.v5`、`dom_calibration_evidence.v4`、`card-boundary-count-only-v2`、`candidate-detail-root-ancestor-chain-v2` 和 `candidate-detail-field-structural-assignment-v3`。
- 安全边界：本决策不采集真实页面、不保存真实 selector、DOM、候选人文字或字段值，不生成 `ready_to_greet`，不执行真实 AI、自动筛选、打招呼、交换/下载简历或 M2-B；Manifest 权限不扩张。

## 2026-08-11：M2-A.2 paired overlay 候选收敛与审计闭环

- 状态：`IMPLEMENTED_PENDING_FINAL_VALIDATION`
- 背景：首份真实 paired 诊断样本已证明 `PAIRED_EVIDENCE_READY`、`CONTEXT_CONTINUOUS` 和 `DELTA_OBSERVED`，但旧报告暴露 `105 -> 101 -> 40/36 -> 8` 缺少闭合账本；`forwarded_candidate_count` 的旧语义实际是 hard-exclusion-passed，而不是 root v2 的真实输入数。
- 决策：扫描器升级为 `m2a-readonly-scanner-v9`，paired 探针升级为 `candidate-detail-overlay-paired-delta-probe-v2`；新增 `candidate-detail-overlay-region-convergence-v1` 和 `paired-overlay-candidate-ledger-v1`。raw delta 候选必须先经 hard exclusion，再投影到 frame-local region 级候选，`forwarded_candidate_count` 在 v2 中只表示 root actual input，旧 101 语义保留为 `legacy_hard_exclusion_passed_count`。
- 决策：候选账本必须覆盖完整 raw delta，不受导出 cap 影响；每个候选都必须有 terminal outcome 或映射目标。导出 audit 可以截断为 40 条，但必须显式输出 `audit_total_count`、`audit_exported_count`、`audit_omitted_count` 和 `audit_truncated`。
- 决策：保留 `candidate-detail-root-ancestor-chain-v2`，但 root qualification 使用 `candidate-detail-root-prequalification-hint-v1` 做轻量结构 hint；pre-root hint 不运行、不读取、不产生 field v3 输出。field v3 仍只在唯一合格详情根之后运行。
- 决策：paired diagnostic 完成后写入 `paired_diagnostic_evidence_obtained=true` 和 `NOT_REQUIRED_EVIDENCE_ALREADY_CAPTURED`，用于状态同步；但 `calibration_evidence_obtained` 仍保留“可计入合格校准证据”的语义，不把 diagnostic 误计为可冻结证据。
- 当前计数：`valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 2`、`detail_root_qualified_sample_count = 1`、`detail_field_qualified_sample_count = 0`，`real_selector_frozen=false`。
- 安全边界：本决策不访问真实 BOSS 页面、不保存真实 selector、DOM、候选人文字、字段值、class/id/token 或截图，不生成 `ready_to_greet`，不执行真实 AI、自动筛选、打招呼、交换/下载简历或 M2-B；Manifest 权限不扩张。

## 2026-08-11：M2-A.2 列表 hard-negative、field trace 与 paired 状态持久化

- 状态：`M2_A2_LIST_HARD_NEGATIVE_FIELD_TRACE_STATE_FIX_READY`
- 决策：普通 `document_discovery` 不能仅凭列表卡片、列表容器或详情形状 class 推断详情浮窗存在；列表名片永远只用于 `COUNT_ONLY`，详情 presence 必须有独立 guard 证据或来自 paired provenance。
- 决策：field v3 在修改识别规则前必须先输出 `candidate-detail-field-trace-v1` 守恒账本，记录 discovered、detector attempts、structural、classified、assigned、terminal outcome、拒绝原因和截断元数据；本轮不放宽 structural/classification/assignment/required coverage 规则。
- 决策：paired diagnostic completion 与当前实现真实复验分离持久化；`historical_paired_diagnostic_evidence_obtained=true` 只表示历史 paired 证据已取得，`current_implementation_manual_retest_completed=false` 表示本轮新代码尚未经过真实页面复验。
- 当前计数：`valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`、`real_selector_frozen=false`。

## 2026-08-11：M2-A.2 field trace summary closure

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：`(20)` 脱敏 paired 复验 SHA-256 `f09852fb2269e8baf57a02161364076ccb72a53fdb7d6fbf67f9ba12521b6cc9` 已证明 `PAIRED_EVIDENCE_READY`、`CONTEXT_CONTINUOUS`、`62 -> 5 -> 57 -> 1` root 输入闭合和 root accepted 1；field trace 主链也跑到 `61 discovered -> 0 structural -> 0 classified -> 0 assigned`，但旧 trace 只给统一 `NO_STRUCTURAL_RELATION_ACCEPTED`，无法说明各 structural detector 的拒绝原因。
- 决策：新增 `candidate-detail-structural-detector-trace-v1`，仅输出三个 structural detector 的脱敏 outcome/reason 账本：`LABEL_VALUE_PARENT_CHILD_SLOTS`、`LABEL_VALUE_SIBLING`、`SECTION_HEADING_FOLLOWING_REGION`。每个 detector 的 outcome 总数必须等于 discovered 候选数；本决策不改变字段 structural/classification/assignment/required coverage 接受规则。
- 决策：新增 `document-discovery-presence-guard-shadow-v1`，在 paired baseline/after 中记录普通 `document_discovery` presence guard 的不计数 shadow diagnostic。该 shadow 只输出枚举、计数和布尔，不计入样本，不覆盖 paired provenance 的 root 输入模式。
- 决策：当 `current_implementation_manual_retest_completed=true` 时，`evidence_summary.next_required_status`、runtime、GET_STATUS 和 Side Panel 摘要必须与顶层报告统一为 `WAITING_FOR_CANDIDATE_DETAIL_FIELD_TRACE_MANUAL_REVIEW`，避免出现顶层与 summary 分叉。
- 当前计数：`valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`、`real_selector_frozen=false`。
- 安全边界：本决策不采集真实页面、不访问真实 BOSS、不保存真实 selector、DOM、候选人文字、字段值、class/id token、截图或附件，不生成 `ready_to_greet`，不执行真实 AI、自动筛选、打招呼、交换/下载简历或 M2-B；Manifest 权限不扩张。

## 2026-08-12：M2-A.2 detector v2 账本、计数语义与 layout shadow 诊断

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：`(21)` 脱敏 paired 复验 SHA-256 `a837999c0d78d8a51fc3cba4faee9a6ec1bdbec75ea4ff79b5bc8b97c84cdb1e` 已证明 paired/root/field trace 主链闭合，且 presence guard shadow 已闭合；但字段链仍为 `76 discovered -> 0 structural -> 0 classified -> 0 assigned`，旧 detector trace 把 `detector_attempt_count = 2` 误判为 OK，无法解释 `3 * 76 = 228` 个 detector outcome。
- 决策：结构 detector 账本升级为 `candidate-detail-structural-detector-trace-v2`，`detector_attempt_count` 语义改为 `node_detector_outcome_total`，必须等于 `discovered_candidate_count * detector_type_count`；旧 branch 计数只保留为 deprecated 审计字段。
- 决策：新增 `candidate-detail-layout-shadow-detector-v1`，仅以 shadow-only 方式输出 `SAME_CONTAINER_LABEL_VALUE`、`TOP_COMPOSITE_SUMMARY` 和 `HEADING_NESTED_CONTENT_REGION` 三类脱敏结构关系诊断；它不改变字段 v3 接受、分类、赋值或 required coverage 规则。
- 决策：Side Panel 技术详情移除误导性的“本次详情是否计数”，改为区分“当前 attempt 是否计数”“当前成对诊断是否计数”和“最近一次权威详情扫描是否计数”；paired 诊断和 layout shadow 诊断均不计数。
- 决策：当前阶段状态统一为 `M2_A2_DETECTOR_LEDGER_UI_SEMANTICS_LAYOUT_SHADOW_READY`，下一步统一为 `WAITING_FOR_CANDIDATE_DETAIL_LAYOUT_SHADOW_PAIRED_MANUAL_RETEST`；layout shadow retest 完成前不进入 M2-B。
- 当前计数：`valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`、`real_selector_frozen=false`。
- 安全边界：本决策不采集真实页面、不访问真实 BOSS、不保存真实 selector、DOM、候选人文字、字段值、class/id token、截图或附件，不生成 `ready_to_greet`，不执行真实 AI、自动筛选、打招呼、交换/下载简历或 M2-B；Manifest 权限不扩张。

## 2026-08-12：M2-A.2 候选人详情可见字段使用会话级产品链

- 状态：`SUPERSEDED_BY_2026_08_14_LIVE_FIELD_READER_CALL_CHAIN`
- 背景：代码审计确认真实详情浮窗中的可见文字会被 scanner 临时读取，但既有 `detailElementEvidence()` / layout shadow 链只保留脱敏结构枚举和计数，Side Panel 没有可展示的产品字段值。
- 决策：新增独立 `candidate_visible_fields.v1` 产品数据链。字段读取只在 paired-after 找到唯一合格详情根时运行，输入范围限制为交换简历前页面已经可见的详情根内容；校准报告、detector trace、layout shadow audit 和 paired 导出 JSON 继续不保存真实字段值。
- 决策：真实字段值只允许进入 `chrome.storage.session`；如果 session storage 不可用，只使用 background 内存回退，不写入 `chrome.storage.local`、SQLite、文件、日志或项目文档。开始新的 paired-before、after 失败、取消成对校准或用户手动清除时必须清空旧字段。
- 替代说明：2026-08-14 起，产品字段读取改为 Side Panel 直接手动入口，字段值不再写入 `chrome.storage.session`，只保留于 background volatile memory 和当前 Side Panel 展示。
- 决策：Side Panel 新增“候选人详情”产品区，按基本信息、求职期望、个人描述和工作经历展示已读取字段；字段数量来自 `candidate_visible_fields.v1` 的有效字段数，不来自 shadow 诊断命中数。
- 隐私边界：候选人字段进入会话通道前先过滤联系方式、认证信息、HTML/DOM/selector/XPath 形状；第二大脑、README 和测试只记录合成 fixture 与结构事实，不记录真实候选人姓名、描述、经历或联系方式。
- 安全边界：本决策不访问真实 BOSS 页面、不点击、不输入、不滚动、不调用真实 AI、不打招呼、不交换/下载简历、不冻结 selector、不进入 M2-B；真实 Chrome 验收仍为 `REAL_CHROME_RETEST_NOT_RUN`。

## 2026-08-12：M2-A.2 候选人详情可见字段采用 section-first parser

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：真实 Chrome 验收反馈显示字段传输链已闭合，但产品字段 extractor 会从过大的父容器读取文本，导致教育经历等相邻区域内容可能进入期望字段；问题位于产品字段读取阶段，不是详情根、paired、field v3 或 layout shadow 诊断失败。
- 决策：`candidate_visible_fields.v1` 改为先在唯一合格详情根内建立 `HEADER`、`JOB_EXPECTATION`、`PERSONAL_DESCRIPTION`、`WORK_EXPERIENCE`、`PROJECT_EXPERIENCE`、`EDUCATION_EXPERIENCE`、`SKILLS` 和 `UNKNOWN_SECTION`，再按字段允许来源提取。
- 决策：期望城市、期望岗位、期望行业和期望薪资只允许来自 `JOB_EXPECTATION`；教育、工作、项目和未知区域不得参与期望字段竞争；跨 section、父子重复、多个不同标量候选或字段形状不匹配时默认拒绝。
- 决策：`candidate_visible_fields_pipeline.v1` 保持只输出计数、布尔和枚举，并新增 section 数、分区候选数、跨区/区域/形状/歧义拒绝数；不输出字段值、selector、DOM 或页面正文。
- 安全边界：本决策不访问真实 BOSS 页面、不继续采样、不修改详情根、paired overlay、card boundary 或 layout shadow 诊断，不调用真实 AI、不自动筛选、不打招呼、不交换/下载简历、不冻结 selector、不进入 M2-B；Manifest 权限不扩张。

## 2026-08-12：M2-A.2 候选人详情 section discovery 使用短标题锚点和不跨越边界

- 状态：`IMPLEMENTED_OFFLINE_VERIFIED`
- 背景：第三次真实 Chrome paired 验收显示详情根、paired evidence 和字段传输链均已闭合，但 `candidate_visible_fields_pipeline.v1` 只有 `section_count = 1`、`header_candidate_count = 19`、`accepted_field_count = 0`，说明产品字段 parser 没有识别正文 section 标题，所有候选被归入 HEADER。
- 决策：`candidate_visible_fields.v1` 在唯一合格详情根内独立遍历可见节点，发现短、局部、语义明确的受控标题锚点；只接受 `求职期望/求职意向`、`个人优势/个人描述/自我评价`、`工作经历/工作经验`、`项目经历/项目经验`、`教育经历/教育背景`、`技能/专业技能/技能标签` 等安全别名。
- 决策：section 边界优先使用包含标题与内容且不包含其他标题的最小局部 wrapper；wrapper 不明确时使用同一内容流中的 DOM interval，且不得越过下一标题。HEADER 只覆盖首个正文标题之前；首个正文标题后的不可靠候选进入 `UNKNOWN_SECTION`，不回退到 HEADER。
- 决策：新增 heading/boundary 诊断计数和 `PARSER_SECTION_HEADING_NOT_FOUND`、`PARSER_SECTION_BOUNDARY_NOT_BUILT`、`PARSER_SECTION_ASSIGNMENT_COLLAPSED_TO_HEADER` 等受控失败枚举；这些诊断只记录计数、布尔和枚举，不记录标题原文、字段值、selector、DOM 路径、class 全量或页面正文。
- 保持不变：详情根 v2、paired overlay v2、layout shadow detector、卡片 COUNT_ONLY、字段 shape validator、字段允许来源、真实 selector 冻结状态和 M2-B 授权边界均不改变。
- 安全边界：本决策不访问真实 BOSS 页面、不点击、不输入、不滚动、不调用真实 AI、不打招呼、不交换/下载简历、不保存真实候选人字段或 DOM；字段值仍只进入当前会话展示，脱敏报告和导出 JSON 不包含字段值。

## 2026-08-13：M2-A.2 候选人详情真实 DOM 候选生成适配

- 状态：`IMPLEMENTED_OFFLINE_VERIFIED`
- 背景：section discovery 已能在合成嵌套标题 DOM 中建立分区，但真实 DOM 候选生成仍暴露几个产品 parser 风险：字段标签行可能被合成为 section heading，HEADER 截止点可能使用 heading leaf 而非 section wrapper，双子节点兼容 label/value 路径可能把非字段标签当作标签，无标签 article/card 形式的工作、项目和教育经历无法稳定进入会话 payload。
- 决策：`candidate_visible_fields.v1` 在生成产品字段候选时必须先排除字段标签+值行作为 heading 输入；HEADER 只覆盖首个 section wrapper 之前；双子节点 label/value 兼容路径必须通过明确字段标签校验；重复候选在提交前去重，不让统计膨胀或触发标量字段歧义删除。
- 决策：工作经历、项目经历和教育经历可在对应 section 内用 article/card entry + token shape 生成会话级 payload；项目标题优先进入 project name，包含动作动词的长文本进入 description；教育经历只在教育 section 内进入 school/major/degree/tenure。
- 保持不变：详情根 v2、paired overlay v2、layout shadow detector、field v3 结构证据、COUNT_ONLY 样本计数、真实 selector 冻结状态和 M2-B 授权边界均不改变。
- 安全边界：本决策不访问真实 BOSS 页面、不点击、不输入、不滚动、不调用真实 AI、不打招呼、不交换/下载简历、不保存真实候选人字段或 DOM；字段值仍只进入当前会话展示，脱敏报告、导出 JSON、日志、SQLite 和项目文档不包含字段值。

## 2026-08-13：M2-A.2 HEADER 身份区与正式 parser v2 账本

- 状态：`ACCEPTED_WITH_STORAGE_PATH_SUPERSEDED`
- 背景：第四次真实 Chrome 验收的匿名结果显示正式产品字段链能送达 Side Panel，但姓名错误来自详情头部操作控件，旧 `field_evidence.field_pipeline_trace` 仍为结构校准 trace，不能解释正式产品字段来源。
- 决策：正式候选人字段 parser 采用结构化 `HEADER_IDENTITY_ZONE`，无 label 的姓名、年龄、学历、工作年限和求职状态只能从唯一身份区逐 token 提取；button/link/role/focusable/toolbar/操作语义节点在候选生成前排除。
- 决策：正式账本升级为 `candidate_visible_fields_pipeline.v2`，作为匿名计数/枚举随同一次 extraction 进入 content、background、session、status、Side Panel 和 redacted report；旧 `field_evidence.field_pipeline_trace` 继续保留为 legacy/calibration structural trace。
- 安全边界：本决策中的字段值 `chrome.storage.session` 路径已被 2026-08-14 volatile-only 决策替代；当前字段真实值只进 background volatile memory 和当前 Side Panel 展示。脱敏报告只保留匿名计数、布尔和固定枚举；不冻结 selector，不进入 M2-B，不访问真实 BOSS，不调用真实 AI，不打招呼。

## 2026-08-13：M2-A.2 一次性脱敏 DOM 结构诊断出口

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：当前真实页面卡点已经收敛到身份区识别失败和 section 标题入口失败；既有 `dom_calibration_report.v5` 只给出统计和统一拒绝码，没有保留节点父子层级、节点顺序、role/class 关系和标题/身份候选相对位置，继续只根据统计调整规则会变成猜测。
- 决策：新增 `dom_structure_diagnostic.v1` 一次性导出，由用户在 Side Panel 显式点击触发，只在 M2-A.2、paired evidence ready、context continuous、唯一合格详情根为 1、当前激活标签页为允许的 BOSS HTTPS origin 且 content script 支持该能力时可用。
- 决策：导出报告只允许匿名节点 ID、标签枚举、父子关系、节点顺序、深度、可见/交互枚举、role/aria 枚举、文本类型枚举、section/identity 候选关系、受控 gate 枚举和每份报告随机盐生成的短 class token hash；不导出原始文本、真实 class/id、selector、DOM path、坐标、HTML、Cookie、Token、Storage、字段值或 salt。
- 决策：成功导出后只持久化 `redacted_dom_structure_diagnostic_v1_consumed=true`；不把报告或节点写入 `chrome.storage.local`、`chrome.storage.session`、日志、SQLite、项目文档或校准证据样本。
- 保持不变：字段 parser、详情根、paired overlay、layout shadow、COUNT_ONLY 计数、selector 冻结状态、Manifest 权限和 M2-B 授权均不改变；该诊断固定 `diagnostic_only=true`、`counts_for_evidence=false`、`real_selector_frozen=false`。
- 安全边界：不访问真实 BOSS、不自动点击、不输入、不滚动、不导航、不刷新、不调用真实 AI、不打招呼、不交换/下载简历；Manifest 权限保持 `tabs`、`storage`、`sidePanel` 和 `https://*.zhipin.com/*`。
## 2026-08-13：M2-A.2 扩展范围脱敏 DOM 结构诊断 v2

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：真实 v1 `dom_structure_diagnostic.v1` 已证明当前一次性诊断选中的 v1 根只覆盖右侧“操作栏 + 经历概览”子面板，不包含左侧身份摘要、个人描述、期望职位和工作经历等正式详情区块；继续修改正式字段 parser 或 root 算法会缺少必要结构证据。
- 决策：新增独立 `dom_structure_diagnostic.v2` 一次性导出。v2 从 v1 当前根的父级开始沿祖先链向上检查，选择第一个同时满足包含 v1 根、至少一个合格身份簇、至少两个正式 section subtype、可见、非 body/html、非 app shell 且节点数不超限的最小安全共同祖先。
- 决策：v2 使用独立 diagnostic-only direct-text classifier，只分类元素自身直接文本，不用父容器聚合 `textContent` 给父节点定型；祖先节点只输出后代类型计数。v2 的身份簇和正式 section 信号只用于选择诊断范围和匿名关系标注，不进入正式字段结果。
- 决策：v2 是独立 one-shot，使用 `redacted_dom_structure_diagnostic_v2_consumed`；不读取、清除、覆盖或复用 v1 consumed。成功后只持久化 consumed 布尔值，不保存报告、节点、hash、字段类型或候选人数据；失败和并发拒绝不消耗授权。
- 保持不变：正式字段 parser、详情根算法、paired overlay、layout shadow detector、COUNT_ONLY 计数、calibration evidence 聚合、selector 冻结状态、Manifest 权限和 M2-B 授权均不改变；v2 固定 `diagnostic_only=true`、`counts_for_evidence=false`、`real_selector_frozen=false`。
- 安全边界：不访问真实 BOSS、不自动点击、不输入、不滚动、不导航、不刷新、不调用真实 AI、不打招呼、不交换/下载简历；Manifest 权限保持 `tabs`、`storage`、`sidePanel` 和 `https://*.zhipin.com/*`。

## 2026-08-13：M2-A.2 v2 导出控制链不得静默失败

- 状态：`IMPLEMENTED_LOCAL_VERIFIED`
- 背景：用户重新加载扩展、打开候选人完整详情并点击“导出一次扩展范围脱敏结构样本”后，没有下载、进度、成功或错误提示。当前不能要求用户在修复前重复点击，也不能假设 one-shot 未消耗。
- 决策：Side Panel v2 click handler 第一条同步效果必须进入 `CHECKING_STATE`，然后先读取固定 one-shot 状态，再请求捕获、校验响应、触发本地 Blob 下载并渲染最终状态。所有同步异常、Promise rejection、runtime lastError、无响应、超时、协议错误、report schema/隐私校验失败和下载失败都必须映射为固定错误码，不能停留在无反馈或无限 loading。
- 决策：v2 状态固定为 `V2_DIAGNOSTIC_AVAILABLE`、`V2_DIAGNOSTIC_REQUEST_IN_PROGRESS`、`V2_DIAGNOSTIC_CONSUMED`、`V2_DIAGNOSTIC_STATE_UNAVAILABLE`。如果报告已成功生成且后台返回 consumed，但 Side Panel 本地下载失败，界面显示 `V2_DIAGNOSTIC_CONSUMED_WITHOUT_CONFIRMED_DOWNLOAD`，不得自动清除 consumed、重命名 storage key 或再次采集。
- 决策：本地下载继续使用 Side Panel 内 Blob + 临时 anchor，不新增 `downloads` 权限；UI 只声明“已触发下载”，不宣称操作系统已保存文件。
- 保持不变：v1/v2 consumed 授权次数、正式字段 parser、详情根算法、v2 scope 算法、paired/layout shadow/COUNT_ONLY 证据、真实 selector 冻结状态、Manifest 权限和 M2-B 授权均不改变。
- 安全边界：本决策不访问真实 BOSS、不自动点击页面、不输入、不滚动、不导航、不刷新、不调用真实 AI、不打招呼、不交换/下载简历；只允许 Side Panel 自身临时 anchor click 触发本地 JSON 下载。

## 2026-08-14：M2-A.2 最小可见候选人字段读取器

- 状态：`IMPLEMENTED_OFFLINE_VERIFIED_WITH_ENTRY_POINT_SUPERSEDED`
- 背景：当前任务不再继续扩展结构诊断，也不进入 M2-B；产品目标改为“页面当前显示什么字段，Side Panel 当前会话就展示什么字段”。字段读取必须与 selector 证据、layout shadow 和脱敏报告分离。
- 决策：`candidate_visible_fields.v1` 作为产品字段读取结果，读取按小语义区执行，包括 `HEADER`、`JOB_EXPECTATION`、`PERSONAL_DESCRIPTION`、`WORK_EXPERIENCE`、`PROJECT_EXPERIENCE` 和 `EDUCATION_EXPERIENCE`。该条的旧 paired-after 入口已被后续“读取当前候选人详情”直接手动入口替代；列表页仍固定 COUNT_ONLY，不从列表卡片读取详情字段。
- 决策：Side Panel “候选人详情”展示基本信息、求职期望、个人描述、工作经历、项目经历和教育经历；缺失或冲突字段逐项显示未读取，不用 DOM 顺序猜测填补，不调用 AI。
- 决策：字段值只允许存在于当前页面 content script、扩展消息响应、background volatile memory 和当前 Side Panel 渲染；不写入 `chrome.storage.local`、`chrome.storage.sync`、`chrome.storage.session`、SQLite、日志、脱敏报告、导出 JSON、项目文档、网络或 AI 请求。旧“字段值进入 `chrome.storage.session`”决策被本决策替代。
- 保持不变：`candidate_visible_fields_pipeline.v2` 只保留匿名计数、布尔和固定枚举，可进入 redacted report；`dom_calibration_report.v5`、`dom_calibration_evidence.v4`、详情根 v2、field v3、paired v2、layout shadow、COUNT_ONLY 计数和真实 selector 冻结状态均不改变。
- 安全边界：本决策不访问真实 BOSS 页面、不启动 Playwright/Selenium/新浏览器、不点击、不输入、不滚动、不导航、不刷新、不调用真实 AI、不打招呼、不交换/下载简历、不新增 Manifest 权限、不解除 `REAL_SEND_NOT_AUTHORIZED_M2B`。

## 2026-08-14：M2-A.2 真实候选人字段读取调用链使用直接手动入口

- 状态：`IMPLEMENTED_OFFLINE_VERIFIED`
- 背景：2da7f2e 的真实 Chrome 字段验收显示页面已有身份信息、求职期望、个人描述、工作经历和教育经历，但 Side Panel 全部为空。离线审查确认首个断点是生产链路缺少直接字段读取入口，旧路径只在 paired-after 校准成功时附带字段 payload，产品按钮和 background -> content -> reader 的直接调用链不完整。
- 决策：Side Panel 提供“读取当前候选人详情”按钮，点击后先清空上一候选人的 volatile 字段，再通过正式消息 `READ_CURRENT_VISIBLE_CANDIDATE_FIELDS` 调用 background；background 只向当前活动 BOSS tab 的 content script 发送消息；content script 直接调用现有 `readCurrentVisibleCandidateFields(document, window, ...)` 读取当前可见字段。
- 决策：产品字段读取不再依赖 paired-before、paired-after、详情根校准证据、v1/v2 结构诊断、selector evidence sufficient 或 selector 冻结；paired/root/field/layout shadow 继续作为只读校准和诊断历史，不作为手动字段读取门禁。
- 决策：background 只用 volatile memory 保存本次 `candidate_visible_fields.v1`、`candidate_visible_fields_pipeline.v2` 和 `candidate_visible_field_read_status.v1`；请求使用单调 request id 和 in-flight 标记，迟到旧响应不得覆盖新候选人；失败时保持字段为空，不恢复上一候选人数据。
- 决策：Side Panel 成功后直接渲染本次响应或最新 volatile state；允许部分字段成功，不因单个字段缺失或冲突清空其他已确认字段；状态区只显示 reader/content/background/panel 计数、布尔和固定原因码，不显示页面原文。
- 隐私边界：字段值唯一允许路径为当前 content script -> 本次扩展消息响应 -> background volatile memory -> 当前 Side Panel 展示；不写入 `chrome.storage.local`、`chrome.storage.sync`、`chrome.storage.session`、SQLite、日志、console、脱敏报告、导出 JSON、项目文档、网络或 AI 请求。
- 保持不变：本决策不修改详情根算法、field v3 结构证据、paired overlay、layout shadow、COUNT_ONLY 计数、v1/v2 consumed 状态、Manifest 权限、真实 selector 冻结状态或 M2-B 授权。
- 安全边界：本决策不访问真实 BOSS 页面、不启动 Playwright/Selenium/新浏览器、不点击、不输入、不滚动、不导航、不刷新、不调用真实 AI、不打招呼、不交换/下载简历、不新增 Manifest 权限、不解除 `REAL_SEND_NOT_AUTHORIZED_M2B`。

## 2026-08-14：M2-A.3 图形详情截图采集取代详情 DOM 文本生产路线

- 状态：`GRAPHICAL_DETAIL_CAPTURE_POC_READY_OFFLINE`
- 背景：用户已通过真实页面外部证据确认候选人列表中的摘要字段仍可作为普通页面元素读取，但打开候选人详情后左侧主要正文被页面呈现为整体图形；继续修详情 DOM parser 会把问题继续推向猜测和过度 selector 调整。
- 决策：正式路线切换为 `DETAIL_DOM_TEXT_ROUTE_ABANDONED` 与 `LIST_DOM_SUMMARY_ROUTE_RETAINED`。列表 DOM 简介继续服务硬筛和候选摘要；详情正文改为用户手动打开详情后，由扩展提供图形区域选择、当前屏截图、裁剪预览和多段 volatile 会话。
- 决策：新增 `graphical_detail_capture_session.v1`，只保存匿名 region、状态、段数、像素尺寸、字节大小和持久化布尔；原始整屏截图只存在于一次 background 消息处理的瞬时内存，裁剪图只通过当前响应返回 Side Panel，并用 Blob/Object URL 在当前 Side Panel 内存展示。
- 决策：Manifest 增加最小 `activeTab` 权限用于 `chrome.tabs.captureVisibleTab` 当前活动标签页截图；仍禁止 `<all_urls>`、`downloads`、`scripting`、`debugger`、`cookies`、`webRequest` 和 `alarms`。离线验证不能证明真实 Chrome 截图权限行为，因此保持 `REAL_CHROME_CAPTURE_PERMISSION_NOT_VERIFIED`。
- 决策：本轮不实现 OCR、视觉 AI、真实 AI、自动滚动、自动点击、截图下载、截图导出、截图持久化、selector 冻结或 M2-B 行为；截图本体不得进入 `chrome.storage.*`、脱敏报告、导出 JSON、日志、SQLite、项目文档或网络请求。
- 安全边界：真实 BOSS 页面未访问，真实截图未采集，`real_selector_frozen=false`，`M2B_NOT_AUTHORIZED`，`REAL_SEND_NOT_AUTHORIZED_M2B` 保持不变。

## 2026-08-15：M2-A.3 一次性无截图渲染源验证

- 状态：`ONE_TIME_RENDER_SOURCE_PROBE_READY_OFFLINE`
- 背景：真实 Chrome 已确认候选人详情主体呈现为图形，DOM 字段 reader 不能稳定读取详情正文；截图路线已经运行到 `CAPTURE_PERMISSION_UNAVAILABLE`，本轮不继续修截图授权，而是验证页面本身是否通过同源 Fetch/XHR 或 Canvas 2D 绘制暴露可匿名归约的文字源。
- 决策：新增 `render_source_probe_main.js` 作为 MAIN world `document_start` 休眠探针，只在用户显式点击开始后观察页面本来发生的同源 Fetch/XHR response clone 和 Canvas 2D `fillText`/`strokeText`。探针不得主动发起请求、修改响应、消费页面原 Response、读取 DOM 正文、截图、OCR、AI、点击、滚动、导航或刷新。
- 决策：新增 `render_source_probe_bridge.js` 作为 isolated bridge，只接受固定 namespace/schema/session nonce 的 MAIN message，并用严格 allowlist 把匿名 summary 发给 background；最终结论由 background 根据匿名计数推导，页面不能直接声明成功。
- 决策：新增 `render_source_probe_session.v1`，只保存在 background volatile memory 和当前 Side Panel 内存；清除、导航、切换标签或结束后不写 storage、不生成 consumed、不进入校准报告或 selector evidence。response body、Canvas 原文、URL/query/header/body、Cookie、Token、Authorization、Storage、HTML、selector、class/id、字段值和候选人信息均不得持久化或展示。
- 决策：Manifest 不新增权限，只增加精确 `https://*.zhipin.com/*` 下的 MAIN/document_start content script 和 isolated bridge；继续禁止 `<all_urls>`、`debugger`、`webRequest`、`scripting`、`cookies`、`downloads` 和 `alarms`。
- 安全边界：真实 BOSS 页面未访问，真实 render source probe 未运行，真实截图未采集，OCR/视觉 AI/真实 AI 未调用，`real_selector_frozen=false`，`M2B_NOT_AUTHORIZED`，`REAL_SEND_NOT_AUTHORIZED_M2B` 保持不变。

## 2026-08-15：M2-A.3 候选人详情 Canvas 像素直采

- 状态：`DIRECT_RESUME_CANVAS_CAPTURE_READY_OFFLINE`
- 背景：真实页面结构已确认候选人详情主体为 `div#resume > canvas#resume`，外层高度约 2848px、当前 Canvas 缓冲区约 616x871；render source 验证结果为 `same_origin_response_count = 6`、`candidate_structure_match_count = 0`、`canvas_text_draw_count = 0`、`NO_READABLE_TEXT_SOURCE_FOUND`。DOM 文本、同源结构化响应和 Canvas 文字绘制路线均不能作为详情文字读取主线。
- 决策：当前默认路线切换为 `DIRECT_RESUME_CANVAS_PIXEL_ROUTE_SELECTED`：content script 只解析当前可见且唯一的 `div#resume > canvas#resume`，调用 `canvas.toBlob("image/png")` 取得当前画面；background 只在 service worker volatile memory 中保存有序图片段；Side Panel 用 Object URL 显示多段预览，用户手动滚动详情后再次采集下一段。
- 决策：新增 `canvas_detail_capture_session.v1` 和 `resume_canvas_frame.v1`，所有响应携带 schema、session/request id、状态和 reason code；background 做 in-flight 门禁、active tab 不变校验、大小上限、总字节上限、精确重复帧拒绝、完成/撤销/清除和 tab 切换/导航清空。Side Panel 的状态文案、按钮状态和 handler guard 统一来自 canonical canvas snapshot。
- 决策：旧 `captureVisibleTab` / `graphical_detail_capture_session.v1` 截图链不再作为默认 UI 入口，仅作为 dormant fallback 保留；`activeTab` 权限因该 fallback 仍有生产代码消费者而暂时保留，不新增 `<all_urls>`、`downloads`、`scripting`、`debugger`、`cookies`、`webRequest` 或 `alarms`。
- 安全边界：本轮不访问真实 BOSS 页面、不执行真实截图或真实 Canvas 采集、不点击、不输入、不自动滚动、不导航、不刷新、不调用 OCR/视觉 AI/真实 AI、不打招呼、不交换或下载简历、不冻结 selector、不进入 M2-B。Canvas 图片不得写入 `chrome.storage.*`、SQLite、文件、日志、脱敏报告、导出 JSON、剪贴板、网络或 AI 请求；只允许当前扩展会话内存和当前 Side Panel 预览短暂持有。
## 2026-08-19：客户反馈功能的边界

- 状态：`ACCEPTED_IMPLEMENTED_OFFLINE`
- 岗位配置采用 profile 集合：每个 profile 有用户可见名称、稳定 profile key、完整岗位设置和 `DEVICE`/`SESSION` 保存模式；当前 active profile 才是 AI 调用使用的岗位。设备模式进入 `chrome.storage.local`，会话模式进入 `chrome.storage.session`，不使用 sync。
- Side Panel 表单编辑只保存在内存，切换已保存岗位前必须由用户选择保存、放弃或取消；AI 优化岗位要求只生成可编辑草稿，不自动提交，且 prompt 禁止添加用户未表达条件。
- Key 缺失、配置成功、失败和岗位保存结果都使用可见反馈；状态反馈不展示 Key、长度、前后缀、Authorization 或完整请求响应。
- 候选人定位是显式用户触发的当前列表内辅助动作：先使用本次读取会话 key，key 不匹配时才用姓名加至少两个独立可见字段；重名无法唯一确认时拒绝，唯一允许的页面动作是滚动到卡片并短暂高亮。
- 验证：本轮只做离线测试和静态检查，真实 BOSS、真实 DeepSeek 和真实定位未执行；M2-B 仍未授权。
## 2026-08-21：M2-A.6F/V1 AI 评分与沟通建议安全收口

- 状态：`IMPLEMENTED_OFFLINE_VERIFIED`
- 背景：用户反馈二分类筛选后推荐沟通比例过高，单纯增加评分不能解决沟通效率问题，因此结果同时需要 0-100 沟通优先级评分、建议沟通方向和着重确认点。
- 决策：AI 返回协议升级为 `candidate_list_ai_prescreen_result.v4`。`match_score` 为 0-100 整数，仅表示当前职业证据下的沟通优先级，不表示录用概率；`CLEAR_MISMATCH` 必须低于 40，75 分以上必须有至少两条直接职业证据。`RECOMMEND_CONTACT` 不因低分被静默转换为业务淘汰，低分候选人仍由用户人工决定是否沟通。
- 决策：每条合法结果可带 1-4 条 `communication_directions` 和 1-4 条 `confirmation_points`；建议只能围绕岗位与职业信息，不得提出年龄、性别、民族、婚育、健康、家庭等敏感属性问题。Side Panel 在当前候选人卡内显示评分、层级、沟通方向和确认点，不恢复全局大表或完整 AI payload。
- 决策：完成结果缓存复用必须同时满足 v4 schema、当前 `session_candidate_id`、完成状态、完整 reason/reason_tags/evidence/guidance、输入 fingerprint 和隐私校验；旧 schema、缺字段、非法归一化形态、错 ID、敏感键或联系方式缓存一律重新请求。沟通建议在字符截断前检查敏感属性，避免敏感词位于截断边界后绕过校验。
- 安全边界：候选人字段和 AI 结果仍只允许存在于 content response、background volatile memory 和当前 Side Panel；不写 Storage、文件、日志、报告或未经允许的网络。真实 BOSS、真实 DeepSeek、真实评分效果和真实 Chrome UI 尚未验收；不进入 M2-B，不冻结 selector，保持 `real_selector_frozen = false`、`M2B_NOT_AUTHORIZED` 和 `REAL_SEND_NOT_AUTHORIZED_M2B`。
