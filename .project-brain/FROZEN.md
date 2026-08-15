# FROZEN

## 2026-08-15：ABANDONED_BY_PRODUCT_DECISION

以下路线已退出当前生产主线。Git 历史保留实验过程；当前生产扩展不再保留 dormant fallback、按钮、消息协议或专用测试。

### 候选人详情 DOM 字段读取

- 状态：`ABANDONED_BY_PRODUCT_DECISION`
- 原因：真实详情文本来源不稳定，持续消耗校准成本；当前产品第一阶段改用列表卡片可见字段。
- 当前处理：`READ_CURRENT_VISIBLE_CANDIDATE_FIELDS` 和详情字段 Side Panel 展示已从生产链删除。

### paired-before / paired-after 详情校准

- 状态：`ABANDONED_BY_PRODUCT_DECISION`
- 原因：paired 只能提供诊断证据，不能直接形成稳定生产读取路径。
- 当前处理：paired 消息、状态和测试已从生产链删除。

### `dom_structure_diagnostic.v1/v2`

- 状态：`ABANDONED_BY_PRODUCT_DECISION`
- 原因：结构诊断已证明继续扩大样本不能直接解决当前产品路线；本轮不再导出结构诊断 JSON。
- 当前处理：one-shot 诊断入口已删除。

### render source probe

- 状态：`ABANDONED_BY_PRODUCT_DECISION`
- 原因：真实验证结论为 `NO_READABLE_TEXT_SOURCE_FOUND`。
- 当前处理：`render_source_probe_main.js`、`render_source_probe_bridge.js` 和专用测试已删除。

### 图形截图 / 手动框选 / `captureVisibleTab`

- 状态：`ABANDONED_BY_PRODUCT_DECISION`
- 原因：Side Panel 截图权限与用户流程成本不适合作为当前生产主线。
- 当前处理：图形截图消息、session、UI 和测试已删除；Manifest 移除 `activeTab`。

### Canvas `toBlob` 分段采集

- 状态：`ABANDONED_BY_PRODUCT_DECISION`
- 原因：列表卡片已足够承担第一阶段初筛，完整终筛应以后续获得的正式简历为依据。
- 当前处理：Canvas capture session、target resolver、Side Panel 预览和专用测试已删除。

### OCR 详情识别

- 状态：`ABANDONED_BY_PRODUCT_DECISION`
- 原因：当前不再走详情图形读取路线。
- 当前处理：未实现，不进入近期任务。

### 旧 popup / `screening_protocol.js`

- 状态：`ABANDONED_BY_PRODUCT_DECISION`
- 原因：Side Panel 是唯一正式 UI；旧 popup 仍指向校准和 M1 dry-run 旧入口。
- 当前处理：`popup.html`、`popup.js`、`screening_protocol.js` 已删除。

## 仍冻结的旧业务模块

- 本地文件夹监控：`FROZEN_OUT_OF_MAINLINE`
- Excel 评分报表：`FROZEN_OUT_OF_MAINLINE`
- 客户下载报表流程：`FROZEN_OUT_OF_MAINLINE`
- 未授权真实打招呼、交换简历、下载简历：`M2B_NOT_AUTHORIZED`