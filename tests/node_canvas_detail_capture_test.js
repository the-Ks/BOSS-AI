const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "../browser_extension");

class FakeElement {
  constructor(tagName, options = {}) {
    this.tagName = String(tagName || "div").toUpperCase();
    this.parentElement = null;
    this.children = [];
    this._rect = options.rect || { left: 0, top: 0, right: 616, bottom: 871, width: 616, height: 871 };
    this._style = options.style || {};
    this.style = this._style;
    this.scrollHeight = options.scrollHeight || this._rect.height;
    this.clientHeight = options.clientHeight || this._rect.height;
    this.width = options.width || 0;
    this.height = options.height || 0;
    this._attrs = { ...(options.attrs || {}) };
    (options.children || []).forEach((child) => this.appendChild(child));
    if (typeof options.toBlob === "function") this.toBlob = options.toBlob;
  }
  appendChild(child) { child.parentElement = this; this.children.push(child); return child; }
  contains(other) { return other === this || this.children.some((child) => child.contains(other)); }
  getAttribute(name) { return Object.prototype.hasOwnProperty.call(this._attrs, name) ? String(this._attrs[name]) : null; }
  getBoundingClientRect() { return this._rect; }
  querySelectorAll(selector) {
    const results = [];
    const visit = (node) => {
      node.children.forEach((child) => {
        if (selector === "canvas" && child.tagName === "CANVAS") results.push(child);
        visit(child);
      });
    };
    visit(this);
    return results;
  }
}

class FakeDocument extends FakeElement {
  constructor(children = []) {
    super("#document", { children });
    this.title = "Synthetic BOSS Canvas";
    this.readyState = "complete";
    this.body = children[0] || new FakeElement("body");
    this.documentElement = new FakeElement("html", { rect: { left: 0, top: 0, right: 800, bottom: 900, width: 800, height: 900 } });
  }
}

class FakeBlob {
  constructor(size = 4, type = "image/png") { this.size = size; this.type = type; }
}

class FakeFileReader {
  constructor(result = "data:image/png;base64,QUJDRA==", fail = false) {
    this.result = result;
    this.fail = fail;
  }
  readAsDataURL() {
    if (this.fail) {
      if (typeof this.onerror === "function") this.onerror(new Error("reader failed"));
      return;
    }
    if (typeof this.onload === "function") this.onload();
  }
}

function makeCanvasDoc(options = {}) {
  const toBlob = Object.prototype.hasOwnProperty.call(options, "toBlob") ? options.toBlob : ((callback) => callback(new FakeBlob(options.blobSize || 4, options.blobType || "image/png")));
  const canvas = new FakeElement("canvas", {
    attrs: { id: options.canvasId || "resume" },
    width: options.canvasWidth == null ? 616 : options.canvasWidth,
    height: options.canvasHeight == null ? 871 : options.canvasHeight,
    rect: options.canvasRect || { left: 100, top: 20, right: 716, bottom: 891, width: 616, height: 871 },
    style: options.canvasStyle || {},
    toBlob,
  });
  const wrapper = new FakeElement("div", {
    attrs: { id: options.wrapperId || "resume" },
    rect: options.wrapperRect || { left: 100, top: 20, right: 716, bottom: 2868, width: 616, height: 2848 },
    scrollHeight: options.wrapperScrollHeight || 2848,
    style: options.wrapperStyle || {},
    children: [canvas],
  });
  const bodyChildren = [wrapper].concat(options.extraChildren || []);
  return { document: new FakeDocument([new FakeElement("body", { children: bodyChildren })]), canvas, wrapper };
}

function loadContent(options = {}) {
  const fixture = options.fixture || makeCanvasDoc();
  const listeners = [];
  const context = vm.createContext({
    console,
    chrome: { runtime: { onMessage: { addListener(listener) { listeners.push(listener); } } } },
    document: fixture.document,
    location: { origin: "https://www.zhipin.com", hostname: "www.zhipin.com", protocol: "https:", href: "https://www.zhipin.com/web/chat/recommend" },
    window: null,
    self: null,
    top: null,
    innerWidth: 900,
    innerHeight: 900,
    devicePixelRatio: 1,
    TextEncoder,
    setTimeout: options.setTimeout || setTimeout,
    clearTimeout,
    FileReader: options.FileReader || FakeFileReader,
    getComputedStyle(element) {
      return {
        display: element && element._style.display ? element._style.display : "block",
        visibility: element && element._style.visibility ? element._style.visibility : "visible",
        opacity: element && element._style.opacity ? element._style.opacity : "1",
      };
    },
  });
  context.globalThis = context;
  context.window = context;
  context.self = context;
  context.top = context;
  ["message_protocol.js", "content.js"].forEach((file) => {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
  });
  return { context, fixture, listener: listeners[0] };
}

