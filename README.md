# 014

本项目是一个本地 BOSS 直聘招聘辅助工具。新的权威产品主线是：先从候选人列表读取交换简历前页面已经展示的可见资料，经过系统硬条件筛选和一次 AI 综合筛选后，只把通过者标记为可打招呼；后续再进入回复监控、交换简历、授权简历获取、通知和归档。

## 当前状态

- 阶段：M1-R 已本地通过；M2-A.1 已完成本地只读 DOM 校准采集与 M1 dry-run 协议接入，等待用户人工导出真实脱敏报告。真实发送、真实 BOSS 自动化操作和真实 AI 调用仍全部关闭。
- 工作区：`D:\work\014`
- 技术栈：Python 3.8+、SQLite、标准库 HTTP 面板、Manifest V3 浏览器扩展；Playwright/CDP 保留为备用路径。
- 本地入口：`python -m boss_automation dashboard|configure|run|poll`
- M1 模块：`boss_automation.m1_screening`；`ExtensionRunner` 和扩展 M1 dry-run 协议只能展示 Python M1 返回状态。生产 Provider 通过且候选人键为高置信度时才会进入 `READY_TO_GREET`，Fake AI 只能进入模拟状态。
- 测试命令：`python -m unittest discover -s tests -v`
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

## M1 闭环

M1 实现的边界是：

`候选人可见资料 -> 标准化 -> 硬筛 -> AI 一次筛选 -> 结果持久化 -> READY_TO_GREET -> 停止`

M1 不发送真实打招呼，不交换或下载简历，不接入飞书或企业微信。测试使用 `FakeAIProvider` 或本地静态 Provider；Fake AI 的 `PASS` 只保存为 `AI_SIMULATION`，不能产生生产 `READY_TO_GREET`。本轮未操作真实 BOSS 页面、未调用真实 AI。

## M2-A.1 只读 DOM 校准

M2-A.1 的边界是：在用户已经打开的“打招呼之前候选人列表/推荐页”上，由扩展手动触发只读扫描，导出 `dom_calibration_report.v1` 脱敏 JSON，并通过 `extension_screening_request.v1` / `extension_screening_result.v1` 建立扩展与 Python M1 的 dry-run 协议。

只读扫描保证：

- 不点击候选人、不聚焦、不输入、不触发键盘/鼠标/触摸事件、不滚动、不导航、不打开新窗口。
- 不读取 Cookie、Token、Storage、请求头、浏览器 profile、截图、完整 DOM、`innerHTML`、完整页面文本或完整卡片文本。
- 报告只保存字段是否发现、来源类型、selector 候选证据、命中数量、匿名示例类型、平台 ID 会话哈希和 UNKNOWN 项。
- 平台 ID 在校准报告中只保存会话内随机密钥派生的哈希；密钥不导出、不持久化、不写日志。
- 年龄只观察是否存在和展示类型，不保存精确年龄原文，不进入 AI、候选人指纹或自动硬筛。
- privacy validator 未通过时禁止导出。

没有用户人工导出的真实 `dom_calibration_report.v1` 前，阶段状态必须是 `WAITING_FOR_MANUAL_CALIBRATION_EXPORT`；不得冻结真实 selector，不得声称真实 BOSS DOM 已校准，不得进入 M2-A.2 或 M2-B。

用户人工导出最短步骤：

1. 加载本地扩展。
2. 登录 BOSS 并打开打招呼之前的候选人列表/推荐页。
3. 不点击任何候选人或打招呼按钮。
4. 点击扩展中的“只读扫描”。
5. 检查隐私预览。
6. privacy validator 通过后导出 JSON。
7. 将 JSON 提供给下一轮分析。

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

候选人键规则：

- 优先使用页面明确提供的稳定候选人 ID，记录 `candidate_key_source=platform_id`。
- 没有稳定 ID 时，用相对稳定的允许字段生成 SHA-256 fallback 指纹，记录 `candidate_key_source=fallback_fingerprint` 和 `candidate_key_confidence=LOW`。
- 不允许仅用姓名生成 fallback 稳定键。
- 联系方式、Cookie、Token、完整简历、PDF 内容、年龄、采集时间和活跃状态不会进入候选人 fallback 指纹；联系方式、认证信息、年龄、原始字段和简历内容不会进入 AI 输入。

岗位去重使用项目内部稳定 `job_key`，不依赖岗位名称单独去重。

## 硬筛与 AI 边界

硬筛结果为：

- `PASS`：才允许进入 AI。
- `FAIL`：不调用 AI，不打招呼。
- `NEEDS_REVIEW`：默认不调用 AI，不自动打招呼。

硬筛当前支持工作地点、学历、工作年限、期望岗位关键词和薪资范围，并采用 `PASS`、`FAIL`、`NEEDS_REVIEW` 三值判断。年龄字段仅作为兼容展示字段保留，不能进入 AI 输入、候选人指纹或自动硬筛；配置年龄筛选会校验失败。缺失字段不能自动视为满足条件；AI 不能推翻确定性的硬筛失败。

AI 输出必须是严格结构化 JSON：

