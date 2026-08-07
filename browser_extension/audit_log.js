(function initAuditLog(root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossAuditLog = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const MAX_LOGS = 100;
  const MAX_MESSAGE = 300;

  function nowIso() {
    return new Date().toISOString();
  }

  function redact(value) {
    return String(value || "")
      .replace(/(?:\+?86[-\s]?)?1[3-9]\d{9}/g, "[REDACTED_PHONE]")
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[REDACTED_EMAIL]")
      .replace(/\b(api[_-]?key|token|authorization|bearer|cookie|set-cookie)\b\s*[:=]\s*[\w.+\-/:]+/gi, "$1=[REDACTED_SECRET]")
      .replace(/\b(wx|wechat|weixin)\b\s*[:：=]\s*[A-Za-z0-9_-]{3,}/gi, "$1=[REDACTED_HANDLE]")
      .slice(0, MAX_MESSAGE);
  }

  function normalizeLogs(raw) {
    return Array.isArray(raw) ? raw.slice(-MAX_LOGS) : [];
  }

  function appendLog(rawLogs, level, event, message, extra = {}) {
    const logs = normalizeLogs(rawLogs);
    logs.push({
      at: nowIso(),
      level: ["info", "warn", "error"].includes(level) ? level : "info",
      event: redact(event).slice(0, 80),
      message: redact(message),
      extra: Object.keys(extra || {}).slice(0, 8).reduce((result, key) => {
        result[redact(key).slice(0, 60)] = redact(extra[key]).slice(0, 120);
        return result;
      }, {}),
    });
    return logs.slice(-MAX_LOGS);
  }

  function clearLogs() {
    return [];
  }

  return {
    MAX_LOGS,
    MAX_MESSAGE,
    redact,
    normalizeLogs,
    appendLog,
    clearLogs,
  };
});
