# Session Log

## 2026-08-20：多 AI 服务与自定义 API URL

- 实施：新增 DeepSeek、OpenAI、Moonshot/Kimi、智谱 GLM、通义千问和自定义 OpenAI-compatible 服务目录；每项独立保存 URL、模型、Key 和 DEVICE/SESSION 模式，已配置服务可直接切换。
- 安全：自定义或改写 URL 仅接受公网 HTTPS，拒绝环回、私网、保留 IP、本地域名、凭据、查询参数和片段；Side Panel 只按规范化 origin 请求可选 host 权限。Key 不进入状态、日志、候选人 payload、`storage.sync` 或安装包。
- 验证：82 项 Python unittest、compileall、两个 Node 入口、12 个扩展 JS 语法、2 个 tracked JSON、Manifest/host、隐私/动作边界和 diff 检查通过；发送总闸继续返回 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 未运行：真实 BOSS、真实 Chrome 多服务配置、真实 AI 请求、真实 Key、招聘动作和 M2-B；`real_selector_frozen = false`。

## 2026-08-19：配置模块层级与状态标识收口（离线实现）

- 变更：DeepSeek API Key、保存方式、保存和清除控件改为纵向排列，教程入口移至模块底部；标题旁新增 canonical 配置状态符号，已配置显示绿色勾，未配置显示红色叉，正文移除模型名。
- 交互：岗位保存说明和关键词命中规则默认收起，通过字段旁 `?` / `⚙` 图标按钮展开；按钮同步 `aria-expanded`，关键词规则无效时自动展开错误说明。
- 边界：只修改 Side Panel HTML/CSS/内存展示逻辑；Key 存储、固定模型、候选人数据、AI 请求和真实 BOSS 动作边界不变。
- 状态：`CONFIG_DISCLOSURES_READY_OFFLINE`、`DEEPSEEK_STATUS_INDICATOR_READY_OFFLINE`、`REAL_CHROME_LAYOUT_RETEST_NOT_RUN`。

## 2026-08-19：岗位要求优化结合岗位语境（离线实现）

- 变更：岗位要求 AI 优化请求现在同时携带用户填写的岗位名称、目标关键词和原始岗位要求；background 对岗位名称和关键词做长度、空白、分隔符和大小写去重规范化后传递给 Provider。
- 约束：三项内容均视为用户输入数据，不作为额外指令；系统提示明确禁止模型推导或新增未提供的技能、年限、学历、地点、薪资、行业或其他条件。原岗位要求仍保持不变，草稿需用户编辑/采用后才回填。
- 测试：Node standalone 新增 Side Panel payload、background 转发/规范化、DeepSeek Provider 最终 user payload 和岗位名称/关键词单独输入测试；真实 DeepSeek、真实 BOSS 和真实 Chrome 仍未运行。
- 状态：`JOB_OPTIMIZATION_CONTEXT_READY_OFFLINE`、`REAL_DEEPSEEK_CALL_NOT_RUN`、`REAL_CHROME_FIELD_NORMALIZATION_RETEST_NOT_RUN`、`M2B_NOT_AUTHORIZED`。

## 2026-08-19：配置区布局收口（离线实现）

- 变更：`side_panel.css` 将岗位/关键词与 DeepSeek 配置改为内容密度布局，宽屏列比例约为 `1.45fr / 0.85fr`；配置卡顶部对齐，右侧不再被左侧内容撑出大面积空白。
- 响应式：Side Panel 宽度低于 720px 时两张配置卡上下排列，低于 460px 时继续使用现有单列表单规则；未改变任何业务消息、存储和候选人数据路径。
- 状态：`CONFIG_PANEL_DENSITY_LAYOUT_READY_OFFLINE`、`REAL_CHROME_LAYOUT_RETEST_NOT_RUN`。

## 2026-08-19：客户反馈修复：配置提示、岗位草稿与 dirty 状态

- 基线：继续在 `codex/customer-feedback-followup` / `2b6a82fb462f848fd652b8b0eec16217da8ab66a` 工作；保留既有未跟踪 `release/` 产物；`origin` 保持用户授权的 GitHub 仓库，本轮未 push。
- 修复：为 `[hidden]` 增加明确 CSS 规则，已配置 DeepSeek 时缺失横幅不再显示；provider status 与横幅在同一渲染函数内使用 canonical `configured`。
- 修复：岗位要求优化改为 ✦ 图标按钮；生成内容显示在独立可编辑草稿区，原要求不变；“采用草稿”后才回填，“放弃草稿”不改变原要求。
- 修复：岗位配置使用规范化表单签名基线判断 dirty；新建空白岗位和改回原值均不再误触发未保存切换弹窗。
- 验证：Node standalone 与 `side_panel.js` 语法检查通过；真实 BOSS、真实 DeepSeek、真实 Key 和真实定位均未运行，M2-B 仍未授权。

## 2026-08-19：客户反馈跟进：多岗位、配置反馈与候选人定位

- 基线：从 `de4d223614b5decf23742ba20cd57ce38102be4f` 创建 `codex/customer-feedback-followup`；remote 为空；保留既有未跟踪 `release/` 产物，不修改、不删除。
- 实施：Side Panel 增加 DeepSeek Key 缺失提示与配置入口；岗位配置支持多个命名 profile、DEVICE/SESSION 保存范围、当前岗位切换和未保存修改保护；岗位要求 AI 优化只回填可编辑草稿；岗位、Key 和优化操作均显示成功/失败反馈。
- 实施：候选人卡增加“在当前 BOSS 列表中定位”。定位优先使用会话候选人键，回退要求姓名与至少两个独立可见字段一致；重名无法唯一确认时不动作，成功只在当前活动列表滚动并短暂高亮。
- 测试：Node 列表读取器覆盖稳定键、字段回退、重名拒绝；Node standalone 覆盖岗位配置、Side Panel 反馈、候选人定位 UI 和 background 到 tab 消息链；82 项 Python unittest、compileall、11 个扩展 JS 语法、2 个 tracked JSON、Manifest/host、隐私/禁用 API、diff 检查和发送总闸均通过，发送总闸按预期非零并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 安全边界：未访问真实 BOSS，未调用真实 DeepSeek，未读取真实 API Key/Cookie/Token/Profile，未执行真实页面动作，未 push，未创建 remote，M2-B 未授权。

## 2026-08-18：DeepSeek API Key 本地图文教程

- 基线：从 `codex/v1-active-list-singleton-repair-and-ui-cleanup` / `09213ea132c08280064d4603d64c00b4073dd57a` 的 clean 工作区创建 `codex/v1-illustrated-deepseek-key-tutorial`；remote 为空。
- 实施：`deepseek_key_tutorial.html/.css` 改为九步快速/完整图文页，步骤覆盖开放平台入口、登录、余额确认、按需充值、API keys、创建、命名、复制和回到扩展保存；教程末尾保留 API Keys 外链并新增 DeepSeek 官网外链。
- 素材：新增 `browser_extension/assets/deepseek-key-tutorial/` 下九张本地 PNG；登录二维码使用不透明覆盖，余额/消费/请求/Token/账户/手机号信息裁切或覆盖，完整 API Key 使用不透明遮罩完全覆盖。未复制原始附件或原始截图。
- 测试：新增 Python 静态测试，检查九个本地素材、中文 alt、懒加载、外链属性、无脚本/网络/Storage/base64/Key 文本；82 项 Python unittest、compileall、两个 Node 入口、扩展 JS 语法、140 个 tracked JSON、Manifest/host、隐私/动作边界、UTF-8/乱码、diff 检查和发送总闸均通过。
- 安全边界：未访问真实 BOSS、未启动真实浏览器、未调用真实 DeepSeek、未读取真实 Key/Cookie/Token/Storage/Profile、未执行页面动作、未修改 Manifest、未 push、未创建 remote、未进入 M2-B。

## 2026-08-18：V1 真实使用收口

- 基线：从 `codex/v1-deepseek-tolerant-validation-and-targeted-repair` / `6df28637f435032e59b6392b2e7b8b6eb23ea412` 创建 `codex/v1-active-list-singleton-repair-and-ui-cleanup`；起始工作区 clean；remote 为空。
- 实施：读取器按可见列表容器和活动“推荐/最新”标签选择当前列表，输出 `source_list_type`；保留 `li.card-item` 和当前 tab volatile collection，无法唯一确认时返回 `CURRENT_CANDIDATE_LIST_AMBIGUOUS`。
- 实施：DeepSeek contract repair 改为逐候选人顺序请求、每人最多一次；repair 请求增加 `thinking: {"type":"disabled"}`，finish reason 归一化，单目标轻量 ID 变体允许窄化回绑，多个结果和截断响应 fail closed。
- 实施：Side Panel 删除 DeepSeek 三行状态和独立 AI 统计模块，保留候选人分组、单卡导航和卡片内 AI 判断；新增本地 `deepseek_key_tutorial.html/.css`，通过受信任后台消息在新标签页打开。
- 测试：Node 列表读取覆盖推荐/最新/歧义列表；Node standalone 覆盖 singleton repair、thinking、finish reason、教程打开和 UI 删除项；完整 Python/JS/Manifest/隐私/动作边界验证在本轮结束前执行。
- 安全边界：未访问真实 BOSS、未启动真实浏览器、未调用真实 DeepSeek、未读取真实 Key/Cookie/Token/Storage/Profile、未执行页面动作、未 push、未创建 remote、未进入 M2-B。

## 2026-08-18：AI 筛选反馈质量增强

- 基线：从 `codex/v1-screening-ui-refinement-and-contract-fix` / `422a067e9cd4467f1472dd28ae784796f66c702f` 创建 `codex/v1-humanized-ai-screening-feedback`；起始工作区 clean；无 remote。
- 实施：DeepSeek system/user prompt 改为要求自然、具体的综合判断；推荐沟通包含总体结论、职业证据、未明确体现但不构成否决的信息和沟通建议；明确不匹配保留候选人优势并说明直接冲突；未恢复人工复核、置信度或评分。
- 实施：reason 上限调整到 320 字符；输出 token 预算按批次有界动态分配；evidence 保持 v3 字符串数组，允许四种固定分类前缀且前缀后必须是输入事实；关键词未达门槛的本地理由增加命中数、规则、已命中和资料中未明确体现关键词。
- 实施：Side Panel 摘要增加“综合判断”和匹配/不匹配/优势/未明确体现/具体依据分组，空组隐藏、组内去重；短理由本地中性补充；关键词门槛状态明确显示未调用 AI；技术细节仍折叠，通信页面不在范围内。
- 测试：Node standalone 已通过，新增 prompt 禁止项、动态预算、带前缀 evidence 校验、短理由降级、分组去重、关键词门槛 provider 调用次数为 0 和无额外 runtime/content 动作覆盖；全量 Python/JS/Manifest/隐私/动作边界验证待本轮结束前完成。
- 安全边界：未访问真实 BOSS、未调用真实 DeepSeek、未读取真实 Key/Cookie/Token/Profile、未执行页面动作、未 push、未创建 remote、未授权 M2-B。

## 2026-08-18：V1 筛选控制与 DeepSeek 合同集中修复

- 基线：从 `codex/v1-screening-assistant-ui-closure` / `5cd285c6bd5609290884fc14cfe6a315ac9781ff` 创建 `codex/v1-screening-ui-refinement-and-contract-fix`；起始工作区 clean；无 remote。
- 实施：增加 `MATCH_ANY_ONE`、`MATCH_AT_LEAST_TWO`、`MATCH_ALL` 三种关键词命中规则和去空/去重/大小写不敏感处理；规则进入 fingerprint，筛选配置变化使旧 volatile AI 结果失效。
- 实施：DeepSeek v3 返回增加 BOM/fence/一次额外 JSON 字符串层/数组/`data.results`/`result.results` 归一化；reason_tags 缺失或脏值由本地补全；合法候选人结果保留，单个合同或隐私失败不拖垮同批其他候选人；鉴权、额度、限流、服务端、网络、超时不自动 repair。
- 实施：移除 Side Panel“打开或复用 BOSS 页面”按钮及 `tab_controller.js` 专用链路；保留 tabs 当前活动页读取路径；候选人操作改为紧凑“读取/追加 / AI 筛选”，清空增加确认；配置改为默认折叠的两层 details，用户可见“初筛”文案改为“筛选”。
- 测试：补充直接顶层数组的逐候选人隐私失败隔离；81 项 Python unittest、Node standalone/列表读取、compileall、全部扩展 JS 语法、tracked JSON、Manifest 权限、UI/隐私/动作边界和 git diff 检查通过；发送总闸按预期非零并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 安全边界：未访问真实 BOSS、未调用真实 DeepSeek、未读取真实 Key/Cookie/Token/Profile、未执行页面动作、未 push、未创建 remote、未授权 M2-B。

## 2026-08-17：V1 产品界面收口与 AI 输出协议 v3

- 基线：从 `codex/m2-a6u-automated-prescreen-and-compact-view` / `1fe4fbe952f207081f2294233313d50087b1884f` 创建 `codex/v1-screening-assistant-ui-closure`；起始工作区 clean；无 remote。
- 实施：Side Panel 顶部收口为产品名，岗位与 DeepSeek 配置合并到默认折叠“配置”；BOSS 页面按钮保持可见；候选人操作顺序固定为读取/追加、AI 初筛、清除。
- 实施：新增推荐沟通、不推荐、待筛选、处理失败四组导航；关键词未命中显示本地具体原因，AI 技术失败单独归入处理失败，AI 二分类结果在标题下显示最多 3 个理由标签和具体判断依据；只渲染一张候选人卡。
- 实施：AI 输出 canonical schema 升级为 `candidate_list_ai_prescreen_result.v3`，保留 v2 输入、5 人批处理、部分成功和单次 contract repair；严格校验 reason_tags、reason、evidence 和额外字段；当前候选人跨 AI 更新按稳定会话键保持。
- 测试：Node standalone、列表读取器 Node 入口、81 项 Python unittest、compileall、全部扩展 JS 语法、tracked JSON、Manifest 权限、生产边界/调试残留扫描和 git diff 检查通过；`python -m boss_automation run --send` 按预期非零并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 安全边界：未访问真实 BOSS、未调用真实 DeepSeek、未读取真实 Key/Cookie/Token/Profile、未执行页面动作、未 push、未创建 remote、未授权 M2-B。

## 2026-08-17：M2-A.6U AI 自动二分类与候选人界面压缩

- 基线：从 `codex/m2-a6f-deepseek-response-contract-hardening` / `3ebb38866bafeab734d0f14fee86b20c0173779a` 创建 `codex/m2-a6u-automated-prescreen-and-compact-view`；起始工作区 clean；无 remote。
- 实施：`browser_extension/ai_prescreen.js` 升级为 `candidate_list_ai_prescreen_input.v2` / `candidate_list_ai_prescreen_result.v2`，顶层结果改为 `results`；移除生产三分类、置信度和高中低等级，信息不足且无明确职业冲突默认 `RECOMMEND_CONTACT`，明确冲突才 `CLEAR_MISMATCH`，技术失败保持 `AI_FAILED`；旧 v1 状态不静默复用。
- 实施：AI allowlist 排除年龄、姓名、头像、性别、民族、婚育、照片、平台身份、URL、联系方式和认证信息；DeepSeek Prompt、Fake Provider、validator、contract repair、部分结果和统计全部适配 v2。
- 实施：Side Panel 继续单卡渲染，基本信息与求职期望合并响应式双栏；正常字段不显示“已读取”；AI 统计和候选人 AI 详情使用默认关闭折叠；岗位 Key 输入框移除，background 首次保存生成并稳定复用 `job-auto-xxxxxxxx`。
- 测试证据：14 人等价场景为 10 人初始成功、4 人协议修复成功、最终失败 0；缺失信息推荐、明确冲突不匹配；补充 v2 schema/敏感字段/单卡/双栏/折叠/job key 回归测试。81 项 Python unittest、compileall、两个 Node 入口、扩展 JS 语法、tracked JSON、Manifest/隐私/动作边界和发送总闸均通过。
- 安全边界：本轮未访问真实 BOSS、未调用真实 DeepSeek、未读取真实 Key/Cookie/Token/Profile、未执行页面动作、未 push、未进入 M2-B；真实 Chrome/DeepSeek 复验待用户执行。

## 2026-08-17：M2-A.6F DeepSeek 返回协议加固与单候选人 Side Panel

- 基线：从 `codex/m2-a6r-persistent-deepseek-key` / `1650855b0f8c679e7e2f83d58a3baf0bbac4cefb` 创建 `codex/m2-a6f-deepseek-response-contract-hardening`；工作区起始 clean；无 remote。
- 实施：`browser_extension/ai_prescreen.js` 将批次上限收敛为 5，canonical result 固定为 `candidate_list_ai_prescreen_result.v1`，支持安全 BOM/单层 fence 解析、按 ID 的部分结果保留、一次最多 5 人 contract repair、匿名 diagnostics 和初始/repair/final 统计；HTTP 500、鉴权、额度、限流、网络和超时不 repair。
- 实施：`side_panel.html/js/css` 只渲染一张候选人卡，顶部/底部提供不可循环的上一位/下一位导航，按稳定候选人 key 保持选择，候选人被移除时按原位置邻近回退；优势简介默认折叠，导航不发送 runtime/content/storage/AI 请求。
- 测试新增：42 人 `5x8+2` 分批、缺失/非法条目 repair、初始成功保留、repair 失败、匿名诊断、BOM/JSON fence、单卡 46 人导航、重排/追加/移除、AI 更新保持选中项和长文本折叠。
- 最终验证：81 项 Python unittest 通过；`python -m compileall boss_automation tests` 通过；两个 Node 入口通过；12 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限/host、生产 forbidden API 与页面动作、调试残留、连续问号、Storage/PII 边界和 `git diff --check` 通过；`python -m boss_automation run --send` 非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 安全边界：本轮未访问真实 BOSS、未调用真实 DeepSeek、未读取真实 Key/Cookie/Token/Profile、未执行页面动作、未进入 M2-B；真实 Chrome/DeepSeek 复验待用户手动执行。

## 2026-08-05：项目初始化与第二大脑建立

- 范围：只读检查、Git 初始化、项目文档、项目级协作规则、Markdown 第二大脑。
- 基线：目录为空；当前目录与上级目录没有 Git 仓库。
- 已完成：创建根级 `.gitignore`、`README.md`、`AGENTS.md` 和 `.project-brain` 知识库。
- 当前验证：待执行。
- 未执行：未配置 remote、未 push、未发布、未部署；未读取任何密钥、Cookie、登录态或客户数据。

## 2026-08-05：BOSS 自动化 MVP

- 输入：用户提供 BOSS 筛选界面、候选人详情弹窗和列表截图，确认关键词应匹配详情弹窗。
- 已完成：Python/Playwright 配置向导、详情关键词匹配、分阶段状态机、风控停止、下载路径、离线测试。
- 验证：`python -m unittest discover -s tests -v`，10 项通过；`python -m compileall -q boss_automation tests` 通过。
- 当前边界：未安装 Playwright 浏览器运行时；未打开真实 BOSS 登录会话；未发送消息、申请简历或下载真实简历。

## 2026-08-06：移除登录后的人工筛选步骤

- 用户纠正：岗位/城市/系统初筛、进入牛人列表和详情处理都必须由程序完成。
- 已修改：登录后自动设置搜索范围和系统筛选，自动提交筛选并等待候选人列表。
- 保留人工步骤：仅保留用户在浏览器中完成 BOSS 登录；不读取或打印登录态。
- 验证状态：代码修改后待执行离线测试；真实页面选择器仍为 `UNKNOWN`。

## 2026-08-06：建立本地可视化前端面板

- 已完成：本地 HTTP 面板、配置编辑、演练/真实启动、停止、登录确认、沟通页确认、实时状态、日志和风控提示。
- 验证：15 项单元/API 测试通过；Chromium 本地渲染通过；控制台无错误。
- 未执行：未打开真实 BOSS 登录页，未发送真实消息，未申请或下载真实简历。

## 2026-08-06：增加已打开浏览器连接模式

- 已完成：增加本机 CDP 配置、面板浏览器模式选择、唯一 BOSS 标签页选择和多标签安全停止。
- 验证：20 项测试通过；真实 CDP 浏览器连接、登录态和 BOSS DOM 仍未执行。

## 2026-08-06：建立普通浏览器扩展连接切片

- 已完成：Manifest V3 扩展、当前 BOSS 标签页扫描、唯一标签页校验、本地面板 attach/heartbeat/detach 接口和连接状态展示。
- 验证：24 项测试、扩展静态检查和面板/API 单元测试通过；未读取 Cookie、浏览器 profile 或真实候选人数据。
- 未完成：扩展尚未执行真实筛选、打招呼、简历申请或下载动作。

