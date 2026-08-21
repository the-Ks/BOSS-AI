# 014 - BOSS AI 筛选助手

本项目当前定位为 **BOSS 自动化单体 Chromium 扩展**。唯一正式用户入口是扩展 Side Panel；Python Dashboard、CDP、旧 popup、DOM 校准、截图、Canvas 和渲染源诊断均不再是最终用户运行前置条件。

## V1 产品路线

```text
用户手动滚动 BOSS 候选人列表
-> 读取/追加当前已加载列表卡片
-> 本地关键词命中规则（任意 1 个 / 至少 2 个 / 全部）
-> 当前选定 AI 服务的二分类筛选 + 0-100 岗位匹配评分
-> 推荐沟通 / 不推荐 / 待筛选 / 处理失败分组
-> 展示综合判断、评分、分组证据、沟通方向和确认点
-> 用户人工决定下一步
```

当前 V1 已完成离线代码闭环：读取当前可见且处于活动状态的 BOSS 候选人列表中的全部已加载有效卡片，将字段保存在本次扩展会话 volatile memory 中；随后按用户配置的关键词命中规则做本地筛选。读取器优先识别活动的“推荐”或“最新”列表，记录 `source_list_type` 为 `RECOMMEND`、`LATEST` 或 `UNKNOWN_ACTIVE_LIST`，不会自动点击或切换页面。达到规则的候选人在用户点击后进入当前选定 AI 服务的二分类筛选，结果按稳定候选人键分组并显示具体理由、0-100 岗位匹配评分、建议沟通方向和着重确认点。评分只用于沟通优先级，不表示录用概率；Side Panel 默认只渲染一张候选人卡，用户通过分组和上一位/下一位查看；真实沟通、简历申请、完整简历解析、终筛推荐等级和通知交付均未启用。

## V1 当前能力

