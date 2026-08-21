# Tasks

## 2026-08-20：多 AI 服务配置

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_AI_PROVIDER_RETEST`。
- 已实现：DeepSeek、OpenAI、Moonshot/Kimi、智谱 GLM、通义千问和自定义 OpenAI-compatible 服务目录；每项独立保存 URL、模型、Key 和 DEVICE/SESSION 模式；已配置项可直接切换活动服务，未配置项不覆盖后台选择。
- 已实现：内置 host 使用静态权限；自定义/改写 URL 经过公网 HTTPS 校验并按规范化 origin 请求可选权限。权限不可用或被拒绝、URL 不安全、模型为空时 fail closed。
- 已实现：清除活动服务后确定性回退；全部清除后回到 DeepSeek 未配置状态；旧 DeepSeek Key 保持兼容；Key 不返回 Side Panel、不写 `storage.sync`、日志或候选人数据。
- 待真实复验：重新加载扩展 -> 分别配置两个测试服务 -> 直接切换已配置服务且不重输 Key -> 运行一位脱敏测试候选人的 AI 筛选 -> 核对实际请求服务；自定义 URL 需核对浏览器只提示对应 origin。
- 未运行：真实 BOSS 页面、真实 AI、真实 Key、招聘动作、selector 冻结和 M2-B。

## 2026-08-19：客户反馈跟进

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_RETEST`
- 已实现：DeepSeek Key 缺失顶部提示与配置入口；已配置时横幅按 `hidden` 契约隐藏；岗位配置支持多个命名 profile、当前岗位选择、设备/会话保存、保存/放弃/取消切换保护；岗位要求 AI 优化使用岗位名称、目标关键词和原始要求共同生成独立可编辑草稿，采用后才写回原字段；岗位表单按基线签名判断 dirty，空白新岗位不误报未保存；候选人卡支持当前列表内稳定键定位和同名多字段回退定位；保存和失败均有 Side Panel 反馈。
- 优化边界：岗位名称、目标关键词和岗位要求全部作为用户输入数据发送给 Provider；不因岗位名称或关键词自行扩充未明确的招聘条件；岗位名称/关键词单独存在时允许生成草稿，全空时明确拒绝。
- 布局收口：配置区已按内容密度改为左宽右窄，DeepSeek 卡片不再跟随岗位卡片拉伸；DeepSeek 表单纵向排列，教程入口位于底部，标题状态以绿色勾/红色叉呈现且不显示模型名；岗位保存说明和关键词规则改为可访问的图标展开控件。720px 以下自动上下排列，待真实 Chrome 复验宽屏和窄 Side Panel 的视觉间距。
- 安全边界：定位仅在用户明确点击后对当前活动列表执行 `scrollIntoView` 和短暂高亮；不导航、不翻页、不打开详情、不发送消息；不新增 Manifest 权限；候选人字段和 AI 数据存储边界不变。
- 离线证据：Node standalone 覆盖多岗位 DEVICE/SESSION 保存、已配置/未配置横幅、岗位名称/目标关键词/岗位要求进入优化请求、独立草稿的生成/采用、空白新岗位和基线恢复不触发切换确认、岗位反馈、Side Panel 定位按钮；列表 reader fixture 覆盖稳定键、姓名加两字段回退和重名不唯一拒绝；background 到当前 tab 的定位消息链覆盖一次发送和 session key 传递。
- 待真实复验：重新加载扩展 -> 打开/刷新 BOSS 列表 -> 读取候选人 -> 配置多个岗位和 Key -> 切换当前岗位 -> 运行 AI -> 在候选人卡点击“在当前 BOSS 列表中定位”，确认只滚动并高亮对应卡片。
- 未授权：真实 DeepSeek 批量调用、自动筛选、真实打招呼、回复/简历流程和 M2-B。

## 2026-08-18：M2-A.6P 逐候选人渐进式 AI 筛选