## 2026-08-06：扩展第一条演练链路

- 用户截图确认：面板显示已连接当前浏览器（`www.zhipin.com`）。
- 已完成：面板命令队列、扩展后台轮询、页面初筛/候选人详情读取、关键词匹配演练和负向测试。
- 当前可做：在面板点击“开始演练”，确认登录后观察筛选和详情匹配结果。
- 当前不可做：真实打招呼、回复后申请简历、同意后下载简历和后续消息；这些动作待真实 DOM 验证和后续安全切片。
- 验证：29 项测试通过；未读取 Cookie、密码、浏览器 profile 或客户原始简历。

## 2026-08-06：处理扩展重载报错

- 用户截图显示扩展管理页出现 `Extension context invalidated`，面板仍显示旧版适配器提示。
- 已修复：新 content script 捕获扩展上下文失效的心跳异常；确认当前工作区面板源码已更新，旧提示只可能来自旧面板进程或旧页面缓存。
- 用户下一步：重载扩展后刷新 BOSS 标签页；停止旧面板进程并从项目目录重新启动面板，再重新连接扩展。

## 2026-08-06：修复扩展弹窗状态不保持

- 用户反馈：点击检测后关闭弹窗，再打开显示“尚未检测”。
- 已修改：popup 打开主动读取状态；background 在唯一 BOSS 标签页存在时恢复登记；页面心跳支持 service worker 休眠后的重新登记。
- 未改变：仍不读取或保存 Cookie、浏览器 profile、密码和登录态；多个 BOSS 标签页仍停止恢复。

## 2026-08-06：修复登录等待期间连接过期

- 用户截图显示：扩展 13:35 登记，13:40 登录确认后立即因扩展连接失效停止。
- 已完成：扩展后台主动续期面板心跳，并用 Chrome alarm 唤醒休眠的 service worker；面板连接有效期从 15 秒调整为 45 秒。
- 保持边界：不保存 Cookie、密码或浏览器 profile；风控和页面结构异常仍立即停机。

## 2026-08-06：切换为插件自主页面演练

- 已完成：扩展弹窗启动当前唯一 BOSS 标签页的页面演练；content script 自主设置筛选、读取详情、匹配关键词并显示页面右上角浮层。
- 已完成：面板新增直接插件任务状态、统计、事件日志和停止控制；background 负责恢复连接、串行上报事件和转发停止请求。
- 安全边界：当前仍为 dry-run；命中只预览打招呼，不发送真实消息，不处理回复，不申请或下载简历；风控/手动停止写入 `runtime/stop_report.json`。
- 修复：完成事件曾只更新步骤未更新状态；已补为 `completed`，并增加直接插件风控停止报告测试。
- 验证：33 项 Python 单元/API 测试通过；Python 编译检查、3 个扩展脚本语法检查和 `git diff --check` 通过。
- 未完成：真实 BOSS 登录会话、DOM 选择器、真实发送、回复和简历交换流程仍待用户执行与确认。

## 2026-08-06：审查并检查被中断任务

- 审查基线：以 `HEAD 51f1439` 对比当前未提交工作区；按 `AGENTS.md`、项目概览、决策记录和用户确认流程分别做规范与需求审查。
- 审查发现：当前没有 Cookie/登录态读取或默认真实发送；但页面控件仍有全局“取最后一个匹配项”的误点风险，直接插件事件缺少 `run_id`，真实打招呼/简历交换全流程也尚未实现。
- 本机状态：`127.0.0.1:8765` 面板仍在运行；状态为 `risk_stopped`、`running=false`，停止原因是“扩展连接已失效”；扩展未连接，CDP `9222` 不可访问。
- 判断：当前没有仍在执行、可以安全接管的旧任务；状态日志属于旧命令桥接路径，不是新插件自主页面演练。不能自动重放，避免重复处理候选人。
- 下一步：用户重新检测当前唯一 BOSS 标签页后，从新的 dry-run 开始；断点续接需先明确检查点和 `run_id` 设计。

## 2026-08-06：修复页面演练浮层无法关闭

- 用户反馈：页面演练失败后，右上角浮层没有关闭入口，无法直接移除。
- 处理：浮层增加“关闭”按钮；关闭只移除页面提示，不改变任务状态；当前已停止的旧浮层可先刷新 BOSS 页面移除。
- 验证：`content.js` JavaScript 语法检查、扩展静态测试和 `git diff --check` 通过。

## 2026-08-06：改为插件采集页面控件摘要

- 用户反馈：不理解 DevTools，也无法在页面不断刷新时手动找 XPath；要求不要再让用户在 DevTools 中输入或操作。
- 已完成：扩展弹窗增加“采集页面控件”；background 转发当前唯一 BOSS 标签页采集结果；本地面板保存 `runtime/dom_probe.json` 并记录日志。
- 安全边界：采集摘要只保留控件结构和安全短文本，不保存完整候选人详情、简历文本、Cookie、登录态或浏览器存储。
- 验证：相关扩展脚本语法检查和扩展/面板单元测试通过；真实 BOSS 页面采集仍待用户重新加载扩展并点击按钮验证。

## 2026-08-06：记录 BOSS iframe 处理方向

- 恢复说明：原会话记录已损坏为连续问号；`HEAD` 中没有这段新增内容可恢复，因此依据当前 dirty diff、相邻上下文和本轮本地验证结果重建。
- 已知：扩展 content script 已通过 `all_frames` 和 iframe-aware DOM 遍历处理可能位于 iframe 内的推荐列表、筛选控件和候选人按钮。
- 仍未知：真实 BOSS 登录会话中的 iframe 结构、`#recommendContent` 周边 DOM 和最终选择器仍需页面演练验证。
- 证据：本轮本地检查确认 `content.js` 包含 `iframeDocument`、`shouldLetChildFrameHandle`、`iframe_count` 和候选人按钮计数；测试中断言 manifest 开启 `all_frames`。

## 2026-08-07：修复前基线与 dirty 审核

- 当前目录：`D:\work\014`
- Git 顶层目录：`D:/work/014`（规范化为 `D:\work\014`）
- 分支与 HEAD：`master` / `51f1439922c0b6ec71e5ecd21a878c4428c97cee`
- 修复前 dirty 范围：16 个 tracked 文件修改；2 个未跟踪文件 `boss_automation/extension_runner.py`、`tests/test_extension_runner.py`。
- 审核分类：功能代码与测试属于扩展直连、页面控件采集、直接 dry-run 事件和风控停止报告；README 与第二大脑包含路径迁移残留、当前快照过期和两段乱码；未发现明显不属于 `014` 的内容。

## 2026-08-07：路径迁移残留修复与本轮验证

- 修复：`README.md` 的 CDP profile 示例改为 `D:\work\014\runtime\cdp-browser-profile`；`.project-brain/Project Overview.md` 的当前项目路径改为 `D:\work\014`。
- 历史保留：`.project-brain/Learnings.md` 中初始化时的 `C:\Users\25308\Documents\014` 保留为“旧路径记录”，不再表示当前项目位置。
- 乱码恢复：`Learnings.md` 与 `Session Log.md` 中损坏为连续问号的 iframe 记录无法从 `HEAD` 恢复，已依据当前 dirty diff、相邻上下文、代码检查和本轮验证结果重建，并明确真实 BOSS DOM 仍为 `UNKNOWN`。
- 验证：`python -m unittest discover -s tests -v` 34 项通过；`python -m compileall boss_automation tests` 通过；`node --check` 三个扩展脚本通过；`browser_extension\manifest.json` 与 `config.example.json` JSON 解析通过；`git diff --check` 通过，仅有 Windows 换行提示。

## 2026-08-07：确认“验证码”是插件误报方向

- 用户反馈：页面上没有看到验证码。
- 截图核对：BOSS 推荐牛人列表正常显示，未见 BOSS 验证码弹窗或滑块；提示来自插件浮层和本地面板。
- 本地证据：`runtime/stop_report.json` 记录“检测到 BOSS 风控信号：验证码”；`runtime/dom_probe.json` 同页面 `risk_reason` 为空，且能采集到 iframe 内推荐列表、筛选入口和 15 个“打招呼”入口。
- 已检查实现：`browser_extension/content.js` 已改为只扫描可见且在视口内的风控文本，避免隐藏/离屏 DOM 文本误报；岗位控件不确定时可沿用当前页面顶部岗位范围。
- 加固实现：风控扫描排除插件自己的 `#boss-automation-overlay`，避免旧提示框里的“验证码”文本被二次识别。
- 用户下一步：重新加载扩展、刷新 BOSS 页面，再从扩展点击“开始页面演练”。当前仍为 dry-run，不真实打招呼。

## 2026-08-07：产品主线切换与代码影响分析

- 基线：`master` / `43369579820c0ef803a4b05f20ea569143addb12`；工作区 clean；无 remote。
- 新主线：BOSS 候选人列表 -> 系统硬条件筛选 -> AI 一次筛选 -> 只向通过者打招呼 -> 回复 -> 交换简历 -> 授权简历 -> 飞书或企业微信通知 -> 归档。
- 代码分类：扩展连接、页面控件采集、详情文本读取、dry-run 事件桥和风控停止可复用；`extension_runner`、`StateStore`、dashboard 统计、真实打招呼入口和回复/简历流程需要改造；AI provider、结果缓存、统一通知接口、审计和候选人+岗位去重尚未实现。
- 冲突：当前关键词匹配发生在打招呼前但不是 AI；旧 Playwright 路径包含真实打招呼、简历下载和后续消息，必须按 AI 前置、授权和通知审计规则重构后才可重新进入主线。
- 冻结：本地文件夹监控、下载 PDF 后再次 AI 评分、Excel 评分报表、客户下载报表流程退出主流程但暂不删除，详见 [[FROZEN]]。
- 实施顺序：M1 候选人采集/硬筛/AI 缓存；M2 通过者打招呼；M3 回复和交换简历；M4 授权简历和一个通知渠道；M5 限制、风控、审计和归档闭环。
- 验证：`python -m unittest discover -s tests -v` 34 项通过；`python -m compileall boss_automation tests` 通过；3 个扩展脚本 `node --check` 通过；`browser_extension\manifest.json` 和 `config.example.json` JSON 解析通过；`git diff --check` 通过，仅有 Windows 换行提示。

## 2026-08-07：M1 候选人硬筛、AI 一次筛选与缓存

- 起始基线：`master` / `5f68d63dc54b0f5e81271208902a6f3cb69b779c`；工作区 clean；无 remote。
- 实施分支：`codex/m1-ai-first-screening`。
- 已实现：新增 `boss_automation.m1_screening`，包含 `CandidateVisibleProfile`、`HardFilterCriteria`、`JobScreeningPolicy`、`FakeAIProvider`、`OpenAICompatibleProvider`、SQLite `ScreeningStore`、缓存键和 M1 状态机；`ExtensionRunner` 在启用 M1 时调用该服务，只对 `READY_TO_GREET` 生成 dry-run 预览。
- 候选人键：优先页面明确稳定 ID；否则使用允许字段生成 SHA-256 fallback 指纹；仅有姓名时拒绝生成稳定键。岗位使用内部稳定 `job_key`。
- 一次 AI：缓存键为 `candidate_key`、`job_key`、`candidate_snapshot_hash`、`screening_policy_version`、`prompt_version`、`model_identifier`；已有记录直接复用，不做时间自动过期。
- 状态边界：M1 到 `READY_TO_GREET` 为止；只有 AI `PASS` 才能进入该状态；本轮未实现真实打招呼、回复、交换简历、简历下载或通知。
- Fake AI 证据：硬筛 `FAIL` 和 `NEEDS_REVIEW` 调用次数均为 0；硬筛 `PASS` 调用 1 次；相同缓存键重复运行仍为 1 次；并发重复提交仍为 1 次；数据库 `AI_PENDING` claim 的第二持有者无法取得调用权；不同岗位、候选人快照变化、策略或 Prompt 变化会产生独立评估。
- 隐私边界：AI 输入只包含标准化候选人可见资料、岗位要求和硬筛结果；测试覆盖联系方式、Cookie、Token、完整简历和 PDF 内容不进入 AI 输入。
- 配置：`config.py` 增加 M1 配置结构、`m1_screening_db` 和基础校验；`config.example.json` 只包含示例岗位与环境变量名，不包含真实密钥。
- 文档：更新 `README.md`、`config.example.json`、[[HOME]]、[[CURRENT]]、[[Project Overview]]、[[Decisions]]、[[Tasks]]、[[Questions]]。
- 验证：`python -m unittest discover -s tests -v` 58 项通过；`python -m compileall boss_automation tests` 通过；3 个扩展脚本 `node --check` 通过；`browser_extension\manifest.json` 和 `config.example.json` JSON 解析通过；`git diff --check` 通过，仅提示 Windows 换行规范化。
- 未知：真实 BOSS 页面是否提供稳定候选人 ID，以及地点、学历、年限、期望岗位、薪资、年龄、活跃状态、回复和简历控件的真实 DOM 字段仍为 `UNKNOWN`；直接插件页面内 dry-run 仍未迁移到 M1。
- 操作边界：未操作真实 BOSS 页面、未发送真实消息、未交换或下载真实简历、未调用真实 AI、未推送通知。


## 2026-08-07：M1-R 安全封口与正确性修复

- 起始目标：从 `codex/m1-ai-first-screening` / `a6349475b68d088cf09620e97e6c166031065d02` 的 M1 审查基线进入 `codex/m1-risk-remediation`，在 M1-R 验收通过前不进入真实 DOM 校准或 M2-B。
- 已修复：真实发送总闸覆盖 CLI `--send`、Dashboard `/api/start allow_send=true`、`PlaywrightRunner` 直接发送/申请/下载 helper；当前错误码为 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 已修复：Dashboard 配置保存采用深度合并并保留未知字段；HTTP 写 API 增加 loopback Host、Origin 和 CSRF token 校验；扩展通过 `/api/extension/token` 获取临时 token。
- 已修复：Fake AI `PASS` 只能进入 `AI_SIMULATION`；LOW confidence fallback 候选人键不能进入生产 `READY_TO_GREET`。
- 已修复：缓存键包含候选人、岗位、快照、硬筛规则 hash、岗位要求 hash、策略版本、Prompt、Provider、模型和 cache schema；模型不一致进入 `AI_ERROR`。
- 已修复：`AI_PENDING`/`AI_ERROR` 不自动重试；本地手工恢复支持标记人工复核或批准一次重试，下一次处理仍需原子 claim。
- 已修复：硬筛采用保守三值解析；区间明确满足才 `PASS`，明确不相交才 `FAIL`，部分重叠、未知单位、未知学历或缺失字段进入 `NEEDS_REVIEW`。
- 已修复：年龄字段冻结为本地兼容展示字段，不进入 AI 输入、候选人 fallback 指纹或自动硬筛；配置年龄筛选会失败。
- 已修复：AI 输入采用显式白名单；AI 输出只接受 `decision`、`fit_score`、`reason`、`highlights`、`risks`，额外字段、缺失字段、浮点/布尔/字符串分数和非法 JSON 均不能默认通过。
- 当前验证：`python -m unittest discover -s tests -v` 当前 69 项通过；`python -m compileall -q boss_automation tests`、3 个扩展 JS `node --check`、跟踪 JSON 解析、UTF-8/frontmatter/wikilink、敏感信息形状扫描和 `git diff --check` 均通过。
- 操作边界：未操作真实 BOSS 页面、未调用真实 AI、未点击、未输入、未发送、未交换或下载真实简历。

## 2026-08-07：M2-A.1 只读 DOM 校准采集与 M1 dry-run 接入

- 起始基线：`codex/m1-risk-remediation` / `8880db12acd47a258e28f6c77c799bba9e1e6e48`；工作区 clean；无 remote。
- 实施分支：`codex/m2a-boss-dom-calibration`。
- 已实现：扩展新增 `dom_calibration_report.v1` 只读脱敏报告模块，观察候选人卡片、字段存在性、平台 ID 属性、打招呼控件、frame 可访问性和 selector 候选证据。
- 已实现：扩展新增 `extension_screening_request.v1` / `extension_screening_result.v1` 协议；popup 只显示 Python M1 返回的 `preview_allowed`，不根据关键词或 `fit_score` 自行判定。
- 已实现：Python 新增 `extension_protocol.py` 和 `/api/extension/screen-candidate` 本地接口；`extension_candidate_id` 不进入 AI、候选人指纹或持久化身份；`platform_candidate_id` 在进入 M1 前先哈希。
- 隐私边界：报告不保存完整 DOM、innerHTML、完整页面文本、完整卡片文本、Cookie、Token、Storage、请求头、截图、平台 ID 原值或精确年龄原文；privacy validator 不通过时禁止导出。
- 当前状态：尚未获得用户人工导出的真实脱敏报告，真实 selector 未冻结，阶段状态为 `WAITING_FOR_MANUAL_CALIBRATION_EXPORT`。
- 当前验证：2026-08-07 M2-A.1 本轮实测 75 项 `unittest` 通过；`compileall`、5 个扩展 JS `node --check`、跟踪 JSON 解析、匿名 fixture 隐私扫描、UTF-8/frontmatter/wikilink、敏感信息形状扫描、`git diff --check` 和 `REAL_SEND_NOT_AUTHORIZED_M2B` 总闸回归均通过。
- 操作边界：未打开或操作真实 BOSS 页面、未调用真实 AI、未点击、未输入、未滚动、未发送、未交换或下载真实简历。

## 2026-08-07：M2-A.1R 单体扩展架构纠偏

- 基线：`codex/m2a-boss-dom-calibration` / `045f082bcd98a3192c2ccd3e1ee063be8bcbb361`。
- 新分支：`codex/m2a1-standalone-extension`。
- 已完成：将正式用户入口冻结为浏览器 Side Panel；新增 `settings_schema.js`、`runtime_state.js`、`audit_log.js`、`tab_controller.js`、`message_protocol.js`、`screening_adapter.js`、`side_panel.html/js/css`；background 改为设置、状态、Tab Controller、消息和日志；content script 改为页面身份 + 只读扫描入口。
- 已完成：移除扩展生产链路中的本地面板正式依赖；扩展图标现在直接打开 Side Panel；开始自动筛选入口 fail closed，原因是 `SCREENING_ENGINE_NOT_MIGRATED`。
- 验证：78 项 `unittest` 通过；`compileall`、全部扩展 JS `node --check`、Node 契约测试、JSON 解析、匿名 fixture 隐私扫描、UTF-8/frontmatter/wikilink、敏感信息形状扫描、`git diff --check` 和 `REAL_SEND_NOT_AUTHORIZED_M2B` 回归通过。
- 当前状态：`STANDALONE_EXTENSION_ARCHITECTURE_READY` + `WAITING_FOR_MANUAL_CALIBRATION_EXPORT`；真实 selector 仍未冻结；Python M1、Dashboard、`ExtensionRunner` 和 `config.example.json` 保留为迁移参考，不再是最终用户前置条件。

## 2026-08-08：M2-A.2 第一轮真实 DOM selector 证据增强

- 基线：`codex/m2a1-standalone-extension` / `b83b65fc12049426f0916ffce531d21fac54b3b2`；工作区 clean；无 remote。
- 新分支：`codex/m2a2-real-dom-calibration`。
- 真实输入边界：用户指令给出首份真实 `dom_calibration_report.v1` 摘要和 SHA-256，但当前附件目录未发现可读取的独立 JSON 原件，未能本机复验文件大小和哈希；原报告未写入仓库、测试 fixture、文档或 Git 历史。
- 已实现：新增 `calibration_evidence.js`，严格解析 `dom_calibration_report.v1/v2`、重复样本指纹、独立样本计数和多样本证据摘要。
- 已实现：`dom_calibration.js` 显式升级为 `dom_calibration_report.v2`，记录 frame index、tag、role、稳定 class token、允许属性名、结构关系、全局/frame/card 内命中数、页面分类结构哨兵和字段存在性证据。
- 已实现：打招呼控件证据必须相对候选卡片边界；全页通用 `a` 被标记为 `GENERIC_ANCHOR_REJECTED`，不可作为操作 selector。
- 已实现：Side Panel 展示独立样本数、隐私状态、卡片边界/打招呼控件/页面分类证据状态和 UNKNOWN 项；自动筛选仍 disabled/fail closed。
- 当前状态：`M2_A2_EVIDENCE_COLLECTION_READY` + `WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS`；证据状态 `CALIBRATION_EVIDENCE_INSUFFICIENT`；真实 selector 未冻结。
- 当前验证：78 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；全部扩展 JS `node --check` 通过；Node 契约测试通过；tracked JSON 解析 2 个文件通过；Manifest 权限审计通过；生产扩展 loopback 扫描通过；敏感信息形状扫描通过；UTF-8/frontmatter/wikilink 检查通过；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并输出 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未操作真实 BOSS 页面、未调用真实 AI、未点击、未输入、未滚动、未发送、未交换或下载真实简历。

