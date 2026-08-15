# 014

项目当前定位为 **BOSS AI 初筛助手（AI First Screening）单体 Chromium 扩展**。正式产品形态已经冻结：用户最终只安装和使用一个浏览器扩展，所有岗位配置、筛选规则、页面打开、任务控制、状态和日志都在扩展 Side Panel 内完成。

## 当前状态

- 阶段：M2-A.3 候选人详情 Canvas 像素直采已离线实现。真实详情左侧正文已确认为 `div#resume > canvas#resume` 图形渲染，DOM 文本读取路线和 render source 文本路线均退出生产主线；列表 DOM 简介读取与硬筛输入保留。当前默认路线是 content script 解析当前可见简历 Canvas，调用 `canvas.toBlob("image/png")`，通过 background volatile memory 和 Side Panel Object URL 做多段预览；真实 Chrome `toBlob` 复验仍未执行，真实 selector 仍不冻结。
- 工作区：`D:\work\014`
- 正式入口：`browser_extension/manifest.json` -> MV3 `side_panel.default_path=side_panel.html`。
- 当前阶段结论：代码层仍保留 `m2a-readonly-scanner-v9` / `card-boundary-count-only-v2` / `dom_calibration_report.v5` / `dom_calibration_evidence.v4` 作为历史只读校准证据；详情 DOM 字段 parser 降级为历史诊断入口，不再作为详情字段生产路线。`render_source_probe_session.v1` 已完成路线判定并结论为 `NO_READABLE_TEXT_SOURCE_FOUND`；新增 `canvas_detail_capture_session.v1` 只保存在 background service worker volatile memory 和当前 Side Panel 内存，图片段只用于当前预览，不写 Storage、日志、报告或导出文件。
- 已核验附件摘要：`(21)` 脱敏 paired 复验 SHA-256 `a837999c0d78d8a51fc3cba4faee9a6ec1bdbec75ea4ff79b5bc8b97c84cdb1e`，`pair_status = PAIRED_EVIDENCE_READY`，`context = CONTEXT_CONTINUOUS`，`77 raw delta -> 5 hard excluded -> 72 mapped/projected -> 71 collapsed -> 1 root input -> accepted 1 / rejected 0`。字段 trace 为 `76 discovered -> 0 structural -> 0 classified -> 0 assigned`；本轮不放宽 structural/classification/assignment/required coverage 规则，不把产品字段读取结果计入 selector 证据。当前持久证据摘要仍为 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`。
- 显示层结论：Side Panel 当前默认显示“Canvas 简历采集”，提供开始会话、采集当前简历画面、完成、撤销上一段和清除采集；旧“候选人详情”DOM 读取按钮保持“历史 DOM 读取（仅诊断）”，旧 `captureVisibleTab` 图形截图链保留为 dormant fallback，不作为默认用户入口。Canvas 图片段均不写入 `chrome.storage.*`、脱敏报告、导出 JSON、日志、SQLite 或项目文档。
- 本轮更新：不继续修详情 DOM parser，不新增 DOM 诊断版本，不继续 `captureVisibleTab` 授权路线，不接 OCR、视觉 AI 或真实 AI；本轮新增 Canvas 目标解析器、`canvas.toBlob` 采集、background volatile 多段会话、Side Panel 多段预览和离线合成测试。Manifest 权限不增加，仍禁止 `<all_urls>`、`downloads`、`scripting`、`debugger`、`cookies`、`webRequest` 和 `alarms`；`activeTab` 仅因 dormant fallback 仍存在而保留。
- Python M1、SQLite、Dashboard、`ExtensionRunner`：保留为迁移参考和安全回归证据，不再是最终用户运行前置条件。
- 真实发送、真实 BOSS 自动化操作、真实 Canvas `toBlob` 复验、真实截图、OCR、视觉 AI、真实 AI 调用、交换/下载简历和通知推送仍全部关闭。
- 远程仓库：未配置 remote；不 push、不部署。

## 新产品主线

1. BOSS 候选人列表
2. 候选人可见资料标准化
3. 系统硬条件筛选
4. AI 一次综合筛选
5. 只向通过者打招呼
6. 监控候选人回复
7. 申请交换简历
8. 获取候选人授权的简历
9. 将候选人资料、AI 初筛结论和授权简历发送至飞书或企业微信
10. 状态归档

AI 判断只发生在打招呼之前；AI 只能使用交换简历前 BOSS 页面已经展示的信息。获取完整简历后不再做第二次 AI 评分，直接按授权简历推送流程处理。

## M2-A.2 只读校准证据

正式扩展结构：

- Side Panel：唯一正式用户控制台，负责岗位配置、筛选规则占位、AI/连接状态、页面与校准、隐私预览、脱敏报告导出、暂停/恢复框架和运行日志。正常界面显示“当前阶段：真实页面校准”“等待候选人详情浮窗成对结构复验”“列表提取模式：仅统计候选人卡片”等中文说明。
- Background Service Worker：负责扩展生命周期、`chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })`、版本化设置、运行状态、Tab Controller、消息路由和有界脱敏日志。
- Content Script：当前只接收严格消息，返回页面身份和执行只读 DOM 校准扫描；不点击、不输入、不聚焦、不滚动、不导航、不打招呼、不操作简历。
- 纯数据模块：`settings_schema.js`、`runtime_state.js`、`audit_log.js`、`tab_controller.js`、`message_protocol.js`、`screening_adapter.js`、`calibration_evidence.js`、`ui_text_zh_cn.js`。

Side Panel 不依赖本地 Python 服务即可：

- 初始化界面。
- 读取和保存 `extension_settings.v1`。
- 打开或复用允许 origin 范围内的 BOSS 标签页。
- 由用户明确触发只读扫描。
- 查看隐私预览。
- 在 privacy validator 通过后导出脱敏 `dom_calibration_report.v5.json`。
- 用户手动打开候选人详情浮窗后，点击“读取当前候选人详情”即可直接读取当前页面已经可见的字段并显示在当前 Side Panel 会话中；该产品入口不要求 paired 校准、结构诊断或 selector 冻结。
- 用户手动打开候选人详情浮窗后，可使用“Canvas 简历采集”直接采集当前 `div#resume > canvas#resume` 画面；用户手动向下滚动详情后再次点击即可追加下一段，完成后得到有序 volatile segment list。本链路不读取详情正文 DOM 文本，不主动滚动、不拼接、不 OCR、不调用视觉 AI。
- 用户保持候选人详情关闭并点击“开始一次无截图验证”后，可手动打开一名候选人详情，再点击“结束验证并判定”；该链路已用于判定 render source 文本路线，当前保留为历史诊断能力，不导出原始响应、Canvas 文字、URL、headers、selector 或字段值。

