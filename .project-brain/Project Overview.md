# Project Overview

## 身份

- 项目名称：014
- 项目路径：`D:\work\014`
- 创建日期：2026-08-05
- 项目类型：本地 Python 控制台 + SQLite 筛选缓存 + Manifest V3 浏览器扩展

## 产品定位

- 主要目标：在用户登录 BOSS 直聘后，先用系统硬条件和 AI 一次筛选判断候选人是否值得消耗打招呼次数；只对通过者进入沟通、交换简历、授权简历推送和归档流程。
- 目标用户：需要处理 BOSS 推荐牛人、候选人沟通和授权简历流转的招聘用户。
- 成功标准：硬条件不满足者不调用 AI、不打招呼；同一候选人同一岗位同一资料快照原则上只调用一次 AI；AI 通过后才打招呼；只有检测到回复和平台允许交换状态后申请简历；只获取候选人授权的简历；将候选人资料、AI 初筛结论和授权简历推送到已配置的飞书或企业微信接收方；遇到风控立即停止。

## 范围

- 当前范围：M1-R 已本地通过；M2-A.1 正在实现候选人列表页只读 DOM 校准采集、`dom_calibration_report.v1` 脱敏报告导出和 M1 dry-run 协议接入；尚未获得真实人工校准报告。
- 后续范围：M2-M5 分阶段实现通过者打招呼、回复识别、交换简历、授权简历获取、统一通知、审计和归档。
- 非目标：绕过验证码、风控、平台权限或登录流程；使用性别、民族等敏感属性作自动招聘判断；未授权获取或推送简历；配置远程仓库或部署服务。

## 新旧流程差异

- 旧流程：系统初筛后，用详情关键词匹配决定是否预览打招呼；旧 Playwright 路径包含真实打招呼、简历下载和后续消息能力。
- 新流程：系统硬筛后，先对交换简历前 BOSS 已展示信息做一次 AI 综合筛选，持久化结果；只有系统硬筛和 AI 都通过才可进入打招呼阶段。
- 获取完整简历后不再进行第二次 AI 评分；授权简历只进入通知和人工后续处理。

## 技术状态

- 技术栈：Python 3.8+、SQLite、标准库本地 HTTP 面板、Playwright（备用运行时）、Manifest V3 JavaScript 扩展
- 运行时：本地可视化控制台 + 普通 Chrome/Edge 当前 BOSS 标签页；另支持程序新开独立上下文或连接本机 CDP 浏览器中的唯一 BOSS 标签页
- 本地入口：`python -m boss_automation dashboard|configure|run|poll`
- M1 模块：`boss_automation.m1_screening`
- 测试命令：`python -m unittest discover -s tests -v`
- 构建命令：不需要；可用 `python -m pip install -e .` 安装本地包
- 外部服务：BOSS 直聘网页端；未来还需要 AI provider 和飞书或企业微信通知渠道，当前 M1-R 测试只使用 Fake AI 或本地静态 Provider，不调用真实 AI
- 部署状态：未部署

## 证据边界

截至 2026-08-07，唯一权威工作区是 `D:\work\014`。M2-A.1 起始基线为 `codex/m1-risk-remediation` / `8880db12acd47a258e28f6c77c799bba9e1e6e48`，当前分支为 `codex/m2a-boss-dom-calibration`。当前未执行真实 BOSS 操作、真实 AI 调用、真实点击、真实输入、真实滚动、真实打招呼、简历交换、简历下载或通知发送。真实 BOSS 页面可见字段、选择器、账号状态、真实发送、通知渠道和下载控件仍未在登录会话中验证；阶段状态为 `WAITING_FOR_MANUAL_CALIBRATION_EXPORT`。

## 相关笔记

- [[Tasks]]
- [[Decisions]]
- [[Learnings]]
- [[Questions]]
- [[FROZEN]]