- 状态：`PROGRESSIVE_SINGLE_CANDIDATE_SCREENING_READY_OFFLINE`；等待真实 Chrome/DeepSeek 渐进复验。
- 已完成：每次 DeepSeek 请求只带一位候选人；初始请求与 contract repair 共享全局最多 2 个并发槽位；候选人按排队、初始请求、repair、完成/失败实时更新，首个完成结果可在整轮完成前由 `GET_STATUS` 和匿名进度事件读取。
- 已完成：background 使用 run ID、generation 和候选人 ID 合并结果，清空列表取消旧 run；Side Panel 保持单卡、稳定候选人选择、优势折叠和无业务动作导航，迟到状态不会切换当前候选人。
- 测试：Node standalone 覆盖单候选人 payload、两并发上限、首个结果提前可见、repair 与传输失败隔离、进度事件脱敏、清空后的迟到 run、当前选择保护；82 项 Python unittest、compileall、两个 Node 入口和语法检查通过。
- 保护边界：`candidate_list_ai_prescreen_input.v2`、`candidate_list_ai_prescreen_result.v3`、列表 reader、PII 脱敏、DeepSeek Key 存储、图文教程和 M2-B 不变；进度只存在 volatile memory，不使用流式 JSON，不恢复大 AI 统计模块。
- 真实验收：`REAL_CHROME_PROGRESSIVE_RETEST_NOT_RUN`、`REAL_DEEPSEEK_PROGRESSIVE_RETEST_NOT_RUN`；不访问真实 BOSS、不调用真实 DeepSeek、不执行页面动作。

## 2026-08-18：DeepSeek API Key 本地图文教程

- 状态：`ILLUSTRATED_DEEPSEEK_KEY_TUTORIAL_READY_OFFLINE`
- 已完成：将 `deepseek_key_tutorial.html/.css` 更新为快速步骤 + 九步图文教程；九张本地 PNG 具备中文 alt、懒加载和响应式显示。
- 已完成：登录二维码、余额/消费/请求/Token、账户/手机号片段和完整 API Key 均已覆盖或裁切；教程不包含原始截图、Key、脚本、网络请求或扩展权限变化。
- 已完成：底部 API Keys 和 DeepSeek 官网入口使用新标签页和 `noopener noreferrer`，DeepSeek 官网为最后一个外链。
- 验收：82 项 Python unittest、compileall、两个 Node 入口、全部扩展 JS 语法、140 个 tracked JSON、Manifest/host、HTML/素材/外链、隐私/动作边界、UTF-8/乱码、diff 检查和发送总闸均通过；真实 Chrome、真实 DeepSeek 和真实 Key 不运行。
- 下一步：本地提交后，由用户在扩展中打开教程确认九步图文可读；不访问 BOSS，不调用 DeepSeek，不进入 M2-B。