Side Panel 当前用户提示：

1. 列表阶段已闭合：持久样本摘要为 `valid_count_only_sample_count = 2`，`list_calibration_status = COMPLETE`。
2. 隐私检查通过后导出脱敏报告。
3. 旧的“继续重复 paired-before/paired-after 采样”、结构诊断扩展、详情 DOM 文本生产读取和 render source 探针主线已暂停；下一步只允许用户重新加载扩展，刷新 BOSS 页面一次，手动打开候选人详情，开始 Canvas 简历采集并采集 2-4 段当前画面。

同时明确提示不要点击打招呼、交换微信或打开、下载简历。列表页只负责卡片实例识别、可信数量和每卡 `0/1` 可见打招呼控件分布；详情页阶段只记录字段结构形状和根节点证据，不导出候选人文本、联系方式、真实 selector、完整 DOM 或页面正文。

### Canvas 简历采集（M2-A.3 当前主线）

- 触发位置：用户手动打开候选人详情后，点击 Side Panel “开始 Canvas 简历采集”，再点击“采集当前简历画面”；content script 只在当前顶层 BOSS 页面内查找可见、唯一、尺寸合理且与详情区域相交的 `div#resume > canvas#resume`。
- 采集链路：Side Panel 发送 `CAPTURE_CURRENT_CANVAS_FRAME`；background 校验当前活动 BOSS tab 和 session/request id；content script 对目标 Canvas 调用 `canvas.toBlob(callback, "image/png")`，用 FileReader 得到一次性 `data:image/png;base64,...` 响应；background 校验 schema、MIME、尺寸、大小上限、隐私哨兵和精确重复帧后加入 volatile session。
- 多段会话：默认最多 8 段、单段 3 MiB、总会话 18 MiB；用户手动向下滚动候选人详情后再次点击同一按钮即可追加下一段。扩展不主动滚动、不点击页面、不拼接图片、不 OCR、不调用视觉 AI。
- 隐私边界：Canvas 图片只存在于 content -> background -> Side Panel 的当前扩展内存；background `GET_STATUS` 可返回当前 session 的预览所需 `data_url`，但不写入 `chrome.storage.*`、SQLite、文件、日志、脱敏报告、导出 JSON、剪贴板或网络请求。Side Panel 为预览创建 Object URL，并在撤销、清除、替换和卸载时释放。
- 旧截图路线：`captureVisibleTab` / `graphical_detail_capture_session.v1` 作为 dormant fallback 保留，当前 UI 不展示旧框选/截屏主入口；`activeTab` 权限因该 fallback 仍存在而暂时保留，不新增其他权限。
- 验收状态：离线 mock 已覆盖真实 Side Panel DOM `.click()` -> start -> capture -> content Canvas frame -> background volatile segment `0 -> 1` -> Side Panel `<img>` 预览，以及重复帧、不同帧、撤销、完成、上限、总字节、schema 错误、Object URL 释放、Storage 禁写和 `captureVisibleTab` 未调用。真实 Chrome Canvas `toBlob` 仍为 `REAL_CANVAS_TOBLOB_RETEST_NOT_RUN`。

