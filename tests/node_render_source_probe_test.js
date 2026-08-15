const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "../browser_extension");

function readExtensionFile(name) {
  return fs.readFileSync(path.join(root, name), "utf8");
}

class FakeHeaders {
  constructor(values = {}) {
    this.values = Object.fromEntries(Object.entries(values).map(([key, value]) => [key.toLowerCase(), String(value)]));
  }
  get(name) {
    return this.values[String(name || "").toLowerCase()] || "";
  }
}

class FakeResponse {
  constructor(url, body, headers = {}) {
    this.url = url;
    this._body = body;
    this.headers = new FakeHeaders(headers);
  }
  clone() {
    return new FakeResponse(this.url, this._body, this.headers.values);
  }
  async text() {
    return this._body;
  }
}

function createMainProbeContext() {
  const listeners = {};
  const postedMessages = [];
  const fetchCalls = [];
  const canvasCalls = [];
  const xhrCalls = { open: 0, send: 0, listeners: 0 };
  const syntheticCandidateJson = JSON.stringify({
    geekName: "VALUE_MUST_NOT_LEAK",
    workExperienceList: [{ companyName: "VALUE_MUST_NOT_LEAK", positionName: "Backend" }],
    educationExperienceList: [{ schoolName: "VALUE_MUST_NOT_LEAK", degreeName: "本科" }],
    jobExpect: { expectPosition: "Backend", expectSalary: "20K" },
    personalDescription: "VALUE_MUST_NOT_LEAK",
  });
  class FakeXhr {
    constructor() {
      this.responseType = "";
      this.responseText = syntheticCandidateJson;
      this.response = null;
      this._listeners = {};
    }
    open(method, url, asyncFlag) {
      xhrCalls.open += 1;
      this._url = url;
      this._method = method;
      this._asyncFlag = asyncFlag;
      return "open-ok";
    }
    send(body) {
      xhrCalls.send += 1;
      this._body = body;
      if (typeof this._listeners.loadend === "function") this._listeners.loadend();
      return "send-ok";
    }
    addEventListener(type, listener) {
      xhrCalls.listeners += 1;
      this._listeners[type] = listener;
    }
  }
  class FakeCanvas2d {
    fillText(...args) {
      canvasCalls.push(["fillText", ...args]);
      return "fill-ok";
    }
    strokeText(...args) {
      canvasCalls.push(["strokeText", ...args]);
      return "stroke-ok";
    }
  }
  const context = vm.createContext({
    console: { log() { throw new Error("raw console logging is forbidden"); }, warn() {}, error() {} },
    URL,
    Promise,
    TextEncoder,
    setTimeout,
    clearTimeout,
    location: { origin: "https://www.zhipin.com", href: "https://www.zhipin.com/web/chat/recommend", hostname: "www.zhipin.com", protocol: "https:" },
    addEventListener(type, listener) { listeners[type] = listener; },
    postMessage(message) { postedMessages.push(message); },
    fetch(url, options) {
      fetchCalls.push({ url, options });
      if (String(url).includes("reject")) return Promise.reject(new Error("synthetic reject"));
      if (String(url).includes("plain")) return Promise.resolve(new FakeResponse(String(url), "plain text", { "content-type": "text/plain" }));
      if (String(url).includes("large")) return Promise.resolve(new FakeResponse(String(url), "x".repeat(300000), { "content-type": "application/json", "content-length": "300000" }));
      return Promise.resolve(new FakeResponse(String(url), syntheticCandidateJson, { "content-type": "application/json" }));
    },
    XMLHttpRequest: FakeXhr,
    CanvasRenderingContext2D: FakeCanvas2d,
  });
  context.globalThis = context;
  context.window = context;
  context.self = context;
  context.top = context;
  vm.runInContext(readExtensionFile("render_source_probe_main.js"), context, { filename: "render_source_probe_main.js" });
  return { context, listeners, postedMessages, fetchCalls, canvasCalls, xhrCalls };
}

function armMainProbe(harness, overrides = {}) {
  harness.context.__renderSourceProbeEvent = {
    namespace: "boss_render_source_probe",
    schema_version: "render_source_probe.v1",
    source: "boss_render_source_probe_bridge",
    direction: "bridge_to_main",
    command: "ARM_RENDER_SOURCE_PROBE",
    session_id: overrides.session_id || "rsp-test",
    nonce: overrides.nonce || "nonce-test",
  };
  vm.runInContext("BossRenderSourceProbeMain._test.handleBridgeMessage({ source: window, data: __renderSourceProbeEvent });", harness.context);
  delete harness.context.__renderSourceProbeEvent;
}

