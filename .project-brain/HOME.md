# 014 项目第二大脑

> 项目知识入口。先看这里，再进入具体笔记。

## 项目地图

- [[Project Overview]]：目标、范围、技术栈和当前状态
- [[Tasks]]：当前任务、下一步和完成条件
- [[Decisions]]：重要取舍及其理由
- [[Learnings]]：验证过的发现、经验和可复用方法
- [[Questions]]：尚未解决的疑问、风险和待确认事项
- [[Session Log]]：工作会话与验证证据索引
- [[CURRENT]]：当前权威状态、基线和验证结果
- [[FROZEN]]：退出主流程但暂不删除的旧路线和模块

## 当前快照

- 阶段：M2-A.2 候选人列表 `COUNT_ONLY` 已闭合，详情根算法已有两份真实合格观察样本，首份真实 paired 诊断已证明 transport/continuity/delta 成功；当前进入列表 hard-negative、字段 trace 和成对状态持久化修复后的 paired 复验。Side Panel 是正式入口，旧 Python 面板只作为迁移参考和回归证据。
- 阶段状态：本轮修复完成标记为 `M2_A2_LIST_HARD_NEGATIVE_FIELD_TRACE_STATE_FIX_READY`，下一步为 `WAITING_FOR_LIST_HARD_NEGATIVE_FIELD_TRACE_PAIRED_MANUAL_RETEST`；代码层 scanner/schema/algorithm 为 `m2a-readonly-scanner-v9`、`dom_calibration_report.v5`、`dom_calibration_evidence.v4`、`card-boundary-count-only-v2`；详情根算法为 `candidate-detail-root-ancestor-chain-v2`，字段结构算法为 `candidate-detail-field-structural-assignment-v3`，paired 探针为 `candidate-detail-overlay-paired-delta-probe-v2`，候选收敛/账本/预根提示版本为 `candidate-detail-overlay-region-convergence-v1`、`paired-overlay-candidate-ledger-v1`、`candidate-detail-root-prequalification-hint-v1`；真实 selector 仍未冻结。
- 显示层状态：正常 Side Panel 使用中文说明列表 COUNT_ONLY 已闭合、闭合后列表观察样本已隔离、paired 诊断证据已捕获但不计数、列表详情误判防护、字段过滤 trace 和成对状态持久化修复后等待一次成对复验、扩展不会自动点击、无唯一合格详情根时字段探针不运行、可信可见卡片数、有效 COUNT_ONLY 样本数、详情观察样本数、详情根合格样本数、详情字段合格样本数、候选账本、审计截断和 root/field 依赖状态；不保存岗位名、候选人详情字段值或页面正文。
- 当前边界：真实 BOSS 自动化、真实 AI、点击、输入、滚动、发送、交换简历、下载简历和通知推送仍全部未执行；Fake AI 不能进入生产 `READY_TO_GREET`。
- 技术栈：Manifest V3 扩展 + 纯数据模块 + 只读校准；Python 3.8+ / SQLite / Dashboard / `ExtensionRunner` 保留为迁移参考。
- 入口：`browser_extension/manifest.json` -> Side Panel；Python 旧入口仅用于回归 `python -m boss_automation dashboard|configure|run|poll`
- M1 模块：`boss_automation.m1_screening`
- 产品主线：系统硬筛 -> AI 一次筛选 -> 只向通过者打招呼 -> 回复 -> 交换简历 -> 授权简历推送 -> 归档
- 当前验证：以 [[Session Log]] 最新条目的本轮最终验证为准；本轮未访问真实 BOSS 页面，真实 paired manual retest 仍为 `NOT_RUN`。
- 回归状态：用户提供的新脱敏附件中，当前 `valid_count_only_sample_count = 2`，`post_completion_list_observation_count = 1`，`list_calibration_status = COMPLETE`。真实 paired 诊断样本 `sample_id=m2a2-20260811T0516265-f831f28b61bf`、`captured_at=2026-08-11T05:16:26.530Z`、SHA-256 `d50b8674c0cd25d7b5c673ca9152f0b82cb7fc069c82dffada18b3f099128592` 证明 paired 会话、连续性和 delta 均成功，但旧报告缺少 `105 -> 101 -> 40/36 -> 8` 闭合账本。真实详情正向样本 `sample_id=m2a2-20260811T0134573-ad229dda3f96`、SHA-256 `12ec7e65777a4f1b41c6917ad82a5601819128811378afac6913fd366049fb29` 达到 `DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN`；无合格根回归样本 SHA-256 `2d5c11e427354f8e8760fdb821aac0d0fe332a628f966abeb71c0ff83d978b71` 证明 field v3 必须不运行。当前 `detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`。真实 BOSS DOM selector 仍未冻结。
- 最近更新：2026-08-11 M2-A.2 paired overlay candidate convergence audit

## 使用原则

1. 先更新事实，再做决策。
2. 决策记录结论、背景、替代方案和影响。
3. 任务写清完成条件与验证方式。
4. 不把历史信息当作当前运行证据。
