const scanButton = document.getElementById("scanButton");
const readOnlyScanButton = document.getElementById("readOnlyScanButton");
const m1DryRunButton = document.getElementById("m1DryRunButton");
const exportButton = document.getElementById("exportButton");
const statusBox = document.getElementById("status");

let lastReport = null;

function render(message, kind = "") {
  statusBox.textContent = message;
  statusBox.className = `status ${kind}`.trim();
}

function reportSummary(report) {
  const privacy = report.privacy_validation_result || { ok: false, blocked_categories: ["UNKNOWN"] };
  const found = Object.entries(report.fields || {})
    .filter(([, value]) => value && value.found)
    .map(([key]) => key)
    .slice(0, 12);
  const unknowns = (report.unknowns || []).slice(0, 8);
  return [
    `schema: ${report.schema_version || "UNKNOWN"}`,
    `page_kind: ${report.page_kind || "UNKNOWN"}`,
    `candidate_card_count: ${report.candidate_card_count || 0}`,
    `privacy: ${privacy.ok ? "PASS" : `BLOCKED ${privacy.blocked_categories.join(", ")}`}`,
    `fields: ${found.length ? found.join(", ") : "NONE"}`,
    `UNKNOWN: ${unknowns.length ? unknowns.join(", ") : "NONE"}`,
    "状态：WAITING_FOR_MANUAL_CALIBRATION_EXPORT",
  ].join("\n");
}

function resultSummary(result) {
  const normalized = BossScreeningProtocol.normalizeScreeningResult(result);
  return [
    `schema: ${normalized.schema_version}`,
    `state: ${normalized.current_state}`,
    `hard_filter: ${normalized.hard_filter_result}`,
    `preview_allowed: ${normalized.preview_allowed ? "true" : "false"}`,
    `simulation_preview_allowed: ${normalized.simulation_preview_allowed ? "true" : "false"}`,
    `send_action_available: ${normalized.send_action_available ? "true" : "false"}`,
    `error_code: ${normalized.error_code || "NONE"}`,
    normalized.reason ? `reason: ${normalized.reason}` : "",
  ].filter(Boolean).join("\n");
}

function refreshStatus() {
  render("正在恢复连接状态...");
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
      render("已连接当前 BOSS 标签页。\n请在候选人列表/推荐页手动点击“只读扫描”。", "ok");
    } else {
      render("尚未检测。\n请点击“检测当前浏览器”，并只保留一个 BOSS 标签页。");
    }
  });
}

scanButton.addEventListener("click", () => {
  scanButton.disabled = true;
  render("正在查找 BOSS 标签页...");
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
    render(`已连接：${title}\n本阶段只允许只读扫描，不会执行页面演练或发送。`, "ok");
  });
});

readOnlyScanButton.addEventListener("click", () => {
  readOnlyScanButton.disabled = true;
  render("正在执行只读扫描...");
  chrome.runtime.sendMessage({ type: "readonly_calibrate_boss_page" }, (response) => {
    readOnlyScanButton.disabled = false;
    if (chrome.runtime.lastError) {
      render(chrome.runtime.lastError.message, "error");
      return;
    }
    if (!response || !response.ok) {
      render((response && response.error) || "只读扫描失败", "error");
      return;
    }
    lastReport = response.attachment && response.attachment.calibration_report;
    exportButton.disabled = !(lastReport && lastReport.privacy_validation_result && lastReport.privacy_validation_result.ok);
    render(`只读扫描完成。\n${reportSummary(lastReport || {})}`, lastReport && lastReport.page_kind === "candidate_list" ? "warn" : "ok");
  });
});

m1DryRunButton.addEventListener("click", () => {
  m1DryRunButton.disabled = true;
  render("正在读取 Python M1 dry-run 状态...");
  chrome.runtime.sendMessage({ type: "m1_dry_run_from_readonly_scan" }, (response) => {
    m1DryRunButton.disabled = false;
    if (chrome.runtime.lastError) {
      render(chrome.runtime.lastError.message, "error");
      return;
    }
    if (!response || !response.ok) {
      render((response && response.error) || "M1 dry-run 状态读取失败", "error");
      return;
    }
    const result = response.attachment && response.attachment.screening_result;
    render(`Python M1 返回状态：\n${resultSummary(result)}`, "warn");
  });
});

exportButton.addEventListener("click", () => {
  if (!lastReport) {
    render("没有可导出的脱敏报告，请先只读扫描。", "error");
    return;
  }
  if (!lastReport.privacy_validation_result || !lastReport.privacy_validation_result.ok) {
    render("隐私校验未通过，禁止导出。", "error");
    return;
  }
  const blob = new Blob([`${JSON.stringify(lastReport, null, 2)}\n`], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "dom_calibration_report.v1.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  render("已准备导出脱敏 JSON。\n请检查报告后交给下一轮分析。", "ok");
});

refreshStatus();