### 无截图渲染源验证（已结束路线判定）

- 触发位置：用户停留在候选人列表且详情关闭时，点击 Side Panel “开始一次无截图验证”；background 只向当前活动 BOSS tab 发送 `ARM_RENDER_SOURCE_PROBE`，MAIN world 探针开始观察页面本来发生的同源 Fetch/XHR 响应和 Canvas 2D 文字绘制。
- Fetch/XHR：探针原样返回页面原始 fetch/XHR 结果，只异步检查 response clone 或可读 XHR response；仅处理同源 `https://*.zhipin.com`、JSON/JSON-like、小于上限的内容，并立即归约为 `same_origin_response_count`、`json_parse_success_count`、`candidate_structure_match_count`、固定语义类别和最高匿名结构分数。
- Canvas：探针包装 `fillText` / `strokeText`，原绘制函数每次仍只调用一次；文字只在调用栈内临时映射到固定 section heading 枚举和匿名计数，不调用 `measureText`、`getImageData`、`toDataURL` 或截图 API。
- Bridge 与结论：MAIN world 只能通过严格 namespace/schema/session nonce 的 `window.postMessage` 发匿名 summary，isolated bridge 做 allowlist 校验后用 `RENDER_SOURCE_PROBE_UPDATE` 通知 background；最终结论只能是 `STRUCTURED_RESPONSE_FOUND`、`CANVAS_TEXT_FOUND`、`STRUCTURED_RESPONSE_AND_CANVAS_TEXT_FOUND`、`NO_READABLE_TEXT_SOURCE_FOUND` 或 `PROBE_FAILED`。
- 隐私边界：不保存 response body、Canvas 原文、URL/query/header/body、Cookie、Token、Authorization、Storage、HTML、selector、class/id、字段值或候选人信息；不写 storage，不生成报告，不截图，不 OCR，不 AI，不自动点击、滚动、导航或刷新。
- 验收状态：用户已提供真实结论 `same_origin_response_count = 6`、`candidate_structure_match_count = 0`、`canvas_text_draw_count = 0`、`conclusion = NO_READABLE_TEXT_SOURCE_FOUND`；因此 `RENDER_SOURCE_TEXT_ROUTE_EXHAUSTED`，当前默认主线已切换到 `DIRECT_RESUME_CANVAS_PIXEL_ROUTE_SELECTED`。

