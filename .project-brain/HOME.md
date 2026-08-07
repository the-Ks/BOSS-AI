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

- 阶段：M2-A.1R 已实现单体扩展架构纠偏；Side Panel 是正式入口，旧 Python 面板只作为迁移参考和回归证据。
- 阶段状态：`STANDALONE_EXTENSION_ARCHITECTURE_READY` + `WAITING_FOR_MANUAL_CALIBRATION_EXPORT`。
- 当前边界：真实 BOSS 自动化、真实 AI、点击、输入、滚动、发送、交换简历、下载简历和通知推送仍全部未执行；Fake AI 不能进入生产 `READY_TO_GREET`。
- 技术栈：Manifest V3 扩展 + 纯数据模块 + 只读校准；Python 3.8+ / SQLite / Dashboard / `ExtensionRunner` 保留为迁移参考。
- 入口：`browser_extension/manifest.json` -> Side Panel；Python 旧入口仅用于回归 `python -m boss_automation dashboard|configure|run|poll`
- M1 模块：`boss_automation.m1_screening`
- 产品主线：系统硬筛 -> AI 一次筛选 -> 只向通过者打招呼 -> 回复 -> 交换简历 -> 授权简历推送 -> 归档
- 当前验证：2026-08-07 M2-A.1R 已通过 78 项 `unittest`；`compileall`、全部扩展 JS `node --check`、Node 契约测试、JSON 解析、匿名 fixture 隐私扫描、UTF-8/frontmatter/wikilink、敏感信息形状扫描、`git diff --check` 和 `REAL_SEND_NOT_AUTHORIZED_M2B` 总闸回归均通过。
- 回归状态：真实 BOSS DOM selector 仍未冻结；当前阶段为 `WAITING_FOR_MANUAL_CALIBRATION_EXPORT`，不得用匿名 fixture 或自动化测试通过替代真实页面校准结论。
- 最近更新：2026-08-07

## 使用原则

1. 先更新事实，再做决策。
2. 决策记录结论、背景、替代方案和影响。
3. 任务写清完成条件与验证方式。
4. 不把历史信息当作当前运行证据。
