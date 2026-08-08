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

- 阶段：M2-A.2 第一轮已实现真实 DOM selector 证据增强与多样本校准框架；Side Panel 是正式入口，旧 Python 面板只作为迁移参考和回归证据。
- 阶段状态：`M2_A2_EVIDENCE_COLLECTION_READY` + `WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS`；当前证据状态仍为 `CALIBRATION_EVIDENCE_INSUFFICIENT`。
- 显示层状态：`ZH_CN_DISPLAY_LAYER_READY`；正常 Side Panel 使用中文状态说明，内部英文枚举和技术原值只在默认收起的“查看技术详情”中展示。
- 当前边界：真实 BOSS 自动化、真实 AI、点击、输入、滚动、发送、交换简历、下载简历和通知推送仍全部未执行；Fake AI 不能进入生产 `READY_TO_GREET`。
- 技术栈：Manifest V3 扩展 + 纯数据模块 + 只读校准；Python 3.8+ / SQLite / Dashboard / `ExtensionRunner` 保留为迁移参考。
- 入口：`browser_extension/manifest.json` -> Side Panel；Python 旧入口仅用于回归 `python -m boss_automation dashboard|configure|run|poll`
- M1 模块：`boss_automation.m1_screening`
- 产品主线：系统硬筛 -> AI 一次筛选 -> 只向通过者打招呼 -> 回复 -> 交换简历 -> 授权简历推送 -> 归档
- 当前验证：2026-08-08 M2-A.2 中文显示层已通过 80 项 `unittest`；`compileall`、全部扩展 JS `node --check`、Node 契约测试、JSON 解析、Manifest 权限审计、生产扩展 loopback 扫描、源码敏感形状扫描、UTF-8/frontmatter/wikilink、`git diff --check` 和 `REAL_SEND_NOT_AUTHORIZED_M2B` 回归均通过。
- 回归状态：真实 BOSS DOM selector 仍未冻结；用户指令中给出首份真实脱敏报告摘要，但当前会话未收到可读取的独立 JSON 原件，未能本机复验文件大小和 SHA-256；不得用匿名 fixture 或自动化测试通过替代真实页面多样本校准结论。
- 最近更新：2026-08-08

## 使用原则

1. 先更新事实，再做决策。
2. 决策记录结论、背景、替代方案和影响。
3. 任务写清完成条件与验证方式。
4. 不把历史信息当作当前运行证据。
