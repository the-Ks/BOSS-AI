# Tasks

## 当前任务

### M2-A.1：只读 DOM 校准采集与 M1 dry-run 接入

- 状态：`LOCAL_VERIFIED_WAITING_FOR_MANUAL_EXPORT`
- 日期：2026-08-07
- 完成条件：扩展只读扫描、`dom_calibration_report.v1` 脱敏报告、privacy validator、`extension_screening_request/result.v1` 协议、M1 dry-run fail-closed 展示、匿名 fixture 测试和文档均完成。
- 当前证据：2026-08-07 M2-A.1 本轮实测 75 项 `unittest` 通过；`compileall`、5 个扩展 JS `node --check`、跟踪 JSON 解析、匿名 fixture 隐私扫描、UTF-8/frontmatter/wikilink、敏感信息形状扫描、`git diff --check` 和 `REAL_SEND_NOT_AUTHORIZED_M2B` 总闸回归均通过。
- 安全边界：本轮不打开或操作真实 BOSS 页面、不点击、不输入、不滚动、不发送真实打招呼、不交换或下载简历、不接飞书/企业微信、不进行真实 AI 调用。
- 验证：2026-08-07 M2-A.1 本轮实测 75 项 `unittest` 通过；`compileall`、5 个扩展 JS `node --check`、跟踪 JSON 解析、匿名 fixture 隐私扫描、UTF-8/frontmatter/wikilink、敏感信息形状扫描、`git diff --check` 和 `REAL_SEND_NOT_AUTHORIZED_M2B` 总闸回归均通过。

### M2-A.1R：单体扩展架构纠偏与 Side Panel 冻结

- 状态：`LOCAL_VERIFIED`
- 日期：2026-08-07
- 完成条件：Side Panel 是唯一正式 UI；扩展图标直达 Side Panel；本地 Python 面板不再是正式用户前置条件；只读扫描和脱敏导出不依赖本地 Python 服务；筛选引擎 fail closed；旧 Python 代码保留为迁移参考。
- 当前证据：2026-08-07 通过 78 项 `unittest`；`compileall`、全部扩展 JS `node --check`、Node 契约测试、JSON 解析、匿名 fixture 隐私扫描、UTF-8/frontmatter/wikilink、敏感信息形状扫描、`git diff --check` 和 `REAL_SEND_NOT_AUTHORIZED_M2B` 回归通过。
- 安全边界：本轮不执行真实 AI、不执行真实打招呼、不点击、不输入、不滚动、不交换或下载简历、不接飞书/企业微信。

### M2-A.2 第一轮：真实 DOM selector 证据增强与多样本校准框架

- 状态：`M2_A2_EVIDENCE_COLLECTION_READY`
- 日期：2026-08-08
- 完成条件：第一轮已导出显式 `dom_calibration_report.v2`；当前已由后续边界修复升级到 `dom_calibration_report.v3`，并继续严格解析 v1/v2 legacy 报告。
- 当前证据：78 项 `unittest` 通过；`compileall` 和全部扩展 JS `node --check` 通过；最终提交前验证见 [[Session Log]]。
- 当前结论：该第一轮结论已被后续 v4 祖先边界修复取代；真实 selector 未冻结，自动筛选和真实打招呼仍不允许。
- 原件边界：用户指令给出首份真实脱敏报告摘要，但当前会话未收到可读取的独立 JSON 原件，未能本机复验文件大小和 SHA-256；原报告未写入仓库。

### M2-A.2：Side Panel 中文显示层与用户可理解状态说明

- 状态：`ZH_CN_DISPLAY_LAYER_READY`
- 日期：2026-08-08
- 完成条件：正常 Side Panel 使用自然中文展示阶段、校准状态、样本进度、UNKNOWN 项、筛选引擎状态和下一步；内部英文枚举、schema、Storage、消息协议和导出 JSON 不改变；技术原值只在默认收起的“查看技术详情”中显示。
- 当前证据：80 项 `unittest` 通过；`compileall`、全部扩展 JS `node --check`、Node 契约测试、JSON 解析、权限/loopback/敏感形状/Markdown 检查、`git diff --check` 和真实发送总闸回归均通过。
- 当前结论：真实 selector 仍未冻结；M2-B 仍未授权；自动筛选和真实打招呼仍不可用。

### M2-A.2：校准扫描器卡片边界与独立样本修复

- 状态：`M2_A2_EVIDENCE_COLLECTION_READY`
- 日期：2026-08-08
- 完成条件：扫描器只接受可见重复叶级候选卡片；页面/菜单/列表总容器和过大边界被拒绝；打招呼控件证据相对单张卡片；页面状态按可见结构区分列表/详情/列表+详情/未知；Side Panel 使用固定人工场景；v1/v2 旧样本隔离且不计入 v3 独立样本；匿名合成 DOM 回归覆盖关键场景。
- 当前证据：80 项 `unittest` 通过；`compileall`、全部扩展 JS `node --check`、`node tests\node_dom_calibration_test.js`、`node tests\node_extension_standalone_test.js`、JSON 解析、Manifest 权限审计、生产扩展 loopback 扫描、源码敏感形状扫描、UTF-8/frontmatter/wikilink、`git diff --check` 和真实发送总闸回归均通过，详见 [[Session Log]]。
- 当前结论：该 v3 边界修复已被真实页面叶节点误判修复取代；真实 selector 仍未冻结，M2-B 仍未授权，自动筛选和真实打招呼仍不可用。

### M2-A.2：真实页面叶节点误判与卡片祖先边界修复

- 状态：`M2_A2_CARD_ANCESTOR_BOUNDARY_FIX_READY`
- 日期：2026-08-08
- 完成条件：扫描器升级到 `dom_calibration_report.v4` / `m2a-readonly-scanner-v4` / `card-boundary-ancestor-v2`；以可见打招呼控件为锚点，在同一 frame 内回溯祖先并选择最靠近单张候选人的最小有效复合容器；内部 `span.tag-item`、`div.timeline-item`、列表总容器、页面总容器和 page-scoped 证据不得成为最终卡片边界；旧 scanner-v3 错误样本保留并隔离为 `INVALIDATED_BY_CARD_BOUNDARY_ALGORITHM_UPDATE`；有效独立样本数从 0 重新开始。
- 当前证据：匿名合成 DOM 已覆盖 17 张外层复合卡片、68 个内部标签、41 个内部时间线节点、每卡 0/1 打招呼控件、同构外层 wrapper 与内层 card 冲突时选择内层最小有效卡片、跨 frame 不聚合、边界无效时卡片数为 `UNKNOWN`、旧 scanner-v3 样本保留但不计数。
- 当前结论：`INVALID_V3_SAMPLE_ISOLATED`；真实 selector 仍未冻结；M2-B 仍未授权；自动筛选和真实打招呼仍不可用。

### M2-A.2：background onAlarm 启动阻断诊断与修复

- 状态：`M2_A2_BACKGROUND_STATUS_PIPELINE_FIXED`
- 日期：2026-08-08
- 完成条件：确认当前源码和 Manifest 不依赖 `chrome.alarms`；缺失 `chrome.alarms` 时 background 可加载；`GET_STATUS` 返回结构化成功响应；旧 v3 错误样本继续隔离；v4 有效样本数不因本次异常变化；Manifest 权限保持 `tabs`、`storage`、`sidePanel`；真实 selector 不冻结，M2-B 不授权。
- 当前证据：新增 Node VM background 回归，Chrome mock 不提供 `chrome.alarms`，仍可加载完整 `background.js`、触发安装/启动监听并响应 `GET_STATUS`；测试同时覆盖旧 `dom_calibration_sample_set.v2` 中 scanner-v3 样本迁移后有效样本数为 0、已隔离旧算法样本数为 1。
- 当前结论：本次 BLOCKED 属于后台状态链路启动异常，不是 v4 卡片边界失败；未生成、导出或计入任何新校准样本。

