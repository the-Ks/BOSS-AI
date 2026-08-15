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
    WAITING_FOR_FIRST_V4_MANUAL_CALIBRATION_EXPORT: "等待第一份 v4 人工校准报告",
    WAITING_FOR_FIRST_COUNT_ONLY_MANUAL_CALIBRATION_EXPORT: "等待第一份 COUNT_ONLY 人工校准报告",
    WAITING_FOR_FIRST_POST_FIX_COUNT_ONLY_MANUAL_CALIBRATION_EXPORT: "等待第一份修复后 COUNT_ONLY 人工校准报告",
    WAITING_FOR_ACTIVE_SCENE_TAB_PROBE_MANUAL_EXPORT: "等待激活场景标签探针人工导出",
    WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST: "等待当前可见候选人列表手动复验",
    WAITING_FOR_CANDIDATE_DETAIL_MANUAL_CALIBRATION: "等待候选人详情页手动校准",
    WAITING_FOR_CANDIDATE_DETAIL_ROOT_FIELD_MANUAL_RETEST: "等待候选人详情根与字段手动复验",
    WAITING_FOR_CANDIDATE_DETAIL_FIELD_PROBE_MANUAL_RETEST: "等待候选人详情字段探针手动复验",
    WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_MANUAL_RETEST: "等待候选人详情浮窗手动复验",
    WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_PAIRED_MANUAL_CAPTURE: "等待候选人详情浮窗成对结构采样",
    WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_PAIRED_MANUAL_RETEST: "等待候选人详情浮窗成对结构复验",
    WAITING_FOR_LIST_HARD_NEGATIVE_FIELD_TRACE_PAIRED_MANUAL_RETEST: "等待列表 hard-negative 与字段 trace 修复后的成对复验",
    WAITING_FOR_CANDIDATE_DETAIL_FIELD_TRACE_MANUAL_REVIEW: "等待候选人详情字段 trace 人工审查",
    WAITING_FOR_CANDIDATE_DETAIL_LAYOUT_SHADOW_PAIRED_MANUAL_RETEST: "等待候选人详情 layout shadow 成对复验",
    WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS: "等待更多人工校准报告",
    M2_A2_COUNT_ONLY_LIST_ITEM_BOUNDARY_FIX_READY: "COUNT_ONLY 列表项边界修复已就绪",
    M2_A2_ACTIVE_SCENE_TAB_EVIDENCE_PROBE_READY: "激活场景标签证据探针已就绪",
    M2_A2_CURRENT_VISIBLE_CANDIDATE_LIST_READY: "当前可见候选人列表校准已就绪",
    M2_A2_CANDIDATE_DETAIL_READONLY_CALIBRATION_READY: "候选人详情页只读校准已就绪",
    M2_A2_CANDIDATE_DETAIL_ROOT_FIELD_PROBE_READY: "候选人详情根与字段探针已就绪",
    M2_A2_CANDIDATE_DETAIL_FIELD_PROBE_REMEDIATION_READY: "候选人详情字段探针修复已就绪",
    M2_A2_CANDIDATE_DETAIL_OVERLAY_SCOPE_GUARD_READY: "候选人详情浮窗作用域防护已就绪",
    M2_A2_CANDIDATE_DETAIL_OVERLAY_PAIRED_DELTA_PROBE_READY: "候选人详情浮窗成对差分探针已就绪",
    M2_A2_PAIRED_OVERLAY_CANDIDATE_CONVERGENCE_READY: "成对浮窗候选收敛修复已就绪",
    M2_A2_LIST_HARD_NEGATIVE_FIELD_TRACE_STATE_FIX_READY: "列表详情误判防护、字段 trace 与成对状态修复已就绪",
    M2_A2_DETECTOR_LEDGER_UI_SEMANTICS_LAYOUT_SHADOW_READY: "字段 detector 账本、计数语义与 layout shadow 诊断已就绪",
    IDLE: "待开始",
    CAPTURING_BASELINE: "正在记录点击前结构",
    BASELINE_CAPTURED_WAITING_FOR_USER_OPEN_DETAIL: "点击前结构已记录，等待你手动打开详情浮窗",
    CAPTURING_AFTER: "正在记录点击后结构",
    COMPARING: "正在比较点击前后结构",
    PAIRED_EVIDENCE_READY: "成对结构证据已生成，等待人工审核",
    BASELINE_REJECTED_DETAIL_ALREADY_VISIBLE: "点击前已存在详情浮窗，已停止",
    AFTER_REJECTED_NO_STRUCTURAL_DELTA: "点击后未发现结构差分，已停止",
    PAIR_CONTEXT_CHANGED: "页面上下文变化，已停止",
    PAIR_EXPIRED: "成对会话已过期",
    PAIR_CANCELLED: "成对会话已取消",
    BLOCKED_NEEDS_REAL_PAGE_EVIDENCE: "需要最小真实页面证据",
    CALIBRATION_EVIDENCE_INSUFFICIENT: "校准证据不足",
    LIST_COUNT_ONLY_CALIBRATION_COMPLETE: "列表 COUNT_ONLY 校准已闭合",
    DETAIL_FIELD_EVIDENCE_INSUFFICIENT: "详情字段证据不足",
    DETAIL_ROOT_OBSERVED_NOT_FROZEN: "已观察到详情根节点，仍未冻结",
    DETAIL_ROOT_NOT_OBSERVED: "未观察到候选人详情根",
    DETAIL_ROOT_AMBIGUOUS: "候选人详情根节点不唯一",
    DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN: "已唯一观察到详情根，仍未冻结",
    CURRENT_VISIBLE_CANDIDATE_DETAIL: "候选人详情页",
    COUNT_ONLY: "仅统计候选人卡片",
    NOT_REQUIRED_FOR_CANDIDATE_LIST: "列表页无需提取详情字段",
    UNKNOWN: "待确认",
    PASS: "通过",
    FAIL: "未通过",
    DUPLICATE_SAMPLE: "重复样本，未计入",
    SCREENING_ENGINE_NOT_MIGRATED: "筛选引擎尚未迁移",
    candidate_list: "候选人列表",
    candidate_detail: "候选人详情",
    candidate_list_with_detail: "列表与详情同时可见",
    unknown: "页面状态待确认",
    NOT_ALLOWED: "不允许",
    READY: "已就绪",
    LOCKED: "已锁定",
  });

  const CONTEXT_STATUS_LABELS = Object.freeze({
    runtime: Object.freeze({
      IDLE: "待命",
      OPENING_PAGE: "正在打开页面",
      PAGE_READY: "页面已就绪",
      WAITING_FOR_READINESS: "正在等待页面就绪",
      WAITING_FOR_CALIBRATION: "等待校准",
      READ_ONLY_SCANNING: "正在只读扫描",
      PAUSED: "已暂停",
      BLOCKED: "已停止",
      ERROR: "发生错误",
    }),
    page_kind: Object.freeze({
      candidate_list: "候选人列表",
      candidate_detail: "候选人详情",
      candidate_list_with_detail: "列表与详情同时可见",
      unknown: "页面状态待确认",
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
    CANDIDATE_CARD_BOUNDARY_INVALID: "候选人卡片边界未确认",
    SCENE_MISMATCH_NOT_COUNTED: "场景不一致，本次不计入校准",
    CARD_BOUNDARY_OBSERVED_NOT_FROZEN: "已观察到卡片边界，仍未冻结",
    LIST_COUNT_ONLY_CALIBRATION_COMPLETE: "列表 COUNT_ONLY 校准已闭合",
    STRUCTURAL_EVIDENCE_OBSERVED_NOT_FROZEN: "已观察到结构证据，仍未冻结",
    STRUCTURAL_EVIDENCE_CONFLICT_OR_LOADING: "结构冲突或加载未完成",
    PATH_OR_TITLE_ONLY_INSUFFICIENT: "仅路径或标题证据不足",
    CARD_BOUNDARY_TOO_WIDE: "卡片边界过大",
    NOT_REQUIRED_FOR_CANDIDATE_LIST: "列表页无需提取详情字段",
    NOT_RUN_NO_QUALIFIED_DETAIL_ROOT: "未取得唯一合格详情根，字段探针未运行",
    POST_COMPLETION_LIST_OBSERVATION_NOT_COUNTED: "列表闭合后观察样本，未计入有效样本",
    DETAIL_FIELD_EVIDENCE_INSUFFICIENT: "详情字段证据不足",
    DETAIL_ROOT_OBSERVED_NOT_FROZEN: "已观察到详情根节点，仍未冻结",
    DETAIL_ROOT_NOT_OBSERVED: "未观察到候选人详情根",
    DETAIL_ROOT_AMBIGUOUS: "候选人详情根节点不唯一",
    DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN: "已唯一观察到详情根，仍未冻结",
    DETAIL_GREETING_CONTROL_OBSERVED_NOT_FROZEN: "已观察到详情页操作控件，仍未冻结",
    candidate_detail_not_observed: "未观察到候选人详情区域",
    candidate_detail_scope_mismatch: "候选人详情范围不匹配",
    candidate_detail_root_ambiguous: "候选人详情根节点不唯一",
    candidate_detail_structure_insufficient: "候选人详情结构证据不足",
    VALID: "有效",
    INVALID: "未确认",
    UNKNOWN: "待确认",
  });

  const EVIDENCE_CONTEXT_LABELS = Object.freeze({
    card_boundary: Object.freeze({
      UNKNOWN: "待确认：候选人卡片定位证据还不够",
      CANDIDATE_CARD_BOUNDARY_INVALID: "未确认：候选人卡片边界无效，本次不能计入校准",
      SCENE_MISMATCH_NOT_COUNTED: "未确认：人工场景与页面结构证据不一致，本次不能计入校准",
      CARD_BOUNDARY_OBSERVED_NOT_FROZEN: "已观察到候选人卡片边界，仍未冻结真实 selector",
      SINGLE_SAMPLE_INSUFFICIENT: "待确认：候选人卡片定位仍需更多样本",
      MULTI_SAMPLE_REVIEW_REQUIRED: "需要人工对照多个样本确认卡片定位",
      LIST_COUNT_ONLY_CALIBRATION_COMPLETE: "列表 COUNT_ONLY 证据已闭合；真实 selector 仍未冻结，下一步转入候选人详情页只读校准",
    }),
    greeting_control: Object.freeze({
      UNKNOWN: "待确认：按钮定位证据还不够，当前不可操作",
      SINGLE_SAMPLE_INSUFFICIENT: "待确认：打招呼按钮定位仍需更多样本，当前不可操作",
      MULTI_SAMPLE_REVIEW_REQUIRED: "需要人工对照多个样本确认按钮定位，当前不可操作",
      GENERIC_ANCHOR_REJECTED: "全页通用链接已拒绝，不能作为打招呼按钮",
      CANDIDATE_CARD_BOUNDARY_INVALID: "候选人卡片边界未确认，不能确认打招呼按钮",
      CARD_BOUNDARY_TOO_WIDE: "卡片边界过大，不能确认打招呼按钮",
      LIST_COUNT_ONLY_CALIBRATION_COMPLETE: "列表 COUNT_ONLY 证据已闭合；打招呼控件仍未冻结，当前不可操作",
      DETAIL_GREETING_CONTROL_OBSERVED_NOT_FROZEN: "已观察到详情页操作控件，仍未冻结，当前不可操作",
    }),
    page_classifier: Object.freeze({
      UNKNOWN: "待确认：页面类型识别证据还不够",
      STRUCTURAL_EVIDENCE_OBSERVED_NOT_FROZEN: "已观察到页面结构证据，仍需更多样本确认",
      STRUCTURAL_EVIDENCE_CONFLICT_OR_LOADING: "页面结构冲突或加载未完成，不能计入成功证据",
      PATH_OR_TITLE_ONLY_INSUFFICIENT: "仅路径或标题不足以确认页面类型",
    }),
    field_evidence: Object.freeze({
      UNKNOWN: "待确认：候选人字段定位证据还不够",
      SINGLE_SAMPLE_INSUFFICIENT: "待确认：候选人字段定位仍需更多样本",
      MULTI_SAMPLE_REVIEW_REQUIRED: "需要人工对照多个样本确认字段定位",
      NOT_REQUIRED_FOR_CANDIDATE_LIST: "列表页无需提取候选人详情字段",
      DETAIL_FIELD_EVIDENCE_INSUFFICIENT: "详情页只记录字段结构形状，真实字段 selector 仍未冻结",
    }),
  });

  const UNKNOWN_FIELD_LABELS = Object.freeze({
    real_candidate_card_selector: "候选人卡片定位规则",
    real_platform_id_attribute: "候选人平台标识（列表页不采集）",
    real_greeting_control_selector: "打招呼按钮定位规则",
    real_field_selectors: "候选人详情字段定位规则（列表页无需提取）",
    real_page_kind_classifier: "页面类型识别规则",
  });

  const ERROR_LABELS = Object.freeze({
    CONTENT_SCRIPT_UNAVAILABLE: "当前页面暂时无法响应只读扫描，请确认 BOSS 页面已打开并重新加载扩展。",
    CONTENT_SCRIPT_NOT_READY: "扩展页面连接尚未就绪，本次没有形成校准样本。",
    CONTENT_SCRIPT_VERSION_MISMATCH: "页面中的扩展脚本版本与后台不一致，请重新加载扩展后重试。",
    SUPPORTED_FRAME_NOT_READY: "可扫描页面框架尚未就绪，本次没有形成校准样本。",
    NO_SUPPORTED_FRAME: "未找到可扫描页面框架，本次没有形成校准样本。",
    PAGE_NOT_READY: "页面仍在加载，本次没有形成校准样本。",
    MESSAGE_RECEIVER_MISSING: "页面脚本尚未接收消息，本次没有形成校准样本。",
    MESSAGE_TIMEOUT: "等待页面脚本响应超时，本次没有形成校准样本。",
    MESSAGE_PORT_CLOSED: "页面消息端口已关闭，本次没有形成校准样本。",
    ACTIVE_TAB_CHANGED: "扫描期间目标标签页发生变化，本次结果已丢弃。",
    STALE_RESPONSE_IGNORED: "旧扫描响应已忽略，历史样本未受影响。",
    SCAN_ALREADY_IN_PROGRESS: "已有一次只读扫描正在进行，请等待其结束。",
    SCENE_NOT_EVALUATED: "本次扫描未完成，场景尚未评估。",
    SCENE_MISMATCH: "人工选择场景与页面识别结果不一致，本次未计入样本。",
    RUNTIME_STATE_UNAVAILABLE: "后台运行状态暂时不可用。",
    EMPTY_BACKGROUND_RESPONSE: "插件后台没有返回有效结果。",
    EMPTY_CONTENT_RESPONSE: "页面脚本没有返回有效结果。",
    NO_ACTIVE_TAB: "未找到当前活动的 BOSS 标签页。",
    NO_ALLOWED_BOSS_TAB: "未找到允许范围内的 BOSS 页面。",
    UNSUPPORTED_PAGE: "当前活动标签页不在 BOSS 允许范围内。",
    ACTIVE_TAB_NOT_FOUND: "未找到当前活动标签页。",
    ACTIVE_TAB_NOT_BOSS: "当前活动标签页不是允许范围内的 BOSS 页面。",
    BACKGROUND_NO_RESPONSE: "插件后台没有返回截图结果。",
    BACKGROUND_BAD_SCHEMA: "截图响应结构无效，未生成预览。",
    RUNTIME_MESSAGE_FAILED: "Side Panel 与后台通信失败。",
    CAPTURE_REQUEST_TIMEOUT: "截图请求超时，未生成预览。",
    CAPTURE_SESSION_MISMATCH: "截图响应不属于当前请求，已忽略。",
    CAPTURE_CLICK_HANDLER_NOT_BOUND: "截图按钮事件未正确绑定。",
    CAPTURE_PERMISSION_UNAVAILABLE: "当前扩展缺少可用的当前标签页截图能力。",
    REGION_SELECTION_NOT_AVAILABLE: "当前页面尚未加载图形区域选择器，请重新加载扩展和 BOSS 页面后重试。",
    REGION_NOT_SELECTED: "尚未选择候选人详情截图区域。",
    REGION_TOO_SMALL: "选择区域过小，请覆盖完整候选人详情正文区域。",
    REGION_OUT_OF_BOUNDS: "选择区域超出当前可见页面范围。",
    CAPTURE_REGION_MISSING: "尚未选择候选人详情截图区域。",
    CAPTURE_REGION_INVALID: "截图区域无效，请重新选择详情区域。",
    CAPTURE_ALREADY_IN_PROGRESS: "已有一次图形采集正在进行，请等待其结束。",
    VISIBLE_TAB_CAPTURE_FAILED: "当前屏截图失败，未保存任何截图。",
    INVALID_CAPTURE_DATA_URL: "截图数据结构无效，未生成预览。",
    IMAGE_DECODE_FAILED: "截图解码失败，未生成预览。",
    CROP_FAILED: "截图裁剪失败，未生成预览。",
    CROP_REGION_OUT_OF_BOUNDS: "截图区域超出图片边界，未生成预览。",
    IMAGE_CROP_FAILED: "截图裁剪失败，未生成预览。",
    BLOB_CREATION_FAILED: "裁剪 Blob 创建失败，未生成预览。",
    OBJECT_URL_CREATION_FAILED: "本地预览链接创建失败。",
    SEGMENT_COMMIT_FAILED: "截图段提交失败，未保存截图。",
    CAPTURE_SEGMENT_LIMIT_REACHED: "截图数量或大小超过本阶段限制。",
    CAPTURE_SEGMENT_REQUIRED: "请先截取并添加至少一张候选人详情截图。",
    STALE_CAPTURE_RESPONSE_IGNORED: "旧截图响应已忽略。",
    CAPTURE_SESSION_CLEARED_BY_NAVIGATION: "页面导航后已清空本次图形采集会话。",
    RESUME_CANVAS_CAPTURE_NOT_AVAILABLE: "当前页面尚未加载 Canvas 简历采集能力，请重新加载扩展和 BOSS 页面后重试。",
    RESUME_CANVAS_NOT_FOUND: "未找到当前可见候选人详情 Canvas。",
    RESUME_CANVAS_NOT_VISIBLE: "候选人详情 Canvas 当前不可见。",
    RESUME_CANVAS_ZERO_SIZE: "候选人详情 Canvas 尺寸无效。",
    RESUME_CANVAS_AMBIGUOUS: "候选人详情 Canvas 不唯一，已停止采集。",
    RESUME_CANVAS_OUTSIDE_DETAIL_REGION: "候选人详情 Canvas 不在可见详情区域内。",
    CANVAS_SESSION_NOT_STARTED: "请先开始 Canvas 简历采集会话。",
    CANVAS_SESSION_ALREADY_COMPLETED: "本次 Canvas 简历采集已完成，请重新开始新会话。",
    CANVAS_RESPONSE_SCHEMA_INVALID: "Canvas 采集响应结构无效。",
    CANVAS_PRIVACY_CONTRACT_VIOLATION: "Canvas 采集响应违反隐私契约，已拒绝。",
    CANVAS_SERIALIZATION_UNAVAILABLE: "当前 Canvas 不支持安全序列化。",
    CANVAS_ORIGIN_TAINTED: "Canvas 受跨域内容污染，无法导出像素。",
    CANVAS_CONTROL_TRANSFERRED: "Canvas 控制权已转移，无法导出像素。",
    CANVAS_BLOB_EMPTY: "Canvas 返回空图片，未添加段。",
    CANVAS_BLOB_TOO_LARGE: "单段 Canvas 图片超过大小上限。",
    CANVAS_MIME_INVALID: "Canvas 图片 MIME 类型无效。",
    CANVAS_DATA_URL_INVALID: "Canvas 图片 data URL 无效。",
    CANVAS_FILE_READER_FAILED: "Canvas 图片读取失败。",
    CANVAS_CAPTURE_TIMEOUT: "Canvas 像素读取超时。",
    CANVAS_CAPTURE_FAILED: "Canvas 像素采集失败，未添加段。",
    CANVAS_CAPTURE_STALE: "旧 Canvas 采集响应已忽略。",
    CANVAS_DUPLICATE_FRAME: "本段与已采集画面完全重复，请手动向下滚动后再采集。",
    CANVAS_TOTAL_BYTES_LIMIT_REACHED: "本次 Canvas 会话总大小已达到上限。",
    CANVAS_SEGMENT_REQUIRED: "请先采集至少一段 Canvas 画面。",
    READONLY_SCAN_FAILED: "只读扫描未完成。",
    READER_NOT_AVAILABLE: "当前页面尚未加载候选人字段读取器，请重新加载扩展和 BOSS 页面后重试。",
    READER_NOT_INVOKED: "候选人字段读取请求尚未发起或已有请求正在进行。",
    NO_VISIBLE_CANDIDATE_DETAIL: "当前页面没有可读取的候选人详情。",
    NO_FIELDS_EXTRACTED: "已调用读取器，但没有读到可展示字段。",
    INVALID_RESPONSE_SCHEMA: "页面脚本返回的候选人字段结构无效。",
    VOLATILE_STATE_WRITE_FAILED: "候选人字段未能写入当前会话内存。",
    SIDE_PANEL_RENDER_FAILED: "Side Panel 渲染候选人字段失败。",
    UNEXPECTED_READ_ERROR: "读取候选人字段时发生未预期错误。",
    PRIVACY_VALIDATION_FAILED: "隐私检查未通过，不能导出报告。",
    CALIBRATION_REPORT_REJECTED: "校准报告未通过结构检查。",
    PAIRED_OVERLAY_SESSION_ALREADY_ACTIVE: "已有一次成对结构校准正在进行。",
    PAIRED_OVERLAY_PROBE_NOT_LOADED: "页面中的成对结构探针尚未加载，请重新加载扩展。",
    PAIRED_OVERLAY_BASELINE_FAILED: "点击前结构记录失败，本次没有形成样本。",
    PAIRED_OVERLAY_AFTER_FAILED: "点击后结构记录失败，本次没有形成样本。",
    PAIR_CONTEXT_CHANGED: "页面、标签页或 frame 上下文已变化，本次结果已丢弃。",
    PAIR_EXPIRED: "成对结构校准已过期，请重新记录点击前结构。",
    BASELINE_REJECTED_DETAIL_ALREADY_VISIBLE: "点击前已存在详情浮窗，请先关闭浮窗。",
    BLOCKED_NEEDS_REAL_PAGE_EVIDENCE: "当前证据不足，需要按提示导出一次成对脱敏报告。",
    REDACTED_EXPORT_NOT_ALLOWED: "当前还没有可导出的脱敏报告。",
    DIAGNOSTIC_ALREADY_CONSUMED: "本次脱敏结构诊断样本已经导出，一次性授权已消耗。",
    DETAIL_ROOT_NOT_UNIQUE: "当前没有唯一合格的候选人详情根，未导出诊断样本。",
    DETAIL_ROOT_NOT_VISIBLE: "当前候选人详情根不可见，未导出诊断样本。",
    PAIRED_PROVENANCE_NOT_READY: "成对结构证据尚未连续闭合，未导出诊断样本。",
    ORIGIN_NOT_ALLOWED: "当前标签页不在允许的 BOSS HTTPS 范围内，未导出诊断样本。",
    PHASE_NOT_ALLOWED: "当前阶段不允许导出该诊断样本。",
    DIAGNOSTIC_NODE_LIMIT_EXCEEDED: "详情根结构节点超过安全上限，未导出截断样本。",
    REDACTED_DOM_STRUCTURE_DIAGNOSTIC_NOT_LOADED: "页面中的脱敏结构诊断器尚未加载，请重新加载扩展。",
    REDACTED_DOM_STRUCTURE_DIAGNOSTIC_V2_NOT_LOADED: "页面中的扩展范围脱敏结构诊断器尚未加载，请重新加载扩展。",
    V2_BUTTON_ELEMENT_NOT_FOUND: "扩展范围导出按钮未找到，未发起采集。",
    V2_EVENT_HANDLER_NOT_BOUND: "扩展范围导出按钮事件未绑定，未发起采集。",
    V2_DIAGNOSTIC_STATE_QUERY_FAILED: "无法确认 v2 一次性授权状态，未发起采集。",
    V2_DIAGNOSTIC_ALREADY_CONSUMED: "扩展范围脱敏结构诊断样本已经导出，v2 一次性授权已消耗。",
    V2_DIAGNOSTIC_IN_PROGRESS: "扩展范围脱敏结构诊断正在生成，请等待当前请求结束。",
    V2_DIAGNOSTIC_REQUEST_IN_PROGRESS: "扩展范围脱敏结构诊断正在生成，请等待当前请求结束。",
    V2_DIAGNOSTIC_AVAILABLE: "扩展范围脱敏结构诊断可导出。",
    V2_DIAGNOSTIC_CONSUMED: "扩展范围脱敏结构诊断已消费。",
    V2_DIAGNOSTIC_STATE_UNAVAILABLE: "扩展范围脱敏结构诊断状态暂不可用。",
    V2_PROTOCOL_REQUEST_REJECTED: "扩展范围导出请求未通过协议校验。",
    V2_BACKGROUND_NO_RESPONSE: "插件后台没有返回 v2 诊断结果。",
    V2_CONTENT_NO_RESPONSE: "页面脚本没有返回 v2 诊断结果。",
    V2_RUNTIME_LAST_ERROR: "插件消息通道返回运行时错误。",
    V2_RESPONSE_SCHEMA_INVALID: "插件后台返回的 v2 响应结构无效。",
    V2_REPORT_SCHEMA_INVALID: "扩展范围脱敏结构诊断样本未通过结构校验。",
    V2_REPORT_PRIVACY_VALIDATION_FAILED: "扩展范围脱敏结构诊断样本未通过隐私校验。",
    V2_BLOB_CREATION_FAILED: "本地 JSON 文件对象创建失败。",
    V2_OBJECT_URL_CREATION_FAILED: "本地下载链接创建失败。",
    V2_DOWNLOAD_TRIGGER_FAILED: "本地下载触发失败。",
    V2_DIAGNOSTIC_CONSUMED_WITHOUT_CONFIRMED_DOWNLOAD: "v2 一次性授权已消耗，但本地下载未确认触发；不得自动重采。",
    V2_UNEXPECTED_FAILURE: "扩展范围导出发生未预期失败。",
    V2_EXPANDED_SCOPE_NOT_FOUND: "未找到同时包含身份摘要、正式详情区块和 v1 根的最小安全共同祖先。",
    V2_SCOPE_APP_SHELL_REJECTED: "扩展范围触及页面外壳，已停止导出。",
    V2_SCOPE_UNRELATED_REGION_REJECTED: "扩展范围触及无关区域，已停止导出。",
    V2_DIAGNOSTIC_NODE_LIMIT_EXCEEDED: "扩展范围结构节点超过安全上限，未导出截断样本。",
    V2_DOM_STRUCTURE_DIAGNOSTIC_FAILED: "扩展范围脱敏结构诊断样本生成失败。",
    V2_DOM_STRUCTURE_DIAGNOSTIC_INVALID: "扩展范围脱敏结构诊断样本未通过结构校验。",
    DOM_STRUCTURE_DIAGNOSTIC_FAILED: "脱敏结构诊断样本生成失败。",
    DOM_STRUCTURE_DIAGNOSTIC_INVALID: "脱敏结构诊断样本未通过结构校验。",
    SCREENING_ENGINE_NOT_MIGRATED: "尚未迁移，自动筛选暂不可用。",
    BACKGROUND_ERROR: "插件后台发生错误。",
  });

  const CALIBRATION_SCENE_LABELS = Object.freeze({
    CURRENT_VISIBLE_CANDIDATE_LIST: "当前岗位－候选人列表",
    CURRENT_VISIBLE_CANDIDATE_DETAIL: "候选人详情页",
    CURRENT_JOB_RECOMMENDED: "当前岗位－候选人列表（旧：推荐）",
    CURRENT_JOB_LATEST: "当前岗位－候选人列表（旧：最新）",
    OTHER_JOB_LIST: "其他岗位－候选列表",
    CANDIDATE_DETAIL: "候选人详情页（旧）",
    EMPTY_OR_LOADING: "空列表或加载状态",
    OTHER: "其他状态",
    LEGACY_UNSPECIFIED: "旧版样本未记录场景",
    MANUAL_REVIEW: "人工复核",
  });

  function raw(value) {
    if (value == null || value === "") return "UNKNOWN";
    return String(value);
  }

  function attemptReasonText(attempt = {}) {
    if (attempt && attempt.status === "SUCCESS" && !attempt.reason_code) return "不适用";
    if (attempt && attempt.status === "IN_PROGRESS" && !attempt.reason_code) return "无";
    return raw(attempt && attempt.reason_code);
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
    if (nextRequired === "WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST") {
      return "等待手动复验当前可见候选人列表";
    }
    if (nextRequired === "WAITING_FOR_CANDIDATE_DETAIL_MANUAL_CALIBRATION") {
      return "候选人列表 COUNT_ONLY 已闭合，等待候选人详情页只读校准";
    }
    if (nextRequired === "WAITING_FOR_CANDIDATE_DETAIL_ROOT_FIELD_MANUAL_RETEST") {
      return "候选人详情观察样本已记录，等待详情根唯一化和字段结构复验";
    }
    if (nextRequired === "WAITING_FOR_CANDIDATE_DETAIL_FIELD_PROBE_MANUAL_RETEST") {
      return "详情根算法保持有效，等待重新采集详情字段结构复验样本";
    }
    if (nextRequired === "WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_MANUAL_RETEST") {
      return "列表 COUNT_ONLY 已闭合，等待重新采集一份候选人详情浮窗只读样本";
    }
    if (nextRequired === "WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_PAIRED_MANUAL_CAPTURE") {
      return "列表 COUNT_ONLY 已闭合，等待一次点击前后成对结构校准；扩展不会自动点击。";
    }
    if (nextRequired === "WAITING_FOR_CANDIDATE_DETAIL_OVERLAY_PAIRED_MANUAL_RETEST") {
      return "候选收敛修复已就绪，等待一次点击前后成对复验；本次复验仍不自动计入校准。";
    }
    if (nextRequired === "WAITING_FOR_LIST_HARD_NEGATIVE_FIELD_TRACE_PAIRED_MANUAL_RETEST") {
      return "列表详情误判防护、字段过滤审计和成对状态持久化已完成离线修复；等待一次点击前后成对复验。";
    }
    if (nextRequired === "WAITING_FOR_CANDIDATE_DETAIL_FIELD_TRACE_MANUAL_REVIEW") {
      return "成对结构证据已完成，等待导出脱敏报告并人工审查字段 trace；本次诊断不计数。";
    }
    if (nextRequired === "WAITING_FOR_CANDIDATE_DETAIL_LAYOUT_SHADOW_PAIRED_MANUAL_RETEST") {
      return "detector 账本和计数语义已修复，等待一次点击前后成对 layout shadow 复验；本次诊断仍不计入 selector 证据。";
    }
    if (nextRequired === "WAITING_FOR_ACTIVE_SCENE_TAB_PROBE_MANUAL_EXPORT") {
      return "等待采集一份激活场景标签探针报告";
    }
    if (nextRequired === "WAITING_FOR_FIRST_COUNT_ONLY_MANUAL_CALIBRATION_EXPORT") {
      return "等待采集第一份 COUNT_ONLY 推荐列表样本";
    }
    if (nextRequired === "WAITING_FOR_FIRST_V4_MANUAL_CALIBRATION_EXPORT") {
      return "等待采集第一份 v4 推荐列表样本";
    }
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
    const pageKind = statusLabel(pageStatusValue.page_kind || "unknown", "page_kind");
    if (pageStatusValue.tab_id) return `${pageKind} · 标签页 ${pageStatusValue.tab_id}`;
    return pageKind;
  }

  function pageStateLabel(value) {
    return statusLabel(value || "unknown", "page_kind");
  }

  function calibrationSceneLabel(value) {
    const key = raw(value);
    return CALIBRATION_SCENE_LABELS[key] || "其他状态";
  }

  function sceneMatchStatus(summary = {}, attempt = {}) {
    if (attempt && attempt.status === "FAILED" && attempt.scene_match === "NOT_EVALUATED") return "本次扫描未完成，场景未评估";
    if (!summary.report_available) return "等待扫描";
    if (summary.list_scope === "CURRENT_VISIBLE_CANDIDATE_LIST" && (summary.list_scope_match === true || summary.scene_match === true)) {
      return "当前可见候选人列表已通过只读校验";
    }
    if (summary.detail_scope === "CURRENT_VISIBLE_CANDIDATE_DETAIL" && (summary.detail_scope_match === true || summary.latest_detail_scan_counted === true)) {
      return "候选人详情页已通过只读校验";
    }
    if (summary.latest_scan_counted === false
      && (summary.latest_not_counted_reason === "candidate_card_boundary_not_valid"
        || summary.card_boundary_evidence_status === "CANDIDATE_CARD_BOUNDARY_INVALID")) {
      return summary.latest_scene_match === true || summary.scene_match === true
        ? "场景一致，但卡片边界未确认"
        : "场景或卡片边界未确认";
    }
    if (summary.scene_match === true || summary.latest_scene_match === true) return "场景一致，已通过只读校验";
    if (summary.latest_not_counted_reason === "manual_scene_does_not_match_scanner_page_state") return "页面类型不匹配，本次未计入独立样本";
    if (summary.latest_not_counted_reason) return "本次未计入独立样本";
    return "场景待确认";
  }

  function latestScanCounted(summary = {}, attempt = {}) {
    if (attempt && attempt.status === "FAILED") return "否，本次未形成校准样本";
    if (!summary.report_available) return "等待扫描";
    if (summary.detail_scope === "CURRENT_VISIBLE_CANDIDATE_DETAIL") {
      return summary.latest_detail_scan_counted === true ? "是，已计为详情只读样本" : "否，未计入详情校准";
    }
    return summary.latest_scan_counted === true ? "是，已计为有效独立样本" : "否，未计入校准";
  }

  function nextSuggestedScene(value) {
    if (value === "ANOTHER_INDEPENDENT_CURRENT_VISIBLE_CANDIDATE_LIST_SAMPLE") return "再采集一份独立的当前可见候选人列表样本";
    if (value === "CURRENT_VISIBLE_CANDIDATE_DETAIL") return "打开候选人详情页后采集一份只读详情样本";
    return calibrationSceneLabel(value || "CURRENT_JOB_RECOMMENDED");
  }

  function legacySampleWarning(summary = {}) {
    if (summary.invalidated_algorithm_sample_warning === true || Number(summary.invalidated_algorithm_sample_count || 0) > 0) {
      return "检测到由旧版卡片边界算法生成的校准样本。该样本把卡片内部节点误识别为候选人卡片，因此不会计入当前校准。原记录已保留，请使用新版扫描器重新采集。";
    }
    if (summary.legacy_sample_warning === true || Number(summary.legacy_sample_count || 0) > 0) {
      return "检测到旧版校准样本。由于扫描规则已更新，这些样本不会计入当前校准，请重新采集。";
    }
    return "未检测到旧版样本";
  }

  function cardBoundaryStatus(value) {
    const key = raw(value);
    if (key === "VALID") return "已观察到，未冻结";
    if (key === "INVALID") return "未确认";
    return "待确认";
  }

  function visibleCardCount(value, boundaryStatusValue = "UNKNOWN") {
    if (boundaryStatusValue !== "VALID") return "未知";
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    if (typeof value === "string" && value !== "" && value !== "UNKNOWN") return value;
    return "未知";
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
      description: "当前仅保留 COUNT_ONLY 列表证据和详情结构观察；真实 selector 仍未冻结，不能用于自动操作。",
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
    const count = Number(summary.valid_count_only_sample_count || summary.independent_sample_count || 0);
    const postCompletionListObservationCount = Number(summary.post_completion_list_observation_count || 0);
    const detailObservationCount = Number(summary.detail_observation_sample_count || summary.valid_candidate_detail_sample_count || summary.detail_independent_sample_count || 0);
    const detailRootQualifiedCount = Number(summary.detail_root_qualified_sample_count || 0);
    const detailFieldQualifiedCount = Number(summary.detail_field_qualified_sample_count || 0);
    if (options.lastScanDuplicate === true) {
      return {
        title: "本次扫描与已有样本重复，因此未增加独立样本数。",
        description: "本阶段只统计当前可见候选人列表的独立 COUNT_ONLY 样本；重复导出不会增加计数。",
      };
    }
    if (summary.list_calibration_status === "COMPLETE" && detailObservationCount <= 0) {
      return {
        title: "候选人列表 COUNT_ONLY 校准已闭合。",
        description: postCompletionListObservationCount > 0
          ? `后续列表扫描已作为观察样本隔离 ${postCompletionListObservationCount} 个；下一步只采集一份候选人详情浮窗只读样本。`
          : "下一步打开一个候选人详情浮窗，选择“候选人详情页”后执行只读校准；本阶段仍不自动筛选或打招呼。",
      };
    }
    if (detailObservationCount > 0) {
      return {
        title: `已记录 ${detailObservationCount} 个候选人详情观察样本`,
        description: `唯一详情根合格 ${detailRootQualifiedCount} 个，字段结构合格 ${detailFieldQualifiedCount} 个；真实 selector 仍未冻结，不能用于自动操作。`,
      };
    }
    if (summary.latest_scan_counted === false && summary.report_available) {
      if (summary.latest_not_counted_reason === "candidate_card_boundary_not_valid"
        || summary.card_boundary_evidence_status === "CANDIDATE_CARD_BOUNDARY_INVALID"
        || summary.latest_card_boundary_status === "INVALID") {
        return {
          title: "本次扫描未计入独立样本。",
          description: "候选人卡片边界未确认。请重新加载扩展后在当前可见候选人列表重新采集。",
        };
      }
      return {
        title: "本次扫描未计入独立样本。",
        description: "请确认当前页面是候选人列表且仅有一个可见列表后重新扫描。",
      };
    }
    if (count <= 0) {
      return {
        title: "尚未采集校准样本",
        description: "请停留在当前岗位任意可见候选人列表，选择“当前岗位－候选人列表”后执行一次只读 COUNT_ONLY 扫描。",
      };
    }
    return {
      title: `已记录 ${count} 个 COUNT_ONLY 有效样本`,
      description: "真实 selector 仍未冻结；本阶段不进入自动筛选或真实打招呼。",
    };
  }

  function listExtractionModeLabel(value) {
    return raw(value) === "COUNT_ONLY" ? "仅统计候选人卡片" : "待确认";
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
      const summary = response.report_summary || response.calibration_summary || {};
      return `只读扫描完成。\n${progress.title}\n${progress.description}\n扫描识别：${pageStateLabel(summary.scanner_page_state || summary.page_kind)}。\n隐私检查通过后可以导出脱敏报告。`;
    }
    if (kind === "paired_baseline") {
      return "点击前结构已记录。请你手动点击一张候选人名片，使详情浮窗完整显示；不要滚动、展开或切换候选人。";
    }
    if (kind === "paired_after") {
      return "点击后结构已记录。候选收敛诊断已生成；请查看隐私预览并导出一个成对脱敏 JSON，本报告不会自动计入真实 selector 证据。";
    }
    if (kind === "paired_cancel") {
      return "成对结构校准已取消，未生成新样本。";
    }
    if (kind === "read_current_candidate_fields") {
      const status = response.candidate_visible_field_read_status || {};
      const count = Number(response.side_panel_field_count || status.side_panel_field_count || status.background_field_count || status.extracted_field_count || 0);
      return `读取当前候选人详情完成：已读取 ${count} 个字段。\n字段值仅保留在当前 Side Panel 会话展示，不写入 Storage、报告、JSON、日志、AI 或网络。`;
    }
    if (kind === "graphical_detail_region_selection") return "图形详情区域已选择；扩展只记录视口坐标，不读取页面正文。";
    if (kind === "graphical_detail_capture") return "当前屏已截取并裁剪，预览仅保留在当前 Side Panel 会话。";
    if (kind === "graphical_detail_add_segment") return "当前裁剪截图已添加到本次会话；原始整屏截图未保存。";
    if (kind === "graphical_detail_complete") return "图形详情采集已完成；本阶段不执行 OCR、AI 或真实招聘动作。";
    if (kind === "graphical_detail_clear") return "图形详情采集已清除；本地预览链接已释放。";
    if (kind === "render_source_probe") return "无截图渲染源验证已更新；只显示匿名计数和固定结论，不保存原始响应或 Canvas 文字。";
    if (kind === "privacy_preview") {
      const preview = response.preview || {};
      const privacy = preview.privacy_ok ? "隐私检查通过" : "隐私状态待确认";
      const exportState = preview.export_allowed ? "当前可导出脱敏报告" : "当前还没有可导出的脱敏报告";
      return `${privacy}。\n${exportState}。\n只读报告会过滤联系方式、认证信息、完整 DOM、完整页面文本和精确年龄文本。`;
    }
    if (kind === "export") {
      return `脱敏报告已生成：${response.filename || "校准报告"}\n文件格式：JSON`;
    }
    if (kind === "redacted_dom_structure_diagnostic") {
      return `一次性脱敏结构诊断样本已生成：${response.filename || "dom_structure_diagnostic.v1.json"}\n本文件不计入 selector 证据，不冻结规则，不授权 M2-B。`;
    }
    if (kind === "redacted_dom_structure_diagnostic_v2") {
      return `扩展范围脱敏结构诊断样本已触发下载：${response.filename || "dom_structure_diagnostic.v2.json"}\n本文件不计入 selector 证据，不冻结规则，不授权 M2-B。`;
    }
    return "操作已完成。";
  }

  function technicalRows(payload = {}) {
    const runtime = payload.runtime || {};
    const summary = payload.last_report_summary || {};
    const calibration = payload.calibration_summary || {};
    const attempt = runtime.current_or_last_attempt || {};
    const permissions = runtime.permissions || {};
    const screeningEngine = runtime.screening_engine || {};
    const activationProbe = summary.scene_tab_activation_probe || {};
    const candidateVisiblePipeline = payload.candidate_visible_fields_pipeline || {};
    const candidateFieldReadStatus = payload.candidate_visible_field_read_status || {};
    const graphicalCapture = payload.graphical_detail_capture || {};
    const renderSourceProbe = payload.render_source_probe || {};
    const renderSourceSummary = renderSourceProbe.summary || {};
    const rows = [
      ["当前阶段代码", runtime.phase],
      ["阶段状态枚举", runtime.stage_status],
      ["运行状态枚举", runtime.runtime_state],
      ["当前 attempt ID", attempt.attempt_id],
      ["当前 attempt 状态", attempt.status],
      ["当前 attempt 原因", attemptReasonText(attempt)],
      ["当前 attempt 人工场景", attempt.selected_manual_scene],
      ["当前 attempt 扫描场景", attempt.scanner_scene],
      ["当前 attempt 场景评估", attempt.scene_match],
      ["页面类型原值", runtime.page_status && runtime.page_status.page_kind],
      ["扫描页面状态", summary.scanner_page_state || summary.page_kind],
      ["人工场景枚举", summary.manual_scene],
      ["原始人工场景", summary.raw_manual_scene],
      ["列表 scope", summary.list_scope],
      ["列表 scope 匹配", summary.list_scope_match === true ? "true" : "false"],
      ["列表校准状态", calibration.list_calibration_status || summary.list_calibration_status],
      ["详情校准状态", calibration.detail_calibration_status || summary.detail_calibration_status],
      ["详情 scope", summary.detail_scope || calibration.detail_scope],
      ["详情 scope 匹配", summary.detail_scope_match === true || calibration.detail_scope_match === true ? "true" : "false"],
      ["推荐/最新子类型", summary.list_subtype],
      ["子类型是否计数前置", summary.list_subtype_required_for_counting === true ? "true" : "false"],
      ["扫描场景枚举", summary.scanner_scene],
      ["扫描场景原因", summary.scanner_scene_reason_code],
      ["激活态探针状态", activationProbe.probe_status],
      ["激活态探针候选数", activationProbe.candidate_count],
      ["旧激活谓词命中数", activationProbe.active_predicate_match_count],
      ["推荐标签信号类别", activationProbe.recommended_signal_categories],
      ["最新标签信号类别", activationProbe.latest_signal_categories],
      ["探针丢弃不安全token数", activationProbe.discarded_unsafe_class_count],
      ["场景是否一致", summary.scene_match === true ? "true" : "false"],
      ["本次是否计数", summary.latest_scan_counted === true ? "true" : "false"],
      ["完成后列表观察样本数", summary.post_completion_list_observation_count || calibration.post_completion_list_observation_count],
      ["当前 attempt 是否计数", summary.current_attempt_counted === true || calibration.current_attempt_counted === true ? "true" : "false"],
      ["当前成对诊断是否计数", summary.current_paired_diagnostic_counted === true || calibration.current_paired_diagnostic_counted === true ? "true" : "false"],
      ["最近一次权威详情扫描是否计数", raw(summary.latest_authoritative_detail_scan_counted !== undefined ? summary.latest_authoritative_detail_scan_counted : calibration.latest_authoritative_detail_scan_counted)],
      ["列表提取模式", summary.list_extraction_mode || calibration.list_extraction_mode],
      ["详情字段状态", summary.field_evidence_status || calibration.field_evidence_status],
      ["可见卡片数", summary.visible_candidate_card_count],
      ["COUNT_ONLY有效样本数", summary.valid_count_only_sample_count || calibration.valid_count_only_sample_count],
      ["持久化证据有效样本数", calibration.valid_count_only_sample_count],
      ["详情观察样本数", summary.detail_observation_sample_count || calibration.detail_observation_sample_count || summary.valid_candidate_detail_sample_count || calibration.valid_candidate_detail_sample_count],
      ["唯一详情根合格样本数", summary.detail_root_qualified_sample_count || calibration.detail_root_qualified_sample_count],
      ["字段结构合格样本数", summary.detail_field_qualified_sample_count || calibration.detail_field_qualified_sample_count],
      ["详情观察样本数（兼容字段）", summary.valid_candidate_detail_sample_count || calibration.valid_candidate_detail_sample_count],
      ["详情根节点状态", summary.latest_detail_root_status],
      ["详情根节点原因", summary.latest_detail_root_reason_code],
      ["presence guard 版本", summary.detail_presence_guard_version],
      ["presence guard 状态", summary.detail_presence_guard_status],
      ["field trace 版本", summary.detail_field_trace_version],
      ["field trace 状态", summary.detail_field_trace_status],
      ["field trace detector 版本", summary.field_trace_detector_trace_version],
      ["field trace detector 类型数", summary.field_trace_detector_type_count],
      ["field trace detector 尝试总数", summary.field_trace_detector_attempt_total],
      ["field trace detector 守恒状态", summary.field_trace_detector_invariant_status],
      ["field trace detector 失败原因", Array.isArray(summary.field_trace_detector_failure_reasons) ? summary.field_trace_detector_failure_reasons.join(", ") : summary.field_trace_detector_failure_reasons],
      ["field trace 守恒状态", summary.field_trace_invariant_status],
      ["field trace discovered 数", summary.field_trace_discovered_candidate_count],
      ["field trace structural 数", summary.field_trace_structural_candidate_count],
      ["field trace classified 数", summary.field_trace_classified_candidate_count],
      ["field trace assigned 数", summary.field_trace_assigned_unique_field_count],
      ["field trace 审计总数", summary.field_trace_audit_total_count],
      ["field trace 审计导出数", summary.field_trace_audit_exported_count],
      ["field trace 审计省略数", summary.field_trace_audit_omitted_count],
      ["field trace 是否截断", summary.field_trace_audit_truncated === true ? "true" : "false"],
      ["layout shadow 版本", summary.layout_shadow_version],
      ["layout shadow 状态", summary.layout_shadow_status],
      ["layout shadow 门禁状态", summary.layout_shadow_execution_gate_status],
      ["layout shadow 是否仅诊断", summary.layout_shadow_shadow_only === true ? "true" : "false"],
      ["layout shadow 当前是否计数", summary.layout_shadow_latest_scan_counted === true || calibration.layout_shadow_latest_scan_counted === true ? "true" : "false"],
      ["layout shadow 是否影响权威字段链路", summary.layout_shadow_authoritative_field_pipeline_affected === true || calibration.layout_shadow_authoritative_field_pipeline_affected === true ? "true" : "false"],
      ["layout shadow detector 类型数", summary.layout_shadow_detector_type_count],
      ["layout shadow detector 尝试总数", summary.layout_shadow_detector_attempt_total],
      ["layout shadow detector 守恒状态", summary.layout_shadow_invariant_status],
      ["layout shadow 候选输入数", summary.layout_shadow_candidate_input_count],
      ["layout shadow 接受关系数", summary.layout_shadow_accepted_relation_total],
      ["layout shadow 拒绝关系数", summary.layout_shadow_rejected_relation_total],
      ["字段读取 reader_invoked", candidateFieldReadStatus.reader_invoked === true ? "true" : "false"],
      ["字段读取 content_response_received", candidateFieldReadStatus.content_response_received === true ? "true" : "false"],
      ["字段读取 extracted_field_count", candidateFieldReadStatus.extracted_field_count],
      ["字段读取 background_field_count", candidateFieldReadStatus.background_field_count],
      ["字段读取 side_panel_field_count", candidateFieldReadStatus.side_panel_field_count],
      ["字段读取 reason_code", candidateFieldReadStatus.reason_code],
      ["图形采集状态", graphicalCapture.status],
      ["图形采集原因", graphicalCapture.reason_code],
      ["图形采集区域", graphicalCapture.region_selected === true ? "true" : "false"],
      ["图形采集截图数", graphicalCapture.segment_count],
      ["图形采集已完成", graphicalCapture.completed === true ? "true" : "false"],
      ["图形采集原始截图持久化", graphicalCapture.raw_screenshot_persisted === true ? "true" : "false"],
      ["图形采集裁剪图持久化", graphicalCapture.cropped_image_persisted === true ? "true" : "false"],
      ["无截图探针状态", renderSourceProbe.status],
      ["无截图探针结论", renderSourceProbe.conclusion],
      ["无截图探针原因", renderSourceProbe.reason_code],
      ["无截图同源响应数", renderSourceSummary.same_origin_response_count],
      ["无截图候选结构匹配数", renderSourceSummary.candidate_structure_match_count],
      ["无截图 Canvas 文本调用数", renderSourceSummary.canvas_2d_text_call_count],
      ["无截图原始值持久化", renderSourceProbe.raw_values_persisted === true ? "true" : "false"],
      ["无截图是否使用截图", renderSourceProbe.screenshot_used === true ? "true" : "false"],
      ["无截图是否使用 OCR", renderSourceProbe.ocr_used === true ? "true" : "false"],
      ["无截图是否使用 AI", renderSourceProbe.ai_used === true ? "true" : "false"],
      ["候选字段 pipeline schema", candidateVisiblePipeline.schema_version],
      ["候选字段提取调用", candidateVisiblePipeline.extract_invoked === true ? "true" : "false"],
      ["候选字段合格详情根数", candidateVisiblePipeline.qualified_detail_root_count],
      ["候选字段扫描可见节点数", candidateVisiblePipeline.scanned_visible_node_count],
      ["候选字段合格文本块数", candidateVisiblePipeline.eligible_text_block_count],
      ["候选字段 parser 版本", candidateVisiblePipeline.parser_version],
      ["候选字段身份区状态", candidateVisiblePipeline.identity_zone_status],
      ["候选字段身份区候选数", candidateVisiblePipeline.identity_zone_candidate_count],
      ["候选字段身份区合格数", candidateVisiblePipeline.identity_zone_qualified_count],
      ["候选字段头部可见节点数", candidateVisiblePipeline.header_visible_node_count],
      ["候选字段交互控件排除数", candidateVisiblePipeline.interactive_control_excluded_count],
      ["候选字段操作语义排除数", candidateVisiblePipeline.action_control_signal_excluded_count],
      ["候选字段原始候选数", candidateVisiblePipeline.raw_field_candidate_count],
      ["候选字段原始候选总数", candidateVisiblePipeline.raw_candidate_count_total],
      ["候选字段提取接受数", candidateVisiblePipeline.extract_accepted_field_count],
      ["候选字段 section 数", candidateVisiblePipeline.section_count],
      ["候选字段 section 总数", candidateVisiblePipeline.section_count_total],
      ["候选字段标题探针候选数", candidateVisiblePipeline.heading_probe_candidate_count],
      ["候选字段已识别标题数", candidateVisiblePipeline.recognized_heading_count],
      ["候选字段求职期望标题数", candidateVisiblePipeline.recognized_job_expectation_heading_count],
      ["候选字段个人描述标题数", candidateVisiblePipeline.recognized_personal_description_heading_count],
      ["候选字段工作经历标题数", candidateVisiblePipeline.recognized_work_experience_heading_count],
      ["候选字段项目经历标题数", candidateVisiblePipeline.recognized_project_experience_heading_count],
      ["候选字段教育经历标题数", candidateVisiblePipeline.recognized_education_experience_heading_count],
      ["候选字段技能标题数", candidateVisiblePipeline.recognized_skills_heading_count],
      ["候选字段标题去重后数", candidateVisiblePipeline.deduplicated_heading_count],
      ["候选字段局部边界数", candidateVisiblePipeline.section_boundary_local_wrapper_count],
      ["候选字段顺序边界数", candidateVisiblePipeline.section_boundary_dom_interval_count],
      ["候选字段分区失败原因", candidateVisiblePipeline.section_discovery_failed_reason],
      ["候选字段头部候选数", candidateVisiblePipeline.header_candidate_count],
      ["候选字段头部 token 数", candidateVisiblePipeline.header_token_count],
      ["候选字段求职期望候选数", candidateVisiblePipeline.job_expectation_candidate_count],
      ["候选字段个人描述候选数", candidateVisiblePipeline.personal_description_candidate_count],
      ["候选字段工作经历候选数", candidateVisiblePipeline.work_experience_candidate_count],
      ["候选字段项目经历候选数", candidateVisiblePipeline.project_experience_candidate_count],
      ["候选字段教育经历候选数", candidateVisiblePipeline.education_experience_candidate_count],
      ["候选字段技能候选数", candidateVisiblePipeline.skills_candidate_count],
      ["候选字段 section 条目数", candidateVisiblePipeline.section_entry_count_total],
      ["候选字段未知区域候选数", candidateVisiblePipeline.unknown_section_candidate_count],
      ["候选字段跨区拒绝数", candidateVisiblePipeline.cross_section_rejected_count],
      ["候选字段区域拒绝数", candidateVisiblePipeline.section_scope_rejected_count],
      ["候选字段来源拒绝数", candidateVisiblePipeline.rejected_source_count],
      ["候选字段形状拒绝数", candidateVisiblePipeline.field_shape_rejected_count],
      ["候选字段歧义拒绝数", candidateVisiblePipeline.ambiguous_assignment_rejected_count],
      ["候选字段重复拒绝数", candidateVisiblePipeline.rejected_duplicate_count],
      ["候选字段 content 发送数", candidateVisiblePipeline.content_payload_field_count],
      ["候选字段后台接收数", candidateVisiblePipeline.background_received_field_count],
      ["候选字段内存保存数", candidateVisiblePipeline.session_saved_field_count],
      ["候选字段状态返回数", candidateVisiblePipeline.status_returned_field_count],
      ["候选字段面板渲染数", candidateVisiblePipeline.panel_rendered_field_count],
      ["候选字段守恒状态", candidateVisiblePipeline.pipeline_count_conservation_status],
      ["候选字段守恒原因", candidateVisiblePipeline.pipeline_count_mismatch_reason],
      ["候选字段失败阶段", candidateVisiblePipeline.failure_stage],
      ["候选字段失败原因", candidateVisiblePipeline.failure_code],
      ["卡片边界状态", summary.candidate_card_boundary_status || summary.latest_card_boundary_status],
      ["卡片边界算法", summary.card_boundary_algorithm_version],
      ["旧版样本数", summary.legacy_sample_count],
      ["已隔离旧算法样本数", summary.invalidated_algorithm_sample_count],
      ["下一建议场景", summary.next_suggested_scene],
      ["已计数列表 scope", Array.isArray(summary.counted_list_scopes) ? summary.counted_list_scopes.join(", ") : ""],
      ["旧已计数人工场景", Array.isArray(summary.legacy_counted_manual_scenes) ? summary.legacy_counted_manual_scenes.join(", ") : ""],
      ["报告 schema", summary.schema_version],
      ["selector 状态原值", summary.selector_status || (runtime.calibration_status && runtime.calibration_status.selector_status)],
      ["证据状态原值", summary.evidence_status || calibration.evidence_status],
      ["下一步状态原值", summary.next_required_status || calibration.next_required_status],
      ["成对探针版本", summary.paired_overlay_probe_version],
      ["成对探针状态", summary.paired_overlay_pair_status],
      ["成对上下文状态", summary.paired_overlay_context_status],
      ["成对差分状态", summary.paired_overlay_delta_status],
      ["成对发现候选数", summary.paired_overlay_discovered_candidate_count],
      ["成对拒绝候选数", summary.paired_overlay_rejected_candidate_count],
      ["成对转发候选数", summary.paired_overlay_forwarded_candidate_count],
      ["成对 legacy 硬排除后候选数", summary.paired_overlay_legacy_hard_exclusion_passed_count],
      ["成对投影到 region 数", summary.paired_overlay_projected_to_region_count],
      ["成对折叠候选数", summary.paired_overlay_collapsed_candidate_count],
      ["成对审计记录数", summary.paired_overlay_audit_record_count],
      ["成对审计总数", summary.paired_overlay_audit_total_count],
      ["成对审计导出数", summary.paired_overlay_audit_exported_count],
      ["成对审计省略数", summary.paired_overlay_audit_omitted_count],
      ["成对审计是否截断", summary.paired_overlay_audit_truncated === true ? "true" : "false"],
      ["候选收敛版本", summary.paired_overlay_convergence_version],
      ["候选账本版本", summary.paired_overlay_ledger_version],
      ["候选账本状态", summary.paired_overlay_ledger_invariant_status],
      ["候选映射是否完整", summary.paired_overlay_ledger_mapping_complete === true ? "true" : "false"],
      ["详情根实际输入数", summary.paired_overlay_root_actual_input_count],
      ["详情根候选输出数", summary.paired_overlay_root_candidate_count],
      ["详情根接受候选数", summary.paired_overlay_root_accepted_candidate_count],
      ["详情根拒绝候选数", summary.paired_overlay_root_rejected_candidate_count],
      ["详情根映射是否完整", summary.paired_overlay_root_mapping_complete === true ? "true" : "false"],
      ["详情根 v2 输入模式", summary.paired_overlay_root_input_mode],
      ["详情根 v2 转发状态", summary.paired_overlay_root_status],
      ["详情根 v2 转发原因", summary.paired_overlay_root_reason_code],
      ["详情根 v2 审计原因", summary.paired_overlay_root_audit_reason_code],
      ["root/field 依赖状态", summary.paired_overlay_dependency_status],
      ["pre-root 是否使用 field v3", summary.paired_overlay_pre_root_hint_uses_field_v3 === true ? "true" : "false"],
      ["field v3 是否早于 root 运行", summary.paired_overlay_field_v3_runs_before_root_qualified === true ? "true" : "false"],
      ["字段门禁状态", summary.paired_overlay_field_gate_status],
      ["成对证据请求状态", summary.paired_overlay_evidence_request_status],
      ["成对证据用户动作", summary.paired_overlay_evidence_user_action],
      ["paired 诊断证据已捕获", summary.paired_diagnostic_evidence_obtained === true || calibration.paired_diagnostic_evidence_obtained === true ? "true" : "false"],
      ["paired 状态 schema", summary.paired_diagnostic_state_schema_version || calibration.paired_diagnostic_state_schema_version],
      ["历史 paired 诊断已取得", summary.historical_paired_diagnostic_evidence_obtained === true || calibration.historical_paired_diagnostic_evidence_obtained === true ? "true" : "false"],
      ["当前实现成对复验已完成", summary.current_implementation_manual_retest_completed === true || calibration.current_implementation_manual_retest_completed === true ? "true" : "false"],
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
    pageStateLabel,
    calibrationSceneLabel,
    sceneMatchStatus,
    latestScanCounted,
    nextSuggestedScene,
    listExtractionModeLabel,
    legacySampleWarning,
    cardBoundaryStatus,
    visibleCardCount,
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
