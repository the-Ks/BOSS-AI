# BOSS AI 筛选助手扩展

这是一个 Manifest V3 单体 Chromium 扩展。正式入口是浏览器 Side Panel；V1 产品路线是 **候选人列表卡片读取 -> 关键词命中规则 -> 当前 AI 服务二分类筛选建议与 0-100 沟通优先级评分 -> 用户人工决定**。

## 安装（开发者模式）

1. 打开 `chrome://extensions` 或 Edge 扩展管理页。
2. 开启“开发者模式”。
3. 选择“加载已解压的扩展”，选中 `browser_extension`。
4. 点击扩展图标打开 Side Panel。
5. 在 Side Panel 内保存岗位配置，由用户打开 BOSS 列表页并点击“读取/追加”。

## 当前能力

- 保存 `extension_settings.v1` 插件设置。
- 通过 `tabs` 权限读取当前活动且允许的 BOSS 标签页。
- 读取当前可见候选人列表卡片字段。
- 在当前 Side Panel 会话中展示候选人卡片摘要和字段状态。
- 只渲染当前一名候选人，顶部/底部可用上一位和下一位切换；当前选择、页码和展开状态只存在 Side Panel 内存。
- 候选人按“推荐沟通 / 不推荐 / 待筛选 / 处理失败”分组；卡片标题显示语义状态，标题下显示最多 3 个具体理由标签和判断依据。
- 已完成 AI 筛选的候选人卡显示 0-100 岗位匹配评分、评分层级、建议沟通方向和着重确认点；评分只用于沟通优先级，不表示录用概率，`RECOMMEND_CONTACT` 不会因低分被静默改成淘汰。
- 按关键词命中规则筛选候选人，每次 AI 请求只带一位候选人，初始请求和 contract repair 全局最多 2 个并行；协议错误只允许每位候选人一次 contract repair，结果和进度按候选人实时保留。
- 支持 DeepSeek、OpenAI、Moonshot/Kimi、智谱 GLM、通义千问和自定义 OpenAI-compatible 服务；已配置服务可直接切换，无需重新输入 Key。
- 清除本次候选人列表。
- 保持 AI 筛选以用户点击为入口；真实沟通、简历申请和通知交付关闭。

## 列表卡片读取链路

```text
Side Panel 按钮
-> background 获取当前活动 BOSS tab
-> content READINESS_PROBE
-> content 调用 BossListCardReader.readVisibleCandidateListCards(document, window)
-> background volatile memory
-> 当前 Side Panel 渲染
```

`list_card_reader.js` 当前只使用用户已确认的真实列表结构：

```text
CONFIRMED_LIST_ROOT = #recommend-list
CONFIRMED_CARD_BOUNDARY = li.card-item
GREETING_ANCHOR_DISCOVERY_REMOVED
LIST_CARD_FIELDS_READ_RELATIVE_TO_LI
```

读取器先执行 `document.querySelector("#recommend-list")`，再仅在该根节点下执行 `querySelectorAll("li.card-item")`。不做全页“打招呼”锚点扫描、不从 button/a/role/tabindex 反推卡片、不遍历祖先评分、不读取任意 `li`。字段全部相对当前 `li.card-item` 读取。

## 输出 schema

- 列表响应：`candidate_list_loaded_profiles.v2`
- 单卡响应：`candidate_list_loaded_profile.v2`
- AI 输入：`candidate_list_ai_prescreen_input.v2`
- AI 输出：`candidate_list_ai_prescreen_result.v4`

字段状态：

```text
PRESENT
MISSING
TRUNCATED_OR_PARTIAL
AMBIGUOUS
```

当前 AI 筛选协议：

```text
RECOMMEND_CONTACT
CLEAR_MISMATCH
```

一次 AI 的定义是一次当前供应商 HTTP 请求只处理一位候选人；同一候选人的初始请求和 contract repair 分开计数，repair 只修复返回合同。Side Panel 通过匿名进度状态显示排队、处理中、完成和失败；run 进度、候选人结果和当前选择只存在 volatile memory，不写 Storage、日志、报告或导出。

