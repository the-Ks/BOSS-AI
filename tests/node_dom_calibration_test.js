const assert = require("assert");
const fs = require("fs");
const path = require("path");

const calibration = require("../browser_extension/dom_calibration.js");
const evidence = require("../browser_extension/calibration_evidence.js");
const protocol = require("../browser_extension/screening_protocol.js");

class FakeElement {
  constructor(tagName, options = {}) {
    this.tagName = String(tagName || "div").toUpperCase();
    this.parentElement = null;
    this.ownerDocument = null;
    this.children = [];
    this._text = String(options.text || "");
    this._rect = options.rect || { width: 100, height: 20 };
    this._style = options.style || {};
    this.disabled = options.disabled === true;
    const attrs = { ...(options.attrs || {}) };
    if (options.className) attrs.class = options.className;
    this.attributes = Object.entries(attrs).map(([name, value]) => ({ name, value: String(value) }));
    this.classList = String(options.className || attrs.class || "").split(/\s+/).filter(Boolean);
    (options.children || []).filter(Boolean).forEach((child) => this.appendChild(child));
  }

  appendChild(child) {
    child.parentElement = this;
    this.children.push(child);
    child.setOwnerDocument(this.ownerDocument);
    return child;
  }

  setOwnerDocument(documentRef) {
    this.ownerDocument = documentRef;
    this.children.forEach((child) => child.setOwnerDocument(documentRef));
  }

  get textContent() {
    return [this._text, ...this.children.map((child) => child.textContent)].filter(Boolean).join(" ");
  }

  getAttribute(name) {
    const found = this.attributes.find((attribute) => attribute.name === name);
    return found ? found.value : null;
  }

  getBoundingClientRect() {
    return this._rect;
  }

  contains(other) {
    if (other === this) return true;
    return this.children.some((child) => child.contains(other));
  }

  querySelectorAll(selector) {
    const selectors = String(selector || "").split(",").map((item) => item.trim()).filter(Boolean);
    const result = [];
    const visit = (element) => {
      element.children.forEach((child) => {
        if (selectors.some((candidate) => matchesSelector(child, candidate))) result.push(child);
        visit(child);
      });
    };
    visit(this);
    return result;
  }
}

class FakeDocument extends FakeElement {
  constructor(children, title = "Anonymous BOSS Fixture") {
    super("#document", { children });
    this.title = title;
    this.setOwnerDocument(this);
  }
}

