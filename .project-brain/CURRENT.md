# CURRENT

## 2026-08-08：当前权威状态

- 权威工作区：`D:\work\014`
- Git 顶层目录：`D:/work/014`（规范化为 `D:\work\014`）
- M1 起始基线：`master` / `5f68d63dc54b0f5e81271208902a6f3cb69b779c`
- 当前实施分支：`codex/m2a2-card-ancestor-boundary-fix`
- 当前阶段：M2-A.2 真实页面叶节点误判与卡片祖先边界修复；不得进入 M2-B。
- 阶段状态：`M2_A2_CARD_ANCESTOR_BOUNDARY_FIX_READY` + `INVALID_V3_SAMPLE_ISOLATED` + `WAITING_FOR_NEW_MANUAL_CALIBRATION_EXPORT`
- 显示层状态：`ZH_CN_DISPLAY_LAYER_READY`
- 校准报告：当前新导出 `dom_calibration_report.v4`；`dom_calibration_report.v1/v2` 只作为 legacy 输入保留，`dom_calibration_report.v3` 中由 scanner-v3 生成的错误卡片边界样本会保留并隔离，不计入当前 v4 独立证据。
- 证据状态：`CALIBRATION_EVIDENCE_INSUFFICIENT`；真实 selector 未冻结。
- 当前入口：`browser_extension/manifest.json` -> Side Panel
- M1 入口：`boss_automation.m1_screening`
- 当前验证：2026-08-08 M2-A.2 叶节点误判修复本轮已实测 80 项 `unittest` 通过；`compileall`、全部扩展 JS `node --check`、`node tests\node_dom_calibration_test.js`、`node tests\node_extension_standalone_test.js`、JSON 解析、Manifest 权限审计、生产扩展 loopback 扫描、源码敏感形状扫描、UTF-8/frontmatter/wikilink、`git diff --check` 和 `REAL_SEND_NOT_AUTHORIZED_M2B` 总闸回归均通过。
- 安全边界：本轮未操作真实 BOSS 页面、不点击、不输入、不滚动、不发送真实打招呼、不交换或下载简历、不调用真实 AI、不接飞书或企业微信。
- 校准边界：扫描器只读采集，不点击、不输入、不聚焦、不悬停、不滚动、不导航、不刷新；卡片边界必须通过可见打招呼控件锚点、同 frame 祖先回溯和重复复合结构确认，选择最靠近单张候选人的最小有效复合祖先；`span.tag-item`、`div.timeline-item` 等内部叶节点、列表总容器、页面总容器和 page-scoped 证据不得作为最终卡片边界；`data-v-*`、candidate ID 和 `nth-child` 不作为稳定 selector。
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

- 已接入：`ExtensionRunner` 在 `m1_screening.enabled=true` 时把扩展 `inspect_candidate` 返回的可见字段映射为 `CandidateVisibleProfile`，调用 M1 服务；扩展当前新增 `dom_calibration_report.v4` 只读脱敏证据报告、`calibration_evidence.js` 旧算法样本隔离与证据聚合、`extension_screening_request/result.v1` 协议，以及 Side Panel / runtime / tab controller / settings schema / message protocol。
- 需要改造：真实 BOSS DOM selector 仍未冻结；旧 `StateStore` 仍只以 `candidate_id` 驱动沟通阶段；dashboard 统计还未展示 M1 筛选状态；Python 面板、CDP 配置和旧 popup 只保留为迁移参考。
- 退出主流程但暂时保留：本地文件夹监控、下载 PDF 后再次 AI 评分、Excel 评分报表、客户下载报表流程。
- 与新路线冲突：打招呼前只做关键词匹配；获取简历后再次 AI 评分；未持久化 AI 结论导致重复调用；以客户报表下载或本地面板作为主交付。
- 尚未实现：真实 BOSS DOM 字段结构化映射、通过者真实打招呼、回复识别、交换简历、授权简历获取、统一通知接口、审计闭环。

## 仍为 UNKNOWN

- 真实 BOSS 页面是否提供稳定候选人 ID。
- 候选人地点、学历、年限、期望岗位、薪资、年龄、活跃状态在真实 DOM 中的字段来源。
- 真实候选人卡片边界、平台 ID 属性名、打招呼控件 selector 和字段 selector 均未冻结。
- 回复、申请交换简历、同意授权、查看/下载简历控件的真实 DOM 和状态。
- 第一版通知渠道选择飞书还是企业微信。
- 授权接收方配置、审计字段、简历本地保留策略和删除入口。

## 下一步建议

下一步只允许用户重新加载扩展，并重新采集一份“当前岗位－推荐列表”脱敏样本，验证 `m2a-readonly-scanner-v4` / `card-boundary-ancestor-v2` 是否不再把内部叶节点识别为卡片。当前完成状态只能是 `M2_A2_CARD_ANCESTOR_BOUNDARY_FIX_READY`、`INVALID_V3_SAMPLE_ISOLATED`、`WAITING_FOR_NEW_MANUAL_CALIBRATION_EXPORT` 和 `ZH_CN_DISPLAY_LAYER_READY`；M2-B 真实发送仍需单独授权。
