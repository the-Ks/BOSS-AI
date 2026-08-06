const scanButton = document.getElementById("scanButton");
const statusBox = document.getElementById("status");

function render(message, kind = "") {
  statusBox.textContent = message;
  statusBox.className = `status ${kind}`.trim();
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
    render(`已连接：${title}\n请回到本地面板继续。`, "ok");
  });
});
