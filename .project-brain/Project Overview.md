# Project Overview

## 身份

- 项目名称：014 / BOSS AI 筛选助手
- 项目路径：`D:\work\014`
- 创建日期：2026-08-05
- 项目类型：Manifest V3 单体 Chromium 扩展 + Python 迁移参考 + SQLite 筛选缓存

## 产品定位

正式产品是一个浏览器扩展 Side Panel，名称为“BOSS AI 筛选助手”。它在用户已登录 BOSS 的普通浏览器中读取当前已加载候选人列表卡片，先按用户选择的关键词命中规则做本地筛选，再把达到规则的候选人匿名结构化简要资料交给 AI 筛选；Side Panel 按推荐沟通、不推荐、待筛选、处理失败分组，只展示当前一名候选人和具体判断理由，最终决定由用户人工完成。后续只有经用户单独授权，才进入沟通、申请简历、完整简历解析、AI 终筛和飞书/企业微信交付。

## 当前权威流程

```text
候选人列表卡片可见字段读取
-> 本地关键词命中规则
-> 匿名结构化简要资料 AI 筛选
-> RECOMMEND_CONTACT / CLEAR_MISMATCH
-> 用户确认
-> 后续经用户单独授权进入打招呼和申请简历
-> 获得完整简历
-> 简历解析
-> AI 完整评分
-> 飞书或企业微信通知/交付
```

## 当前范围

- V1/M2-A.6R/M2-A.6F：DeepSeek V4 Flash provider 的 API Key DEVICE/SESSION 持久化、v3 返回协议归一化、三种关键词命中规则、二分类决策、单候选人分组 Side Panel、具体理由、双栏字段、AI 统计/详情默认折叠和岗位 Key 自动生成已实现；本轮补充自然完整的 AI 综合判断、固定证据分组、缺失信息中性表达、短理由降级和关键词门槛反馈；每批 5 人、按 ID 部分结果保留、正常协议错误单次 repair，离线验证已完成；真实 Chrome/DeepSeek 复验待用户执行。
- 当前读取字段：年龄、工作年限、学历、求职状态、期望城市、期望岗位、期望薪资、优势简介、技能标签、最近公司及岗位摘要、学校及专业摘要；活跃状态已退出生产 schema。
- 当前新增：目标关键词配置、任意/至少二个/全部命中规则、二次脱敏 v2 AI payload、DeepSeek DEVICE/SESSION Key 管理、trusted-context 存储边界、真实 provider 边界、v3 返回 envelope 归一化、reason_tags 本地补全、单候选人失败隔离、候选人四组导航、单候选人双栏 Side Panel 展示、折叠统计与详情、自然化筛选理由、证据分组去重和关键词未达门槛的本地解释。
- 当前不做：BOSS 筛选按钮、自动滚动、候选人点击、打招呼、候选人详情读取、截图、Canvas、OCR、简历申请、简历下载、通知推送、自动 AI 调用。

## 新旧流程差异

- 旧实验路线围绕候选人详情 DOM、paired 校准、结构诊断、render source、截图、Canvas 和 OCR 反复寻找详情文本来源。
- 新路线只把列表卡片作为第一阶段筛选输入；先按关键词命中规则筛选，DeepSeek 筛选只看匿名且二次脱敏的列表摘要；完整评分等到后续获得候选人授权简历后再做。
- 列表 AI 筛选不是最终招聘决定；缺失、截断或不确定字段在没有明确职业冲突时默认 `RECOMMEND_CONTACT`，只有明确职业条件冲突才 `CLEAR_MISMATCH`；完整简历获取后再进行后续评分。

## 技术状态

- 正式入口：`browser_extension/manifest.json` -> `side_panel.html`
- 当前核心模块：`list_card_reader.js`、`ai_prescreen.js`、`content.js`、`background.js`、`side_panel.js`、`message_protocol.js`、`settings_schema.js`、`runtime_state.js`
- Python M1 / Dashboard / `ExtensionRunner`：保留为迁移参考和安全回归，不是最终用户运行前置条件。
- 测试命令：`python -m unittest discover -s tests -v`
- 部署状态：未部署；未配置 remote。

## 证据边界

截至 2026-08-18，M2-A.4 已由用户真实 Chrome 确认首次读取 15 人、手动滚动后累计 45 人、追加/去重正常；V1/M2-A.6/M2-A.6R/M2-A.6F 及本轮反馈增强均为离线代码与测试实现：未访问真实 BOSS 页面，未执行真实页面动作，未调用真实 DeepSeek，未读取 Cookie/Token/Storage/Profile，未推送或发送。81 项 Python unittest、Node/JS/JSON、Manifest、隐私和只读动作边界验证通过；反馈自然化、证据分组和动态输出预算的真实 Chrome/DeepSeek 验收仍待用户执行。

## 相关笔记

- [[CURRENT]]
- [[Tasks]]
- [[Decisions]]
- [[FROZEN]]
- [[Session Log]]
