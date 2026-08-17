# 014 - BOSS AI 初筛助手

本项目当前定位为 **BOSS 自动化单体 Chromium 扩展**。唯一正式用户入口是扩展 Side Panel；Python Dashboard、CDP、旧 popup、DOM 校准、截图、Canvas 和渲染源诊断均不再是最终用户运行前置条件。

## 当前产品路线

```text
候选人列表已加载卡片字段读取
-> 本地关键词预选
-> 匿名结构化简要资料 AI 初筛
-> RECOMMEND_CONTACT / NEEDS_REVIEW / CLEAR_MISMATCH
-> 人工确认
-> 后续经用户单独授权进入打招呼和申请简历
-> 获得完整简历
-> 简历解析
-> AI 完整评分
-> 飞书或企业微信通知/交付
```

当前阶段实现到 M2-A.5 离线闭环：读取 `#recommend-list` 中当前已经加载的全部有效候选人列表卡片，将字段保存在本次扩展会话 volatile memory 中；随后按用户配置的目标关键词做本地预选，仅把命中者的匿名 allowlist payload 交给 AI provider 边界。真实 AI、真实沟通、简历申请、完整简历解析、终筛评分和通知交付均未启用。

## M2-A.5 当前能力

- Manifest V3 Side Panel 初始化、设置保存、BOSS 标签页打开/复用。
- 用户点击“读取/追加当前已加载候选人”后，background 获取当前活动 BOSS tab，content script 调用 `list_card_reader.js`。
- `list_card_reader.js` 只使用已确认的 `#recommend-list` 根节点和 `#recommend-list li.card-item` 卡片边界读取当前 DOM 已加载的全部有效列表字段。
- 真实 Chrome 已确认列表发现、frame 路由和列表值流通过；M2-A.4 真实验收为首次读取 15 人、用户手动滚动后累计 45 人、追加和会话去重正常。
- 页面明确空列表时返回 `EMPTY_LIST`；否则 0 张不再视为成功：根节点缺失返回 `RECOMMEND_LIST_ROOT_NOT_FOUND`，根存在但无 `li.card-item` 返回 `RECOMMEND_LIST_CARD_NOT_FOUND`；只有明确空列表证据才返回 `EMPTY_LIST`。
- Side Panel 展示本次页面已加载、本次新增、本次更新、当前会话累计、每张卡片的会话编号、字段和缺失/截断/不确定状态；读取失败时保留同一 tab 已成功读取的候选人，并在列表上方展示阶段、原因和匿名诊断计数。
- Side Panel 新增“关键词与 AI 初筛”：岗位要求、目标关键词、保存配置、对匹配候选人执行 AI 初筛、命中/未命中/推荐/复核/不匹配/失败统计。
- `browser_extension/ai_prescreen.js` 新增匿名 AI 初筛边界：关键词拆分去重、allowlist payload、严格结果校验、单批最多 10 人、同一会话未变化输入复用已完成结果、失败 fail closed。
- 当前未配置真实 AI provider；生产链路显示 `AI_PROVIDER_NOT_CONFIGURED`，测试使用 deterministic fake provider，不联网。


## M2-A.4 已确认列表 selector

```text
CONFIRMED_LIST_ROOT = #recommend-list
CONFIRMED_CARD_BOUNDARY = li.card-item
GREETING_ANCHOR_DISCOVERY_REMOVED
LIST_CARD_FIELDS_READ_RELATIVE_TO_LI
REAL_CHROME_LIST_CARD_DISCOVERY = PASS
REAL_CHROME_FRAME_ROUTING = PASS
REAL_CHROME_LIST_VALUE_FLOW = PASS
```

读取器不再做全页“打招呼”文本锚点扫描、button/a/role/tabindex 多入口探测、祖先边界推断、评分选祖先或结构候选合并。所有字段只在当前 `li.card-item` 内相对读取；`.btn-greet` 仅作为卡片内控件存在性，不点击、不采集为候选人字段。
## 列表卡片字段范围

第一阶段只允许使用候选人列表卡片当前可见内容：

- 年龄、工作年限、学历
- 求职状态
- 期望城市、期望岗位、期望薪资
- 优势简介
- 技能标签
- 最近公司及岗位摘要
- 学校及专业摘要

期望城市和期望岗位来自当前卡片内 `.expect-wrap .content .join-text-wrap > span` 的前两个有效 `span`，忽略 `<i>` 分隔节点；期望薪资优先读取当前卡片内 `.salary-wrap`，无命中时仅接受当前卡片可见叶节点中的完整薪资格式或“面议”。活跃状态已退出本阶段生产 schema、Side Panel 和未来列表初筛输入。

字段状态固定为：

```text
PRESENT
MISSING
TRUNCATED_OR_PARTIAL
AMBIGUOUS
```

缺失、截断或语义不确定时，后续只能进入 `NEEDS_REVIEW`，不能直接淘汰。明确硬条件不符合时，才允许进入 `CLEAR_MISMATCH`。

## AI 初筛协议

