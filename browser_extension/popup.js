const scanButton = document.getElementById("scanButton");
const probeButton = document.getElementById("probeButton");
const startButton = document.getElementById("startButton");
const stopButton = document.getElementById("stopButton");
const statusBox = document.getElementById("status");

function render(message, kind = "") {
  statusBox.textContent = message;
  statusBox.className = `status ${kind}`.trim();
}

function refreshStatus() {
  render("正在恢复连接状态…");
  chrome.runtime.sendMessage({ type: "extension_status" }, (response) => {
    if (chrome.runtime.lastError) {
      render(chrome.runtime.lastError.message, "error");
      return;
    }
    if (!response || !response.ok) {
      render((response && response.error) || "恢复连接状态失败", "error");
      return;
    }
    if (response.attachment && response.attachment.connected) {
      const running = !!response.attachment.direct_running;
      startButton.disabled = running;
      stopButton.disabled = !running;
      render(
        running
          ? "已连接，页面演练正在运行。\n可关闭弹窗，BOSS 页面会继续执行。"
          : "已连接当前 BOSS 标签页\n关闭弹窗后连接仍会保持。",
        "ok",
      );
    } else {
      startButton.disabled = true;
      stopButton.disabled = true;
      render("尚未检测\n请点击上方按钮检测唯一的 BOSS 标签页。");
    }
  });
}

scanButton.addEventListener("click", () => {
  scanButton.disabled = true;
  render("正在查找 BOSS 标签页…");
  chrome.runtime.sendMessage({ type: "scan_boss_tabs" }, (response) => {
    scanButton.disabled = false;
    if (chrome.runtime.lastError) {
      render(chrome.runtime.lastError.message, "error");
      return;
    }
    if (!response || !response.ok) {
      render((response && response.error) || "检测失败", "error");
      return;
    }
    const title = response.attachment.tab_title || "BOSS 直聘标签页";
    startButton.disabled = false;
    stopButton.disabled = true;
    render(`已连接：${title}\n请点击“开始页面演练”或回到本地面板查看状态。`, "ok");
  });
});

probeButton.addEventListener("click", () => {
  probeButton.disabled = true;
  render("正在采集当前 BOSS 页面控件…");
  chrome.runtime.sendMessage({ type: "probe_boss_page" }, (response) => {
    probeButton.disabled = false;
    if (chrome.runtime.lastError) {
      render(chrome.runtime.lastError.message, "error");
      return;
    }
    if (!response || !response.ok) {
      render((response && response.error) || "页面控件采集失败", "error");
      return;
    }
    const probe = (response.attachment && response.attachment.probe) || {};
    startButton.disabled = false;
    render(`已采集页面控件摘要：${probe.path || "runtime/dom_probe.json"}\n可以把这个结果交给我继续修选择器。`, "ok");
  });
});

startButton.addEventListener("click", () => {
  startButton.disabled = true;
  render("正在启动当前 BOSS 页面演练…");
  chrome.runtime.sendMessage({ type: "start_direct_dry_run" }, (response) => {
    if (chrome.runtime.lastError) {
      startButton.disabled = false;
      render(chrome.runtime.lastError.message, "error");
      return;
    }
    if (!response || !response.ok) {
      startButton.disabled = false;
      render((response && response.error) || "启动页面演练失败", "error");
      return;
    }
    stopButton.disabled = false;
    render("页面演练已启动。\n可关闭弹窗，直接观察 BOSS 页面右上角运行提示。", "ok");
  });
});

stopButton.addEventListener("click", () => {
  stopButton.disabled = true;
  chrome.runtime.sendMessage({ type: "stop_direct_run" }, (response) => {
    if (chrome.runtime.lastError || !response || !response.ok) {
      render((response && response.error) || (chrome.runtime.lastError && chrome.runtime.lastError.message) || "停止页面演练失败", "error");
      return;
    }
    startButton.disabled = false;
    render("已请求停止页面演练。", "ok");
  });
});

refreshStatus();
