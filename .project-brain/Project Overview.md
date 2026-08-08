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

- 当前范围：M2-A.2 候选人列表 `COUNT_ONLY` 卡片边界修复已完成本地实现；`dom_calibration_report.v1/v2/v3/v4` 作为兼容输入边界保留，错误 scanner-v3 边界样本继续隔离，上一代 v4 祖先算法样本保留但不参与 COUNT_ONLY 计数，新导出为显式 `dom_calibration_report.v5`。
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

截至 2026-08-08，唯一权威工作区是 `D:\work\014`。M2-A.2 当前分支为 `codex/m2-a2-count-only-list-item-boundary-fix`。当前未执行真实 BOSS 操作、真实 AI 调用、真实点击、真实输入、真实滚动、真实打招呼、简历交换、简历下载或通知发送。最近一份真实 scanner-v3 报告已确认旧算法把内部 `span.tag-item` 和 `div.timeline-item` 叶节点误判为候选人卡片；该样本不再是有效样本不足问题，而是卡片边界无效问题。当前 COUNT_ONLY 修复方向：候选人列表页只识别卡片实例、可信可见数量和每卡 `0/1` 可见打招呼控件，固定 `field_evidence_status = NOT_REQUIRED_FOR_CANDIDATE_LIST`，不提取姓名、年龄、学历、技能、薪资、活跃时间、候选人 ID 或岗位 ID。扫描器通过可见打招呼控件锚点、同 frame 祖先回溯、粗粒度结构相似度、重复复合结构和直属列表项优先规则选择可见复合列表项卡片祖先；页面、菜单、列表总容器、详情总容器、内部标签、时间线节点、包含多个打招呼控件的祖先容器和 page-scoped 证据必须拒绝；多 frame 有效候选冲突时返回 `UNKNOWN`。旧 scanner-v3 样本保留并标记 `INVALIDATED_BY_CARD_BOUNDARY_ALGORITHM_UPDATE`，旧 v4 祖先算法样本保留并标记 `PREVIOUS_ANCESTOR_ALGORITHM_NOT_COUNTED`，上一轮 v5/v1 COUNT_ONLY 样本也保留但不参与当前 v6/v2 置信度或样本计数。Manifest 权限保持 `tabs`、`storage`、`sidePanel`。阶段状态为 `M2_A2_COUNT_ONLY_LIST_ITEM_BOUNDARY_FIX_READY` + `WAITING_FOR_FIRST_POST_FIX_COUNT_ONLY_MANUAL_CALIBRATION_EXPORT`，`valid_count_only_sample_count = 0`，真实 selector 仍未冻结。

## 相关笔记

- [[Tasks]]
- [[Decisions]]
- [[Learnings]]
- [[Questions]]
- [[FROZEN]]
