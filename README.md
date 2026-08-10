# 014

项目当前定位为 **BOSS AI 初筛助手（AI First Screening）单体 Chromium 扩展**。正式产品形态已经冻结：用户最终只安装和使用一个浏览器扩展，所有岗位配置、筛选规则、页面打开、任务控制、状态和日志都在扩展 Side Panel 内完成。

## 当前状态

- 阶段：M2-A.2 候选人列表 `COUNT_ONLY` 只读校准的推荐/最新激活场景标签分类修复；真实 DOM selector 仍只读采证，不冻结。
- 工作区：`D:\work\014`
- 正式入口：`browser_extension/manifest.json` -> MV3 `side_panel.default_path=side_panel.html`。
- 当前阶段结论：代码层保持 `m2a-readonly-scanner-v6` / `card-boundary-count-only-v2` / `dom_calibration_report.v5`；本轮修复完成标记为 `M2_A2_ACTIVE_SCENE_TAB_CLASSIFIER_FIX_READY`，等待用户重新加载扩展后做激活场景手工复验。
- 已核验附件摘要：两份脱敏 `dom_calibration_report.v5` 均识别 15 张有效卡片。附件 A `sample_id=m2a2-20260810T0131143-15b6f0a747b5`、SHA-256 `f5979845be954470b2a8915f2cc12928fcf738534316c2db90eb175f1f212c86`，为“当前岗位－推荐列表”成功计数样本；附件 B `sample_id=m2a2-20260810T0136167-d96aa00671a3`、SHA-256 `9d66ff82eee86b4417955a99cca1764535413c8d3c54c64b9fbdb25e7f80e9b0`，人工场景为“当前岗位－最新列表”但 scanner 误判为推荐，`scene_match=false` 且未计数。
- 显示层结论：Side Panel 以中文说明 `COUNT_ONLY` 列表提取模式、列表页详情字段无需提取、卡片边界状态、可信可见卡片数和有效 COUNT_ONLY 样本数。
- Python M1、SQLite、Dashboard、`ExtensionRunner`：保留为迁移参考和安全回归证据，不再是最终用户运行前置条件。
- 真实发送、真实 BOSS 自动化操作、真实 AI 调用、交换/下载简历和通知推送仍全部关闭。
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

- Side Panel：唯一正式用户控制台，负责岗位配置、筛选规则占位、AI/连接状态、页面与校准、隐私预览、脱敏报告导出、暂停/恢复框架和运行日志。正常界面显示“当前阶段：真实页面校准”“等待第一份修复后 COUNT_ONLY 推荐列表样本”“列表提取模式：仅统计候选人卡片”等中文说明。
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

Side Panel 当前用户提示：

1. 重新加载扩展后，在“当前岗位－推荐列表”执行一次只读扫描。
2. 隐私检查通过后导出脱敏报告。
3. 暂不采集多场景样本；先用新版 `COUNT_ONLY` 算法验证当前岗位－推荐列表。

同时明确提示不要点击打招呼、交换微信或打开、下载简历。列表页只负责卡片实例识别、可信数量和每卡 `0/1` 可见打招呼控件分布；候选人详情字段识别推迟到未来人工详情页只读阶段。

M2-A.2 当前显式建立 `dom_calibration_report.v5`、`dom_calibration_evidence.v4`、`m2a-readonly-scanner-v6` 和 `card-boundary-count-only-v2`，保留 `dom_calibration_report.v1/v2/v3/v4` 严格解析和 legacy/旧算法隔离边界。报告只记录脱敏结构证据，不冻结 selector：

- 候选卡片证据：通过可见打招呼控件锚点、同 frame 祖先回溯、粗粒度结构相似度和重复复合结构选择单张候选人的最小有效复合祖先；`span.tag-item`、`div.timeline-item` 等内部叶节点不能被当作整卡。
- 打招呼控件证据：必须先确认单张卡片边界，再在卡内相对定位；每张卡片命中只能是 0 或 1；全页 selector 仅作为发现线索。
- 页面分类证据：使用可见结构区分 `candidate_list`、`candidate_detail`、`candidate_list_with_detail`、`unknown`；path/title 不能覆盖结构判断。
- 字段证据：候选人列表页固定为 `field_evidence_status = NOT_REQUIRED_FOR_CANDIDATE_LIST`；姓名、年龄、学历、技能、薪资、活跃时间、候选人 ID、岗位 ID 等详情字段不在列表页提取。
- 样本计数：只有人工场景一致、隐私通过、当前 scanner/schema/algorithm 匹配、`list_extraction_mode = COUNT_ONLY`、卡片边界有效、可信卡片数为具体值且每卡打招呼控件为 0/1 时，才计入 `valid_count_only_sample_count`。
- 旧样本：旧 v1/v2 样本保留但不计入当前证据；由 `m2a-readonly-scanner-v3` 生成的错误卡片边界样本保留并标记 `INVALIDATED_BY_CARD_BOUNDARY_ALGORITHM_UPDATE`；`dom_calibration_report.v4` / `card-boundary-ancestor-v2` 样本保留但标记为上一代祖先算法；上一轮 `m2a-readonly-scanner-v5` / `card-boundary-count-only-v1` COUNT_ONLY 样本也不参与 v6/v2 计数。

筛选引擎仍为 `NOT_MIGRATED`，开始自动筛选入口必须 fail closed，原因是 `SCREENING_ENGINE_NOT_MIGRATED`。阶段状态为 `CALIBRATION_EVIDENCE_INSUFFICIENT`，真实 selector 仍未冻结。用户提供的新脱敏附件证明 v6/v2 能在推荐列表形成 15 张有效卡片，同时暴露“最新列表”页面上存在推荐 token 时会被旧 subtype 分类器误判的问题；修复后 scanner 不再用路径、全页 class/id 或安全 token 推断推荐/最新，只用唯一激活的安全场景 tab 证据。没有唯一激活场景时返回 `UNKNOWN`，多处激活冲突返回 `scene_tab_state_ambiguous`，因此不会把失败或不确定样本计入成功校准。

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
- 真实候选人列表卡片边界、可见卡片数和打招呼控件相对结构仍需第一份 COUNT_ONLY 脱敏报告确认；列表页平台 ID 和详情字段不再作为本阶段提取目标。
- 真实候选人详情页中的地点、学历、年限、期望岗位、薪资、年龄、活跃状态和字段 selector 仍未校准。
- 回复、申请交换简历、同意授权、查看/下载简历控件的真实 DOM 和状态。
- 最终 AI 接入方式：插件直连 Provider 还是云端代理。
- 第一版通知渠道选择飞书还是企业微信。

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

JSON 文件在提交前需要解析校验；不要为了运行 `pytest` 安装或更换 Python。2026-08-10 本轮 M2-A.2 激活场景标签分类修复实测 80 项 `unittest` 通过；`python -m compileall -q boss_automation tests` 通过；14 个扩展 JS `node --check` 通过；`node tests\node_dom_calibration_test.js` 和 `node tests\node_extension_standalone_test.js` 通过；2 个 JSON 文件解析通过；Manifest 权限保持 `tabs`、`storage`、`sidePanel` 且 host 权限保持 `https://*.zhipin.com/*`；生产扩展 loopback 扫描通过；只读 content/scanner 动作扫描通过；源码敏感形状扫描通过；Markdown UTF-8/BOM/wikilink 检查通过；`git diff --check` 通过（仅 Windows 换行规范化 warning）；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。真实 BOSS 手工复验仍为 `NOT_RUN`。
