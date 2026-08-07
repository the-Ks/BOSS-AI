# 014

这是一个本地 BOSS 直聘招聘辅助项目：本地面板负责配置和状态展示，普通 Chrome/Edge 扩展直接在用户已经打开并登录的 BOSS 页面内执行安全演练。

## 当前状态

- 阶段：MVP 演练切片
- 技术栈：Python 3.8+、标准库 HTTP 面板、Manifest V3 浏览器扩展
- 本地入口：`python -m boss_automation dashboard|configure|run|poll`
- 测试命令：`python -m unittest discover -s tests -v`
- 构建命令：不需要；可用 `python -m pip install -e .` 安装本地包
- 远程仓库：未配置
- 发布/部署：未配置

## 目录约定

- `.project-brain/`：项目第二大脑，可直接作为 Obsidian vault 打开
- `AGENTS.md`：本项目的协作与安全规则
- `.gitignore`：排除密钥、登录态、虚拟环境、缓存、日志和客户数据

## 项目记录与边界

项目目标、架构取舍、待验证问题、任务和验证证据统一记录在 `.project-brain/`；真实 BOSS 页面尚未完成 DOM 校准前，所有扩展操作保持演练模式。

## 本地使用第二大脑

用 Obsidian 的 “Open folder as vault” 打开本项目下的 `.project-brain`。知识库默认只在本机使用，不启用 Sync、Publish 或社区插件。

## BOSS 直聘自动化 MVP

当前已实现的演练目标是：用户先在已经打开的 BOSS 页面完成登录，插件自动设置岗位、城市和系统初筛，进入候选人列表；随后点击候选人并读取详情弹窗，在弹窗文本中匹配用户配置的职位关键词。命中时只记录“将打招呼”的预览，不发送真实消息。

回复处理、简历申请、对方同意后的下载和后续消息仍未接入。真实页面 DOM 还需要用户登录会话验证；遇到验证码、访问频繁、账号异常、登录失效或页面结构不明确时会立即停止，并写入 `runtime/stop_report.json`。不会绕过风控，也不会读取或打印密码、Cookie、登录态内容。

## Python/Playwright 备用路径（可选）

如果不使用普通浏览器扩展，也可以使用 Python/Playwright 路径：

```powershell
python -m boss_automation configure --output config.json
python -m boss_automation run --config config.json
```

默认是 `dry_run`，只演练不发送。下面的 `--send` 仅适用于已校准的 Python/Playwright 路径；扩展直连模式固定为演练，不接受真实发送。回复、简历申请和下载阶段使用：

```powershell
python -m boss_automation poll --config config.json --send
```

## 本地可视化面板

启动本地控制台：

```powershell
& "D:\playwright-learning\python\venv\Scripts\python.exe" -m boss_automation dashboard --config config.json
```

然后打开 `http://127.0.0.1:8765`。面板可以保存岗位/城市/系统初筛、详情关键词和消息模板，并显示插件页面浮层同步上报的实时状态、统计、日志和停止原因。扩展模式下，面板的启动按钮只提示从插件弹窗启动页面演练；不会由面板代替插件点击当前 BOSS 页面。面板只监听本机，不配置远程、不上传数据。

### 推荐流程：直接使用已打开的普通浏览器

1. 启动本地面板并打开 `http://127.0.0.1:8765`。
2. 在面板选择“连接当前浏览器（扩展）”，填写岗位、城市、系统初筛、详情关键词和演练上限并保存。
3. 在 Chrome/Edge 的扩展管理页开启开发者模式，加载已解压的 `browser_extension` 目录。
4. 刷新已经登录的 BOSS 标签页，点击扩展图标，点击“检测当前浏览器”。
5. 如果页面结构还没校准，先点“采集页面控件”；插件会把安全摘要保存到 `runtime/dom_probe.json`，用于修正选择器，不需要打开 DevTools 或手动找 XPath。
6. 在扩展弹窗点击“开始页面演练”。插件会在 BOSS 页面右上角显示运行浮层，面板同步显示日志。
7. 需要停止时，在扩展弹窗点击“停止页面演练”；风控或页面结构异常会自动停止并汇报原因。

当前插件演练只读取可见详情文本和明确控件，不发送真实打招呼、不处理回复、不申请或下载简历。页面控件采集只保存按钮、输入框、筛选面板和候选人卡片结构摘要，不保存完整候选人详情或简历文本。

### 连接已经打开的浏览器（可选）

普通已经打开的 Chrome/Edge 标签页不能被 Playwright 直接接管；需要先用本机 CDP 调试端口启动一个浏览器实例，并在其中打开 BOSS 直聘。例如 Chrome 路径按本机安装位置调整：

```powershell
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir="D:\work\014\runtime\cdp-browser-profile"
```

在这个窗口打开并登录 BOSS 后，面板的“浏览器模式”选择“连接已打开浏览器（CDP）”，CDP 地址保持 `http://127.0.0.1:9222`。程序会自动扫描已连接上下文并选择唯一的 BOSS 标签页；没有标签页或同时打开多个 BOSS 标签页时会停止并提示原因。建议使用独立的 CDP 浏览器配置目录，不要让自动化接管日常浏览器。

### Playwright/CDP 备用模式

如果需要继续使用旧的 Python/Playwright 路径，可选择面板的独立浏览器或 CDP 模式。普通已经打开的 Chrome/Edge 标签页仍不能被 Playwright 直接接管；该模式与上面的插件直连模式相互独立。
