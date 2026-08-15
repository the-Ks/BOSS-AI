(function initRenderSourceProbeMain(root, factory) {
  const exported = factory(root);
  if (typeof module === "object" && module.exports) module.exports = exported;
  root.BossRenderSourceProbeMain = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, (root) => {
  const NAMESPACE = "boss_render_source_probe";
  const SCHEMA_VERSION = "render_source_probe.v1";
  const MAIN_SOURCE = "boss_render_source_probe_main";
  const BRIDGE_SOURCE = "boss_render_source_probe_bridge";
  const MAX_RESPONSE_TEXT_BYTES = 256 * 1024;
  const MAX_CANVAS_TEXT_LENGTH = 160;
  const MAX_CANVAS_TOTAL_CHARS = 20000;
  const MAX_COUNTER = 1000000;
  const STRUCTURED_CATEGORIES = Object.freeze([
    "IDENTITY_LIKE",
    "WORK_EXPERIENCE_LIKE",
    "PROJECT_EXPERIENCE_LIKE",
    "EDUCATION_LIKE",
    "JOB_EXPECTATION_LIKE",
    "DESCRIPTION_LIKE",
  ]);
  const SECTION_HEADINGS = Object.freeze([
    "BASIC_INFO",
    "JOB_EXPECTATION",
    "PERSONAL_DESCRIPTION",
    "WORK_EXPERIENCE",
    "PROJECT_EXPERIENCE",
    "EDUCATION_EXPERIENCE",
  ]);
  const WRAPPED_MARK = "__boss_render_source_probe_wrapped__";

  const state = {
    active: false,
    session_id: "",
    nonce: "",
    hook_errors: [],
    summary: emptySummary(),
    originals: {},
    totalCanvasChars: 0,
  };

  function finiteCount(value) {
    const number = Number(value || 0);
    if (!Number.isFinite(number) || number < 0) return 0;
    return Math.min(MAX_COUNTER, Math.floor(number));
  }

  function emptyCategoryMap(keys) {
    return keys.reduce((memo, key) => {
      memo[key] = 0;
      return memo;
    }, {});
  }

  function emptySummary() {
    return {
      schema_version: SCHEMA_VERSION,
      same_origin_response_count: 0,
      fetch_response_count: 0,
      xhr_response_count: 0,
      json_parse_success_count: 0,
      json_parse_failure_count: 0,
      oversize_skipped_count: 0,
      non_json_skipped_count: 0,
      candidate_structure_match_count: 0,
      semantic_category_hits: emptyCategoryMap(STRUCTURED_CATEGORIES),
      highest_anonymous_structure_score: 0,
      canvas_2d_text_call_count: 0,
      fill_text_call_count: 0,
      stroke_text_call_count: 0,
      total_text_character_count_bucket: "0",
      chinese_text_call_count: 0,
      fixed_section_heading_hits: emptyCategoryMap(SECTION_HEADINGS),
      offscreen_canvas_detected: false,
      fetch_hook_failed: false,
      xhr_hook_failed: false,
      canvas_hook_failed: false,
      text_exported: false,
      url_exported: false,
      header_exported: false,
      body_exported: false,
      storage_written: false,
    };
  }

  function bump(key, amount = 1) {
    state.summary[key] = finiteCount(Number(state.summary[key] || 0) + amount);
  }

  function bumpMap(mapName, key, amount = 1) {
    if (!state.summary[mapName] || !Object.prototype.hasOwnProperty.call(state.summary[mapName], key)) return;
    state.summary[mapName][key] = finiteCount(Number(state.summary[mapName][key] || 0) + amount);
  }

  function safePostUpdate(reasonCode = "") {
    if (!state.active || !state.session_id || !state.nonce || !root || typeof root.postMessage !== "function") return;
    const payload = {
      namespace: NAMESPACE,
      schema_version: SCHEMA_VERSION,
      source: MAIN_SOURCE,
      type: "RENDER_SOURCE_PROBE_UPDATE",
      session_id: state.session_id,
      nonce: state.nonce,
      payload: publicSummary(reasonCode),
    };
    try {
      root.postMessage(payload, root.location && root.location.origin ? root.location.origin : "*");
    } catch (_error) {
      // Deliberately silent: probe telemetry must never affect the page.
    }
  }

  function publicSummary(reasonCode = "") {
    return {
      ...state.summary,
      reason_code: reasonCode || "",
      semantic_category_hits: { ...state.summary.semantic_category_hits },
      fixed_section_heading_hits: { ...state.summary.fixed_section_heading_hits },
    };
  }

  function allowedZhipinUrl(value) {
    try {
      const url = new URL(value || "", root.location && root.location.href ? root.location.href : undefined);
      const host = String(url.hostname || "");
      return url.protocol === "https:"
        && (host === "zhipin.com" || host.endsWith(".zhipin.com"))
        && root.location
        && url.origin === root.location.origin;
    } catch (_error) {
      return false;
    }
  }

  function fetchUrl(input) {
    if (typeof input === "string") return input;
    if (input && typeof input.url === "string") return input.url;
    return "";
  }

  function responseHeader(response, name) {
    try {
      return response && response.headers && typeof response.headers.get === "function"
        ? String(response.headers.get(name) || "")
        : "";
    } catch (_error) {
      return "";
    }
  }

  function looksJsonLike(contentType, text) {
    const type = String(contentType || "").toLowerCase();
    if (type.includes("json")) return true;
    const trimmed = String(text || "").trim();
    return (trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"));
  }

  function isBase64Like(text) {
    const value = String(text || "").trim();
    return value.length > 80 && /^[A-Za-z0-9+/=\s]+$/.test(value);
  }

  function categoryFromToken(token) {
    const text = String(token || "").toLowerCase();
    if (/姓名|名字|name|avatar|title|年龄|age|学历|degree/.test(text)) return "IDENTITY_LIKE";
    if (/工作经历|工作经验|work|career|company|职位|position|role|tenure|任职/.test(text)) return "WORK_EXPERIENCE_LIKE";
    if (/项目经历|项目经验|project/.test(text)) return "PROJECT_EXPERIENCE_LIKE";
    if (/教育经历|教育背景|education|school|university|college|major|学历/.test(text)) return "EDUCATION_LIKE";
    if (/求职期望|期望|意向|expect|intention|salary|薪资|城市|city|industry|岗位/.test(text)) return "JOB_EXPECTATION_LIKE";
    if (/个人优势|个人描述|自我|描述|description|summary|advantage|content|intro/.test(text)) return "DESCRIPTION_LIKE";
    return "";
  }

  function exclusionToken(token) {
    return /nav|menu|unread|advert|ad_|track|trace|config|setting|banner|toast|notice|captcha|login|csrf|cookie|token|authorization|埋点|广告|导航|菜单|未读|配置/.test(String(token || "").toLowerCase());
  }

  function analyzeJsonShape(value) {
    const categories = new Set();
    let objectCount = 0;
    let arrayCount = 0;
    let primitiveCount = 0;
    let exclusionCount = 0;
    const stack = [{ value, depth: 0 }];
    while (stack.length) {
      const current = stack.pop();
      if (!current || current.depth > 8) continue;
      const item = current.value;
      if (Array.isArray(item)) {
        arrayCount += 1;
        item.slice(0, 80).forEach((child) => stack.push({ value: child, depth: current.depth + 1 }));
        continue;
      }
      if (item && typeof item === "object") {
        objectCount += 1;
        Object.keys(item).slice(0, 120).forEach((key) => {
          const category = categoryFromToken(key);
          if (category) categories.add(category);
          if (exclusionToken(key)) exclusionCount += 1;
          stack.push({ value: item[key], depth: current.depth + 1 });
        });
        continue;
      }
      primitiveCount += 1;
      if (typeof item === "string") {
        const category = categoryFromToken(item.slice(0, 40));
        if (category) categories.add(category);
        if (exclusionToken(item.slice(0, 80))) exclusionCount += 1;
      }
    }
    const hasExperienceCategory = categories.has("WORK_EXPERIENCE_LIKE")
      || categories.has("PROJECT_EXPERIENCE_LIKE")
      || categories.has("EDUCATION_LIKE")
      || categories.has("JOB_EXPECTATION_LIKE")
      || categories.has("DESCRIPTION_LIKE");
    const score = Math.min(100, (categories.size * 18) + Math.min(20, objectCount + arrayCount) + (hasExperienceCategory ? 18 : 0));
    const candidateLike = objectCount + arrayCount >= 2
      && categories.size > 2
      && hasExperienceCategory
      && exclusionCount <= Math.max(2, categories.size);
    return { categories, score, candidateLike, objectCount, arrayCount, primitiveCount };
  }

  function recordStructuredText(text, sourceType) {
    const body = String(text || "");
    if (!body.trim()) {
      bump("non_json_skipped_count");
      return;
    }
    if (body.length > MAX_RESPONSE_TEXT_BYTES || isBase64Like(body)) {
      bump("oversize_skipped_count");
      safePostUpdate("PROBE_RESPONSE_LIMIT_REACHED");
      return;
    }
    if (!looksJsonLike("", body)) {
      bump("non_json_skipped_count");
      return;
    }
    let parsed = null;
    try {
      parsed = JSON.parse(body);
      bump("json_parse_success_count");
    } catch (_error) {
      bump("json_parse_failure_count");
      safePostUpdate();
      return;
    }
    const shape = analyzeJsonShape(parsed);
    parsed = null;
    shape.categories.forEach((category) => bumpMap("semantic_category_hits", category));
    state.summary.highest_anonymous_structure_score = Math.max(
      finiteCount(state.summary.highest_anonymous_structure_score),
      finiteCount(shape.score),
    );
    if (shape.candidateLike) bump("candidate_structure_match_count");
    if (sourceType === "fetch") bump("fetch_response_count");
    if (sourceType === "xhr") bump("xhr_response_count");
    safePostUpdate();
  }

  async function inspectFetchResponse(response) {
    if (!state.active || !response || typeof response.clone !== "function") return;
    const responseUrl = typeof response.url === "string" ? response.url : "";
    if (!allowedZhipinUrl(responseUrl)) return;
    bump("same_origin_response_count");
    const length = Number(responseHeader(response, "content-length") || 0);
    if (Number.isFinite(length) && length > MAX_RESPONSE_TEXT_BYTES) {
      bump("oversize_skipped_count");
      safePostUpdate("PROBE_RESPONSE_LIMIT_REACHED");
      return;
    }
    const contentType = responseHeader(response, "content-type");
    if (contentType && !contentType.toLowerCase().includes("json") && !contentType.toLowerCase().includes("text")) {
      bump("non_json_skipped_count");
      safePostUpdate();
      return;
    }
    try {
      const text = await response.clone().text();
      if (!looksJsonLike(contentType, text)) {
        bump("non_json_skipped_count");
        safePostUpdate();
        return;
      }
      recordStructuredText(text, "fetch");
    } catch (_error) {
      bump("json_parse_failure_count");
      safePostUpdate();
    }
  }

  function inspectXhrInstance(xhr) {
    if (!state.active || !xhr) return;
    const meta = xhr.__bossRenderSourceProbeMeta || {};
    if (meta.same_origin_allowed !== true) return;
    const responseType = String(xhr.responseType || "");
    if (!["", "text", "json"].includes(responseType)) {
      bump("non_json_skipped_count");
      safePostUpdate();
      return;
    }
    bump("same_origin_response_count");
    try {
      if (responseType === "json" && xhr.response && typeof xhr.response === "object") {
        bump("json_parse_success_count");
        const shape = analyzeJsonShape(xhr.response);
        shape.categories.forEach((category) => bumpMap("semantic_category_hits", category));
        state.summary.highest_anonymous_structure_score = Math.max(
          finiteCount(state.summary.highest_anonymous_structure_score),
          finiteCount(shape.score),
        );
        if (shape.candidateLike) bump("candidate_structure_match_count");
        bump("xhr_response_count");
        safePostUpdate();
        return;
      }
      recordStructuredText(String(xhr.responseText || ""), "xhr");
    } catch (_error) {
      bump("json_parse_failure_count");
      safePostUpdate();
    } finally {
      try {
        delete xhr.__bossRenderSourceProbeMeta;
      } catch (_error) {
        xhr.__bossRenderSourceProbeMeta = null;
      }
    }
  }

  function headingEnum(text) {
    const value = String(text || "").replace(/\s+/g, "");
    if (/基本信息|个人信息/.test(value)) return "BASIC_INFO";
    if (/求职期望|求职意向|期望职位/.test(value)) return "JOB_EXPECTATION";
    if (/个人优势|个人描述|自我评价|自我描述/.test(value)) return "PERSONAL_DESCRIPTION";
    if (/工作经历|工作经验/.test(value)) return "WORK_EXPERIENCE";
    if (/项目经历|项目经验/.test(value)) return "PROJECT_EXPERIENCE";
    if (/教育经历|教育背景/.test(value)) return "EDUCATION_EXPERIENCE";
    return "";
  }

  function charBucket(count) {
    const value = finiteCount(count);
    if (value <= 0) return "0";
    if (value <= 20) return "1_20";
    if (value <= 80) return "21_80";
    if (value <= 300) return "81_300";
    return "300_PLUS";
  }

  function recordCanvasText(kind, args) {
    if (!state.active) return;
    const text = typeof args[0] === "string" || typeof args[0] === "number" ? String(args[0]) : "";
    if (!text || text.length > MAX_CANVAS_TEXT_LENGTH || state.totalCanvasChars > MAX_CANVAS_TOTAL_CHARS) return;
    state.totalCanvasChars += text.length;
    bump("canvas_2d_text_call_count");
    if (kind === "fill") bump("fill_text_call_count");
    if (kind === "stroke") bump("stroke_text_call_count");
    if (/[\u4e00-\u9fff]/.test(text)) bump("chinese_text_call_count");
    const heading = headingEnum(text);
    if (heading) bumpMap("fixed_section_heading_hits", heading);
    state.summary.total_text_character_count_bucket = charBucket(state.totalCanvasChars);
    safePostUpdate();
  }

  function markWrapper(fn) {
    try {
      Object.defineProperty(fn, WRAPPED_MARK, { value: true, enumerable: false });
    } catch (_error) {
      fn[WRAPPED_MARK] = true;
    }
    return fn;
  }

  function installFetchHook() {
    if (!root || typeof root.fetch !== "function" || root.fetch[WRAPPED_MARK]) return;
    const originalFetch = root.fetch;
    const wrapped = markWrapper(function bossRenderSourceProbeFetchWrapper(...args) {
      let result;
      try {
        result = originalFetch.apply(this, args);
      } catch (error) {
        throw error;
      }
      if (state.active && allowedZhipinUrl(fetchUrl(args[0]))) {
        Promise.resolve(result).then(inspectFetchResponse, () => {});
      }
      return result;
    });
    state.originals.fetch = originalFetch;
    root.fetch = wrapped;
  }

  function installXhrHook() {
    const proto = root && root.XMLHttpRequest && root.XMLHttpRequest.prototype;
    if (!proto || typeof proto.open !== "function" || typeof proto.send !== "function" || proto.open[WRAPPED_MARK]) return;
    const originalOpen = proto.open;
    const originalSend = proto.send;
    proto.open = markWrapper(function bossRenderSourceProbeXhrOpenWrapper(method, url, ...rest) {
      if (state.active) {
        this.__bossRenderSourceProbeMeta = { same_origin_allowed: allowedZhipinUrl(url), listener_attached: false };
      } else {
        try {
          delete this.__bossRenderSourceProbeMeta;
        } catch (_error) {
          this.__bossRenderSourceProbeMeta = null;
        }
      }
      return originalOpen.call(this, method, url, ...rest);
    });
    proto.send = markWrapper(function bossRenderSourceProbeXhrSendWrapper(...args) {
      if (state.active && this && this.__bossRenderSourceProbeMeta && !this.__bossRenderSourceProbeMeta.listener_attached && typeof this.addEventListener === "function") {
        this.__bossRenderSourceProbeMeta.listener_attached = true;
        this.addEventListener("loadend", () => inspectXhrInstance(this), { once: true });
      }
      return originalSend.apply(this, args);
    });
    state.originals.xhrOpen = originalOpen;
    state.originals.xhrSend = originalSend;
  }

  function installCanvasHookForPrototype(proto, offscreen) {
    if (!proto) return;
    ["fillText", "strokeText"].forEach((name) => {
      if (typeof proto[name] !== "function" || proto[name][WRAPPED_MARK]) return;
      const original = proto[name];
      const kind = name === "fillText" ? "fill" : "stroke";
      proto[name] = markWrapper(function bossRenderSourceProbeCanvasTextWrapper(...args) {
        try {
          recordCanvasText(kind, args);
        } catch (_error) {
          state.summary.canvas_hook_failed = true;
        }
        return original.apply(this, args);
      });
    });
    if (offscreen) state.summary.offscreen_canvas_detected = true;
  }

  function installCanvasHooks() {
    installCanvasHookForPrototype(root && root.CanvasRenderingContext2D && root.CanvasRenderingContext2D.prototype, false);
    installCanvasHookForPrototype(root && root.OffscreenCanvasRenderingContext2D && root.OffscreenCanvasRenderingContext2D.prototype, true);
  }

  function installHooks() {
    try {
      installFetchHook();
    } catch (_error) {
      state.summary.fetch_hook_failed = true;
      state.hook_errors.push("PROBE_FETCH_HOOK_FAILED");
    }
    try {
      installXhrHook();
    } catch (_error) {
      state.summary.xhr_hook_failed = true;
      state.hook_errors.push("PROBE_XHR_HOOK_FAILED");
    }
    try {
      installCanvasHooks();
    } catch (_error) {
      state.summary.canvas_hook_failed = true;
      state.hook_errors.push("PROBE_CANVAS_HOOK_FAILED");
    }
  }

  function arm(command) {
    if (state.active) {
      safePostUpdate("PROBE_ALREADY_ACTIVE");
      return;
    }
    state.active = true;
    state.session_id = String(command.session_id || "");
    state.nonce = String(command.nonce || "");
    state.summary = emptySummary();
    state.totalCanvasChars = 0;
    state.hook_errors = [];
    safePostUpdate(state.hook_errors[0] || "");
  }

  function finalize(command) {
    if (command.session_id !== state.session_id || command.nonce !== state.nonce) {
      safePostUpdate("PROBE_SESSION_MISMATCH");
      return;
    }
    safePostUpdate();
    state.active = false;
  }

  function clear(command) {
    if (command.session_id && (command.session_id !== state.session_id || command.nonce !== state.nonce)) {
      safePostUpdate("PROBE_SESSION_MISMATCH");
      return;
    }
    state.active = false;
    state.session_id = "";
    state.nonce = "";
    state.summary = emptySummary();
    state.totalCanvasChars = 0;
  }

  function handleBridgeMessage(event) {
    const data = event && event.data;
    if (!data || typeof data !== "object" || data.namespace !== NAMESPACE || data.schema_version !== SCHEMA_VERSION) return;
    if (!event || event.source !== root) return;
    if (data.source !== BRIDGE_SOURCE || data.direction !== "bridge_to_main") return;
    const command = data.command;
    if (command === "ARM_RENDER_SOURCE_PROBE") arm(data);
    if (command === "FINALIZE_RENDER_SOURCE_PROBE") finalize(data);
    if (command === "CLEAR_RENDER_SOURCE_PROBE") clear(data);
  }

  installHooks();
  if (root && typeof root.addEventListener === "function") root.addEventListener("message", handleBridgeMessage, false);

  return {
    NAMESPACE,
    SCHEMA_VERSION,
    MAIN_SOURCE,
    BRIDGE_SOURCE,
    _state: state,
    _test: {
      emptySummary,
      analyzeJsonShape,
      headingEnum,
      allowedZhipinUrl,
      recordStructuredText,
      recordCanvasText,
      publicSummary,
      handleBridgeMessage,
    },
  };
});
