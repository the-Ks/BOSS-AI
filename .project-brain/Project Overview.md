# Project Overview

## 身份

- 项目名称：014
- 项目路径：`C:\Users\25308\Documents\014`
- 创建日期：2026-08-05
- 项目类型：`UNKNOWN`

## 目标

- 主要目标：在用户登录 BOSS 直聘后，根据详情弹窗中的工作关键词进行候选人匹配和分阶段沟通。
- 目标用户：需要处理 BOSS 推荐牛人和简历交换流程的招聘用户。
- 成功标准：只对详情关键词命中的候选人打招呼；只有检测到对方回复后申请简历；只有平台显示同意/可下载状态后下载简历并发送后续消息；遇到风控立即停止。

## 范围

- 当前范围：配置向导、详情弹窗关键词匹配、打招呼、回复后申请简历、同意后下载、后续消息、状态持久化和风控停止。
- 非目标：绕过验证码、风控、平台权限或登录流程；使用年龄、性别、民族等敏感属性作自动招聘判断；配置远程仓库或部署服务。

## 技术状态

- 技术栈：Python 3.8+、标准库本地 HTTP 面板、Playwright（运行时依赖）
- 运行时：本地可视化控制台 + 可见 Chromium + 用户手动登录后的 Playwright 持久化上下文
- 本地入口：`python -m boss_automation dashboard|configure|run|poll`
- 测试命令：`python -m unittest discover -s tests -v`（当前环境使用 `D:\playwright-learning\python\venv\Scripts\python.exe`）
- 构建命令：不需要；可用 `python -m pip install -e .` 安装本地包
- 外部服务：BOSS 直聘网页端；当前未进行真实账号和页面操作验证
- 部署状态：未部署

## 证据边界

截至 2026-08-05，本项目目录初始化前为空，当前目录及上级目录不存在 Git 仓库。当前代码已通过离线单元测试，但 BOSS 真实页面选择器、账号状态和下载控件尚未在登录会话中验证；首次真实运行应保持演练模式。

## 相关笔记

- [[Tasks]]
- [[Decisions]]
- [[Learnings]]
- [[Questions]]