async function testMainWorldProbe() {
  const harness = createMainProbeContext();
  armMainProbe(harness);
  const response = await harness.context.fetch("https://www.zhipin.com/api/geek/detail?blocked=1", { method: "POST", body: "BODY_MUST_NOT_LEAK" });
  assert(response instanceof FakeResponse);
  assert.equal(harness.fetchCalls.length, 1, "original fetch must be called exactly once");
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(await response.text(), JSON.stringify({
    geekName: "VALUE_MUST_NOT_LEAK",
    workExperienceList: [{ companyName: "VALUE_MUST_NOT_LEAK", positionName: "Backend" }],
    educationExperienceList: [{ schoolName: "VALUE_MUST_NOT_LEAK", degreeName: "本科" }],
    jobExpect: { expectPosition: "Backend", expectSalary: "20K" },
    personalDescription: "VALUE_MUST_NOT_LEAK",
  }));
  await harness.context.fetch("https://www.zhipin.com/api/plain");
  await harness.context.fetch("https://www.zhipin.com/api/large");
  await new Promise((resolve) => setTimeout(resolve, 0));
  const xhr = new harness.context.XMLHttpRequest();
  assert.equal(xhr.open("GET", "https://www.zhipin.com/api/xhr", true), "open-ok");
  assert.equal(xhr.send("BODY_MUST_NOT_LEAK"), "send-ok");
  const canvas = new harness.context.CanvasRenderingContext2D();
  assert.equal(canvas.fillText("工作经历", 1, 2), "fill-ok");
  assert.equal(canvas.strokeText("项目经历", 3, 4), "stroke-ok");
  await new Promise((resolve) => setTimeout(resolve, 0));

  const serialized = JSON.stringify(harness.postedMessages);
  assert(serialized.includes("candidate_structure_match_count"));
  assert(serialized.includes("WORK_EXPERIENCE_LIKE"));
  assert(serialized.includes("CANVAS") || serialized.includes("canvas_2d_text_call_count"));
  for (const forbidden of ["VALUE_MUST_NOT_LEAK", "BODY_MUST_NOT_LEAK", "geekName", "companyName", "detail?blocked", "workExperienceList"]) {
    assert(!serialized.includes(forbidden), `MAIN probe message leaked ${forbidden}`);
  }
  assert.equal(harness.xhrCalls.open, 1);
  assert.equal(harness.xhrCalls.send, 1);
  assert.equal(harness.xhrCalls.listeners, 1);
  assert.equal(harness.canvasCalls.length, 2);
  vm.runInContext(readExtensionFile("render_source_probe_main.js"), harness.context, { filename: "render_source_probe_main.js" });
  assert.equal(harness.context.fetch.__boss_render_source_probe_wrapped__, true, "reinject must not double-wrap fetch");
}

async function testMainPreservesFetchReject() {
  const harness = createMainProbeContext();
  armMainProbe(harness);
  await assert.rejects(() => harness.context.fetch("https://www.zhipin.com/api/reject"), /synthetic reject/);
  assert.equal(harness.fetchCalls.length, 1);
}

