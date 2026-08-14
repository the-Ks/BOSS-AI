# CURRENT

## 2026-08-14：当前权威状态

- 权威工作区：`D:\work\014`
- Git 顶层目录：`D:/work/014`（规范化为 `D:\work\014`）
- M1 起始基线：`master` / `5f68d63dc54b0f5e81271208902a6f3cb69b779c`
- 当前实施分支：`codex/m2-a2-live-field-reader-call-chain-fix`
- 当前阶段：M2-A.2 候选人列表 `COUNT_ONLY` 已闭合，详情根算法已得到两份真实合格观察样本，`(21)` 有效 paired 复验证明 paired/root/field trace 主链和 presence guard shadow 闭合；2da7f2e 真实 Chrome 字段验收发现“页面有字段但 Side Panel 全空”。本轮离线修复生产调用链并新增“读取当前候选人详情”直接手动入口，字段只在 content -> background volatile memory -> 当前 Side Panel 展示链路中存在，不得进入 M2-B。
- 阶段状态：代码层 scanner/schema/algorithm 为 `m2a-readonly-scanner-v9`、`dom_calibration_report.v5`、`dom_calibration_evidence.v4`、`card-boundary-count-only-v2`；诊断版本仍为 `candidate-detail-structural-detector-trace-v2`、`candidate-detail-layout-shadow-detector-v1` 和 `document-discovery-presence-guard-shadow-v1`。`candidate_visible_fields.v1` 产品数据链由 Side Panel 手动按钮触发，按 `HEADER`、`JOB_EXPECTATION`、`PERSONAL_DESCRIPTION`、`WORK_EXPERIENCE`、`PROJECT_EXPERIENCE`、`EDUCATION_EXPERIENCE` 等小语义区提取当前可见字段；`candidate_visible_fields_pipeline.v2` 和 `candidate_visible_field_read_status.v1` 只记录匿名计数、布尔和枚举，不保存字段值、selector 或 DOM。
- 显示层状态：中文 Side Panel 显示列表 COUNT_ONLY 已闭合、闭合后列表观察样本已隔离、paired 诊断证据已捕获但不计数、扩展不会自动点击；“候选人详情”产品区新增“读取当前候选人详情”按钮，点击后先清空上一名候选人的 volatile 字段，再按基本信息、求职期望、个人描述、工作经历、项目经历和教育经历展示当前内存字段。缺失字段逐项显示未读取，技术详情显示 reader/content/background/panel 计数链和固定原因码。字段值不进入 `chrome.storage.local`、`chrome.storage.sync`、`chrome.storage.session`、脱敏报告、导出 JSON、日志、SQLite 或项目文档。
- 校准报告：当前新导出 `dom_calibration_report.v5`；`dom_calibration_report.v1/v2/v3/v4` 只作为兼容输入保留，`dom_calibration_report.v3` 中由 scanner-v3 生成的错误卡片边界样本继续隔离，`dom_calibration_report.v4` / `card-boundary-ancestor-v2` 作为上一代祖先算法保留但不计入当前 COUNT_ONLY 独立证据。
- 证据状态：列表子阶段 `list_calibration_status = COMPLETE`；当前有效 COUNT_ONLY 样本为 2，规范化计数范围为 `CURRENT_VISIBLE_CANDIDATE_LIST`，闭合后列表观察样本数为 1。`(21)` 脱敏 paired 复验 SHA-256 `a837999c0d78d8a51fc3cba4faee9a6ec1bdbec75ea4ff79b5bc8b97c84cdb1e` 已证明 `pair_status = PAIRED_EVIDENCE_READY`、`context = CONTEXT_CONTINUOUS`、`77 raw delta -> 5 hard excluded -> 72 mapped/projected -> 71 collapsed -> 1 root accepted 1`。字段结构阻塞仍为 `76 discovered -> 0 structural -> 0 classified -> 0 assigned`；本轮不放宽字段结构规则、不新增 shadow 诊断，只修复产品字段读取入口断点。当前 `detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`。真实 selector 未冻结。
- 本轮诊断边界：停止继续扩展结构诊断，不新增 DOM 诊断版本、不新增原始文本调试区、不重采 `dom_structure_diagnostic.v1/v2`；v1/v2 consumed 状态保持不变。当前只修复产品字段读取生产调用链、字段展示分区和字段值内存边界。
- 当前入口：`browser_extension/manifest.json` -> Side Panel
- M1 入口：`boss_automation.m1_screening`
- 当前验证：以 [[Session Log]] 最新条目的本轮最终验证为准；本轮未访问真实 BOSS 页面，未运行 Playwright/真实 AI/真实动作，修复后真实 Chrome 候选人详情字段复验仍为 `REAL_CHROME_FIELD_RETEST_NOT_RUN`。
- 安全边界：本轮未操作真实 BOSS 页面、不点击、不输入、不滚动、不发送真实打招呼、不交换或下载简历、不调用真实 AI、不接飞书或企业微信。
- 校准边界：扫描器只读采集，不点击、不输入、不聚焦、不悬停、不滚动、不导航、不刷新；候选人列表页固定 `list_extraction_mode = COUNT_ONLY`、`field_evidence_status = NOT_REQUIRED_FOR_CANDIDATE_LIST`；候选人详情产品字段只在唯一合格详情根内读取交换简历前已经可见的文本，并先按短受控标题锚点构建 `HEADER`、`JOB_EXPECTATION`、`PERSONAL_DESCRIPTION`、`WORK_EXPERIENCE`、`PROJECT_EXPERIENCE`、`EDUCATION_EXPERIENCE`、`SKILLS`、`UNKNOWN_SECTION` 分区，再做字段形状校验和冲突消解。HEADER 只覆盖首个正文 section wrapper 之前；字段标签行不能参与 heading 合成；正文标题后的不可靠候选进入 UNKNOWN，不回退到 HEADER。字段只用于当前 Side Panel 内存展示，字段 pipeline 只记录计数/布尔/枚举，不作为 selector 冻结或自动筛选证据。
- 远程状态：未配置 remote；不 push、不部署。

