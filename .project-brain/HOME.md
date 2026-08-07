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

- 阶段：M1 本地实现完成；候选人可见资料标准化、硬筛、AI 一次筛选、SQLite 缓存、`ExtensionRunner` 接入和 `READY_TO_GREET` 状态已实现。
- 当前边界：M1 停在 `READY_TO_GREET`；本轮未操作真实 BOSS 页面、未发送真实打招呼、未交换或下载简历、未调用真实 AI、未接通知渠道。
- 技术栈：Python 3.8+ / SQLite / 标准库 HTTP 面板 / Manifest V3 扩展；Playwright/CDP 为备用路径。
- 入口：`python -m boss_automation dashboard|configure|run|poll`
- M1 模块：`boss_automation.m1_screening`
- 产品主线：系统硬筛 -> AI 一次筛选 -> 只向通过者打招呼 -> 回复 -> 交换简历 -> 授权简历推送 -> 归档
- 当前验证：2026-08-07 本轮实测 58 项 `unittest` 通过；其中旧流程 34 项继续通过，M1 本轮纳入/新增 24 项通过（筛选服务、配置解析和 runner 接入）。
- 回归状态：M1 本地闭环 `PASS`；真实 BOSS DOM 字段、真实发送、回复/简历交换、通知和审计闭环仍为 `UNKNOWN`。
- 最近更新：2026-08-07

## 使用原则

1. 先更新事实，再做决策。
2. 决策记录结论、背景、替代方案和影响。
3. 任务写清完成条件与验证方式。
4. 不把历史信息当作当前运行证据。
