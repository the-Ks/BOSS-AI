# 014

本项目是一个本地 BOSS 直聘招聘辅助工具。新的权威产品主线是：先从候选人列表读取交换简历前页面已经展示的可见资料，经过系统硬条件筛选和一次 AI 综合筛选后，只把通过者标记为可打招呼；后续再进入回复监控、交换简历、授权简历获取、通知和归档。

## 当前状态

- 阶段：M1 已本地实现并接入 `ExtensionRunner` dry-run gate，停在 `READY_TO_GREET` 预览，不会真实打招呼。
- 工作区：`D:\work\014`
- 技术栈：Python 3.8+、SQLite、标准库 HTTP 面板、Manifest V3 浏览器扩展；Playwright/CDP 保留为备用路径。
- 本地入口：`python -m boss_automation dashboard|configure|run|poll`
- M1 模块：`boss_automation.m1_screening`；`ExtensionRunner` 在 `m1_screening.enabled=true` 时会调用该模块，只对 `READY_TO_GREET` 生成 dry-run 预览。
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

M1 不发送真实打招呼，不交换或下载简历，不接入飞书或企业微信。自动化测试全部使用 `FakeAIProvider`；本轮未操作真实 BOSS 页面、未调用真实 AI。

## 候选人资料模型

`CandidateVisibleProfile` 只允许保存交换简历前页面可见信息：

- `candidate_key`
- `candidate_key_source`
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
- 没有稳定 ID 时，用允许字段的规范化快照生成 SHA-256 fallback 指纹，记录 `candidate_key_source=fallback_fingerprint`。
- 不允许仅用姓名生成 fallback 稳定键。
- 联系方式、Cookie、Token、完整简历和 PDF 内容不会进入指纹或 AI 输入。

岗位去重使用项目内部稳定 `job_key`，不依赖岗位名称单独去重。

## 硬筛与 AI 边界

硬筛结果为：

- `PASS`：才允许进入 AI。
- `FAIL`：不调用 AI，不打招呼。
- `NEEDS_REVIEW`：默认不调用 AI，不自动打招呼。

硬筛当前支持工作地点、学历、工作年限、期望岗位关键词、薪资范围、年龄范围。年龄筛选只有在合法、明确配置且页面可见时才启用。缺失字段不能自动视为满足条件；AI 不能推翻确定性的硬筛失败。

AI 输出必须是严格结构化 JSON：

```json
{
  "decision": "PASS | REJECT | REVIEW",
  "fit_score": 0,
  "reason": "",
  "highlights": [],
  "risks": [],
  "model": "",
  "prompt_version": ""
}
```

非法 JSON、字段缺失、枚举错误、超时和 Provider 异常都会进入 `AI_ERROR`，绝不默认通过。

## Provider 与缓存

已实现 Provider：

- `FakeAIProvider`：测试专用，可统计调用次数，可配置 `PASS`、`REJECT`、`REVIEW`、异常、非法 JSON 或非法 payload。
- `OpenAICompatibleProvider`：从本地环境变量读取 `AI_BASE_URL`、`AI_API_KEY`、`AI_MODEL`；未配置时明确报错，不会发起真实网络请求；日志不输出密钥。

筛选记录使用 SQLite 持久化，缓存键包含：

- `candidate_key`
- `job_key`
- `candidate_snapshot_hash`
- `screening_policy_version`
- `prompt_version`
- `model_identifier`

相同缓存键已有记录时直接复用，不再调用 AI。候选人资料快照、岗位、筛选策略、Prompt 或模型变化时会形成新的筛选记录，旧记录保留用于审计。不实现基于时间的自动过期。

## M1 状态机

M1 状态：

`DISCOVERED -> HARD_FILTER_FAILED | HARD_FILTER_REVIEW | HARD_FILTER_PASSED -> AI_PENDING -> AI_PASSED | AI_REJECTED | AI_REVIEW | AI_ERROR -> READY_TO_GREET`

只有 `AI_PASSED` 才能进入 `READY_TO_GREET`。本轮不会从 `READY_TO_GREET` 触发真实打招呼。

## 现有模块分类

- 已接入：`ExtensionRunner` 可在启用 M1 时把 `inspect_candidate` 返回的可见字段映射为 `CandidateVisibleProfile`，调用硬筛、AI 和 SQLite 缓存；旧关键词路径仍保留给未启用 M1 的历史配置。
- 需要改造：直接插件页面内 dry-run 仍是关键词匹配；旧 `StateStore` 只按 `candidate_id` 管理沟通阶段，需要扩展为候选人+岗位维度；dashboard 统计需要加入 M1 状态。
- 退出主流程但暂时保留：本地文件夹监控、下载 PDF 后再次 AI 评分、Excel 评分报表、客户下载报表流程。
- 与新路线冲突：打招呼前只做关键词匹配、简历下载后再次 AI 评分、未持久化 AI 结论导致重复调用。
- 尚未实现：真实 BOSS DOM 结构化字段映射、通过者真实打招呼、回复识别、交换简历、授权简历获取、统一通知接口、审计闭环。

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
node --check browser_extension\popup.js
git diff --check
```

JSON 文件在提交前需要解析校验。不要为了运行 `pytest` 安装或更换 Python。

## 仍为 UNKNOWN

- 真实 BOSS 页面是否提供稳定候选人 ID。
- 真实候选人卡片中工作地点、学历、年限、期望岗位、薪资、年龄、活跃状态的 DOM 字段来源。
- 真实回复、申请交换简历、同意授权、查看/下载简历控件的 DOM 和状态表达。
- 第一版通知渠道选择飞书还是企业微信。
- 授权接收方配置、审计字段、简历本地保留策略和删除入口。
