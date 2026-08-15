# Tasks

## 当前任务

### M2-A.4：列表卡片字段读取

- 状态：`LIST_FIELD_NORMALIZATION_READY_OFFLINE`
- 日期：2026-08-15
- 完成条件：Side Panel 提供“读取当前候选人列表”；content script 调用 `list_card_reader.js`；读取器只通过 `#recommend-list` 和 `li.card-item` 发现卡片；background 只在 volatile memory 保存本次列表；Side Panel 渲染可见字段、缺失/截断/不确定状态和“尚未执行初筛”；不写候选人字段到 Storage、日志、报告、文件、网络或 AI 请求。
- 当前证据：真实 Chrome 已确认列表发现、frame 路由和列表值流通过，实测 `RESULT_READY` 且 `visible_candidate_count = 5`。`node_list_card_reader_test.js` 覆盖 `#recommend-list` 下 5 张 `li.card-item`、确认字段相对读取、明确空列表、root 缺失、root 存在但无 card、部分可见卡片、隐藏卡片、base-info 缺失、期望城市/岗位按 `.join-text-wrap > span` 拆分、薪资 `.salary-wrap` 与严格叶节点兜底、“面议”、活跃状态枚举、多个标签、多个工作/教育经历、同名不同候选人不合并、姓名/原始平台 ID 不进入未来 AI payload 和可见性全拒绝。`node_extension_standalone_test.js` 覆盖 Manifest 权限、旧协议删除、background volatile list read、schema fail closed、并发读取、Side Panel DOM click 成功/失败/空列表链路和 content 失败原因透传。
- 安全边界：不访问真实 BOSS 页面、不点击候选人、不打开详情、不滚动、不输入、不刷新、不导航、不打招呼、不申请或下载简历、不调用真实 AI。
- 下一步：用户重新加载扩展，在 BOSS 推荐列表页点击“读取当前候选人列表”，核对前五张的期望城市、期望岗位、期望薪资和活跃状态，并确认缺失字段数量下降。

### M2-A.5：硬条件过滤

- 状态：`PLANNED`
- 日期：2026-08-15
- 完成条件：配置化地点、学历、工作年限、期望岗位、薪资等硬条件；明确不符合才输出 `CLEAR_MISMATCH`；字段缺失、截断或不确定输出 `NEEDS_REVIEW`；不得使用敏感属性作自动招聘判断。
- 依赖：M2-A.4 真实 Chrome 列表字段验收。

### M2-A.6：AI 列表初筛

- 状态：`PLANNED`
- 日期：2026-08-15
- 完成条件：使用匿名 `candidate_list_prescreen_input.v1`；输出 `RECOMMEND_CONTACT / NEEDS_REVIEW / CLEAR_MISMATCH`；列表 AI 结论不是完整简历终筛；真实 Provider 配置缺失时不得联网。
- 依赖：M2-A.5 硬筛策略。

### M2-B：受控沟通与简历申请

- 状态：`NOT_AUTHORIZED`
- 日期：2026-08-15
- 完成条件：只有用户再次明确授权后才能实现真实打招呼、请求或交换简历、限速、幂等、人工停止和风控处理。
- 当前总闸：`REAL_SEND_NOT_AUTHORIZED_M2B`

### M3：完整简历获取与解析

- 状态：`PLANNED`
- 日期：2026-08-15
- 完成条件：处理用户授权获得的 PDF/附件；不依赖主页详情 Canvas；解析完整履历、项目经历和教育经历。

### M4：AI 完整评分

- 状态：`PLANNED`
- 日期：2026-08-15
- 完成条件：基于完整简历做最终评分、推荐等级、证据和人工复核。

### M5：飞书或企业微信交付

- 状态：`PLANNED`
- 日期：2026-08-15
- 完成条件：交付推荐候选人、简历和最终评分；包含失败重试和审计。

## 已退出当前任务列表

详情 DOM 字段读取、paired 校准、`dom_structure_diagnostic.v1/v2`、render source probe、图形截图、Canvas 分段采集、OCR 和旧 popup 已移动到 [[FROZEN]]，不再作为当前任务推进。
