# CURRENT

## 2026-08-11：当前权威状态

- 权威工作区：`D:\work\014`
- Git 顶层目录：`D:/work/014`（规范化为 `D:\work\014`）
- M1 起始基线：`master` / `5f68d63dc54b0f5e81271208902a6f3cb69b779c`
- 当前实施分支：`codex/m2-a2-candidate-detail-overlay-paired-delta-probe`
- 当前阶段：M2-A.2 候选人列表 `COUNT_ONLY` 已闭合，详情根算法已得到一份真实合格观察样本，候选人详情浮窗进入点击前后成对结构校准；不得进入 M2-B。
- 阶段状态：本轮完成标记 `M2_A2_CANDIDATE_DETAIL_OVERLAY_PAIRED_DELTA_PROBE_READY`，下一步为 `WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_PAIRED_MANUAL_CAPTURE`；代码层 scanner/schema/algorithm 为 `m2a-readonly-scanner-v8`、`dom_calibration_report.v5`、`dom_calibration_evidence.v4`、`card-boundary-count-only-v2`；详情根算法为 `candidate-detail-root-ancestor-chain-v2`，字段结构算法为 `candidate-detail-field-structural-assignment-v3`，并新增 `candidate-detail-overlay-paired-delta-probe-v1` 与 `candidate-list-card-hard-exclusion-v1`。
- 显示层状态：中文 Side Panel 显示列表 COUNT_ONLY 已闭合、闭合后列表观察样本已隔离、候选人详情浮窗需要点击前后成对结构校准、扩展不会自动点击、列表页详情字段无需提取、无唯一合格详情根时字段探针不运行、可信可见卡片数、有效 COUNT_ONLY 样本数、详情观察样本数、详情根合格样本数和详情字段合格样本数。
- 校准报告：当前新导出 `dom_calibration_report.v5`；`dom_calibration_report.v1/v2/v3/v4` 只作为兼容输入保留，`dom_calibration_report.v3` 中由 scanner-v3 生成的错误卡片边界样本继续隔离，`dom_calibration_report.v4` / `card-boundary-ancestor-v2` 作为上一代祖先算法保留但不计入当前 COUNT_ONLY 独立证据。
- 证据状态：列表子阶段 `list_calibration_status = COMPLETE`；当前有效 COUNT_ONLY 样本为 2，规范化计数范围为 `CURRENT_VISIBLE_CANDIDATE_LIST`，闭合后列表观察样本数为 1。详情样本 `m2a2-20260811T0134573-ad229dda3f96`、SHA-256 `12ec7e65777a4f1b41c6917ad82a5601819128811378afac6913fd366049fb29` 达到 `DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN`；闭合后列表样本 `m2a2-20260811T0220519-4db7e6c90e1b`、SHA-256 `fe97a466718c55defea20ab8a631039d9b7c532b386ad64b10c6284c1ee05505` 保留但不计数；详情人工场景但未观察到浮窗的样本 `m2a2-20260811T0224498-e2ab9ee5e35f`、SHA-256 `f487873eaaad08e275f694e48aa6db9c342c60ee939305690a16ca744b179306` 证明无合格根时字段探针必须不运行。当前 `detail_observation_sample_count = 2`、`detail_root_qualified_sample_count = 1`、`detail_field_qualified_sample_count = 0`。真实 selector 未冻结。
- 当前入口：`browser_extension/manifest.json` -> Side Panel
- M1 入口：`boss_automation.m1_screening`
- 当前验证：2026-08-11 M2-A.2 候选人详情浮窗成对差分探针修复实测 80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 tracked JSON 文件解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel` 且 host 权限保持 `https://*.zhipin.com/*`、无 `alarms`；生产扩展 loopback/网络 primitive 扫描通过；只读扫描动作扫描通过；源码敏感形状扫描通过；Markdown UTF-8/BOM/wikilink 检查通过；`git diff --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 安全边界：本轮未操作真实 BOSS 页面、不点击、不输入、不滚动、不发送真实打招呼、不交换或下载简历、不调用真实 AI、不接飞书或企业微信。
- 校准边界：扫描器只读采集，不点击、不输入、不聚焦、不悬停、不滚动、不导航、不刷新；候选人列表页固定 `list_extraction_mode = COUNT_ONLY`、`field_evidence_status = NOT_REQUIRED_FOR_CANDIDATE_LIST`；卡片边界必须通过可见打招呼控件锚点、同 frame 祖先回溯、粗粒度结构相似度和重复复合结构确认；候选人详情固定 `CURRENT_VISIBLE_CANDIDATE_DETAIL`，按列表基底 + 详情浮窗正交模型判定，只记录详情根候选相对关系和允许字段结构形状，不导出字段值、真实 selector、候选人 ID 或页面正文。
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
- 真实候选人详情浮窗唯一根节点已有 1 份合格观察样本；真实字段结构、字段 selector、年龄、活跃状态和后续控件仍未校准。
- 回复、申请交换简历、同意授权、查看/下载简历控件的真实 DOM 和状态。
- 第一版通知渠道选择飞书还是企业微信。
- 授权接收方配置、审计字段、简历本地保留策略和删除入口。

## 下一步建议

下一步只允许用户重新加载扩展，在候选人列表可见且详情浮窗未打开时点击“记录点击前列表结构”，再手动打开一个候选人详情浮窗，点击“记录点击后结构”，查看隐私预览并导出脱敏 JSON。当前完成状态为 `M2_A2_CANDIDATE_DETAIL_OVERLAY_PAIRED_DELTA_PROBE_READY`、`WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_PAIRED_MANUAL_CAPTURE`、`valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 2`、`detail_root_qualified_sample_count = 1`、`detail_field_qualified_sample_count = 0` 和 `real_selector_frozen = false`；不得打开 F12、不得点击打招呼、不得交换或下载简历，M2-B 真实发送仍需单独授权。