## M1 已实现闭环

`候选人可见资料 -> 标准化 -> 系统硬条件筛选 -> AI 一次筛选 -> SQLite 持久化缓存 -> READY_TO_GREET -> 停止`

- 候选人模型：`CandidateVisibleProfile` 仅保存交换简历前页面可见信息；联系方式、Cookie、Token、完整简历和 PDF 内容会被排除或脱敏。
- 候选人键：优先页面明确稳定 ID；否则用允许字段生成 SHA-256 fallback 指纹；禁止仅用姓名生成稳定键。
- 岗位键：使用项目内部稳定 `job_key`，不依赖岗位名称单独去重。
- 硬筛：支持地点、学历、年限、期望岗位关键词和薪资范围；结果为 `PASS`、`FAIL`、`NEEDS_REVIEW`。年龄字段冻结为本地兼容展示字段，不能用于自动筛选、AI 输入或候选人 fallback 指纹。
- AI Provider：实现 `FakeAIProvider` 和 `OpenAICompatibleProvider`；真实 Provider 未配置时明确报错，不联网；Fake AI 结果只能进入 `AI_SIMULATION`，不能产生生产 `READY_TO_GREET`。
- 缓存键：`candidate_key`、`job_key`、`candidate_snapshot_hash`、`hard_filter_policy_hash`、`job_requirements_hash`、`screening_policy_version`、`prompt_version`、`provider_identity`、`model_identifier`、`cache_schema_version`。
- 缓存规则：相同键已有记录时直接复用；候选人快照、岗位、硬筛规则、岗位要求、策略、Prompt、Provider、模型或 schema 变化时生成新记录；不做时间自动过期；`AI_PENDING`/`AI_ERROR` 不自动重试，只能手工标记复核或批准一次重试。
- 状态机：`DISCOVERED -> HARD_FILTER_FAILED | HARD_FILTER_REVIEW | HARD_FILTER_PASSED -> AI_PENDING -> AI_PASSED | AI_REJECTED | AI_REVIEW | AI_ERROR | AI_SIMULATION -> READY_TO_GREET`；只有非模拟 AI 通过且候选人键高置信才能进入生产 `READY_TO_GREET`。

## 代码影响分类

- 已接入：`ExtensionRunner` 在 `m1_screening.enabled=true` 时把扩展 `inspect_candidate` 返回的可见字段映射为 `CandidateVisibleProfile`，调用 M1 服务；扩展当前新增 `dom_calibration_report.v5` COUNT_ONLY 只读脱敏证据报告、`calibration_evidence.js` 旧算法样本隔离与证据聚合、`extension_screening_request/result.v1` 协议，以及 Side Panel / runtime / tab controller / settings schema / message protocol。
- 需要改造：真实 BOSS DOM selector 仍未冻结；旧 `StateStore` 仍只以 `candidate_id` 驱动沟通阶段；dashboard 统计还未展示 M1 筛选状态；Python 面板、CDP 配置和旧 popup 只保留为迁移参考。
- 退出主流程但暂时保留：本地文件夹监控、下载 PDF 后再次 AI 评分、Excel 评分报表、客户下载报表流程。
- 与新路线冲突：打招呼前只做关键词匹配；获取简历后再次 AI 评分；未持久化 AI 结论导致重复调用；以客户报表下载或本地面板作为主交付。
- 尚未实现：真实 BOSS DOM 字段结构化映射、通过者真实打招呼、回复识别、交换简历、授权简历获取、统一通知接口、审计闭环。

## 仍为 UNKNOWN

- 真实 BOSS 页面是否提供稳定候选人 ID。
- 候选人地点、学历、年限、期望岗位、薪资、年龄、活跃状态在真实 DOM 中的字段来源。
- 真实候选人列表卡片边界、可信可见卡片数和打招呼控件相对结构已有 2 份可计数 COUNT_ONLY 样本；列表子阶段已闭合，但真实 selector 仍未冻结。列表页平台 ID 和详情字段不再作为本阶段提取目标。
- 真实候选人详情浮窗唯一根节点已有 2 份合格观察样本；`(21)` 已证明 paired/root/field trace 主链、候选收敛和 presence guard shadow 闭合。候选人详情可见字段 parser、内存 pipeline、section-first parser、嵌套 section discovery 和真实 DOM 候选生成适配已离线实现；当前新增直接手动读取生产链路，真实 Chrome 页面中按钮读取、字段分区、字段值和经历卡片是否稳定显示仍需一次复验；字段 selector 和后续控件仍需验收。
- 回复、申请交换简历、同意授权、查看/下载简历控件的真实 DOM 和状态。
- 第一版通知渠道选择飞书还是企业微信。
- 授权接收方配置、审计字段、简历本地保留策略和删除入口。

## 下一步建议

下一步只允许用户重新加载扩展，手动打开一个当前可见候选人详情浮窗，点击一次“读取当前候选人详情”，执行真实 Chrome 字段显示复验；不再继续导出新的 `dom_calibration_report.v5`、`dom_structure_diagnostic.v1/v2` 或新增结构诊断。当前权威计数保持 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0` 和 `real_selector_frozen = false`；不得打开 F12、不得点击打招呼、不得交换或下载简历，M2-B 真实发送仍需单独授权。