```json
{
  "decision": "PASS | REJECT | REVIEW",
  "fit_score": 0,
  "reason": "",
  "highlights": [],
  "risks": []
}
```

本地代码会拒绝额外字段、缺失字段、未知枚举、浮点/布尔/字符串分数、非字符串说明、非法列表、非法 JSON、模型不一致、超时和 Provider 异常，并进入 `AI_ERROR`，绝不默认通过。`model`、`prompt_version`、`provider` 由本地 Provider/服务端附加，不信任 LLM 返回值。

## Provider 与缓存

已实现 Provider：

- `FakeAIProvider`：测试/显式模拟专用，可统计调用次数，可配置 `PASS`、`REJECT`、`REVIEW`、异常、非法 JSON 或非法 payload；其结果只能进入 `AI_SIMULATION`，不能授权真实发送。
- `OpenAICompatibleProvider`：从本地环境变量读取 `AI_BASE_URL`、`AI_API_KEY`、`AI_MODEL`；未配置时明确报错，不会发起真实网络请求；日志不输出密钥。

筛选记录使用 SQLite 持久化，缓存键包含：

- `candidate_key`
- `job_key`
- `candidate_snapshot_hash`
- `hard_filter_policy_hash`
- `job_requirements_hash`
- `screening_policy_version`
- `prompt_version`
- `provider_identity`
- `model_identifier`
- `cache_schema_version`

相同缓存键已有成功或失败记录时直接复用，不再调用 AI。候选人可见资料快照、岗位、硬筛规则、岗位要求、筛选策略、Prompt、Provider、模型或缓存 schema 变化时会形成新的筛选记录，旧记录保留用于审计。不实现基于时间的自动过期。`AI_PENDING` 和 `AI_ERROR` 只能通过本地手工恢复入口标记人工复核或批准一次重试。

## M1 状态机

M1 状态：

`DISCOVERED -> HARD_FILTER_FAILED | HARD_FILTER_REVIEW | HARD_FILTER_PASSED -> AI_PENDING -> AI_PASSED | AI_REJECTED | AI_REVIEW | AI_ERROR | AI_SIMULATION -> READY_TO_GREET`

只有非模拟 Provider 的 `AI_PASSED` 且高置信候选人键才能进入生产 `READY_TO_GREET`。Fake AI、LOW confidence fallback、AI review/error/reject 都不会触发真实打招呼。

## 现有模块分类

- 已接入：`ExtensionRunner` 可在启用 M1 时把 `inspect_candidate` 返回的可见字段映射为 `CandidateVisibleProfile`，调用硬筛、AI 和 SQLite 缓存；扩展新增只读校准报告与 M1 dry-run 结果展示协议。
- 需要改造：真实 BOSS DOM 结构化字段仍未校准；旧 `StateStore` 只按 `candidate_id` 管理沟通阶段，需要扩展为候选人+岗位维度；dashboard 统计需要加入 M1 状态；M2-A.2 需要基于真实脱敏报告冻结 selector。
- 退出主流程但暂时保留：本地文件夹监控、下载 PDF 后再次 AI 评分、Excel 评分报表、客户下载报表流程。
- 与新路线冲突：打招呼前只做关键词匹配、简历下载后再次 AI 评分、未持久化 AI 结论导致重复调用。
- 尚未实现：真实 BOSS DOM selector 冻结、真实 BOSS DOM 结构化字段映射、通过者真实打招呼、回复识别、交换简历、授权简历获取、统一通知接口、审计闭环。M2-B 仍未授权。

## 配置

`config.example.json` 增加了 M1 示例块。真实 AI Provider 使用本地环境变量：

```powershell
$env:AI_BASE_URL="https://example.local/v1"
$env:AI_API_KEY="<set-locally-do-not-commit>"
$env:AI_MODEL="model-name"
```

不要把真实密钥、Cookie、Token、候选人联系方式、完整简历或浏览器 profile 写入配置或提交到 Git。

## 验证

本项目以 `unittest` 为准：

```powershell
python -m unittest discover -s tests -v
python -m compileall boss_automation tests
node --check browser_extension\background.js
node --check browser_extension\content.js
node --check browser_extension\dom_calibration.js
node --check browser_extension\screening_protocol.js
node --check browser_extension\popup.js
git diff --check
```

JSON 文件在提交前需要解析校验；Dashboard 写接口需要 loopback Host、允许 Origin 和 CSRF token。不要为了运行 `pytest` 安装或更换 Python。

## 仍为 UNKNOWN

- 真实 BOSS 页面是否提供稳定候选人 ID。
- 真实候选人卡片中工作地点、学历、年限、期望岗位、薪资、年龄、活跃状态的 DOM 字段来源。
- 真实候选人卡片边界、平台 ID 属性名、打招呼控件 selector 和字段 selector 均未冻结，等待用户导出 `dom_calibration_report.v1`。
- 真实回复、申请交换简历、同意授权、查看/下载简历控件的 DOM 和状态表达。
- 第一版通知渠道选择飞书还是企业微信。
- 授权接收方配置、审计字段、简历本地保留策略和删除入口。