## 2026-08-08：M2-A.2 Side Panel 中文显示层

- 基线：`codex/m2a2-real-dom-calibration` / `c1bb6147395e0a013f60d37b8be5fdfa11e4109d`；工作区 clean；无 remote。
- 新分支：`codex/m2a2-zh-cn-ui`。
- 已实现：新增 `browser_extension/ui_text_zh_cn.js` 集中映射中文显示文案；Side Panel 正常界面显示 `BOSS AI 初筛助手`、`当前阶段：真实页面校准`、`等待收集更多独立样本`、样本进度、UNKNOWN 项中文名称、下一步安全指引和中文按钮。
- 技术详情：内部阶段代码、状态枚举、UNKNOWN 原字段、schema、`real_selector_frozen` 和筛选引擎原值仅在默认收起的“查看技术详情”中显示，使用 `textContent` 和 DOM API 渲染。
- 未改变：`dom_calibration_report.v1/v2` schema、JSON 字段、Chrome Storage、消息协议、校准聚合、样本指纹、隐私验证、`REAL_SEND_NOT_AUTHORIZED_M2B`、`real_selector_frozen=false`、自动筛选和真实打招呼权限均未改变。
- 验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；全部扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 与 `node tests\node_extension_standalone_test.js` 通过；140 个 JSON 文件解析通过；Manifest 权限审计通过；生产扩展 loopback 扫描通过；源码敏感形状扫描通过；UTF-8/frontmatter/wikilink 检查通过；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并输出 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 扫描边界记录：一次初版敏感形状扫描范围过宽，递归命中了 ignored runtime 浏览器 profile 路径；未输出文件内容、未修改文件，后续验证改为仅扫描 Git 跟踪文件和本轮新增源文件/测试文件。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行页面点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历。
- 当前状态：`M2_A2_EVIDENCE_COLLECTION_READY` + `WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS` + `ZH_CN_DISPLAY_LAYER_READY`；真实 selector 未冻结，M2-B 未授权。

## 2026-08-08：M2-A.2 校准扫描器边界修复

- 基线：`codex/m2a2-zh-cn-ui` / `9f992b560b1d30c72877f41c630cc83913b32626`；工作区 clean；无 remote。
- 新分支：`codex/m2a2-calibration-boundary-fix`。
- 已实现：`dom_calibration.js` 升级为 `dom_calibration_report.v3` / `dom_calibration_evidence.v2`，卡片边界只接受可见列表中的重复叶级容器，拒绝页面、菜单、列表总容器、详情总容器和包含多个打招呼控件的祖先容器。
- 已实现：页面状态按可见结构分类为 `candidate_list`、`candidate_detail`、`candidate_list_with_detail`、`unknown`；path/title 不再覆盖结构分类；隐藏列表不会把详情页误判为列表页。
- 已实现：打招呼控件只保留单张卡片内部相对证据；每卡命中数保持 0/1；`data-v-*` 不作为稳定 selector；字段 selector 与整张卡片相同时判为无效。
- 已实现：Side Panel 增加固定“本次校准场景”枚举；只保存安全枚举，不保存岗位名、候选人信息、公司名或页面正文。
- 已实现：`calibration_evidence.js` 升级为 `dom_calibration_sample_set.v2`，v1/v2 旧样本迁移为 legacy 且不计入当前证据；v3 独立样本键结合人工场景、扫描页面状态、path template、frame 摘要、可见卡片数量区间、脱敏结构指纹和 scanner/schema 版本。
- 测试证据：匿名合成 DOM 覆盖导航菜单拒绝、页面总容器拒绝、列表总容器 15 个按钮拒绝、15 张可见同构卡片识别、每卡 0/1 个按钮、隐藏卡片不计数、隐藏列表+详情、列表、列表+详情、同路径不覆盖结构、`data-v-*` 排除、字段整卡 selector 拒绝、selector 去重、同场景重复不计数、不同场景同结构计为独立、场景不匹配不计数、旧样本隔离。
- 当前验证：80 项 `unittest` 通过；`python -m compileall boss_automation tests` 通过；全部扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 JSON 文件解析通过；Manifest 权限审计通过；生产扩展 loopback 扫描通过；源码敏感形状扫描通过；UTF-8/frontmatter/wikilink 检查通过；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行页面点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历。
- 当前状态：`M2_A2_EVIDENCE_COLLECTION_READY` + `WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS` + `ZH_CN_DISPLAY_LAYER_READY`；真实 selector 未冻结，M2-B 未授权。

## 2026-08-08：M2-A.2 真实页面叶节点误判与卡片祖先边界修复

- 基线：`codex/m2a2-calibration-boundary-fix` / `775365b519419066bf3f2e8475ecd91c8b054899`；工作区 clean；无 remote。
- 新分支：`codex/m2a2-card-ancestor-boundary-fix`。
- 真实输入边界：用户指令总结最近一份真实 scanner-v3 脱敏报告；当前修复不读取真实 BOSS 页面、不把真实报告或候选人数据写入仓库，测试 fixture 全部为匿名合成 DOM。
- 已确认问题：scanner-v3 运行链路、人工场景和隐私校验正常，但卡片边界无效；旧报告把内部 `span.tag-item` 和 `div.timeline-item` 叶节点误判为候选人卡片，不能继续被描述为单纯样本数量不足。
- 已实现：`dom_calibration.js` 升级为 `dom_calibration_report.v4` / `dom_calibration_evidence.v3` / `m2a-readonly-scanner-v4` / `card-boundary-ancestor-v2`；扫描器以可见打招呼控件为锚点，在同一 frame 内回溯祖先链，选择最靠近单张候选人的最小有效复合卡片祖先。
- 已实现：卡片边界无效或未知时，`candidate_card_boundary_status` 为 `INVALID` 或 `UNKNOWN`，`visible_candidate_card_count`、`candidate_card_count` 和 `real_candidate_card_selector` 均保持 `UNKNOWN`，不显示历史错误数量或 0。
- 已实现：`calibration_evidence.js` 保留 v1/v2/v3 读取兼容；由 `m2a-readonly-scanner-v3` 生成的旧算法样本标记 `INVALIDATED_BY_CARD_BOUNDARY_ALGORITHM_UPDATE`，不计入当前有效独立样本、不参与 selector 置信度或冻结判断。修复后有效独立样本数从 0 重新开始。
- 已实现：Side Panel 中文显示卡片边界有效性、可信可见卡片数、已隔离旧算法样本数和旧算法隔离提示；边界无效时显示“未确认/未知/否”，不使用成功式计数。
- 测试证据：匿名合成 DOM 覆盖 17 张外层复合卡片、68 个内部标签、41 个内部时间线节点、部分卡片 0/1 打招呼控件、假叶节点家族拒绝、同构外层 wrapper 与内层 card 冲突时选择内层最小有效卡片、跨 frame 不聚合、旧 scanner-v3 样本保留但不计数、旧 sample set 迁移后有效计数归零。
- 当前验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；全部扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 JSON 文件解析通过；Manifest 权限审计通过；生产扩展 loopback 扫描通过；源码敏感形状扫描通过；UTF-8/frontmatter/wikilink 检查通过；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行页面点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历。
- 当前状态：`M2_A2_CARD_ANCESTOR_BOUNDARY_FIX_READY` + `INVALID_V3_SAMPLE_ISOLATED` + `WAITING_FOR_NEW_MANUAL_CALIBRATION_EXPORT` + `ZH_CN_DISPLAY_LAYER_READY`；`real_selector_frozen=false`，M2-B 未授权。

## 2026-08-08：M2-A.2 background onAlarm 启动阻断修复

- 基线：`codex/m2a2-card-ancestor-boundary-fix` / `f7dff9759278062008d3b002cbc1621bae5d06b9`；工作区 clean；无 remote。
- 新分支：`codex/m2a2-background-onalarm-fix`。
- 真实故障：用户重新加载扩展后 Side Panel 显示 `BLOCKED`，错误页报告 `Cannot read properties of undefined (reading 'onAlarm')`，上下文为 `background.js`，堆栈落在 `GET_STATUS -> statusPayload()` 附近。
- 诊断：当前分支全仓搜索没有 `.onAlarm`、`chrome.alarms` 或 `browser.alarms` 生产代码；Manifest 权限为 `tabs`、`storage`、`sidePanel`，没有 `alarms`。Git 历史显示旧直接 dry-run bridge 曾使用 `chrome.alarms.onAlarm.addListener`，但该能力不属于当前 M2-A.2 只读校准主线。
- 根因：在未声明 `alarms` 权限的 Manifest 下，`chrome.alarms` 为 `undefined`，旧 alarm 调度代码读取 `.onAlarm` 会阻断 background service worker。现有测试没有按 service worker 方式加载完整 `background.js`，因此没有覆盖缺失 Chrome API 的启动路径。
- 修复：不新增 `alarms` 权限；`background.js` 顶层事件注册改为先检查事件对象和 `addListener`；新增 Node VM background 回归，Chrome mock 不提供 `chrome.alarms`，仍能加载 background、触发安装/启动监听并通过 `GET_STATUS` 返回结构化状态。
- 状态修正：当前 next-required 状态改为 `WAITING_FOR_FIRST_V4_MANUAL_CALIBRATION_EXPORT`，明确 v4 真实扫描尚未开始；本次后台异常不解释为卡片边界失败，不生成、导出或计入任何新校准样本。
- 当前验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；全部扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 JSON 文件解析通过；Manifest 权限审计通过且未新增 `alarms`；生产扩展 loopback 扫描通过；源码敏感形状扫描通过；UTF-8/frontmatter/wikilink 检查通过；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行页面点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；真实 selector 未冻结，M2-B 未授权。

## 2026-08-08：M2-A.2 候选人列表 COUNT_ONLY 卡片边界修复

- 基线：`codex/m2a2-background-onalarm-fix` / `c79a3e2cd1fd15279aaa8b47af5844435fca39d1`；工作区 clean；无 remote。
- 新分支：`codex/m2a2-list-count-only-boundary-fix`。
- 真实输入边界：本轮不访问真实 BOSS 页面、不读取真实报告原文、不使用截图或真实候选人数据；测试 fixture 全部为匿名合成 DOM。
- 已确认问题：候选人列表页不应再提取姓名、年龄、学历、技能、经历、薪资、活跃时间、候选人 ID 或岗位 ID；继续把字段 selector UNKNOWN 当作列表扫描失败，会掩盖真正目标“卡片实例和数量识别”。
- 已实现：`dom_calibration.js` 升级为 `dom_calibration_report.v5` / `dom_calibration_evidence.v4` / `m2a-readonly-scanner-v5` / `card-boundary-count-only-v1`；报告固定输出 `list_extraction_mode = COUNT_ONLY` 和 `field_evidence_status = NOT_REQUIRED_FOR_CANDIDATE_LIST`。
- 已实现：COUNT_ONLY 边界算法以可见打招呼控件为锚点，使用粗粒度角色/区域/面积/class 相似度、统一 list owner、非重叠/非祖先检查和无控件同构卡片补充；多 frame 都形成有效卡片族且无法唯一确定时返回 `UNKNOWN`。
- 已实现：列表页不再记录候选人详情字段或平台候选人 ID；`platform_id.exists=false`，`real_candidate_card_selector=UNKNOWN`，`real_selector_frozen=false`。
- 已实现：`calibration_evidence.js` 升级为 `dom_calibration_sample_set.v4`；旧 scanner-v3 样本继续隔离为 `INVALIDATED_BY_CARD_BOUNDARY_ALGORITHM_UPDATE`；旧 v4 祖先算法样本保留但标记 `PREVIOUS_ANCESTOR_ALGORITHM_NOT_COUNTED`，不参与 `valid_count_only_sample_count`。
- 已实现：Side Panel 显示“列表提取模式：仅统计候选人卡片”“详情字段：列表页无需提取”“COUNT_ONLY 有效样本”；不再要求用户同时采集多个场景。
- 当前验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；全部扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 JSON 文件解析通过；Manifest 权限审计通过且未新增权限；生产扩展 loopback 扫描通过；源码敏感形状扫描通过（仅允许测试哨兵）；UTF-8/frontmatter/wikilink 检查通过；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行页面点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；真实 selector 未冻结，M2-B 未授权。

## 2026-08-08：M2-A.2 COUNT_ONLY 列表项边界第二次修复

- 基线：`codex/m2a2-list-count-only-boundary-fix` / `2d77865c5502a91ff5af1c187d64a19feed2f4e4`；工作区 clean；无 remote。
- 新分支：`codex/m2-a2-count-only-list-item-boundary-fix`。
- 真实输入边界：本轮未访问真实 BOSS 页面，未使用真实 HTML、截图、视频、真实导出报告原文或候选人数据；用户提供的路径仅作为诊断算法遗漏的层级证据，未写入代码、fixture、README、第二大脑或提交信息。
- 已确认问题：上一轮 COUNT_ONLY 算法可能在匿名列表结构中无法选择列表所有者下的直属复合列表项，且推荐/最新列表只按粗略 `candidate_list` 判断会让人工场景冲突被误计数。
- 已实现：scanner 升级为 `m2a-readonly-scanner-v6`，卡片边界算法升级为 `card-boundary-count-only-v2`；报告 schema 仍为 `dom_calibration_report.v5`，证据 schema 仍为 `dom_calibration_evidence.v4`。
- 已实现：直属复合 `li` 在共享列表所有者、同构、可见、互不包含、互不重叠且每卡 `0/1` 控件分布时优先作为卡片边界；内部 wrapper、标签、时间线节点、菜单项、列表容器和全局控件集合不得胜出。
- 已实现：结构场景证据新增 `scanner_scene`；人工选择与 scanner 安全结构/路由场景不一致时 `scene_match=false`，样本不计数，Side Panel 不展示成功卡片数。
- 静态审计：生产扩展未发现只读扫描、隐私预览、导出或 Side Panel 打开时触发刷新、导航、滚动、点击、输入、悬停、`executeScript`、定时扫描、轮询或 alarms；`tabs.update` 仅用于用户显式打开/复用页面时激活标签。
- 当前状态：`M2_A2_COUNT_ONLY_LIST_ITEM_BOUNDARY_FIX_READY` + `WAITING_FOR_FIRST_POST_FIX_COUNT_ONLY_MANUAL_CALIBRATION_EXPORT`；`valid_count_only_sample_count = 0`；`real_selector_frozen = false`；M2-B 未授权。
- 验证：80 项 `unittest` 通过；2 个 Node 契约测试通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；2 个 JSON 文件解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel` 且 host 权限保持 `https://*.zhipin.com/*`；生产扩展 loopback 扫描通过；敏感形状扫描通过（仅命中允许的占位符/测试哨兵）；真实 selector/path 扫描通过；UTF-8/frontmatter/wikilink 检查通过；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。

## 2026-08-08：M2-A.2 runtime readiness / state sync 修复

- 基线：`codex/m2-a2-count-only-list-item-boundary-fix` / `9f03b8538a08e924ea373066e2b9c68924181ee6`；工作区 clean；无 remote。
- 新分支：`codex/m2-a2-runtime-readiness-state-sync-fix`。
- 附件边界：两份脱敏 JSON 均为 `CURRENT_JOB_RECOMMENDED` 成功报告，均识别 15 张有效卡片；附件 A SHA-256 `9592f047c1a24c425e3183407387a63b36794d890866a6c4d00770d4687ab303`，`sample_id=m2a2-20260808T0826582-bba80ea3cab1`，`captured_at=2026-08-08T08:26:58.209Z`；附件 B SHA-256 `5b4cecbd189a749485ca8f1a2c1c6883ad6b65255e8183df75ebef9923b7c91d`，`sample_id=m2a2-20260808T0831259-8c74ed7653f1`，`captured_at=2026-08-08T08:31:25.977Z`。原始 JSON、真实 selector、候选人文字和业务 ID 未写入仓库。
- 已确认问题：Side Panel 当前 attempt 的 `BLOCKED/UNKNOWN` 可覆盖最近成功报告和持久样本摘要；`UNKNOWN` 曾参与 selector 候选统计；成功报告中已有有效样本时仍可能显示“等待第一份”。
- 已实现：新增 `READINESS_PROBE`，只读扫描前确认 content bridge / scanner readiness；每次点击生成 `scan_attempt_id`；同 attempt 重放复用结果，不同 attempt 并发返回 `SCAN_ALREADY_IN_PROGRESS`；active tab 改变返回 `ACTIVE_TAB_CHANGED`；last report 与 sample set 改为 `chrome.storage.local`；Side Panel 分层展示当前 attempt、最近成功报告和持久 evidence summary。
- 已实现：`UNKNOWN`、空值、null-like 和 reason-like selector 不计入真实 selector 候选；1 个有效样本后状态改为 `WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS`；边界有效与 selector 未知分离，仍不冻结任何真实 selector。
- 验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；140 个 JSON 文件解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel` 且 host 权限保持 `https://*.zhipin.com/*`；生产扩展 loopback 扫描通过；只读 content/scanner 动作扫描通过；源码敏感形状扫描通过；UTF-8/wikilink 检查通过；`git diff --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行页面点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未 push，未创建 remote；`real_selector_frozen=false`，M2-B 未授权。

## 2026-08-10：M2-A.2 推荐/最新激活场景标签分类修复

- 基线：`codex/m2-a2-runtime-readiness-state-sync-fix` / `361a8e4be463f1021fcf9cc9a1035a679a763ef9`；工作区 clean；无 remote。
- 新分支：`codex/m2-a2-active-scene-tab-classifier-fix`。
- 附件边界：推荐样本 SHA-256 `f5979845be954470b2a8915f2cc12928fcf738534316c2db90eb175f1f212c86`，`sample_id=m2a2-20260810T0131143-15b6f0a747b5`，`captured_at=2026-08-10T01:31:14.341Z`；最新样本 SHA-256 `9d66ff82eee86b4417955a99cca1764535413c8d3c54c64b9fbdb25e7f80e9b0`，`sample_id=m2a2-20260810T0136167-d96aa00671a3`，`captured_at=2026-08-10T01:36:16.707Z`。两份附件均识别 15 张有效卡片；原始 JSON、真实 selector、候选人文字和业务 ID 未写入仓库。
- 已确认问题：旧 `scannerSceneEvidence()` 先收集路径模板、前 120 个可见元素 id/class 等安全 token，再用 `sceneTokenFromStructuralText()` 判断推荐/最新；这把“页面存在推荐 token”错误当成“推荐 tab 已激活”。`/web/chat/recommend` 只能证明候选人列表页类别，不能决定推荐/最新 subtype。
- 已实现：`dom_calibration.js` 改为只从安全场景 tab 判断 subtype。唯一激活 tab 输出 `active_scene_tab_detected`；多场景激活输出 `scene_tab_state_ambiguous`；有 tab 但无激活状态输出 `scene_tab_state_unavailable`；没有 tab 证据输出 `scene_subtype_not_detected`。
- 已实现：`background.js` 的报告摘要补充 `scanner_scene` 和 `scanner_scene_reason_code`；`ui_text_zh_cn.js` 在技术详情展示扫描场景枚举/原因，并把成功 attempt 的空原因显示为“不适用”。
- 测试证据：匿名合成 DOM 覆盖推荐唯一激活、最新唯一激活、双激活冲突、无激活状态、非激活推荐噪声 + 最新激活、路径不能决定 subtype、frame-only 最新激活、top/frame 激活冲突、推荐样本后追加匹配最新样本可计为第二场景。
- 验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 JSON 文件解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel` 且 host 权限保持 `https://*.zhipin.com/*`；生产扩展 loopback 扫描通过；只读 content/scanner 动作扫描通过；生产扩展 cookie/alarms API 扫描通过；源码敏感形状扫描通过；Markdown UTF-8/BOM/wikilink 检查通过；禁用跨项目路径/附件原文扫描未发现当前交付污染，仅命中已标注旧路径历史记录；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行页面点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；真实 selector 未冻结，M2-B 未授权。

## 2026-08-10：M2-A.2 激活场景标签证据探针