### 候选人详情可见字段产品链（历史 DOM 诊断）

- 触发位置：用户手动打开一个候选人详情浮窗后，点击 Side Panel “读取当前候选人详情”。按钮请求 `READ_CURRENT_VISIBLE_CANDIDATE_FIELDS`，由 background 转发到当前活动 BOSS tab 的 content script，content script 直接调用现有最小语义字段读取器并返回 `candidate_visible_fields`。
- 数据结构：新增独立 `candidate_visible_fields.v1`，字段来源限定为交换简历前页面已经可见的详情根内容；支持姓名、活跃状态、显式年龄、学历、工作年限、求职状态、当前职位、自我描述、期望城市/岗位/行业/薪资、工作经历、部门、任职时间、工作内容和页面显式技能标签。
- 分区解析：先在唯一详情根内建立 `HEADER`、`JOB_EXPECTATION`、`PERSONAL_DESCRIPTION`、`WORK_EXPERIENCE`、`PROJECT_EXPERIENCE`、`EDUCATION_EXPERIENCE`、`SKILLS` 和 `UNKNOWN_SECTION`；期望字段只允许来自 `JOB_EXPECTATION`，教育/工作/项目/未知区域不得污染期望字段。
- 真实 DOM 候选生成：字段标签行不得参与 section heading 合成；HEADER 截止点以首个 section wrapper 起点为准；两子节点 label/value 兼容路径必须先确认明确字段标签；工作、项目和教育经历支持无标签 article/card token 分类，进入当前内存 payload。
- 计数链：升级为 `candidate_visible_fields_pipeline.v2`，只记录提取调用、合格详情根数、HEADER 身份区状态、交互/操作语义排除数、候选数、section 数、分区候选数、拒绝原因、content/background/memory/status/panel 守恒计数；不包含字段值、selector 或 DOM。
- 隐私边界：真实字段值只允许存在于当前页面 content script、扩展消息响应、background volatile memory 和当前 Side Panel 渲染；不写入 `chrome.storage.local`、`chrome.storage.sync`、`chrome.storage.session`、SQLite、文件、日志、项目文档、脱敏报告、导出 JSON、网络或 AI 请求。匿名 parser v2 计数可进入脱敏报告，字段值不进入。
- 报告分离：`last_redacted_calibration_report.v5` 和 paired 脱敏 JSON 仍只包含结构枚举、计数和 privacy validator 结果；直接手动读取响应只在当前 content script、扩展消息响应、background volatile memory 和当前 Side Panel 渲染中携带字段值，不持久化字段值；`candidate_visible_field_read_status.v1` 只包含 reader 是否调用、content 是否响应、字段计数、布尔和固定原因码。
- 清空规则：用户点击“读取当前候选人详情”时立即清空上一名候选人的 volatile 字段；content 缺失、超时、schema 错误、无可见详情或未读取到字段时保持字段为空，不恢复上一名候选人的数据；用户点击“清除当前候选人信息”也会清空内存字段。
- 验收状态：离线合成 DOM、background memory 和 Side Panel 端到端测试已证明 Side Panel click -> background -> content listener -> 真实 reader invocation -> content response -> background volatile state -> Side Panel render 的生产链路可通，字段按分区提取、教育经历不会进入期望城市/岗位/行业/薪资、项目/教育经历进入内存 payload、字段可展示、计数链守恒、敏感片段会过滤且不会进入脱敏导出；真实 Chrome 页面字段复验仍为 `REAL_CHROME_FIELD_RETEST_NOT_RUN`。当前停止继续扩展结构诊断，不新增 v3/v4 诊断、不导出原始文本调试区。

M2-A.2 当前显式建立 `dom_calibration_report.v5`、`dom_calibration_evidence.v4`、`m2a-readonly-scanner-v9` 和 `card-boundary-count-only-v2`，保留 `dom_calibration_report.v1/v2/v3/v4` 严格解析和 legacy/旧算法隔离边界。报告只记录脱敏结构证据，不冻结 selector：

