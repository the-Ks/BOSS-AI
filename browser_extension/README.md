# BOSS AI First Screening 扩展

这是一个 Manifest V3 单体 Chromium 扩展。正式交互入口是浏览器 Side Panel，不再把本地 Python 面板、终端进程或外部本机服务作为用户运行前置条件。

## 安装（开发者模式）

1. 打开 `chrome://extensions` 或 Edge 的扩展管理页。
2. 开启“开发者模式”。
3. 选择“加载已解压的扩展”，选中本目录：`browser_extension`。
4. 点击扩展图标，浏览器会打开 Side Panel。
5. 在 Side Panel 内保存岗位配置，打开或复用 BOSS 页面，再由用户明确触发只读扫描。

## 当前能力

- 初始化 Side Panel。
- 保存 `extension_settings.v1` 设置。
- 安全打开或复用允许范围内的 BOSS 标签页。
- 执行只读 `dom_calibration_report.v4` 证据扫描。
- 查看隐私预览。
- 在 privacy validator 通过后导出脱敏 JSON。
- 聚合多次人工触发的校准样本，按固定安全场景和脱敏结构上下文识别独立/重复样本。
- 记录有界、脱敏的扩展运行日志。

## 当前不可做

- 不执行真实 AI。
- 不开始自动筛选循环。
- 不点击、不输入、不聚焦、不滚动、不导航候选人页面。
- 不打招呼。
- 不交换、查看、解析或下载简历。
- 不冻结真实 selector。

筛选引擎当前显示 `SCREENING_ENGINE_NOT_MIGRATED`。M2-A.2 当前修复状态为 `M2_A2_BACKGROUND_STATUS_PIPELINE_FIXED`，真实校准证据仍为 `CALIBRATION_EVIDENCE_INSUFFICIENT`，错误 scanner-v3 样本已隔离，下一步只等待一份新版“当前岗位－推荐列表”人工脱敏样本：`WAITING_FOR_FIRST_V4_MANUAL_CALIBRATION_EXPORT`。

## 文件职责

- `manifest.json`：MV3、Side Panel、最小权限和 BOSS host 权限。
- `side_panel.html` / `side_panel.js` / `side_panel.css`：唯一正式控制台。
- `background.js`：生命周期、设置、状态、Tab Controller、消息和日志。
- `content.js`：页面身份和只读扫描消息入口。
- `dom_calibration.js`：脱敏只读校准报告、祖先边界算法与 privacy validator。
- `calibration_evidence.js`：v1/v2 报告 legacy 解析、错误 v3 算法样本隔离、v4 样本上下文指纹、重复样本识别和证据聚合。
- `settings_schema.js`、`runtime_state.js`、`audit_log.js`、`tab_controller.js`、`message_protocol.js`、`screening_adapter.js`：纯数据和安全边界模块。

## v4 校准边界

- 扫描器版本为 `m2a-readonly-scanner-v4`，卡片边界算法版本为 `card-boundary-ancestor-v2`。
- 候选卡片必须是可见列表里的重复最小有效复合祖先；“叶级卡片容器”不是 DOM 叶节点。
- 页面、菜单、列表总容器、详情总容器、内部标签、时间线节点和包含多个打招呼控件的祖先容器会被拒绝。
- 打招呼控件只记录卡片内部相对证据；卡片边界未确认时真实控件 selector 仍为 `UNKNOWN`。
- 卡片边界无效或未知时，`visible_candidate_card_count`、`candidate_card_count` 和 `real_candidate_card_selector` 均保持 `UNKNOWN`，不会显示为 0 或历史错误数量。
- 页面状态按可见结构分类为 `candidate_list`、`candidate_detail`、`candidate_list_with_detail` 或 `unknown`；路径和标题不能单独决定状态。
- Side Panel 的“本次校准场景”只保存固定枚举，不保存岗位名、候选人信息、公司名或页面正文。
- 旧版 v1/v2 样本不会计入当前 v4 独立样本数；由 `m2a-readonly-scanner-v3` 生成的旧算法样本会保留并标记 `INVALIDATED_BY_CARD_BOUNDARY_ALGORITHM_UPDATE`。
- 修复完成后有效独立样本数从 0 重新开始；真实 selector 仍未冻结，M2-B 仍未授权。

## Background 状态链路

- 当前 Manifest 不声明 `alarms` 权限，background 不启用定时扫描、周期任务、自动筛选或真实打招呼调度。
- `chrome.alarms` 缺失时后台仍必须正常加载并响应 `GET_STATUS`。
- 未开始真实 v4 扫描时，Side Panel 可以显示报告 schema 和卡片边界算法为 `UNKNOWN`，有效独立样本数为 0；这不是卡片边界失败，也不会产生新样本。
