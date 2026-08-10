# Questions

## 已确认

- [x] 核心问题：在用户已登录的 BOSS 页面中，先做系统硬筛和 AI 一次筛选，再只对通过者进入打招呼流程。
- [x] 使用者：招聘用户；用户只负责完成 BOSS 登录、配置岗位规则和确认后续真实动作。
- [x] 技术形态：Manifest V3 单体 Chromium 扩展是正式交付；Python 面板、Dashboard 和 CDP 仅作迁移参考/备用模式。
- [x] 第一版可交付结果：M1 本地模块与 `ExtensionRunner` dry-run 路径可把候选人可见资料筛到 `READY_TO_GREET`，但不发送真实消息。
- [x] 候选人+岗位稳定键：候选人优先平台稳定 ID，否则用允许字段 fallback 指纹；岗位使用内部 `job_key`。
- [x] AI 缓存失效：候选人快照、岗位、硬筛规则、岗位要求、筛选策略版本、Prompt 版本、Provider、模型或 cache schema 变化时产生新记录；不做时间自动过期。
- [x] 真实 Provider 基本配置：OpenAI-compatible Provider 使用本地环境变量 `AI_BASE_URL`、`AI_API_KEY`、`AI_MODEL`；未配置时不联网。
- [x] M2-B 前真实发送总闸：CLI、Dashboard、Playwright runner 和扩展演练入口都不得执行真实发送；Fake AI 与 LOW confidence fallback 不得产生生产 `READY_TO_GREET`。
- [x] M2-A.1 仅允许用户手动触发只读扫描；无真实脱敏校准报告时保持 `WAITING_FOR_MANUAL_CALIBRATION_EXPORT`。
- [x] M2-A.1R 正式入口改为 Side Panel；浏览器图标点击后直接打开 Side Panel，不再以本地 Python 面板作为正式用户前置条件。
- [x] M2-A.2 第一轮仅增强只读 selector 证据和多样本聚合；单样本、匿名 fixture 和全页通用 `a` 都不能冻结 selector。
- [x] M2-A.2 边界修复仅增强只读证据采集；`dom_calibration_report.v3` 使用固定人工场景枚举和可见结构页态，v1/v2 旧样本不计入当前证据。
- [x] M2-A.2 真实页面叶节点误判已确认：scanner-v3 把内部标签/时间线叶节点误判为候选人卡片，因此旧 v3 样本必须保留并隔离，不能继续当作有效独立样本。
- [x] M2-A.2 v4 修复方向：`m2a-readonly-scanner-v4` / `card-boundary-ancestor-v2` 通过可见打招呼控件锚点、同 frame 祖先回溯和重复复合结构选择最小有效卡片祖先；真实 selector 仍不冻结。
- [x] M2-A.2 COUNT_ONLY 决策：候选人列表页只统计卡片实例、可信可见数量和每卡 `0/1` 可见打招呼控件；列表页不提取候选人详情字段、候选人 ID 或岗位 ID，详情字段进入后续人工详情页只读识别阶段。

## 待验证

- [ ] 当前会话是否能读取首份真实 `dom_calibration_report.v1.json` 原件并复验大小与 SHA-256？用户指令已给出摘要，但独立 JSON 原件未随当前会话落盘。
- [ ] 用户重新加载扩展后生成的下一份 `dom_calibration_report.v5` / `COUNT_ONLY` “当前岗位－候选人列表”样本，是否能作为统一 scope 下的第二份独立当前可见候选列表样本？
- [ ] COUNT_ONLY 推荐列表样本通过后，人工审核 selector 稳定性是否需要后续样本，还是先进入单独的“候选人详情页只读识别”阶段？
- [ ] 真实 BOSS 页面下 `candidate_list_with_detail` 应由用户选择“候选人详情”还是需要后续增加单独安全场景枚举？当前实现把候选人详情场景与 `candidate_list_with_detail` 视为一致。
- [ ] 真实 BOSS 页面是否提供稳定候选人 ID？
- [ ] 真实候选人列表/推荐页的候选人卡片边界、可信可见卡片数和打招呼控件相对结构是什么？列表页平台 ID 和详情字段不再作为当前阶段提取目标。
- [ ] 未来候选人详情页只读识别阶段，字段 selector、平台稳定 ID 和候选人可见资料如何校准？
- [ ] 真实 BOSS 登录会话中的岗位/城市/系统筛选控件和详情弹窗选择器是否与当前文本契约一致？
- [ ] 真实页面中候选人的工作地点、学历、年限、期望岗位、薪资、年龄和活跃状态分别从哪些 DOM 字段读取？
- [ ] 真实页面中对方回复、申请/交换简历、同意和下载控件的 DOM 与状态如何表达？
- [ ] 真实打招呼切片的授权、频率限制和小批量验收标准是什么？
- [ ] 任务中断后是从明确的安全检查点继续，还是标记中断并由用户确认重新开始？当前实现只恢复标签页连接，不自动恢复任务。
- [ ] AI provider 选择、模型、费用上限、超时和人工复核策略的最终业务配置是什么？
- [ ] 第一版通知渠道选择飞书还是企业微信？接收方授权配置如何保存和审计？
- [ ] 简历文件推送后本地是否保留，保留多久，是否需要人工删除入口？

## 风险

- 当前没有绕过验证码、风控或平台权限的设计；遇到风险必须停机并等待用户决定。
- 真实 BOSS 页面结构化字段尚未校准；扩展在字段不足时必须 `CONTRACT_INCOMPLETE`/fail closed，所有操作保持演练模式。
- 匿名 fixture 只能证明代码路径和隐私规则，不能作为真实 selector 冻结依据。
- M2-A.2 的样本聚合只证明证据收集状态，不证明自动筛选或真实打招呼可用；当前 COUNT_ONLY 统一 scope 后 `valid_count_only_sample_count = 1`，真实 selector 未冻结。
- AI 结果只用于打招呼前初筛；获取完整简历后不得重新触发第二次 AI 评分。
