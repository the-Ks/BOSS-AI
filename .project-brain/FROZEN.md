# FROZEN

## 2026-08-07：退出主流程但暂不删除

本文件记录已经退出新产品主线、但暂不删除的旧路线或候选模块。后续不得在主流程中继续扩展这些方向，除非有新的明确决策。

## 冻结清单

### 本地文件夹监控

- 状态：`FROZEN_OUT_OF_MAINLINE`
- 原因：新主线以 BOSS 页面候选人、AI 一次筛选和授权简历推送为中心，不以本地文件落盘触发流程。
- 当前代码证据：未发现 `watchdog`、`watchfiles` 或同类依赖。
- 处理：暂不实现；如未来出现旧代码或脚本，仅作为兼容工具，不进入主流程。

### 下载 PDF 后再次调用 AI 评分

- 状态：`FROZEN_CONFLICTS_WITH_MAINLINE`
- 原因：新规则要求 AI 只在打招呼前使用 BOSS 已展示信息；获取完整简历后不再进行第二次 AI 评分。
- 当前代码证据：未发现 AI provider 或 PDF 解析依赖；旧 Playwright 路径存在授权后下载简历能力。
- 处理：不得作为 M1-M5 范围实现；授权简历只用于推送和人工后续处理。

### Excel 评分报表

- 状态：`FROZEN_OUT_OF_MAINLINE`
- 原因：新交付物是协作渠道通知和状态归档，不是 Excel 评分报表。
- 当前代码证据：未发现 `xlsx`、`openpyxl`、`pandas` 等报表依赖。
- 处理：暂不实现；如将来需要统计，只从状态和审计记录派生。

### 客户下载报表流程

- 状态：`FROZEN_OUT_OF_MAINLINE`
- 原因：新流程不提供客户下载报表作为主交付；简历属于个人信息，只能推送到已配置、已授权接收方。
- 当前代码证据：未发现报表下载模块。
- 处理：暂不实现；不得绕过通知授权和审计边界。

### scanner-v3 卡片边界样本

- 状态：`FROZEN_INVALIDATED_EVIDENCE`
- 原因：最近真实脱敏报告确认旧 `m2a-readonly-scanner-v3` 把卡片内部标签和时间线叶节点误判为候选人卡片，属于卡片边界算法失效，不是可继续累积的有效校准样本。
- 当前代码证据：`calibration_evidence.js` 将 scanner-v3 样本标记为 `INVALIDATED_BY_CARD_BOUNDARY_ALGORITHM_UPDATE`，不计入当前 COUNT_ONLY 有效独立样本。
- 处理：原记录保留用于审计和回归，不参与 selector 置信度、冻结判断或 M2-B 授权依据。

### scanner-v4 祖先边界样本

- 状态：`FROZEN_PREVIOUS_ALGORITHM_EVIDENCE`
- 原因：`m2a-readonly-scanner-v4` / `card-boundary-ancestor-v2` 属于上一代列表卡片祖先算法；当前候选人列表页已切换为 `COUNT_ONLY`，v4 样本不能参与新算法的有效样本数、置信度或冻结判断。
- 当前代码证据：`calibration_evidence.js` 将 `dom_calibration_report.v4` 样本标记为 `PREVIOUS_ANCESTOR_ALGORITHM_NOT_COUNTED`，并把 `valid_count_only_sample_count` 保持为 0。
- 处理：原记录保留用于审计和回归；下一步只等待一份新版“当前岗位－候选人列表”COUNT_ONLY 脱敏样本。

## 保留但需约束的旧能力

- `PlaywrightRunner` 的真实打招呼、申请简历、下载和后续消息路径保留，但不作为新主线直接扩展；需要在 M2-M4 按 AI 前置、授权、审计和通知接口重构后才可重新启用。
- `profile_keywords` 关键词匹配保留为旧 dry-run 参考，不再是新主线的候选人通过标准。
- Python Dashboard、本地面板和旧 popup 仅保留为迁移参考与回归证据，不再作为最终用户运行前置条件。

