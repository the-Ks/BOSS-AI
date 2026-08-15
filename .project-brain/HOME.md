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

- 阶段：M2-A.3 无截图渲染源验证已离线实现。真实详情正文 DOM 文本读取路线退出生产主线，列表 DOM 简介读取和硬筛输入保留；当前目标是用户通过 Side Panel 手动开启一次 render source probe，判断详情文字是否来自同源 Fetch/XHR 结构化响应或 Canvas 2D 绘制文字。
- 本轮状态：新增 `render_source_probe_session.v1` volatile 会话、MAIN world `document_start` 休眠探针、isolated bridge、background 匿名计数聚合、Side Panel 开始/结束/清除控制；不继续修详情 DOM parser，不修截图权限，不新增 DOM 诊断，不接截图、OCR、视觉 AI 或真实 AI。
- 阶段状态：scanner/schema/algorithm 仍为 `m2a-readonly-scanner-v9`、`dom_calibration_report.v5`、`dom_calibration_evidence.v4`、`card-boundary-count-only-v2`；旧详情字段 DOM reader 仅保留为历史诊断入口。图形截图链保留为备用；render source probe 只保存匿名计数、布尔和固定枚举，真实 selector 仍未冻结。
- 显示层状态：Side Panel 新增“无截图渲染源验证”区，支持“开始一次无截图验证”“结束验证并判定”“清除本次结果”；不显示、不导出、不持久化 response body、Canvas 原文、URL、headers、selector、class/id、字段值或候选人信息。
- 当前边界：真实 BOSS 自动化、真实 render source probe、真实页面截图复验、OCR、视觉 AI、真实 AI、点击、输入、滚动、发送、交换简历、下载简历和通知推送仍全部未执行；Fake AI 不能进入生产 `READY_TO_GREET`。
- 技术栈：Manifest V3 扩展 + 纯数据模块 + 只读校准；Python 3.8+ / SQLite / Dashboard / `ExtensionRunner` 保留为迁移参考。
- 入口：`browser_extension/manifest.json` -> Side Panel；Python 旧入口仅用于回归 `python -m boss_automation dashboard|configure|run|poll`
- M1 模块：`boss_automation.m1_screening`
- 产品主线：系统硬筛 -> AI 一次筛选 -> 只向通过者打招呼 -> 回复 -> 交换简历 -> 授权简历推送 -> 归档
- 当前验证：以 [[Session Log]] 最新条目的本轮最终验证为准；本轮离线合成端到端测试覆盖 Fetch/XHR、Canvas、MAIN/bridge schema、background 结论推导和真实 Side Panel DOM `.click()` 的开始/结束链路，未访问真实 BOSS 页面，未运行 Playwright/真实 AI/真实动作，真实 Chrome render source probe 仍为 `REAL_RENDER_SOURCE_PROBE_NOT_RUN`。
- 回归状态：用户提供的 `(21)` 脱敏 paired 复验 SHA-256 `a837999c0d78d8a51fc3cba4faee9a6ec1bdbec75ea4ff79b5bc8b97c84cdb1e`，`pair_status = PAIRED_EVIDENCE_READY`，`context = CONTEXT_CONTINUOUS`，`77 raw delta -> 5 hard excluded -> 72 mapped/projected -> 71 collapsed -> 1 root input -> accepted 1 / rejected 0`；字段 trace 为 `76 discovered -> 0 structural -> 0 classified -> 0 assigned`。当前权威计数保持 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`，真实 BOSS DOM selector 仍未冻结。
- 下一步：用户重新加载扩展，刷新 BOSS 页面一次，保持候选人详情关闭，Side Panel 点击“开始一次无截图验证”，手动打开一名候选人详情，等详情完整显示后点击“结束验证并判定”，返回最终结论和匿名计数截图；无需继续导出 DOM 报告，不进入截图、OCR/AI 或 M2-B。
- 最近更新：2026-08-15 M2-A.3 无截图渲染源验证离线实现

## 使用原则

1. 先更新事实，再做决策。
2. 决策记录结论、背景、替代方案和影响。
3. 任务写清完成条件与验证方式。
4. 不把历史信息当作当前运行证据。