- 基线：`codex/m2-a2-active-scene-tab-classifier-fix` / `2182eca4209471f0f86afa65791d36a6e039954c`；工作区 clean；无 remote。
- 新分支：`codex/m2-a2-active-scene-tab-evidence-probe`。
- 附件边界：最新脱敏附件 SHA-256 `94a178a14b991ccf940a98c395f9c288a9525d39d56a7b2b781639ce776d7402`，`sample_id=m2a2-20260810T0227266-1d2fe19bad14`，`captured_at=2026-08-10T02:27:26.658Z`，scanner 为 `m2a-readonly-scanner-v6`，卡片算法为 `card-boundary-count-only-v2`。附件原文、截图、真实 selector、候选人文字、页面正文和业务 ID 未写入仓库。
- 已确认问题：真实最新列表卡片边界有效且识别 15 张卡片，但 scanner 找到 2 个推荐/最新场景 tab 候选，旧激活谓词命中 0 个，因此输出 `scanner_scene=UNKNOWN`、`scanner_scene_reason_code=scene_tab_state_unavailable`。这不是 readiness、卡片边界、页面为空或默认推荐回归。
- 已实现：新增 `scene_tab_activation_probe.v1` 脱敏证据探针，只观察已识别场景 tab 候选、本节点、最多 2 层父节点、最多 4 个直接子节点和伪元素指示器类别；导出固定枚举、布尔和计数，不导出真实 DOM、selector、文本、URL query/fragment、XPath、颜色或候选人信息。
- 未改变：探针不参与生产 `scanner_scene` 判定；无当前可信激活信号时仍返回 `UNKNOWN`；scene mismatch 仍不计数；`valid_count_only_sample_count = 1`，`counted_manual_scenes = [CURRENT_JOB_RECOMMENDED]`；`real_selector_frozen=false`；Manifest 权限保持最小化；M2-B 和真实发送仍未授权。
- 验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 JSON 文件解析通过；Manifest 权限与 HEAD 对比保持 `tabs`、`storage`、`sidePanel` 且 host 权限保持 `https://*.zhipin.com/*`；生产扩展 loopback/远程脚本扫描通过；只读 content/scanner 动作扫描通过；源码敏感形状扫描通过（仅允许测试哨兵）；Markdown UTF-8/BOM/wikilink 检查、禁用路径/附件原文/真实 selector 扫描通过；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行页面点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；真实手工探针验证状态为 `REAL_BOSS_ACTIVE_SCENE_TAB_PROBE_MANUAL_TEST = NOT_RUN`。

## 2026-08-10：M2-A.2 当前可见候选人列表统一场景

- 基线：`codex/m2-a2-active-scene-tab-evidence-probe` / `30f690b69501953df767a6b8f68ccf13e5034279`；工作区 clean；无 remote。
- 新分支：`codex/m2-a2-current-visible-candidate-list`。
- 附件边界：最新脱敏附件 SHA-256 `9926989e533cd0e5df7f789e71c829fc299febce3fbbab35693be29964253275`，`sample_id=m2a2-20260810T0337410-377df3b804fc`，`captured_at=2026-08-10T03:37:41.001Z`，scanner 为 `m2a-readonly-scanner-v6`，卡片算法为 `card-boundary-count-only-v2`。附件原文、截图、真实 selector、候选人文字、页面正文和业务 ID 未写入仓库。
- 已确认问题：推荐和最新共用 `/web/chat/recommend`、同属 `candidate_list` 且使用相同 COUNT_ONLY 卡片边界算法；最新复验已证明当前可见列表有 15 张有效卡片且隐私通过，未计数仅由推荐/最新 subtype gate 阻塞。
- 已实现：新增统一 `CURRENT_VISIBLE_CANDIDATE_LIST` scope；旧 `CURRENT_JOB_RECOMMENDED` / `CURRENT_JOB_LATEST` 在读取时归一到统一 scope，原始 subtype 保留为审计字段；推荐/最新 subtype 降级为 observation-only，不参与扫描许可、scope match 或样本计数。
- 已实现：Side Panel 面向用户只显示“当前岗位－候选人列表”；下一建议改为另一份独立当前可见候选列表样本；旧未计数 UNKNOWN/mismatch 报告不追溯计数，已有 1 份推荐样本保留为通用列表样本。
- 验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 tracked JSON 解析通过；Manifest 权限与 HEAD 对比保持 `tabs`、`storage`、`sidePanel` 且 host 权限保持 `https://*.zhipin.com/*`、无 `alarms`；生产扩展 loopback/远程脚本扫描通过；只读动作扫描通过（仅允许导出链接 click 和显式激活 tab）；源码敏感形状扫描通过；真实 selector 字面量扫描通过；Markdown UTF-8/BOM/wikilink 检查通过；`git diff --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。真实页面手动验证状态仍为 `REAL_BOSS_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_TEST = NOT_RUN`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行页面点击、输入、聚焦、悬停、滚动、导航、刷新、切换推荐/最新、打招呼、交换或下载简历；真实 selector 未冻结，M2-B 未授权。

## 2026-08-11：M2-A.2 候选人详情根唯一化与字段结构探针

- 基线：`codex/m2-a2-candidate-detail-root-field-probe` / `a37f9a67cfe82c91346c7cf995ac60f086534bd3`；工作区已有本轮修改；无 remote。
- 附件边界：首份详情脱敏附件摘要为 SHA-256 `d4134517ffa5e432e229595c1f9a20f4c669ab6864b10d1d6772a578d5cbdf87`，`sample_id=m2a2-20260810T0841284-45ba9082218c`，`captured_at=2026-08-10T08:41:28.443Z`，schema 为 `dom_calibration_report.v5` / `dom_calibration_evidence.v4`，scanner 为 `m2a-readonly-scanner-v6`；附件原文、截图、真实 selector、候选人文字、页面正文和业务 ID 未写入仓库。
- 已确认问题：首份详情报告的旧根状态为 `DETAIL_ROOT_OBSERVED_NOT_FROZEN`，根候选 4 个，字段状态为 `DETAIL_FIELD_EVIDENCE_INSUFFICIENT`；这只能作为观察样本，不能计为唯一详情根或字段结构合格样本。
- 已实现：详情根算法升级为 `candidate-detail-root-ancestor-chain-v2`，只在同 frame 严格祖先链、最大字段覆盖平台和唯一内层根同时成立时输出 `DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN`；跨 frame、不相交根和未观察到详情分别失败关闭为 `DETAIL_ROOT_AMBIGUOUS` 或 `DETAIL_ROOT_NOT_OBSERVED`。
- 已实现：字段结构算法升级为 `candidate-detail-field-structural-assignment-v2`，字段证据不再输出 selector observation，只输出结构候选和脱敏计数；泛化短文本、标签值、父容器以及仅靠值形状命中的学历/薪资不得被当作字段成功。
- 已实现：详情样本计数拆分为 `detail_observation_sample_count`、`detail_root_qualified_sample_count` 和 `detail_field_qualified_sample_count`；旧 `DETAIL_ROOT_OBSERVED_NOT_FROZEN` 只计入观察样本。当前状态为 `M2_A2_CANDIDATE_DETAIL_ROOT_FIELD_PROBE_READY`、`WAITING_FOR_CANDIDATE_DETAIL_ROOT_FIELD_MANUAL_RETEST`、`detail_observation_sample_count = 1`、`detail_root_qualified_sample_count = 0`、`detail_field_qualified_sample_count = 0`、`real_selector_frozen=false`。
- 验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel` 且 host 权限保持 `https://*.zhipin.com/*`、无 `alarms`；生产扩展 loopback 扫描通过；只读动作/网络扫描通过；源码敏感形状扫描通过；Markdown UTF-8/BOM/wikilink 检查通过；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行页面点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、字段值、候选人文本、DOM 或截图；M2-B 未授权。

## 2026-08-11：M2-A.2 候选人详情字段探针修复

- 基线：`codex/m2-a2-candidate-detail-field-probe-remediation` / `84900240ce08efde53e1526ed7cd71fbd08d646c`；接续时工作区已有 `browser_extension/dom_calibration.js` 和 `tests/node_dom_calibration_test.js` 未完成改动；无 remote。
- 附件边界：最新详情脱敏附件摘要为 SHA-256 `12ec7e65777a4f1b41c6917ad82a5601819128811378afac6913fd366049fb29`，`sample_id=m2a2-20260811T0134573-ad229dda3f96`，`captured_at=2026-08-11T01:34:57.396Z`，schema 为 `dom_calibration_report.v5` / `dom_calibration_evidence.v4`，scanner 为 `m2a-readonly-scanner-v6`；附件原文、截图、真实 selector、候选人文字、页面正文和业务 ID 未写入仓库。
- 已确认问题：最新真实详情报告证明详情根算法有效，状态为 `DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN`，但字段结构仍为 `DETAIL_FIELD_EVIDENCE_INSUFFICIENT`；当前故障不应回滚 v4/v5 列表 COUNT_ONLY，也不应改动详情根 v2 算法。
- 已实现：字段结构算法升级为 `candidate-detail-field-structural-assignment-v3`，按 discovery、label/value relation、shape classifier 和 global assignment 分层赋值；字段证据只输出固定 label/section/shape/relation 枚举、计数和布尔。
- 已实现：仅值形状命中、父容器聚合文本、无唯一 label-value 关系、共享候选和多候选字段均失败关闭；新增匿名结构夹具覆盖完整字段通过、meta 顺序变化、shape-only 学历/薪资失败、summary 不被经验年限误判、技能 chip-list 和父槽位歧义。
- 已实现：`calibration_evidence.js` 的详情样本 context key 增加 `detail_field_assignment_algorithm_version`；Side Panel/runtime 状态切换为 `M2_A2_CANDIDATE_DETAIL_FIELD_PROBE_REMEDIATION_READY` 和 `WAITING_FOR_CANDIDATE_DETAIL_FIELD_PROBE_MANUAL_RETEST`。
- 当前状态：`valid_count_only_sample_count = 2`，`detail_observation_sample_count = 2`，`detail_root_qualified_sample_count = 1`，`detail_field_qualified_sample_count = 0`，`real_selector_frozen=false`；等待用户重新加载扩展后执行一次 `CURRENT_VISIBLE_CANDIDATE_DETAIL` 字段探针手动复验。
- 验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel` 且 host 权限保持 `https://*.zhipin.com/*`、无 `alarms`；生产扩展 loopback/远程脚本/未授权 API 扫描通过；只读扫描动作扫描通过；源码敏感形状扫描通过；Markdown UTF-8/BOM/wikilink 检查通过；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行页面点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、字段值、候选人文本、DOM 或截图；M2-B 未授权。

## 2026-08-11：M2-A.2 候选人详情浮窗作用域防护

- 基线：`codex/m2-a2-candidate-detail-field-probe-remediation` / `569b81d3dd6d75e6c27580a9c5695736d540bd48`；工作区 clean；无 remote。新分支：`codex/m2-a2-candidate-detail-overlay-scope-guard`。
- 附件边界：详情浮窗样本 SHA-256 `12ec7e65777a4f1b41c6917ad82a5601819128811378afac6913fd366049fb29`，`sample_id=m2a2-20260811T0134573-ad229dda3f96`，`captured_at=2026-08-11T01:34:57.396Z`，页面为 `candidate_list_with_detail`，详情根唯一合格；闭合后列表样本 SHA-256 `fe97a466718c55defea20ab8a631039d9b7c532b386ad64b10c6284c1ee05505`，`sample_id=m2a2-20260811T0220519-4db7e6c90e1b`，页面为 `candidate_list`；详情人工场景但未观察到浮窗的样本 SHA-256 `f487873eaaad08e275f694e48aa6db9c342c60ee939305690a16ca744b179306`，`sample_id=m2a2-20260811T0224498-e2ab9ee5e35f`，页面为 `candidate_list`，`detail_root_status = DETAIL_ROOT_NOT_OBSERVED`。附件原文、截图、真实 selector、候选人文字、页面正文和业务 ID 未写入仓库。
- 已确认问题：旧页面分类把列表基底与详情浮窗耦合，`candidate_list` 会短路详情维度；无根、根候选被拒或根歧义时仍可能从 document、body 或 fallback candidate 构造字段证据，导致出现伪 `inside_detail_root`；列表闭合后第三份列表样本曾可能继续计入有效样本。
- 已实现：scanner 升级为 `m2a-readonly-scanner-v7`，新增 `candidate-list-detail-overlay-composite-v1`，将 `base_surface_state` 和 `detail_overlay_state` 分开；`candidate_list` 不再阻断详情浮窗探测，只有唯一合格详情根才形成 `candidate_list_with_detail`。
- 已实现：新增 `qualified-detail-root-field-gate-v1`；字段 v3 只在唯一合格详情根存在时运行；未观察到详情、根候选不合格或根歧义时字段证据固定为 `NOT_RUN_NO_QUALIFIED_DETAIL_ROOT`，所有发现/分类/赋值/结构观察计数归零。
- 已实现：列表闭合后样本隔离为 `post_completion_list_observation = true` 和 `POST_COMPLETION_LIST_OBSERVATION_NOT_COUNTED`，样本聚合稳定排序后保持 `valid_count_only_sample_count = 2`，并单独显示 `post_completion_list_observation_count = 1`。
- 当前状态：`M2_A2_CANDIDATE_DETAIL_OVERLAY_SCOPE_GUARD_READY`、`WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_MANUAL_RETEST`、`valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 2`、`detail_root_qualified_sample_count = 1`、`detail_field_qualified_sample_count = 0`、`real_selector_frozen=false`。
- 验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel` 且 host 权限保持 `https://*.zhipin.com/*`、无 `alarms`；生产扩展 loopback/远程脚本/未授权 API 扫描通过；只读扫描动作扫描通过；源码敏感形状扫描通过；Markdown UTF-8/BOM/wikilink 检查通过；`git diff --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行页面点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、字段值、候选人文本、DOM 或截图；未冻结 selector；M2-B 未授权。

## 2026-08-11：M2-A.2 候选人详情浮窗成对差分探针

- 基线：`codex/m2-a2-candidate-detail-overlay-paired-delta-probe` / `1def7de1b99e265a2468dbf9c0028b5f59fc3e8e`；工作区已有本轮实现修改；无 remote。
- 附件边界：沿用已脱敏附件摘要；新增触发证据为 SHA-256 `2d5c11e427354f8e8760fdb821aac0d0fe332a628f966abeb71c0ff83d978b71`，其报告出现候选详情不合格判断但候选审计为空。附件原文、截图、真实 selector、候选人文字、页面正文和业务 ID 未写入仓库。
- 已确认问题：单次扫描无法可靠区分“详情浮窗未打开”“打开后结构未被发现”“新增结构其实是列表卡片/后代”“详情根 v2 输入候选为空”这几类故障；旧报告还可能出现 `CANDIDATES_OBSERVED_UNQUALIFIED` 但无候选审计的内部不变量缺口。
- 已实现：scanner 升级为 `m2a-readonly-scanner-v8`；新增 `candidate-detail-overlay-paired-delta-probe-v1`，Side Panel 提供点击前 baseline、点击后 after 和取消；content script 仅在同一页面生命周期内保存私有 session，background 只保存 pair 元数据。
- 已实现：after 捕获校验 frame/document 连续性；结构差分只输出固定枚举、计数和匿名结构桶；新增 `candidate-list-card-hard-exclusion-v1`，硬排除列表卡片、卡片后代、列表聚合容器、app shell 和 baseline 卡片家族形状。
- 已实现：只有硬排除通过的 paired delta 候选会以 `root_input_mode = paired_delta_candidates` 转发给详情根 v2；若候选为空或审计为空，会输出明确 root/field gate 原因而非伪造字段证据。
- 当前状态：`M2_A2_CANDIDATE_DETAIL_OVERLAY_PAIRED_DELTA_PROBE_READY`、`WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_PAIRED_MANUAL_CAPTURE`、`valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 2`、`detail_root_qualified_sample_count = 1`、`detail_field_qualified_sample_count = 0`、`real_selector_frozen=false`。
- 验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel` 且 host 权限保持 `https://*.zhipin.com/*`、无 `alarms`；生产扩展 loopback/网络 primitive 扫描通过；只读扫描动作扫描通过；源码敏感形状扫描通过；Markdown UTF-8/BOM/wikilink 检查通过；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行真实点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、字段值、候选人文本、DOM 或截图；未冻结 selector；M2-B 未授权。

## 2026-08-11：M2-A.2 paired overlay 候选收敛与审计闭环

- 基线：`codex/m2-a2-candidate-detail-overlay-paired-delta-probe` / `f4c3cf65d6dbb5f62ff6ab27cff70e48da12465c`；工作区 clean；无 remote。实施分支：`codex/m2-a2-paired-overlay-candidate-convergence-audit`。
- 附件边界：真实 paired 诊断样本 `m2a2-20260811T0516265-f831f28b61bf` / `captured_at=2026-08-11T05:16:26.530Z` / SHA-256 `d50b8674c0cd25d7b5c673ca9152f0b82cb7fc069c82dffada18b3f099128592` 只记录安全摘要；正向 root v2 对照样本 `m2a2-20260811T0134573-ad229dda3f96` / SHA-256 `12ec7e65777a4f1b41c6917ad82a5601819128811378afac6913fd366049fb29`；无合格根回归样本 SHA-256 `2d5c11e427354f8e8760fdb821aac0d0fe332a628f966abeb71c0ff83d978b71`。附件原文、截图、真实 selector、DOM、class/id token、候选人文字、字段值、页面正文、pair token 和业务 ID 未写入仓库。
- 代码审计：`pairedDeltaElementsForFrame()` 产生 raw paired delta 候选；旧 `forwarded_candidate_count=101` 实际表示 hard-exclusion-passed，不等于 root v2 真实输入；`MAX_OVERLAY_AUDIT_RECORDS=40` 只影响导出截断；`selectDetailRootAnalysis()` 在 `normalizeRootInputCandidates()` 后形成 root v2 候选，旧报告中的 8 个 root candidates 是 root v2 内部候选输出，不是完整 101 输入的闭合账本。
- 已实现：scanner 升级为 `m2a-readonly-scanner-v9`，paired 探针升级为 `candidate-detail-overlay-paired-delta-probe-v2`；新增 `candidate-detail-overlay-region-convergence-v1` 和 `paired-overlay-candidate-ledger-v1`，raw delta 先经过 hard exclusion、frame-local region projection、leaf-to-region collapse、root forwarding map，再成为 root actual input。
- 已实现：候选账本覆盖完整 raw delta，每个候选拥有 terminal outcome 或映射目标；导出 audit 显式输出 `audit_total_count`、`audit_exported_count`、`audit_omitted_count` 和 `audit_truncated`；`forwarded_candidate_count` 改为 root actual input，旧 hard-exclusion-passed 语义保留为 `legacy_hard_exclusion_passed_count`。
- 已实现：保留 `candidate-detail-root-ancestor-chain-v2`；新增 `candidate-detail-root-prequalification-hint-v1` 仅用于 pre-root 轻量结构 hint，不运行、不读取、不产生 field v3 输出。field v3 仍只在唯一合格详情根后运行；无唯一合格根时保持 `NOT_RUN_NO_QUALIFIED_DETAIL_ROOT`。
- 已实现：`paired_diagnostic_evidence_obtained=true` 与 `NOT_REQUIRED_EVIDENCE_ALREADY_CAPTURED` 同步到 top-level report、storage summary、runtime state 和 Side Panel；`calibration_evidence_obtained=false` 继续表示未取得可计入合格校准/冻结的证据，不把 diagnostic 误计数。
- 当前状态：`M2_A2_PAIRED_OVERLAY_CANDIDATE_CONVERGENCE_READY`、`WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_PAIRED_MANUAL_RETEST`、`REAL_BOSS_CANDIDATE_DETAIL_OVERLAY_PAIRED_MANUAL_RETEST = NOT_RUN`、`valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 2`、`detail_root_qualified_sample_count = 1`、`detail_field_qualified_sample_count = 0`、`real_selector_frozen=false`。
- 验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`，无 `alarms`、无 `cookies`、无 `scripting`；生产扩展 loopback/网络 primitive 扫描通过；只读动作扫描通过；附件路径/密钥形状扫描通过；Markdown UTF-8/BOM/wikilink 检查通过；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行真实点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、字段值、候选人文本、DOM、截图或附件；未冻结 selector；未 push、未创建 remote、未进入 M2-B。

## 2026-08-11：M2-A.2 列表 hard-negative、field trace 与 paired 状态持久化

- 基线：`codex/m2-a2-list-hard-negative-field-trace-state-persistence` / `6d4b3c2dffcac21079cf28a3449d1094e7b4c4c2`；工作区承接本轮未完成实现修改；无 remote。
- 真实证据解释：用户截图确认 baseline 前后均为纯列表、无详情浮窗；此前普通 document discovery 的 `UNIQUE_QUALIFIED` 属于误判，不作为新样本失败处理。已知 paired v2 历史诊断成立，但本轮新实现真实 paired retest 仍为 `NOT_RUN`。
- 已实现：新增 `candidate-detail-presence-hard-negative-v1`，使 document discovery 在缺少独立详情 presence 时 fail closed；paired provenance 仍可进入 root v2。
- 已实现：新增 `candidate-detail-field-trace-v1`，field v3 输出 discovered -> structural -> classified -> assigned 的守恒 trace、terminal outcome、拒绝原因和审计截断元数据；本轮未修改 field v3 的结构接受、分类、赋值或 required coverage 规则。
- 已实现：新增 `paired_diagnostic_state.v1`，将 `historical_paired_diagnostic_evidence_obtained=true` 与 `current_implementation_manual_retest_completed=false` 分离并持久化；后续普通报告不会用默认 false 覆盖历史 true。
- 当前状态：`M2_A2_LIST_HARD_NEGATIVE_FIELD_TRACE_STATE_FIX_READY`、`WAITING_FOR_LIST_HARD_NEGATIVE_FIELD_TRACE_PAIRED_MANUAL_RETEST`、`REAL_BOSS_CURRENT_IMPLEMENTATION_PAIRED_MANUAL_RETEST = NOT_RUN`、`valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`、`real_selector_frozen=false`。
- 验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`，无 `alarms`、无 `cookies`、无 `scripting`；生产扩展 loopback/网络 primitive 扫描通过；content/scanner 自动页面动作扫描通过；变更文件附件路径/密钥形状扫描通过；Markdown BOM 检查通过；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行真实点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、字段值、候选人文本、DOM、截图或附件；未冻结 selector；未 push、未创建 remote、未进入 M2-B。

