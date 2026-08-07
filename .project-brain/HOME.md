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

- 阶段：产品主线切换完成，等待 M1 实施
- 技术栈：Python 3.8+ / 标准库 HTTP 面板 / Manifest V3 扩展；Playwright 为备用路径
- 入口：`python -m boss_automation dashboard|configure|run|poll`
- 可视化入口：`python -m boss_automation dashboard --config config.json`
- 产品主线：系统硬筛 -> AI 一次筛选 -> 只向通过者打招呼 -> 回复 -> 交换简历 -> 授权简历推送 -> 归档
- 测试/构建：2026-08-07 本轮实测 34 项 `unittest` 通过；`compileall`、3 个扩展 JS 语法检查、JSON 解析和 `git diff --check` 通过
- 回归状态：文档切换 `PASS`；AI、通知、授权简历推送和真实 BOSS 页面闭环仍为 `UNKNOWN`
- 最近更新：2026-08-07

## 使用原则

1. 先更新事实，再做决策。
2. 决策记录结论、背景、替代方案和影响。
3. 任务写清完成条件与验证方式。
4. 不把历史信息当作当前运行证据。