### M2-A.2：候选人列表 COUNT_ONLY 列表项边界第二次修复

- 状态：`M2_A2_COUNT_ONLY_LIST_ITEM_BOUNDARY_FIX_READY`
- 日期：2026-08-08
- 完成条件：候选人列表页正式切换为 `list_extraction_mode = COUNT_ONLY`；扫描器升级到 `dom_calibration_report.v5` / `dom_calibration_evidence.v4` / `m2a-readonly-scanner-v6` / `card-boundary-count-only-v2`；列表页只识别卡片实例、可信可见数量和每卡 `0/1` 可见打招呼控件；`field_evidence_status = NOT_REQUIRED_FOR_CANDIDATE_LIST`；不提取候选人详情字段、平台候选人 ID 或岗位 ID；旧 v3 错误样本继续隔离，旧 v4 祖先算法和上一轮 v5/v1 COUNT_ONLY 样本保留但不参与 v6/v2 计数。
- 当前证据：匿名合成 DOM 覆盖列表所有者下直属复合 `li` 被识别为卡片实例，内部 wrapper、内部标签、时间线节点、菜单 `li`、列表/页面容器不得胜出；标签数量、时间线数量、可选内容区和文本长度变化不拆分家族；无控件同构卡片可补充为每卡 `0/1` 分布；推荐/最新场景冲突不计数；Side Panel 重开不自动扫描、不重复计数、不刷新标签；Manifest 权限不扩张，生产扩展无 loopback。
- 当时结论：该修复提交时真实页面 COUNT_ONLY 扫描尚未开始，`valid_count_only_sample_count = 0`；此历史状态已被 2026-08-10 列表校准收口取代。`real_selector_frozen = false`、M2-B 未授权仍然有效。

### M2-A.2：runtime readiness / state sync 修复

- 状态：`M2_A2_RUNTIME_READINESS_STATE_SYNC_FIX_READY`
- 日期：2026-08-08
- 完成条件：Side Panel 发起只读扫描前先做 content bridge readiness handshake；一次用户点击对应一个 `scan_attempt_id`；同一 attempt 重放不重复扫描；不同 attempt 并发时返回 `SCAN_ALREADY_IN_PROGRESS`；active tab 变化时返回 `ACTIVE_TAB_CHANGED`；当前失败 attempt 不清零已持久化 evidence summary；`UNKNOWN` 不计入真实 selector 候选；Manifest 权限不扩张，真实 selector 不冻结。
- 附件证据：两份脱敏附件均为 `CURRENT_JOB_RECOMMENDED` 成功报告，均识别 15 张有效卡片。附件 A SHA-256 `9592f047c1a24c425e3183407387a63b36794d890866a6c4d00770d4687ab303`，`sample_id=m2a2-20260808T0826582-bba80ea3cab1`；附件 B SHA-256 `5b4cecbd189a749485ca8f1a2c1c6883ad6b65255e8183df75ebef9923b7c91d`，`sample_id=m2a2-20260808T0831259-8c74ed7653f1`。附件原文未写入仓库。
- 当前结论：本轮未访问真实 BOSS 页面、未生成新样本、未执行真实 AI 或打招呼；下一步只等待用户重新加载扩展后做 runtime 手工复验。

### M2-A.2：推荐/最新激活场景标签分类修复

- 状态：`M2_A2_ACTIVE_SCENE_TAB_CLASSIFIER_FIX_READY`
- 日期：2026-08-10
- 完成条件：推荐/最新 subtype 不再由路径、全页 class/id token 或页面上存在的非激活文字推断；scanner 只在唯一激活安全场景 tab 明确时输出 `CURRENT_JOB_RECOMMENDED` 或 `CURRENT_JOB_LATEST`；冲突或无法判断时返回 `UNKNOWN` 并不计入有效样本。
- 附件证据：推荐样本 `m2a2-20260810T0131143-15b6f0a747b5` 识别 15 张卡片且计数；最新样本 `m2a2-20260810T0136167-d96aa00671a3` 识别 15 张卡片但旧 scanner 误判为推荐，`scene_match=false`，未计数。附件原文、真实 selector、候选人文字和业务 ID 未写入仓库。
- 验证：80 项 `unittest` 通过；`compileall`、14 个扩展 JS `node --check`、两个 Node 契约测试、2 个 JSON 解析、Manifest 权限、生产扩展 loopback、只读动作、生产 cookie/alarms API、源码敏感形状、Markdown UTF-8/BOM/wikilink、`git diff --check` 和 `REAL_SEND_NOT_AUTHORIZED_M2B` 总闸回归均通过。
- 当前结论：当前有效 COUNT_ONLY 样本仍为 1，已计数场景为 `[CURRENT_JOB_RECOMMENDED]`；真实 selector 未冻结，M2-B 未授权。

### M2-A.2：激活场景标签证据探针

- 状态：`M2_A2_ACTIVE_SCENE_TAB_EVIDENCE_PROBE_READY`
- 日期：2026-08-10
- 完成条件：在不改变生产 `scanner_scene` 判定的前提下，新增 `scene_tab_activation_probe.v1` 脱敏摘要；只观察已识别的推荐/最新场景 tab 候选及有限父/子节点和伪元素类别；输出固定枚举、布尔和计数；不输出真实 selector、DOM、页面文本、颜色值、URL query/fragment、XPath 或候选人信息。
- 附件证据：最新复验样本 `m2a2-20260810T0227266-1d2fe19bad14`、SHA-256 `94a178a14b991ccf940a98c395f9c288a9525d39d56a7b2b781639ce776d7402`，人工场景为 `CURRENT_JOB_LATEST`，卡片边界有效且识别 15 张卡片，但 `scene_tab_candidate_count=2`、`active_scene_tab_count=0`、`scanner_scene=UNKNOWN`、`scanner_scene_reason_code=scene_tab_state_unavailable`，本次未计数。
- 当前结论：本轮只增加证据探针，不追溯修改旧报告，不新增有效样本，不冻结 selector，不进入 M2-B；下一步等待用户重新加载扩展并导出一份激活态探针 JSON。

### M2-A.2：候选人列表 COUNT_ONLY 校准收口

- 状态：`LIST_COUNT_ONLY_CALIBRATION_CLOSED`
- 日期：2026-08-10
- 完成条件：推荐/最新不再作为必须区分、必须分别校准的业务场景；Side Panel 使用 `CURRENT_VISIBLE_CANDIDATE_LIST` 作为当前岗位候选人列表 scope；推荐/最新 subtype 仅作为 observation-only 诊断；有效 COUNT_ONLY 样本计数由当前可见候选列表 scope、页面结构、卡片边界、隐私、版本、独立性和去重决定。
- 附件证据：第二份真实脱敏列表复验样本 `m2a2-20260810T0629581-13a7f92ec7e9`、`captured_at=2026-08-10T06:29:58.101Z`、SHA-256 `0e12b52a5b505f8ff47c1d34f6df04da08a9d5a6c7f82ef3306a16f9f26f9f36`，页面为 `candidate_list`，卡片边界有效，识别 16 张可见卡片且隐私通过。
- 当前结论：持久化 COUNT_ONLY 有效样本数为 2；`list_calibration_status = COMPLETE`；规范化计数范围为 `[CURRENT_VISIBLE_CANDIDATE_LIST]`；不再要求第 3 份列表样本；真实 selector 未冻结，M2-B 未授权。

### M2-A.2：候选人详情页只读 DOM 校准准备