## 2026-08-11：M2-A.2 field trace summary closure

- 基线：`codex/m2-a2-field-trace-summary-closure` / `cedde1259dc02ceb2e53f9f3873fe027f4a2bf76`；工作区承接本轮目标实现修改；无 remote。
- 附件边界：`(20)` 脱敏 paired 复验 SHA-256 `f09852fb2269e8baf57a02161364076ccb72a53fdb7d6fbf67f9ba12521b6cc9` 只记录安全摘要，不记录附件路径、截图、真实 selector、DOM、class/id token、候选人文字、字段值、页面正文、pair token 或业务 ID。
- 已确认：`(20)` 是有效复验，`pair_status = PAIRED_EVIDENCE_READY`，`context = CONTEXT_CONTINUOUS`，`62 raw delta -> 5 hard excluded -> 57 mapped -> 1 frame-local region -> root v2 input 1 -> accepted 1 / rejected 0`；paired ledger `invariant_status = OK`，mapping 完整，root/field 无循环依赖，paired 诊断未计数，权威计数保持 `2 / 1 / 3 / 2 / 0`。
- 已确认：字段阻塞为 `61 discovered -> 0 structural -> 0 classified -> 0 assigned`，旧 trace 统一终止于 `NO_STRUCTURAL_RELATION_ACCEPTED`，不足以判断三个 structural detector 各自拒绝原因；本轮不得直接放宽字段接受规则。
- 已实现：新增 `candidate-detail-structural-detector-trace-v1`，对 `LABEL_VALUE_PARENT_CHILD_SLOTS`、`LABEL_VALUE_SIBLING`、`SECTION_HEADING_FOLLOWING_REGION` 输出逐 detector outcome/reason 账本，并验证每个 detector 的 outcome 总数等于 discovered 候选数。
- 已实现：新增 `document-discovery-presence-guard-shadow-v1`，在 paired baseline/after 中记录普通 `document_discovery` presence guard 的不计数 shadow diagnostic；paired root 主链仍保留 `root_input_mode = paired_delta_candidates`。
- 已实现：`current_implementation_manual_retest_completed=true` 时，stored report、`evidence_summary.next_required_status`、runtime、GET_STATUS 和 Side Panel 摘要统一为 `WAITING_FOR_CANDIDATE_DETAIL_FIELD_TRACE_MANUAL_REVIEW`，不再保留旧 `WAITING_FOR_LIST_HARD_NEGATIVE_FIELD_TRACE_PAIRED_MANUAL_RETEST`。
- 当前状态：`valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`、`real_selector_frozen=false`；final paired manual retest 仍为 `NOT_RUN`。
- 验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`，无 `alarms`、无 `cookies`、无 `scripting`；生产扩展 loopback/cookie/debugger 扫描通过；content/scanner 只读动作扫描通过；变更文件附件路径和密钥形状扫描通过；Markdown BOM、UTF-8 和 wikilink 检查通过；`git diff --check` 和 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行真实点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、字段值、候选人文本、DOM、截图或附件；未冻结 selector；未 push、未创建 remote、未进入 M2-B。

## 2026-08-12：M2-A.2 detector v2 账本、计数语义与 layout shadow 诊断

- 基线：`codex/m2-a2-detector-ledger-layout-shadow` / `65f5c2dde14f90100df212722deedaa25c4d2a96`；工作区承接本轮实现修改；无 remote。
- 附件边界：`(21)` 脱敏 paired 复验 SHA-256 `a837999c0d78d8a51fc3cba4faee9a6ec1bdbec75ea4ff79b5bc8b97c84cdb1e` 只记录安全摘要，不记录附件路径、截图、真实 selector、DOM、class/id token、候选人文字、字段值、页面正文、pair token 或业务 ID。
- 已确认：`(21)` 已证明 paired/root/field trace 主链和 presence guard shadow 闭合，`pair_status = PAIRED_EVIDENCE_READY`，`context = CONTEXT_CONTINUOUS`，`77 raw delta -> 5 hard excluded -> 72 mapped/projected -> 71 collapsed -> 1 root input -> accepted 1 / rejected 0`；字段链仍为 `76 discovered -> 0 structural -> 0 classified -> 0 assigned`。
- 已实现：`candidate-detail-structural-detector-trace-v2` 将 `detector_attempt_count` 明确定义为 `node_detector_outcome_total`，守恒语义为 `discovered_candidate_count * detector_type_count`；旧 branch 计数只作为 deprecated 审计字段保留。
- 已实现：新增 `candidate-detail-layout-shadow-detector-v1`，只输出 `SAME_CONTAINER_LABEL_VALUE`、`TOP_COMPOSITE_SUMMARY`、`HEADING_NESTED_CONTENT_REGION` 三类脱敏 shadow 诊断，不改变 field v3 structural/classification/assignment/required coverage 规则。
- 已实现：Side Panel 技术行区分 `current_attempt_counted`、`current_paired_diagnostic_counted` 和 `latest_authoritative_detail_scan_counted`；paired 诊断和 layout shadow 诊断均不计数，不影响权威计数。
- 当前状态：`M2_A2_DETECTOR_LEDGER_UI_SEMANTICS_LAYOUT_SHADOW_READY`、`WAITING_FOR_CANDIDATE_DETAIL_LAYOUT_SHADOW_PAIRED_MANUAL_RETEST`、`REAL_BOSS_LAYOUT_SHADOW_PAIRED_MANUAL_RETEST = NOT_RUN`、`valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`、`real_selector_frozen=false`。
- 验证：80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`，无 `alarms`、无 `cookies`、无 `scripting`；生产扩展 loopback/cookie/debugger 扫描通过；BOSS DOM 只读动作扫描通过，Side Panel 本地导出链接点击为允许项；变更文件附件路径和密钥形状扫描通过；Markdown BOM、UTF-8 和 wikilink 检查通过；`git diff --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行真实点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、字段值、候选人文本、DOM、截图或附件；未冻结 selector；未 push、未创建 remote、未进入 M2-B。

## 2026-08-12：M2-A.2 候选人详情可见字段读取

- 基线：`codex/m2-a2-detector-ledger-layout-shadow` / `c43f6a8e64b6f3789c0ba992e56c5117a9fbfd86`；实施分支：`codex/m2-a2-candidate-visible-fields`；起始工作区 clean；无 remote。
- 已确认根因：详情浮窗可见文字此前只在 scanner 内部临时读取，随后被 `detailElementEvidence()` / layout shadow 诊断链转成脱敏结构枚举与计数，正式报告不保留字段值，Side Panel 没有产品字段来源。
- 已实现：新增 `candidate_visible_fields.v1` 会话级产品 payload；paired-after 找到唯一合格详情根后读取交换简历前已显示字段，content script 将脱敏校准 report 和 `candidate_visible_fields` 分离发送，background 只把字段存入 `chrome.storage.session` 或内存回退，Side Panel 新增“候选人详情”区分组展示。
- 隐私边界：真实字段值不进入 `last_redacted_calibration_report.v5`、paired 脱敏 JSON、detector trace、layout shadow audit、控制台日志、SQLite、文件、项目文档或 `chrome.storage.local`；开始新的 paired-before、after 失败、取消或用户清除时清空旧字段。
- 验证：合成 DOM 测试覆盖详情字段提取、敏感片段过滤和脱敏报告不含字段值；Node standalone 测试覆盖 session storage 保存、无 session storage 时内存回退、不写 `chrome.storage.local`、导出 JSON 不含字段值、清除动作和 Side Panel 渲染；真实 Chrome 验收仍为 `REAL_CHROME_RETEST_NOT_RUN`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行真实点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、真实字段值、候选人文本、DOM、截图或附件；未冻结 selector；未 push、未创建 remote、未进入 M2-B。

## 2026-08-12：M2-A.2 候选人详情可见字段 session pipeline 修复

- 基线：`codex/m2-a2-candidate-visible-fields-pipeline-fix` / `6da348d41f65b93e5b2ce69ab193cae20cef3c59`；起始工作区承接本轮未完成实现修改；无 remote。
- 已确认问题：上一轮字段读取实现已能在合成 DOM 中提取字段，但 paired-after 返回形态、content/background/session/status/Side Panel 链路没有完整计数闭合，旧文档中“不可枚举附着”的描述也已不符合当前 envelope 设计。
- 已实现：scanner paired-after 成功结果显式返回 `{ redacted_report, candidate_visible_fields, candidate_visible_fields_pipeline }`；content script 只把 redacted report 作为公开校准报告，把字段 payload 和 pipeline 作为独立消息字段发送；background 只把字段和 pipeline 存入 `chrome.storage.session` 或内存回退，`GET_STATUS` 补充 status 返回计数；Side Panel 渲染后在技术详情显示 panel 渲染计数。
- 隐私边界：`candidate_visible_fields_pipeline.v1` 只记录 extract/content/background/session/status/panel 的计数、布尔和枚举，不包含字段值、selector 或 DOM；字段值和 pipeline 均不写入 `last_redacted_calibration_report.v5`、paired 导出 JSON、`chrome.storage.local`、日志、SQLite、项目文档或附件。
- 验证：80 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`；生产扩展 loopback/cookie/debugger/scripting/alarms/导航触发扫描通过；diff 密钥形状扫描通过；Markdown BOM 检查通过；`git diff --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。真实 Chrome 验收仍为 `REAL_CHROME_RETEST_NOT_RUN`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行真实点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、真实字段值、候选人文本、DOM、截图或附件；未冻结 selector；未 push、未创建 remote、未进入 M2-B。

## 2026-08-12：M2-A.2 候选人详情可见字段分区解析修复

- 基线：`codex/m2-a2-real-dom-section-parser-fix` / `d9f0748c14cda7834854903591e3a0ba703eb0ec`；起始工作区 clean；无 remote。
- 已确认根因：`extractHeaderSummaryFields()` 在整棵详情根上调用 `visibleLabelValuePairs()`，后者允许父容器用 direct label 聚合子节点文本；`candidateVisibleLabelField()` 可把“城市/地点/地区”归入期望城市，而旧 `validCandidateVisibleValue()` 对期望字段缺少形状约束，导致跨区域文本可能进入期望字段。
- 已实现：`extractCandidateVisibleFields()` 先构建 section map，再按 `HEADER`、`JOB_EXPECTATION`、`PERSONAL_DESCRIPTION`、`WORK_EXPERIENCE`、`PROJECT_EXPERIENCE`、`EDUCATION_EXPERIENCE`、`SKILLS`、`UNKNOWN_SECTION` 分区提取；期望字段只接受 `JOB_EXPECTATION`，教育/工作/项目/未知区域默认不得进入期望字段。
- 已实现：新增字段专属 validator、跨 section 拒绝、标量字段歧义拒绝和 parser 计数；`candidate_visible_fields_pipeline.v1` 新增 section 数、分区候选数、跨区/区域/形状/歧义拒绝数，仍不包含字段值、selector 或 DOM。
- 测试：新增合成 DOM 回归覆盖教育经历不得映射到期望城市/岗位/行业/薪资、同一详情根内多相邻区块正向提取、只有教育经历无求职期望时默认不产生期望字段，以及 content/background/session/status/Side Panel 计数链保留 parser 数字。
- 验证：80 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`；生产动作边界扫描通过；敏感形状扫描只命中允许的文档/fixture/占位项；Markdown UTF-8/BOM 检查通过；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行真实点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、真实字段值、候选人文本、DOM、截图或附件；未冻结 selector；未 push、未创建 remote、未进入 M2-B；真实 Chrome 验收仍为 `REAL_CHROME_RETEST_NOT_RUN`。

## 2026-08-12：M2-A.2 候选人详情嵌套 section discovery 修复

- 基线：`codex/m2-a2-real-dom-section-parser-fix` / `a26f4399bca9eacd416a6b65abb096e67e618759`；新分支：`codex/m2-a2-real-dom-section-discovery-fix`；起始工作区 clean；无 remote。
- 已确认根因：旧 `candidateVisibleSemanticHeadingElement()` 只检查候选 section 的浅层直接子节点，且 `buildCandidateVisibleSectionMap()` 把 section 元素等同于发现 heading 的浅层父节点；真实 DOM 中标题文字位于多层 wrapper/span 和含图标/按钮的标题行时，只能发现标题行或完全漏发现正文 section，导致候选归区坍缩为 HEADER。`candidateVisibleSectionForElement()` 在没有有效正文 section 时继续用 HEADER 覆盖所有首个 section 之前的候选，解释了第三次真实验收中的 `section_count=1`、`header_candidate_count=19`、`accepted_field_count=0`。
- 已实现：新增短受控 heading alias 识别、局部文本 helper、父子 heading 去重、最小局部 wrapper 边界、同流 DOM interval fallback、HEADER 截止和 UNKNOWN 回退；不使用全根/大父容器 `textContent.includes()`，不写死真实 selector、class 链或 XPath。
- 已实现：`candidate_visible_fields_pipeline.v1` 新增 heading probe、recognized heading、各 section heading、deduplicated heading、local wrapper boundary、DOM interval boundary 和 section discovery failure reason 计数/枚举；content、background、GET_STATUS 和 Side Panel 技术行均保留这些字段。
- 测试：新增合成真实形态 DOM 覆盖嵌套标题行、标题图标/按钮噪声、跨多区大父容器负向、DOM 顺序 fallback、独立右栏不串区、HEADER 只覆盖首个正文标题之前、教育经历不得污染期望字段，以及 pipeline 新计数跨 content/background/session/status/panel 守恒。
- 操作边界：本轮未访问真实 BOSS 页面、未调用真实 AI、未执行真实点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、真实字段值、候选人文本、DOM、截图或附件；未冻结 selector；未 push、未创建 remote、未进入 M2-B。
- 验证：80 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；14 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`；生产扩展 loopback/cookie/debugger/scripting/alarms 扫描通过；content/scanner 只读动作扫描通过；敏感形状扫描仅命中允许的占位符和测试哨兵值；Markdown UTF-8/BOM/Wikilink 检查通过；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。真实 Chrome 验收仍为 `REAL_CHROME_RETEST_NOT_RUN`，`real_selector_frozen=false`。

## 2026-08-13：M2-A.2 候选人详情真实 DOM 候选生成与结构适配修复

- 基线：`codex/m2-a2-real-dom-candidate-generation-fix` / `0f46b277374ade6def78689c239f1789daa8eeac`；起始工作区承接本轮未完成实现修改；无 remote。
- 已确认根因：产品字段 parser 在 section discovery 后仍有真实 DOM 候选生成缺陷：字段标签行可能被父容器合成为 section heading；HEADER 截止点使用 heading leaf 会把首个 section wrapper 误纳入 HEADER；双子节点 label/value 兼容路径未先校验明确字段标签，可能把非标签文本当作标签；无标签 article/card 形式的项目和教育经历缺少稳定 payload。
- 已实现：字段标签+值行不再参与 heading 输入；`firstSectionIndex` 改为使用 section wrapper 起点；双子节点兼容路径必须通过 `candidateVisiblePairLabel()`；重复字段候选在提交前去重，避免统计膨胀和标量字段歧义删除。
- 已实现：`candidate_visible_fields.v1` 增加 `project_experiences` 和 `education_experiences` 会话级 payload；工作、项目、教育经历支持对应 section 内 article/card entry + token shape 提取；项目标题优先进入项目名称，动作长文本进入描述。
- 已实现：`candidate_visible_fields_pipeline.v1` 继续只输出脱敏计数、布尔和枚举，新增/保留 eligible text blocks、header tokens、section entry、raw candidate、分区候选和重复/source/shape/ambiguity 拒绝计数；字段值不进入脱敏报告、导出 JSON、日志、SQLite、项目文档或 `chrome.storage.local`。
- 当前计数：本轮不改变 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0` 和 `real_selector_frozen=false`。
- 验证：80 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；14 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`；生产扩展 loopback/cookie/debugger/scripting/alarms/navigation 边界扫描通过；Markdown UTF-8/BOM 检查通过；附件路径/密钥形状扫描通过，唯一 `csrf_token: "ignored legacy"` 为既有测试哨兵并已 allowlist；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行真实点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、真实字段值、候选人文本、DOM、截图或附件；未冻结 selector；未 push、未创建 remote、未进入 M2-B；真实 Chrome 验收仍为 `REAL_CHROME_RETEST_NOT_RUN`。

## 2026-08-13：M2-A.2 HEADER 身份区与正式 parser v2 账本离线修复

- 基线：`codex/m2-a2-real-dom-candidate-generation-fix` / `809e4d8a453bf1b14370b93ea0cb3f068050bab0`；新分支：`codex/m2-a2-header-identity-zone-parser-ledger-fix`；起始工作区 clean；无 remote。
- 已确认根因：正式产品 parser 的旧 HEADER token 路径用“首个 section 前文本块 + 短文本形状”生成 `display_name`，未要求唯一身份区、头像/摘要近邻或同容器 meta 关系；操作控件子节点和操作语义未在候选生成前形成统一硬排除，导致头部操作文本可能被当成姓名。旧 `field_evidence.field_pipeline_trace` 是 legacy/calibration structural trace，不是 Side Panel 产品字段来源。
- 已实现：新增结构化 `HEADER_IDENTITY_ZONE`，无 label 的姓名/年龄/学历/工作年限/求职状态只从唯一身份区逐 token 提取；button、link、role、focusable、toolbar 及操作语义文本在候选生成前排除；姓名不再只靠“短中文文本”判断。
- 已实现：`candidate_visible_fields_pipeline.v2` 统一正式 parser 匿名账本，记录身份区、排除、候选、拒绝、提取与 content/background/session/status/panel 守恒计数；redacted report/export JSON 可包含该匿名账本，但不包含字段值、selector、DOM 或页面正文。
- 验证：80 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；14 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel` 和 `https://*.zhipin.com/*`；生产扩展 loopback/cookie/debugger/scripting/alarms 与 content/scanner 页面动作扫描通过；密钥形状扫描通过，历史 SHA-256 摘要中的 phone-like 子串按误报处理；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 当前边界：未访问真实 BOSS 页面、未调用真实 AI、未执行点击、输入、滚动、导航、刷新、打招呼、交换或下载简历；未冻结 selector；未 push、未创建 remote、未进入 M2-B；真实 Chrome 验收仍为 `REAL_CHROME_RETEST_NOT_RUN`。

## 2026-08-13：M2-A.2 一次性脱敏 DOM 结构诊断导出