- Manifest V3 Side Panel 初始化、设置保存和当前活动 BOSS 标签页读取路由。
- 用户点击“读取/追加当前已加载候选人”后，background 获取当前活动 BOSS tab，content script 调用 `list_card_reader.js`。
- `list_card_reader.js` 保留已确认的 `li.card-item` 卡片边界；读取时按可见列表容器和活动“推荐/最新”标签选择当前列表，`#recommend-list` 仍作为已知推荐根节点的兼容信号，不再把它当作所有页面状态的唯一入口。
- 真实 Chrome 已确认列表发现、frame 路由和列表值流通过；M2-A.4 真实验收为首次读取 15 人、用户手动滚动后累计 45 人、追加和会话去重正常。
- 页面明确空列表时返回 `EMPTY_LIST`；否则 0 张不再视为成功：当前列表缺失返回 `CURRENT_CANDIDATE_LIST_ROOT_NOT_FOUND`，当前列表无卡片返回 `CURRENT_CANDIDATE_CARD_NOT_FOUND`，多个可见列表无法由活动标签唯一确认时返回 `CURRENT_CANDIDATE_LIST_AMBIGUOUS`；只有明确空列表证据才返回 `EMPTY_LIST`。
- Side Panel 顶部显示产品名；未配置活动 AI 服务时显示非阻断提示和“配置”按钮。岗位配置和 AI 服务配置收在默认折叠的“配置”中，不提供打开/复用 BOSS 页面按钮。候选人操作顺序固定为读取/追加 -> AI 筛选 -> 清空。
- Side Panel 展示本次页面已加载、本次新增、本次更新、当前会话累计、缺失/截断/不确定状态；候选人按推荐沟通、不推荐、待筛选、处理失败分组，区域只渲染一张详情卡，通过顶部和底部“上一位/下一位”在内存中切换，重排或 AI 状态更新不改变当前选中候选人。
- 配置区在宽屏下按内容密度分配空间：岗位与关键词编辑区较宽，AI 服务区较窄且按自身内容收缩，不再被左侧卡片的高度拉伸；Side Panel 较窄时两张配置卡自动上下排列。“保存到本设备”说明和关键词命中规则默认收起，由紧邻字段的图标按钮展开；规则无效时自动展开错误说明。
- 单张候选人卡按基本信息、求职期望、技能标签、优势简介、工作经历、教育经历和关键词/AI 判断分区；优势简介默认折叠，页面不显示完整 AI 请求体、响应体、原始 JSON、诊断对象、API Key 或 Authorization header。
- Side Panel 提供纵向“AI 服务配置”：供应商、API URL、模型、API Key、保存方式、保存和清除依次排列；标题旁以绿色勾或红色叉显示活动服务配置状态。Key 不回显，不显示首尾字符；DeepSeek 被选中时才显示其本地九步图文教程。
- 岗位配置支持多个命名岗位；岗位名称为空时使用岗位名称，否则要求用户填写名称。当前选中的岗位才会用于 AI 筛选；“保存到本设备”默认勾选，取消后只保存到当前浏览器会话。编辑中的岗位切换到其他已保存岗位前会要求保存、放弃或取消，避免覆盖未保存内容。保存成功或失败均在 Side Panel 显示反馈。
- AI 服务配置支持 DeepSeek、OpenAI、Moonshot/Kimi、智谱 GLM、通义千问和自定义 OpenAI-compatible 服务。已配置的服务可直接切换为当前活动服务，不需要重新输入 Key；未配置服务只打开对应配置表单，不会改变后台活动服务。内置服务使用静态 host 权限，自定义服务仅接受公网 HTTPS Chat Completions 地址，并在保存时按规范化 origin 请求可选 host 权限。
- 岗位要求旁提供带提示的 ✦ 图标按钮。AI 结果显示在岗位要求下方独立的“AI 优化草稿”编辑区，原岗位要求不会被自动覆盖；用户编辑后点击“采用草稿”才会写回岗位要求，再由用户保存。优化请求同时使用用户填写的岗位名称、目标关键词和岗位要求；三者都是用户明确输入，模型只能整理这些信息，不得推导或补充未提出的技能、年限、学历、地点、薪资、行业或其他条件。已配置 Key 时缺失提示横幅会隐藏，岗位和 Key 操作成功或失败均有明确界面反馈。
- 岗位表单以规范化的当前表单签名和已加载基线比较 dirty 状态；新建空白岗位默认不算未保存修改，用户改动后恢复到原值也不会误触发切换确认。
- 已完成 AI 筛选的候选人卡右上角提供“在当前 BOSS 列表中定位”。定位只在当前活动 BOSS 列表中查找并滚动到匹配卡片、短暂高亮；优先使用当前会话候选人键，回退时要求姓名与至少两个独立可见字段一致，重名且无法唯一确认时不执行动作，不导航、不翻页、不打开详情、不发送消息。
- Side Panel “关键词与 AI 筛选”：岗位名称/工作地点可选，目标关键词/岗位要求必填；关键词规则支持 `MATCH_ANY_ONE`、`MATCH_AT_LEAST_TWO`、`MATCH_ALL`，配置不足时显式阻止运行；岗位 Key 不对普通用户显示，由后台自动生成并稳定复用；候选人卡内保留关键词命中和 AI 判断信息，不再提供独立的全局 AI 统计模块。
- `browser_extension/ai_prescreen.js` 提供关键词拆分去重、三种命中规则、二次 PII 脱敏、allowlist payload、OpenAI-compatible provider adapter、v4 核心字段校验与展示字段容错。生产请求每次只带 1 位候选人，最多 2 个初始或 repair 请求全局并行；每位候选人最多一次初始请求和一次定向 contract repair，结果按候选人独立完成并实时发布进度。DeepSeek repair 保留 `thinking: {"type":"disabled"}`，其他供应商不发送该专用参数；所有供应商均不做传输层自动重试。同一会话未变化输入只复用与当前候选人 ID、输入 fingerprint 和 v4 完整结构一致的结果，旧 schema、缺字段、隐私字段或错 ID 缓存会重新请求；筛选配置变化使旧 volatile AI 结果失效，失败 fail closed。核心失败按候选人保留匿名 `AI_RESPONSE_*` / `AI_REPAIR_*` reason code，Side Panel 技术详情同时显示“失败阶段”和“原因代码”，不显示原始响应。
- AI 反馈要求自然、具体且不把资料缺失写成候选人能力缺失：`match_score` 是 0-100 整数，只用于沟通优先级，不表示录用概率；`CLEAR_MISMATCH` 必须低于 40，75 分以上必须有至少两条直接职业证据。推荐沟通理由尽量包含总体结论、技术/经验证据和未明确体现项；`communication_directions` 与 `confirmation_points` 各提供 1-4 条职业相关建议，不得包含年龄、性别、婚育、健康等敏感属性。`reason` 非空且隐私安全时最多安全截断到 600 字符；`reason_tags` 缺失或脏值由本地 fallback；`evidence` 最多保留 6 条、每条最多 160 字符，缺失/超长/非字符串/无法逐字命中时安全归一化或本地生成，不再以伪精确字符串命中作为整位候选人的失败条件。Side Panel 仍按“主要匹配点 / 主要不匹配点 / 候选人现有优势 / 资料中未明确体现”分组展示。
- 关键词未达门槛时显示命中数、规则、已命中关键词和资料中未明确体现的关键词；结果明确说明未调用 AI，不代表候选人一定不具备其他能力。单候选人请求的输出预算固定为 2200，不使用流式 JSON，不做传输层自动重试。
- AI 输入协议固定为 `candidate_list_ai_prescreen_input.v2`，输出协议固定为 `candidate_list_ai_prescreen_result.v4`；解析允许 BOM、单层 JSON fence、一次额外 JSON 字符串层、直接数组以及 `data.results`/`result.results` 包装。AI user payload 同时包含完整 `target_keywords`、`keyword_match_rule`，每位候选人包含 `matched_keywords` 和 `unmatched_keywords`。每条结果最终只保留 `session_candidate_id`、二分类 `decision`、`match_score`、1 至 3 个去重短 `reason_tags`、具体 `reason`、`evidence`、`communication_directions` 和 `confirmation_points`；核心字段继续严格校验，展示字段安全容错。正常核心协议错误只对未完成候选人逐一发送一次带匿名字段级 `validation_errors` 的定向 repair；repair 只接受唯一目标候选人的结果，多个结果或响应截断均 fail closed；鉴权、额度、限流、HTTP 500、网络和超时不重试，单个候选人失败不清空同批有效结果。
- 所有 AI 请求只能由 background service worker 发起。DeepSeek 预设使用 `https://api.deepseek.com/v1/chat/completions` 和 `deepseek-v4-flash`；其他服务使用各自已保存配置。测试使用注入 fake fetch 和 deterministic fake provider，本仓库验证未调用真实 AI 服务。
- 渐进式执行：用户点击“AI 筛选”后立即得到运行确认；候选人进入 `QUEUED`、`INITIAL_REQUESTING`、`REPAIRING`、`COMPLETED` 或 `FAILED`，首个完成结果可在整轮结束前出现在当前候选人卡。进度事件只携带匿名计数、run ID 和状态，保存在 background/Side Panel volatile memory；清空列表会取消旧 run，迟到结果不能覆盖新 run。