async function main() {
  let harness = loadContent();
  let resolved = harness.context.resolveVisibleCandidateResumeCanvas(harness.fixture.document, harness.context);
  assert.equal(resolved.ok, true);
  assert.equal(resolved.metadata.canvas_width, 616);
  assert.equal(resolved.metadata.container_content_height, 2848);

  harness = loadContent({ fixture: makeCanvasDoc({ canvasStyle: { display: "none" } }) });
  assert.equal(harness.context.resolveVisibleCandidateResumeCanvas(harness.fixture.document, harness.context).error_code, "RESUME_CANVAS_NOT_VISIBLE");

  harness = loadContent({ fixture: makeCanvasDoc({ canvasWidth: 0, canvasHeight: 0 }) });
  assert.equal(harness.context.resolveVisibleCandidateResumeCanvas(harness.fixture.document, harness.context).error_code, "RESUME_CANVAS_ZERO_SIZE");

  harness = loadContent({ fixture: makeCanvasDoc({ canvasRect: { left: 950, top: 20, right: 1566, bottom: 891, width: 616, height: 871 } }) });
  assert.equal(harness.context.resolveVisibleCandidateResumeCanvas(harness.fixture.document, harness.context).error_code, "RESUME_CANVAS_OUTSIDE_DETAIL_REGION");

  const second = makeCanvasDoc().wrapper;
  harness = loadContent({ fixture: makeCanvasDoc({ extraChildren: [second] }) });
  assert.equal(harness.context.resolveVisibleCandidateResumeCanvas(harness.fixture.document, harness.context).error_code, "RESUME_CANVAS_AMBIGUOUS");

  harness = loadContent({ fixture: makeCanvasDoc({ canvasId: "other" }) });
  assert.equal(harness.context.resolveVisibleCandidateResumeCanvas(harness.fixture.document, harness.context).error_code, "RESUME_CANVAS_NOT_FOUND");

  harness = loadContent();
  let capture = await harness.context.captureCurrentResumeCanvasFrame(harness.fixture.document, harness.context, { request_id: "req-ok" });
  assert.equal(capture.ok, true);
  assert.equal(capture.request_id, "req-ok");
  assert(capture.frame.data_url.startsWith("data:image/png;base64,"));

  const securityError = new Error("tainted");
  securityError.name = "SecurityError";
  harness = loadContent({ fixture: makeCanvasDoc({ toBlob: () => { throw securityError; } }) });
  capture = await harness.context.captureCurrentResumeCanvasFrame(harness.fixture.document, harness.context);
  assert.equal(capture.error_code, "CANVAS_ORIGIN_TAINTED");

  const stateError = new Error("transferred");
  stateError.name = "InvalidStateError";
  harness = loadContent({ fixture: makeCanvasDoc({ toBlob: () => { throw stateError; } }) });
  capture = await harness.context.captureCurrentResumeCanvasFrame(harness.fixture.document, harness.context);
  assert.equal(capture.error_code, "CANVAS_CONTROL_TRANSFERRED");

  harness = loadContent({ fixture: makeCanvasDoc({ toBlob: (callback) => callback(null) }) });
  capture = await harness.context.captureCurrentResumeCanvasFrame(harness.fixture.document, harness.context);
  assert.equal(capture.error_code, "CANVAS_BLOB_EMPTY");

  harness = loadContent({ fixture: makeCanvasDoc({ blobType: "image/jpeg" }) });
  capture = await harness.context.captureCurrentResumeCanvasFrame(harness.fixture.document, harness.context);
  assert.equal(capture.error_code, "CANVAS_MIME_INVALID");

  harness = loadContent({ fixture: makeCanvasDoc({ blobSize: 4 * 1024 * 1024 }) });
  capture = await harness.context.captureCurrentResumeCanvasFrame(harness.fixture.document, harness.context, { max_segment_bytes: 1024 });
  assert.equal(capture.error_code, "CANVAS_BLOB_TOO_LARGE");

  harness = loadContent({ FileReader: class BadReader extends FakeFileReader { constructor() { super("", true); } } });
  capture = await harness.context.captureCurrentResumeCanvasFrame(harness.fixture.document, harness.context);
  assert.equal(capture.error_code, "CANVAS_FILE_READER_FAILED");

  harness = loadContent({ FileReader: class HtmlReader extends FakeFileReader { constructor() { super("data:text/html;base64,PGgxPk5PPC9oMT4=", false); } } });
  capture = await harness.context.captureCurrentResumeCanvasFrame(harness.fixture.document, harness.context);
  assert.equal(capture.error_code, "CANVAS_DATA_URL_INVALID");

  harness = loadContent({ fixture: makeCanvasDoc({ toBlob: () => {} }) });
  capture = await harness.context.captureCurrentResumeCanvasFrame(harness.fixture.document, harness.context, { timeout_ms: 1 });
  assert.equal(capture.error_code, "CANVAS_CAPTURE_TIMEOUT");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
