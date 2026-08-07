# CURRENT

## 2026-08-07：当前权威状态

- 权威工作区：`D:\work\014`
- Git 顶层目录：`D:/work/014`（规范化为 `D:\work\014`）
- 修复前分支与 HEAD：`master` / `51f1439922c0b6ec71e5ecd21a878c4428c97cee`
- 当前阶段：产品主线切换完成，等待 M1 实施
- 当前入口：`python -m boss_automation dashboard|configure|run|poll`
- 当前验证：2026-08-07 本轮实测 34 项 `unittest`、`compileall`、3 个扩展 JS 语法检查、JSON 解析和 `git diff --check` 通过
- 安全边界：AI 判断必须发生在打招呼前；AI 只能使用交换简历前 BOSS 已展示信息；完整简历获取后不再二次 AI 评分；真实 BOSS 页面选择器、真实发送、AI provider、通知和下载控件仍为 `UNKNOWN`
- 远程状态：未配置 remote；不 push、不部署

## 新产品主线

`BOSS 候选人列表 -> 系统硬条件筛选 -> AI 综合筛选 -> 只向通过者打招呼 -> 监控回复 -> 申请交换简历 -> 获取授权简历 -> 飞书或企业微信通知 -> 状态归档`

规则：

- 同一候选人、同一岗位原则上只调用一次 AI；结果必须持久化。
- 系统硬条件不满足时，不调用 AI、不打招呼。
- 只有系统筛选和 AI 筛选都通过，才消耗 BOSS 招呼次数。
- 验证码、登录失效、风控提示出现时必须停止自动操作并报告。
- 飞书和企业微信采用统一通知接口，第一版只实现其中一个。
- 简历属于个人信息，只允许推送给已配置、已授权的接收方，并保留必要审计记录。

## 代码影响分类

- 可直接复用：浏览器扩展连接、本地面板、页面控件采集、可见详情文本读取、dry-run 事件桥、风控停止报告、配置中敏感筛选项拦截。
- 需要改造：`extension_runner` 的关键词匹配、`StateStore` 的候选人状态和去重键、dashboard 统计字段、真实打招呼入口、回复/简历流程入口。
- 退出主流程但暂时保留：本地文件夹监控、下载 PDF 后再次 AI 评分、Excel 评分报表、客户下载报表流程。
- 与新路线冲突：打招呼前只做关键词匹配；获取简历后再次 AI 评分；以客户报表下载作为主交付；未持久化 AI 结论导致重复调用。
- 尚未实现：AI 调用与缓存、统一通知接口、飞书/企业微信发送、授权接收方配置、审计记录、候选人+岗位级去重。

## 目标状态机

目标状态机以“同一候选人 + 同一岗位”为单位：

`discovered -> hard_filter_failed | hard_filter_passed -> ai_pending -> ai_rejected | ai_passed -> greeting_sent -> replied -> resume_requested -> resume_authorized -> resume_collected -> notified -> archived`

## 本轮验证命令

- `python -m unittest discover -s tests -v`：34 项通过。
- `python -m compileall boss_automation tests`：通过。
- `node --check browser_extension\background.js`：通过。
- `node --check browser_extension\content.js`：通过。
- `node --check browser_extension\popup.js`：通过。
- JSON 解析：`browser_extension\manifest.json`、`config.example.json` 均通过。
- `git diff --check`：通过；仅出现 Windows 换行提示。
