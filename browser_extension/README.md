# BOSS AI 初筛助手扩展

这是一个 Manifest V3 单体 Chromium 扩展。正式入口是浏览器 Side Panel；当前产品路线已经重置为 **候选人列表卡片初筛 -> 授权完整简历终筛**。

## 安装（开发者模式）

1. 打开 `chrome://extensions` 或 Edge 扩展管理页。
2. 开启“开发者模式”。
3. 选择“加载已解压的扩展”，选中 `browser_extension`。
4. 点击扩展图标打开 Side Panel。
5. 在 Side Panel 内保存岗位配置，打开或复用 BOSS 页面，由用户点击“读取当前候选人列表”。

## 当前能力

- 保存 `extension_settings.v1` 插件设置。
- 打开或复用允许 origin 范围内的 BOSS 标签页。
- 读取当前可见候选人列表卡片字段。
- 在当前 Side Panel 会话中展示候选人卡片摘要和字段状态。
- 清除本次候选人列表。
- 保持 AI 初筛、真实沟通、简历申请和通知交付关闭。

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

- 列表响应：`candidate_list_visible_profiles.v1`
- 单卡响应：`candidate_list_visible_profile.v1`
- 未来 AI 输入形状：`candidate_list_prescreen_input.v1`

字段状态：

```text
PRESENT
MISSING
TRUNCATED_OR_PARTIAL
AMBIGUOUS
```

后续筛选输出：

```text
RECOMMEND_CONTACT
NEEDS_REVIEW
CLEAR_MISMATCH
```

本轮不执行硬筛或 AI，因此所有候选人显示为“尚未执行初筛”。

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
```

当前不声明 `activeTab`、`cookies`、`debugger`、`downloads`、`scripting`、`webRequest`、`alarms` 或 `<all_urls>`。

## 验证入口

```powershell
node tests\node_extension_standalone_test.js
node tests\node_list_card_reader_test.js
Get-ChildItem browser_extension -Filter *.js | ForEach-Object { node --check $_.FullName }
```

完整项目验证仍从仓库根目录执行 `python -m unittest discover -s tests -v`。
