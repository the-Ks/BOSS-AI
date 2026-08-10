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

- 阶段：M2-A.2 候选人列表 `COUNT_ONLY` 推荐/最新激活场景标签分类修复；Side Panel 是正式入口，旧 Python 面板只作为迁移参考和回归证据。
- 阶段状态：本轮修复完成标记为 `M2_A2_ACTIVE_SCENE_TAB_CLASSIFIER_FIX_READY`；代码层 scanner/schema/algorithm 仍为 `m2a-readonly-scanner-v6`、`dom_calibration_report.v5`、`dom_calibration_evidence.v4`、`card-boundary-count-only-v2`；当前证据状态仍为 `CALIBRATION_EVIDENCE_INSUFFICIENT`。
- 显示层状态：正常 Side Panel 使用中文说明 `COUNT_ONLY` 列表提取模式、列表页详情字段无需提取、可信可见卡片数和有效 COUNT_ONLY 样本数；不保存岗位名、候选人详情字段或页面正文。
- 当前边界：真实 BOSS 自动化、真实 AI、点击、输入、滚动、发送、交换简历、下载简历和通知推送仍全部未执行；Fake AI 不能进入生产 `READY_TO_GREET`。
- 技术栈：Manifest V3 扩展 + 纯数据模块 + 只读校准；Python 3.8+ / SQLite / Dashboard / `ExtensionRunner` 保留为迁移参考。
- 入口：`browser_extension/manifest.json` -> Side Panel；Python 旧入口仅用于回归 `python -m boss_automation dashboard|configure|run|poll`
- M1 模块：`boss_automation.m1_screening`
- 产品主线：系统硬筛 -> AI 一次筛选 -> 只向通过者打招呼 -> 回复 -> 交换简历 -> 授权简历推送 -> 归档
- 当前验证：2026-08-10 M2-A.2 激活场景标签分类修复实测 80 项 `unittest` 通过；`compileall`、14 个扩展 JS `node --check`、Node 校准/扩展契约测试、2 个 JSON 解析、Manifest 权限审计、生产扩展 loopback 扫描、只读 content/scanner 动作扫描、源码敏感形状扫描、Markdown UTF-8/BOM/wikilink、`git diff --check` 和 `REAL_SEND_NOT_AUTHORIZED_M2B` 总闸回归均通过。
- 回归状态：用户提供的新脱敏附件中，推荐样本已计数，最新样本因旧分类器把“页面存在推荐 token”误当作“推荐 tab 激活”而未计数；本轮未访问真实 BOSS 页面、未生成新样本。真实 BOSS DOM selector 仍未冻结，`valid_count_only_sample_count = 1`，`counted_manual_scenes = [CURRENT_JOB_RECOMMENDED]`。
- 最近更新：2026-08-10 M2-A.2 active scene tab classifier fix

## 使用原则

1. 先更新事实，再做决策。
2. 决策记录结论、背景、替代方案和影响。
3. 任务写清完成条件与验证方式。
4. 不把历史信息当作当前运行证据。
