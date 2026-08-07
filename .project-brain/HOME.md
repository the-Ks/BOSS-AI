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

- 阶段：M1 本地实现完成；M1-R 正在封口真实发送总闸、Fake AI 模拟隔离、缓存键、AI_PENDING/AI_ERROR 恢复、三值硬筛、年龄冻结、AI 输入/输出契约、Dashboard API 和扩展 fail-closed。
- 当前边界：真实 BOSS、真实 AI、点击、输入、发送、交换简历、下载简历和通知推送仍全部未执行；Fake AI 不能进入生产 `READY_TO_GREET`。
- 技术栈：Python 3.8+ / SQLite / 标准库 HTTP 面板 / Manifest V3 扩展；Playwright/CDP 为备用路径。
- 入口：`python -m boss_automation dashboard|configure|run|poll`
- M1 模块：`boss_automation.m1_screening`
- 产品主线：系统硬筛 -> AI 一次筛选 -> 只向通过者打招呼 -> 回复 -> 交换简历 -> 授权简历推送 -> 归档
- 当前验证：2026-08-07 M1-R 当前实测 69 项 `unittest` 通过；新增覆盖真实发送总闸、CSRF/扩展握手、Fake AI 模拟隔离、缓存键变化、模型不一致、手工重试恢复、三值硬筛和年龄冻结。
- 回归状态：M1-R 本地测试当前通过；真实 BOSS DOM 字段、真实发送、回复/简历交换、通知和审计闭环仍为 `UNKNOWN`，不得用自动化测试通过替代生产可用结论。
- 最近更新：2026-08-07

## 使用原则

1. 先更新事实，再做决策。
2. 决策记录结论、背景、替代方案和影响。
3. 任务写清完成条件与验证方式。
4. 不把历史信息当作当前运行证据。
