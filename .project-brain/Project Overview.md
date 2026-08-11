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

- 当前范围：M2-A.2 候选人列表 `COUNT_ONLY` 当前可见列表统一场景已闭合，首份真实 paired 诊断已证明点击前后 transport/continuity/delta 成功；当前进入列表 hard-negative、字段 trace 和成对状态持久化修复后的 paired 复验。推荐/最新统一为 `CURRENT_VISIBLE_CANDIDATE_LIST`，详情浮窗统一为 `CURRENT_VISIBLE_CANDIDATE_DETAIL`。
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

截至 2026-08-11，唯一权威工作区是 `D:\work\014`。M2-A.2 当前分支为 `codex/m2-a2-list-hard-negative-field-trace-state-persistence`。当前未执行真实 BOSS 操作、真实 AI 调用、真实点击、真实输入、真实滚动、真实打招呼、简历交换、简历下载或通知发送。最新脱敏证据仅记录安全摘要：真实 paired 诊断样本 `m2a2-20260811T0516265-f831f28b61bf` / `captured_at=2026-08-11T05:16:26.530Z` / SHA-256 `d50b8674c0cd25d7b5c673ca9152f0b82cb7fc069c82dffada18b3f099128592` 证明 paired 会话、连续性和 delta 均成功，但旧报告缺少 `105 -> 101 -> 40/36 -> 8` 闭合账本；详情浮窗正向样本 `m2a2-20260811T0134573-ad229dda3f96` / SHA-256 `12ec7e65777a4f1b41c6917ad82a5601819128811378afac6913fd366049fb29` 证明详情根可唯一观察；无合格根回归样本 SHA-256 `2d5c11e427354f8e8760fdb821aac0d0fe332a628f966abeb71c0ff83d978b71` 保证 field v3 不越过门禁。当前证据摘要保持 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`。本轮不把附件原文、真实 selector、候选人文字、页面正文或真实业务 ID 写入仓库。当前 COUNT_ONLY/详情校准代码层为 `m2a-readonly-scanner-v9`、`card-boundary-count-only-v2`、`dom_calibration_report.v5`、`dom_calibration_evidence.v4`，paired 收敛/账本版本为 `candidate-detail-overlay-region-convergence-v1` / `paired-overlay-candidate-ledger-v1`，Manifest 权限保持 `tabs`、`storage`、`sidePanel`。本轮完成标记为 `M2_A2_LIST_HARD_NEGATIVE_FIELD_TRACE_STATE_FIX_READY`，等待用户重新加载扩展后执行一次候选人详情浮窗点击前后成对复验；`REAL_BOSS_CANDIDATE_DETAIL_OVERLAY_PAIRED_MANUAL_RETEST = NOT_RUN`，`real_selector_frozen = false`，M2-B 仍未授权。

## 相关笔记

- [[Tasks]]
- [[Decisions]]
- [[Learnings]]
- [[Questions]]
- [[FROZEN]]