- 候选卡片证据：通过可见打招呼控件锚点、同 frame 祖先回溯、粗粒度结构相似度和重复复合结构选择单张候选人的最小有效复合祖先；`span.tag-item`、`div.timeline-item` 等内部叶节点不能被当作整卡。
- 打招呼控件证据：必须先确认单张卡片边界，再在卡内相对定位；每张卡片命中只能是 0 或 1；全页 selector 仅作为发现线索。
- 页面分类证据：使用 `candidate-list-detail-overlay-composite-v1` 将候选人列表基底和详情浮窗状态拆成正交维度；列表仍可为 `candidate_list`，只有观察到唯一合格详情根时才形成 `candidate_list_with_detail` 或 `candidate_detail`；path/title 不能覆盖结构判断。
- 字段证据：候选人列表页固定为 `field_evidence_status = NOT_REQUIRED_FOR_CANDIDATE_LIST`；姓名、年龄、学历、技能、薪资、活跃时间、候选人 ID、岗位 ID 等详情字段不在列表页提取。
- 样本计数：只有 `list_scope = CURRENT_VISIBLE_CANDIDATE_LIST`、页面结构确认为 `candidate_list`、隐私通过、当前 scanner/schema/algorithm 匹配、`list_extraction_mode = COUNT_ONLY`、卡片边界有效、可信卡片数为具体值且每卡打招呼控件为 0/1 时，才计入 `valid_count_only_sample_count`；推荐/最新 subtype 不再作为计数前置条件。当前列表已闭合为 `valid_count_only_sample_count = 2`、`list_calibration_status = COMPLETE`；闭合后的列表样本保留为 `post_completion_list_observation_count = 1`，不扩张为第 3 份有效列表样本。
- 详情浮窗证据：候选人详情场景统一为 `CURRENT_VISIBLE_CANDIDATE_DETAIL`，真实产品结构是候选人列表上的详情浮窗/面板，不是必须离开列表的独立页面；报告只允许输出 `detail_root_evidence`、`detail_field_allowlist`、字段状态枚举、结构形状、根候选相对关系和字段结构候选计数，字段值、真实 selector、候选人 ID、联系方式和页面正文均不导出；当前三份真实详情报告均只计为观察样本，其中两份达到 `DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN` / `detail_root_qualified_sample_count = 2`，但字段结构仍为 `DETAIL_FIELD_EVIDENCE_INSUFFICIENT`。无唯一合格详情根时字段探针固定为 `NOT_RUN_NO_QUALIFIED_DETAIL_ROOT`，不得从 document、body 或候选 fallback 根继续生成伪字段证据。
- 成对候选收敛探针：详情浮窗下一步为用户先点击“记录点击前列表结构”，再由用户手动打开一个候选人详情浮窗，最后点击“记录点击后结构”。扩展只比较同一内容脚本生命周期内的匿名结构差分，不自动点击、不保存 DOM handle 到 background、不导出候选人文本、真实 selector、class/id 原值、坐标或截图；raw delta 候选必须先经过列表卡片及其后代、列表聚合容器、应用外壳、iframe boundary、trivial leaf 和 baseline 卡片家族形状硬排除，再投影到 frame-local region 级 root 输入。导出报告必须显式说明 audit cap、omitted count、terminal outcome、root forwarding map、root actual input 和 root/field dependency。该 paired diagnostic 不计入 `valid_count_only_sample_count`、`detail_observation_sample_count`、`detail_root_qualified_sample_count` 或 `detail_field_qualified_sample_count`。
- 旧样本：旧 v1/v2 样本保留但不计入当前证据；由 `m2a-readonly-scanner-v3` 生成的错误卡片边界样本保留并标记 `INVALIDATED_BY_CARD_BOUNDARY_ALGORITHM_UPDATE`；`dom_calibration_report.v4` / `card-boundary-ancestor-v2` 样本保留但标记为上一代祖先算法；上一轮 `m2a-readonly-scanner-v5` / `card-boundary-count-only-v1` COUNT_ONLY 样本也不参与 v6/v2 计数。

