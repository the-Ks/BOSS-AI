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

- 阶段：M2-A.2 候选人列表 `COUNT_ONLY` 已闭合，详情根算法已有两份真实合格观察样本，`(21)` 有效 paired 复验已证明 paired/root/field trace 主链和 presence guard shadow 闭合；当前已离线修复候选人详情 HEADER 身份区边界、操作控件前置排除、同行摘要逐 token 解析和正式 parser v2 匿名账本统一；候选人字段仍只在 session/内存展示，等待唯一一次真实 Chrome 验收。Side Panel 是正式入口，旧 Python 面板只作为迁移参考和回归证据。
- 本轮状态：在已消耗的 `dom_structure_diagnostic.v1` 之外，新增一次性 `dom_structure_diagnostic.v2` 扩展范围脱敏 DOM 结构诊断出口。v2 从当前 v1 选中的右侧“操作栏 + 经历概览”子面板向上寻找同时包含身份摘要、正式详情区块和 v1 根的最小安全共同祖先；只导出匿名标签/父子层级/顺序/可见性/交互性/role/aria/直接文本类型/class signal 与加盐短 class hash，不导出原始文本、真实 class/id、selector、DOM path、坐标、HTML、Cookie、Token、Storage 或字段值；成功后只持久化 `redacted_dom_structure_diagnostic_v2_consumed=true`。用户真实点击 v2 导出曾出现无下载且无任何 UI 反馈；当前已离线修复 Side Panel v2 点击控制链，新增不可静默失败状态机、显式状态查询、固定错误码、超时和本地下载防护，不重置 v1/v2 consumed。
- 阶段状态：scanner/schema/algorithm 仍为 `m2a-readonly-scanner-v9`、`dom_calibration_report.v5`、`dom_calibration_evidence.v4`、`card-boundary-count-only-v2`；诊断版本仍为 `candidate-detail-structural-detector-trace-v2`、`candidate-detail-layout-shadow-detector-v1` 和 `document-discovery-presence-guard-shadow-v1`；产品数据结构 `candidate_visible_fields.v1` 已改为 section-first + real-DOM candidate generation 解析，计数链 `candidate_visible_fields_pipeline.v2` 新增 section、分区候选、经历 entry、raw candidate 和拒绝计数，真实 selector 仍未冻结。
- 显示层状态：正常 Side Panel 使用中文说明列表 COUNT_ONLY 已闭合、闭合后列表观察样本已隔离、paired 诊断证据已捕获但不计数、扩展不会自动点击；“候选人详情”产品区展示会话级可见字段摘要，并支持工作、项目和教育经历会话 payload；技术详情显示字段 pipeline 计数链和 section parser 拒绝计数；字段值不进入脱敏报告、导出 JSON、日志、SQLite、项目文档或 `chrome.storage.local`。
- 当前边界：真实 BOSS 自动化、真实 AI、点击、输入、滚动、发送、交换简历、下载简历和通知推送仍全部未执行；Fake AI 不能进入生产 `READY_TO_GREET`。
- 技术栈：Manifest V3 扩展 + 纯数据模块 + 只读校准；Python 3.8+ / SQLite / Dashboard / `ExtensionRunner` 保留为迁移参考。
- 入口：`browser_extension/manifest.json` -> Side Panel；Python 旧入口仅用于回归 `python -m boss_automation dashboard|configure|run|poll`
- M1 模块：`boss_automation.m1_screening`
- 产品主线：系统硬筛 -> AI 一次筛选 -> 只向通过者打招呼 -> 回复 -> 交换简历 -> 授权简历推送 -> 归档
- 当前验证：以 [[Session Log]] 最新条目的本轮最终验证为准；本轮未访问真实 BOSS 页面，修复后真实 v2 导出复测仍为 `REAL_V2_RETEST_NOT_RUN`，真实 Chrome 候选人详情字段验收仍为 `REAL_CHROME_RETEST_NOT_RUN`。
- 回归状态：用户提供的 `(21)` 脱敏 paired 复验 SHA-256 `a837999c0d78d8a51fc3cba4faee9a6ec1bdbec75ea4ff79b5bc8b97c84cdb1e`，`pair_status = PAIRED_EVIDENCE_READY`，`context = CONTEXT_CONTINUOUS`，`77 raw delta -> 5 hard excluded -> 72 mapped/projected -> 71 collapsed -> 1 root input -> accepted 1 / rejected 0`；字段 trace 为 `76 discovered -> 0 structural -> 0 classified -> 0 assigned`。当前权威计数保持 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`，真实 BOSS DOM selector 仍未冻结。
- 下一步：用户重新加载扩展后先查看 v2 状态；若为 `V2_DIAGNOSTIC_AVAILABLE`，手动打开一个当前可见候选人详情浮窗并点击一次“导出一次扩展范围脱敏结构样本”，返回 `dom_structure_diagnostic.v2.json`；若为 consumed，停止并等待用户是否追加一次性授权。无需继续导出同类 `dom_calibration_report.v5`，不得进入 M2-B。
- 最近更新：2026-08-13 M2-A.2 扩展范围脱敏 DOM 结构诊断 v2

## 使用原则

1. 先更新事实，再做决策。
2. 决策记录结论、背景、替代方案和影响。
3. 任务写清完成条件与验证方式。
4. 不把历史信息当作当前运行证据。
