# 014 - BOSS AI 初筛助手

本项目当前定位为 **BOSS 自动化单体 Chromium 扩展**。唯一正式用户入口是扩展 Side Panel；Python Dashboard、CDP、旧 popup、DOM 校准、截图、Canvas 和渲染源诊断均不再是最终用户运行前置条件。

## 当前产品路线

```text
候选人列表已加载卡片字段读取
-> 硬条件过滤
-> AI 初筛
-> 推荐沟通 / 待确认 / 明确不匹配
-> 后续经用户单独授权进入打招呼和申请简历
-> 获得完整简历
-> 简历解析
-> AI 完整评分
-> 飞书或企业微信通知/交付
```

当前阶段只实现第一步的生产基础：读取 `#recommend-list` 中当前已经加载的全部有效候选人列表卡片，并把字段保存在本次扩展会话的 volatile memory 中。硬筛、AI 初筛、真实沟通、简历申请、完整简历解析、终筛评分和通知交付均未在本轮启用。

## M2-A.4 当前能力

- Manifest V3 Side Panel 初始化、设置保存、BOSS 标签页打开/复用。
- 用户点击“读取/追加当前已加载候选人”后，background 获取当前活动 BOSS tab，content script 调用 `list_card_reader.js`。
- `list_card_reader.js` 只使用已确认的 `#recommend-list` 根节点和 `#recommend-list li.card-item` 卡片边界读取当前 DOM 已加载的全部有效列表字段。
- 真实 Chrome 已确认列表发现、frame 路由和列表值流通过；旧单次 5 张来自 viewport 限制。本轮改为 loaded v2：离线读取全部已加载 `li.card-item`，支持用户手动滚动后重复点击追加和去重，真实 Chrome loaded-card 复验尚未运行。
- 页面明确空列表时返回 `EMPTY_LIST`；否则 0 张不再视为成功：根节点缺失返回 `RECOMMEND_LIST_ROOT_NOT_FOUND`，根存在但无 `li.card-item` 返回 `RECOMMEND_LIST_CARD_NOT_FOUND`；只有明确空列表证据才返回 `EMPTY_LIST`。
- Side Panel 展示本次页面已加载、本次新增、本次更新、当前会话累计、每张卡片的会话编号、字段和缺失/截断/不确定状态；读取失败时保留同一 tab 已成功读取的候选人，并在列表上方展示阶段、原因和匿名诊断计数。
- “开始 AI 初筛”保持 disabled；`START_AUTO_SCREENING` fail closed，原因是 `AI_PRESCREEN_NOT_RUN`。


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

## 隐私与数据生命周期

- 候选人字段值只允许存在于 `content response -> background volatile memory -> 当前 Side Panel`。
- 候选人字段值不写入 `chrome.storage.local`、`chrome.storage.session`、`chrome.storage.sync`、SQLite、日志、JSON 报告、文件、网络或 AI 请求。
- 姓名仅作为本次 Side Panel 人工识别辅助字段，不进入未来 AI payload。
- 未来 `candidate_list_prescreen_input.v1` 排除姓名、头像、原始平台 ID、页面 URL、Cookie、Token、Storage 和操作控件文本。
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
- `browser_extension/background.js`：设置、状态、BOSS tab、消息路由、候选人列表 volatile memory 和有界日志。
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
- M2-A.5：硬条件过滤；明确不符合才淘汰，缺失/截断进入待确认。
- M2-A.6：AI 列表初筛；匿名 payload，输出 `RECOMMEND_CONTACT / NEEDS_REVIEW / CLEAR_MISMATCH`。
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