- 状态：`M2_A2_CANDIDATE_DETAIL_READONLY_CALIBRATION_READY`
- 日期：2026-08-10
- 完成条件：列表 COUNT_ONLY 子阶段已闭合；Side Panel 提供 `CURRENT_VISIBLE_CANDIDATE_DETAIL` 详情页只读校准选项；详情报告只输出详情根、字段白名单、字段状态和结构形状等脱敏证据，不输出字段值、真实 selector、候选人 ID、联系方式、完整 DOM 或页面正文。
- 当前结论：`detail_calibration_status = WAITING_FOR_FIRST_MANUAL_SAMPLE`；`valid_candidate_detail_sample_count = 0`；`REAL_BOSS_CANDIDATE_DETAIL_MANUAL_TEST = NOT_RUN`；等待用户手动打开一个候选人详情页或详情浮层后导出第一份脱敏详情报告。

### M2-A.2：候选人详情根唯一化与字段结构探针

- 状态：`M2_A2_CANDIDATE_DETAIL_ROOT_FIELD_PROBE_READY`
- 日期：2026-08-10
- 完成条件：首份详情报告被归类为 observation-only；详情根算法只在严格祖先链和最大字段覆盖平台唯一时合格；跨 frame、不相交根或无法唯一选择时失败关闭；字段证据只输出结构候选和脱敏计数，不输出 selector observation、字段值或候选人文本。
- 当前结论：`detail_observation_sample_count = 1`，`detail_root_qualified_sample_count = 0`，`detail_field_qualified_sample_count = 0`，`real_selector_frozen = false`；下一步等待用户重新加载扩展后导出一份新的 `CURRENT_VISIBLE_CANDIDATE_DETAIL` 手动复验报告。

### M2-A.2：候选人详情字段探针修复

- 状态：`M2_A2_CANDIDATE_DETAIL_FIELD_PROBE_REMEDIATION_READY`
- 日期：2026-08-11
- 完成条件：保留 `candidate-detail-root-ancestor-chain-v2` 详情根算法和既有计数；字段结构算法升级为 `candidate-detail-field-structural-assignment-v3`；字段探针按 discovery -> label/value relation -> shape classifier -> global assignment 分层处理；仅值形状命中、父容器聚合文本、无唯一 label-value 关系和共享候选必须失败关闭；字段证据继续只输出固定枚举、计数和布尔。
- 当前结论：最新真实详情观察样本 `m2a2-20260811T0134573-ad229dda3f96` 使 `detail_root_qualified_sample_count = 1`，但字段结构仍不足；当前 `detail_observation_sample_count = 2`，`detail_field_qualified_sample_count = 0`，`real_selector_frozen = false`。后续已由“候选人详情浮窗作用域防护”接续，下一步只等待详情浮窗复验报告。

### M2-A.2：候选人详情浮窗作用域防护

- 状态：`M2_A2_CANDIDATE_DETAIL_OVERLAY_SCOPE_GUARD_READY`
- 日期：2026-08-11
- 完成条件：扫描器升级为 `m2a-readonly-scanner-v7`；列表基底与详情浮窗拆成正交维度；`candidate_list` 不再阻断详情浮窗探测；字段 v3 只在唯一合格详情根存在时运行；无详情根、根候选不合格或根歧义时返回 `NOT_RUN_NO_QUALIFIED_DETAIL_ROOT`；列表闭合后样本隔离为 `post_completion_list_observation`，不增加第三份有效列表样本。
- 附件证据：详情浮窗样本 `m2a2-20260811T0134573-ad229dda3f96` / SHA-256 `12ec7e65777a4f1b41c6917ad82a5601819128811378afac6913fd366049fb29` 证明唯一详情根可观察；列表闭合后样本 `m2a2-20260811T0220519-4db7e6c90e1b` / SHA-256 `fe97a466718c55defea20ab8a631039d9b7c532b386ad64b10c6284c1ee05505` 保留但不计数；详情人工场景但未观察到浮窗的样本 `m2a2-20260811T0224498-e2ab9ee5e35f` / SHA-256 `f487873eaaad08e275f694e48aa6db9c342c60ee939305690a16ca744b179306` 证明无合格根时应失败关闭。
- 当前结论：`valid_count_only_sample_count = 2`，`post_completion_list_observation_count = 1`，`detail_observation_sample_count = 2`，`detail_root_qualified_sample_count = 1`，`detail_field_qualified_sample_count = 0`，`real_selector_frozen = false`；下一步只等待用户重新加载扩展后导出一份新的 `CURRENT_VISIBLE_CANDIDATE_DETAIL` 详情浮窗只读复验报告。

### M2-A.2：候选人详情浮窗成对差分探针

- 状态：`SUPERSEDED_BY_M2_A2_PAIRED_OVERLAY_CANDIDATE_CONVERGENCE_READY`
- 日期：2026-08-11
- 完成条件：扫描器升级为 `m2a-readonly-scanner-v8`；新增点击前 baseline 与点击后 after 成对捕获；baseline 拒绝已可见详情；after 校验同一 frame/document 连续性；新增结构差分只输出脱敏枚举和计数；列表卡片、卡片后代、列表聚合容器、app shell 和 baseline 卡片家族形状必须硬排除；只有通过者以 `root_input_mode = paired_delta_candidates` 转发给详情根 v2；paired diagnostic 不计入任何有效样本。
- 当前结论：该阶段已由“paired overlay 候选收敛与审计闭环”接续；旧 v1 paired 探针证明 transport 设计可行，但真实 paired 诊断暴露候选链路账本不闭合，不能再要求用户重复同一种旧 capture。

### M2-A.2：paired overlay 候选收敛与审计闭环

- 状态：`M2_A2_PAIRED_OVERLAY_CANDIDATE_CONVERGENCE_READY`
- 日期：2026-08-11
- 完成条件：扫描器升级为 `m2a-readonly-scanner-v9`；paired 探针升级为 `candidate-detail-overlay-paired-delta-probe-v2`；raw delta 候选经过 hard exclusion、frame-local region projection、leaf-to-region collapse 和 root forwarding map 后才成为详情根 v2 输入；完整候选账本覆盖每个 raw delta terminal outcome；audit cap 只影响导出并显式给出 total/exported/omitted/truncated；root actual input 与 legacy hard-exclusion-passed 语义分开；pre-root hint 不运行、不读取、不产生 field v3 输出；completed paired diagnostic 不再要求同一种 capture。
- 附件证据：真实 paired 诊断样本 `m2a2-20260811T0516265-f831f28b61bf` / SHA-256 `d50b8674c0cd25d7b5c673ca9152f0b82cb7fc069c82dffada18b3f099128592` / `captured_at=2026-08-11T05:16:26.530Z` 证明 paired 会话、连续性和 delta 成功，但旧报告缺少 `105 -> 101 -> 40/36 -> 8` 闭合账本。正向 root v2 对照样本为 `m2a2-20260811T0134573-ad229dda3f96` / SHA-256 `12ec7e65777a4f1b41c6917ad82a5601819128811378afac6913fd366049fb29`；无合格根回归样本 SHA-256 `2d5c11e427354f8e8760fdb821aac0d0fe332a628f966abeb71c0ff83d978b71` 保证 field v3 不越过门禁。
- 当前结论：`valid_count_only_sample_count = 2`，`post_completion_list_observation_count = 1`，`detail_observation_sample_count = 2`，`detail_root_qualified_sample_count = 1`，`detail_field_qualified_sample_count = 0`，`REAL_BOSS_CANDIDATE_DETAIL_OVERLAY_PAIRED_MANUAL_RETEST = NOT_RUN`，`real_selector_frozen = false`；下一步只等待用户重新加载扩展后执行一次详情浮窗点击前后成对复验。

## 下一步