### scanner-v5 COUNT_ONLY 修复前样本

- 状态：`FROZEN_PREVIOUS_COUNT_ONLY_ALGORITHM_EVIDENCE`
- 原因：`m2a-readonly-scanner-v5` / `card-boundary-count-only-v1` 属于上一轮 COUNT_ONLY 算法；本轮列表项祖先选择和场景一致性发生实质变化，v5/v1 样本不能参与 v6/v2 的有效样本数、置信度或冻结判断。
- 当前代码证据：`calibration_evidence.js` 只把 `m2a-readonly-scanner-v6` 且 `card-boundary-count-only-v2` 的通过样本计入当前 COUNT_ONLY 证据。
- 处理：原记录保留用于审计和回归；修复完成后仍等待修复后“当前岗位－候选人列表”COUNT_ONLY 脱敏样本。

### 首份候选人详情观察样本

- 状态：`FROZEN_OBSERVATION_ONLY_DETAIL_SAMPLE`
- 原因：首份真实详情脱敏报告只证明详情页只读导出链路可运行；旧根状态为 `DETAIL_ROOT_OBSERVED_NOT_FROZEN`，根候选 4 个且字段证据不足，不能作为唯一详情根或字段 selector 合格样本。
- 当前代码证据：`calibration_evidence.js` 将详情观察样本、详情根合格样本和详情字段合格样本拆分计数；旧 `DETAIL_ROOT_OBSERVED_NOT_FROZEN` 只计入观察样本，不计入 `detail_root_qualified_sample_count` 或 `detail_field_qualified_sample_count`。
- 处理：原记录保留用于审计和回归；下一步只等待重新加载扩展后的 `CURRENT_VISIBLE_CANDIDATE_DETAIL` 手动复验，不冻结 selector，不进入 M2-B。

### 候选人详情字段不足观察样本

- 状态：`FROZEN_FIELD_INSUFFICIENT_DETAIL_SAMPLE`
- 原因：第二份真实详情脱敏报告已经证明 `candidate-detail-root-ancestor-chain-v2` 能观察到唯一详情根，但字段结构仍为 `DETAIL_FIELD_EVIDENCE_INSUFFICIENT`，不能作为字段 selector 合格样本。
- 当前代码证据：`calibration_evidence.js` 将该样本计入 `detail_observation_sample_count` 和 `detail_root_qualified_sample_count`，但不计入 `detail_field_qualified_sample_count`；字段算法版本已进入详情样本 context key，避免 v2/v3 字段证据混用。
- 处理：原记录保留用于审计和回归；下一步等待 `candidate-detail-field-structural-assignment-v3` 修复后的新脱敏字段复验样本，不冻结 selector，不进入 M2-B。

### 列表闭合后观察样本

- 状态：`FROZEN_POST_COMPLETION_LIST_OBSERVATION`
- 原因：候选人列表 COUNT_ONLY 子阶段已经以 2 份独立有效样本闭合；后续同类列表报告只能作为观察样本保留，不能把 `valid_count_only_sample_count` 扩张为 3，也不能改变详情复验下一步。
- 当前代码证据：`calibration_evidence.js` 将闭合后的列表样本标记为 `post_completion_list_observation = true` 和 `POST_COMPLETION_LIST_OBSERVATION_NOT_COUNTED`，聚合摘要保持 `valid_count_only_sample_count = 2` 并单独显示 `post_completion_list_observation_count`。
- 处理：保留安全哈希、样本 ID 和时间戳用于审计；不冻结 selector，不回退到列表阶段，不进入 M2-B。

### 未观察到详情浮窗的详情人工场景样本