## DeepSeek API Key 本地图文教程

`browser_extension/deepseek_key_tutorial.html` 是扩展内打开的本地图文教程，按九步说明：进入 API 开放平台、登录、确认余额、按需充值、进入 API keys、创建 Key、填写名称、复制一次性显示的 Key、回到扩展保存。完整步骤使用 `browser_extension/assets/deepseek-key-tutorial/` 下的九张本地 PNG，图片响应式显示，不依赖远程图片、脚本、iframe、Storage 或网络请求。

教程素材已做不可恢复的像素脱敏：登录二维码被不透明覆盖，余额/消费/请求/Token/账户信息被裁切或覆盖，完整 API Key 被完全遮罩；仓库不包含原始截图、真实 Key 或附件文件名。页面底部保留 DeepSeek API Keys 入口和 [DeepSeek 官方网站](https://www.deepseek.com/) 入口，外链在新标签页打开并使用 `noopener noreferrer`。本教程不改变 Manifest、候选人读取、关键词筛选、AI contract repair 或 M2-B 边界。

## AI 服务配置

- 内置服务：DeepSeek、OpenAI、Moonshot/Kimi、智谱 GLM、通义千问。
- 自定义服务：填写公网 HTTPS 的 OpenAI-compatible Chat Completions URL 和模型名；扩展会规范化到 `/chat/completions`，拒绝环回、私网、保留地址、凭据、查询参数和片段。
- Key 保存：DEVICE 写入 `chrome.storage.local`，SESSION 写入 `chrome.storage.session`；两者都限制为 `TRUSTED_CONTEXTS`，不写入 `storage.sync`。状态和日志不返回 Key、长度、前缀或后缀。
- 只有当前选定且已配置的服务会被 AI 筛选和岗位要求优化使用；供应商切换不读取 BOSS 页面、不改变候选人会话，也不触发 AI 请求。


## V1 当前列表来源与卡片边界

```text
CONFIRMED_CARD_BOUNDARY = li.card-item
GREETING_ANCHOR_DISCOVERY_REMOVED
LIST_CARD_FIELDS_READ_RELATIVE_TO_LI
REAL_CHROME_LIST_CARD_DISCOVERY = PASS
REAL_CHROME_FRAME_ROUTING = PASS
REAL_CHROME_LIST_VALUE_FLOW = PASS
```

活动列表读取在可见的 `li.card-item` 所属列表容器之间选择：活动的“推荐”或“最新”标签必须能唯一指向一个列表；如果只有一个有效可见列表则直接使用；多个列表无法确认时返回 `CURRENT_CANDIDATE_LIST_AMBIGUOUS`，不猜测。`#recommend-list` 仍作为已知推荐根节点的兼容信号和空列表证据，不强制替代活动列表。读取器不做全页“打招呼”文本锚点扫描、button/a/role/tabindex 多入口探测、祖先边界评分或结构候选合并。所有字段只在当前 `li.card-item` 内相对读取；`.btn-greet` 仅作为卡片内控件存在性，不点击、不采集为候选人字段。
## 列表卡片字段范围

第一阶段只允许使用候选人列表卡片当前可见内容：

- 年龄、工作年限、学历
- 求职状态
- 期望城市、期望岗位、期望薪资
- 优势简介
- 技能标签
- 最近公司及岗位摘要
- 学校及专业摘要

期望城市和期望岗位来自当前卡片内 `.expect-wrap .content .join-text-wrap > span` 的前两个有效 `span`，忽略 `<i>` 分隔节点；期望薪资优先读取当前卡片内 `.salary-wrap`，无命中时仅接受当前卡片可见叶节点中的完整薪资格式或“面议”。活跃状态已退出本阶段生产 schema、Side Panel 和未来列表筛选输入。

字段状态固定为：

```text
PRESENT
MISSING
TRUNCATED_OR_PARTIAL
AMBIGUOUS
```

缺失、截断或语义不确定且没有明确职业冲突时默认 `RECOMMEND_CONTACT`；只有明确岗位、技术、地点、薪资、到岗状态或用户职业条件冲突时才进入 `CLEAR_MISMATCH`。

## AI 筛选协议

- 输入 schema：`candidate_list_ai_prescreen_input.v2`。
- 输出 schema：`candidate_list_ai_prescreen_result.v4`，顶层数组为 `results`。
- 一次 AI 的定义：一次当前供应商 HTTP 请求只包含一位候选人；同一候选人的初始请求和最多一次 contract repair 分别计数，repair 不是新的业务筛选。
- 并发与进度：全局最多 2 个 AI 请求同时在途；Side Panel 通过 volatile `AI_SCREENING_PROGRESS_UPDATED` 接收总数、排队、处理中、完成、失败和关键词跳过计数，不写 Storage、不含候选人字段或原始 AI 内容。
- DeepSeek endpoint：`https://api.deepseek.com/v1/chat/completions`。
- DeepSeek model：`deepseek-v4-flash`。
- 关键词分隔支持英文逗号、中文逗号、英文/中文分号和换行；英文匹配不区分大小写，中文使用普通包含匹配；去空、去重。
- 关键词匹配字段仅限：`expected_position`、`expected_summary`、`advantage_summary`、`skill_tags`、`work_experience`、`education_experience`。
- AI 输入候选人字段仅限：`session_candidate_id`、工作年限、学历、求职状态、期望城市/岗位/薪资、期望摘要、优势简介、技能标签、工作/教育经历、`matched_keywords`、`unmatched_keywords`、缺失字段、截断字段；年龄、姓名、头像、性别、民族、婚育、照片和平台身份信息不进入 AI payload。
- AI 输出核心字段中 `session_candidate_id` 必须属于当前批次，`decision` 只允许 `RECOMMEND_CONTACT`、`CLEAR_MISMATCH`，`match_score` 必须是 0-100 整数，`reason` 必须是非空字符串且通过隐私检查；`CLEAR_MISMATCH` 分数必须低于 40，75 分以上必须有至少两条直接职业证据。reason 通过后最多安全截断到 600 字符。`reason_tags`、`evidence`、`communication_directions` 和 `confirmation_points` 是展示增强字段，分别最多 3 个、6 条、4 条和 4 条；缺失或脏值按字段规则安全归一化，敏感属性建议、隐私泄漏、陌生 ID 和核心字段错误仍 fail closed。缓存复用还要求 v4 完整结果、当前候选人 ID 和输入 fingerprint 全部一致；普通多余字段通过隐私扫描后按 allowlist 丢弃。
- 未配置关键词、0 人达到命中规则、API Key 未配置、AI 服务鉴权/额度/限流/HTTP/超时/网络、空响应、非法 JSON、schema 错误、非法枚举、缺失/重复/未知候选人核心结果和隐私检查失败均 fail closed，不会默认通过，也不会清空当前候选人列表；已知核心错误使用具体匿名 reason code，`AI_*_RESULT_INVALID` 只作为最后兜底。

## 隐私与数据生命周期

- 候选人字段值只允许存在于 `content response -> background volatile memory -> 当前 Side Panel`。
- 各 AI 服务 API Key 默认保存到 `chrome.storage.local` 的设备模式，也可切换为 `chrome.storage.session` 的本次会话模式；两者均只允许在 background trusted context 访问，绝不写入 `chrome.storage.sync`、SQLite、文件、日志、console、错误详情、JSON 导出或候选人 payload。保存、迁移、活动服务切换和清除均由可信 Side Panel 消息完成，状态响应不返回 Key、长度、前缀或后缀。
- 候选人字段值、AI payload 和 AI 结果不写入 `chrome.storage.local`、`chrome.storage.session`、`chrome.storage.sync`、SQLite、日志、JSON 报告或文件。只有用户显式点击 AI 筛选且当前服务 Key 已配置时，二次脱敏 payload 才会发往已授权的当前服务 host。
- Side Panel 提供“记住在本设备（推荐）”和“仅本次浏览器会话”两种保存方式；设备模式跨 Side Panel、service worker 和浏览器重启保留，会话模式在浏览器会话结束或扩展会话清理后失效。清除动作同时删除两类 Key。
- 岗位要求和目标关键词属于用户配置，按现有设置规范保存。
- 姓名仅作为本次 Side Panel 人工识别辅助字段，不进入 AI payload；若姓名、手机号、邮箱、URL、微信或 QQ 出现在自由文本中，发送前替换为固定 `[NAME_REDACTED]`、`[PHONE_REDACTED]`、`[EMAIL_REDACTED]`、`[URL_REDACTED]`、`[CONTACT_REDACTED]`。
- `candidate_list_ai_prescreen_input.v2` 排除姓名、年龄、头像、性别、民族、婚育、照片、原始平台 ID、页面 URL、联系方式、Cookie、Token、Storage、selector、XPath、完整 HTML 和操作控件文本。
- 当前候选人使用会话级盐化匿名 key；原始平台 ID 不展示、不保存。没有平台标识时使用允许字段组合生成会话级 fingerprint hash，不用姓名单独做唯一键。

## 已废弃路线

以下路线正式标记为 `ABANDONED_BY_PRODUCT_DECISION`，不再作为生产、诊断或备用主入口：

- 候选人详情 DOM 字段读取
- paired-before / paired-after 详情校准
- `dom_structure_diagnostic.v1/v2`
- `render_source_probe`
- 详情 Canvas fillText/XHR 探针
- `captureVisibleTab` 图形截图
- 手动框选详情区域
- Canvas `toBlob` 分段采集
- OCR 详情识别
- 主页详情字段 Side Panel 展示
- 旧 popup / `screening_protocol.js`

Git 历史已经保留上述实验；当前生产目录不再保留 dormant fallback。

## 扩展文件职责

- `browser_extension/manifest.json`：MV3、Side Panel、最小扩展权限、BOSS host、内置 AI host 和自定义 AI 可选 host 权限。
- `browser_extension/list_card_reader.js`：当前已加载候选人列表卡片读取器。
- `browser_extension/content.js`：页面身份、readiness probe、列表卡片读取消息入口。
- `browser_extension/background.js`：设置、状态、BOSS tab、消息路由、多 AI 服务 DEVICE/SESSION 配置、候选人列表和 AI 筛选 volatile memory、有界日志。
- `browser_extension/provider_catalog.js`：内置服务目录、自定义 URL 规范化和公网 HTTPS 安全校验。
- `browser_extension/ai_prescreen.js`：本地关键词规则筛选、二次脱敏 AI payload、OpenAI-compatible provider、结构化结果修复和结果校验。
- `browser_extension/side_panel.html` / `side_panel.js` / `side_panel.css`：唯一正式控制台。
- `browser_extension/settings_schema.js`、`runtime_state.js`、`audit_log.js`、`message_protocol.js`、`screening_adapter.js`、`ui_text_zh_cn.js`：纯数据和安全边界模块。

## 权限边界

Manifest 权限应保持：

```text
tabs
storage
sidePanel
```

Host 权限应保持：

```text
https://*.zhipin.com/*
https://api.deepseek.com/*
https://api.openai.com/*
https://api.moonshot.cn/*
https://open.bigmodel.cn/*
https://dashscope.aliyuncs.com/*
```

自定义 AI 服务不加入静态 host；首次保存时仅按用户输入的规范化 HTTPS origin 请求 `optional_host_permissions` 中的可选权限。

当前不允许 `activeTab`、`cookies`、`debugger`、`downloads`、`scripting`、`webRequest`、`alarms` 或 `<all_urls>`。

## 后续里程碑

- M2-A.4：列表卡片字段读取、Side Panel 展示、手动滚动后重复读取追加/去重、真实 Chrome loaded-card 验收；不执行 AI 或招聘动作，不自动滚动。
- M2-A.5：本地关键词命中规则 + 匿名 AI 筛选边界。
- M2-A.6/A.6R/A.6F/V1：多 AI 服务目录、DEVICE/SESSION Key 管理、v4 返回协议、逐候选人一次 contract repair、0-100 沟通优先级评分、沟通方向/确认点、活动列表来源识别、分组理由和单候选人 Side Panel 展示均已离线实现；真实调用只在用户点击后发生，真实 Chrome/AI 服务验收待用户执行。
- M2-B：经用户单独授权后，受控沟通与简历申请；必须保留限速、幂等、人工停止和风控处理。
- M3：完整简历获取与解析；不依赖主页 Canvas。
- M4：AI 完整评分、最终推荐等级和人工复核证据。
- M5：飞书或企业微信通知/交付、失败重试和审计。

## 验证

本项目以 `unittest` 为准：

```powershell
python -m unittest discover -s tests -v
python -m compileall boss_automation tests
node tests\node_extension_standalone_test.js
node tests\node_list_card_reader_test.js
Get-ChildItem browser_extension -Filter *.js | ForEach-Object { node --check $_.FullName }
git diff --check
git diff --cached --check
python -m boss_automation run --send
```

最后一条必须继续非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。

## 当前限制

- 未访问真实 BOSS 页面。
- 本仓库验证未调用真实 AI 服务；产品链路只有在用户本机输入 Key 并点击 AI 筛选或岗位要求优化后才会联网。
- 未点击候选人、未滚动、未输入、未刷新、未打开详情。
- 未打招呼、未申请或下载简历、未发送通知。
- `real_selector_frozen = false`
- `M2B_NOT_AUTHORIZED`
- `REAL_SEND_NOT_AUTHORIZED_M2B`
- `DEEPSEEK_BATCH_SIZE_REDUCED_TO_FIVE`
- `DEEPSEEK_PARTIAL_RESULT_SALVAGE_READY_OFFLINE`
- `DEEPSEEK_SINGLE_CONTRACT_REPAIR_READY_OFFLINE`
- `DEEPSEEK_EVIDENCE_VALIDATOR_CONFLICT_FIXED_OFFLINE`
- `CORE_AI_FIELDS_STRICT_VALIDATION_RETAINED`
- `DISPLAY_FIELDS_TOLERANT_NORMALIZATION_READY`
- `LONG_REASON_SAFE_TRUNCATION_READY`
- `EVIDENCE_LOCAL_FALLBACK_READY`
- `TARGETED_CONTRACT_REPAIR_READY`
- `PER_FIELD_REPAIR_ERRORS_READY`
- `PER_CANDIDATE_RESULT_ISOLATION_READY`
- `GENERIC_REPAIR_FAILURE_COLLAPSE_REMOVED`
- `TARGET_KEYWORDS_INCLUDED_IN_AI_PAYLOAD`
- `AI_FAILURE_STAGE_AND_CODE_VISIBLE_OFFLINE`
- `DEEPSEEK_RAW_RESPONSE_NOT_PERSISTED`
- `HUMANIZED_AI_SCREENING_FEEDBACK_READY_OFFLINE`
- `DETAILED_SCREENING_REASON_READY`
- `STRUCTURED_EVIDENCE_PRESENTATION_READY`
- `MISSING_INFORMATION_NOT_TREATED_AS_ABSENCE`
- `CANDIDATE_STRENGTHS_PRESERVED_IN_MISMATCH`
- `SHORT_REASON_SAFE_DEGRADATION_READY`
- `KEYWORD_GATE_FEEDBACK_ENRICHED`
- `AI_RESULT_SCHEMA_V3_UNCHANGED`
- `COMMUNICATION_PAGE_OUT_OF_SCOPE`
- `SINGLE_CANDIDATE_PAGE_VIEW_READY_OFFLINE`
- `ONLY_ONE_CANDIDATE_CARD_RENDERED`
- `PREVIOUS_NEXT_CANDIDATE_NAVIGATION_READY`
- `CURRENT_CANDIDATE_PRESERVED_ACROSS_AI_UPDATES`
- `LONG_PROFILE_TEXT_COLLAPSED_BY_DEFAULT`
- `CANDIDATE_NAVIGATION_HAS_NO_BOSS_OR_AI_ACTION`
- `MULTI_PROVIDER_CONFIG_READY_OFFLINE`
- `ACTIVE_PROVIDER_SWITCH_WITHOUT_KEY_REENTRY`
- `CUSTOM_PROVIDER_HTTPS_ORIGIN_GUARDED`
- `AI_PROVIDER_KEYS_NOT_RETURNED`
