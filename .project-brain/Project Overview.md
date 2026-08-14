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

- 当前范围：M2-A.2 候选人列表 `COUNT_ONLY` 当前可见列表统一场景已闭合，详情根算法已有两份真实合格观察样本，`(21)` 有效 paired 复验证明 paired/root/field trace 主链和 presence guard shadow 闭合；2da7f2e 真实 Chrome 字段验收发现“页面有字段但 Side Panel 全空”，当前离线修复生产字段读取调用链，新增 Side Panel “读取当前候选人详情”直接手动入口。字段值只允许存在于 content script、扩展消息响应、background volatile memory 和当前 Side Panel 展示链路，等待唯一一次真实 Chrome 字段显示复验。推荐/最新统一为 `CURRENT_VISIBLE_CANDIDATE_LIST`，详情浮窗统一为 `CURRENT_VISIBLE_CANDIDATE_DETAIL`。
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
- 外部服务：BOSS 直聘网页端；未来还需要 AI provider 和飞书或企业微信通知渠道，当前 M1-R/M2-A.2 测试只使用 Fake AI 或本地静态 Provider，不调用真实 AI
- 部署状态：未部署

## 证据边界

截至 2026-08-14，唯一权威工作区是 `D:\work\014`。M2-A.2 当前分支为 `codex/m2-a2-live-field-reader-call-chain-fix`。当前未执行真实 BOSS 操作、真实 AI 调用、真实点击、真实输入、真实滚动、真实打招呼、简历交换、简历下载或通知发送。最新已知真实证据仍是 `(21)` paired 复验安全摘要：`PAIRED_EVIDENCE_READY`、`CONTEXT_CONTINUOUS`、`77 raw delta -> 5 hard excluded -> 72 mapped/projected -> 71 collapsed -> 1 root input -> accepted 1 / rejected 0`，字段 trace 为 `76 discovered -> 0 structural -> 0 classified -> 0 assigned`；权威计数保持 `2 / 1 / 3 / 2 / 0`，`real_selector_frozen=false`。当前代码层停止继续扩展结构诊断，不新增 DOM 诊断版本、不新增原始文本调试区、不重采 `dom_structure_diagnostic.v1/v2`；`candidate_visible_fields.v1` 由 Side Panel 手动按钮直接触发，经 background 转发到当前活动 BOSS tab 的 content script，content script 调用现有最小语义字段读取器，结果只保留在 background volatile memory 供当前 Side Panel 展示。字段值不写入 `chrome.storage.local`、`chrome.storage.sync`、`chrome.storage.session`、SQLite、日志、脱敏报告、导出 JSON、项目文档、网络或 AI 请求；匿名 `candidate_visible_fields_pipeline.v2` 和 `candidate_visible_field_read_status.v1` 只作为计数/布尔/枚举状态使用。真实 Chrome 字段显示复验仍为 `REAL_CHROME_FIELD_RETEST_NOT_RUN`，M2-B 仍未授权。下一步仅允许用户重新加载扩展，手动打开一个当前可见候选人详情浮窗，点击一次“读取当前候选人详情”，不再要求导出新的结构诊断 JSON。

## 相关笔记

- [[Tasks]]
- [[Decisions]]
- [[Learnings]]
- [[Questions]]
- [[FROZEN]]