## 2026-08-18：V1 真实使用收口

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_DEEPSEEK_RETEST`
- 已完成：活动“推荐/最新”列表识别、当前列表来源标记、无法唯一确认时 fail closed；保留 `li.card-item` 边界和会话去重。
- 已完成：DeepSeek contract repair 改为逐候选人串行、每人最多一次；repair 专用请求使用 `thinking: {"type":"disabled"}`，finish reason、多个结果和窄化 ID 回绑均有测试覆盖。
- 已完成：移除 DeepSeek 配置三行状态和独立 AI 统计模块；候选人卡内 AI 信息、分组按钮和单候选导航保留；新增本地 API Key 教程页和受信任后台打开消息。
- 验收：离线 Python/Node/compileall/JS/Manifest/JSON/隐私/页面动作/diff/发送总闸检查通过后提交本地 commit；真实 Chrome/DeepSeek 复验由用户手动执行，M2-B 仍未授权。
- 下一步：重新加载扩展，在“推荐”和“最新”列表各手动读取一次，验证来源与卡片累计；输入测试 Key 后验证 AI 初始请求、单候选 repair 和本地教程。不得自动点击候选人、打招呼或申请简历。

## 2026-08-18：DeepSeek 容错校验与定向 repair

- 状态：`DEEPSEEK_EVIDENCE_VALIDATOR_CONFLICT_FIXED_OFFLINE`；离线验证完成，等待真实 Chrome/DeepSeek 复验
- 范围：只修复真实 DeepSeek 返回被过严 validator 全部判失败的问题；不改变 v2/v3 schema、列表读取、关键词门槛、5 人批处理、PII、Key 存储或 M2-B。
- 实现：核心字段 `session_candidate_id`、`decision`、非空 `reason`、批次归属和隐私继续严格；reason 合法后最多安全截断到 600 字符；reason_tags/evidence 改为容错展示字段，evidence 最多 6 条、每条 160 字符，缺失或全部无效时从已批准字段生成 fallback。
- 实现：AI user payload 增加完整 `target_keywords`、`keyword_match_rule`，候选人增加 `matched_keywords`、`unmatched_keywords`；这些配置进入输入 fingerprint，但未通过本地关键词门槛的候选人仍不调用 AI。
- 实现：repair 使用独立 system prompt，携带每个待修复候选人的匿名 `validation_errors`；只 repair JSON/schema/ID/decision/reason 等核心错误一次，合法初始结果不覆盖，未修复候选人单独保留具体 `AI_REPAIR_*` reason code。
- 测试：Node standalone 增加 evidence 缺失/空值/字符串/非字符串/超长/自然归纳/隐私失败、reason 321-600 和超长截断、5 人混合批次、targeted repair 子集、匿名错误码、不同候选人 repair 错误隔离、prompt 简化和完整关键词 payload 覆盖；81 项 Python 单测、两个 Node 入口、compileall、扩展 JS 语法、tracked JSON、Manifest/隐私/动作边界、diff 检查和发送总闸通过。
- 保护边界：原始 AI response、完整 payload、候选人字段和 validation error 原文不写 Storage、日志、文件、报告或 console；真实 BOSS、真实 DeepSeek、页面动作、通信页面和 M2-B 继续不在范围内。
- 下一步：提交本地 commit；之后等待用户重新加载扩展，在真实 Chrome + 用户 Key 下手动复验，不自动批量运行。

## 2026-08-18：AI 筛选反馈质量增强

- 状态：`HUMANIZED_AI_SCREENING_FEEDBACK_READY_OFFLINE`
- 范围：只提升 DeepSeek 二分类理由的完整性、具体性和自然表达；增强关键词未达门槛的本地反馈；在 Side Panel 显示综合判断和结构化 evidence 分组。未新增通信页面，不改变候选人读取、关键词门槛、批处理、PII、Key 存储、contract repair 或 M2-B。
- 实现：reason 上限为 320 字符；prompt 要求推荐沟通说明总体判断、职业证据、未明确体现但不构成否决的信息和沟通建议，明确不匹配保留候选人优势并说明直接冲突；evidence 支持固定分类前缀且前缀后仍须命中输入事实；1 至 5 人批次使用有界动态输出预算。
- Side Panel：默认显示“综合判断”；证据按主要匹配点、主要不匹配点、候选人现有优势、资料中未明确体现和具体依据分组，空组隐藏、组内去重；短理由在本地做中性补充；关键词未达门槛显示命中数/规则/已命中/资料中未明确体现并明确未调用 AI。
- 验收：Node standalone 覆盖 prompt 禁止项、动态预算、固定前缀校验、短理由降级、AI 结果分组去重、关键词门槛调用次数为 0 和 Side Panel 无额外 runtime/content/Storage 动作；其余全量离线验证待完成后提交。
- 保护边界：不访问真实 BOSS、不调用真实 DeepSeek、不执行页面动作、不显示原始请求/响应/Key、不进入通信页面、不授权 M2-B；真实 Chrome/DeepSeek 复验待用户。

## 2026-08-18：V1 筛选控制与 DeepSeek 合同集中修复

- 状态：`IMPLEMENTED_OFFLINE_PENDING_REAL_CHROME_DEEPSEEK_RETEST`
- 范围：完成三种关键词命中规则、配置变化失效、DeepSeek v3 envelope/标签归一化、单候选人失败隔离、移除 BOSS 打开按钮、紧凑候选人操作、两层配置折叠和用户文案收口。
- 验收：Node standalone 覆盖规则命中/不调用 AI/指纹重跑、BOM/fence/包装/额外字段/敏感字段/缺 ID/直接数组逐候选人失败、配置折叠/规则提示/清空确认；Python Manifest 检查确认最小权限和旧链路删除；81 项 Python、Node、JS、JSON、隐私、动作边界和发送总闸验证通过，等待本地提交后由用户真实复验。
- 保护边界：不访问真实 BOSS、不调用真实 DeepSeek、不修改列表 reader/frame 路由、PII 脱敏、DEVICE/SESSION Key、候选人 volatile 边界或 M2-B；真实复验仍待用户。

## 当前任务

### V1 产品界面收口与 AI 输出协议 v3

- 状态：`SUPERSEDED_BY_2026_08_18_V1_REFINEMENT`
- 日期：2026-08-17
- 完成条件：Side Panel 顶部只显示产品名；配置默认折叠；候选人操作顺序固定为读取/追加、AI 筛选、清空；候选人按推荐沟通、不推荐、待筛选、处理失败分组；只渲染一张卡；当前候选人按稳定 `session_candidate_id` 跨 AI 更新保持；优势、AI 详情和统计默认折叠；AI v3 结果显示 1 至 3 个理由标签和具体判断理由。
- 当前证据：Node standalone 覆盖 46 人单卡导航、分组计数、关键词未命中与技术失败分组、当前候选人跨分组 AI 更新保持、理由可见、导航不产生 runtime/content/Storage 动作；v3 结果严格校验和单次 contract repair 继续覆盖。
- 保护边界：不改变列表 reader、frame 路由、关键词 OR 匹配、PII 脱敏、DEVICE/SESSION Key、批处理、部分结果、Manifest 或 M2-B；真实 Chrome、真实 DeepSeek 和真实页面动作未运行。
- 下一步：以本轮集中修复后的分支完成离线验证和提交，再由用户在真实 Chrome 手动复验“读取/追加”和“AI 筛选”。

### 历史基线：M2-A.6U AI 自动二分类与候选人界面压缩

- 状态：`SUPERSEDED_BY_V1`
- 日期：2026-08-17
- 完成条件（历史）：生产输入/输出升级为 v2；只允许 `RECOMMEND_CONTACT` 和 `CLEAR_MISMATCH`；信息不足但无明确冲突默认推荐沟通；技术失败保持 `AI_FAILED`；旧 v1 不静默复用；Side Panel 只渲染一张卡，双栏展示，AI 统计和候选人 AI 详情默认折叠，岗位 Key 自动生成并稳定复用。
- 当前证据：Node standalone 覆盖 v2 严格校验、旧/第三决策拒绝、置信度额外字段拒绝、年龄不进 payload、14 人等价场景 `10` 初始成功 + `4` 协议修复成功 + `0` 最终失败、缺失信息推荐、明确冲突不匹配、单卡导航、双栏、两处折叠、设置 job key 稳定复用；完整 Python/Node/JS/Manifest/隐私/动作边界验证通过。
- 保护边界：不改变列表读取、关键词 OR 匹配、5 人分批、部分结果保留、一次 contract repair、DeepSeek endpoint/model、Key DEVICE/SESSION、trusted contexts、候选人 volatile storage boundary 或 M2-B；真实 Chrome/DeepSeek 未运行。
- 下一步：用户重新加载扩展，在真实 Chrome 中验证 v2 自动二分类、统计折叠、双栏字段和单候选人详情；不自动批量运行，不进入 M2-B。

### M2-A.6F：DeepSeek 真实返回协议加固 + 单候选人 Side Panel 展示

- 状态：`DEEPSEEK_SINGLE_CONTRACT_REPAIR_READY_OFFLINE` / `SINGLE_CANDIDATE_PAGE_VIEW_READY_OFFLINE`
- 日期：2026-08-17
- 完成条件：历史 v1 协议与三分类策略已由 M2-A.6U 的 v2 协议 superseded；批处理、部分结果、contract repair 和单卡导航能力继续保留。
- 当前证据：Node standalone 覆盖 42 人拆为 `5x8+2` 的 9 个初始批次、BOM/单层 JSON fence、缺失/非法/重复/未知 ID、4+1 部分成功、repair 成功/失败、匿名 diagnostics、HTTP/网络/超时不 repair、单卡 46 人导航、重排/追加/移除、AI 更新保持选中项、优势折叠和导航无 runtime/内容脚本调用。
- 保护边界：不改变列表 reader、frame 路由、关键词匹配、PII 脱敏、DEVICE/SESSION Key、Manifest、真实 BOSS 动作、真实 DeepSeek 调用或 M2-B；原始响应、完整请求、候选人字段和认证信息不持久化、不输出。
- 下一步：完成全量离线验证并提交本地 commit；随后仅允许用户在真实 Chrome 中手动确认单卡展示和 DeepSeek 返回协议，不自动批量运行。

### M2-A.6R：DeepSeek API Key 本设备持久化

- 状态：`DEEPSEEK_KEY_DEVICE_PERSISTENCE_READY_OFFLINE`
- 日期：2026-08-17
- 完成条件：Side Panel 默认提供“记住在本设备（推荐）”，可切换“仅本次浏览器会话”；DEVICE/SESSION 分别使用 `chrome.storage.local`/`chrome.storage.session`，local 优先，保存/迁移/清除语义闭合；background 设置 `TRUSTED_CONTEXTS` 访问级别并拒绝 content-script sender；provider status、日志、UI 和响应不返回 Key 材料。
- 当前证据：Node standalone 覆盖默认 DEVICE、local/session 互斥写入、两种模式迁移、两者同时存在时 local 优先并清理 session、Side Panel 重开/service worker 重启/浏览器重启/扩展重载模拟、trusted sender 拒绝、DeepSeek Authorization 使用 DEVICE Key、清除后 fetch=0、候选人与 AI 数据仍不写入存储；81 项 Python unittest、Python compileall、两个 Node 入口、12 个扩展 JS 语法检查、tracked JSON、Manifest、隐私/动作边界和发送总闸检查通过。
- 保护边界：不使用 `chrome.storage.sync`；不修改列表读取、关键词匹配、PII 脱敏、批处理、严格校验或 M2-B；真实 DeepSeek 和真实 Chrome 验收未运行。

### M2-A.4：已加载列表卡片批量读取

- 状态：`REAL_CHROME_VERIFIED`
- 日期：2026-08-17
- 完成证据：真实 Chrome 已确认列表发现、frame 路由、列表值流、已加载卡片批量读取、用户手动滚动后追加和会话去重通过；用户实测首次读取 15 人，手动滚动后累计 45 人，追加/去重正常。
- 当前保护：`#recommend-list`、`li.card-item`、frame 路由、消息链、Side Panel 列表展示和 volatile collection session 不在 M2-A.6 中继续改动。

