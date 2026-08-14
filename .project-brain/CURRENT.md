# CURRENT

## 2026-08-14：当前权威状态

- 权威工作区：`D:\work\014`
- Git 顶层目录：`D:/work/014`（规范化为 `D:\work\014`）
- M1 起始基线：`master` / `5f68d63dc54b0f5e81271208902a6f3cb69b779c`
- 当前实施分支：`codex/m2-a3-graphical-capture-end-to-end-hardening`
- 当前阶段：M2-A.3 图形详情截图采集 PoC。真实详情正文 DOM 文本读取路线退出生产主线，列表 DOM 简介读取和硬筛输入保留；当前实现用户手动打开详情后框选图形详情正文、截取当前屏、裁剪预览、多段添加、完成和清除，仍不得进入 M2-B。
- 阶段状态：代码层 scanner/schema/algorithm 仍保留 `m2a-readonly-scanner-v9`、`dom_calibration_report.v5`、`dom_calibration_evidence.v4`、`card-boundary-count-only-v2` 作为只读校准历史；旧详情 DOM reader 降级为历史诊断入口。新增 `graphical_detail_capture_session.v1` 只记录匿名 region、状态、段数和截图段元数据；裁剪图本体只在当前 Side Panel volatile Blob/Object URL 中展示。
- 显示层状态：中文 Side Panel 新增“图形详情采集”区，提供“选择详情区域”“截取当前屏”“添加当前屏”“完成采集”“清除截图”。本轮已收口为 `deriveGraphicalCaptureControls(snapshot)` 和 `runGraphicalCaptureAttempt(snapshot, adapters)`：状态文字、按钮 disabled/enabled、handler guard、截图请求、裁剪、提交和预览都从 canonical graphical capture snapshot 驱动。点击“截取当前屏”后同步进入 CAPTURING；background 只返回一次性整屏截图响应，Side Panel 校验、裁剪并提交匿名截图段元数据。content overlay 只返回几何数据，不读取页面文本、HTML、selector、class/id 或 DOM path；background `GET_STATUS` 不返回 `data:image`。
- 校准报告：当前新导出 `dom_calibration_report.v5`；`dom_calibration_report.v1/v2/v3/v4` 只作为兼容输入保留，`dom_calibration_report.v3` 中由 scanner-v3 生成的错误卡片边界样本继续隔离，`dom_calibration_report.v4` / `card-boundary-ancestor-v2` 作为上一代祖先算法保留但不计入当前 COUNT_ONLY 独立证据。
- 证据状态：列表子阶段 `list_calibration_status = COMPLETE`；当前有效 COUNT_ONLY 样本为 2，规范化计数范围为 `CURRENT_VISIBLE_CANDIDATE_LIST`，闭合后列表观察样本数为 1。`(21)` 脱敏 paired 复验 SHA-256 `a837999c0d78d8a51fc3cba4faee9a6ec1bdbec75ea4ff79b5bc8b97c84cdb1e` 已证明 `pair_status = PAIRED_EVIDENCE_READY`、`context = CONTEXT_CONTINUOUS`、`77 raw delta -> 5 hard excluded -> 72 mapped/projected -> 71 collapsed -> 1 root accepted 1`。字段结构阻塞仍为 `76 discovered -> 0 structural -> 0 classified -> 0 assigned`；本轮不放宽字段结构规则、不新增 shadow 诊断，只修复产品字段读取入口断点。当前 `detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`。真实 selector 未冻结。
- 本轮诊断边界：停止继续扩展结构诊断，不新增 DOM 诊断版本、不新增原始文本调试区、不重采 `dom_structure_diagnostic.v1/v2`；v1/v2 consumed 状态保持不变。当前只建立图形详情截图采集 PoC，不修改详情根算法、字段 parser、v2 scope 算法或 selector 冻结状态。
- 当前入口：`browser_extension/manifest.json` -> Side Panel
- M1 入口：`boss_automation.m1_screening`
- 当前验证：以 [[Session Log]] 最新条目的本轮最终验证为准；本轮离线验证覆盖真实 Side Panel DOM `.click()` -> CAPTURING -> background message -> synthetic PNG -> response schema 校验 -> 解码/裁剪 -> Blob/Object URL -> 原子 segment commit -> 截图数 `0 -> 1` -> `<img>` 预览出现；也覆盖各失败阶段 reason code、in-flight 解除、segment 不增加和无静默失败。本轮未访问真实 BOSS 页面，未运行 Playwright/真实 AI/真实动作，真实 Chrome 图形截图复验仍为 `REAL_CHROME_GRAPHICAL_CAPTURE_RETEST_NOT_RUN`，`captureVisibleTab` 权限仍未真实验证。
- 安全边界：本轮未操作真实 BOSS 页面、不点击页面业务控件、不输入、不滚动、不发送真实打招呼、不交换或下载简历、不调用 OCR/视觉 AI/真实 AI、不接飞书或企业微信；截图本体不持久化。
- 校准边界：列表 DOM 摘要路线保留；详情 DOM 文本路线不再作为生产字段路线；图形详情采集只记录用户框选区域和截图段匿名元数据，不加入 `dom_calibration_report`、selector evidence 或样本计数，不冻结 selector。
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

下一步只允许用户重新加载扩展，手动打开一个候选人详情，点击“选择详情区域”，框选图形详情正文，确认“截取当前屏”立即变为可点击，再点击一次并确认 Side Panel 出现正确裁剪预览；不再继续导出新的 DOM 报告，不进入 OCR/AI 或 M2-B。当前权威计数保持 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0` 和 `real_selector_frozen = false`；不得打开 F12、不得点击打招呼、不得交换或下载简历，M2-B 真实发送仍需单独授权。