async function testBridgeValidation() {
  const listeners = { window: null, runtime: null };
  const postedToMain = [];
  const sentToBackground = [];
  const context = vm.createContext({
    console,
    location: { origin: "https://www.zhipin.com", href: "https://www.zhipin.com/web/chat/recommend" },
    addEventListener(type, listener) { if (type === "message") listeners.window = listener; },
    postMessage(message) { postedToMain.push(message); },
    chrome: {
      runtime: {
        onMessage: { addListener(listener) { listeners.runtime = listener; } },
        sendMessage(message) { sentToBackground.push(message); },
      },
    },
  });
  context.globalThis = context;
  context.window = context;
  vm.runInContext(readExtensionFile("message_protocol.js"), context, { filename: "message_protocol.js" });
  vm.runInContext(readExtensionFile("render_source_probe_bridge.js"), context, { filename: "render_source_probe_bridge.js" });
  assert.equal(typeof listeners.runtime, "function");
  let armResponse = null;
  listeners.runtime(context.BossMessageProtocol.makeMessage("ARM_RENDER_SOURCE_PROBE", "background", {
    session_id: "rsp-bridge",
    nonce: "nonce-bridge",
  }), {}, (response) => { armResponse = response; });
  assert.equal(armResponse.ok, true);
  assert.equal(postedToMain[0].command, "ARM_RENDER_SOURCE_PROBE");

  const safeSummary = {
    schema_version: "render_source_probe.v1",
    same_origin_response_count: 1,
    fetch_response_count: 1,
    xhr_response_count: 0,
    json_parse_success_count: 1,
    json_parse_failure_count: 0,
    oversize_skipped_count: 0,
    non_json_skipped_count: 0,
    candidate_structure_match_count: 1,
    semantic_category_hits: {
      IDENTITY_LIKE: 1,
      WORK_EXPERIENCE_LIKE: 1,
      PROJECT_EXPERIENCE_LIKE: 0,
      EDUCATION_LIKE: 1,
      JOB_EXPECTATION_LIKE: 1,
      DESCRIPTION_LIKE: 0,
    },
    highest_anonymous_structure_score: 80,
    canvas_2d_text_call_count: 0,
    fill_text_call_count: 0,
    stroke_text_call_count: 0,
    total_text_character_count_bucket: "0",
    chinese_text_call_count: 0,
    fixed_section_heading_hits: {
      BASIC_INFO: 0,
      JOB_EXPECTATION: 0,
      PERSONAL_DESCRIPTION: 0,
      WORK_EXPERIENCE: 0,
      PROJECT_EXPERIENCE: 0,
      EDUCATION_EXPERIENCE: 0,
    },
    offscreen_canvas_detected: false,
    fetch_hook_failed: false,
    xhr_hook_failed: false,
    canvas_hook_failed: false,
    text_exported: false,
    url_exported: false,
    header_exported: false,
    body_exported: false,
    storage_written: false,
    reason_code: "",
  };
  context.__renderSourceProbeEvent = {
    namespace: "boss_render_source_probe",
    schema_version: "render_source_probe.v1",
    source: "boss_render_source_probe_main",
    type: "RENDER_SOURCE_PROBE_UPDATE",
    session_id: "rsp-bridge",
    nonce: "nonce-bridge",
    payload: safeSummary,
  };
  vm.runInContext("BossRenderSourceProbeBridge._test.handleWindowMessage({ source: window, data: __renderSourceProbeEvent });", context);
  assert.equal(sentToBackground.length, 1);
  assert.equal(sentToBackground[0].type, "RENDER_SOURCE_PROBE_UPDATE");
  assert.equal(sentToBackground[0].payload.summary.candidate_structure_match_count, 1);
  assert(!JSON.stringify(sentToBackground).includes("VALUE_MUST_NOT_LEAK"));

  context.__renderSourceProbeEvent = {
    namespace: "boss_render_source_probe",
    schema_version: "render_source_probe.v1",
    source: "boss_render_source_probe_main",
    type: "RENDER_SOURCE_PROBE_UPDATE",
    session_id: "rsp-bridge",
    nonce: "nonce-bridge",
    payload: { ...safeSummary, raw_text: "VALUE_MUST_NOT_LEAK" },
  };
  vm.runInContext("BossRenderSourceProbeBridge._test.handleWindowMessage({ source: window, data: __renderSourceProbeEvent });", context);
  assert.equal(sentToBackground.length, 2);
  assert.equal(sentToBackground[1].payload.error_code, "PROBE_BRIDGE_SCHEMA_INVALID");
  assert(!JSON.stringify(sentToBackground[1]).includes("VALUE_MUST_NOT_LEAK"));

  context.__renderSourceProbeEvent = {
    namespace: "boss_render_source_probe",
    schema_version: "render_source_probe.v1",
    source: "boss_render_source_probe_main",
    type: "RENDER_SOURCE_PROBE_UPDATE",
    session_id: "stale",
    nonce: "stale",
    payload: safeSummary,
  };
  vm.runInContext("BossRenderSourceProbeBridge._test.handleWindowMessage({ source: window, data: __renderSourceProbeEvent });", context);
  assert.equal(sentToBackground.length, 3);
  assert.equal(sentToBackground[2].payload.error_code, "PROBE_BRIDGE_SCHEMA_INVALID");
}

function testStaticSafety() {
  const mainSource = readExtensionFile("render_source_probe_main.js");
  const bridgeSource = readExtensionFile("render_source_probe_bridge.js");
  assert(!mainSource.includes("chrome."), "MAIN world probe must not call extension APIs");
  for (const forbidden of ["getImageData", "toDataURL", "measureText", "localStorage", "sessionStorage", "chrome.storage", "console.log", "innerText", "textContent", "querySelector"]) {
    assert(!mainSource.includes(forbidden), `MAIN source must not contain ${forbidden}`);
  }
  for (const forbidden of ["chrome.storage", "captureVisibleTab", "getImageData", "toDataURL", "measureText"]) {
    assert(!bridgeSource.includes(forbidden), `bridge source must not contain ${forbidden}`);
  }
}

async function main() {
  testStaticSafety();
  await testMainWorldProbe();
  await testMainPreservesFetchReject();
  await testBridgeValidation();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
