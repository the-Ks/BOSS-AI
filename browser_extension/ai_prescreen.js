(function initBossAIPrescreen(root, factory) {
  const exported = factory(root);
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossAIPrescreen = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const INPUT_SCHEMA = "candidate_list_ai_prescreen_input.v1";
  const RESULT_SCHEMA = "candidate_list_ai_prescreen_result.v1";
  const STATE_SCHEMA = "candidate_list_ai_prescreen_state.v1";
  const PROMPT_VERSION = "m2-a5-keyword-ai-prescreen-v1";
  const MAX_BATCH_SIZE = 10;
  const MAX_REASON_LENGTH = 160;
  const MAX_EVIDENCE_ITEMS = 8;
  const MAX_EVIDENCE_TEXT = 80;
  const DECISIONS = new Set(["RECOMMEND_CONTACT", "NEEDS_REVIEW", "CLEAR_MISMATCH"]);
  const CONFIDENCE = new Set(["HIGH", "MEDIUM", "LOW"]);
  const PROVIDER_TIMEOUT_MS = 3000;
  const FIELD_LIMITS = Object.freeze({
    scalar: 240,
    item: 160,
    list: 12,
  });
  const CANDIDATE_PAYLOAD_KEYS = new Set([
    "session_candidate_id",
    "age",
    "work_years",
    "education",
    "job_search_status",
    "expected_city",
    "expected_position",
    "expected_salary",
    "expected_summary",
    "advantage_summary",
    "skill_tags",
    "work_experience",
    "education_experience",
    "matched_keywords",
    "missing_fields",
    "truncated_fields",
  ]);
  const RESULT_KEYS = new Set(["session_candidate_id", "decision", "confidence", "reason", "evidence"]);
  const PRIVACY_FORBIDDEN_KEYS = new Set([
    "display_name",
    "name",
    "avatar",
    "raw_platform_id",
    "platform_id",
    "url",
    "selector",
    "xpath",
    "cookie",
    "token",
    "storage",
    "html",
  ]);
  const MATCH_FIELD_KEYS = [
    "expected_position",
    "expected_summary",
    "advantage_summary",
    "skill_tags",
    "work_experience",
    "education_experience",
  ];

  function nowIso() {
    return new Date().toISOString();
  }

  function asPlainObject(value) {
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  }

  function normalizeText(value, limit = FIELD_LIMITS.scalar) {
    const text = String(value || "").replace(/\s+/g, " ").trim();
    return text.length > limit ? text.slice(0, limit) : text;
  }

  function splitTokens(raw) {
    const items = Array.isArray(raw) ? raw : [raw];
    const out = [];
    items.forEach((value) => {
      String(value || "")
        .split(/[,\uFF0C;\uFF1B\r\n]+/)
        .map((item) => normalizeText(item, 80))
        .filter(Boolean)
        .forEach((item) => out.push(item));
    });
    return out;
  }

  function parseKeywords(raw) {
    const seen = new Set();
    const keywords = [];
    splitTokens(raw).forEach((item) => {
      const key = item.toLocaleLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      keywords.push(item);
    });
    return keywords;
  }

  function textArray(value) {
    if (Array.isArray(value)) {
      return value.map((item) => normalizeText(item, FIELD_LIMITS.item)).filter(Boolean).slice(0, FIELD_LIMITS.list);
    }
    const text = normalizeText(value, FIELD_LIMITS.item);
    return text ? [text] : [];
  }

  function fieldObject(profile, key) {
    const fields = asPlainObject(profile && profile.fields);
    return asPlainObject(fields[key]);
  }

  function scalarField(profile, key, fallbackKey = "") {
    const first = fieldObject(profile, key);
    const second = fallbackKey ? fieldObject(profile, fallbackKey) : {};
    const value = Object.prototype.hasOwnProperty.call(first, "value") ? first.value : second.value;
    return normalizeText(Array.isArray(value) ? value.join(" ") : value);
  }

  function listField(profile, key, fallbackKey = "") {
    const first = fieldObject(profile, key);
    const second = fallbackKey ? fieldObject(profile, fallbackKey) : {};
    const value = Object.prototype.hasOwnProperty.call(first, "value") ? first.value : second.value;
    return textArray(value);
  }

  function fieldState(profile, key, fallbackKey = "") {
    const first = fieldObject(profile, key);
    const second = fallbackKey ? fieldObject(profile, fallbackKey) : {};
    return normalizeText(first.state || second.state, 40);
  }

  function collectFieldHealth(profile) {
    const fieldMap = [
      ["age"],
      ["work_years"],
      ["education"],
      ["job_search_status", "job_status"],
      ["expected_city"],
      ["expected_position"],
      ["expected_salary"],
      ["expected_summary", "expectation_summary"],
      ["advantage_summary"],
      ["skill_tags"],
      ["work_experience", "work_experiences"],
      ["education_experience", "education_experiences"],
    ];
    const missing = [];
    const truncated = [];
    fieldMap.forEach(([key, fallback]) => {
      const state = fieldState(profile, key, fallback);
      if (state === "MISSING" || !state) missing.push(key);
      if (state === "TRUNCATED_OR_PARTIAL") truncated.push(key);
    });
    return { missing, truncated };
  }

  function profileToPayloadCandidate(profile, matchedKeywords) {
    const health = collectFieldHealth(profile);
    return {
      session_candidate_id: normalizeText(profile && profile.session_candidate_key, 80),
      age: scalarField(profile, "age"),
      work_years: scalarField(profile, "work_years"),
      education: scalarField(profile, "education"),
      job_search_status: scalarField(profile, "job_search_status", "job_status"),
      expected_city: scalarField(profile, "expected_city"),
      expected_position: scalarField(profile, "expected_position"),
      expected_salary: scalarField(profile, "expected_salary"),
      expected_summary: scalarField(profile, "expected_summary", "expectation_summary"),
      advantage_summary: scalarField(profile, "advantage_summary"),
      skill_tags: listField(profile, "skill_tags"),
      work_experience: listField(profile, "work_experience", "work_experiences"),
      education_experience: listField(profile, "education_experience", "education_experiences"),
      matched_keywords: matchedKeywords.slice(0, FIELD_LIMITS.list),
      missing_fields: health.missing,
      truncated_fields: health.truncated,
    };
  }

  function candidateSearchTexts(payloadCandidate) {
    return MATCH_FIELD_KEYS.flatMap((key) => textArray(payloadCandidate[key]));
  }

  function keywordMatches(payloadCandidate, keywords) {
    const haystack = candidateSearchTexts(payloadCandidate).map((item) => item.toLocaleLowerCase());
    return keywords.filter((keyword) => {
      const needle = keyword.toLocaleLowerCase();
      return haystack.some((item) => item.includes(needle));
    });
  }

  function jobRequirements(settings) {
    const job = asPlainObject(settings && settings.job_profile);
    if (Array.isArray(job.must_have)) return job.must_have.map((item) => normalizeText(item, 240)).filter(Boolean).join("\n");
    return normalizeText(job.must_have, 1200);
  }

  function keywordsFromSettings(settings) {
    const policy = asPlainObject(settings && settings.screening_policy);
    return parseKeywords(policy.expected_title_keywords || []);
  }

  function stableStringify(value) {
    if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
    if (value && typeof value === "object") {
      return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
    }
    return JSON.stringify(value);
  }

  function stableHash(value) {
    const text = stableStringify(value);
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return `m2a5-${(hash >>> 0).toString(16).padStart(8, "0")}`;
  }

  function emptyState(reasonCode = "NOT_RUN") {
    return {
      schema_version: STATE_SCHEMA,
      status: reasonCode === "NOT_RUN" ? "NOT_RUN" : "FAILED",
      reason_code: reasonCode,
      updated_at: "",
      provider_status: "AI_PROVIDER_NOT_CONFIGURED",
      input_schema: INPUT_SCHEMA,
      result_schema: RESULT_SCHEMA,
      prompt_version: PROMPT_VERSION,
      summary: {
        session_candidate_count: 0,
        keyword_matched_count: 0,
        keyword_not_matched_count: 0,
        pending_ai_count: 0,
        recommend_contact_count: 0,
        needs_review_count: 0,
        clear_mismatch_count: 0,
        ai_failed_count: 0,
        skipped_completed_count: 0,
      },
      results: {},
      writes_storage: false,
      writes_logs: false,
      writes_reports: false,
      writes_network: false,
      real_action_performed: false,
    };
  }

  function normalizePreviousState(previous) {
    const state = previous && typeof previous === "object" ? previous : emptyState();
    return {
      ...emptyState(state.reason_code || "NOT_RUN"),
      ...state,
      summary: { ...emptyState().summary, ...(state.summary || {}) },
      results: asPlainObject(state.results),
      writes_storage: false,
      writes_logs: false,
      writes_reports: false,
      writes_network: false,
      real_action_performed: false,
    };
  }

  function hasForbiddenKey(value) {
    if (Array.isArray(value)) return value.some(hasForbiddenKey);
    if (!value || typeof value !== "object") return false;
    return Object.keys(value).some((key) => {
      if (PRIVACY_FORBIDDEN_KEYS.has(String(key).toLocaleLowerCase())) return true;
      return hasForbiddenKey(value[key]);
    });
  }

  function validatePayload(payload) {
    if (!payload || typeof payload !== "object" || payload.schema !== INPUT_SCHEMA) {
      return { ok: false, error_code: "AI_INPUT_SCHEMA_INVALID" };
    }
    if (hasForbiddenKey(payload)) return { ok: false, error_code: "AI_INPUT_PRIVACY_VIOLATION" };
    if (!Array.isArray(payload.candidates) || payload.candidates.length < 1 || payload.candidates.length > MAX_BATCH_SIZE) {
      return { ok: false, error_code: "AI_INPUT_CANDIDATE_COUNT_INVALID" };
    }
    for (const candidate of payload.candidates) {
      const keys = Object.keys(asPlainObject(candidate));
      if (!keys.length || keys.some((key) => !CANDIDATE_PAYLOAD_KEYS.has(key))) {
        return { ok: false, error_code: "AI_INPUT_UNKNOWN_FIELD" };
      }
      if (!candidate.session_candidate_id) return { ok: false, error_code: "AI_INPUT_CANDIDATE_ID_MISSING" };
    }
    return { ok: true };
  }

  function evidenceAllowedSet(candidate) {
    const values = new Set();
    CANDIDATE_PAYLOAD_KEYS.forEach((key) => {
      if (key === "session_candidate_id" || key === "missing_fields" || key === "truncated_fields") return;
      textArray(candidate[key]).forEach((item) => values.add(item));
    });
    return values;
  }

  function parseProviderResult(raw) {
    if (typeof raw === "string") return JSON.parse(raw);
    return raw;
  }

  function validateProviderResult(rawResult, payload) {
    let result;
    try {
      result = parseProviderResult(rawResult);
    } catch (_error) {
      return { ok: false, error_code: "AI_RESULT_NON_JSON" };
    }
    if (!result || typeof result !== "object" || result.schema !== RESULT_SCHEMA || !Array.isArray(result.candidates)) {
      return { ok: false, error_code: "AI_RESULT_SCHEMA_INVALID" };
    }
    const inputById = new Map(payload.candidates.map((candidate) => [candidate.session_candidate_id, candidate]));
    const seen = new Set();
    const validated = [];
    for (const item of result.candidates) {
      const candidate = asPlainObject(item);
      const keys = Object.keys(candidate);
      if (!keys.length || keys.some((key) => !RESULT_KEYS.has(key))) return { ok: false, error_code: "AI_RESULT_UNKNOWN_FIELD" };
      const id = normalizeText(candidate.session_candidate_id, 80);
      if (!id || !inputById.has(id)) return { ok: false, error_code: "AI_RESULT_UNKNOWN_CANDIDATE" };
      if (seen.has(id)) return { ok: false, error_code: "AI_RESULT_DUPLICATE_CANDIDATE" };
      if (!DECISIONS.has(candidate.decision)) return { ok: false, error_code: "AI_RESULT_DECISION_INVALID" };
      if (!CONFIDENCE.has(candidate.confidence)) return { ok: false, error_code: "AI_RESULT_CONFIDENCE_INVALID" };
      const reason = normalizeText(candidate.reason, MAX_REASON_LENGTH);
      if (!reason) return { ok: false, error_code: "AI_RESULT_REASON_INVALID" };
      const evidence = textArray(candidate.evidence).slice(0, MAX_EVIDENCE_ITEMS).map((item) => normalizeText(item, MAX_EVIDENCE_TEXT));
      if (!Array.isArray(candidate.evidence)) return { ok: false, error_code: "AI_RESULT_EVIDENCE_INVALID" };
      const allowedEvidence = evidenceAllowedSet(inputById.get(id));
      if (evidence.some((item) => !allowedEvidence.has(item))) return { ok: false, error_code: "AI_RESULT_EVIDENCE_NOT_IN_INPUT" };
      seen.add(id);
      validated.push({
        session_candidate_id: id,
        decision: candidate.decision,
        confidence: candidate.confidence,
        reason,
        evidence,
      });
    }
    if (seen.size !== inputById.size) return { ok: false, error_code: "AI_RESULT_MISSING_CANDIDATE" };
    return { ok: true, results: validated };
  }

  function candidateInputHash(candidate, settings, matchedKeywords, provider) {
    return stableHash({
      schema: INPUT_SCHEMA,
      prompt_version: PROMPT_VERSION,
      provider_id: normalizeText(provider && provider.provider_id, 80) || "unconfigured",
      job_requirements: jobRequirements(settings),
      candidate,
      matched_keywords: matchedKeywords,
    });
  }

  function chunk(items, size) {
    const out = [];
    for (let index = 0; index < items.length; index += size) out.push(items.slice(index, index + size));
    return out;
  }

  function providerBoundary(settings, injectedProvider) {
    if (injectedProvider && typeof injectedProvider.prescreen === "function" && injectedProvider.configured === true) {
      return {
        configured: true,
        provider_id: normalizeText(injectedProvider.provider_id || "deterministic_fake_provider", 80),
        prescreen: injectedProvider.prescreen.bind(injectedProvider),
      };
    }
    const ai = asPlainObject(settings && settings.ai_connection);
    return {
      configured: false,
      provider_id: normalizeText(ai.model_label || ai.adapter_boundary || "AI_PROVIDER_NOT_CONFIGURED", 80),
      prescreen: null,
    };
  }

  function withTimeout(promise, timeoutMs = PROVIDER_TIMEOUT_MS) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        reject(new Error("AI_PROVIDER_TIMEOUT"));
      }, timeoutMs);
      Promise.resolve(promise).then((value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      }).catch((error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(error);
      });
    });
  }

  function buildCandidatePlan(candidateList, settings, provider) {
    const keywords = keywordsFromSettings(settings);
    const profiles = Array.isArray(candidateList && candidateList.profiles) ? candidateList.profiles : [];
    return profiles.map((profile) => {
      const blankPayload = profileToPayloadCandidate(profile, []);
      const matchedKeywords = keywordMatches(blankPayload, keywords);
      const payloadCandidate = profileToPayloadCandidate(profile, matchedKeywords);
      const inputHash = candidateInputHash(payloadCandidate, settings, matchedKeywords, provider);
      return {
        profile,
        session_candidate_id: payloadCandidate.session_candidate_id,
        matched_keywords: matchedKeywords,
        payload_candidate: payloadCandidate,
        input_hash: inputHash,
      };
    });
  }

  function summarize(results, sessionCount) {
    const values = Object.values(results || {});
    return {
      session_candidate_count: sessionCount,
      keyword_matched_count: values.filter((item) => item.local_keyword_status === "KEYWORD_MATCHED").length,
      keyword_not_matched_count: values.filter((item) => item.local_keyword_status === "KEYWORD_NOT_MATCHED").length,
      pending_ai_count: values.filter((item) => item.ai_status === "AI_PENDING").length,
      recommend_contact_count: values.filter((item) => item.decision === "RECOMMEND_CONTACT").length,
      needs_review_count: values.filter((item) => item.decision === "NEEDS_REVIEW").length,
      clear_mismatch_count: values.filter((item) => item.decision === "CLEAR_MISMATCH").length,
      ai_failed_count: values.filter((item) => item.ai_status === "AI_FAILED").length,
      skipped_completed_count: values.filter((item) => item.reused_cached_result === true).length,
    };
  }

  function resultForKeywordMiss(plan) {
    return {
      session_candidate_id: plan.session_candidate_id,
      local_keyword_status: "KEYWORD_NOT_MATCHED",
      matched_keywords: [],
      ai_status: "NOT_SENT_TO_AI",
      decision: "",
      confidence: "",
      reason: "未命中目标关键词。",
      evidence: [],
      input_hash: plan.input_hash,
      reused_cached_result: false,
    };
  }

  function failResult(plan, reasonCode) {
    return {
      session_candidate_id: plan.session_candidate_id,
      local_keyword_status: plan.matched_keywords.length ? "KEYWORD_MATCHED" : "KEYWORD_NOT_MATCHED",
      matched_keywords: plan.matched_keywords,
      ai_status: "AI_FAILED",
      decision: "",
      confidence: "",
      reason: reasonCode,
      evidence: [],
      input_hash: plan.input_hash,
      reused_cached_result: false,
    };
  }

  function completedResult(plan, item) {
    return {
      session_candidate_id: plan.session_candidate_id,
      local_keyword_status: "KEYWORD_MATCHED",
      matched_keywords: plan.matched_keywords,
      ai_status: "AI_COMPLETED",
      decision: item.decision,
      confidence: item.confidence,
      reason: item.reason,
      evidence: item.evidence,
      input_hash: plan.input_hash,
      reused_cached_result: false,
    };
  }

  function copyCachedResult(cached) {
    return {
      ...cached,
      reused_cached_result: true,
    };
  }

  async function runKeywordAiPrescreen({ candidateList, settings, previousState, provider, now = nowIso } = {}) {
    const safeSettings = settings || {};
    const previous = normalizePreviousState(previousState);
    const boundary = providerBoundary(safeSettings, provider);
    const plans = buildCandidatePlan(candidateList || {}, safeSettings, boundary);
    const keywords = keywordsFromSettings(safeSettings);
    const results = {};
    const at = now();
    if (!plans.length) {
      return { ...emptyState("NO_CANDIDATES"), status: "FAILED", reason_code: "NO_CANDIDATES", updated_at: at, provider_status: boundary.configured ? "READY" : "AI_PROVIDER_NOT_CONFIGURED" };
    }
    if (!keywords.length) {
      plans.forEach((plan) => {
        results[plan.session_candidate_id] = {
          ...failResult(plan, "KEYWORDS_NOT_CONFIGURED"),
          local_keyword_status: "KEYWORDS_NOT_CONFIGURED",
          ai_status: "NOT_SENT_TO_AI",
        };
      });
      return {
        ...emptyState("KEYWORDS_NOT_CONFIGURED"),
        status: "FAILED",
        reason_code: "KEYWORDS_NOT_CONFIGURED",
        updated_at: at,
        provider_status: boundary.configured ? "READY" : "AI_PROVIDER_NOT_CONFIGURED",
        summary: summarize(results, plans.length),
        results,
      };
    }
    const matchedPlans = [];
    plans.forEach((plan) => {
      if (!plan.matched_keywords.length) {
        results[plan.session_candidate_id] = resultForKeywordMiss(plan);
        return;
      }
      const cached = previous.results && previous.results[plan.session_candidate_id];
      if (cached && cached.ai_status === "AI_COMPLETED" && cached.input_hash === plan.input_hash) {
        results[plan.session_candidate_id] = copyCachedResult(cached);
        return;
      }
      matchedPlans.push(plan);
    });
    if (!matchedPlans.length) {
      const summary = summarize(results, plans.length);
      return {
        ...emptyState(summary.keyword_matched_count ? "REUSED_CACHED_AI_RESULTS" : "NO_KEYWORD_MATCHES"),
        status: summary.keyword_matched_count ? "RESULT_READY" : "FAILED",
        reason_code: summary.keyword_matched_count ? "REUSED_CACHED_AI_RESULTS" : "NO_KEYWORD_MATCHES",
        updated_at: at,
        provider_status: boundary.configured ? "READY" : "AI_PROVIDER_NOT_CONFIGURED",
        summary,
        results,
      };
    }
    if (!boundary.configured || typeof boundary.prescreen !== "function") {
      matchedPlans.forEach((plan) => { results[plan.session_candidate_id] = failResult(plan, "AI_PROVIDER_NOT_CONFIGURED"); });
      return {
        ...emptyState("AI_PROVIDER_NOT_CONFIGURED"),
        status: "FAILED",
        reason_code: "AI_PROVIDER_NOT_CONFIGURED",
        updated_at: at,
        provider_status: "AI_PROVIDER_NOT_CONFIGURED",
        summary: summarize(results, plans.length),
        results,
      };
    }
    for (const batch of chunk(matchedPlans, MAX_BATCH_SIZE)) {
      const payload = {
        schema: INPUT_SCHEMA,
        job_requirements: jobRequirements(safeSettings),
        prompt_version: PROMPT_VERSION,
        candidates: batch.map((plan) => plan.payload_candidate),
      };
      const payloadValidation = validatePayload(payload);
      if (!payloadValidation.ok) {
        batch.forEach((plan) => { results[plan.session_candidate_id] = failResult(plan, payloadValidation.error_code); });
        continue;
      }
      try {
        const rawResult = await withTimeout(boundary.prescreen(payload), PROVIDER_TIMEOUT_MS);
        const validation = validateProviderResult(rawResult, payload);
        if (!validation.ok) {
          batch.forEach((plan) => { results[plan.session_candidate_id] = failResult(plan, validation.error_code); });
          continue;
        }
        const byId = new Map(validation.results.map((item) => [item.session_candidate_id, item]));
        batch.forEach((plan) => {
          results[plan.session_candidate_id] = completedResult(plan, byId.get(plan.session_candidate_id));
        });
      } catch (error) {
        const code = error && error.message === "AI_PROVIDER_TIMEOUT" ? "AI_PROVIDER_TIMEOUT" : "AI_PROVIDER_ERROR";
        batch.forEach((plan) => { results[plan.session_candidate_id] = failResult(plan, code); });
      }
    }
    const summary = summarize(results, plans.length);
    let reasonCode = "OK";
    let status = "RESULT_READY";
    if (summary.ai_failed_count > 0 && summary.recommend_contact_count + summary.needs_review_count + summary.clear_mismatch_count === 0) {
      status = "FAILED";
      reasonCode = "AI_PRESCREEN_FAILED";
    } else if (summary.ai_failed_count > 0) {
      status = "PARTIAL_FAILED";
      reasonCode = "AI_PRESCREEN_PARTIAL_FAILED";
    }
    return {
      ...emptyState(reasonCode),
      status,
      reason_code: reasonCode,
      updated_at: at,
      provider_status: "READY",
      summary,
      results,
    };
  }

  function makeFakeProvider(options = {}) {
    const calls = [];
    const decision = DECISIONS.has(options.decision) ? options.decision : "RECOMMEND_CONTACT";
    const confidence = CONFIDENCE.has(options.confidence) ? options.confidence : "HIGH";
    return {
      configured: true,
      provider_id: normalizeText(options.provider_id || "fake-ai-provider", 80),
      calls,
      async prescreen(payload) {
        calls.push(payload);
        if (options.throw_error) throw new Error(options.throw_error);
        if (Object.prototype.hasOwnProperty.call(options, "response")) return options.response;
        return {
          schema: RESULT_SCHEMA,
          candidates: payload.candidates.map((candidate) => ({
            session_candidate_id: candidate.session_candidate_id,
            decision,
            confidence,
            reason: "命中目标关键词，建议人工继续核对。",
            evidence: candidate.matched_keywords.slice(0, 3),
          })),
        };
      },
    };
  }

  return {
    INPUT_SCHEMA,
    RESULT_SCHEMA,
    STATE_SCHEMA,
    PROMPT_VERSION,
    MAX_BATCH_SIZE,
    parseKeywords,
    emptyState,
    runKeywordAiPrescreen,
    validatePayload,
    validateProviderResult,
    makeFakeProvider,
    _test: {
      profileToPayloadCandidate,
      keywordMatches,
      stableHash,
      providerBoundary,
    },
  };
});
