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
- 在列表 COUNT_ONLY 闭合后执行候选人详情浮窗点击前后成对结构校准和候选收敛诊断。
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

筛选引擎当前显示 `SCREENING_ENGINE_NOT_MIGRATED`。M2-A.2 当前代码层使用 `m2a-readonly-scanner-v9`、`card-boundary-count-only-v2`、`dom_calibration_report.v5` 和 `dom_calibration_evidence.v4`；详情根算法为 `candidate-detail-root-ancestor-chain-v2`，字段结构算法为 `candidate-detail-field-structural-assignment-v3`，paired 探针为 `candidate-detail-overlay-paired-delta-probe-v2`，候选收敛和账本版本为 `candidate-detail-overlay-region-convergence-v1` / `paired-overlay-candidate-ledger-v1`；当前 detector 账本版本为 `candidate-detail-structural-detector-trace-v2`，layout shadow 诊断版本为 `candidate-detail-layout-shadow-detector-v1`。真实 selector 仍未冻结，M2-B 仍未授权。

最新可计数列表复验附件识别 16 张有效卡片，页面为 `candidate_list` 且隐私通过；持久证据摘要达到 `valid_count_only_sample_count = 2`，因此列表 COUNT_ONLY 子阶段闭合。闭合后再采集到的列表样本只作为 `post_completion_list_observation_count = 1` 保留，不计入第三份有效列表样本。当前三份详情报告均仅作为观察样本，其中两份详情根为 `DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN`，但字段证据仍不足，当前拆分计数为 `detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`。`(21)` paired 复验 SHA-256 `a837999c0d78d8a51fc3cba4faee9a6ec1bdbec75ea4ff79b5bc8b97c84cdb1e` 已证明 `77 -> 5 -> 72 -> 71 -> 1 -> root accepted 1` 主链跑通，presence guard shadow 已闭合；字段阻塞定位为 `76 discovered -> 0 structural`。本轮修复 detector outcome 计数语义为 `3 * discovered = 228`，新增 layout shadow 只读诊断；推荐/最新子类型继续作为脱敏诊断信息，不参与扫描许可或样本计数。

## 文件职责

- `manifest.json`：MV3、Side Panel、最小权限和 BOSS host 权限。
- `side_panel.html` / `side_panel.js` / `side_panel.css`：唯一正式控制台。
- `background.js`：生命周期、设置、状态、Tab Controller、消息和日志。
- `content.js`：页面身份和只读扫描消息入口。
- `dom_calibration.js`：脱敏只读校准报告、COUNT_ONLY 卡片边界算法、候选人详情页根节点/字段结构形状证据与 privacy validator。
- `calibration_evidence.js`：v1/v2/v3/v4 报告兼容读取、错误 v3 算法样本隔离、v4 祖先算法样本保留但不计数、v5 COUNT_ONLY/详情页样本上下文指纹、重复样本识别和证据聚合。
- `settings_schema.js`、`runtime_state.js`、`audit_log.js`、`tab_controller.js`、`message_protocol.js`、`screening_adapter.js`：纯数据和安全边界模块。

## v5 COUNT_ONLY 校准边界（scanner v9 / algorithm v2）

- 扫描器版本为 `m2a-readonly-scanner-v9`，卡片边界算法版本为 `card-boundary-count-only-v2`。
- 列表提取模式为 `COUNT_ONLY`，只统计候选人卡片实例、可信可见数量和每卡 `0/1` 可见打招呼控件。
- 列表页字段状态为 `NOT_REQUIRED_FOR_CANDIDATE_LIST`；不提取姓名、年龄、学历、技能、薪资、活跃时间、候选人 ID、岗位 ID 或其他候选人详情字段。
- 候选卡片必须是可见列表里的重复最小有效复合祖先；内部 `span.tag-item`、`div.timeline-item`、页面、菜单、列表总容器、详情总容器和包含多个打招呼控件的祖先容器会被拒绝。
- 打招呼控件只记录卡片内部相对证据；卡片边界未确认时真实控件 selector 仍为 `UNKNOWN`。
- 卡片边界无效或未知时，`visible_candidate_card_count`、`candidate_card_count` 和 `real_candidate_card_selector` 均保持 `UNKNOWN`，不会显示为 0 或历史错误数量。
- 页面状态按可见结构分类为 `candidate_list`、`candidate_detail`、`candidate_list_with_detail` 或 `unknown`；列表基底和详情浮窗是正交维度，路径和标题不能单独决定状态。
- Side Panel 的“本次校准场景”面向用户只保留“当前岗位－候选人列表”；旧推荐/最新枚举读取时归一为 `CURRENT_VISIBLE_CANDIDATE_LIST`，原始 subtype 仅用于审计。
- 旧版 v1/v2 样本不会计入当前 COUNT_ONLY 独立样本数；由 `m2a-readonly-scanner-v3` 生成的旧算法样本会保留并标记 `INVALIDATED_BY_CARD_BOUNDARY_ALGORITHM_UPDATE`；v4 祖先算法样本和上一轮 v5/v1 COUNT_ONLY 样本会保留但不参与当前 v9/v2 COUNT_ONLY 计数。
- 当前 `valid_count_only_sample_count = 2`，规范化计数范围为 `[CURRENT_VISIBLE_CANDIDATE_LIST]`，`list_calibration_status = COMPLETE`。闭合后的列表样本隔离为 `post_completion_list_observation_count = 1`，不触发第三份有效样本计数；下一步等待一份 `CURRENT_VISIBLE_CANDIDATE_DETAIL` 候选人详情浮窗只读手动校准样本。真实 selector 仍未冻结，M2-B 仍未授权。

