(function initBossListCardReader(root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossListCardReader = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const SCHEMA_VERSION = "candidate_list_visible_profiles.v1";
  const PROFILE_SCHEMA_VERSION = "candidate_list_visible_profile.v1";
  const PRESCREEN_INPUT_SCHEMA_VERSION = "candidate_list_prescreen_input.v1";
  const FIELD_STATES = Object.freeze(["PRESENT", "MISSING", "TRUNCATED_OR_PARTIAL", "AMBIGUOUS"]);
  const ACTION_TEXT = /收藏|转发|举报|不合适|打招呼|沟通|联系|交换|查看简历|下载简历/;
  const EDUCATION_TEXT = /博士|硕士|本科|大专|高中|中专|MBA|Bachelor|Master|PhD/i;
  const STATUS = Object.freeze({
    IDLE: "IDLE",
    READING: "READING",
    RESULT_READY: "RESULT_READY",
    EMPTY_LIST: "EMPTY_LIST",
    FAILED: "FAILED",
  });
  const COUNT_KEYS = Object.freeze([
    "greeting_anchor_count",
    "structural_candidate_count",
    "resolved_card_count",
    "visible_card_count",
    "ambiguous_boundary_count",
    "rejected_visibility_count",
    "deduplicated_count",
  ]);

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

  function hasSignalToken(element, tokens) {
    const normalized = ` ${lowerSignal(element).replace(/[^a-z0-9\u4e00-\u9fa5]+/g, " ")} `;
    return tokens.some((token) => normalized.includes(` ${token.toLowerCase()} `));
  }

  function elementText(element, limit = 180) {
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

  function zeroCounts() {
    return COUNT_KEYS.reduce((result, key) => {
      result[key] = 0;
      return result;
    }, {});
  }

  function normalizeCounts(counts = {}) {
    const normalized = zeroCounts();
    COUNT_KEYS.forEach((key) => {
      normalized[key] = Number.isFinite(Number(counts[key])) ? Math.max(0, Number(counts[key])) : 0;
    });
    return normalized;
  }

  function field(value, state = "", reasonCode = "") {
    const text = Array.isArray(value)
      ? value.map((item) => safeText(item, 120)).filter(Boolean)
      : safeText(value, 240);
    const hasValue = Array.isArray(text) ? text.length > 0 : !!text;
    const safeState = FIELD_STATES.includes(state) ? state : (hasValue ? "PRESENT" : "MISSING");
    return {
      state: safeState,
      value: text,
      reason_code: reasonCode || (safeState === "MISSING" ? "FIELD_NOT_VISIBLE" : "OK"),
    };
  }

  function isInteractiveElement(element) {
    if (!element || element.nodeType !== 1) return false;
    const tag = String(element.tagName || "").toLowerCase();
    const role = attr(element, "role").toLowerCase();
    return ["button", "a"].includes(tag) || role === "button" || attr(element, "tabindex") !== "" || /button|btn|action|operate|operation|toolbar|greet|chat|contact|favorite|report|menu|dropdown/.test(lowerSignal(element));
  }

  function isGreetingAnchor(element, windowRef) {
    if (!element || !isVisible(element, windowRef)) return false;
    if (!/^打招呼$/.test(elementText(element, 30).replace(/\s+/g, ""))) return false;
    if (isInteractiveElement(element)) return true;
    const signal = lowerSignal(element);
    const parentSignal = lowerSignal(element.parentElement);
    return /button|btn|action|operate|operation|toolbar|greet|chat|contact/.test(signal)
      || /button|btn|action|operate|operation|toolbar|greet|chat|contact/.test(parentSignal)
      || isInteractiveElement(element.parentElement);
  }

  function isActionElement(element) {
    if (!element || element.nodeType !== 1) return false;
    const signal = lowerSignal(element);
    const text = elementText(element, 80);
    const children = Array.from(element.children || []);
    return isInteractiveElement(element)
      || /button|btn|action|operate|operation|toolbar|favorite|report|menu|dropdown/.test(signal)
      || (!children.length && ACTION_TEXT.test(text));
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

  function rectArea(element) {
    if (!element || typeof element.getBoundingClientRect !== "function") return Number.MAX_SAFE_INTEGER;
    const rect = element.getBoundingClientRect();
    return Math.max(0, Number(rect && rect.width || 0)) * Math.max(0, Number(rect && rect.height || 0));
  }

  function isVisible(element, windowRef) {
    let current = element;
    while (current && current.nodeType === 1) {
      if (isHiddenByStyle(current, windowRef)) return false;
      current = current.parentElement;
    }
    return rectIntersectsViewport(element, windowRef);
  }

  function isContainerTag(element) {
    const tag = String(element && element.tagName || "").toLowerCase();
    return ["html", "body", "main", "ul", "ol"].includes(tag);
  }

  function deepestElements(elements) {
    return elements.filter((element) => {
      return !elements.some((other) => other !== element && element.contains && element.contains(other));
    });
  }

  function greetingAnchorCandidates(rootNode) {
    return dedupeElements([
      ...queryAll(rootNode, "button, a, [role='button'], [tabindex]"),
      ...queryAll(rootNode, "*"),
    ]);
  }

  function findVisibleGreetingAnchors(documentRef, windowRef) {
    return deepestElements(greetingAnchorCandidates(documentRef)
      .filter((element) => isGreetingAnchor(element, windowRef)));
  }

  function greetingAnchorsWithin(element, windowRef) {
    const anchors = greetingAnchorCandidates(element).filter((item) => isGreetingAnchor(item, windowRef));
    if (isGreetingAnchor(element, windowRef)) anchors.unshift(element);
    return deepestElements(dedupeElements(anchors));
  }

  function collectLeafTexts(card, windowRef) {
    const result = [];
    function visit(element) {
      if (!element || element.nodeType !== 1 || isHiddenByStyle(element, windowRef) || isActionElement(element)) return;
      const children = Array.from(element.children || []).filter((child) => child && child.nodeType === 1 && !isActionElement(child));
      if (!children.length) {
        const text = elementText(element, 180);
        if (text && !ACTION_TEXT.test(text)) result.push({ text, element });
        return;
      }
      children.forEach(visit);
    }
    visit(card);
    const seen = new Set();
    return result.filter((item) => {
      const key = item.text.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 80);
  }

  function selectedTexts(card, selectors, windowRef, limit = 6) {
    const values = [];
    selectors.forEach((selector) => {
      queryAll(card, selector).forEach((element) => {
        if (isHiddenByStyle(element, windowRef) || isActionElement(element)) return;
        const text = elementText(element);
        if (text && !ACTION_TEXT.test(text)) values.push({ text, element });
      });
    });
    const seen = new Set();
    return values.filter((item) => {
      const key = item.text.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, limit);
  }

  function firstBySelectors(card, selectors, windowRef) {
    const hits = selectedTexts(card, selectors, windowRef, 2);
    if (hits.length > 1 && hits[0].text !== hits[1].text) return field("", "AMBIGUOUS", "MULTIPLE_VALUES");
    if (!hits.length) return field("");
    return field(hits[0].text, truncationState(hits[0].element, hits[0].text));
  }

  function firstToken(tokens, predicate) {
    return tokens.find((item) => predicate(item.text, item.element));
  }

  function fieldFromToken(tokens, predicate) {
    const hit = firstToken(tokens, predicate);
    if (!hit) return field("");
    return field(hit.text, truncationState(hit.element, hit.text));
  }

  function arrayFieldFromSelectors(card, selectors, windowRef, tokenPredicate, limit = 8) {
    const selected = selectedTexts(card, selectors, windowRef, limit)
      .filter((item) => tokenPredicate(item.text, item.element))
      .map((item) => item.text);
    const tokenSelected = collectLeafTexts(card, windowRef)
      .filter((item) => tokenPredicate(item.text, item.element))
      .map((item) => item.text);
    const values = [];
    [...selected, ...tokenSelected].forEach((item) => {
      const text = safeText(item, 80);
      if (text && !values.includes(text)) values.push(text);
    });
    return field(values.slice(0, limit));
  }

  function truncationState(element, text) {
    const signal = `${lowerSignal(element)} ${attr(element, "style")}`.toLowerCase();
    if (/ellipsis|truncate|text-overflow\s*:\s*ellipsis|line-clamp|clamp/.test(signal)) return "TRUNCATED_OR_PARTIAL";
    if (/…|\.\.\.$/.test(text)) return "TRUNCATED_OR_PARTIAL";
    return "PRESENT";
  }

  function identitySignal(card, windowRef) {
    if (stableRawKey(card)) return true;
    if (selectedTexts(card, [".name", ".profile-name", "[data-field='name']"], windowRef, 1).length) return true;
    return collectLeafTexts(card, windowRef).some((item) => hasSignalToken(item.element, ["name", "profile", "avatar"]));
  }

  function semanticSignalScore(card, windowRef) {
    const tokens = collectLeafTexts(card, windowRef);
    let score = 0;
    if (tokens.some((item) => /\b\d{2}\s*岁\b/.test(item.text) || /^\d{2}岁$/.test(item.text))) score += 1;
    if (tokens.some((item) => /\d+\s*年/.test(item.text) && !/20\d{2}/.test(item.text))) score += 1;
    if (tokens.some((item) => EDUCATION_TEXT.test(item.text))) score += 1;
    if (tokens.some((item) => /离职|在职|到岗|求职|看机会|暂不考虑/.test(item.text))) score += 1;
    if (selectedTexts(card, [".salary-wrap", ".salary", "[data-field='salary']", ".expect-salary"], windowRef, 1).length) score += 1;
    if (selectedTexts(card, [".expect-city", ".city", ".location", "[data-field='city']", "[data-field='location']"], windowRef, 1).length) score += 1;
    if (selectedTexts(card, [".expect-position", ".expect-title", ".position", ".job-title", "[data-field='expected_title']"], windowRef, 1).length) score += 1;
    if (selectedTexts(card, [".advantage", ".advantage-text", ".summary", ".desc", ".description", ".geek-desc", "[data-field='advantage']"], windowRef, 1).length) score += 1;
    if (tokens.some((item) => hasSignalToken(item.element, ["skill", "skills", "tag", "tags", "company", "work", "school", "major", "education"]))) score += 1;
    return score;
  }

  function validateBoundary(element, context = {}) {
    const windowRef = context.windowRef;
    const anchor = context.anchor || null;
    if (!element || element.nodeType !== 1) return { ok: false, reason: "NOT_ELEMENT" };
    if (isContainerTag(element)) return { ok: false, reason: "PAGE_CONTAINER_REJECTED" };
    if (anchor && !(element.contains && element.contains(anchor))) return { ok: false, reason: "ANCHOR_NOT_CONTAINED" };
    if (isHiddenByStyle(element, windowRef)) return { ok: false, reason: "HIDDEN_BOUNDARY" };
    const anchorCount = greetingAnchorsWithin(element, windowRef).length;
    if (anchor && anchorCount !== 1) return { ok: false, reason: anchorCount > 1 ? "MULTIPLE_GREETING_ANCHORS" : "GREETING_ANCHOR_NOT_CONTAINED" };
    if (!anchor && anchorCount > 1) return { ok: false, reason: "MULTIPLE_GREETING_ANCHORS" };
    if (!identitySignal(element, windowRef)) return { ok: false, reason: "IDENTITY_SIGNAL_MISSING" };
    const semanticScore = semanticSignalScore(element, windowRef);
    if (semanticScore < 2) return { ok: false, reason: "CARD_SEMANTIC_SIGNAL_INSUFFICIENT" };
    const area = rectArea(element);
    if (area && area < 3200) return { ok: false, reason: "CARD_BOUNDARY_TOO_SMALL" };
    return { ok: true, semanticScore, area };
  }

  function candidateAncestors(anchor) {
    const result = [];
    let current = anchor && anchor.parentElement;
    while (current && current.nodeType === 1) {
      result.push(current);
      current = current.parentElement;
    }
    return result;
  }

  function depth(element) {
    let value = 0;
    let current = element;
    while (current && current.parentElement) {
      value += 1;
      current = current.parentElement;
    }
    return value;
  }

  function resolveCandidateCardBoundary(anchor, context = {}) {
    const windowRef = context.windowRef;
    const preferred = anchor && typeof anchor.closest === "function"
      ? anchor.closest("li.card-item")
      : null;
    if (preferred) {
      const preferredCheck = validateBoundary(preferred, { windowRef, anchor });
      if (preferredCheck.ok) return { ok: true, element: preferred, reason_code: "OK" };
    }
    const accepted = [];
    candidateAncestors(anchor).forEach((candidate) => {
      const check = validateBoundary(candidate, { windowRef, anchor });
      if (check.ok) accepted.push({ element: candidate, area: check.area, score: check.semanticScore, depth: depth(candidate) });
    });
    if (!accepted.length) return { ok: false, reason_code: "CARD_BOUNDARY_RESOLUTION_FAILED" };
    accepted.sort((a, b) => (a.area - b.area) || (b.depth - a.depth));
    if (accepted.length > 1 && Math.abs(accepted[0].area - accepted[1].area) < 1) {
      return { ok: false, reason_code: "CARD_BOUNDARY_AMBIGUOUS" };
    }
    return { ok: true, element: accepted[0].element, reason_code: "OK" };
  }

  function normalizeStructuralCandidate(element) {
    if (!element || element.nodeType !== 1) return null;
    if (typeof element.closest === "function") {
      return element.closest("li.card-item") || element.closest("div.candidate-card-wrap") || element.closest("div.card-inner") || element;
    }
    return element;
  }

  function structuralCardCandidates(documentRef) {
    return dedupeElements(queryAll(documentRef, "li.card-item, div.candidate-card-wrap, div.card-inner, [data-geekid], [data-geek-id]")
      .map(normalizeStructuralCandidate)
      .filter(Boolean));
  }

  function isExplicitEmptyState(documentRef, windowRef) {
    const emptyNodes = queryAll(documentRef, ".empty-state, .empty, [data-empty], [data-testid='empty']");
    return emptyNodes.some((node) => !isHiddenByStyle(node, windowRef) && /暂无候选|暂无数据|没有候选|列表为空|空空/.test(elementText(node, 120)));
  }

  function candidateFingerprint(card, windowRef) {
    const tokens = collectLeafTexts(card, windowRef)
      .map((item) => item.text)
      .filter((text) => !ACTION_TEXT.test(text))
      .slice(0, 16);
    return tokens.join("|").toLowerCase();
  }

  function discoverVisibleCandidateCards(documentRef, windowRef) {
    const counts = zeroCounts();
    const structural = structuralCardCandidates(documentRef);
    counts.structural_candidate_count = structural.length;
    const anchors = findVisibleGreetingAnchors(documentRef, windowRef);
    counts.greeting_anchor_count = anchors.length;
    const rawResolved = [];
    structural.forEach((candidate) => {
      const check = validateBoundary(candidate, { windowRef });
      if (check.ok) rawResolved.push(candidate);
    });
    anchors.forEach((anchor) => {
      const resolution = resolveCandidateCardBoundary(anchor, { windowRef });
      if (resolution.ok) rawResolved.push(resolution.element);
      else if (resolution.reason_code === "CARD_BOUNDARY_AMBIGUOUS") counts.ambiguous_boundary_count += 1;
    });
    const uniqueResolved = dedupeElements(rawResolved);
    counts.resolved_card_count = uniqueResolved.length;
    const visible = [];
    uniqueResolved.forEach((card) => {
      if (isVisible(card, windowRef)) visible.push(card);
      else counts.rejected_visibility_count += 1;
    });
    const deduped = [];
    const seenKeys = new Set();
    visible.forEach((card) => {
      const rawKey = stableRawKey(card);
      const dedupeKey = rawKey ? `platform:${rawKey}` : `fingerprint:${candidateFingerprint(card, windowRef)}`;
      if (seenKeys.has(dedupeKey)) {
        counts.deduplicated_count += 1;
        return;
      }
      seenKeys.add(dedupeKey);
      deduped.push(card);
    });
    counts.visible_card_count = deduped.length;
    return {
      cards: deduped,
      counts: normalizeCounts(counts),
      explicit_empty: isExplicitEmptyState(documentRef, windowRef),
    };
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
        job_status: fields.job_status,
        activity_status: fields.activity_status,
        expected_city: fields.expected_city,
        expected_position: fields.expected_position,
        expected_salary: fields.expected_salary,
        advantage_summary: fields.advantage_summary,
        skill_tags: fields.skill_tags,
        recent_work_summary: fields.recent_work_summary,
        education_summary: fields.education_summary,
      },
      excluded_fields: ["display_name", "avatar", "raw_platform_id", "page_url", "cookie", "token", "storage"],
      ai_prescreen_run: false,
    };
  }

  function sessionCandidateKey(card, index, sessionSeed, windowRef) {
    const rawKey = stableRawKey(card);
    if (rawKey) return `session-candidate-${String(index + 1).padStart(3, "0")}-${stableHash(`${sessionSeed}:platform:${rawKey}`)}`;
    return `session-candidate-${String(index + 1).padStart(3, "0")}-${stableHash(`${sessionSeed}:fallback:${candidateFingerprint(card, windowRef)}`)}`;
  }

  function buildProfile(card, index, sessionSeed, windowRef) {
    const tokens = collectLeafTexts(card, windowRef);
    const rawKey = stableRawKey(card);
    const profile = {
      schema_version: PROFILE_SCHEMA_VERSION,
      session_candidate_key: sessionCandidateKey(card, index, sessionSeed, windowRef),
      session_candidate_key_source: rawKey ? "session_salted_platform_hint" : "session_fallback_fingerprint",
      display_name: firstBySelectors(card, ["span.name", ".name", ".profile-name", "[data-field='name']"], windowRef),
      fields: {
        age: fieldFromToken(tokens, (text) => /\b\d{2}\s*岁\b/.test(text) || /^\d{2}岁$/.test(text)),
        work_years: fieldFromToken(tokens, (text) => /\d+\s*年/.test(text) && !/20\d{2}/.test(text)),
        education: fieldFromToken(tokens, (text) => EDUCATION_TEXT.test(text)),
        job_status: fieldFromToken(tokens, (text) => /离职|在职|到岗|求职|看机会|暂不考虑/.test(text)),
        activity_status: fieldFromToken(tokens, (text) => /活跃|在线|刚刚|今日|昨天|近[一二三四五六七八九十0-9]+天/.test(text)),
        expected_city: firstBySelectors(card, [".expect-city", ".city", ".location", "[data-field='city']", "[data-field='location']"], windowRef),
        expected_position: firstBySelectors(card, [".expect-position", ".expect-title", ".position", ".job-title", "[data-field='expected_title']"], windowRef),
        expected_salary: firstBySelectors(card, [".salary-wrap", ".salary", "[data-field='salary']", ".expect-salary"], windowRef),
        advantage_summary: firstBySelectors(card, [".advantage", ".advantage-text", ".summary", ".desc", ".description", ".geek-desc", "[data-field='advantage']"], windowRef),
        skill_tags: arrayFieldFromSelectors(card, [".skill", ".skills span", ".skill-tags span", ".tag", ".tag-item", "[data-field='skill']"], windowRef, (text, element) => {
          return hasSignalToken(element, ["skill", "skills", "tag", "tags", "keyword", "keywords"]) && text.length <= 40 && !ACTION_TEXT.test(text);
        }, 12),
        recent_work_summary: arrayFieldFromSelectors(card, [".work", ".company", ".company-text", ".recent-work", ".career", ".experience", "[data-field='recent_work']"], windowRef, (text, element) => {
          return hasSignalToken(element, ["company", "work", "career", "experience", "job"]) && !/\d+\s*年/.test(text) && text.length <= 120;
        }, 4),
        education_summary: arrayFieldFromSelectors(card, [".school", ".school-text", ".major", ".major-text", ".education", "[data-field='school']", "[data-field='major']"], windowRef, (text, element) => {
          return hasSignalToken(element, ["school", "major", "education"]) && text.length <= 120;
        }, 4),
      },
      prescreen_status: "NOT_RUN",
      raw_platform_id_exported: false,
      storage_exported: false,
      log_exported: false,
      source_index: index + 1,
      source_boundary: "CURRENT_VISIBLE_CANDIDATE_LIST_CARD",
    };
    profile.prescreen_input = buildPrescreenInput(profile, sessionSeed);
    return profile;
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
    const discovery = discoverVisibleCandidateCards(documentRef, windowRef);
    if (discovery.counts.ambiguous_boundary_count > 0) {
      return buildFailure(capturedAt, discovery.counts, "CARD_BOUNDARY_AMBIGUOUS", "CARD_BOUNDARY");
    }
    if (!discovery.cards.length) {
      if (discovery.explicit_empty && discovery.counts.greeting_anchor_count === 0 && discovery.counts.structural_candidate_count === 0) {
        return buildEmpty(capturedAt, discovery.counts);
      }
      if (discovery.counts.ambiguous_boundary_count > 0) {
        return buildFailure(capturedAt, discovery.counts, "CARD_BOUNDARY_AMBIGUOUS", "CARD_BOUNDARY");
      }
      if (discovery.counts.resolved_card_count > 0 && discovery.counts.visible_card_count === 0) {
        return buildFailure(capturedAt, discovery.counts, "VISIBLE_CARD_FILTER_REJECTED_ALL", "VISIBILITY");
      }
      if (discovery.counts.greeting_anchor_count > 0) {
        return buildFailure(capturedAt, discovery.counts, "CARD_BOUNDARY_RESOLUTION_FAILED", "CARD_BOUNDARY");
      }
      return buildFailure(capturedAt, discovery.counts, "LIST_CARD_ANCHOR_NOT_FOUND", "CARD_DISCOVERY");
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
      collectLeafTexts,
      structuralCardCandidates,
      findVisibleGreetingAnchors,
      resolveCandidateCardBoundary,
      discoverVisibleCandidateCards,
      buildPrescreenInput,
    },
  };
});