- [x] 定义项目目标、用户和成功标准
- [x] 确认项目类型与技术栈
- [x] 确认本地运行入口
- [x] 确认测试与构建命令
- [x] 建立本地可视化控制台：配置、启动/停止、登录确认、状态、日志和风险提示
- [x] 建立普通 Chrome/Edge 扩展：检测当前 BOSS 标签页并向本地面板登记连接
- [x] 接入扩展命令队列与初筛/详情关键词匹配演练
- [x] 将扩展任务切换为直接在当前 BOSS 页面执行，并同步页面浮层事件到面板
- [x] 风控/页面异常停止时写入 `runtime/stop_report.json`
- [x] 增加扩展“采集页面控件”按钮，保存安全 DOM 摘要到 `runtime/dom_probe.json`
- [x] M1：候选人可见资料标准化、硬筛、AI 一次筛选、缓存、`ExtensionRunner` 接入和 `READY_TO_GREET` 状态
- [x] M1-R：完成安全封口最终验证和本地提交
- [x] M2-A.1：完成只读 DOM 校准采集、脱敏导出、M1 dry-run 协议和本地提交
- [x] M2-A.1R：完成单体扩展架构纠偏、Side Panel 冻结和本地提交
- [x] M2-A.2 第一轮：完成只读 DOM selector 证据增强、多样本聚合框架和 Side Panel 状态展示
- [x] M2-A.2 中文显示层：正常界面中文化，技术原值移入默认收起详情区
- [x] M2-A.2 边界修复：卡片边界、页面状态、相对控件和场景化独立样本升级为 v3
- [x] M2-A.2 叶节点误判修复：只读校准扫描器升级为 v4 祖先边界算法，隔离错误 scanner-v3 样本
- [x] M2-A.2 background onAlarm 修复：移除当前阶段对 alarms 调度的依赖，补足 background VM 启动和 `GET_STATUS` 回归
- [x] M2-A.2 COUNT_ONLY 卡片边界修复：候选人列表页只统计卡片实例、可信可见数量和每卡 `0/1` 控件；详情字段不在列表页提取
- [x] M2-A.2 推荐/最新激活场景标签分类修复：只接受唯一激活安全场景 tab，冲突或无法判断时 fail closed
- [x] M2-A.2 激活场景标签证据探针：导出脱敏有限证据，等待下一份人工探针报告
- [x] M2-A.2 当前可见候选人列表统一场景：推荐/最新 subtype 降级为诊断，当前 scope 使用 `CURRENT_VISIBLE_CANDIDATE_LIST`
- [x] M2-A.2 候选人详情根唯一化与字段结构探针：旧详情观察样本不计入根/字段合格样本，等待下一份详情复验
- [x] M2-A.2 候选人详情字段探针修复：字段结构算法升级为 v3，等待真实详情字段复验
- [x] M2-A.2 候选人详情浮窗作用域防护：列表基底和详情浮窗正交建模，字段探针只在唯一合格详情根内运行，列表闭合后样本隔离
- [x] M2-A.2 候选人详情浮窗成对差分探针：新增点击前 baseline、点击后 after、列表卡片硬排除和详情根 v2 转发诊断；paired diagnostic 不计数
- [x] M2-A.2 paired overlay 候选收敛与审计闭环：raw delta 收敛为 frame-local region root 输入，账本/audit/root/field 状态闭合，completed paired diagnostic 不再要求同一种 capture
- [ ] 为直接插件任务增加明确的 `run_id` 和中断恢复策略；未确认候选人进度前不自动重放，避免重复打招呼
- [ ] 将页面控件定位收紧为唯一且有作用域的匹配，无法唯一定位时立即停止
- [x] 用户已完成当前可见候选人列表闭合所需的只读复验；列表子阶段保持 `valid_count_only_sample_count = 2`，后续列表样本只作为观察样本隔离。
- [x] M2-A.2 候选人详情可见字段读取：新增 `candidate_visible_fields.v1` 产品字段链，Side Panel 能展示合成详情字段，脱敏报告和导出 JSON 不包含字段值。
- [x] M2-A.2 候选人详情可见字段内存 pipeline 修复：paired-after envelope 显式分离 `redacted_report`、`candidate_visible_fields` 和 `candidate_visible_fields_pipeline`，字段值只进 background volatile memory 和当前 Side Panel 展示，pipeline 只记录计数和布尔/枚举。
- [x] M2-A.2 候选人详情可见字段分区解析修复：产品字段 extractor 改为 section-first，期望字段只来自求职期望区，教育/工作/项目/未知区域默认不得污染期望字段。
- [x] M2-A.2 候选人详情嵌套 section discovery 修复：短标题锚点、局部 wrapper / DOM interval 边界、HEADER 截止和 UNKNOWN 回退已离线验证。
- [x] M2-A.2 候选人详情真实 DOM 候选生成修复：字段标签行不再误作 section heading，HEADER 截止以 section wrapper 起点为准，明确标签后才走 label/value 兼容，工作/项目/教育经历 article/card token 已离线验证。
- [x] M2-A.2 最小可见候选人字段读取器：候选人详情按小语义区读取基本信息、求职期望、个人描述、工作/项目/教育经历；缺失字段逐项显示未读取，字段值不写入 `chrome.storage.*`、脱敏报告、导出 JSON、日志、SQLite 或项目文档。
- [x] M2-A.2 真实候选人字段读取调用链修复：新增 Side Panel “读取当前候选人详情”按钮，经 background -> 当前 BOSS tab content script -> 真实最小语义字段读取器 -> background volatile memory -> 当前 Side Panel 渲染，不依赖 paired-before/after、结构诊断或 selector 冻结。
- [ ] 用户重新加载扩展，手动打开一个当前可见候选人详情浮窗，点击一次“读取当前候选人详情”，执行真实 Chrome 字段显示复验；不再导出新的 `dom_calibration_report.v5` 或 `dom_structure_diagnostic.*`，不得点击打招呼、交换简历或下载简历。
- [ ] 根据真实页面 DOM 校准岗位/城市控件、系统筛选面板、候选人可见字段、详情弹窗、沟通列表和下载控件选择器
- [ ] 用户确认真实 DOM 和演练结果后，再设计并实现带明确授权的真实发送切片

## 分阶段实施

### M1：候选人采集、硬筛、AI 一次筛选与结果缓存

- [x] 定义候选人可见资料模型 `CandidateVisibleProfile`。
- [x] 定义候选人键和岗位键：平台稳定 ID 优先，fallback 指纹次之；岗位使用内部 `job_key`。
- [x] 实现配置化三值硬筛：地点、学历、年限、期望岗位关键词和薪资；年龄自动筛选冻结。
- [x] 实现 `FakeAIProvider` 与 `OpenAICompatibleProvider`。
- [x] 实现严格 AI 输出校验和失败保守处理。
- [x] 实现 SQLite 持久化缓存、完整缓存键和 `AI_PENDING`/`AI_ERROR` 手工恢复。
- [x] 实现 M1 状态机到 `READY_TO_GREET` 为止。
- [x] 实现 `config.py` 的 M1 配置结构和 `config.example.json` 示例。
- [x] 将 `ExtensionRunner` dry-run 路径接入 M1 服务，只对 `READY_TO_GREET` 生成预览。
- 验收：硬筛失败/复核不调用 AI；PASS 调用一次 AI；重复缓存不重复调用；AI 输入不包含完整简历、联系方式或认证信息；AI 错误不能默认通过；runner dry-run 不发送真实消息。

### M2：只对通过者打招呼并记录状态