输入使用 `candidate_list_ai_prescreen_input.v2`，不包含姓名、年龄、头像、性别、民族、婚育、照片、平台 ID、URL、联系方式、Cookie、Token 或完整 HTML；输出使用 `candidate_list_ai_prescreen_result.v4` 的 `{ schema, results }`。每条结果允许稳定候选人 ID、二分类 decision、0-100 整数 `match_score`、1 至 3 个去重短 reason_tags、具体 reason、输入内 evidence、建议沟通方向和着重确认点。评分只表示当前职业证据下的沟通优先级，不表示录用概率；75 分以上必须有至少两条直接职业证据，建议字段不得提出敏感属性问题。信息不完整但没有明确职业冲突时推荐沟通，只有明确职业条件冲突时明确不匹配；技术失败进入“处理失败”，不会变成业务不匹配。

候选人 AI 详情和 AI 统计均默认折叠；优势简介默认显示约 5 行。岗位名称和工作地点可选，目标关键词和岗位要求必填，岗位 Key 由 background 自动生成并稳定复用，普通用户不需要填写。真实 Chrome 和真实 AI 复验仍未执行。

## AI 服务配置

- 内置服务拥有固定公网 HTTPS host；API URL 和模型字段允许按账户支持情况调整。若改为其他公网域名，将按该规范化 origin 请求可选 host 权限。
- 自定义服务必须提供公网 HTTPS OpenAI-compatible Chat Completions URL 和模型名；环回、私网、保留 IP、本地域名、凭据、查询参数和片段都会被拒绝。
- DEVICE 配置保存在 `chrome.storage.local`，SESSION 配置保存在 `chrome.storage.session`，均限制为 `TRUSTED_CONTEXTS`；Key 不回显，不进入 `storage.sync`、日志、状态响应、候选人 payload 或导出。
- 选择已配置服务只更新后台活动供应商，不触发 AI 请求或 BOSS 页面动作。选择未配置服务只展示配置表单，保存后才成为活动服务。DeepSeek 图文教程仅在 DeepSeek 表单中显示。

## 隐私边界

- 候选人字段值只存在于 content response、background volatile memory 和当前 Side Panel。
- 不写入 `chrome.storage.*`、SQLite、日志、报告、文件、网络或 AI 请求。
- 姓名仅作为当前 Side Panel 人工识别辅助，不进入未来 AI payload。
- 未来 AI payload 排除姓名、头像、原始平台 ID、页面 URL、Cookie、Token、Storage 和操作控件文本。
- 不读取候选人详情 DOM、Canvas、截图、渲染源、完整简历、Cookie、Token、Storage、请求头或浏览器 profile。

## 已删除路线

以下路线已从生产扩展中删除，并由 Git 历史保留实验过程：

- `dom_calibration.js`
- `calibration_evidence.js`
- `render_source_probe_main.js`
- `render_source_probe_bridge.js`
- 旧 popup / `screening_protocol.js`
- 详情 DOM 字段读取协议
- paired 详情校准协议
- 图形截图和 `captureVisibleTab` 路线
- Canvas `toBlob` 分段采集路线
- OCR 详情识别路线

## 当前权限

Manifest permissions：

```text
tabs
storage
sidePanel
```

Host permissions：

```text
https://*.zhipin.com/*
https://api.deepseek.com/*
https://api.openai.com/*
https://api.moonshot.cn/*
https://open.bigmodel.cn/*
https://dashscope.aliyuncs.com/*
```

`optional_host_permissions` 为 `https://*/*`，仅用于用户明确保存自定义或改写后的公网 HTTPS API URL；Side Panel 每次只请求对应的规范化 origin。

当前不声明 `activeTab`、`cookies`、`debugger`、`downloads`、`scripting`、`webRequest`、`alarms` 或 `<all_urls>`。

## 验证入口

```powershell
node tests\node_extension_standalone_test.js
node tests\node_list_card_reader_test.js
Get-ChildItem browser_extension -Filter *.js | ForEach-Object { node --check $_.FullName }
```

完整项目验证仍从仓库根目录执行 `python -m unittest discover -s tests -v`。