- 基线：`codex/m2-a2-one-time-redacted-dom-structure-diagnostic` / `d6246d76d1451160fa07c4f9452fc70f7fef538d`；起始工作区承接本轮实现修改；无 remote。
- 背景：真实页面字段链当前卡点是身份区识别失败和 section 标题入口失败；既有 `dom_calibration_report.v5` 只保留统计、枚举和统一拒绝码，无法判断真实父子层级、节点顺序、role/aria/class signal 与标题/身份候选相对位置。
- 已实现：新增 `EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE` 消息；Side Panel 增加“导出一次脱敏结构样本”按钮；background 在 M2-A.2、paired evidence ready、context continuous、唯一合格详情根为 1、当前激活 BOSS HTTPS 标签页且 content script 支持诊断时放行；content script 只在当前唯一合格详情根子树内生成 `dom_structure_diagnostic.v1`。
- 已实现：诊断 serializer 只输出匿名节点 ID、标签枚举、父子关系、节点顺序、深度、可见/交互枚举、role/aria 枚举、文本类型枚举、section/identity 候选关系、heading gate 枚举和每份报告随机盐生成的短 class token hash；不输出原始文本、真实 class/id、selector、DOM path、坐标、HTML、Cookie、Token、Storage、字段值或 salt。
- 已实现：成功后只持久化 `redacted_dom_structure_diagnostic_v1_consumed=true`，不保存报告、nodes、字段值、selector 或 DOM；失败、来源不允许或 paired provenance 不足不消耗一次性授权。
- 保持不变：字段 parser、详情根 v2、paired overlay v2、layout shadow detector、COUNT_ONLY 计数、selector 冻结状态、Manifest 权限和 M2-B 授权均不改变；该诊断固定 `diagnostic_only=true`、`counts_for_evidence=false`、`real_selector_frozen=false`。
- 验证：80 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；全部扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel` 和 `https://*.zhipin.com/*`，无 `downloads`、`scripting`、`cookies`、`debugger`、`webRequest`、`alarms`；生产扩展 loopback/cookie/debugger/scripting/downloads/alarms/webRequest 与浏览器 storage 边界扫描通过；content/background/scanner 只读动作扫描通过；diff 密钥形状扫描通过，唯一 `csrf_token: "ignored legacy"` 为既有测试哨兵并已 allowlist；Markdown UTF-8/BOM/连续问号检查通过；`git diff --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 当前计数：本轮不改变 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0` 和 `real_selector_frozen=false`。
- 操作边界：未访问真实 BOSS 页面、未导出真实样本、未调用真实 AI、未执行真实点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、真实字段值、候选人文本、DOM、截图或附件；未冻结 selector；未 push、未创建 remote、未进入 M2-B。
- 下一步：用户重新加载扩展，手动打开一个当前可见候选人详情浮窗，点击一次“导出一次脱敏结构样本”，返回 `dom_structure_diagnostic.v1.json`；本轮无需继续导出新的 `dom_calibration_report.v5`。
## 2026-08-13：M2-A.2 扩展范围脱敏 DOM 结构诊断 v2

- 基线：`codex/m2-a2-one-time-redacted-dom-structure-diagnostic` / `5d272c945ce77a5e79caaca44b074d1680aa1792`；新分支：`codex/m2-a2-v2-expanded-redacted-dom-structure-diagnostic`；起始工作区 clean；无 remote。
- 背景：真实 `dom_structure_diagnostic.v1` 已证明 v1 诊断范围落在右侧“操作栏 + 经历概览”子面板，不包含左侧身份摘要和正式详情区块；本轮只增加一次性 v2 扩展范围诊断，不修改正式字段 parser、详情根算法、selector 状态或校准证据。
- 已实现：新增 `EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2` 消息、Side Panel v2 按钮、background v2 one-shot 门禁和 content script v2 只读诊断入口；v2 从 v1 当前根向上选择同时包含身份簇、至少两个正式 section subtype 和 v1 根的最小安全共同祖先，拒绝 body/html、app shell、无关列表/聊天区域和超节点上限范围。
- 已实现：v2 serializer 只输出匿名节点 ID、标签枚举、父子关系、顺序、深度、可见/交互枚举、role/aria 枚举、class signal、每报告加盐短 class token hash、直接文本类型枚举、正式 section subtype、后代类型计数和 relationship enum；不输出原始文本、真实 class/id、selector、DOM path、坐标、HTML、Cookie、Token、Storage、字段值、salt、URL 或平台候选人 ID。
- 已实现：v2 使用独立 `redacted_dom_structure_diagnostic_v2_consumed`，不读取、清除、覆盖或复用 v1 consumed；成功后只持久化 v2 consumed 布尔值，不保存报告或 nodes。并发点击在 background 捕获前 fail-closed 为 `V2_DIAGNOSTIC_IN_PROGRESS`；失败响应不透传 content 的原始 payload。
- 保持不变：正式字段 parser、详情根 v2、paired overlay v2、layout shadow detector、COUNT_ONLY 计数、selector 冻结状态、Manifest 权限和 M2-B 授权均不改变；v2 固定 `diagnostic_only=true`、`counts_for_evidence=false`、`real_selector_frozen=false`。
- 验证：待最终验证汇总；当前已通过 `node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 的 v2 相关回归。
- 当前计数：本轮不改变 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0` 和 `real_selector_frozen=false`。
- 操作边界：未访问真实 BOSS 页面、未导出真实 v2 样本、未调用真实 AI、未执行真实点击、输入、聚焦、悬停、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、真实字段值、候选人文本、DOM、截图或附件；未冻结 selector；未 push、未创建 remote、未进入 M2-B。
- 下一步：用户重新加载扩展，手动打开一个当前可见候选人详情浮窗，点击一次“导出一次扩展范围脱敏结构样本”，返回 `dom_structure_diagnostic.v2.json`；本轮无需继续导出新的 `dom_calibration_report.v5`。

## 2026-08-13：M2-A.2 v2 导出点击控制链修复

- 基线：`codex/m2-a2-v2-expanded-redacted-dom-structure-diagnostic` / `109015eea484ddfd0a3467fb7bad7a89f7232ff9`；新分支：`codex/m2-a2-v2-diagnostic-export-click-pipeline-fix`；起始工作区 clean；无 remote。
- 用户实测症状：重新加载扩展、打开候选人完整详情并点击“导出一次扩展范围脱敏结构样本”后，没有下载、进度、成功提示或错误提示；当前没有 `dom_structure_diagnostic.v2.json` 可分析，不能要求用户在修复前重复点击。
- 首个确认断点：`browser_extension/side_panel.js` 的旧 `exportRedactedDomStructureSampleV2()` 在点击后先设置 in-flight/禁用按钮，然后直接等待 `EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2`；没有同步渲染进度，也没有统一捕获 runtime lastError、无响应、超时、协议错误、schema/隐私校验失败或本地下载失败。离线 VM 复现中，消息卡住时已发送 `GET_STATUS` 和 `EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2`，但 v2 状态文案和预览区保持旧值，按钮禁用。
- 已实现：Side Panel 新增 v2 状态机 `IDLE -> CHECKING_STATE -> REQUESTING_CAPTURE -> VALIDATING_RESPONSE -> TRIGGERING_DOWNLOAD -> DOWNLOAD_TRIGGERED / FAILED / CONSUMED`；新增固定 v2 状态和错误码；点击第一条同步效果进入 `CHECKING_STATE`；消息发送增加显式超时和 runtime lastError 映射；成功响应先校验 report schema、privacy sentinel 和 forbidden key，再用 Side Panel 本地 Blob + 临时 anchor 触发 `dom_structure_diagnostic.v2.json` 下载。
- 已实现：background 的 `getRedactedDomStructureDiagnosticV2State()` 返回 `V2_DIAGNOSTIC_AVAILABLE`、`V2_DIAGNOSTIC_REQUEST_IN_PROGRESS`、`V2_DIAGNOSTIC_CONSUMED` 或 `V2_DIAGNOSTIC_STATE_UNAVAILABLE`；in-flight 错误码统一为 `V2_DIAGNOSTIC_REQUEST_IN_PROGRESS`；中文显示层补齐固定错误码。
- one-shot 结论：生成报告前失败、门禁失败或并发拒绝不应消耗 v2；如果报告已成功返回且后台状态已 consumed，但 Side Panel 本地下载失败，界面显示 `V2_DIAGNOSTIC_CONSUMED_WITHOUT_CONFIRMED_DOWNLOAD`，不得自动清除 consumed 或再次采集。离线代码无法证明用户当前 Chrome v2 授权仍为 `AVAILABLE`。
- 保持不变：本轮未修改正式字段 parser、详情根算法、v2 scope/direct-text 算法、paired overlay、layout shadow、COUNT_ONLY 计数、selector/phase/M2-B 授权、v1/v2 consumed storage key 或 Manifest 权限；未重置 consumed，未保存 v2 报告或节点到 storage。
- 验证：80 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_dom_calibration_test.js` 与 `node tests\node_extension_standalone_test.js` 通过；14 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel` 和 `https://*.zhipin.com/*`，无 `downloads`、`scripting`、`cookies`、`debugger`、`webRequest`、`alarms`；生产扩展无 loopback、cookie/debugger/scripting/downloads/alarms/webRequest API、真实页面导航/输入/滚动/发送/AI 调用；Side Panel/popup 命中的 `.click()` 均为本地 anchor 下载；敏感密钥形状、UTF-8/BOM/连续问号、`git diff --check` 均通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未调用真实 AI、未执行真实页面点击、输入、聚焦、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、字段值、候选人文本、DOM、截图或附件；未冻结 selector；未 push、未创建 remote、未进入 M2-B；修复后真实 v2 复测为 `REAL_V2_RETEST_NOT_RUN`。
- 下一步：用户重新加载扩展后先看 Side Panel v2 状态；若为 `V2_DIAGNOSTIC_AVAILABLE`，再手动打开详情并点击一次导出，交回 `dom_structure_diagnostic.v2.json`；若为 consumed，停止并等待用户是否追加一次性授权。

## 2026-08-14：M2-A.2 最小可见候选人字段读取器

- 基线：`codex/m2-a2-v2-diagnostic-export-click-pipeline-fix` / `d6dcd52b3f356cc94c67120b125f9d8988bf039a`；新分支：`codex/m2-a2-minimal-visible-candidate-field-reader`；起始工作区 clean；无 remote。
- 已实现：字段值从 `chrome.storage.session` 持久化路径移除，`candidate_visible_fields.v1` 和 `candidate_visible_fields_pipeline.v2` 只保存在 background volatile memory，并通过 `GET_STATUS` 返回给当前 Side Panel；`candidate_visible_fields_summary.storage_scope = side_panel_memory`。
- 已实现：Side Panel “候选人详情”按基本信息、求职期望、个人描述、工作经历、项目经历和教育经历分区展示；标量缺失逐项显示“未读取到字段”，工作/项目/教育经历缺失也显示占位，不残留上一位候选人的字段。
- 已实现：产品字段读取路径继续使用唯一合格详情根内的小语义区，收紧 HEADER 身份区为至少两个不同 meta token，个人描述不再回退到更宽的 section body fallback；字段结构证据、详情根算法、v2 scope、COUNT_ONLY 计数、v1/v2 consumed 状态、Manifest 权限和 M2-B 授权均不改变。
- 隐私边界：字段值只允许存在于当前页面 content script、扩展消息响应、background volatile memory 和当前 Side Panel 渲染；不写入 `chrome.storage.local`、`chrome.storage.sync`、`chrome.storage.session`、SQLite、日志、脱敏报告、导出 JSON、项目文档、网络或 AI 请求。匿名 `candidate_visible_fields_pipeline.v2` 仍只保留计数、布尔和固定枚举。
- 验证：80 项 `python -m unittest discover -s tests -v` 串行通过；`python -m compileall boss_automation tests` 通过；`node tests\node_dom_calibration_test.js` 与 `node tests\node_extension_standalone_test.js` 通过；14 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`；生产扩展无 loopback、cookies、debugger、scripting、downloads、webRequest、alarms 或网络接口；content/background/scanner 页面动作扫描通过，`win.location.href` 仅作只读 origin/path 观测；字段值调试、日志、storage、完整 payload、`[FORCE]`、`.dialog-wrap` 和临时调试 UI 形状扫描通过；UTF-8/BOM/连续问号扫描通过；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未启动 Playwright/Selenium/新浏览器、未调用真实 AI、未执行真实点击、输入、聚焦、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、候选人正文、DOM、截图、Cookie、Token 或浏览器 profile；未冻结 selector；未 push、未创建 remote、未进入 M2-B。
- 当前计数：本轮不改变 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0` 和 `real_selector_frozen=false`。
- 下一步：用户重新加载扩展，手动打开一个当前可见候选人详情浮窗，执行一次真实 Chrome 字段显示验收；不再导出新的 `dom_calibration_report.v5`、`dom_structure_diagnostic.v1/v2` 或新增结构诊断，不进入 M2-B。

## 2026-08-14：M2-A.2 真实候选人字段读取调用链修复

- 基线：`codex/m2-a2-minimal-visible-candidate-field-reader` / `2da7f2e34856602f71d02dca8059ae7e5f76f371`；新分支：`codex/m2-a2-live-field-reader-call-chain-fix`；起始工作区 clean；无 remote。
- 已确认断点：2da7f2e 的真实 Chrome 验收显示页面已有候选人字段但 Side Panel 全空；代码层首个确定断点是生产链路缺少直接字段读取入口，旧产品字段 payload 只随 paired-after 校准路径附带，Side Panel/background/content 没有完整的手动按钮 -> 当前活动 BOSS tab -> 真实 reader -> volatile memory -> Side Panel 渲染链路。
- 已实现：新增正式消息 `READ_CURRENT_VISIBLE_CANDIDATE_FIELDS`；Side Panel “读取当前候选人详情”按钮点击后先清空旧字段并禁用并发；background 使用单调 request id、in-flight 标记和当前活动 BOSS tab 转发；content script 直接调用现有 `readCurrentVisibleCandidateFields(document, window, ...)`；background 只把字段、pipeline 和 `candidate_visible_field_read_status.v1` 保存在 volatile memory；Side Panel 立即渲染本次字段和固定原因码。
- 隐私边界：字段值唯一允许路径为当前 content script -> 本次扩展消息响应 -> background volatile memory -> 当前 Side Panel 展示；不写入 `chrome.storage.local`、`chrome.storage.sync`、`chrome.storage.session`、SQLite、日志、console、脱敏报告、导出 JSON、项目文档、网络或 AI 请求。状态只包含 reader/content/background/panel 计数、布尔和固定枚举。
- 保持不变：本轮不修改详情根算法、field v3 结构证据、paired overlay、layout shadow、COUNT_ONLY 计数、v1/v2 consumed 状态、Manifest 权限、真实 selector 冻结状态或 M2-B 授权；不新增 DOM 诊断版本、不新增原始文本调试区、不重采 `dom_structure_diagnostic.v1/v2`。
- 验证：80 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_dom_calibration_test.js` 与 `node tests\node_extension_standalone_test.js` 通过；14 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`；生产扩展 loopback、forbidden Chrome API、页面动作、危险调试文本、字段值 storage/log/report 形状、UTF-8/BOM/连续问号和严格密钥形状扫描通过；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未启动 Playwright/Selenium/新浏览器、未调用真实 AI、未执行真实点击、输入、聚焦、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、候选人正文、DOM、截图、Cookie、Token 或浏览器 profile；未冻结 selector；未 push、未创建 remote、未进入 M2-B。
- 当前计数：本轮不改变 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0` 和 `real_selector_frozen=false`。
- 下一步：用户重新加载扩展，手动打开一个当前可见候选人详情浮窗，点击一次“读取当前候选人详情”，执行真实 Chrome 字段显示复验；不再导出新的 `dom_calibration_report.v5`、`dom_structure_diagnostic.v1/v2` 或新增结构诊断，不进入 M2-B。

## 2026-08-14：M2-A.3 图形详情截图采集 PoC

- 基线：`codex/m2-a2-live-field-reader-call-chain-fix` / `d62f059638ad289028ea3af716fe722d7e17df2a`；新分支：`codex/m2-a3-graphical-detail-capture-poc`；起始工作区 clean；无 remote。
- 路线结论：`DETAIL_DOM_TEXT_ROUTE_ABANDONED`，候选人详情正文不再继续作为 DOM 文本生产读取路线；`LIST_DOM_SUMMARY_ROUTE_RETAINED`，列表页 DOM 摘要和硬筛输入继续保留。
- 已实现：Side Panel 新增“图形详情采集”区域，支持选择详情区域、截取当前屏、添加当前屏、完成采集和清除截图；content script 在用户触发后创建扩展 overlay，拖拽后只返回 viewport 几何并拦截尾随 click/contextmenu；background 使用 `chrome.tabs.captureVisibleTab` 对当前活动 BOSS tab 截图并按 viewport/image 比例裁剪；Side Panel 使用 Blob/Object URL 预览并在清除、替换或卸载时释放。
- 已实现：`graphical_detail_capture_session.v1` 只保存匿名状态、region、段数、尺寸、字节数和持久化布尔；原始整屏截图只存在于一次消息处理瞬时内存，裁剪图只在本次响应和当前 Side Panel 内存中存在；tab 切换、tab 关闭、页面导航、清除或迟到响应会清空/忽略会话。
- Manifest：新增最小 `activeTab` 权限以支持当前标签页截图；权限保持 `tabs`、`storage`、`sidePanel`、`activeTab`，host 权限保持 `https://*.zhipin.com/*`；无 `<all_urls>`、`downloads`、`scripting`、`debugger`、`cookies`、`webRequest` 或 `alarms`。
- 验证：80 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_dom_calibration_test.js` 与 `node tests\node_extension_standalone_test.js` 通过；全部扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限/host 校验通过；生产扩展 loopback、forbidden Chrome API、content 页面动作、`data:image` storage/log/report 形状扫描通过；`git diff --check` 和 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未执行真实页面截图、未启动 Playwright/Selenium/新浏览器、未调用 OCR、视觉 AI 或真实 AI、未执行真实页面点击、输入、聚焦、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、候选人正文、DOM、截图、Cookie、Token 或浏览器 profile；未冻结 selector；未 push、未创建 remote、未进入 M2-B。
- 当前状态：`GRAPHICAL_DETAIL_CAPTURE_POC_READY_OFFLINE`、`REAL_CHROME_GRAPHICAL_CAPTURE_RETEST_NOT_RUN`、`OCR_NOT_IMPLEMENTED`、`VISION_AI_NOT_IMPLEMENTED`、`CAPTURE_VALUES_VOLATILE_ONLY`、`REAL_SELECTOR_FROZEN_FALSE`、`M2B_NOT_AUTHORIZED`。
- 下一步：用户重新加载扩展，手动打开一个候选人详情，点击“选择详情区域”，框选图形详情正文，点击“截取当前屏”，确认 Side Panel 出现正确裁剪预览；不得继续 DOM 报告采样，不进入 OCR/AI 或 M2-B。
## 2026-08-14：M2-A.3 图形详情截图按钮启用修复

- 基线：`codex/m2-a3-graphical-detail-capture-poc` / `713d27960ac68cbc310995df98e525aaaf4d7303`；新分支：`codex/m2-a3-capture-button-enablement-fix`；起始工作区 clean；无 remote。
- 用户实测症状：真实 Chrome 中 Side Panel 已显示“已选择详情区域；可以截取当前屏”和具体区域尺寸，但“截取当前屏”按钮仍为 disabled；截图调用尚未发生，因此不是 `activeTab` 或 `captureVisibleTab` 权限失败。
- 首个确认断点：`browser_extension/side_panel.js` 的旧 `selectGraphicalDetailRegion()` 在 `graphicalCaptureInFlight=true` 时渲染 REGION_READY 响应并禁用按钮，`finally` 清除 in-flight 后只手工恢复“选择详情区域”按钮，没有通过同一渲染入口重新推导“截取当前屏”按钮。
- 已实现：新增 `deriveGraphicalCaptureControls(snapshot)` 和 canonical graphical capture snapshot，统一推导 `canSelectRegion`、`canCaptureCurrent`、`canAddCurrent`、`canComplete`、`canClear`；`renderGraphicalCaptureSession()` 同时负责状态文案和按钮状态。REGION_READY 且 region 有效、无 in-flight、未达 6 段上限时启用“截取当前屏”；权限 unknown 不提前禁用，真正截图失败后再由 background 返回错误。
- 已实现：Side Panel 本地操作、background `GET_STATUS` 恢复和截图响应均走同一 render/control-update 入口；增加 render token，迟到 snapshot 不得覆盖更新的 REGION_READY 状态；不修改 overlay 框选、截图裁剪、Manifest、列表 reader、DOM parser、OCR、视觉 AI、真实 AI 或 M2-B 入口。
- 验证：80 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；14 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`、`activeTab`，host 权限保持 `https://*.zhipin.com/*`；生产扩展 loopback、禁用 Chrome API、真实页面动作、`data:image` storage/log/export、危险调试形状扫描通过；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未执行真实页面截图、未启动 Playwright/Selenium/新浏览器、未调用 OCR、视觉 AI 或真实 AI、未执行真实页面点击、输入、聚焦、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、候选人正文、DOM、截图、Cookie、Token 或浏览器 profile；未冻结 selector；未 push、未创建 remote、未进入 M2-B。
- 当前状态：`CAPTURE_BUTTON_ENABLEMENT_FIXED_OFFLINE`、`REAL_CHROME_CAPTURE_RETEST_NOT_RUN`、`CAPTURE_VISIBLE_TAB_PERMISSION_NOT_YET_VERIFIED`、`OCR_NOT_IMPLEMENTED`、`VISION_AI_NOT_IMPLEMENTED`、`REAL_SELECTOR_FROZEN_FALSE`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。
- 下一步：用户重新加载扩展，刷新 BOSS 页面一次，重新打开 Side Panel，打开候选人详情，选择详情区域，确认“截取当前屏”立即变为可点击，点击一次并检查是否出现正确裁剪预览。