- [x] 将扩展命令桥 `inspect_candidate` 输出映射到 `CandidateVisibleProfile`，真实字段缺失处继续标记 `UNKNOWN`。
- [x] `ExtensionRunner` 接入 M1 服务，在启用 M1 时替换关键词通过标准。
- [x] 直接插件页面内 dry-run 在真实字段未校准时 fail closed，不再通过关键词产生正常打招呼预览。
- [x] M2-A.1：扩展只读扫描生成 `dom_calibration_report.v1`，不冻结真实 selector；扩展只显示 Python M1 v1 协议返回的预览许可。
- [x] M2-A.1R：Side Panel 冻结为唯一正式控制台，清理本地面板正式入口。
- [x] M2-A.2 第一轮：扩展只读扫描曾生成 `dom_calibration_report.v2` 证据报告，并用 `calibration_evidence.js` 聚合多次人工样本；证据不足时保持 `CALIBRATION_EVIDENCE_INSUFFICIENT`。
- [x] M2-A.2 边界修复：扩展只读扫描升级为 `dom_calibration_report.v3`；v1/v2 旧样本保留但不计入当前证据；人工安全场景与扫描页面状态不一致时不计入独立样本。
- [x] M2-A.2 叶节点误判修复：扩展只读扫描升级为 `dom_calibration_report.v4`；旧 scanner-v3 错误边界样本保留但隔离，不计入当前证据；边界无效时显示未知卡片数。
- [x] M2-A.2 COUNT_ONLY 修复：扩展只读扫描升级为 `dom_calibration_report.v5`，列表页不再提取候选人详情字段，旧 v4 祖先算法样本保留但不计入 COUNT_ONLY 证据。
- [x] M2-A.2 推荐/最新激活场景分类修复：只用唯一激活安全场景 tab 判定子场景，避免路径或非激活文字误判。
- [x] M2-A.2 激活场景标签证据探针：`scene_tab_activation_probe.v1` 只导出安全枚举和计数，不改变生产分类。
- [x] M2-A.2 当前可见候选人列表统一场景：`CURRENT_VISIBLE_CANDIDATE_LIST` 成为 COUNT_ONLY 样本计数 scope，推荐/最新 subtype 不再是计数前置条件。
- [x] M2-A.2 当前可见候选人列表 COUNT_ONLY 校准收口：第二份真实脱敏列表复验已计入，`valid_count_only_sample_count = 2`，列表子阶段 `COMPLETE`。
- [x] M2-A.2 候选人详情根唯一化与字段结构探针：`DETAIL_ROOT_OBSERVED_NOT_FROZEN` 旧详情样本只计为观察样本；新增根/字段合格拆分计数与失败关闭回归。
- [x] M2-A.2 候选人详情字段探针修复：字段结构算法升级为 v3；最新真实详情观察样本使根合格数为 1，但字段合格数仍为 0。
- [x] M2-A.2 候选人详情浮窗作用域防护：扫描器升级为 v7，字段探针增加唯一详情根门禁，列表闭合后观察样本不再计入有效列表样本。
- [x] M2-A.2 候选人详情浮窗成对差分探针：扫描器升级为 v8，新增 baseline/after 成对结构校准、列表卡片硬排除和 root v2 转发审计；不自动点击、不计数、不冻结 selector。
- [x] M2-A.2 paired overlay 候选收敛与审计闭环：扫描器升级为 v9，paired 探针升级为 v2，新增 region convergence、candidate ledger、audit truncation、root forwarding map 和 root/field dependency audit；不自动点击、不计数、不冻结 selector。
- [x] M2-A.2 field trace summary closure：`(20)` 有效 paired 复验后，补 detector 级拒绝账本、普通 document discovery shadow diagnostic 和 current retest summary 同步；不放宽字段规则、不计数、不冻结 selector。
- [x] M2-A.2 候选人详情可见字段读取：当前最新产品入口为 Side Panel 手动按钮直接调用 content script 中的真实最小语义字段读取器，字段只进入 background volatile memory 和当前 Side Panel 展示，真实字段值不进入 `chrome.storage.*`、脱敏报告或导出 JSON。
- [x] M2-A.2 候选人详情可见字段分区解析修复：`candidate_visible_fields.v1` 先建立详情 section map，再按字段允许来源、字段形状和冲突消解写入会话 payload；`candidate_visible_fields_pipeline.v1` 只新增脱敏 parser 计数。
- [x] M2-A.2 候选人详情真实 DOM 候选生成修复：产品字段 extractor 支持无标签经历卡片、项目经历和教育经历会话 payload，重复候选在提交前去重，字段值仍不进入脱敏报告。
- [ ] 用户重新加载扩展，手动打开一个当前可见候选人详情浮窗，点击一次“读取当前候选人详情”，执行真实 Chrome 字段显示复验；不得继续导出结构诊断 JSON，不得点击打招呼、交换简历或下载简历。
- [ ] dashboard 显示硬筛、AI 和缓存复用状态。
- [ ] 真实 DOM 字段校准后，直接插件页面内 dry-run 仅对生产 `READY_TO_GREET` 候选人生成打招呼预览。
- [ ] 设计真实打招呼授权开关和状态记录，只允许 `READY_TO_GREET` 消耗 BOSS 招呼次数。
- 验收：直接插件 dry-run 只有 `READY_TO_GREET` 生成预览；真实发送默认关闭；打开真实发送前必须有真实 DOM 证据、用户授权和小批量验收标准。

### M3：回复识别和交换简历流程

- [ ] 识别候选人回复和平台允许交换简历状态。
- [ ] 仅在明确回复或允许交换状态后申请简历。
- 验收：状态机禁止跳过回复/授权条件。

### M4：授权简历获取与一个通知渠道

- [ ] 定义统一通知接口。
- [ ] 第一版只实现飞书或企业微信之一。
- [ ] 推送候选人资料、AI 初筛结论和授权简历。
- 验收：未授权接收方无法推送；通知记录写入审计。

### M5：运行限制、风控、审计和完整闭环

- [ ] 限额、冷却、停止报告、审计记录和归档状态覆盖完整流程。
- [ ] 验证码、登录失效、访问频繁、账号异常和页面结构不确定时停止。
- 验收：完整 dry-run 闭环和关键异常路径测试通过。

## 任务规则

任务完成后补充实际验证证据；如果某项尚未验证，保持 `UNKNOWN`，不要用猜测填充。

### M2-A.2：列表 hard-negative、field trace 与 paired 状态持久化

- 状态：`M2_A2_LIST_HARD_NEGATIVE_FIELD_TRACE_STATE_FIX_READY`
- 完成条件：纯列表 document discovery 不得产生 `UNIQUE_QUALIFIED`；field v3 输出脱敏守恒 trace 但不改变字段识别规则；paired complete 状态从 report、storage、runtime、GET_STATUS 和 Side Panel 汇总中不再丢失；历史 paired completion 与当前实现复验状态分离。
- 当前结论：`valid_count_only_sample_count = 2`，`post_completion_list_observation_count = 1`，`detail_observation_sample_count = 3`，`detail_root_qualified_sample_count = 2`，`detail_field_qualified_sample_count = 0`，`historical_paired_diagnostic_evidence_obtained = true`，`current_implementation_manual_retest_completed = false`，`REAL_BOSS_CURRENT_IMPLEMENTATION_PAIRED_MANUAL_RETEST = NOT_RUN`，`real_selector_frozen = false`。
- 验证：80 项 `unittest`、`compileall`、两个 Node 合约测试、14 个扩展 JS `node --check`、2 个 tracked JSON 解析、Manifest 权限、安全/隐私扫描、`git diff --check` 和 `REAL_SEND_NOT_AUTHORIZED_M2B` 总闸均通过；真实 BOSS 当前实现 paired retest 仍为 `NOT_RUN`。
- 下一步：用户重新加载扩展后，只做一次“记录点击前结构 -> 手动打开详情 -> 记录点击后结构”的 paired manual retest，导出脱敏 JSON 和 Side Panel 状态；不得进入 M2-B。