筛选引擎仍为 `NOT_MIGRATED`，开始自动筛选入口必须 fail closed，原因是 `SCREENING_ENGINE_NOT_MIGRATED`。当前离线实现已让详情可见字段通过“读取当前候选人详情”手动入口进入当前 Side Panel 内存展示，但真实 selector 仍未冻结；当前下一步改为一次真实 Chrome 无截图渲染源验证，用匿名结论判断是否优先走结构化响应、Canvas 文字整理或回退截图授权路线。产品决定已将“推荐列表”和“最新列表”合并为 `CURRENT_VISIBLE_CANDIDATE_LIST`：插件只读扫描用户当前实际可见的候选人列表，不点击、不切换、不刷新推荐/最新标签；`scene_tab_activation_probe.v1` 继续作为 observation-only 技术诊断，不参与扫描许可和样本计数。

## 扩展设置协议

正式插件设置为 `extension_settings.v1`，保存在 `chrome.storage.local`。字段分组：

- `job_profile`
- `screening_policy`
- `automation_preferences`
- `ai_connection`
- `privacy_preferences`
- `ui_preferences`

旧本地面板字段如 runner URL、CSRF token 或本地面板地址不会进入正式设置 schema；发现时只能忽略或迁移删除。年龄字段继续冻结：可作为兼容展示字段，但不进入 AI、候选人指纹或自动硬筛。

## M1 闭环

M1 Python 模块已经实现并保留：

`候选人可见资料 -> 标准化 -> 硬筛 -> AI 一次筛选 -> 结果持久化 -> READY_TO_GREET -> 停止`

M1 不发送真实打招呼，不交换或下载简历，不接入飞书或企业微信。测试使用 `FakeAIProvider` 或本地静态 Provider；Fake AI 的 `PASS` 只保存为 `AI_SIMULATION`，不能产生生产 `READY_TO_GREET`。

## 候选人资料模型

`CandidateVisibleProfile` 只允许保存交换简历前页面可见信息：

- `candidate_key`
- `candidate_key_source`
- `candidate_key_confidence`
- `platform`
- `display_name`
- `current_title`
- `expected_title`
- `location`
- `education`
- `experience_years`
- `salary_expectation`
- `age_or_age_range`
- `visible_experience_summary`
- `visible_skills`
- `activity_status`
- `source_page`
- `captured_at`
- `raw_visible_fields`

候选人键优先使用页面明确稳定 ID；没有稳定 ID 时，用允许字段生成 SHA-256 fallback 指纹。禁止仅用姓名生成稳定键；联系方式、Cookie、Token、完整简历、PDF 内容、年龄、采集时间和活跃状态不会进入 fallback 指纹。

## 硬筛与 AI 边界

硬筛结果为：

- `PASS`：才允许进入 AI。
- `FAIL`：不调用 AI，不打招呼。
- `NEEDS_REVIEW`：默认不调用 AI，不自动打招呼。

硬筛当前支持工作地点、学历、工作年限、期望岗位关键词和薪资范围，并采用三值判断。年龄字段仅作为兼容展示字段保留，不能进入 AI 输入、候选人指纹或自动硬筛；配置年龄筛选会校验失败。

AI 输出必须是严格结构化 JSON；本地代码会拒绝额外字段、缺失字段、未知枚举、非法分数、非法 JSON、模型不一致、超时和 Provider 异常，并进入 `AI_ERROR`，绝不默认通过。

## Python 迁移参考

`config.example.json` 现在属于 `LEGACY_PYTHON_MIGRATION_REFERENCE`，用于保留 M1、SQLite、Dashboard 和真实发送总闸回归。它不是最终单体扩展的正式用户配置文件。

Python 可验证入口仍可用于回归：

```powershell
python -m boss_automation dashboard|configure|run|poll
```

真实 Provider 仍只从本地环境变量读取 `AI_BASE_URL`、`AI_API_KEY`、`AI_MODEL`；未配置时明确报错，不会发起真实网络请求。不要把真实密钥、Cookie、Token、候选人联系方式、完整简历或浏览器 profile 写入配置或提交到 Git。