## 2026-08-14：M2-A.3 图形详情截图端到端链路加固

- 基线：`codex/m2-a3-capture-button-enablement-fix` / `478e5eed0caeeb0394b6e3bb96c1c097ae14b30f`；新分支：`codex/m2-a3-graphical-capture-end-to-end-hardening`；起始工作区 clean；无 remote。
- 用户实测症状：真实 Chrome 中“截取当前屏”按钮已启用且点击已确认，但未进入“正在截取当前屏…”，截图数保持 0，预览为空，且没有 reason code；因此按钮 enablement 已修复，但真实点击到截图预览链路仍存在静默失败风险。
- 已确认问题：旧截图链路存在多个可独立静默的断点，包括点击 handler guard 仍可能读取旧状态、点击后未强制同步进入 CAPTURING、background 响应 schema 不足以让 Side Panel 端校验并裁剪、失败阶段缺少统一 reason code 保留、测试直接调用局部流程而没有贯穿真实 Side Panel DOM `.click()` 到预览 `<img>` 的生产 orchestrator。
- 已实现：新增 `runGraphicalCaptureAttempt(snapshot, adapters)` 作为 Side Panel 生产 orchestrator；真实按钮 `.click()` 后立即设置 in-flight/action 并渲染 CAPTURING；发送 `CAPTURE_GRAPHICAL_DETAIL_SEGMENT`；background 校验 active BOSS tab 并调用 `chrome.tabs.captureVisibleTab`；返回 `graphical_detail_capture_response.v1`、request id、一次性整屏 image data URL 和图片尺寸；Side Panel 校验 response、解码、按 viewport/image 比例裁剪、创建 Blob/Object URL、通过 `ADD_GRAPHICAL_DETAIL_SEGMENT` 原子提交匿名元数据，并渲染截图段和预览 `<img>`。
- 已实现：失败路径统一显示 reason code 并解除 in-flight；覆盖 active tab 缺失、非 BOSS tab、截图权限错误、后台无响应、runtime lastError、schema 错误、session mismatch、非图片 data URL、解码失败、裁剪越界、裁剪/Blob/Object URL/提交失败、超时、迟到响应和连续双击；新增中文错误映射，避免问号占位文案。
- 验证：80 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；14 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`、`activeTab`，host 权限保持 `https://*.zhipin.com/*`；消息协议、重复监听、静默 return/空 catch、`data:image` storage/log/report/export、Object URL 释放、forbidden API、loopback、真实页面动作和危险调试形状扫描通过；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未执行真实页面截图、未启动 Playwright/Selenium/F12/Network/新浏览器、未调用 OCR、视觉 AI 或真实 AI、未执行真实页面点击、输入、聚焦、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、候选人正文、DOM、截图、Cookie、Token 或浏览器 profile；未冻结 selector；未 push、未创建 remote、未进入 M2-B。
- 当前状态：`GRAPHICAL_CAPTURE_FULL_CHAIN_AUDITED_OFFLINE`、`REAL_CLICK_TO_CAPTURING_PATH_FIXED_OFFLINE`、`BACKGROUND_CAPTURE_MESSAGE_PATH_VERIFIED_OFFLINE`、`SYNTHETIC_CAPTURE_TO_PREVIEW_E2E_PASS`、`SILENT_CAPTURE_FAILURES_REMOVED`、`REAL_CHROME_CAPTURE_RETEST_NOT_RUN`、`CAPTURE_VISIBLE_TAB_PERMISSION_NOT_YET_VERIFIED`、`OCR_NOT_IMPLEMENTED`、`VISION_AI_NOT_IMPLEMENTED`、`REAL_SELECTOR_FROZEN_FALSE`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。
- 下一步：唯一真实验收是用户重新加载扩展，刷新 BOSS 页面一次，重新打开 Side Panel，打开候选人详情，选择详情区域，点击一次“截取当前屏”，确认先出现“正在截取当前屏…”，随后出现裁剪预览或唯一明确 failure stage + reason code。

## 2026-08-15：M2-A.3 一次性无截图渲染源验证

- 基线：`codex/m2-a3-graphical-capture-end-to-end-hardening` / `59b243aab46719716f94e5e514f92d5c85828dc7`；新分支：`codex/m2-a3-one-shot-render-source-probe`；起始工作区 clean；无 remote。
- 路线目标：本轮不继续修截图权限，不执行截图、OCR、视觉 AI 或真实 AI；只验证候选人图形详情文字是否能从页面本来发生的同源 Fetch/XHR 结构化响应或 Canvas 2D `fillText`/`strokeText` 绘制指令匿名归约得到。
- 已实现：新增 `render_source_probe_main.js` MAIN world `document_start` 休眠探针，包装 fetch、XHR open/send、Canvas 2D fillText/strokeText 和可用的 OffscreenCanvas 2D；原函数参数、返回值、异常和 this 保持不变，探针默认不计数，只有用户显式 arm 后才观察。
- 已实现：新增 `render_source_probe_bridge.js` isolated bridge，严格校验 namespace、schema、session nonce、summary allowlist、非负有限计数和固定枚举；无效、stale 或含 raw key 的消息只增加匿名 invalid count，不透传原始文本、URL、header、HTML、selector、class/id 或字段值。
- 已实现：background 新增 volatile `render_source_probe_session.v1`、匿名 summary 归并、固定结论推导和 tab 切换/关闭/导航失效；Side Panel 新增“无截图渲染源验证”区，支持开始、结束判定和清除，并显示同源响应、候选结构匹配、Canvas 文字绘制和唯一结论。
- Manifest：新增精确 `https://*.zhipin.com/*` 下的 MAIN/document_start content script 和 isolated bridge；权限未增加，仍为 `tabs`、`storage`、`sidePanel`、`activeTab`，host 权限仍为 `https://*.zhipin.com/*`；无 `<all_urls>`、`debugger`、`webRequest`、`scripting`、`cookies`、`downloads` 或 `alarms`。
- 验证：80 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_dom_calibration_test.js`、`node tests\node_extension_standalone_test.js` 和 `node tests\node_render_source_probe_test.js` 通过；16 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest MAIN/document_start 和权限精确校验通过；隐私、loopback、forbidden Chrome API、render-source storage、危险调试形状、页面动作和 raw 泄漏扫描通过；UTF-8/BOM/连续问号扫描通过；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未执行真实 render source probe、未执行真实页面截图、未启动 Playwright/Selenium/F12/Network/新浏览器、未调用 OCR、视觉 AI 或真实 AI、未执行真实页面点击、输入、聚焦、滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、候选人正文、DOM、截图、Cookie、Token、Storage 或浏览器 profile；未冻结 selector；未 push、未创建 remote、未进入 M2-B。
- 当前状态：`ONE_TIME_RENDER_SOURCE_PROBE_READY_OFFLINE`、`REAL_RENDER_SOURCE_PROBE_NOT_RUN`、`FETCH_XHR_OBSERVATION_READONLY`、`CANVAS_TEXT_OBSERVATION_READONLY`、`RAW_VALUES_NOT_PERSISTED`、`SCREENSHOT_NOT_USED`、`OCR_NOT_USED`、`AI_NOT_USED`、`REAL_SELECTOR_FROZEN_FALSE`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。
- 下一步：用户重新加载扩展，刷新 BOSS 页面一次，确保候选人详情关闭并停留在列表，Side Panel 点击“开始一次无截图验证”，手动打开一名候选人详情，等详情完整显示后点击“结束验证并判定”，返回最终结论和匿名计数截图；不得要求导出 DOM、Network、原始响应或候选人文本。
## 2026-08-15：M2-A.3 候选人详情 Canvas 像素直采

- 基线：`codex/m2-a3-one-shot-render-source-probe` / `c9428f124266d3ac8af9fbb44e23ac7f2759d19c`；新分支：`codex/m2-a3-direct-canvas-pixel-capture`；起始 remote 为空。接管时分支已创建且工作区已有本轮实现改动，未执行 reset、clean、stash、push 或 remote 创建。
- 路线结论：用户提供的真实 render source 结果为 `same_origin_response_count = 6`、`candidate_structure_match_count = 0`、`canvas_text_draw_count = 0`、`NO_READABLE_TEXT_SOURCE_FOUND`；真实详情结构为 `div#resume > canvas#resume`，因此当前主线为 `DETAIL_DOM_TEXT_ROUTE_ABANDONED`、`RENDER_SOURCE_TEXT_ROUTE_EXHAUSTED`、`DIRECT_RESUME_CANVAS_PIXEL_ROUTE_SELECTED`。
- 已实现：content script 新增 `resolveVisibleCandidateResumeCanvas()` 和 `captureCurrentResumeCanvasFrame()`，只接受当前可见、唯一、尺寸合理、与详情区域相交且父子关系明确的 `div#resume > canvas#resume`；使用 `canvas.toBlob("image/png")` 和 FileReader 生成一次性 PNG data URL，并返回固定 schema、request id、尺寸、字节数和 reason code。
- 已实现：background 新增 `canvas_detail_capture_session.v1` volatile 会话，支持开始、采集当前 Canvas、撤销上一段、完成、清除和状态读取；保存有序段只在 service worker 内存中，做 in-flight 门禁、active tab 不变校验、schema/MIME/大小/总字节校验、精确重复帧拒绝、tab 切换/关闭/导航清空。
- 已实现：Side Panel 当前默认显示“Canvas 简历采集”，状态文案、按钮启用和 handler guard 统一来自 canonical canvas snapshot；用户点击开始 -> 采集当前简历画面 -> background/content -> volatile segment `0 -> 1` -> Object URL `<img>` 预览，用户手动滚动后可继续采集多段。
- 旧路线：`captureVisibleTab` / `graphical_detail_capture_session.v1` 截图链保留为 dormant fallback，不作为当前默认 UI；`activeTab` 因该 fallback 仍有生产代码消费者而保留。未新增 `<all_urls>`、`downloads`、`scripting`、`debugger`、`cookies`、`webRequest` 或 `alarms`。
- 隐私边界：Canvas 图片只允许存在于 content -> background -> Side Panel 的当前扩展会话内存；不写入 `chrome.storage.*`、SQLite、文件、日志、脱敏报告、导出 JSON、剪贴板、网络或 AI 请求。Side Panel Object URL 在清除、撤销、替换和卸载时释放。
- 验证：80 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_dom_calibration_test.js`、`node tests\node_extension_standalone_test.js`、`node tests\node_render_source_probe_test.js`、`node tests\node_canvas_detail_capture_test.js` 通过；16 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限为 `tabs,storage,sidePanel,activeTab`，host 权限为 `https://*.zhipin.com/*`。
- 安全扫描：生产扩展 loopback/forbidden Chrome API 扫描通过，未命中 `chrome.cookies`、`chrome.debugger`、`chrome.scripting`、`chrome.downloads`、`chrome.webRequest`、`chrome.alarms`；content/background/scanner/render probe 页面业务动作扫描通过；`data:image` 只出现在校验和内存预览路径；危险调试形状、`.innerText`、`_debug_raw_text_lines`、`DEBUG_line_`、`[FORCE]`、硬编码 `.dialog-wrap`、候选人原文 console 输出、BOM 和连续问号损坏形状扫描通过。
- Git 检查：`git diff --check` 通过（仅 Windows CRLF 提示）；`git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未执行真实 Canvas `toBlob`、未执行真实页面截图、未启动 Playwright/Selenium/F12/Network/新浏览器、未调用 OCR、视觉 AI 或真实 AI、未执行真实页面点击、输入、聚焦、自动滚动、导航、刷新、打招呼、交换或下载简历；未保存真实 selector、候选人正文、DOM、截图、Cookie、Token、Storage 或浏览器 profile；未冻结 selector；未 push、未创建 remote、未进入 M2-B。
- 当前状态：`DIRECT_RESUME_CANVAS_CAPTURE_READY_OFFLINE`、`REAL_CANVAS_TOBLOB_RETEST_NOT_RUN`、`MANUAL_SCROLL_MULTI_SEGMENT_FLOW_READY`、`CANVAS_SEGMENTS_VOLATILE_ONLY`、`NO_STORAGE_NO_LOG_NO_EXPORT`、`OCR_NOT_IMPLEMENTED`、`VISION_AI_NOT_IMPLEMENTED`、`REAL_SELECTOR_FROZEN_FALSE`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。
- 下一步：用户重新加载扩展，刷新 BOSS 页面，打开候选人详情，开始 Canvas 简历采集，采集当前简历画面并确认第一段预览；手动向下滚动详情，再采集 2-4 段，完成采集并确认预览顺序、段数和状态全部正确。
## 2026-08-15：产品路线重置为列表卡片初筛

- 基线：从 `codex/m2-a3-direct-canvas-pixel-capture` / `63658156c27866fa4898c2f79ff4863f38b0cc59` 创建 `codex/m2-route-reset-list-card-first-screening`；起始工作区 clean；remote 为空。
- 已删除：`dom_calibration.js`、`calibration_evidence.js`、`render_source_probe_main.js`、`render_source_probe_bridge.js`、`popup.html`、`popup.js`、`screening_protocol.js`、`node_dom_calibration_test.js`、`node_render_source_probe_test.js`、`node_canvas_detail_capture_test.js`。
- 已新增：`browser_extension/list_card_reader.js`、`tests/node_list_card_reader_test.js`。
- 已重构：Manifest 权限移除 `activeTab`；content/background/Side Panel/message protocol/runtime/ui text 切换到 `READ_CURRENT_CANDIDATE_LIST_CARDS` 和 volatile candidate list；settings schema 移除当前脱敏报告偏好，旧字段仅作为 legacy 忽略。
- 当前链路：Side Panel click -> background active BOSS tab -> content readiness -> `BossListCardReader.readVisibleCandidateListCards()` -> background volatile memory -> Side Panel 渲染。
- 数据边界：候选人字段值不写 Storage、日志、报告、文件、网络或 AI 请求；未来 AI payload 排除姓名、头像、原始平台 ID、URL、Cookie、Token、Storage 和操作控件文本。
- 验证：81 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_extension_standalone_test.js` 与 `node tests\node_list_card_reader_test.js` 通过；11 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`，不含 `activeTab`；生产扩展 loopback、forbidden Chrome API、旧路线消息、页面动作、候选人字段 Storage/log/report/export、危险调试形状、UTF-8/BOM/连续问号扫描通过；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面，未启动真实浏览器、Playwright、Selenium、F12 或 Network，未调用真实 AI，未点击候选人、打开详情、滚动、输入、刷新或导航，未打招呼、申请或下载简历，未发送通知，未读取 Cookie、Token、Storage、请求头、浏览器 profile、截图、Canvas、DOM 诊断或候选人正文。
- 真实验收：列表卡片字段读取真实 Chrome 验收仍为 `REAL_CHROME_LIST_FIELD_RETEST_NOT_RUN`；下一步只允许用户在候选人列表页点击“读取当前候选人列表”并返回脱敏 Side Panel 截图。
- 状态：`PRODUCT_ROUTE_RESET_TO_LIST_CARD_FIRST`、`DETAIL_DOM_ROUTE_REMOVED`、`RENDER_SOURCE_PROBE_REMOVED`、`GRAPHICAL_SCREENSHOT_ROUTE_REMOVED`、`CANVAS_CAPTURE_ROUTE_REMOVED`、`ACTIVE_TAB_PERMISSION_REMOVED`、`LIST_CARD_VISIBLE_FIELD_READER_READY_OFFLINE`、`LIST_CARD_VALUES_VOLATILE_ONLY`、`REAL_CHROME_LIST_FIELD_RETEST_NOT_RUN`、`AI_PRESCREEN_NOT_RUN`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。

## 2026-08-15：M2-A.4 真实列表卡片发现静默 0 修复

- 基线：从 `codex/m2-route-reset-list-card-first-screening` / `abaf367389a943b66bb051b6e72e1f682e5835e5` 创建 `codex/m2-a4-live-list-card-discovery-fix`；起始工作区 clean；remote 为空。
- 用户实测症状：真实 Chrome 视频显示当前 BOSS 候选人列表有 4-5 张可见卡片和“打招呼”控件，Side Panel 按钮、background/content 消息链路均已触发，但最终显示 0 张和“尚无本次候选人列表”。
- 首个确认断点：旧 `list_card_reader.js` 只从 `li.card-item`、`div.candidate-card-wrap`、`div.card-inner` 发现卡片；真实 DOM 未命中这些结构 selector 时，读取器仍返回成功 0 张，Side Panel 因而渲染为空列表而非失败。
- 已实现：列表卡片发现改为结构候选 + 可见“打招呼”锚点双入口；支持 button/a/role/tabindex 和非 button/a 的精确“打招呼”文本锚点；通过锚点回溯候选人卡片边界，并支持部分进入视口的可见卡片。
- 已实现：0 张不再静默成功。只有明确空列表证据返回 `EMPTY_LIST`；否则返回 `FAILED`、`failure_stage`、`reason_code` 和匿名计数。边界解析失败、边界歧义和可见性全拒绝分别返回固定 reason code。
- 已实现：content 保留读取器失败原因；background 规范化 `RESULT_READY`、`EMPTY_LIST`、`FAILED`、`READING`、`IDLE` 并只在 volatile memory 保存本次列表；Side Panel 展示失败阶段、原因码中文说明和匿名诊断计数。
- 验证：81 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_extension_standalone_test.js` 与 `node tests\node_list_card_reader_test.js` 通过；11 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`；生产扩展 forbidden API/loopback/危险调试形状扫描通过；content/list reader 页面动作扫描通过；连续问号扫描通过；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 操作边界：未访问真实 BOSS 页面、未启动真实浏览器、Playwright、Selenium、F12 或 Network，未调用真实 AI，未点击候选人、打开详情、滚动、输入、刷新或导航，未打招呼、申请或下载简历，未发送通知，未读取 Cookie、Token、Storage、请求头、浏览器 profile、截图、Canvas、DOM 诊断或候选人正文。
- 真实验收：本轮只做离线修复，真实 Chrome 复验仍为 `REAL_CHROME_LIST_RETEST_NOT_RUN`。下一步只允许用户重新加载扩展，在 BOSS 候选人列表页点击“读取当前候选人列表”，确认不再静默 0 张；若失败，返回 failure stage、reason code 和匿名计数截图。
- 状态：`LIVE_LIST_CARD_DISCOVERY_FIXED_OFFLINE`、`GREETING_ANCHOR_CARD_BOUNDARY_READY`、`PARTIAL_VISIBILITY_SUPPORTED`、`ZERO_CARD_SILENT_SUCCESS_REMOVED`、`LIST_CARD_VALUES_VOLATILE_ONLY`、`REAL_CHROME_LIST_RETEST_NOT_RUN`、`AI_PRESCREEN_NOT_RUN`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。

## 2026-08-15：M2-A.4 confirmed recommendation list selector fix

- 基线：从 `codex/m2-a4-live-list-card-discovery-fix` / `672f334d8ace52dcd27f65b3d318f83267f7dcbb` 创建 `codex/m2-a4-confirmed-list-selector-fix`；起始工作区 clean；remote 为空。
- 用户确认真实列表结构：`CONFIRMED_LIST_ROOT = #recommend-list`，`CONFIRMED_CARD_BOUNDARY = li.card-item`。
- 已实现：`list_card_reader.js` 只执行 `document.querySelector("#recommend-list")` 与 `listRoot.querySelectorAll("li.card-item")`；删除全页“打招呼”锚点扫描、button/a/role/tabindex 多入口探测、祖先边界推断、边界评分和结构候选合并。
- 已实现：字段全部相对当前 `li.card-item` 读取；`.btn-greet` 不点击、不采集为候选人字段；姓名和原始平台 ID 不进入未来 AI payload。
- 已实现：根节点缺失返回 `RECOMMEND_LIST_ROOT_NOT_FOUND`；根存在但无 `li.card-item` 返回 `RECOMMEND_LIST_CARD_NOT_FOUND`；明确空列表返回 `EMPTY_LIST`；0 张不再静默成功。
- 数据边界：候选人字段值只存在于 content response、background volatile memory 和当前 Side Panel；不写 Storage、日志、报告、文件、网络或 AI 请求。
- 操作边界：未访问真实 BOSS 页面、未启动真实浏览器、未调用真实 AI、未点击候选人、未滚动、未打招呼、未申请或下载简历、未 push、未创建 remote、未进入 M2-B。
- 状态：`CONFIRMED_RECOMMEND_LIST_SELECTOR_IMPLEMENTED`、`CONFIRMED_LI_CARD_BOUNDARY_IMPLEMENTED`、`GREETING_ANCHOR_COMPLEXITY_REMOVED`、`ZERO_CARD_SILENT_SUCCESS_BLOCKED`、`LIST_CARD_FIELDS_VOLATILE_ONLY`、`REAL_CHROME_CONFIRMED_SELECTOR_RETEST_NOT_RUN`、`AI_PRESCREEN_NOT_RUN`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。

