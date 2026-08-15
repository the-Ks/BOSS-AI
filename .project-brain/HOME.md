# 014 项目第二大脑

> 项目知识入口。先看这里，再进入具体笔记。

## 项目地图

- [[Project Overview]]：目标、范围、技术栈和当前状态
- [[CURRENT]]：当前权威状态、基线和验证结果
- [[Tasks]]：当前任务、下一步和完成条件
- [[Decisions]]：重要取舍及其理由
- [[FROZEN]]：已退出主流程的旧路线
- [[Learnings]]：验证过的发现、经验和可复用方法
- [[Questions]]：尚未解决的疑问、风险和待确认事项
- [[Session Log]]：工作会话与验证证据索引

## 当前快照

- 阶段：M2-A.4 列表卡片字段归一化离线实现。
- 当前权威路线：候选人列表卡片可见字段读取 -> 硬条件过滤 -> AI 初筛 -> 推荐沟通 / 待确认 / 明确不匹配 -> 用户单独授权后沟通和申请简历 -> 完整简历解析 -> AI 完整评分 -> 飞书或企业微信通知/交付。
- 当前实现：`browser_extension/list_card_reader.js` 只通过 `#recommend-list` 和其下 `li.card-item` 读取当前可见列表卡片；`content.js` 只提供页面身份、readiness probe 和列表读取入口；`background.js` 只在 volatile memory 保存本次候选人列表；Side Panel 展示列表卡片摘要；期望城市/岗位、期望薪资和活跃状态已按真实列表结构离线归一化。
- 已废弃：详情 DOM 字段读取、paired 详情校准、`dom_structure_diagnostic.v1/v2`、render source probe、图形截图、手动框选、Canvas 分段采集、OCR 和旧 popup 均标记为 `ABANDONED_BY_PRODUCT_DECISION`，生产代码已删除。
- 权限：Manifest 保持 `tabs`、`storage`、`sidePanel`；host 权限保持 `https://*.zhipin.com/*`；不再声明 `activeTab`。
- 数据生命周期：候选人字段值只允许存在于 content response、background volatile memory 和当前 Side Panel；不写 Storage、日志、报告、文件、网络或 AI 请求。
- 当前限制：硬筛、AI 初筛、真实沟通、简历申请、完整简历解析、终筛评分和通知交付尚未实现或授权。
- 安全边界：本轮未访问真实 BOSS 页面，未调用真实 AI，未点击候选人，未滚动，未打招呼，未申请或下载简历，未 push，未创建 remote。
- 当前状态标记：`REAL_CHROME_LIST_CARD_DISCOVERY_PASS`、`REAL_CHROME_FRAME_ROUTING_PASS`、`EXPECTATION_CITY_POSITION_NORMALIZED_OFFLINE`、`EXPECTED_SALARY_NORMALIZED_OFFLINE`、`ACTIVITY_STATUS_NORMALIZED_OFFLINE`、`REAL_CHROME_FIELD_NORMALIZATION_RETEST_NOT_RUN`、`LIST_CARD_VALUES_VOLATILE_ONLY`、`AI_PRESCREEN_NOT_RUN`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。
- 最近更新：2026-08-15 产品路线正式重置为列表卡片初筛。

## 使用原则

1. 当前事实写入 [[CURRENT]] 和 [[Project Overview]]。
2. 产品取舍写入 [[Decisions]]。
3. 有效任务写入 [[Tasks]]。
4. 退出主流程的旧路线写入 [[FROZEN]]。
5. 历史日志不冒充当前状态。