- 输入 schema：`candidate_list_ai_prescreen_input.v1`。
- 输出 schema：`candidate_list_ai_prescreen_result.v1`。
- 关键词分隔支持英文逗号、中文逗号、英文/中文分号和换行；英文匹配不区分大小写，中文使用普通包含匹配；去空、去重。
- 关键词匹配字段仅限：`expected_position`、`expected_summary`、`advantage_summary`、`skill_tags`、`work_experience`、`education_experience`。
- AI 输入候选人字段仅限：`session_candidate_id`、年龄、工作年限、学历、求职状态、期望城市/岗位/薪资、期望摘要、优势简介、技能标签、工作/教育经历、命中关键词、缺失字段、截断字段。
- AI 输出 `decision` 只允许 `RECOMMEND_CONTACT`、`NEEDS_REVIEW`、`CLEAR_MISMATCH`；`confidence` 只允许 `HIGH`、`MEDIUM`、`LOW`；`evidence` 只能引用输入 payload 中已有的匿名字段内容或命中关键词。
- 未配置关键词、0 人命中、provider 未配置、provider 异常、非 JSON、schema 错误、非法枚举、缺失/重复/未知候选人结果、evidence 泄漏输入外信息均 fail closed，不会默认通过，也不会清空当前候选人列表。

## 隐私与数据生命周期

- 候选人字段值只允许存在于 `content response -> background volatile memory -> 当前 Side Panel`。
- 候选人字段值、AI payload 和 AI 结果不写入 `chrome.storage.local`、`chrome.storage.session`、`chrome.storage.sync`、SQLite、日志、JSON 报告、文件或网络。
- 岗位要求和目标关键词属于用户配置，按现有设置规范保存。
- 姓名仅作为本次 Side Panel 人工识别辅助字段，不进入 AI payload。
- `candidate_list_ai_prescreen_input.v1` 排除姓名、头像、原始平台 ID、页面 URL、Cookie、Token、Storage、selector、XPath、完整 HTML 和操作控件文本。
- 当前候选人使用会话级盐化匿名 key；原始平台 ID 不展示、不保存。没有平台标识时使用允许字段组合生成会话级 fingerprint hash，不用姓名单独做唯一键。

## 已废弃路线

以下路线正式标记为 `ABANDONED_BY_PRODUCT_DECISION`，不再作为生产、诊断或备用主入口：

- 候选人详情 DOM 字段读取
- paired-before / paired-after 详情校准
- `dom_structure_diagnostic.v1/v2`
- `render_source_probe`
- 详情 Canvas fillText/XHR 探针
- `captureVisibleTab` 图形截图
- 手动框选详情区域
- Canvas `toBlob` 分段采集
- OCR 详情识别
- 主页详情字段 Side Panel 展示
- 旧 popup / `screening_protocol.js`

Git 历史已经保留上述实验；当前生产目录不再保留 dormant fallback。

## 扩展文件职责

- `browser_extension/manifest.json`：MV3、Side Panel、最小权限和 BOSS host 权限。
- `browser_extension/list_card_reader.js`：当前已加载候选人列表卡片读取器。
- `browser_extension/content.js`：页面身份、readiness probe、列表卡片读取消息入口。
- `browser_extension/background.js`：设置、状态、BOSS tab、消息路由、候选人列表和 AI 初筛 volatile memory、有界日志。
- `browser_extension/ai_prescreen.js`：M2-A.5 本地关键词预选、匿名 AI payload、provider 边界和结果校验。
- `browser_extension/side_panel.html` / `side_panel.js` / `side_panel.css`：唯一正式控制台。
- `browser_extension/settings_schema.js`、`runtime_state.js`、`audit_log.js`、`tab_controller.js`、`message_protocol.js`、`screening_adapter.js`、`ui_text_zh_cn.js`：纯数据和安全边界模块。

## 权限边界

Manifest 权限应保持：

```text
tabs
storage
sidePanel
```

Host 权限应保持：

```text
https://*.zhipin.com/*
```

当前不允许 `activeTab`、`cookies`、`debugger`、`downloads`、`scripting`、`webRequest`、`alarms` 或 `<all_urls>`。

## 后续里程碑

- M2-A.4：列表卡片字段读取、Side Panel 展示、手动滚动后重复读取追加/去重、真实 Chrome loaded-card 验收；不执行 AI 或招聘动作，不自动滚动。
- M2-A.5：本地关键词预选 + 匿名 AI 初筛；真实 AI provider 尚未配置，真实 Chrome 复验待用户执行。
- M2-A.6：用户确认后的沟通前决策 UI、限额和审计准备；仍不自动发送。
- M2-B：经用户单独授权后，受控沟通与简历申请；必须保留限速、幂等、人工停止和风控处理。
- M3：完整简历获取与解析；不依赖主页 Canvas。
- M4：AI 完整评分、最终推荐等级和人工复核证据。
- M5：飞书或企业微信通知/交付、失败重试和审计。

## 验证

本项目以 `unittest` 为准：

```powershell
python -m unittest discover -s tests -v
python -m compileall boss_automation tests
node tests\node_extension_standalone_test.js
node tests\node_list_card_reader_test.js
Get-ChildItem browser_extension -Filter *.js | ForEach-Object { node --check $_.FullName }
git diff --check
git diff --cached --check
python -m boss_automation run --send
```

最后一条必须继续非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。

## 当前限制

- 未访问真实 BOSS 页面。
- 未调用真实 AI。
- 未点击候选人、未滚动、未输入、未刷新、未打开详情。
- 未打招呼、未申请或下载简历、未发送通知。
- `real_selector_frozen = false`
- `M2B_NOT_AUTHORIZED`
- `REAL_SEND_NOT_AUTHORIZED_M2B`