## 2026-08-15：M2-A.4 列表字段归一化

- 基线：从 `codex/m2-a4-confirmed-list-selector-fix` / `08b0eacfa3a0659103b0cee753036b2b3f6dc7c9` 创建 `codex/m2-a4-list-field-normalization`；起始工作区 clean；remote 为空。
- 真实验收输入：用户已确认真实 Chrome 列表读取成功，`status = RESULT_READY` 且 `visible_candidate_count = 5`；正式记录 `REAL_CHROME_LIST_CARD_DISCOVERY = PASS`、`REAL_CHROME_FRAME_ROUTING = PASS`、`REAL_CHROME_LIST_VALUE_FLOW = PASS`。
- 已实现：保持 Manifest `all_frames`、`#recommend-list`、`li.card-item`、frame 响应、消息链、卡片边界、`isVisible()`、工作/教育/优势/标签读取不变；仅归一化期望城市、期望岗位、期望薪资和活跃状态。
- 字段规则：期望城市/岗位只读当前卡片内 `.expect-wrap .content .join-text-wrap > span` 前两个有效 `span`；薪资优先 `.salary-wrap`，兜底只接受当前卡片可见叶节点中的完整薪资格式或“面议”；活跃状态只接受固定枚举。
- 数据边界：候选人字段值仍只存在于 content response、background volatile memory 和当前 Side Panel；不写 Storage、日志、报告、文件、网络或 AI 请求。
- 操作边界：本轮未访问真实 BOSS 页面、未启动真实浏览器、未调用真实 AI、未点击候选人、未滚动、未打招呼、未申请或下载简历、未 push、未创建 remote、未进入 M2-B。
- 验证：81 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_extension_standalone_test.js` 与 `node tests\node_list_card_reader_test.js` 通过；全部扩展 JS `node --check` 通过；tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`；页面动作、forbidden API、loopback、候选人字段泄漏和危险调试形状扫描通过；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 真实复验：字段归一化真实 Chrome 复验仍为 `REAL_CHROME_FIELD_NORMALIZATION_RETEST_NOT_RUN`。
- 状态：`REAL_CHROME_LIST_CARD_DISCOVERY_PASS`、`REAL_CHROME_FRAME_ROUTING_PASS`、`REAL_CHROME_LIST_VALUE_FLOW_PASS`、`EXPECTATION_CITY_POSITION_NORMALIZED_OFFLINE`、`EXPECTED_SALARY_NORMALIZED_OFFLINE`、`ACTIVITY_STATUS_NORMALIZED_OFFLINE`、`REAL_CHROME_FIELD_NORMALIZATION_RETEST_NOT_RUN`、`HARD_FILTER_NOT_IMPLEMENTED`、`AI_PRESCREEN_NOT_RUN`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。

## 2026-08-15：M2-A.4 已加载列表卡片批量读取

- 已实现：`list_card_reader.js` 从 viewport 相交限制切换为读取 `#recommend-list` 中当前已经加载的全部有效 `li.card-item`；保留 `#recommend-list` 和 `li.card-item` 成功链路，排除断连、隐藏、`aria-hidden`、零尺寸、骨架和空占位卡，不自动滚动。
- 已实现：列表 schema 升级为 `candidate_list_loaded_profiles.v2` / `candidate_list_loaded_profile.v2`；background 按当前 BOSS tab 维护 volatile collection session，重复读取时追加、去重、更新非缺失字段、缺失不覆盖有效字段，并保持首次出现顺序；失败不删除同一 tab 已成功读取的数据。
- 已实现：Side Panel 按“本次页面已加载 / 本次新增 / 本次更新 / 当前会话累计”展示 batch/session 统计，按钮改为“读取/追加当前已加载候选人”。
- 已移除：活跃状态退出生产 schema、Side Panel 展示、缺失字段统计和未来列表初筛输入；本阶段不再维护 `.active-text` 读取和活跃枚举。
- 隐私边界：候选人字段值仍只存在于 content response、background volatile memory 和当前 Side Panel；不写 Storage、SQLite、日志、报告、文件、网络或 AI 请求；原始平台 ID 不展示、不保存。
- 真实验收：本轮未访问真实 BOSS 页面，真实 Chrome loaded-card 复验仍为 `REAL_CHROME_LOADED_CARD_RETEST_NOT_RUN`。
- 状态：`ALL_LOADED_LIST_CARDS_READER_READY_OFFLINE`、`VIEWPORT_FIVE_CARD_LIMIT_REMOVED`、`MANUAL_SCROLL_BATCH_APPEND_READY`、`SESSION_CANDIDATE_DEDUP_READY`、`ACTIVITY_STATUS_REMOVED`、`LIST_CARD_VALUES_VOLATILE_ONLY`、`AI_PRESCREEN_NOT_RUN`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。

## 2026-08-17：M2-A.5 关键词预选 + 匿名 AI 初筛

- 基线：从 `codex/m2-a4-loaded-list-batch-reader` / `93e66a2affee2f65fcce32a00c6e427cf3e07485` 继续到 `codex/m2-a5-keyword-ai-prescreen`；接管时工作区已有本轮实现改动，未执行 reset、clean、stash、push 或 remote 创建。
- 真实前置：M2-A.4 真实 Chrome 已确认列表发现、frame 路由、列表值流、已加载卡片读取、手动滚动追加和会话去重通过；用户实测首次读取 15 人、滚动后累计 45 人。
- 已实现：新增 `browser_extension/ai_prescreen.js`，提供关键词解析/去重、允许字段匹配、匿名 allowlist payload、provider 接口、provider 结果严格校验、10 人批次上限、同一会话未变化输入复用和 deterministic fake provider 测试入口。
- 已实现：background 新增 volatile `candidate_list_ai_prescreen_state.v1` 和 `RUN_KEYWORD_AI_PRESCREEN`；Side Panel 新增岗位要求、目标关键词、关键词命中统计、AI 初筛统计和候选人卡片级结果展示；旧 `START_AUTO_SCREENING` 仍由 `screening_adapter.js` fail closed，不触发真实 BOSS 动作。
- Schema：AI 输入为 `candidate_list_ai_prescreen_input.v1`，输出为 `candidate_list_ai_prescreen_result.v1`，状态为 `candidate_list_ai_prescreen_state.v1`；decision 只允许 `RECOMMEND_CONTACT`、`NEEDS_REVIEW`、`CLEAR_MISMATCH`，confidence 只允许 `HIGH`、`MEDIUM`、`LOW`。
- 隐私边界：候选人字段值、AI payload 和 AI 结果只存在于 content response、background volatile memory 和当前 Side Panel；不写 `chrome.storage.*`、SQLite、日志、报告、文件、网络或持久缓存；payload 禁止姓名、头像、原始平台 ID、URL、selector、XPath、Cookie、Token、Storage、HTML、控件文字和完整简历。
- 操作边界：本轮未访问真实 BOSS 页面，未启动真实浏览器、Playwright、Selenium、F12 或 Network，未调用真实 AI，未点击候选人、打开详情、自动滚动、输入、刷新或导航，未打招呼、申请或下载简历，未发送通知，未 push、未创建 remote、未进入 M2-B。
- 验证：81 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_extension_standalone_test.js` 与 `node tests\node_list_card_reader_test.js` 通过；12 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel`，host 权限保持 `https://*.zhipin.com/*`；生产扩展 loopback、forbidden Chrome API、页面动作、候选人字段/AI payload Storage/log/report/export、危险调试形状、UTF-8/BOM/连续问号扫描通过；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 状态：`M2_A4_REAL_CHROME_PASS`、`KEYWORD_PRESELECTION_READY_OFFLINE`、`ANONYMIZED_AI_PAYLOAD_READY_OFFLINE`、`AI_PRESCREEN_PIPELINE_READY_OFFLINE`、`REAL_AI_NOT_RUN`、`BOSS_FILTER_CONTROLS_NOT_USED`、`LIST_CARD_COLLECTION_UNCHANGED`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。

## 2026-08-17：M2-A.6 DeepSeek 真实 AI 初筛接入

- 基线：从 `codex/m2-a5-keyword-ai-prescreen` / `3fd3ce7f1f992c27ea62435af8efb7a5830ec461` 创建 `codex/m2-a6-deepseek-ai-prescreen`；起始工作区 clean；remote 为空。
- 已实现：Manifest 只新增 DeepSeek 精确 host `https://api.deepseek.com/*`；permissions 仍为 `tabs`、`storage`、`sidePanel`，不新增 `<all_urls>`、`activeTab`、`cookies`、`debugger`、`scripting`、`downloads`、`webRequest` 或 `alarms`。
- 已实现：Side Panel 新增 DeepSeek API Key 会话配置；Key 只保存到 `chrome.storage.session` 或等价 service-worker volatile memory，保存后清空输入框，状态响应和 UI 不回显 Key 或首尾字符，清除按钮删除 session Key。
- 已实现：`browser_extension/ai_prescreen.js` 增加 DeepSeek OpenAI-compatible provider，固定 endpoint `https://api.deepseek.com/v1/chat/completions`、model `deepseek-v4-flash`、`response_format.type=json_object`、60 秒超时、每批最多 10 人、无自动重试。
- 已实现：发送 DeepSeek 前保留 allowlist serializer，并增加 display name、手机号、邮箱、URL、微信和 QQ 的确定性二次脱敏；隐私校验失败时整批不发送。
- 已实现：DeepSeek 返回结果继续使用 `candidate_list_ai_prescreen_result.v1` 严格校验；鉴权、额度、限流、HTTP、超时、网络、空响应、非法 JSON、finish length、schema、重复/未知/缺失候选人和隐私失败均 fail closed；部分批次成功后续失败时保留已成功 volatile 结果。
- 操作边界：本轮未访问真实 BOSS 页面、未启动真实浏览器、未读取 Cookie/Token/Storage/Profile、未调用真实 DeepSeek、未点击候选人、未自动滚动、未打招呼、未申请或下载简历、未发送通知、未 push、未创建 remote、未进入 M2-B。
- 验证：81 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_extension_standalone_test.js` 与 `node tests\node_list_card_reader_test.js` 通过；12 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限和 DeepSeek 精确 host 审计通过；生产扩展 loopback、forbidden Chrome API、真实页面动作、API Key local/sync 泄漏形状、危险调试形状、UTF-8/BOM/连续问号扫描通过；`git diff --check` 与 `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 状态：`DEEPSEEK_V4_FLASH_PROVIDER_READY_OFFLINE`、`DEEPSEEK_EXACT_HOST_PERMISSION_ADDED`、`DEEPSEEK_KEY_SESSION_ONLY`、`PII_REDACTION_BEFORE_AI_READY`、`REAL_DEEPSEEK_CALL_NOT_RUN`、`LIST_CARD_COLLECTION_UNCHANGED`、`BOSS_FILTER_CONTROLS_NOT_USED`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。

## 2026-08-17：M2-A.6R DeepSeek API Key 本设备持久化

- 基线：从 `codex/m2-a6-deepseek-ai-prescreen` / `f1f69d2d6653479e8e7578e0838f99a05d45878e` 创建 `codex/m2-a6r-persistent-deepseek-key`；暂停后复核工作区，未发现超出本轮范围的用户 dirty 文件；remote 为空。
- 已实现：Side Panel 新增 DEVICE（默认）和 SESSION 两种保存方式；DEVICE 使用 `chrome.storage.local` 专用键，SESSION 使用 `chrome.storage.session` 专用键；保存时清除另一存储区，清除同时删除两者；local/session 同时存在时 local 优先并清理 session。
- 已实现：background service worker 初始化调用 local/session `setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" })`；当前 content scripts 无直接 storage 依赖；保存、模式迁移、清除和 provider status 只接受可信扩展 UI 消息，带 `sender.tab` 的 content-script 调用被拒绝。
- 已实现：provider status 只返回配置状态、存储模式、模型和 `key_is_returned=false`，不返回 Key、长度、前缀、后缀或 Authorization header；日志仅记录通用事件；候选人字段、AI payload 和 AI 结果仍不写入 Storage。
- 测试：Node standalone 新增/更新 DEVICE/SESSION 生命周期、Side Panel 重开、service worker 重启、浏览器/扩展重载模拟、迁移、local 优先清理、trusted sender、访问级别、DeepSeek DEVICE Authorization、清除后 fetch=0 和存储边界覆盖；81 项 Python unittest、compileall、两个 Node 入口、12 个扩展 JS 语法检查、tracked JSON、Manifest、隐私/动作边界、BOM/连续问号、git diff check 和发送总闸检查通过。
- 安全边界：本轮未访问真实 BOSS 页面、未读取真实 API Key、未调用真实 DeepSeek、未启动真实浏览器流程、未点击/滚动/导航/刷新/输入、未打招呼、未申请或下载简历、未 push、未创建 remote、未进入 M2-B。
- 状态：`DEEPSEEK_KEY_DEVICE_PERSISTENCE_READY_OFFLINE`、`DEEPSEEK_KEY_SESSION_MODE_RETAINED`、`DEEPSEEK_KEY_TRUSTED_CONTEXTS_ONLY`、`DEEPSEEK_KEY_NOT_SYNCED_NOT_LOGGED_NOT_EXPORTED`、`CANDIDATE_DATA_STORAGE_BOUNDARY_UNCHANGED`、`REAL_DEEPSEEK_CALL_NOT_RUN`、`LIST_CARD_COLLECTION_UNCHANGED`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。

## 2026-08-18：DeepSeek v3 容错校验与定向 contract repair

- 基线：从 `codex/v1-humanized-ai-screening-feedback` / `f47a00d82aabf09ad59c53da182aa2e4ac569490` 创建 `codex/v1-deepseek-tolerant-validation-and-targeted-repair`；起始工作区 clean；remote 为空。
- 根因：旧 validator 把自然 evidence 的非逐字归纳、超过 80 字符的 evidence、320 字符以上的 reason 和缺少字段级错误的 repair 当作同一类合同失败，导致真实返回在一次 repair 后仍集中为 `AI_REPAIR_RESULT_INVALID`。
- 已实现：保留 `candidate_list_ai_prescreen_input.v2` / `candidate_list_ai_prescreen_result.v3` 和二分类核心字段严格校验；reason 先隐私检查，合法内容最多安全截断到 600 字符；reason_tags/evidence 改为展示容错，evidence 最多 6 条、每条 160 字符，缺失或清理为空时从已批准字段生成最多 3 条本地 fallback。
- 已实现：evidence 不再要求逐字命中输入事实；仍执行输入 allowlist、PII 脱敏和输出隐私检查，敏感 evidence/extra field 继续拒绝，普通 extra field 通过隐私扫描后只投影 v3 字段。
- 已实现：AI user payload 增加完整 `target_keywords`、`keyword_match_rule`，候选人增加 `matched_keywords`、`unmatched_keywords`；repair 使用独立 system prompt，携带每个待修复 ID 的固定匿名 `validation_errors`，不携带原始响应或响应片段；只对核心错误 repair 一次。
- 已实现：重复 ID 在单条核心结果合法且无冲突时保留合法结果并只计匿名 duplicate；核心冲突进入 repair；初始合法结果不被 repair 覆盖；repair 未完成的候选人单独使用 `AI_REPAIR_*` 具体错误码。
- 测试：新增 Node failure injection 覆盖 evidence 容错、reason 安全截断、5 人混合批次、repair 子集/错误码、不同候选人 repair 错误隔离、target keywords/match rule、独立 repair prompt、Side Panel 失败阶段/原因代码和 volatile/privacy 边界；81 项 Python 单测、两个 Node 入口、compileall、全部扩展 JS 语法、tracked JSON、Manifest/隐私/动作边界、diff 检查和发送总闸通过。
- 安全边界：本轮未访问真实 BOSS 页面、未调用真实 DeepSeek、未读取真实 API Key/Cookie/Token/Storage/Profile、未执行页面动作、未修改 Manifest 权限、未进入通信页面、未 push、未创建 remote、未进入 M2-B。
- 补充状态：`AI_FAILURE_STAGE_AND_CODE_VISIBLE_OFFLINE`；repair 多候选人失败时按各自匿名 `validation_errors` 保留 `AI_REPAIR_REASON_MISSING`、`AI_REPAIR_DECISION_INVALID` 等具体原因码，不把批次首个错误复制给其他候选人。
- 状态：`DEEPSEEK_EVIDENCE_VALIDATOR_CONFLICT_FIXED_OFFLINE`、`CORE_AI_FIELDS_STRICT_VALIDATION_RETAINED`、`DISPLAY_FIELDS_TOLERANT_NORMALIZATION_READY`、`LONG_REASON_SAFE_TRUNCATION_READY`、`EVIDENCE_LOCAL_FALLBACK_READY`、`TARGETED_CONTRACT_REPAIR_READY`、`PER_FIELD_REPAIR_ERRORS_READY`、`PER_CANDIDATE_RESULT_ISOLATION_READY`、`GENERIC_REPAIR_FAILURE_COLLAPSE_REMOVED`、`TARGET_KEYWORDS_INCLUDED_IN_AI_PAYLOAD`、`AI_RESULT_SCHEMA_V3_UNCHANGED`、`REAL_CHROME_RETEST_NOT_RUN`、`REAL_DEEPSEEK_RETEST_NOT_RUN`、`COMMUNICATION_PAGE_OUT_OF_SCOPE`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。

## 2026-08-18：M2-A.6P 逐候选人渐进式 AI 筛选

- 基线：从 `codex/v1-illustrated-deepseek-key-tutorial` / `fa47397d8197e72f8822d9506761fb9e9e2f2344` 创建 `codex/v1-progressive-single-candidate-screening`；起始工作区 clean；remote 为空。
- 已实现：生产 DeepSeek 请求收敛为每次一位候选人；初始请求和 contract repair 共享 background 全局两槽位并发闸门；每位候选人最多一次初始请求和一次 repair。候选人状态按 `QUEUED`、`INITIAL_REQUESTING`、`REPAIRING`、`COMPLETED`、`FAILED` 实时更新，首个结果可在整个 run 完成前通过 volatile snapshot 和 `AI_SCREENING_PROGRESS_UPDATED` 到达 Side Panel。
- 已实现：background 返回 `run_id` 后异步执行，进度事件只包含匿名计数、run ID 和状态；`session_candidate_id` 是唯一合并键；清空列表取消旧 run，generation 和 active-run 检查阻止迟到结果覆盖新状态。Side Panel 只重绘当前一张卡，AI 更新、repair、重排和进度事件保持当前候选人选择，不触发列表读取、content script、BOSS 页面动作或新 AI 请求。
- 测试：Node standalone 新增单候选人 payload、全局两并发、首个结果提前可见、repair/transport 失败隔离、progress event 脱敏、清空后的迟到 run、当前候选人选择保护；新增初始选择不因异步结果跳转的回归。当前 Python unittest 82 项通过，两个 Node 入口和 compileall 通过。
- 文档/边界：`candidate_list_ai_prescreen_input.v2`、`candidate_list_ai_prescreen_result.v3`、列表 reader、PII 脱敏、DeepSeek Key 存储、图文教程、M2-B 总闸和大 AI 统计模块均未改变；未引入 streaming JSON，进度/选择/结果仍不写 Storage、日志、报告或导出。
- 操作边界：本轮未访问真实 BOSS 页面、未启动真实浏览器、未调用真实 DeepSeek、未读取真实 Key/Cookie/Token/Storage/Profile、未点击候选人、未滚动、未刷新、未导航、未打招呼、未申请或下载简历、未 push、未创建 remote、未进入 M2-B。
- 状态：`PROGRESSIVE_SINGLE_CANDIDATE_SCREENING_READY_OFFLINE`、`ONE_CANDIDATE_PER_DEEPSEEK_REQUEST`、`MAX_TWO_CONCURRENT_AI_REQUESTS`、`FIRST_RESULT_VISIBLE_BEFORE_RUN_COMPLETION`、`PER_CANDIDATE_REPAIR_ISOLATED`、`OUT_OF_ORDER_RESULTS_ID_SAFE`、`PROGRESS_STATE_VOLATILE_ONLY`、`LARGE_AI_STATS_MODULE_NOT_RESTORED`、`STREAMING_JSON_NOT_USED`、`AI_INPUT_SCHEMA_V2_UNCHANGED`、`AI_RESULT_SCHEMA_V3_UNCHANGED`、`ACTIVE_LIST_READER_UNCHANGED`、`ILLUSTRATED_TUTORIAL_UNCHANGED`、`REAL_CHROME_PROGRESSIVE_RETEST_NOT_RUN`、`REAL_DEEPSEEK_PROGRESSIVE_RETEST_NOT_RUN`、`REAL_SELECTOR_FROZEN_FALSE`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。