### M2-A.2：field trace summary closure

- 状态：`IMPLEMENTED_LOCAL_VERIFICATION_PENDING`
- 完成条件：`(20)` 暴露的顶层/summary next 状态分叉被修复；field trace 输出三个 structural detector 的逐级脱敏拒绝账本且每个 detector 守恒；paired baseline/after 输出不计数的普通 `document_discovery` presence guard shadow；字段 v3 接受规则保持不变。
- 当前结论：`(20)` SHA-256 `f09852fb2269e8baf57a02161364076ccb72a53fdb7d6fbf67f9ba12521b6cc9` 为有效 paired 复验，主链为 `62 -> 5 -> 57 -> 1 -> root accepted 1`，字段链为 `61 discovered -> 0 structural -> 0 classified -> 0 assigned`；权威计数仍为 `2 / 1 / 3 / 2 / 0`，`real_selector_frozen=false`。
- 验证：已由后续 detector v2 / layout shadow 本地验证接续；原 final paired manual retest 已被 layout shadow paired manual retest 取代。
- 下一步：用户重新加载扩展后只执行一次 layout shadow paired manual retest；成功报告仍不得进入 M2-B。

### M2-A.2：detector v2 账本、计数语义与 layout shadow 诊断

- 状态：`M2_A2_DETECTOR_LEDGER_UI_SEMANTICS_LAYOUT_SHADOW_READY`
- 完成条件：field trace detector 账本升级为 v2，`detector_attempt_count` 明确为 `node_detector_outcome_total` 且满足 `discovered * 3`；Side Panel 技术行区分当前 attempt、paired 诊断和最近一次权威详情扫描计数；新增 layout shadow detector 只输出脱敏诊断，不影响字段 v3 权威 pipeline。
- 当前结论：`(21)` SHA-256 `a837999c0d78d8a51fc3cba4faee9a6ec1bdbec75ea4ff79b5bc8b97c84cdb1e` 已证明 paired/root/field trace 主链和 presence guard shadow 闭合；字段链仍为 `76 discovered -> 0 structural -> 0 classified -> 0 assigned`，本轮不放宽字段接受规则。
- 当前计数：`valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0`、`real_selector_frozen=false`。
- 验证：本轮本地验证通过，详见 [[Session Log]] 最新条目；layout shadow paired manual retest 仍为 `NOT_RUN`。
- 下一步：用户重新加载扩展后只执行一次“记录点击前结构 -> 手动打开详情 -> 记录点击后结构”的 layout shadow paired manual retest，导出脱敏 JSON；不得点击打招呼、交换简历或下载简历，不进入 M2-B。

### M2-A.2：候选人详情可见字段读取与内存 pipeline 修复

- 状态：`CANDIDATE_VISIBLE_FIELDS_MEMORY_PIPELINE_FIXED_OFFLINE`
- 完成条件：paired-after 的唯一合格详情根能生成独立 `candidate_visible_fields.v1`；scanner 成功结果显式分离 `redacted_report`、字段 payload 和 `candidate_visible_fields_pipeline.v2`；字段值只进入 background volatile memory 和当前 Side Panel 展示；pipeline 只记录计数/布尔/枚举；`last_redacted_calibration_report.v5`、paired 导出 JSON、detector trace、layout shadow audit、日志、SQLite、文件和项目文档不包含真实字段值。
- 当前结论：根因是字段值在 evidence 构造阶段被转成脱敏结构枚举和计数后丢弃，产品界面没有字段值来源；当前实现修复产品字段 extractor、content/background 独立 payload、background 内存存取、清空动作、pipeline 计数链和 Side Panel “候选人详情”分组展示，并禁止字段值写入 `chrome.storage.*`。
- 验证：当前离线验证以 [[Session Log]] 最新条目为准；真实 Chrome 字段显示验收仍为 `REAL_CHROME_FIELD_RETEST_NOT_RUN`。
- 当前计数：本轮不改变 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0` 和 `real_selector_frozen=false`。
- 下一步：用户只需重新加载扩展，手动打开一个当前可见候选人详情浮窗，点击一次“读取当前候选人详情”，确认 Side Panel 字段显示；不再导出新的结构诊断 JSON，不得进入 M2-B。

### M2-A.2：候选人详情可见字段 section-first parser 修复

- 状态：`REAL_DOM_SECTION_PARSER_FIXED_OFFLINE`
- 完成条件：产品字段读取先构建详情 section map，再按字段允许来源、字段专属形状和冲突消解写入 `candidate_visible_fields.v1`；教育经历、工作经历、项目经历和未知区域不得进入期望城市、期望岗位、期望行业或期望薪资；pipeline 只新增脱敏 parser 计数。
- 当前结论：已确认旧 extractor 的风险点在 `extractHeaderSummaryFields()` + `visibleLabelValuePairs()` 的全根 label/value 聚合，以及期望字段过宽 validator；本轮改为 section-first、field-second、默认拒绝。
- 验证：新增合成 DOM 回归覆盖教育经历不得映射到期望字段、多相邻区块正向提取、只有教育经历无求职期望时不产生期望字段，以及 standalone 链路保留 parser 计数；完整本地验证见 [[Session Log]] 最新条目。
- 当前计数：本轮不改变 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0` 和 `real_selector_frozen=false`。
- 下一步：唯一下一步仍是用户手动打开详情后点击一次“读取当前候选人详情”做真实 Chrome 字段显示复验；不得继续离线增加 shadow 诊断，不得进入 M2-B。
### M2-A.2：候选人详情嵌套 section discovery 修复

- 状态：`REAL_DOM_SECTION_DISCOVERY_FIXED_OFFLINE`
- 完成条件：在唯一合格详情根内发现任意合理嵌套深度的短受控 section 标题锚点；建立不跨越其他标题的局部 wrapper 或同流 DOM interval 边界；HEADER 只覆盖首个正文标题之前；正文标题后的不可靠候选进入 `UNKNOWN_SECTION`；字段允许来源和 shape validator 保持 fail closed。
- 当前结论：真实 Chrome 第三次 paired 验收暴露 `section_count = 1`、`header_candidate_count = 19`、`accepted_field_count = 0`，根因是旧 `candidateVisibleSemanticHeadingElement()` 只看浅层直接子节点，`buildCandidateVisibleSectionMap()` 没有独立标题锚点发现和正文 interval 归区能力。当前离线实现已修复嵌套标题、父容器误识别、DOM interval fallback 和 HEADER 截止。
- 计数：`candidate_visible_fields_pipeline.v1` 新增 `heading_probe_candidate_count`、`recognized_heading_count`、各 section heading count、`deduplicated_heading_count`、`section_boundary_local_wrapper_count`、`section_boundary_dom_interval_count` 和 `section_discovery_failed_reason`；全部为计数或受控枚举，不包含标题原文、字段值、selector 或 DOM。
- 验证：新增合成 DOM 回归覆盖嵌套标题行、含图标/按钮噪声的标题、跨多区大父容器负向、DOM 顺序 fallback、独立右栏不串区、HEADER 截止、教育经历不得污染期望字段，以及 content/background/session/status/Side Panel 新计数透传。
- 当前计数：本轮不改变 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0` 和 `real_selector_frozen=false`。
- 下一步：用户只执行一次真实 Chrome 手动按钮字段显示复验；不得提前重复采样、不得进入 M2-B。

### M2-A.2：候选人详情真实 DOM 候选生成与结构适配修复

- 状态：`REAL_DOM_CANDIDATE_GENERATION_FIXED_OFFLINE`
- 完成条件：在已识别唯一详情根和 section map 后，产品字段 extractor 能从真实 DOM 形态中的 header token、求职期望 token、个人描述正文、工作经历、项目经历和教育经历生成会话级字段 payload；字段标签行不得被误识别为 section heading；重复 label/value 候选不得污染统计或触发歧义删除。
- 当前结论：本轮修复了字段标签行参与 heading 合成、HEADER 截止点使用 heading leaf 而非 section wrapper、两子节点兼容路径未校验明确字段标签、项目标题被误归入描述、无标签经历卡片缺少结构化 payload 的问题。字段结构证据 v3、layout shadow、paired/root、COUNT_ONLY 和 selector 冻结状态均不改变。
- 验证：新增合成真实形态 DOM 回归覆盖 header、求职期望、个人描述、工作经历、项目经历和教育经历会话级提取；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 已通过。完整验证见 [[Session Log]] 最新条目。
- 当前计数：本轮不改变 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0` 和 `real_selector_frozen=false`。
- 下一步：用户只执行一次真实 Chrome 手动按钮字段显示复验，确认 Side Panel “候选人详情”区显示当前可见字段；不得提前重复采样、不得点击打招呼、不得交换或下载简历、不得进入 M2-B。

