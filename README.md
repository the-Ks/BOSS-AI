# 014

这是一个刚完成基础初始化的本地项目工作区。当前只建立工程边界、协作规则和项目知识库，不预设技术栈、业务目标或部署方式。

## 当前状态

- 阶段：初始化
- 技术栈：`UNKNOWN`
- 本地入口：`UNKNOWN`
- 测试命令：`UNKNOWN`
- 构建命令：`UNKNOWN`
- 远程仓库：未配置
- 发布/部署：未配置

## 目录约定

- `.project-brain/`：项目第二大脑，可直接作为 Obsidian vault 打开
- `AGENTS.md`：本项目的协作与安全规则
- `.gitignore`：排除密钥、登录态、虚拟环境、缓存、日志和客户数据

## 开始下一步工作

1. 在 `.project-brain/Project Overview.md` 写清楚项目目标、用户、范围和非目标。
2. 补充技术栈、运行入口、测试和构建方式；在未实测前保持 `UNKNOWN`。
3. 把重要取舍记录到 `.project-brain/Decisions.md`，把未解决事项记录到 `.project-brain/Questions.md`。
4. 实现功能前先更新 `.project-brain/Tasks.md`，完成后记录验证证据。

## 本地使用第二大脑

用 Obsidian 的 “Open folder as vault” 打开本项目下的 `.project-brain`。知识库默认只在本机使用，不启用 Sync、Publish 或社区插件。

## BOSS 直聘自动化 MVP

当前实现目标是：用户手动完成 BOSS 登录后，程序自动设置岗位、城市和系统初筛，进入推荐/最新牛人列表；随后读取候选人详情弹窗，在弹窗文本中匹配用户配置的职位关键词。只有匹配成功才发送打招呼。收到对方回复后，才允许申请简历；对方同意后才下载简历并发送后续消息。

首次使用：

```powershell
python -m boss_automation configure --output config.json
python -m boss_automation run --config config.json
```

默认是 `dry_run`，只演练不发送。确认页面结构和候选人匹配结果后，再使用 `--send` 明确开启发送。回复、简历申请和下载阶段使用：

```powershell
python -m boss_automation poll --config config.json --send
```

工具只需要用户完成登录；登录后的筛选、列表进入和候选人处理由程序完成。遇到验证码、访问频繁、账号异常、登录失效或页面结构不明确时会立即停止，并写入 `runtime/stop_report.json`。不会绕过风控，也不会读取或打印密码、Cookie、登录态内容。

## 本地可视化面板

启动本地控制台：

```powershell
& "D:\playwright-learning\python\venv\Scripts\python.exe" -m boss_automation dashboard --config config.json
```

然后打开 `http://127.0.0.1:8765`。面板可以保存岗位/城市/系统初筛、关键词和消息模板；“开始演练/开始真实任务”负责初筛和打招呼，“回复演练/真实处理回复”负责在沟通页处理回复、申请简历、下载和后续消息。面板还支持确认浏览器登录、查看实时进度/日志，并在风控停止时显示原因。面板只监听本机，不配置远程、不上传数据。

### 连接已经打开的浏览器（可选）

普通已经打开的 Chrome/Edge 标签页不能被 Playwright 直接接管；需要先用本机 CDP 调试端口启动一个浏览器实例，并在其中打开 BOSS 直聘。例如 Chrome 路径按本机安装位置调整：

```powershell
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir="C:\Users\25308\Documents\014\runtime\cdp-browser-profile"
```

在这个窗口打开并登录 BOSS 后，面板的“浏览器模式”选择“连接已打开浏览器（CDP）”，CDP 地址保持 `http://127.0.0.1:9222`。程序会自动扫描已连接上下文并选择唯一的 BOSS 标签页；没有标签页或同时打开多个 BOSS 标签页时会停止并提示原因。建议使用独立的 CDP 浏览器配置目录，不要让自动化接管日常浏览器。

### 直接使用普通已打开浏览器

如果不想启动 CDP 浏览器，使用项目内的 `browser_extension`：打开 `chrome://extensions` 或 Edge 扩展管理页，开启开发者模式，加载已解压的 `browser_extension` 目录；然后在已经登录 BOSS 的标签页点击扩展图标，再点击“检测当前浏览器”。面板选择“连接当前浏览器（扩展）”后会显示连接状态。当前版本先完成标签页检测和登记，扩展任务适配器将在下一阶段接入实际候选人处理动作。