function matchesSelector(element, selector) {
  if (selector === "*") return true;
  const roleMatch = selector.match(/^([a-z0-9_-]+)?\[role=(['"])([^'"]+)\2\]$/i);
  if (roleMatch) {
    return (!roleMatch[1] || element.tagName.toLowerCase() === roleMatch[1].toLowerCase())
      && element.getAttribute("role") === roleMatch[3];
  }
  const attrMatch = selector.match(/^([a-z0-9_-]+)?\[([a-z0-9_-]+)\]$/i);
  if (attrMatch) {
    return (!attrMatch[1] || element.tagName.toLowerCase() === attrMatch[1].toLowerCase())
      && element.getAttribute(attrMatch[2]) !== null;
  }
  const tagAndClasses = selector.match(/^([a-z0-9_-]+)((?:\.[a-z0-9_-]+)*)$/i);
  if (tagAndClasses) {
    const tagMatches = !tagAndClasses[1] || element.tagName.toLowerCase() === tagAndClasses[1].toLowerCase();
    const classes = tagAndClasses[2].split(".").filter(Boolean);
    return tagMatches && classes.every((className) => element.classList.includes(className));
  }
  return element.tagName.toLowerCase() === selector.toLowerCase();
}

function fakeWindow(href = "https://www.zhipin.com/web/chat/recommend") {
  return {
    location: { href },
    getComputedStyle(element) {
      return {
        display: element._style.display || "block",
        visibility: element._style.visibility || "visible",
        opacity: element._style.opacity || "1",
      };
    },
  };
}

function makeCard(index, options = {}) {
  const hidden = options.hidden === true;
  const rect = hidden ? { width: 0, height: 0 } : { width: 300, height: 120 };
  const childRect = hidden ? { width: 0, height: 0 } : { width: 120, height: 18 };
  const children = [
    new FakeElement("div", { className: "candidate-title", text: "后端工程师", rect: childRect }),
    new FakeElement("span", { className: "candidate-education", text: "本科", rect: childRect }),
    new FakeElement("span", { className: "candidate-experience", text: "3-5年", rect: childRect }),
    new FakeElement("span", { className: "candidate-salary", text: "15-25K", rect: childRect }),
  ];
  if (options.withButton !== false) {
    children.push(new FakeElement("button", {
      className: "greet-button",
      text: "打招呼",
      rect: childRect,
    }));
  }
  return new FakeElement("article", {
    className: options.className || "candidate-card",
    attrs: {
      "data-candidate-id": `anonymous-${index}`,
      ...(options.vueScoped ? { "data-v-anonymous": "fixture" } : {}),
    },
    rect,
    children,
  });
}

function makeList(cardCount = 15, options = {}) {
  return new FakeElement("section", {
    className: "candidate-list",
    children: Array.from({ length: cardCount }, (_, index) => makeCard(index, {
      withButton: options.withoutButtonIndex !== index,
      hidden: options.hidden === true,
      vueScoped: options.vueScoped === true,
    })),
  });
}

function makeDetail() {
  return new FakeElement("aside", {
    className: "candidate-detail",
    rect: { width: 360, height: 500 },
    children: [
      new FakeElement("h2", { className: "detail-title", text: "候选人详情", rect: { width: 160, height: 24 } }),
      new FakeElement("div", { className: "detail-education", text: "硕士", rect: { width: 100, height: 18 } }),
    ],
  });
}

function makeSnapshot(scene = "CURRENT_JOB_RECOMMENDED", pageKind = "candidate_list", cardCount = 15) {
  const selector = {
    selector_type: "class_combo",
    expression: "article.candidate-card",
    match_count: cardCount,
    global_match_count: cardCount,
    frame_match_count: cardCount,
    within_card_match_count: 1,
    frame_index: 0,
    tag: "article",
    stable_class_tokens: ["candidate-card"],
    allowed_attribute_names: ["data-candidate-id"],
    structure_relation: {
      parent_tag: "section",
      depth_bucket: "medium",
      sibling_same_tag_count: cardCount,
      relation_to_card: "inside_candidate_card",
    },
    unique: false,
    field_source: "candidate_card_boundary",
    stability_judgement: "ATTRIBUTE_NAME_OBSERVED_NOT_FROZEN",
    evidence: "anonymous fixture",
    contains_suspected_dynamic_value: false,
    confidence: "LOW",
    unknown_reason: "WAITING_FOR_ADDITIONAL_MANUAL_CALIBRATION_EXPORTS",
    frozen: false,
  };
  return {
    href: "https://www.zhipin.com/web/chat/recommend",
    title: "Anonymous BOSS Fixture",
    page_kind: pageKind,
    calibration_scene: scene,
    frames: [{ index: 0, same_origin: true, safely_accessible: true, kind: "top" }],
    cards: Array.from({ length: cardCount }, (_, index) => ({
      selector,
      frame_index: 0,
      greeting_control_count: index === cardCount - 1 ? 0 : 1,
      greeting_controls: index === cardCount - 1 ? [] : [{
        selector: {
          ...selector,
          expression: "button.greet-button",
          selector_type: "class_combo",
          tag: "button",
          field_source: "greeting_control",
          structure_relation: {
            ...selector.structure_relation,
            relation_to_card: "inside_candidate_card",
          },
          within_card_match_count: 1,
          global_match_count: cardCount - 1,
          match_count: cardCount - 1,
        },
        visible: true,
        disabled: false,
        frame_index: 0,
      }],
      fields: {},
    })),
    greeting_controls: [],
    rejected_containers: [],
    hidden_candidate_node_count: 0,
    page_scoped_greeting_control_count: cardCount,
    global_candidate_match_count: cardCount,
    frame_candidate_match_counts: { "0": cardCount },
    platform_id_attribute_name: "data-candidate-id",
    platform_id_value_format: "OPAQUE_TOKEN",
  };
}

async function main() {
  const scannerSource = fs.readFileSync(path.join(__dirname, "../browser_extension/dom_calibration.js"), "utf8");
  [".click(", ".focus(", ".blur(", ".submit(", ".scrollIntoView(", ".dispatchEvent(", "KeyboardEvent", "MouseEvent", "TouchEvent", ".innerHTML", ".innerText"].forEach((needle) => {
    assert(!scannerSource.includes(needle), `readonly scanner must not use ${needle}`);
  });
  assert(!/window\.open\s*\(/.test(scannerSource));
  assert(!/history\.(pushState|replaceState|go|back|forward)\s*\(/.test(scannerSource));

  calibration._test.resetSessionForTests("fixed-test-secret");
  const win = fakeWindow();
  const documentRef = new FakeDocument([makeList(15, { withoutButtonIndex: 14 })]);
  const report = await calibration.scanDomCalibration(documentRef, win, {
    calibration_scene: "CURRENT_JOB_RECOMMENDED",
    captured_at: "2026-08-08T00:00:00Z",
  });
  assert.equal(report.schema_version, "dom_calibration_report.v3");
  assert.equal(report.evidence_schema_version, "dom_calibration_evidence.v2");
  assert.equal(report.scanner_version, "m2a-readonly-scanner-v3");
  assert.equal(report.page_kind, "candidate_list");
  assert.equal(report.visible_candidate_card_count, 15);
  assert.equal(report.candidate_card_count, 15);
  assert.equal(report.manual_calibration.scene_match, true);
  assert.equal(report.greeting_control_evidence.per_card_counts.filter((item) => item.greeting_control_count === 1).length, 14);
  assert.equal(report.greeting_control_evidence.per_card_counts.filter((item) => item.greeting_control_count === 0).length, 1);
  assert.equal(report.greeting_control_evidence.generic_anchor_rejected, false);
  assert.equal(report.candidate_card_evidence.selector_observations.length, 1);
  assert.equal(report.candidate_card_evidence.rejected_container_summary.contains_multiple_greeting_controls >= 1, true);
  assert.equal(report.real_selector_frozen, false);
  assert.equal(report.privacy_validation_result.ok, true);

  const menuAndPage = new FakeDocument([
    new FakeElement("nav", { className: "menu-geeksearch", children: [new FakeElement("a", { text: "菜单" })] }),
    new FakeElement("main", { className: "page-container", children: [makeList(15)] }),
  ]);
  const menuReport = await calibration.scanDomCalibration(menuAndPage, win, {
    calibration_scene: "CURRENT_JOB_RECOMMENDED",
  });
  assert.equal(menuReport.visible_candidate_card_count, 15);
  assert(menuReport.candidate_card_evidence.rejected_containers.some((item) => item.reason_code === "navigation_or_menu"));
  assert(menuReport.candidate_card_evidence.rejected_containers.some((item) => item.reason_code === "page_container"));

  const hiddenListWithDetail = new FakeDocument([
    makeList(15, { hidden: true }),
    makeDetail(),
  ]);
  const detailReport = await calibration.scanDomCalibration(hiddenListWithDetail, win, {
    calibration_scene: "CANDIDATE_DETAIL",
  });
  assert.equal(detailReport.page_kind, "candidate_detail");
  assert.equal(detailReport.visible_candidate_card_count, 0);
  assert.equal(detailReport.manual_calibration.scene_match, true);

  const listWithDetail = new FakeDocument([makeList(15), makeDetail()]);
  const mixedReport = await calibration.scanDomCalibration(listWithDetail, win, {
    calibration_scene: "CANDIDATE_DETAIL",
  });
  assert.equal(mixedReport.page_kind, "candidate_list_with_detail");
  assert.equal(mixedReport.manual_calibration.scene_match, true);

  const pathCannotOverride = await calibration.scanDomCalibration(new FakeDocument([
    new FakeElement("div", { className: "loading-mask", rect: { width: 300, height: 80 } }),
  ]), win, {
    calibration_scene: "CURRENT_JOB_RECOMMENDED",
  });
  assert.equal(pathCannotOverride.page_kind, "unknown");
  assert.equal(pathCannotOverride.manual_calibration.scene_match, false);

  const vueOnly = await calibration.scanDomCalibration(new FakeDocument([
    new FakeElement("section", {
      className: "candidate-list",
      children: Array.from({ length: 3 }, (_, index) => new FakeElement("article", {
        className: "anonymous-item",
        attrs: { "data-v-anonymous": `scope-${index}` },
        rect: { width: 300, height: 100 },
        children: [new FakeElement("span", { className: "title", text: "后端工程师" })],
      })),
    }),
  ]), win, { calibration_scene: "CURRENT_JOB_RECOMMENDED" });
  assert(vueOnly.candidate_card_selector_candidates.every((item) => !String(item.expression).includes("data-v-")));
  assert.equal(vueOnly.real_selector_frozen, false);

  const first = await evidence.addReportToSampleSet(null, report);
  assert.equal(first.ok, true);
  assert.equal(first.duplicate, false);
  assert.equal(first.summary.independent_sample_count, 1);
  assert.deepEqual(first.summary.counted_manual_scenes, ["CURRENT_JOB_RECOMMENDED"]);
  assert.equal(first.summary.latest_scan_counted, true);

  const sameScene = await evidence.addReportToSampleSet(first.sample_set, {
    ...report,
    captured_at: "2026-08-08T00:00:01Z",
    sample_id: "different-sample-id",
  });
  assert.equal(sameScene.ok, true);
  assert.equal(sameScene.duplicate, true);
  assert.equal(sameScene.summary.independent_sample_count, 1);
  assert.equal(sameScene.summary.duplicate_sample_count, 1);

  const otherSceneReport = await calibration.scanDomCalibration(documentRef, win, {
    calibration_scene: "CURRENT_JOB_LATEST",
    captured_at: "2026-08-08T00:00:02Z",
  });
  const second = await evidence.addReportToSampleSet(first.sample_set, otherSceneReport);
  assert.equal(second.ok, true);
  assert.equal(second.duplicate, false);
  assert.equal(second.summary.independent_sample_count, 2);
  assert.deepEqual(second.summary.counted_manual_scenes.sort(), ["CURRENT_JOB_LATEST", "CURRENT_JOB_RECOMMENDED"]);

  const mismatchReport = await calibration.scanDomCalibration(documentRef, win, {
    calibration_scene: "CANDIDATE_DETAIL",
    captured_at: "2026-08-08T00:00:03Z",
  });
  const mismatch = await evidence.addReportToSampleSet(second.sample_set, mismatchReport);
  assert.equal(mismatch.ok, true);
  assert.equal(mismatch.duplicate, false);
  assert.equal(mismatch.sample.counts_for_current_evidence, false);
  assert.equal(mismatch.summary.independent_sample_count, 2);

  const legacyReport = {
    schema_version: "dom_calibration_report.v2",
    evidence_schema_version: "dom_calibration_evidence.v1",
    captured_at: "2026-08-08T00:00:04Z",
    page_origin: "https://www.zhipin.com",
    path_template: "/web/chat/recommend",
    page_kind: "candidate_list",
    candidate_card_count: 2,
    candidate_card_selector_candidates: [{ expression: "dl.menu-geeksearch", match_count: 1, frozen: false }],
    greeting_control: { selector_candidates: [{ expression: "a", match_count: 21, frozen: false }], count: 1 },
    evidence_collection_ready: true,
    real_selector_frozen: false,
    calibration_evidence_obtained: false,
    privacy_validation_result: { ok: true, blocked_categories: [] },
  };
  const legacy = await evidence.addReportToSampleSet(mismatch.sample_set, legacyReport);
  assert.equal(legacy.ok, true);
  assert.equal(legacy.summary.independent_sample_count, 2);
  assert.equal(legacy.summary.legacy_sample_count, 1);
  assert.equal(legacy.summary.legacy_sample_warning, true);

  const fieldInvalid = await calibration.buildCalibrationReport({
    ...makeSnapshot("CURRENT_JOB_RECOMMENDED", "candidate_list", 2),
    cards: makeSnapshot("CURRENT_JOB_RECOMMENDED", "candidate_list", 2).cards.map((card) => ({
      ...card,
      fields: { education: "EDUCATION_ENUM" },
    })),
  }, { calibration_scene: "CURRENT_JOB_RECOMMENDED" });
  assert.equal(fieldInvalid.fields.education.found, false);
  assert.equal(fieldInvalid.fields.education.unknown_reason, "field_selector_matches_card_boundary");

  const strictRejected = evidence.validateCalibrationReportInput({
    ...legacyReport,
    unexpected: true,
  });
  assert.equal(strictRejected.ok, false);
  assert.equal(strictRejected.error_code, "CALIBRATION_REPORT_REJECTED");

  const request = protocol.buildScreeningRequest({
    job_key: "job-python-backend-001",
    screening_policy_version: "policy-v1",
    extension_candidate_id: "popup-row-1",
    platform_candidate_id: "raw-platform-id-001",
    visible_fields: {
      current_title: "Python Backend Engineer",
      raw_visible_fields: "must drop",
      age_or_age_range: "must drop",
      extension_candidate_id: "must drop",
    },
  });
  assert.equal(request.schema_version, "extension_screening_request.v1");
  assert.equal(request.visible_fields.current_title, "Python Backend Engineer");
  assert(!Object.prototype.hasOwnProperty.call(request.visible_fields, "raw_visible_fields"));
  assert(!Object.prototype.hasOwnProperty.call(request.visible_fields, "age_or_age_range"));
  assert(!Object.prototype.hasOwnProperty.call(request.visible_fields, "extension_candidate_id"));

  const blocked = protocol.normalizeScreeningResult({
    schema_version: "extension_screening_result.v1",
    request_id: "req-1",
    current_state: "ai_rejected",
    preview_allowed: true,
    fit_score: 100,
  });
  assert.equal(blocked.preview_allowed, false);

  const fixture = fs.readFileSync(path.join(__dirname, "fixtures/m2a_anonymous_candidate_list.html"), "utf8");
  assert(fixture.includes("data-candidate-id"));
  assert(!/1[3-9]\d{9}/.test(fixture));
  assert(!/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(fixture));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
