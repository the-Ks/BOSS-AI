(function initUiTextZhCn(root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossUiTextZhCn = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const SAFE_FALLBACK = "当前状态暂无法识别，请查看技术详情";
  const DEFAULT_UNKNOWN_FIELDS = Object.freeze([
    "real_candidate_card_selector",
    "real_platform_id_attribute",
    "real_greeting_control_selector",
    "real_field_selectors",
    "real_page_kind_classifier",
  ]);

  const GENERIC_STATUS_LABELS = Object.freeze({
    WAITING_FOR_CALIBRATION: "等待校准",
    WAITING_FOR_MANUAL_CALIBRATION_EXPORT: "等待人工导出校准报告",
    WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS: "等待更多人工校准报告",
    CALIBRATION_EVIDENCE_INSUFFICIENT: "校准证据不足",
    UNKNOWN: "待确认",
    PASS: "通过",
    FAIL: "未通过",
    DUPLICATE_SAMPLE: "重复样本，未计入",
    SCREENING_ENGINE_NOT_MIGRATED: "筛选引擎尚未迁移",
    candidate_list: "候选人列表",
    NOT_ALLOWED: "不允许",
    READY: "已就绪",
    LOCKED: "已锁定",
  });

  const CONTEXT_STATUS_LABELS = Object.freeze({
    runtime: Object.freeze({
      IDLE: "待命",
      OPENING_PAGE: "正在打开页面",
      PAGE_READY: "页面已就绪",
      WAITING_FOR_CALIBRATION: "等待校准",
      READ_ONLY_SCANNING: "正在只读扫描",
      PAUSED: "已暂停",
      BLOCKED: "已停止",
      ERROR: "发生错误",
    }),
    page_kind: Object.freeze({
      candidate_list: "候选人列表",
      UNKNOWN: "页面类型待确认",
    }),
    privacy: Object.freeze({
      PASS: "隐私检查通过",
      FAIL: "隐私检查未通过",
      BLOCKED: "隐私检查未通过",
      UNKNOWN: "隐私状态待确认",
    }),
    screening: Object.freeze({
      SCREENING_ENGINE_NOT_MIGRATED: "尚未迁移，自动筛选暂不可用",
      NOT_MIGRATED: "尚未迁移，自动筛选暂不可用",
      NOT_CONFIGURED: "尚未配置，自动筛选暂不可用",
      BLOCKED: "已阻断，自动筛选暂不可用",
      READY: "筛选引擎已就绪",
    }),
    permission: Object.freeze({
      NOT_ALLOWED: "不允许",
      READY: "已就绪",
      LOCKED: "已锁定",
    }),
  });

  const EVIDENCE_LABELS = Object.freeze({
    CALIBRATION_EVIDENCE_INSUFFICIENT: "校准证据不足",
    SINGLE_SAMPLE_INSUFFICIENT: "单个样本证据不足",
    MULTI_SAMPLE_REVIEW_REQUIRED: "需要人工对照多个样本",
    GENERIC_ANCHOR_REJECTED: "全页通用链接已拒绝",
    STRUCTURAL_EVIDENCE_OBSERVED_NOT_FROZEN: "已观察到结构证据，仍未冻结",
    PATH_OR_TITLE_ONLY_INSUFFICIENT: "仅路径或标题证据不足",
    UNKNOWN: "待确认",
  });

  const EVIDENCE_CONTEXT_LABELS = Object.freeze({
    card_boundary: Object.freeze({
      UNKNOWN: "待确认：候选人卡片定位证据还不够",
      SINGLE_SAMPLE_INSUFFICIENT: "待确认：候选人卡片定位仍需更多样本",
      MULTI_SAMPLE_REVIEW_REQUIRED: "需要人工对照多个样本确认卡片定位",
    }),
    greeting_control: Object.freeze({
      UNKNOWN: "待确认：按钮定位证据还不够，当前不可操作",
      SINGLE_SAMPLE_INSUFFICIENT: "待确认：打招呼按钮定位仍需更多样本，当前不可操作",
      MULTI_SAMPLE_REVIEW_REQUIRED: "需要人工对照多个样本确认按钮定位，当前不可操作",
      GENERIC_ANCHOR_REJECTED: "全页通用链接已拒绝，不能作为打招呼按钮",
    }),
    page_classifier: Object.freeze({
      UNKNOWN: "待确认：页面类型识别证据还不够",
      STRUCTURAL_EVIDENCE_OBSERVED_NOT_FROZEN: "已观察到页面结构证据，仍需更多样本确认",
      PATH_OR_TITLE_ONLY_INSUFFICIENT: "仅路径或标题不足以确认页面类型",
    }),
    field_evidence: Object.freeze({
      UNKNOWN: "待确认：候选人字段定位证据还不够",
      SINGLE_SAMPLE_INSUFFICIENT: "待确认：候选人字段定位仍需更多样本",
      MULTI_SAMPLE_REVIEW_REQUIRED: "需要人工对照多个样本确认字段定位",
    }),
  });

  const UNKNOWN_FIELD_LABELS = Object.freeze({
    real_candidate_card_selector: "候选人卡片定位规则",
    real_platform_id_attribute: "候选人平台标识",
    real_greeting_control_selector: "打招呼按钮定位规则",
    real_field_selectors: "候选人字段定位规则",
    real_page_kind_classifier: "页面类型识别规则",
  });

  const ERROR_LABELS = Object.freeze({
    CONTENT_SCRIPT_UNAVAILABLE: "当前页面暂时无法响应只读扫描，请确认 BOSS 页面已打开并重新加载扩展。",
    EMPTY_BACKGROUND_RESPONSE: "插件后台没有返回有效结果。",
    EMPTY_CONTENT_RESPONSE: "页面脚本没有返回有效结果。",
    NO_ALLOWED_BOSS_TAB: "未找到允许范围内的 BOSS 页面。",
    READONLY_SCAN_FAILED: "只读扫描未完成。",
    PRIVACY_VALIDATION_FAILED: "隐私检查未通过，不能导出报告。",
    CALIBRATION_REPORT_REJECTED: "校准报告未通过结构检查。",
    REDACTED_EXPORT_NOT_ALLOWED: "当前还没有可导出的脱敏报告。",
    SCREENING_ENGINE_NOT_MIGRATED: "尚未迁移，自动筛选暂不可用。",
    BACKGROUND_ERROR: "插件后台发生错误。",
  });

  function raw(value) {
    if (value == null || value === "") return "UNKNOWN";
    return String(value);
  }

  function statusLabel(value, context = "generic") {
    const key = raw(value);
    const contextMap = CONTEXT_STATUS_LABELS[context];
    if (contextMap && Object.prototype.hasOwnProperty.call(contextMap, key)) return contextMap[key];
    if (Object.prototype.hasOwnProperty.call(GENERIC_STATUS_LABELS, key)) return GENERIC_STATUS_LABELS[key];
    return SAFE_FALLBACK;
  }

  function stageTitle(runtime = {}) {
    return runtime && runtime.phase === "M2-A.2" ? "当前阶段：真实页面校准" : "当前阶段：待确认";
  }

  function stageSubtitle(runtime = {}, summary = {}) {
    const nextRequired = summary.next_required_status
      || (runtime.calibration_status && runtime.calibration_status.next_required_status)
      || runtime.stage_status;
    if (nextRequired === "WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS") {
      return "等待收集更多独立样本";
    }
    if (nextRequired === "WAITING_FOR_MANUAL_CALIBRATION_EXPORT") {
      return "等待人工导出校准报告";
    }
    return statusLabel(nextRequired, "generic");
  }

  function runtimeBadge(value) {
    return statusLabel(value, "runtime");
  }

  function pageStatus(pageStatusValue = {}) {
    const pageKind = statusLabel(pageStatusValue.page_kind || "UNKNOWN", "page_kind");
    if (pageStatusValue.tab_id) return `${pageKind} · 标签页 ${pageStatusValue.tab_id}`;
    return pageKind;
  }

  function calibrationStatus(summary = {}, runtime = {}) {
    const value = summary.report_available
      ? (summary.evidence_status || summary.selector_status)
      : ((runtime.calibration_status && runtime.calibration_status.next_required_status) || runtime.stage_status);
    return statusLabel(value, "generic");
  }

  function privacyStatus(summary = {}) {
    if (!summary.report_available) return statusLabel("UNKNOWN", "privacy");
    if (summary.privacy_ok === true) return statusLabel("PASS", "privacy");
    return statusLabel("BLOCKED", "privacy");
  }

  function evidenceLabel(value, context = "generic") {
    const key = raw(value);
    const contextMap = EVIDENCE_CONTEXT_LABELS[context];
    if (contextMap && Object.prototype.hasOwnProperty.call(contextMap, key)) return contextMap[key];
    if (Object.prototype.hasOwnProperty.call(EVIDENCE_LABELS, key)) return EVIDENCE_LABELS[key];
    return SAFE_FALLBACK;
  }

  function selectorRule(realSelectorFrozen) {
    if (realSelectorFrozen === true) {
      return {
        title: "真实页面定位规则：已确认",
        description: "定位规则仍需经过人工审核后才能进入后续授权阶段。",
      };
    }
    return {
      title: "真实页面定位规则：尚未确认",
      description: "正在通过多个独立样本验证页面结构，目前不能用于自动操作。",
    };
  }

  function unknownFieldLabel(fieldName) {
    const key = raw(fieldName);
    return UNKNOWN_FIELD_LABELS[key] || "待确认字段";
  }

  function unknownFieldLabels(fieldNames) {
    const source = Array.isArray(fieldNames) && fieldNames.length ? fieldNames : DEFAULT_UNKNOWN_FIELDS;
    return source.map((fieldName) => unknownFieldLabel(fieldName));
  }

  function sampleProgress(summary = {}, options = {}) {
    const count = Number(summary.independent_sample_count || 0);
    if (options.lastScanDuplicate === true) {
      return {
        title: "本次扫描与已有样本重复，因此未增加独立样本数。",
        description: "请手动切换到不同岗位或不同列表状态后，再次采集。",
      };
    }
    if (count <= 0) {
      return {
        title: "尚未采集校准样本",
        description: "请在不同候选列表状态下手动执行只读扫描。",
      };
    }
    return {
      title: `已记录 ${count} 个独立样本`,
      description: "仍需更多不同页面状态的样本进行对照。",
    };
  }

  function screeningStatus(screeningEngine = {}) {
    return statusLabel(screeningEngine.reason || screeningEngine.state || "UNKNOWN", "screening");
  }

  function automationPermission(allowed) {
    return allowed === true ? "已就绪" : "自动化已锁定";
  }

  function greetingPermission(allowed) {
    return allowed === true ? "已就绪" : "不允许";
  }

  function errorText(errorCode) {
    const key = raw(errorCode);
    return ERROR_LABELS[key] || SAFE_FALLBACK;
  }

  function operationSummary(kind, response = {}, options = {}) {
    if (!response || response.ok === false) {
      return `操作未完成：${errorText(response && response.error_code)}`;
    }
    if (kind === "settings") return "设置已保存。自动筛选和真实打招呼仍未授权。";
    if (kind === "open_boss") return "已打开或复用 BOSS 页面。页面状态会在上方更新。";
    if (kind === "readonly_scan") {
      const progress = sampleProgress(response.report_summary || response.calibration_summary || {}, options);
      return `只读扫描完成。\n${progress.title}\n${progress.description}\n隐私检查通过后可以导出脱敏报告。`;
    }
    if (kind === "privacy_preview") {
      const preview = response.preview || {};
      const privacy = preview.privacy_ok ? "隐私检查通过" : "隐私状态待确认";
      const exportState = preview.export_allowed ? "当前可导出脱敏报告" : "当前还没有可导出的脱敏报告";
      return `${privacy}。\n${exportState}。\n只读报告会过滤联系方式、认证信息、完整 DOM、完整页面文本和精确年龄文本。`;
    }
    if (kind === "export") {
      return `脱敏报告已生成：${response.filename || "校准报告"}\n文件格式：JSON`;
    }
    return "操作已完成。";
  }

  function technicalRows(payload = {}) {
    const runtime = payload.runtime || {};
    const summary = payload.last_report_summary || {};
    const calibration = payload.calibration_summary || {};
    const permissions = runtime.permissions || {};
    const screeningEngine = runtime.screening_engine || {};
    const rows = [
      ["当前阶段代码", runtime.phase],
      ["阶段状态枚举", runtime.stage_status],
      ["运行状态枚举", runtime.runtime_state],
      ["页面类型原值", runtime.page_status && runtime.page_status.page_kind],
      ["报告 schema", summary.schema_version],
      ["selector 状态原值", summary.selector_status || (runtime.calibration_status && runtime.calibration_status.selector_status)],
      ["证据状态原值", summary.evidence_status || calibration.evidence_status],
      ["下一步状态原值", summary.next_required_status || calibration.next_required_status],
      ["real_selector_frozen", summary.real_selector_frozen === true ? "true" : "false"],
      ["原始 UNKNOWN 字段", Array.isArray(summary.unknowns) && summary.unknowns.length ? summary.unknowns.join(", ") : DEFAULT_UNKNOWN_FIELDS.join(", ")],
      ["筛选引擎状态", screeningEngine.state],
      ["筛选引擎原因", screeningEngine.reason],
      ["自动筛选权限", permissions.automatic_screening_allowed === true ? "true" : "false"],
      ["真实打招呼权限", permissions.real_greeting_allowed === true ? "true" : "false"],
    ];
    return rows.map(([label, value]) => ({ label, value: raw(value) }));
  }

  return {
    SAFE_FALLBACK,
    DEFAULT_UNKNOWN_FIELDS,
    GENERIC_STATUS_LABELS,
    UNKNOWN_FIELD_LABELS,
    statusLabel,
    stageTitle,
    stageSubtitle,
    runtimeBadge,
    pageStatus,
    calibrationStatus,
    privacyStatus,
    evidenceLabel,
    selectorRule,
    unknownFieldLabel,
    unknownFieldLabels,
    sampleProgress,
    screeningStatus,
    automationPermission,
    greetingPermission,
    errorText,
    operationSummary,
    technicalRows,
  };
});