### M2-A.2：HEADER 身份区与正式 parser v2 账本修复

- 状态：`DONE_OFFLINE_WAITING_REAL_CHROME_RETEST`
- 完成：正式产品 parser 增加 `HEADER_IDENTITY_ZONE`，操作控件和操作语义在候选生成前排除，同行摘要 token 可独立识别姓名、年龄、学历、工作年限和求职状态。
- 完成：`candidate_visible_fields_pipeline.v2` 统一 extract/content/background-memory/status/panel/redacted report 匿名计数链，并与 legacy `field_evidence.field_pipeline_trace` 明确分离。
- 验收：离线 Node DOM 和 standalone 扩展测试覆盖真实形态 HEADER + 操作栏、操作 span 伪装、无身份结构 fail-closed、同行摘要变体、多 section 隔离、redacted report 匿名账本和隐私阻断；真实 Chrome 验收仍为 `REAL_CHROME_FIELD_RETEST_NOT_RUN`。
- 下一步：只允许一次真实 Chrome 手动按钮字段显示复验；不得重复结构诊断采样、不得进入 M2-B。

### M2-A.2：一次性脱敏 DOM 结构诊断样本导出

- 状态：`ONE_TIME_REDACTED_DOM_STRUCTURE_DIAGNOSTIC_READY`
- 完成条件：Side Panel 提供一次性“导出一次脱敏结构样本”按钮；background 只在 M2-A.2、paired evidence ready、context continuous、唯一合格详情根为 1、当前激活 BOSS HTTPS 标签页且 content script 支持诊断时放行；content script 只在当前唯一合格详情根子树内生成 `dom_structure_diagnostic.v1`。
- 当前结论：导出报告只包含匿名标签、父子层级、节点顺序、可见/交互枚举、role/aria/text 类型、section/identity 候选关系和每份报告加盐短 class token hash；不包含原始文本、真实 class/id、selector、DOM path、坐标、HTML、Cookie、Token、Storage 或字段值。成功后只持久化 `redacted_dom_structure_diagnostic_v1_consumed=true`，不保存报告或节点。
- 验证：离线 Node DOM 测试覆盖 schema、结构守恒、隐私哨兵、节点上限 fail-closed 和 class hash 每报告加盐；standalone 扩展测试覆盖一次导出、二次拒绝、失败不消耗、来源不允许、paired provenance 不足、Manifest 权限不扩张和不生成 `ready_to_greet`。完整验证见 [[Session Log]] 最新条目。
- 当前计数：本轮不改变 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0` 和 `real_selector_frozen=false`。
- 下一步：该 one-shot 诊断历史保留；当前下一步已切换为点击“读取当前候选人详情”的真实 Chrome 字段显示复验，不再继续导出结构诊断 JSON，不得进入 M2-B。
### M2-A.2：扩展范围脱敏 DOM 结构诊断 v2

- 状态：`EXPANDED_REDACTED_DOM_STRUCTURE_DIAGNOSTIC_V2_READY`
- 完成条件：Side Panel 提供独立一次性“导出一次扩展范围脱敏结构样本”按钮；v2 不复用、不清除、不覆盖 v1 consumed 状态；background 只在 M2-A.2、paired evidence ready、context continuous、唯一合格详情根为 1、当前激活 BOSS HTTPS 标签页且 content script 支持 v2 时放行；content script 从 v1 当前根向上选择同时包含身份摘要、正式详情区块和 v1 根的最小安全共同祖先。
- 当前结论：v2 报告固定为 `dom_structure_diagnostic.v2`、`diagnostic_only=true`、`counts_for_evidence=false`、`real_selector_frozen=false`；只输出匿名节点、父子关系、顺序、可见/交互、role/aria/class signal、直接文本类型枚举、正式 section subtype、relationship enum 和每份报告加盐短 class hash；不输出原始文本、真实 class/id、selector、DOM path、坐标、HTML、Cookie、Token、Storage、字段值或 salt。
- 保持不变：正式字段 parser、详情根算法、paired overlay、layout shadow、COUNT_ONLY 计数、校准证据聚合、selector 冻结状态、Manifest 权限和 M2-B 授权均不改变。
- 验证：新增离线 Node DOM 测试覆盖 v1 错根 + 左侧详情 + 最小共同祖先、direct-text 聚合污染隔离、正式 section heading 与经历条目区分、身份簇 fail-closed、section 缺失 fail-closed、app shell 拒绝、节点上限、class hash 每报告加盐和隐私哨兵；standalone 扩展测试覆盖 v1/v2 one-shot 隔离、v2 成功后二次拒绝、失败不消耗、并发只允许一个请求进入捕获、失败响应不透传原始 payload、Manifest 权限不扩张和不生成 `ready_to_greet`。
- 当前计数：本轮不改变 `valid_count_only_sample_count = 2`、`post_completion_list_observation_count = 1`、`detail_observation_sample_count = 3`、`detail_root_qualified_sample_count = 2`、`detail_field_qualified_sample_count = 0` 和 `real_selector_frozen=false`。
- 下一步：v2 one-shot 诊断历史保留；当前下一步已切换为点击“读取当前候选人详情”的真实 Chrome 字段显示复验，不再继续导出结构诊断 JSON，不得进入 M2-B。

### M2-A.2：v2 导出点击控制链修复

- 状态：`V2_DIAGNOSTIC_EXPORT_CLICK_PIPELINE_FIXED_OFFLINE`
- 完成条件：Side Panel v2 按钮绑定一次；点击后同步进入 `CHECKING_STATE`；先查询 one-shot 状态，再发起 v2 捕获；成功响应经过 schema/隐私校验和本地 Blob 下载触发；所有 runtime、无响应、超时、协议、schema、隐私和下载失败路径都渲染固定错误码；Side Panel 重开时能按 `AVAILABLE`、`REQUEST_IN_PROGRESS`、`CONSUMED`、`STATE_UNAVAILABLE` 恢复按钮状态。
- 当前结论：用户真实点击无反馈的首个确认断点在旧 Side Panel v2 click handler：它先设置 in-flight 并禁用按钮，再直接等待 `EXPORT_REDACTED_DOM_STRUCTURE_SAMPLE_V2`，没有先渲染进度，也没有统一处理 runtime lastError、无响应、超时、异常响应或下载失败。当前已修复为不可静默失败的状态机。
- one-shot 语义：生成报告前失败或并发拒绝不应消耗 v2；报告成功生成后 background 可能已写入 `redacted_dom_structure_diagnostic_v2_consumed=true`，如果本地下载随后失败，不得重置或重采，必须显示 `V2_DIAGNOSTIC_CONSUMED_WITHOUT_CONFIRMED_DOWNLOAD`。
- 保持不变：本轮不改变 v1/v2 consumed 授权次数、v2 scope 规则、正式字段 parser、详情根算法、paired/layout shadow/COUNT_ONLY 证据、权威计数、Manifest 权限、selector 冻结状态或 M2-B 授权。
- 验证：80 项 `unittest`、`compileall`、两个 Node 契约测试、14 个扩展 JS `node --check`、2 个 tracked JSON 解析、Manifest 权限、安全/隐私/动作边界扫描、UTF-8/BOM/连续问号、`git diff --check` 和 `REAL_SEND_NOT_AUTHORIZED_M2B` 总闸均通过；修复后真实 v2 复测仍为 `REAL_V2_RETEST_NOT_RUN`。
- 下一步：用户重新加载扩展后先看 v2 状态；若为 `V2_DIAGNOSTIC_AVAILABLE`，再打开详情并点击一次导出；若为 consumed，停止，等待用户是否追加一次性授权。

### M2-A.3：图形详情截图采集 PoC

- 状态：`GRAPHICAL_CAPTURE_FULL_CHAIN_AUDITED_OFFLINE`
- 完成条件：Side Panel 提供“图形详情采集”独立区域；content script 只在用户点击后创建半透明框选层并返回 viewport 几何；background 仅对当前活动 BOSS tab 调用 `chrome.tabs.captureVisibleTab` 并返回一次性整屏截图响应；Side Panel 负责 schema 校验、按截图像素/viewport 比例裁剪、Blob/Object URL 预览、匿名 segment 元数据原子提交、完成和清除；截图不持久化。
- 已实现：新增并加固图形采集消息协议、content overlay、background volatile capture session、`graphical_detail_capture_response.v1`、Side Panel production orchestrator `runGraphicalCaptureAttempt(snapshot, adapters)`、裁剪预览、segment 原子提交、tab/导航清空、迟到截图响应忽略、Object URL 释放、中文状态和固定 reason code。
- 已实现边界：`DETAIL_DOM_TEXT_ROUTE_ABANDONED`、`LIST_DOM_SUMMARY_ROUTE_RETAINED`、`OCR_NOT_IMPLEMENTED`、`VISION_AI_NOT_IMPLEMENTED`、`CAPTURE_VALUES_VOLATILE_ONLY`、`REAL_SELECTOR_FROZEN_FALSE`、`M2B_NOT_AUTHORIZED`。
- 验证：离线测试覆盖真实 Side Panel DOM `.click()` 到 CAPTURING、background 截图消息、合成 PNG、schema 校验、解码、裁剪、Object URL、segment count `0 -> 1`、预览 `<img>` 出现，以及每个失败阶段 reason code、in-flight 解除、segment 不增加和无静默失败；完整命令见 [[Session Log]] 最新条目。
- 下一步：唯一真实动作是用户重新加载扩展，刷新 BOSS 页面一次，重新打开 Side Panel，手动打开一个候选人详情，框选图形详情正文，点击一次“截取当前屏”，确认先出现“正在截取当前屏…”，随后出现裁剪预览或唯一明确 failure stage + reason code；不得继续 DOM 报告采样，不进入 OCR/AI 或 M2-B。

### M2-A.3：一次性无截图渲染源验证

- 状态：`ONE_TIME_RENDER_SOURCE_PROBE_READY_OFFLINE`
- 完成条件：Side Panel 提供“无截图渲染源验证”独立区域；MAIN world `document_start` 探针默认休眠，只在用户点击开始后观察页面本来发生的同源 Fetch/XHR 和 Canvas 2D `fillText`/`strokeText`；isolated bridge、background 和 Side Panel 只传输匿名计数、布尔和固定枚举；结束验证后只输出唯一结论。
- 已实现：新增 `render_source_probe_main.js`、`render_source_probe_bridge.js`、render source 消息协议、background volatile `render_source_probe_session.v1`、Side Panel 开始/结束/清除按钮和中文状态；支持 `STRUCTURED_RESPONSE_FOUND`、`CANVAS_TEXT_FOUND`、`STRUCTURED_RESPONSE_AND_CANVAS_TEXT_FOUND`、`NO_READABLE_TEXT_SOURCE_FOUND`、`PROBE_FAILED`。
- 已实现边界：`FETCH_XHR_OBSERVATION_READONLY`、`CANVAS_TEXT_OBSERVATION_READONLY`、`RAW_VALUES_NOT_PERSISTED`、`SCREENSHOT_NOT_USED`、`OCR_NOT_USED`、`AI_NOT_USED`、`REAL_SELECTOR_FROZEN_FALSE`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。
- 验证：离线测试覆盖 Fetch/XHR wrapper 原语义、同源 JSON 候选结构归约、无关/非 JSON/超大响应跳过、Canvas 匿名计数和 section heading 枚举、bridge schema/nonce/stale/raw-key 拒绝、background 结论推导、Side Panel 真实 DOM `.click()` 开始/结束链路、storage 禁写和无截图/OCR/AI 调用；完整命令见 [[Session Log]] 最新条目。
- 下一步：唯一真实动作是用户重新加载扩展，刷新 BOSS 页面一次，保持候选人详情关闭并停留在列表，Side Panel 点击“开始一次无截图验证”，手动打开一名候选人详情，等详情完整显示后点击“结束验证并判定”，返回最终结论和匿名计数截图；不得导出 DOM/Network/原始响应/候选人文本，不进入截图、OCR/AI 或 M2-B。

### M2-A.3：候选人详情 Canvas 像素直采

- 状态：`DIRECT_RESUME_CANVAS_CAPTURE_READY_OFFLINE`
- 完成条件：Side Panel 默认提供“Canvas 简历采集”入口；content script 只解析可见唯一 `div#resume > canvas#resume` 并调用 `canvas.toBlob("image/png")`；background 只在 volatile memory 中保存有序图片段；Side Panel 显示多段 Object URL 预览；用户手动滚动后继续采集；不写 Storage、日志、报告或导出文件。
- 已实现：新增 Canvas 消息协议、content Canvas 目标解析和 `toBlob` 采集、background `canvas_detail_capture_session.v1`、in-flight/session/request 门禁、精确重复帧拒绝、大小/总字节限制、撤销/完成/清除、tab/导航清空、Side Panel canonical snapshot 控制和多段预览。
- 已实现边界：`DETAIL_DOM_TEXT_ROUTE_ABANDONED`、`RENDER_SOURCE_TEXT_ROUTE_EXHAUSTED`、`DIRECT_RESUME_CANVAS_PIXEL_ROUTE_SELECTED`、`MANUAL_SCROLL_ONLY`、`CANVAS_SEGMENTS_VOLATILE_ONLY`、`OCR_NOT_IMPLEMENTED`、`VISION_AI_NOT_IMPLEMENTED`、`REAL_SELECTOR_FROZEN_FALSE`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。
- 验证：离线测试覆盖唯一/不可见/零尺寸/越界/多 Canvas 目标解析，`toBlob` 成功、SecurityError、transferred state、空 Blob、错误 MIME、过大、FileReader 失败、非图片 data URL、超时，background segment `0 -> 1`、重复帧拒绝、不同帧追加、撤销、完成、上限、总字节限制，以及真实 Side Panel DOM `.click()` 到 `<img>` 预览链路；完整命令见 [[Session Log]] 最新条目。
- 下一步：唯一真实动作是用户重新加载扩展，刷新 BOSS 页面一次，打开候选人详情，开始 Canvas 简历采集，采集当前简历画面，确认第一段预览，手动向下滚动详情后再采集 2-4 段并完成采集；不得进入 OCR/视觉 AI 或 M2-B。
