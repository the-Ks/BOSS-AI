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

- 阶段：M2-A.3 候选人详情 Canvas 像素直采已离线实现。真实详情正文 DOM 文本路线和 render source 文本路线均退出生产主线；列表 DOM 简介读取和硬筛输入保留；当前默认路线是 `div#resume > canvas#resume` -> `canvas.toBlob("image/png")` -> background volatile memory -> Side Panel 多段预览。
- 本轮状态：新增 `canvas_detail_capture_session.v1` volatile 会话、Canvas 目标解析器、content `toBlob` 采集、background in-flight/重复帧/大小上限门禁、Side Panel “Canvas 简历采集”控制区和离线合成测试；不继续修详情 DOM parser，不新增 DOM 诊断，不接 OCR、视觉 AI 或真实 AI。
- 阶段状态：scanner/schema/algorithm 仍为 `m2a-readonly-scanner-v9`、`dom_calibration_report.v5`、`dom_calibration_evidence.v4`、`card-boundary-count-only-v2`；旧详情字段 DOM reader 仅保留为历史诊断入口。render source probe 已完成路线判定，旧 `captureVisibleTab` 图形截图链保留为 dormant fallback，真实 selector 仍未冻结。
- 显示层状态：Side Panel 当前默认显示“Canvas 简历采集”，支持开始会话、采集当前简历画面、完成、撤销上一段和清除采集；Canvas 图片只存在于 content/background/Side Panel 当前扩展内存，不写 Storage、日志、报告或导出文件。
- 当前边界：真实 BOSS 自动化、真实 Canvas `toBlob` 复验、真实页面截图、OCR、视觉 AI、真实 AI、点击、输入、自动滚动、发送、交换简历、下载简历和通知推送仍全部未执行；Fake AI 不能进入生产 `READY_TO_GREET`。
- 技术栈：Manifest V3 扩展 + 纯数据模块 + 只读校准；Python 3.8+ / SQLite / Dashboard / `ExtensionRunner` 保留为迁移参考。
- 入口：`browser_extension/manifest.json` -> Side Panel；Python 旧入口仅用于回归 `python -m boss_automation dashboard|configure|run|poll`
- M1 模块：`boss_automation.m1_screening`
- 产品主线：系统硬筛 -> AI 一次筛选 -> 只向通过者打招呼 -> 回复 -> 交换简历 -> 授权简历推送 -> 归档
- 当前验证：以 [[Session Log]] 最新条目的本轮最终验证为准；本轮离线合成端到端测试覆盖 Canvas 目标解析、`toBlob` 失败注入、background volatile segment session、真实 Side Panel DOM `.click()` 到 `<img>` 预览链路、Storage 禁写和旧 `captureVisibleTab` 未调用。未访问真实 BOSS 页面，未运行 Playwright/真实 AI/真实动作，真实 Chrome Canvas `toBlob` 仍为 `REAL_CANVAS_TOBLOB_RETEST_NOT_RUN`。
- 回归状态：用户提供的 `(21)` 脱敏 paired 复验 SHA-256 `a837999c0d78d8a51fc3cba4faee9a6ec1bdbec75ea4ff79b5bc8b97c84cdb1e`，`pair_status = PAIRED_EVIDENCE_READY`，`context = CONTEXT_CONTINUOUS`，`77 raw delta -> 5 hard excluded -> 72 mapped/projected -> 71 collapsed -> 1 root input -> accepted 1 / rejected 0`；字段 trace 为 `76 discovered -> 0 structural -> 0 classified -> 0 assigned`。当前权威计数保持 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`，真实 BOSS DOM selector 仍未冻结。
- 下一步：用户重新加载扩展，刷新 BOSS 页面一次，手动打开候选人详情，点击“开始 Canvas 简历采集”，采集当前简历画面，手动向下滚动后再采集 2-4 段，确认预览顺序、段数和状态正确；无需继续导出 DOM 报告，不进入 OCR/视觉 AI 或 M2-B。
- 最近更新：2026-08-15 M2-A.3 Canvas 像素直采离线实现

## 使用原则

1. 先更新事实，再做决策。
2. 决策记录结论、背景、替代方案和影响。
3. 任务写清完成条件与验证方式。
4. 不把历史信息当作当前运行证据。