- 状态：`FROZEN_NON_COUNTING_DETAIL_SCOPE_MISMATCH_SAMPLE`
- 原因：用户选择 `CURRENT_VISIBLE_CANDIDATE_DETAIL` 时，扫描报告仍为 `candidate_list` 且 `detail_root_status = DETAIL_ROOT_NOT_OBSERVED`；这证明旧实现可能把详情浮窗漏判为无详情，不能作为字段结构合格样本，也不能把责任归为用户选择错误。
- 当前代码证据：`dom_calibration.js` 已将列表基底与详情浮窗拆成正交维度，并通过 `qualified-detail-root-field-gate-v1` 保证无唯一合格详情根时字段探针返回 `NOT_RUN_NO_QUALIFIED_DETAIL_ROOT`，不再从 document、body 或候选 fallback 根生成伪字段证据。
- 处理：原记录仅作为失败关闭和作用域门禁回归证据；不增加详情合格样本，不冻结 selector，不进入 M2-B。

### paired overlay diagnostic 样本

- 状态：`FROZEN_DIAGNOSTIC_NOT_COUNTED`
- 原因：点击前后成对差分探针只用于定位详情浮窗候选发现、列表卡片硬排除和详情根 v2 转发链路问题；单次 paired diagnostic 不能作为真实 selector 冻结依据，也不能扩张任何有效样本计数。
- 当前代码证据：`calibration_evidence.js` 将带 `paired_overlay_probe` 的报告标记为 `PAIRED_OVERLAY_DIAGNOSTIC_NOT_COUNTED`；`dom_calibration.js` 固定 `latest_scan_counted=false` 和 `real_selector_frozen=false`。v2 paired 诊断额外输出 `paired_diagnostic_evidence_obtained`、候选账本、region 收敛摘要、audit truncation 元数据和 root/field dependency audit，但这些字段仍只表达诊断证据，不表达可冻结 selector 证据。
- 处理：原记录仅保留匿名结构摘要、固定枚举和计数用于诊断；不增加 `valid_count_only_sample_count`、`detail_observation_sample_count`、`detail_root_qualified_sample_count` 或 `detail_field_qualified_sample_count`，不进入 M2-B。`(20)` 有效 paired 复验 SHA-256 `f09852fb2269e8baf57a02161364076ccb72a53fdb7d6fbf67f9ba12521b6cc9` 只证明 paired/root/field trace 主链跑通并暴露 detector 级拒绝原因缺口；后续 final paired retest 也仍是诊断，不计数、不冻结 selector。

## 2026-08-11：M2-A.2 仍冻结的行为边界

- `real_selector_frozen = false`，本轮新增 presence guard 和 field trace 只用于只读校准证据，不冻结真实 selector。
- M2-B 未授权：不自动筛选、不真实 AI、不打招呼、不点击、不输入、不滚动、不刷新、不交换或下载简历。
- Python Dashboard、本地文件夹监控、PDF 二次 AI 评分、Excel 报表和客户下载报表流程继续退出主流程但暂不删除。

### 候选人详情 DOM 文本生产读取路线

- 状态：`FROZEN_SUPERSEDED_BY_GRAPHICAL_CAPTURE`
- 原因：真实页面外部证据显示候选人详情左侧主要正文被呈现为整体图形，现有 DOM parser 即使调用链打通也无法稳定获取正文文本字段；继续围绕详情正文扩充 selector 或 DOM 诊断不再是生产主线。
- 当前处理：旧 `READ_CURRENT_VISIBLE_CANDIDATE_FIELDS`、详情 root/field trace、layout shadow 和 v1/v2 结构诊断保留为历史诊断和回归证据，不作为详情字段生产入口，不计入 selector 冻结或 M2-B 授权。
- 新主线：图形详情截图采集 PoC 只在当前 Side Panel 会话展示裁剪预览，后续另行决定本地 OCR + 文本 AI 或一次视觉 AI；本轮不实现 OCR、视觉 AI、真实 AI 或自动筛选。
- 安全边界：不持久化截图、不保存候选人详情正文、不导出截图、不上传网络、不冻结 selector、不进入 M2-B。
