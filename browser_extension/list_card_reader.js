(function initBossListCardReader(root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossListCardReader = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const SCHEMA_VERSION = "candidate_list_visible_profiles.v1";
  const PROFILE_SCHEMA_VERSION = "candidate_list_visible_profile.v1";
  const PRESCREEN_INPUT_SCHEMA_VERSION = "candidate_list_prescreen_input.v1";
  const LIST_ROOT_SELECTOR = "#recommend-list";
  const CARD_SELECTOR = "li.card-item";
  const FIELD_STATES = Object.freeze(["PRESENT", "MISSING", "TRUNCATED_OR_PARTIAL", "AMBIGUOUS"]);
  const STATUS = Object.freeze({
    IDLE: "IDLE",
    READING: "READING",
    RESULT_READY: "RESULT_READY",
    EMPTY_LIST: "EMPTY_LIST",
    FAILED: "FAILED",
  });
  const COUNT_KEYS = Object.freeze([
    "recommend_list_root_count",
    "card_item_count",
    "visible_card_count",
    "hidden_card_count",
  ]);
  const CONTROL_TEXT = /收藏|转发|举报|不合适|打招呼|沟通|联系|交换|查看简历|下载简历/;
  const SALARY_TEXT = /^(?:\d+(?:\.\d+)?-\d+(?:\.\d+)?K|面议)$/;
  const ACTIVE_STATUS = new Set(["在线", "刚刚活跃", "今日活跃", "3日内活跃", "本周活跃", "近期活跃"]);

  function nowIso() {
    return new Date().toISOString();
  }

  function safeText(value, limit = 180) {
    const text = String(value || "").replace(/\s+/g, " ").trim();
    return text.length > limit ? text.slice(0, limit) : text;
  }

  function attr(element, name) {
    return element && typeof element.getAttribute === "function" ? String(element.getAttribute(name) || "") : "";
  }

  function classText(element) {
    if (!element) return "";
    if (typeof element.className === "string") return element.className;
    if (element.classList && typeof element.classList.value === "string") return element.classList.value;
    return attr(element, "class");
  }

  function lowerSignal(element) {
    return `${String((element && element.tagName) || "").toLowerCase()} ${classText(element)} ${attr(element, "role")} ${attr(element, "data-field")} ${attr(element, "data-testid")} ${attr(element, "data-name")}`.toLowerCase();
  }

  function elementText(element, limit = 240) {
    return safeText(element && element.textContent, limit);
  }

  function queryAll(rootNode, selector) {
    if (!rootNode || typeof rootNode.querySelectorAll !== "function") return [];
    try {
      return Array.from(rootNode.querySelectorAll(selector) || []);
    } catch (_error) {
      return [];
    }
  }

  function queryOne(rootNode, selector) {
    if (!rootNode) return null;
    if (typeof rootNode.querySelector === "function") {
      try {
        return rootNode.querySelector(selector);
      } catch (_error) {
        return null;
      }
    }
    return queryAll(rootNode, selector)[0] || null;
  }

  function dedupeElements(elements) {
    const result = [];
    const seen = new Set();
    elements.forEach((element) => {
      if (!element || seen.has(element)) return;
      seen.add(element);
      result.push(element);
    });
    return result;
  }

  function zeroCounts() {
    return COUNT_KEYS.reduce((result, key) => {
      result[key] = 0;
      return result;
    }, {});
  }

  function normalizeCounts(counts = {}) {
    const normalized = zeroCounts();
    COUNT_KEYS.forEach((key) => {
      const value = Number(counts[key]);
      normalized[key] = Number.isFinite(value) && value > 0 ? value : 0;
    });
    return normalized;
  }

  function field(value, state = "", reasonCode = "") {
    const text = Array.isArray(value)
      ? value.map((item) => safeText(item, 160)).filter(Boolean)
      : safeText(value, 240);
    const hasValue = Array.isArray(text) ? text.length > 0 : !!text;
    const safeState = FIELD_STATES.includes(state) ? state : (hasValue ? "PRESENT" : "MISSING");
    return {
      state: safeState,
      value: text,
      reason_code: reasonCode || (safeState === "MISSING" ? "FIELD_NOT_VISIBLE" : "OK"),
    };
  }

  function stableRawKey(card) {
    return [
      attr(card, "data-geekid"),
      attr(card, "data-geek-id"),
      attr(card, "data-uid"),
      attr(card, "data-id"),
      attr(card, "data-key"),
    ].map((item) => safeText(item, 120)).find(Boolean) || "";
  }

  function stableHash(value) {
    const text = String(value || "");
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36).padStart(7, "0").slice(0, 10);
  }

  function isHiddenByStyle(element, windowRef) {
    if (!element || element.nodeType !== 1) return true;
    if (attr(element, "hidden")) return true;
    if (attr(element, "aria-hidden") === "true") return true;
    const inline = String(attr(element, "style") || "").toLowerCase();
    if (/display\s*:\s*none|visibility\s*:\s*hidden/.test(inline)) return true;
    if (windowRef && typeof windowRef.getComputedStyle === "function") {
      const style = windowRef.getComputedStyle(element);
      if (style && (style.display === "none" || style.visibility === "hidden")) return true;
    }
    return false;
  }

  function rectIntersectsViewport(element, windowRef) {
    if (!element || typeof element.getBoundingClientRect !== "function") return true;
    const rect = element.getBoundingClientRect();
    const width = Number(rect && rect.width || 0);
    const height = Number(rect && rect.height || 0);
    const left = Number(rect && rect.left || 0);
    const top = Number(rect && rect.top || 0);
    const right = Number(rect && rect.right || left + width);
    const bottom = Number(rect && rect.bottom || top + height);
    if (width <= 0 || height <= 0) return false;
    const viewportWidth = Number(windowRef && windowRef.innerWidth || 0);
    const viewportHeight = Number(windowRef && windowRef.innerHeight || 0);
    if (!viewportWidth || !viewportHeight) return true;
    return right > 0 && bottom > 0 && left < viewportWidth && top < viewportHeight;
  }

  function isVisible(element, windowRef) {
    let current = element;
    while (current && current.nodeType === 1) {
      if (isHiddenByStyle(current, windowRef)) return false;
      current = current.parentElement;
    }
    return rectIntersectsViewport(element, windowRef);
  }

  function isControlElement(element) {
    const tag = String(element && element.tagName || "").toLowerCase();
    const signal = lowerSignal(element);
    const text = elementText(element, 80);
    return tag === "button"
      || tag === "a"
      || attr(element, "role").toLowerCase() === "button"
      || /button|btn|action|operate|operation|toolbar|greet|chat|contact|favorite|report|menu|dropdown/.test(signal)
      || /^(收藏|转发|举报|不合适|打招呼|沟通|联系|交换|查看简历|下载简历)$/.test(text.replace(/\s+/g, ""));
  }

  function visibleTextOf(element, windowRef, limit = 240) {
    if (!element || isHiddenByStyle(element, windowRef) || isControlElement(element)) return "";
    return elementText(element, limit);
  }

  function selectedTexts(rootNode, selector, windowRef, limit = 20) {
    const seen = new Set();
    const values = [];
    queryAll(rootNode, selector).forEach((element) => {
      const text = visibleTextOf(element, windowRef);
      if (!text) return;
      const key = text.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      values.push({ text, element });
    });
    return values.slice(0, limit);
  }

  function firstBySelector(rootNode, selector, windowRef) {
    const hits = selectedTexts(rootNode, selector, windowRef, 2);
    if (!hits.length) return field("");
    if (hits.length > 1 && hits[0].text !== hits[1].text) return field("", "AMBIGUOUS", "MULTIPLE_VALUES");
    return field(hits[0].text, truncationState(hits[0].element, hits[0].text));
  }

  function isLeafElement(element) {
    return !Array.from((element && element.children) || []).some((child) => child && child.nodeType === 1);
  }

  function normalizedSalaryText(text) {
    const normalized = safeText(text, 80).replace(/\s+/g, "");
    return SALARY_TEXT.test(normalized) ? normalized : "";
  }

  function salaryField(card, windowRef) {
    const salaryWrap = queryOne(card, ".salary-wrap");
    if (salaryWrap && !isHiddenByStyle(salaryWrap, windowRef) && !isControlElement(salaryWrap)) {
      const text = safeText(visibleTextOf(salaryWrap, windowRef, 80), 80).replace(/\s+/g, "");
      return text ? field(text, truncationState(salaryWrap, text)) : field("");
    }
    const leaves = queryAll(card, "span,div")
      .filter((element) => isLeafElement(element) && !isHiddenByStyle(element, windowRef) && !isControlElement(element));
    for (const element of leaves) {
      const text = normalizedSalaryText(elementText(element, 80));
      if (text) return field(text, truncationState(element, text));
    }
    return field("");
  }

  function activeStatusField(card, windowRef) {
    const nameWrap = queryOne(card, ".name-wrap");
    if (!nameWrap || isHiddenByStyle(nameWrap, windowRef)) return field("");
    const direct = selectedTexts(nameWrap, ".active-text", windowRef, 1)[0];
    if (direct && ACTIVE_STATUS.has(direct.text)) return field(direct.text, truncationState(direct.element, direct.text));
    const candidates = queryAll(nameWrap, "span,div")
      .filter((element) => isLeafElement(element) && !/\bname\b/.test(classText(element)) && !isHiddenByStyle(element, windowRef) && !isControlElement(element))
      .map((element) => ({ text: elementText(element, 40), element }))
      .filter((item) => item.text.length <= 12 && ACTIVE_STATUS.has(item.text));
    if (!candidates.length) return field("");
    return field(candidates[0].text, truncationState(candidates[0].element, candidates[0].text));
  }

  function truncationState(element, text) {
    const signal = `${lowerSignal(element)} ${attr(element, "style")}`.toLowerCase();
    if (/ellipsis|truncate|text-overflow\s*:\s*ellipsis|line-clamp|clamp/.test(signal)) return "TRUNCATED_OR_PARTIAL";
    if (/…|\.\.\.$/.test(text)) return "TRUNCATED_OR_PARTIAL";
    return "PRESENT";
  }

  function directChildTexts(rootNode, selector, windowRef, limit = 12) {
    const container = queryOne(rootNode, selector);
    if (!container || !container.children) return [];
    return Array.from(container.children || [])
      .filter((child) => child && child.nodeType === 1 && !isHiddenByStyle(child, windowRef) && !isControlElement(child))
      .map((child) => ({ text: elementText(child, 160), element: child }))
      .filter((item) => item.text)
      .slice(0, limit);
  }

  function baseInfoFields(card, windowRef) {
    const spans = directChildTexts(card, ".base-info", windowRef, 4);
    return {
      age: spans[0] ? field(spans[0].text, truncationState(spans[0].element, spans[0].text)) : field(""),
      work_years: spans[1] ? field(spans[1].text, truncationState(spans[1].element, spans[1].text)) : field(""),
      education: spans[2] ? field(spans[2].text, truncationState(spans[2].element, spans[2].text)) : field(""),
      job_search_status: spans[3] ? field(spans[3].text, truncationState(spans[3].element, spans[3].text)) : field(""),
    };
  }

  function splitExpectationText(text) {
    return safeText(text, 240)
      .split(/\s*(?:[·|｜/／、,，;；]|\s{2,})\s*/g)
      .map((item) => safeText(item, 80))
      .filter(Boolean);
  }

  function expectationFields(card, windowRef) {
    const content = queryOne(card, ".expect-wrap .content");
    if (!content || isHiddenByStyle(content, windowRef)) {
      return {
        expected_city: field(""),
        expected_position: field(""),
        expected_salary: salaryField(card, windowRef),
        expectation_summary: field(""),
      };
    }
    const rawSummary = elementText(content, 240);
    const parts = selectedTexts(card, ".expect-wrap .content .join-text-wrap > span", windowRef, 3);
    const summary = field(rawSummary, truncationState(content, rawSummary));
    return {
      expected_city: parts[0]
        ? field(parts[0].text, truncationState(parts[0].element, parts[0].text))
        : field("", "AMBIGUOUS", "EXPECTATION_CITY_NOT_VISIBLE"),
      expected_position: parts[1]
        ? field(parts[1].text, truncationState(parts[1].element, parts[1].text))
        : field("", "AMBIGUOUS", "EXPECTATION_POSITION_NOT_VISIBLE"),
      expected_salary: salaryField(card, windowRef),
      expectation_summary: summary,
    };
  }

  function arrayFieldFromSelector(card, selector, windowRef, limit = 12) {
    return field(selectedTexts(card, selector, windowRef, limit).map((item) => item.text).slice(0, limit));
  }

  function timelineSummaries(card, selector, windowRef, limit = 6) {
    const values = [];
    queryAll(card, selector).forEach((item) => {
      if (values.length >= limit || !isVisible(item, windowRef)) return;
      const timeRange = selectedTexts(item, ".join-text-wrap.time", windowRef, 1)[0];
      const summary = selectedTexts(item, ".join-text-wrap.content", windowRef, 1)[0];
      const pieces = [
        timeRange ? timeRange.text : "",
        summary ? summary.text : "",
      ].filter(Boolean);
      if (pieces.length) values.push(pieces.join(" "));
    });
    return field(values.slice(0, limit));
  }

  function candidateFingerprint(card, windowRef) {
    const pieces = [
      selectedTexts(card, ".name-wrap .name", windowRef, 1)[0],
      ...directChildTexts(card, ".base-info", windowRef, 4),
      selectedTexts(card, ".expect-wrap .content", windowRef, 1)[0],
    ].filter(Boolean).map((item) => item.text).filter((text) => !CONTROL_TEXT.test(text));
    return pieces.join("|").toLowerCase();
  }

  function sessionCandidateKey(card, index, sessionSeed, windowRef) {
    const rawKey = stableRawKey(card);
    if (rawKey) return `session-candidate-${String(index + 1).padStart(3, "0")}-${stableHash(`${sessionSeed}:platform:${rawKey}`)}`;
    return `session-candidate-${String(index + 1).padStart(3, "0")}-${stableHash(`${sessionSeed}:fallback:${candidateFingerprint(card, windowRef)}`)}`;
  }

  function buildPrescreenInput(profile, sessionSeed = "") {
    const fields = profile.fields || {};
    return {
      schema_version: PRESCREEN_INPUT_SCHEMA_VERSION,
      session_candidate_key: profile.session_candidate_key,
      job_key: "",
      candidate_snapshot_key: `${sessionSeed || "session"}:${profile.session_candidate_key}`,
      visible_fields: {
        age: fields.age,
        work_years: fields.work_years,
        education: fields.education,
        job_search_status: fields.job_search_status,
        activity_status: fields.activity_status,
        expected_city: fields.expected_city,
        expected_position: fields.expected_position,
        expected_salary: fields.expected_salary,
        expectation_summary: fields.expectation_summary,
        advantage_summary: fields.advantage_summary,
        skill_tags: fields.skill_tags,
        work_experiences: fields.work_experiences,
        education_experiences: fields.education_experiences,
      },
      excluded_fields: ["display_name", "avatar", "raw_platform_id", "page_url", "cookie", "token", "storage", "greeting_control"],
      ai_prescreen_run: false,
    };
  }

  function buildProfile(card, index, sessionSeed, windowRef) {
    const base = baseInfoFields(card, windowRef);
    const expectations = expectationFields(card, windowRef);
    const workExperiences = timelineSummaries(card, ".timeline-wrap.work-exps .timeline-item", windowRef, 6);
    const educationExperiences = timelineSummaries(card, ".timeline-wrap.edu-exps .timeline-item", windowRef, 6);
    const profile = {
      schema_version: PROFILE_SCHEMA_VERSION,
      session_candidate_key: sessionCandidateKey(card, index, sessionSeed, windowRef),
      session_candidate_key_source: stableRawKey(card) ? "session_salted_platform_hint" : "session_fallback_fingerprint",
      display_name: firstBySelector(card, ".name-wrap .name", windowRef),
      fields: {
        age: base.age,
        work_years: base.work_years,
        education: base.education,
        job_search_status: base.job_search_status,
        job_status: base.job_search_status,
        activity_status: activeStatusField(card, windowRef),
        expected_city: expectations.expected_city,
        expected_position: expectations.expected_position,
        expected_salary: expectations.expected_salary,
        expectation_summary: expectations.expectation_summary,
        advantage_summary: firstBySelector(card, ".geek-desc .content", windowRef),
        skill_tags: arrayFieldFromSelector(card, ".tags-wrap .tag-item", windowRef, 12),
        work_experiences: workExperiences,
        education_experiences: educationExperiences,
        recent_work_summary: workExperiences,
        education_summary: educationExperiences,
      },
      prescreen_status: "NOT_RUN",
      raw_platform_id_exported: false,
      storage_exported: false,
      log_exported: false,
      source_index: index + 1,
      source_boundary: "CURRENT_VISIBLE_CANDIDATE_LIST_CARD_LI",
    };
    profile.prescreen_input = buildPrescreenInput(profile, sessionSeed);
    return profile;
  }

  function explicitEmptyState(listRoot, windowRef) {
    const emptyNodes = queryAll(listRoot, ".empty-state, .empty, [data-empty], [data-testid='empty']");
    if (emptyNodes.some((node) => !isHiddenByStyle(node, windowRef) && /暂无候选|暂无数据|没有候选|列表为空|空空/.test(elementText(node, 120)))) {
      return true;
    }
    return /暂无候选|暂无数据|没有候选|列表为空|空空/.test(elementText(listRoot, 240));
  }

  function discoverConfirmedCandidateCards(documentRef, windowRef) {
    const counts = zeroCounts();
    const listRoot = queryOne(documentRef, LIST_ROOT_SELECTOR);
    if (!listRoot) {
      return { listRoot: null, cards: [], counts, explicit_empty: false };
    }
    counts.recommend_list_root_count = 1;
    const cardItems = dedupeElements(queryAll(listRoot, CARD_SELECTOR));
    counts.card_item_count = cardItems.length;
    const visibleCards = [];
    cardItems.forEach((card) => {
      if (isVisible(card, windowRef)) visibleCards.push(card);
      else counts.hidden_card_count += 1;
    });
    counts.visible_card_count = visibleCards.length;
    return {
      listRoot,
      cards: visibleCards,
      counts: normalizeCounts(counts),
      explicit_empty: explicitEmptyState(listRoot, windowRef),
    };
  }

  function baseResponse(capturedAt, counts) {
    return {
      schema_version: SCHEMA_VERSION,
      captured_at: capturedAt,
      source: "CURRENT_VISIBLE_CANDIDATE_LIST",
      visible_candidate_count: 0,
      profiles: [],
      field_states: FIELD_STATES.slice(),
      anonymous_counts: normalizeCounts(counts),
      values_storage_scope: "content_response_to_background_volatile_to_side_panel",
      writes_storage: false,
      writes_logs: false,
      writes_reports: false,
      writes_network: false,
      ai_prescreen_run: false,
      real_action_performed: false,
    };
  }

  function buildFailure(capturedAt, counts, reasonCode, failureStage) {
    return {
      ...baseResponse(capturedAt, counts),
      ok: false,
      status: STATUS.FAILED,
      failure_stage: failureStage,
      reason_code: reasonCode,
    };
  }

  function buildEmpty(capturedAt, counts) {
    return {
      ...baseResponse(capturedAt, counts),
      ok: true,
      status: STATUS.EMPTY_LIST,
      failure_stage: "",
      reason_code: "EMPTY_LIST",
    };
  }

  function readVisibleCandidateListCards(documentRef, windowRef, options = {}) {
    const capturedAt = typeof options.captured_at === "string" ? options.captured_at : nowIso();
    const sessionSeed = typeof options.session_seed === "string" && options.session_seed ? options.session_seed.slice(0, 80) : `list-${Date.now().toString(36)}`;
    const discovery = discoverConfirmedCandidateCards(documentRef, windowRef);
    if (!discovery.listRoot) {
      return buildFailure(capturedAt, discovery.counts, "RECOMMEND_LIST_ROOT_NOT_FOUND", "CARD_DISCOVERY");
    }
    if (!discovery.cards.length) {
      if (discovery.explicit_empty && discovery.counts.card_item_count === 0) {
        return buildEmpty(capturedAt, discovery.counts);
      }
      if (discovery.counts.card_item_count > 0 && discovery.counts.visible_card_count === 0) {
        return buildFailure(capturedAt, discovery.counts, "VISIBLE_CARD_FILTER_REJECTED_ALL", "VISIBILITY");
      }
      return buildFailure(capturedAt, discovery.counts, "RECOMMEND_LIST_CARD_NOT_FOUND", "CARD_DISCOVERY");
    }
    const profiles = discovery.cards.map((card, index) => buildProfile(card, index, sessionSeed, windowRef));
    return {
      ...baseResponse(capturedAt, discovery.counts),
      ok: true,
      status: STATUS.RESULT_READY,
      failure_stage: "",
      reason_code: "OK",
      visible_candidate_count: profiles.length,
      profiles,
    };
  }

  return {
    SCHEMA_VERSION,
    PROFILE_SCHEMA_VERSION,
    PRESCREEN_INPUT_SCHEMA_VERSION,
    readVisibleCandidateListCards,
    _test: {
      safeText,
      discoverConfirmedCandidateCards,
      buildPrescreenInput,
      splitExpectationText,
      salaryField,
      activeStatusField,
      isVisible,
    },
  };
});
