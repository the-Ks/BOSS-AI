(function initBossListCardReader(root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossListCardReader = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const SCHEMA_VERSION = "candidate_list_loaded_profiles.v2";
  const PROFILE_SCHEMA_VERSION = "candidate_list_loaded_profile.v2";
  const PRESCREEN_INPUT_SCHEMA_VERSION = "candidate_list_prescreen_input.v1";
  const LIST_ROOT_SELECTOR = "#recommend-list";
  const CARD_SELECTOR = "li.card-item";
  const SOURCE_LIST_TYPES = Object.freeze(["RECOMMEND", "LATEST", "UNKNOWN_ACTIVE_LIST"]);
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
    "candidate_list_root_count",
    "candidate_list_container_count",
    "active_list_candidate_count",
    "card_item_count",
    "loaded_card_count",
    "hidden_or_placeholder_count",
  ]);
  const CONTROL_TEXT = /收藏|转发|举报|不合适|打招呼|沟通|联系|交换|查看简历|下载简历/;
  const SALARY_TEXT = /^(?:\d+(?:\.\d+)?-\d+(?:\.\d+)?K|面议)$/;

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

  function tagName(element) {
    return String(element && element.tagName || "").toLowerCase();
  }

  function sourceListTypeFromSignal(value) {
    const signal = String(value || "").toLowerCase();
    if (/推荐|recommend|recommended|tuijian/.test(signal)) return "RECOMMEND";
    if (/最新|latest|newest|zuixin/.test(signal)) return "LATEST";
    return "";
  }

  function sourceTypeForContainer(container) {
    let current = container;
    let depth = 0;
    while (current && depth < 5) {
      const signal = [
        classText(current),
        attr(current, "id"),
        attr(current, "role"),
        attr(current, "data-tab"),
        attr(current, "data-list-type"),
        attr(current, "data-type"),
        attr(current, "aria-label"),
      ].join(" ");
      const type = sourceListTypeFromSignal(signal);
      if (type) return type;
      current = current.parentElement;
      depth += 1;
    }
    return "";
  }

  function nearestListContainer(card, knownRoot) {
    let current = card;
    while (current && current.nodeType === 1) {
      if (tagName(current) === "ul") return current;
      current = current.parentElement;
    }
    current = card;
    while (current && current.nodeType === 1) {
      const signal = `${classText(current)} ${attr(current, "id")} ${attr(current, "role")}`.toLowerCase();
      if (/list|candidate|recommend|latest|result/.test(signal)) return current;
      current = current.parentElement;
    }
    return knownRoot || null;
  }

  function activeListLabels(documentRef, windowRef) {
    const labels = [];
    queryAll(documentRef, "button, a, [role='tab'], [data-tab], [data-list-type], [aria-label]").forEach((element) => {
      if (isHiddenByStyle(element, windowRef)) return;
      const text = elementText(element, 80);
      const signal = [
        text,
        attr(element, "data-tab"),
        attr(element, "data-list-type"),
        attr(element, "data-type"),
        attr(element, "aria-label"),
      ].join(" ");
      const type = sourceListTypeFromSignal(signal);
      if (!type) return;
      const active = attr(element, "aria-selected") === "true"
        || attr(element, "data-active") === "true"
        || /(^|\s)(active|selected|current)(\s|$)/i.test(classText(element));
      if (active) labels.push({ element, type });
    });
    return labels;
  }

  function labelTargetsContainer(label, container, documentRef) {
    const controls = [
      attr(label, "aria-controls"),
      attr(label, "data-target"),
      attr(label, "data-list-id"),
    ].map((value) => String(value || "").replace(/^#/, "")).filter(Boolean);
    const containerId = attr(container, "id");
    if (containerId && controls.includes(containerId)) return true;
    if (controls.length && documentRef) {
      const target = controls.map((id) => queryOne(documentRef, `#${id}`)).find(Boolean);
      if (target && (target === container || (typeof container.contains === "function" && container.contains(target)))) return true;
    }
    return !!(label.parentElement && label.parentElement === container.parentElement);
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

  function hasPositiveRect(element) {
    if (!element || typeof element.getBoundingClientRect !== "function") return true;
    const rect = element.getBoundingClientRect();
    const width = Number(rect && rect.width || 0);
    const height = Number(rect && rect.height || 0);
    return width > 0 && height > 0;
  }

  function isLoadedElement(element, windowRef) {
    if (element && element.isConnected === false) return false;
    let current = element;
    while (current && current.nodeType === 1) {
      if (isHiddenByStyle(current, windowRef)) return false;
      current = current.parentElement;
    }
    return hasPositiveRect(element);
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
      if (values.length >= limit || !isLoadedElement(item, windowRef)) return;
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

  function sessionCandidateKey(card, _index, sessionSeed, windowRef) {
    const rawKey = stableRawKey(card);
    if (rawKey) return `session-candidate-${stableHash(`${sessionSeed}:platform:${rawKey}`)}`;
    return `session-candidate-${stableHash(`${sessionSeed}:fallback:${candidateFingerprint(card, windowRef)}`)}`;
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
      source_boundary: "CURRENT_LOADED_CANDIDATE_LIST_CARD_LI",
    };
    profile.prescreen_input = buildPrescreenInput(profile, sessionSeed);
    return profile;
  }

  function profileMatchValue(profile, key) {
    if (!profile || typeof profile !== "object") return "";
    if (key === "display_name") {
      return profile.display_name && profile.display_name.value ? profile.display_name.value : "";
    }
    const fieldValue = profile.fields && profile.fields[key] ? profile.fields[key].value : "";
    return Array.isArray(fieldValue) ? fieldValue.join(" ") : fieldValue;
  }

  function normalizeMatchValue(value) {
    return safeText(value, 160).toLocaleLowerCase().replace(/[\s·,，。；;|｜/／()（）_-]+/g, "");
  }

  function matchingCardByVisibleHints(profile, hints = {}) {
    const independentKeys = ["age", "work_years", "education", "expected_city", "expected_position", "expected_salary"];
    const targetName = normalizeMatchValue(hints.display_name);
    if (targetName && normalizeMatchValue(profileMatchValue(profile, "display_name")) !== targetName) return 0;
    let considered = 0;
    let matched = 0;
    independentKeys.forEach((key) => {
      const target = normalizeMatchValue(hints[key]);
      if (!target) return;
      considered += 1;
      if (normalizeMatchValue(profileMatchValue(profile, key)) === target) matched += 1;
    });
    const minimumIndependentMatches = targetName ? 2 : 3;
    if (!considered || considered < minimumIndependentMatches || matched < minimumIndependentMatches) return 0;
    return matched;
  }

  function locateCandidateCard(documentRef, windowRef, options = {}) {
    const discovery = discoverConfirmedCandidateCards(documentRef, windowRef);
    if (discovery.ambiguous) return { ok: false, reason_code: "CURRENT_CANDIDATE_LIST_AMBIGUOUS" };
    if (!discovery.listRoot) return { ok: false, reason_code: "CURRENT_CANDIDATE_LIST_ROOT_NOT_FOUND" };
    if (!discovery.cards.length) return { ok: false, reason_code: "CANDIDATE_CARD_NOT_FOUND_IN_CURRENT_LIST" };
    const sessionSeed = safeText(options.session_seed, 80);
    const targetKey = safeText(options.session_candidate_key, 80);
    const candidates = discovery.cards.map((card, index) => ({
      card,
      index,
      profile: buildProfile(card, index, sessionSeed, windowRef),
    }));
    let matches = targetKey
      ? candidates.filter((entry) => entry.profile.session_candidate_key === targetKey)
      : [];
    let matchMethod = "SESSION_KEY";
    if (matches.length !== 1) {
      const scored = candidates
        .map((entry) => ({ ...entry, score: matchingCardByVisibleHints(entry.profile, options.match_hints || {}) }))
        .filter((entry) => entry.score > 0)
        .sort((left, right) => right.score - left.score);
      if (!scored.length) return { ok: false, reason_code: "CANDIDATE_CARD_NOT_FOUND_IN_CURRENT_LIST" };
      if (scored.length > 1 && scored[0].score === scored[1].score) return { ok: false, reason_code: "CANDIDATE_CARD_MATCH_NOT_UNIQUE" };
      matches = [scored[0]];
      matchMethod = "VISIBLE_FIELDS_UNIQUE";
    }
    const match = matches[0];
    const card = match.card;
    if (card && typeof card.scrollIntoView === "function") {
      card.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
    }
    let previousOutline = "";
    let previousOutlineOffset = "";
    if (card && card.style) {
      previousOutline = String(card.style.outline || "");
      previousOutlineOffset = String(card.style.outlineOffset || "");
      card.style.outline = "3px solid #0b8587";
      card.style.outlineOffset = "3px";
      setTimeout(() => {
        if (!card || !card.style) return;
        card.style.outline = previousOutline;
        card.style.outlineOffset = previousOutlineOffset;
      }, 2200);
    }
    return {
      ok: true,
      status: "LOCATED",
      match_method: matchMethod,
      matched_card_position: match.index + 1,
      visible_card_count: discovery.cards.length,
      real_action_performed: false,
    };
  }

  function explicitEmptyState(listRoot, windowRef) {
    const emptyNodes = queryAll(listRoot, ".empty-state, .empty, [data-empty], [data-testid='empty']");
    if (emptyNodes.some((node) => !isHiddenByStyle(node, windowRef) && /暂无候选|暂无数据|没有候选|列表为空|空空/.test(elementText(node, 120)))) {
      return true;
    }
    return /暂无候选|暂无数据|没有候选|列表为空|空空/.test(elementText(listRoot, 240));
  }

  function hasBusinessArea(card, windowRef) {
    const displayName = selectedTexts(card, ".name-wrap .name", windowRef, 1)[0];
    if (!displayName || !displayName.text) return false;
    const checks = [
      directChildTexts(card, ".base-info", windowRef, 4).length > 0,
      selectedTexts(card, ".expect-wrap .content .join-text-wrap > span", windowRef, 2).length > 0,
      !!selectedTexts(card, ".geek-desc .content", windowRef, 1)[0],
      selectedTexts(card, ".tags-wrap .tag-item", windowRef, 1).length > 0,
      selectedTexts(card, ".timeline-wrap.work-exps .timeline-item", windowRef, 1).length > 0,
      selectedTexts(card, ".timeline-wrap.edu-exps .timeline-item", windowRef, 1).length > 0,
    ];
    return checks.some(Boolean);
  }

  function isPlaceholderCard(card, windowRef) {
    const signal = lowerSignal(card);
    if (/skeleton|placeholder|loading|empty/.test(signal)) return true;
    const text = elementText(card, 240);
    if (!text) return true;
    return !hasBusinessArea(card, windowRef);
  }

  function discoverConfirmedCandidateCards(documentRef, windowRef) {
    const counts = zeroCounts();
    const knownRoot = queryOne(documentRef, LIST_ROOT_SELECTOR);
    if (knownRoot) counts.recommend_list_root_count = 1;
    const allCards = dedupeElements(queryAll(documentRef, CARD_SELECTOR));
    const groups = new Map();
    allCards.forEach((card) => {
      const container = nearestListContainer(card, knownRoot);
      if (!container) return;
      if (!groups.has(container)) groups.set(container, { container, cards: [], source_type: sourceTypeForContainer(container) });
      groups.get(container).cards.push(card);
    });
    if (!allCards.length && knownRoot) {
      groups.set(knownRoot, { container: knownRoot, cards: [], source_type: sourceTypeForContainer(knownRoot) });
    }
    counts.candidate_list_root_count = knownRoot ? 1 : 0;
    counts.candidate_list_container_count = groups.size;
    const entries = Array.from(groups.values()).map((group) => {
      const loadedCards = [];
      group.cards.forEach((card) => {
        if (isLoadedElement(card, windowRef) && !isPlaceholderCard(card, windowRef)) loadedCards.push(card);
        else counts.hidden_or_placeholder_count += 1;
      });
      return { ...group, loaded_cards: loadedCards };
    });
    const validEntries = entries.filter((entry) => entry.loaded_cards.length > 0);
    const activeLabels = activeListLabels(documentRef, windowRef);
    const activeTypes = Array.from(new Set(activeLabels.map((label) => label.type)));
    let selected = null;
    if (validEntries.length === 1) {
      selected = validEntries[0];
    } else if (activeTypes.length === 1) {
      const matching = validEntries.filter((entry) => entry.source_type === activeTypes[0]);
      if (matching.length === 1) selected = matching[0];
    }
    if (!selected && activeLabels.length) {
      const matching = validEntries.filter((entry) => activeLabels.some((label) => label.type === entry.source_type && labelTargetsContainer(label.element, entry.container, documentRef)));
      if (matching.length === 1) selected = matching[0];
    }
    if (!selected && validEntries.length === 1) selected = validEntries[0];
    const ambiguous = !selected && validEntries.length > 1;
    const listRoot = selected ? selected.container : (entries.length === 1 && !validEntries.length ? entries[0].container : null);
    const countEntry = selected || (entries.length === 1 && !validEntries.length ? entries[0] : null);
    const cardItems = countEntry ? countEntry.cards : [];
    const loadedCards = countEntry ? countEntry.loaded_cards : [];
    counts.card_item_count = cardItems.length;
    counts.loaded_card_count = loadedCards.length;
    counts.active_list_candidate_count = loadedCards.length;
    const sourceListType = selected
      ? ((activeTypes.length === 1 && (!selected.source_type || selected.source_type !== activeTypes[0]))
        ? activeTypes[0]
        : (selected.source_type || "UNKNOWN_ACTIVE_LIST"))
      : (listRoot && sourceTypeForContainer(listRoot)) || (activeTypes.length === 1 ? activeTypes[0] : "UNKNOWN_ACTIVE_LIST");
    return {
      listRoot,
      cards: loadedCards,
      counts: normalizeCounts(counts),
      explicit_empty: !!listRoot && explicitEmptyState(knownRoot || listRoot, windowRef),
      source_list_type: SOURCE_LIST_TYPES.includes(sourceListType) ? sourceListType : "UNKNOWN_ACTIVE_LIST",
      ambiguous,
      active_label_types: activeTypes,
    };
  }

  function baseResponse(capturedAt, counts) {
    return {
      schema_version: SCHEMA_VERSION,
      captured_at: capturedAt,
      source: "CURRENT_LOADED_CANDIDATE_LIST",
      source_list_type: "UNKNOWN_ACTIVE_LIST",
      loaded_candidate_count: 0,
      batch_loaded_count: 0,
      batch_valid_count: 0,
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

  function buildFailure(capturedAt, counts, reasonCode, failureStage, sourceListType = "UNKNOWN_ACTIVE_LIST") {
    return {
      ...baseResponse(capturedAt, counts),
      ok: false,
      status: STATUS.FAILED,
      failure_stage: failureStage,
      reason_code: reasonCode,
      source_list_type: SOURCE_LIST_TYPES.includes(sourceListType) ? sourceListType : "UNKNOWN_ACTIVE_LIST",
    };
  }

  function buildEmpty(capturedAt, counts, sourceListType = "UNKNOWN_ACTIVE_LIST") {
    return {
      ...baseResponse(capturedAt, counts),
      ok: true,
      status: STATUS.EMPTY_LIST,
      failure_stage: "",
      reason_code: "EMPTY_LIST",
      source_list_type: SOURCE_LIST_TYPES.includes(sourceListType) ? sourceListType : "UNKNOWN_ACTIVE_LIST",
    };
  }

  function readLoadedCandidateListCards(documentRef, windowRef, options = {}) {
    const capturedAt = typeof options.captured_at === "string" ? options.captured_at : nowIso();
    const sessionSeed = typeof options.session_seed === "string" && options.session_seed ? options.session_seed.slice(0, 80) : "loaded-list-session";
    const discovery = discoverConfirmedCandidateCards(documentRef, windowRef);
    if (discovery.ambiguous) {
      return {
        ...buildFailure(capturedAt, discovery.counts, "CURRENT_CANDIDATE_LIST_AMBIGUOUS", "CARD_DISCOVERY"),
        source_list_type: "UNKNOWN_ACTIVE_LIST",
      };
    }
    if (!discovery.listRoot) {
      return buildFailure(capturedAt, discovery.counts, "CURRENT_CANDIDATE_LIST_ROOT_NOT_FOUND", "CARD_DISCOVERY");
    }
    if (!discovery.cards.length) {
      if (discovery.explicit_empty && discovery.counts.card_item_count === 0) {
        return buildEmpty(capturedAt, discovery.counts, discovery.source_list_type);
      }
      if (discovery.counts.card_item_count > 0 && discovery.counts.loaded_card_count === 0) {
        return buildFailure(capturedAt, discovery.counts, "LOADED_CARD_FILTER_REJECTED_ALL", "CARD_DISCOVERY", discovery.source_list_type);
      }
      return buildFailure(capturedAt, discovery.counts, "CURRENT_CANDIDATE_CARD_NOT_FOUND", "CARD_DISCOVERY", discovery.source_list_type);
    }
    const profiles = discovery.cards.map((card, index) => buildProfile(card, index, sessionSeed, windowRef));
    return {
      ...baseResponse(capturedAt, discovery.counts),
      source_list_type: discovery.source_list_type,
      ok: true,
      status: STATUS.RESULT_READY,
      failure_stage: "",
      reason_code: "OK",
      loaded_candidate_count: profiles.length,
      batch_loaded_count: discovery.counts.card_item_count,
      batch_valid_count: profiles.length,
      profiles,
    };
  }

  return {
    SCHEMA_VERSION,
    PROFILE_SCHEMA_VERSION,
    PRESCREEN_INPUT_SCHEMA_VERSION,
    readLoadedCandidateListCards,
    locateCandidateCard,
    hasCurrentCandidateList(documentRef, windowRef) {
      const discovery = discoverConfirmedCandidateCards(documentRef, windowRef);
      return discovery.ambiguous || !!discovery.listRoot;
    },
    _test: {
      safeText,
      discoverConfirmedCandidateCards,
      buildPrescreenInput,
      splitExpectationText,
      salaryField,
      isLoadedElement,
      sourceListTypeFromSignal,
      sourceTypeForContainer,
      locateCandidateCard,
    },
  };
});