### M2-A.5：关键词预选 + 匿名 AI 初筛

- 状态：`KEYWORD_AI_PRESCREEN_READY_OFFLINE`
- 日期：2026-08-17
- 完成条件：Side Panel 提供岗位要求和目标关键词；background 通过 `RUN_KEYWORD_AI_PRESCREEN` 调用 `browser_extension/ai_prescreen.js`；关键词预选只读取允许字段；只有关键词命中候选人进入 `candidate_list_ai_prescreen_input.v1`；provider 结果必须通过 `candidate_list_ai_prescreen_result.v1` 严格校验后映射回当前会话候选人；结果只在 background volatile memory 和当前 Side Panel 展示。
- 当前证据：离线测试覆盖关键词分隔/去重/英文大小写、0 关键词不调用 provider、0 命中不调用 provider、45 人列表只发送 11 个命中候选人、批处理上限（M2-A.6F 已收敛为 5 人）、schema/非 JSON/非法枚举/未知候选人/evidence 泄漏失败、未变化输入复用缓存、岗位要求变化重新调用、并发双击门禁、Side Panel click -> background -> provider -> validator -> UI 渲染链路。
- 安全边界：不访问真实 BOSS 页面、不点击候选人、不自动滚动、不打招呼、不申请或下载简历、不调用真实 AI、不写候选人字段、AI payload 或 AI 结果到 Storage、SQLite、日志、报告、文件、网络或持久缓存。
- 下一步：用户重新加载扩展，在推荐列表读取/追加当前已加载候选人，填写岗位要求和目标关键词，点击“对匹配候选人执行 AI 初筛”，确认关键词命中统计与 provider 未配置/测试 provider 结果显示正确。

### M2-A.6：真实 AI Provider 配置与授权门禁

- 状态：`SUPERSEDED_BY_M2_A6R_DEVICE_SESSION_KEY_MANAGEMENT`
- 日期：2026-08-17
- 完成条件：Side Panel 提供 DeepSeek API Key 配置；provider 接入、allowlist serializer、二次 PII 脱敏、严格结果校验和批处理保持有效；Key 存储方式由后续 M2-A.6R 统一管理。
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
