# Project Overview

## 身份

- 项目名称：014
- 项目路径：`D:\work\014`
- 创建日期：2026-08-05
- 项目类型：Manifest V3 单体 Chromium 扩展 + Python 迁移参考 + SQLite 筛选缓存

## 产品定位

- 主要目标：在用户登录 BOSS 直聘后，先用系统硬条件和 AI 一次筛选判断候选人是否值得消耗打招呼次数；正式交付是单体浏览器扩展 Side Panel，旧 Python 面板仅作迁移参考。
- 目标用户：需要处理 BOSS 推荐牛人、候选人沟通和授权简历流转的招聘用户。
- 成功标准：硬条件不满足者不调用 AI、不打招呼；同一候选人同一岗位同一资料快照原则上只调用一次 AI；AI 通过后才打招呼；只有检测到回复和平台允许交换状态后申请简历；只获取候选人授权的简历；将候选人资料、AI 初筛结论和授权简历推送到已配置的飞书或企业微信接收方；遇到风控立即停止。

## 范围

- 当前范围：M2-A.3 无截图渲染源验证。候选人列表 DOM 简介读取与硬筛输入保留；候选人详情正文 DOM 文本生产读取路线退出主线，当前优先用一次性、只读、会话级 render source probe 判断详情文字是否可从同源 Fetch/XHR 结构化响应或 Canvas 2D 绘制文字匿名归约得到。图形详情截图采集保留为备用路线；推荐/最新统一为 `CURRENT_VISIBLE_CANDIDATE_LIST`，详情浮窗统一为 `CURRENT_VISIBLE_CANDIDATE_DETAIL`；真实 selector 仍不冻结。
- 后续范围：M2-M5 分阶段实现通过者打招呼、回复识别、交换简历、授权简历获取、统一通知、审计和归档。
- 非目标：绕过验证码、风控、平台权限或登录流程；使用性别、民族等敏感属性作自动招聘判断；未授权获取或推送简历；配置远程仓库或部署服务。

## 新旧流程差异

- 旧流程：系统初筛后，用详情关键词匹配决定是否预览打招呼；旧 Playwright 路径包含真实打招呼、简历下载和后续消息能力。
- 新流程：系统硬筛后，先对交换简历前 BOSS 已展示信息做一次 AI 综合筛选，持久化结果；只有系统硬筛和 AI 都通过才可进入打招呼阶段。
- 获取完整简历后不再进行第二次 AI 评分；授权简历只进入通知和人工后续处理。

## 技术状态

- 技术栈：Manifest V3 JavaScript 扩展、Side Panel、纯数据模块、SQLite、Python 3.8+ 迁移参考、Playwright（备用运行时）
- 运行时：单体浏览器扩展 + 当前 BOSS 标签页；Python Dashboard 与本地面板仅作迁移参考
- 正式入口：扩展图标 -> Side Panel
- 旧入口：`python -m boss_automation dashboard|configure|run|poll`
- M1 模块：`boss_automation.m1_screening`
- 测试命令：`python -m unittest discover -s tests -v`
- 构建命令：不需要；可用 `python -m pip install -e .` 安装本地包
- 外部服务：BOSS 直聘网页端；未来还需要 OCR 或视觉 AI 路线选择、AI provider 和飞书或企业微信通知渠道，当前 M1-R/M2-A.3 测试只使用 Fake AI、本地静态 Provider、合成截图 mock 和合成 render source probe，不访问真实 BOSS、不调用真实 OCR/视觉 AI/真实 AI
- 部署状态：未部署

## 证据边界

截至 2026-08-15，唯一权威工作区是 `D:\work\014`。M2-A.3 当前分支为 `codex/m2-a3-one-shot-render-source-probe`。当前未执行真实 BOSS 操作、真实 render source probe、真实页面截图、真实 OCR、真实视觉 AI、真实 AI 调用、真实点击、真实输入、真实滚动、真实打招呼、简历交换、简历下载或通知发送。最新已知真实证据仍是 `(21)` paired 复验安全摘要，权威计数保持 `2 / 1 / 3 / 2 / 0`，`real_selector_frozen=false`。当前代码层明确 `DETAIL_DOM_TEXT_ROUTE_ABANDONED`、`LIST_DOM_SUMMARY_ROUTE_RETAINED`：详情正文生产路线先验证无截图文字源；MAIN world 探针默认休眠，只在用户开始 probe 后匿名观察同源 Fetch/XHR 和 Canvas 2D 文字绘制，isolated bridge 和 background 只接收匿名计数、布尔和固定枚举。response body、Canvas 原文、URL/query/header/body、Cookie、Token、Authorization、Storage、HTML、selector、class/id、字段值和候选人信息不写入 `chrome.storage.*`、SQLite、日志、脱敏报告、导出 JSON、项目文档、网络或 AI 请求。`ONE_TIME_RENDER_SOURCE_PROBE_READY_OFFLINE` 已离线验证，真实 Chrome probe 仍为 `REAL_RENDER_SOURCE_PROBE_NOT_RUN`，OCR/视觉 AI 未实现，M2-B 仍未授权。下一步仅允许用户重新加载扩展，刷新 BOSS 页面一次，保持详情关闭，在 Side Panel 开始一次无截图验证，手动打开一名候选人详情后结束验证并返回匿名结论。

## 相关笔记

- [[Tasks]]
- [[Decisions]]
- [[Learnings]]
- [[Questions]]
- [[FROZEN]]
