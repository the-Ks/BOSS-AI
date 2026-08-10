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
- 执行只读 `dom_calibration_report.v5` / `COUNT_ONLY` 证据扫描。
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

筛选引擎当前显示 `SCREENING_ENGINE_NOT_MIGRATED`。M2-A.2 当前代码层仍使用 `m2a-readonly-scanner-v6`、`card-boundary-count-only-v2`、`dom_calibration_report.v5` 和 `dom_calibration_evidence.v4`；本轮激活场景标签分类修复完成标记为 `M2_A2_ACTIVE_SCENE_TAB_CLASSIFIER_FIX_READY`。真实 selector 仍未冻结，M2-B 仍未授权。

两份用户提供的新脱敏附件均识别 15 张有效卡片；“当前岗位－推荐列表”样本成功计数，“当前岗位－最新列表”样本因旧分类器误判 scanner 场景而未计数。本轮不把附件原文、真实 selector、页面文本或候选人信息写入仓库。修复后推荐/最新 subtype 只来自唯一激活场景 tab，不再来自路径、全页 class/id token 或页面上存在的非激活推荐/最新文字。

## 文件职责

- `manifest.json`：MV3、Side Panel、最小权限和 BOSS host 权限。
- `side_panel.html` / `side_panel.js` / `side_panel.css`：唯一正式控制台。
- `background.js`：生命周期、设置、状态、Tab Controller、消息和日志。
- `content.js`：页面身份和只读扫描消息入口。
- `dom_calibration.js`：脱敏只读校准报告、COUNT_ONLY 卡片边界算法与 privacy validator。
- `calibration_evidence.js`：v1/v2/v3/v4 报告兼容读取、错误 v3 算法样本隔离、v4 祖先算法样本保留但不计数、v5 COUNT_ONLY 样本上下文指纹、重复样本识别和证据聚合。
- `settings_schema.js`、`runtime_state.js`、`audit_log.js`、`tab_controller.js`、`message_protocol.js`、`screening_adapter.js`：纯数据和安全边界模块。

## v5 COUNT_ONLY 校准边界（scanner v6 / algorithm v2）

- 扫描器版本为 `m2a-readonly-scanner-v6`，卡片边界算法版本为 `card-boundary-count-only-v2`。
- 列表提取模式为 `COUNT_ONLY`，只统计候选人卡片实例、可信可见数量和每卡 `0/1` 可见打招呼控件。
- 列表页字段状态为 `NOT_REQUIRED_FOR_CANDIDATE_LIST`；不提取姓名、年龄、学历、技能、薪资、活跃时间、候选人 ID、岗位 ID 或其他候选人详情字段。
- 候选卡片必须是可见列表里的重复最小有效复合祖先；内部 `span.tag-item`、`div.timeline-item`、页面、菜单、列表总容器、详情总容器和包含多个打招呼控件的祖先容器会被拒绝。
- 打招呼控件只记录卡片内部相对证据；卡片边界未确认时真实控件 selector 仍为 `UNKNOWN`。
- 卡片边界无效或未知时，`visible_candidate_card_count`、`candidate_card_count` 和 `real_candidate_card_selector` 均保持 `UNKNOWN`，不会显示为 0 或历史错误数量。
- 页面状态按可见结构分类为 `candidate_list`、`candidate_detail`、`candidate_list_with_detail` 或 `unknown`；路径和标题不能单独决定状态。
- Side Panel 的“本次校准场景”只保存固定枚举，不保存岗位名、候选人信息、公司名或页面正文。
- 旧版 v1/v2 样本不会计入当前 COUNT_ONLY 独立样本数；由 `m2a-readonly-scanner-v3` 生成的旧算法样本会保留并标记 `INVALIDATED_BY_CARD_BOUNDARY_ALGORITHM_UPDATE`；v4 祖先算法样本和上一轮 v5/v1 COUNT_ONLY 样本会保留但不参与当前 v6/v2 COUNT_ONLY 计数。
- 修复完成后 `valid_count_only_sample_count = 0`；真实 selector 仍未冻结，M2-B 仍未授权；推荐/最新场景冲突时不展示成功计数。

## 激活场景标签分类

- `/web/chat/recommend` 只能说明当前是候选人列表类页面，不能单独说明是“推荐”还是“最新”子场景。
- scanner 只接受安全场景 tab 证据：`role=tab`、`role=tablist` 子项或 class/id 中明确 tab/switch/filter-tab/scene-tab/nav-tab 形状的可见元素。
- 推荐/最新枚举只从 tab 自身的安全文本、`aria-label`、`title`、`data-scene`、`data-tab`、`data-key`、`data-value`、id 或 class 中判断；不会导出页面正文。
- 激活状态只接受 `aria-selected`、`aria-current`、`aria-checked`、安全 `data-active/data-selected/data-current` 或稳定 active/current/selected 类名。
- 只有唯一激活场景时输出 `active_scene_tab_detected`；多场景同时激活输出 `scene_tab_state_ambiguous`；有场景 tab 但无激活状态输出 `scene_tab_state_unavailable`；没有场景 tab 输出 `scene_subtype_not_detected`。
- 场景未知、冲突或人工场景与 scanner 场景不一致时，卡片边界可以保持有效，但样本不计入 `valid_count_only_sample_count`。

## Background 状态链路

- 当前 Manifest 不声明 `alarms` 权限，background 不启用定时扫描、周期任务、自动筛选或真实打招呼调度。
- `chrome.alarms` 缺失时后台仍必须正常加载并响应 `GET_STATUS`。
- 只读扫描现在先执行 `READINESS_PROBE`，确认 content bridge 版本、扫描器入口、top frame 和页面 readyState，再发送一次实际 `READONLY_SCAN`。
- 每次用户点击会生成一个 `scan_attempt_id`；同一 attempt 重放复用结果，不同 attempt 并发时返回 `SCAN_ALREADY_IN_PROGRESS`，扫描期间 active tab 改变时返回 `ACTIVE_TAB_CHANGED` 并丢弃结果。
- 校准报告和样本聚合保存在 `chrome.storage.local`，避免 service worker 或扩展重载后丢失最近成功报告和持久证据摘要。
- Side Panel 分层展示 `current_or_last_attempt`、`last_successful_report` 和 `persistent_evidence_summary`；当前 attempt 失败不会把已持久化有效样本数清零。
- 未开始真实 COUNT_ONLY 扫描时，Side Panel 可以显示报告 schema 和卡片边界算法为 `UNKNOWN`，有效 COUNT_ONLY 样本数为 0；这不是卡片边界失败，也不会产生新样本。
