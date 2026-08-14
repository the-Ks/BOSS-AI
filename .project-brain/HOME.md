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

- 阶段：M2-A.2 候选人列表 `COUNT_ONLY` 已闭合，详情根算法已有两份真实合格观察样本，`(21)` 有效 paired 复验证明 paired/root/field trace 主链和 presence guard shadow 闭合；2da7f2e 真实 Chrome 字段验收发现“页面有字段但 Side Panel 全空”，本轮离线修复生产调用链并新增“读取当前候选人详情”直接手动入口。字段只在 content -> background volatile memory -> 当前 Side Panel 展示链路中存在，等待唯一一次真实 Chrome 字段显示复验。Side Panel 是正式入口，旧 Python 面板只作为迁移参考和回归证据。
- 本轮状态：停止继续扩展结构诊断，不新增 DOM 诊断版本、不新增原始文本调试区、不重采 `dom_structure_diagnostic.v1/v2`；保留 v1/v2 consumed 状态和既有脱敏诊断历史。当前修改集中在真实生产字段读取调用链、Side Panel 手动入口、字段读取状态计数和字段值内存边界。
- 阶段状态：scanner/schema/algorithm 仍为 `m2a-readonly-scanner-v9`、`dom_calibration_report.v5`、`dom_calibration_evidence.v4`、`card-boundary-count-only-v2`；诊断版本仍为 `candidate-detail-structural-detector-trace-v2`、`candidate-detail-layout-shadow-detector-v1` 和 `document-discovery-presence-guard-shadow-v1`；产品数据结构 `candidate_visible_fields.v1` 由 Side Panel “读取当前候选人详情”按钮直接触发，不依赖 paired 校准、结构诊断或 selector 冻结，计数链 `candidate_visible_fields_pipeline.v2` 和 `candidate_visible_field_read_status.v1` 只记录匿名计数/枚举/布尔，真实 selector 仍未冻结。
- 显示层状态：正常 Side Panel 使用中文说明列表 COUNT_ONLY 已闭合、闭合后列表观察样本已隔离、paired 诊断证据已捕获但不计数、扩展不会自动点击；“候选人详情”产品区提供“读取当前候选人详情”按钮，点击后按基本信息、求职期望、个人描述、工作经历、项目经历和教育经历展示当前内存字段，缺失字段逐项显示未读取；字段值不进入 `chrome.storage.local`、`chrome.storage.sync`、`chrome.storage.session`、脱敏报告、导出 JSON、日志、SQLite 或项目文档。
- 当前边界：真实 BOSS 自动化、真实 AI、点击、输入、滚动、发送、交换简历、下载简历和通知推送仍全部未执行；Fake AI 不能进入生产 `READY_TO_GREET`。
- 技术栈：Manifest V3 扩展 + 纯数据模块 + 只读校准；Python 3.8+ / SQLite / Dashboard / `ExtensionRunner` 保留为迁移参考。
- 入口：`browser_extension/manifest.json` -> Side Panel；Python 旧入口仅用于回归 `python -m boss_automation dashboard|configure|run|poll`
- M1 模块：`boss_automation.m1_screening`
- 产品主线：系统硬筛 -> AI 一次筛选 -> 只向通过者打招呼 -> 回复 -> 交换简历 -> 授权简历推送 -> 归档
- 当前验证：以 [[Session Log]] 最新条目的本轮最终验证为准；本轮未访问真实 BOSS 页面，未运行 Playwright/真实 AI/真实动作，修复后真实 Chrome 候选人详情字段复验仍为 `REAL_CHROME_FIELD_RETEST_NOT_RUN`。
- 回归状态：用户提供的 `(21)` 脱敏 paired 复验 SHA-256 `a837999c0d78d8a51fc3cba4faee9a6ec1bdbec75ea4ff79b5bc8b97c84cdb1e`，`pair_status = PAIRED_EVIDENCE_READY`，`context = CONTEXT_CONTINUOUS`，`77 raw delta -> 5 hard excluded -> 72 mapped/projected -> 71 collapsed -> 1 root input -> accepted 1 / rejected 0`；字段 trace 为 `76 discovered -> 0 structural -> 0 classified -> 0 assigned`。当前权威计数保持 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`，真实 BOSS DOM selector 仍未冻结。
- 下一步：用户重新加载扩展，手动打开一个当前可见候选人详情浮窗，点击一次“读取当前候选人详情”，执行真实 Chrome 字段显示复验；无需继续导出 `dom_calibration_report.v5` 或 `dom_structure_diagnostic.*`，不得进入 M2-B。
- 最近更新：2026-08-14 M2-A.2 真实候选人字段读取调用链修复

## 使用原则

1. 先更新事实，再做决策。
2. 决策记录结论、背景、替代方案和影响。
3. 任务写清完成条件与验证方式。
4. 不把历史信息当作当前运行证据。
