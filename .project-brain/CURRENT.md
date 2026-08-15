# CURRENT

## 2026-08-15：当前权威状态

- 权威工作区：`D:\work\014`
- Git 顶层目录：`D:/work/014`（规范化为 `D:\work\014`）
- 当前实施分支：`codex/m2-a4-loaded-list-batch-collection`
- 当前阶段：M2-A.4 已加载列表卡片批量读取。
- 正式入口：`browser_extension/manifest.json` -> Side Panel。
- 产品定位：BOSS 自动化单体 Chromium 扩展；用户最终只安装和使用一个浏览器扩展。
- 当前权威路线：候选人列表已加载卡片字段读取 -> 硬条件过滤 -> AI 初筛 -> 推荐沟通 / 待确认 / 明确不匹配 -> 用户单独授权后打招呼和申请简历 -> 获得完整简历 -> 简历解析 -> AI 完整评分 -> 飞书或企业微信通知/交付。
- 当前实现：Side Panel 点击“读取/追加当前已加载候选人”，background 获取当前活动 BOSS tab，content 执行 readiness probe 并调用 `BossListCardReader.readLoadedCandidateListCards(document, window)`；读取器只使用 `#recommend-list` 和 `#recommend-list li.card-item` 发现当前 DOM 已加载的全部有效卡片，不再要求与 viewport 相交；background 以当前 tab 为边界在 volatile memory 保存 collection session，重复读取时追加、去重、更新非缺失字段并保持首次出现顺序；Side Panel 渲染 batch/session 统计、候选人卡片摘要或失败诊断。
- 真实 Chrome 结论：列表发现、frame 路由和列表值流已经通过；旧实测单次 5 张来自 viewport 限制。本轮离线改为读取全部已加载 `li.card-item` 并支持手动滚动后重复读取追加，真实 Chrome loaded-card 复验仍未运行。
- 当前 schema：`candidate_list_loaded_profiles.v2`、`candidate_list_loaded_profile.v2`、未来输入形状 `candidate_list_prescreen_input.v1`。
- 字段范围：年龄、工作年限、学历、求职状态、期望城市、期望岗位、期望薪资、优势简介、技能标签、最近公司及岗位摘要、学校及专业摘要；活跃状态不再读取、不展示、不进入列表初筛输入。
- 字段归一化：期望城市/岗位来自 `.expect-wrap .content .join-text-wrap > span` 前两个有效 `span`；薪资优先 `.salary-wrap`，兜底仅接受当前卡片可见叶节点中的完整薪资格式或“面议”。
- 字段状态：`PRESENT`、`MISSING`、`TRUNCATED_OR_PARTIAL`、`AMBIGUOUS`。
- 列表读取状态：`RESULT_READY`、`EMPTY_LIST`、`FAILED`、`READING`、`IDLE`。0 张只有在明确空列表时才是 `EMPTY_LIST`；根节点缺失返回 `RECOMMEND_LIST_ROOT_NOT_FOUND`，根存在但无 `li.card-item` 返回 `RECOMMEND_LIST_CARD_NOT_FOUND`；否则必须 `FAILED` 并携带 failure stage、reason code 和匿名计数。
- 数据生命周期：候选人字段值只允许存在于 content response、background volatile memory 和当前 Side Panel；不写 `chrome.storage.*`、SQLite、日志、JSON 报告、文件、网络或 AI 请求。
- AI 边界：本轮不调用真实 AI；未来 AI 列表初筛 payload 排除姓名、头像、原始平台 ID、页面 URL、Cookie、Token、Storage 和操作控件文本。
- 真实动作边界：本轮不点击候选人、不打开详情、不滚动、不输入、不刷新、不导航、不打招呼、不申请或下载简历、不发送通知。
- 已删除生产路线：详情 DOM 字段读取、paired 详情校准、`dom_structure_diagnostic.v1/v2`、render source probe、图形截图、手动框选、Canvas `toBlob` 分段采集、OCR、旧 popup 和 `screening_protocol.js`。
- 权限：Manifest permissions 为 `tabs`、`storage`、`sidePanel`；host permissions 为 `https://*.zhipin.com/*`；不声明 `activeTab`、`cookies`、`debugger`、`downloads`、`scripting`、`webRequest`、`alarms` 或 `<all_urls>`。
- M1/Python 状态：Python M1、SQLite、Dashboard、`ExtensionRunner` 保留为迁移参考和安全回归，不是最终用户运行前置条件。
- 远程状态：未配置 remote；不 push、不部署。
- 当前验证：81 项 `python -m unittest discover -s tests -v` 通过；`python -m compileall boss_automation tests` 通过；`node tests\node_extension_standalone_test.js` 与 `node tests\node_list_card_reader_test.js` 通过；11 个扩展 JS `node --check` 通过；2 个 tracked JSON 解析通过；Manifest 权限和 host 审计通过；旧路线、隐私、页面动作、UTF-8/BOM/连续问号扫描通过；`git diff --check` / `git diff --cached --check` 通过；`python -m boss_automation run --send` 按预期非零退出并包含 `REAL_SEND_NOT_AUTHORIZED_M2B`。
- 当前状态标记：`REAL_CHROME_LIST_CARD_DISCOVERY_PASS`、`REAL_CHROME_FRAME_ROUTING_PASS`、`REAL_CHROME_LIST_VALUE_FLOW_PASS`、`ALL_LOADED_LIST_CARDS_READER_READY_OFFLINE`、`VIEWPORT_FIVE_CARD_LIMIT_REMOVED`、`MANUAL_SCROLL_BATCH_APPEND_READY`、`SESSION_CANDIDATE_DEDUP_READY`、`ACTIVITY_STATUS_REMOVED`、`LIST_CARD_VALUES_VOLATILE_ONLY`、`REAL_CHROME_LOADED_CARD_RETEST_NOT_RUN`、`AI_PRESCREEN_NOT_RUN`、`M2B_NOT_AUTHORIZED`、`REAL_SEND_NOT_AUTHORIZED_M2B`。

## 仍为 UNKNOWN

- 真实 BOSS 列表卡片在所有页面变体下的稳定结构覆盖率。
- 本轮 loaded-card 批量读取和追加去重尚未由用户重新加载扩展后做真实 Chrome 复验。
- 真实页面是否提供可用且允许使用的稳定候选人 ID；当前生产读取使用会话级匿名 key。
- M2-A.5 硬条件过滤的最终配置 UI 和策略版本。
- M2-A.6 AI 列表初筛 provider 接入方式。
- M2-B 真实打招呼、回复识别、简历申请和平台状态 selector。
- 第一版通知渠道选择飞书还是企业微信。

## 下一步唯一真实验收

重新加载扩展 -> 刷新 BOSS 推荐列表 -> 不打开候选人详情 -> 在页面顶部点击一次“读取/追加当前已加载候选人” -> 查看第一次累计数量 -> 用户手动向下滚动使 BOSS 加载更多 -> 再点击一次读取/追加 -> 确认累计数量增加且没有重复候选人；若失败，返回 failure stage、reason code 和匿名计数截图。