## 仍为 UNKNOWN

- 用户指令中给出了首份真实 `dom_calibration_report.v1` 的摘要证据；当前会话未收到可读取的独立 JSON 原件，因此本机未复验文件大小和 SHA-256。
- 真实 BOSS 页面是否提供稳定候选人 ID。
- 候选人地点、学历、年限、期望岗位、薪资、年龄、活跃状态在真实 DOM 中的字段来源。
- 推荐/最新 subtype 的真实激活态信号仍为诊断性 `UNKNOWN`；当前阶段不需要冻结该 subtype selector，也不会用 subtype 决定是否扫描或计数。
- 真实候选人详情浮窗唯一根节点已有 2 份合格观察样本；`(21)` 已证明 paired/root/field trace 主链和普通 `document_discovery` presence guard shadow 诊断闭合。当前已离线实现候选人详情可见字段产品链、section-first 解析、嵌套 section discovery 和真实 DOM 候选生成适配；真实 Chrome 页面中的字段分区与候选生成稳定性仍需一次验收确认；字段 selector、后续控件和 M2-B 真实动作仍未授权。
- 回复、申请交换简历、同意授权、查看/下载简历控件的真实 DOM 和状态。
- 最终 AI 接入方式：插件直连 Provider 还是云端代理。
- 第一版通知渠道选择飞书还是企业微信。

### 一次性脱敏 DOM 结构诊断

- v1 状态：`dom_structure_diagnostic.v1` 已作为独立一次性授权实现；真实 v1 样本已证明当前正式 root 只覆盖“操作栏 + 经历概览”子面板，不能代表左侧完整候选人详情。
- v2 触发：Side Panel 按钮“导出一次扩展范围脱敏结构样本”，只在当前阶段为 M2-A.2、paired evidence ready、context continuous、唯一合格详情根为 1、当前激活标签页为允许的 BOSS HTTPS origin 且 content script 支持 v2 能力时可用。
- v2 存储：成功后只写入 `chrome.storage.local.redacted_dom_structure_diagnostic_v2_consumed = true`；不读取、清除、覆盖或复用 v1 consumed 状态；不保存报告、节点、字段值、selector、真实 class/id、HTML、截图或附件。
- v2 导出：浏览器本地 Blob 触发下载 `dom_structure_diagnostic.v2.json`，class token hash 使用每份报告随机盐，盐不导出，跨报告不可关联；生成报告前失败、门禁失败或并发拒绝不消耗 v2 授权。若报告已成功返回且后台状态已 consumed，但 Side Panel 本地下载失败，授权不得自动重置，界面显示 `V2_DIAGNOSTIC_CONSUMED_WITHOUT_CONFIRMED_DOWNLOAD`。
- 边界：`diagnostic_only = true`、`counts_for_evidence = false`、`real_selector_frozen = false`；字段 parser、详情根、paired、layout shadow、COUNT_ONLY 和 M2-B 授权均不改变。
- 下一步：该 v2 one-shot 诊断为历史能力保留；当前下一步已切换为用户重新加载扩展，刷新 BOSS 页面一次，保持候选人详情关闭，Side Panel 点击“开始一次无截图验证”，手动打开一名候选人详情，等详情完整显示后点击“结束验证并判定”。不再要求导出新的结构诊断 JSON、Network、原始响应或候选人文本。

## 验证

本项目以 `unittest` 为准：

```powershell
python -m unittest discover -s tests -v
python -m compileall boss_automation tests
Get-ChildItem browser_extension -Filter *.js | ForEach-Object { node --check $_.FullName }
node tests\node_dom_calibration_test.js
node tests\node_extension_standalone_test.js
git diff --check
```

JSON 文件在提交前需要解析校验；不要为了运行 `pytest` 安装或更换 Python。本轮最终验证记录见 `.project-brain/Session Log.md` 最新条目；真实 Chrome render source probe 仍未运行，`real_selector_frozen=false`，M2-B 仍未授权。