## 候选人详情浮窗只读校准

- 详情场景固定为 `CURRENT_VISIBLE_CANDIDATE_DETAIL`，真实产品结构是列表上的详情浮窗/面板；旧 `CANDIDATE_DETAIL` 输入仅作为兼容枚举读取并归一。
- 详情页扫描不启用列表卡片计数，不产生 `ready_to_greet`，不触发自动筛选、真实 AI、打招呼、交换简历或简历下载。
- 报告只输出 `detail_root_evidence`、`detail_field_allowlist`、字段状态、结构关系、计数、示例类型和隐私布尔；不输出字段值、真实 selector、候选人文本、候选人 ID、联系方式、完整 DOM、URL query/fragment 或截图。
- 详情根算法为 `candidate-detail-root-ancestor-chain-v2`：只在候选根形成同 frame 严格祖先链且最大字段覆盖平台上存在唯一内层根时，输出 `DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN`；跨 frame、多条不相交根或无法唯一选择时输出 `DETAIL_ROOT_AMBIGUOUS`；未观察到可见详情时输出 `DETAIL_ROOT_NOT_OBSERVED`。
- 字段结构算法为 `candidate-detail-field-structural-assignment-v3`：字段探针先发现根内可见节点，再按固定 label/section/shape/relation 枚举建立 label-value、section-region、class-self 结构候选，最后进行全局唯一赋值；泛化短文本、父容器聚合文本、无唯一 label-value 关系和仅靠值形状命中的学历/薪资不得被当成字段成功。
- 字段执行门禁为 `qualified-detail-root-field-gate-v1`：只有唯一合格详情根存在时才运行字段 v3；未观察到详情、根候选不合格或根歧义时返回 `NOT_RUN_NO_QUALIFIED_DETAIL_ROOT`，不得从 document、body 或列表候选 fallback 根生成字段证据。
- 当前 `detail_calibration_status = DETAIL_SAMPLE_OBSERVED_REVIEW_REQUIRED`，`detail_observation_sample_count = 3`，`detail_root_qualified_sample_count = 2`，`detail_field_qualified_sample_count = 0`，`real_selector_frozen = false`。

## 候选人详情浮窗成对结构校准

- 探针版本为 `candidate-detail-overlay-paired-delta-probe-v2`，候选收敛版本为 `candidate-detail-overlay-region-convergence-v1`，候选账本版本为 `paired-overlay-candidate-ledger-v1`，卡片硬排除门禁为 `candidate-list-card-hard-exclusion-v1`。
- 用户先在列表可见且详情未打开时点击“记录点击前列表结构”，再手动打开一个候选人详情浮窗，最后点击“记录点击后结构”。扩展不会自动点击、切换、滚动、刷新、聚焦或打开详情。
- Baseline 仅在未观察到详情浮窗时成立；如果详情已经可见，返回 `BASELINE_REJECTED_DETAIL_ALREADY_VISIBLE`，不形成样本。
- After 捕获只接受同一内容脚本和同一 frame/document 连续性；frame 数量变化或 document 替换时返回 `PAIR_CONTEXT_CHANGED`。
- 结构差分只输出 `NEWLY_CONNECTED` / `BECAME_VISIBLE` 等固定枚举、计数和匿名结构桶；不输出原始文本、真实 selector、完整 class/id、XPath、坐标、截图、完整 DOM、候选人 ID 或联系方式。
- 新增结构候选必须硬排除列表卡片、列表卡片后代、列表聚合容器、页面外壳、应用外壳、iframe boundary、trivial leaf 和 baseline 卡片家族形状；通过者还必须收敛到 frame-local region 级候选，才以 `root_input_mode = paired_delta_candidates` 转发给详情根 v2。
- paired diagnostic 报告固定不计数，`not_counted_reason = PAIRED_OVERLAY_DIAGNOSTIC_NOT_COUNTED`；不会增加有效列表样本、详情观察样本、详情根合格样本或字段合格样本。
- 成对报告必须输出闭合账本：raw delta 总数、hard excluded、legacy hard-exclusion-passed、projected-to-region、collapsed、root actual input、audit truncation、terminal outcomes、root forwarding map 和 root/field dependency；`forwarded_candidate_count` 在 v2 中表示真实 root 输入数，旧 101 语义保留为 `legacy_hard_exclusion_passed_count`。
- 字段 trace detector v2 的 `detector_attempt_count` 语义为 `node_detector_outcome_total`，必须等于 `discovered_candidate_count * 3`；旧 branch 计数只保留为 deprecated 审计字段，不能作为守恒依据。
- Layout shadow detector 仅用于离线诊断 `SAME_CONTAINER_LABEL_VALUE`、`TOP_COMPOSITE_SUMMARY` 和 `HEADING_NESTED_CONTENT_REGION` 三类潜在结构关系；它不改变字段 v3 接受规则，不影响权威字段 pipeline，不计入样本，也不冻结 selector。
- completed paired diagnostic 只表示诊断证据已捕获，不等于真实 selector/root/field 合格；当前状态统一为 `WAITING_FOR_CANDIDATE_DETAIL_LAYOUT_SHADOW_PAIRED_MANUAL_RETEST`，还需要一次 layout shadow paired manual retest 验证新增 layout shadow detector 输出。该复验仍不自动计数、不冻结 selector、不进入 M2-B。

