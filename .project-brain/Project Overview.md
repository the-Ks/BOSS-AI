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

- 当前范围：M2-A.2 候选人列表 `COUNT_ONLY` 当前可见列表统一场景已闭合，详情根算法已有两份真实合格观察样本，`(21)` 有效 paired 复验证明 paired/root/field trace 主链和 presence guard shadow 闭合；当前已离线修复候选人详情可见字段嵌套 section 标题识别、互不跨越边界构建、候选归区、真实 DOM 候选生成、字段分类、session 缓存、pipeline 计数和 Side Panel 展示链路，等待唯一一次真实 Chrome 验收。推荐/最新统一为 `CURRENT_VISIBLE_CANDIDATE_LIST`，详情浮窗统一为 `CURRENT_VISIBLE_CANDIDATE_DETAIL`。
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

截至 2026-08-13，唯一权威工作区是 `D:\work\014`。M2-A.2 当前分支为 `codex/m2-a2-one-time-redacted-dom-structure-diagnostic`。当前未执行真实 BOSS 操作、真实 AI 调用、真实点击、真实输入、真实滚动、真实打招呼、简历交换、简历下载或通知发送。最新脱敏证据仅记录安全摘要：`(21)` paired 复验 SHA-256 `a837999c0d78d8a51fc3cba4faee9a6ec1bdbec75ea4ff79b5bc8b97c84cdb1e` 证明 `PAIRED_EVIDENCE_READY`、`CONTEXT_CONTINUOUS`、`77 raw delta -> 5 hard excluded -> 72 mapped/projected -> 71 collapsed -> 1 root input -> accepted 1 / rejected 0`，且 presence guard shadow 闭合；字段 trace 为 `76 discovered -> 0 structural -> 0 classified -> 0 assigned`。当前证据摘要保持 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`。本轮修复 `candidate_visible_fields.v1` 会话级产品字段链的 HEADER 身份区、操作控件前置排除、同行摘要逐 token 解析和正式 parser 账本统一：无 label 的姓名、显式年龄、学历、工作年限和求职状态只能来自唯一 `HEADER_IDENTITY_ZONE`；操作控件、交互祖先和固定操作语义只进入匿名拒绝计数，不进入候选字段。`candidate_visible_fields_pipeline.v2` 只记录身份区、排除、候选、拒绝、提取/发送/接收/保存/返回/渲染守恒计数；字段值不进入脱敏报告，selector 和 DOM 不导出。本轮不把附件原文、真实 selector、候选人文字、页面正文或真实业务 ID 写入仓库。当前 COUNT_ONLY/详情校准代码层仍为 `m2a-readonly-scanner-v9`、`card-boundary-count-only-v2`、`dom_calibration_report.v5`、`dom_calibration_evidence.v4`；诊断版本保留 `candidate-detail-structural-detector-trace-v2`、`candidate-detail-layout-shadow-detector-v1` 与 `document-discovery-presence-guard-shadow-v1`。Manifest 权限保持 `tabs`、`storage`、`sidePanel`。当前新增一次性 `dom_structure_diagnostic.v1` 脱敏 DOM 结构诊断出口，成功导出后只保存 consumed 布尔值；导出内容仅限匿名结构、枚举和加盐短 class hash，不包含原始文本、真实 class/id、selector、DOM path、坐标、HTML、Cookie、Token、Storage 或字段值。下一步仅允许用户重新加载扩展、手动打开一个候选人详情浮窗并点击一次“导出一次脱敏结构样本”；成功后仍只进入人工复核，不冻结 selector、不进入 M2-B。`REAL_SAMPLE_NOT_EXPORTED`，`REAL_CHROME_RETEST_NOT_RUN`，`real_selector_frozen = false`，M2-B 仍未授权。

## 相关笔记

- [[Tasks]]
- [[Decisions]]
- [[Learnings]]
- [[Questions]]
- [[FROZEN]]