## 当前可见候选人列表 scope 与 subtype 诊断

- `/web/chat/recommend` 只能说明当前是候选人列表类页面，不能单独说明是“推荐”还是“最新”子场景。
- scanner 只接受安全场景 tab 证据：`role=tab`、`role=tablist` 子项或 class/id 中明确 tab/switch/filter-tab/scene-tab/nav-tab 形状的可见元素。
- 推荐/最新枚举只从 tab 自身的安全文本、`aria-label`、`title`、`data-scene`、`data-tab`、`data-key`、`data-value`、id 或 class 中判断；不会导出页面正文。
- 激活状态只接受 `aria-selected`、`aria-current`、`aria-checked`、安全 `data-active/data-selected/data-current` 或稳定 active/current/selected 类名。
- 只有唯一激活场景时输出 `active_scene_tab_detected`；多场景同时激活输出 `scene_tab_state_ambiguous`；有场景 tab 但无激活状态输出 `scene_tab_state_unavailable`；没有场景 tab 输出 `scene_subtype_not_detected`。
- 推荐/最新 subtype 为 `UNKNOWN` 或 `AMBIGUOUS` 时，卡片边界可以保持有效；只要页面结构确认为 `candidate_list` 且当前可见列表唯一，subtype 不再阻止 `CURRENT_VISIBLE_CANDIDATE_LIST` 计数。

## 激活态证据探针

- 探针 schema 为 `scene_tab_activation_probe.v1`，作为 `dom_calibration_report.v5` 的兼容可选字段导出；报告主 schema 不升级。
- 探针只观察已识别的推荐/最新场景 tab 候选，不遍历整页结构；候选上限为 6，每个候选最多观察自身、2 层父节点和 4 个直接子节点。
- 导出内容仅为固定枚举和计数：scene enum、frame index/kind、tag/role 类别、ARIA/状态属性枚举、稳定 class token 候选、active-like 类别、伪元素可见指示器类别、旧谓词是否命中和丢弃不安全 token 计数。
- 不导出原始 textContent、完整 class、id、href、title、aria-label、data-* 原始值、颜色值、伪元素 content、XPath、完整 DOM path、完整 DOM 或截图。
- 父/子节点或伪元素出现激活迹象时，本轮只记录证据，不改变生产 `scanner_scene`。现有唯一激活规则继续工作；真实信号未验证前仍返回 `UNKNOWN` 并不计数。
- 探针报告隐私通过不等于 scene match，也不增加 `valid_count_only_sample_count`。

## Background 状态链路

- 当前 Manifest 不声明 `alarms` 权限，background 不启用定时扫描、周期任务、自动筛选或真实打招呼调度。
- `chrome.alarms` 缺失时后台仍必须正常加载并响应 `GET_STATUS`。
- 只读扫描现在先执行 `READINESS_PROBE`，确认 content bridge 版本、扫描器入口、top frame 和页面 readyState，再发送一次实际 `READONLY_SCAN`。
- 每次用户点击会生成一个 `scan_attempt_id`；同一 attempt 重放复用结果，不同 attempt 并发时返回 `SCAN_ALREADY_IN_PROGRESS`，扫描期间 active tab 改变时返回 `ACTIVE_TAB_CHANGED` 并丢弃结果。
- 校准报告和样本聚合保存在 `chrome.storage.local`，避免 service worker 或扩展重载后丢失最近成功报告和持久证据摘要。
- Side Panel 分层展示 `current_or_last_attempt`、`last_successful_report` 和 `persistent_evidence_summary`；当前 attempt 失败不会把已持久化有效样本数清零。
- 未开始真实 COUNT_ONLY 扫描时，Side Panel 可以显示报告 schema 和卡片边界算法为 `UNKNOWN`，有效 COUNT_ONLY 样本数为 0；这不是卡片边界失败，也不会产生新样本。
