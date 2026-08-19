const assert = require("assert");
const path = require("path");
const reader = require(path.join(__dirname, "../browser_extension/list_card_reader.js"));

class FakeElement {
  constructor(tag, attrs = {}, children = [], text = "") {
    this.nodeType = 1;
    this.tagName = tag.toUpperCase();
    this.attrs = { ...attrs };
    this.children = children;
    this.parentElement = null;
    this.style = {};
    this.scrollIntoViewCalls = [];
    this._text = text;
    children.forEach((child) => { child.parentElement = this; });
  }
  getAttribute(name) { return this.attrs[name] || ""; }
  get className() { return this.attrs.class || ""; }
  get isConnected() { return this.attrs.connected !== false; }
  get id() { return this.attrs.id || ""; }
  get textContent() { return `${this._text || ""} ${this.children.map((child) => child.textContent).join(" ")}`.trim(); }
  contains(other) { return other === this || this.children.some((child) => child.contains(other)); }
  getBoundingClientRect() {
    if (this.attrs.rect) return this.attrs.rect;
    if (this.attrs.zeroRect) return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
    return { left: 0, top: 0, right: 420, bottom: 130, width: 420, height: 130 };
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  querySelectorAll(selector) {
    return selector.split(",").flatMap((part) => querySelectorChain(this, part.trim()));
  }
  scrollIntoView(options) { this.scrollIntoViewCalls.push(options); }
}

function descendants(root) {
  return [root].concat(root.children.flatMap(descendants));
}

function querySelectorChain(root, selector) {
  const tokens = parseSelector(selector);
  if (!tokens.length) return [];
  return descendants(root).filter((element) => matchesSelectorChain(element, tokens));
}

function parseSelector(selector) {
  const tokens = [];
  let combinator = "descendant";
  selector.replace(/>/g, " > ").split(/\s+/).filter(Boolean).forEach((part) => {
    if (part === ">") {
      combinator = "child";
      return;
    }
    tokens.push({ selector: part, combinator: tokens.length ? combinator : null });
    combinator = "descendant";
  });
  return tokens;
}

function matchesSelectorChain(element, tokens) {
  if (!matchesCompound(element, tokens[tokens.length - 1].selector)) return false;
  let cursor = element.parentElement;
  for (let index = tokens.length - 2; index >= 0; index -= 1) {
    if (tokens[index + 1].combinator === "child") {
      if (!cursor || !matchesCompound(cursor, tokens[index].selector)) return false;
      cursor = cursor.parentElement;
      continue;
    }
    while (cursor && !matchesCompound(cursor, tokens[index].selector)) cursor = cursor.parentElement;
    if (!cursor) return false;
    cursor = cursor.parentElement;
  }
  return true;
}

function matchesCompound(element, selector) {
  if (!element || !selector) return false;
  if (selector === "*") return true;
  const tag = element.tagName.toLowerCase();
  const idMatch = selector.match(/^#([a-z0-9_-]+)$/i);
  if (idMatch) return element.id === idMatch[1];
  const attrPresence = selector.match(/^\[([^=\]]+)\]$/);
  if (attrPresence) return !!element.getAttribute(attrPresence[1]);
  const attrMatch = selector.match(/^\[([^=]+)=['"]?([^'"]+)['"]?\]$/);
  if (attrMatch) return element.getAttribute(attrMatch[1]) === attrMatch[2];
  const tagMatch = selector.match(/^([a-z0-9]+)?((?:\.[a-z0-9_-]+)+)$/i);
  if (tagMatch) {
    if (tagMatch[1] && tag !== tagMatch[1].toLowerCase()) return false;
    const classes = new Set(String(element.className || "").split(/\s+/).filter(Boolean));
    return tagMatch[2].split(".").filter(Boolean).every((item) => classes.has(item));
  }
  return tag === selector.toLowerCase();
}

function el(tag, attrs, children, text) { return new FakeElement(tag, attrs, children, text); }
function span(cls, text, attrs = {}) { return el("span", { class: cls, ...attrs }, [], text); }

function timeline(type, entries) {
  return el("div", { class: `timeline-wrap ${type}` }, entries.map(([timeRange, summary]) => el("div", { class: "timeline-item" }, [
    el("span", { class: "join-text-wrap time" }, [], timeRange),
    el("span", { class: "join-text-wrap content" }, [], summary),
  ])));
}

function confirmedCard(id, index, overrides = {}) {
  const baseInfo = overrides.baseInfo === false ? [] : [
    span("", overrides.age === false ? "" : `${25 + index}岁`),
    span("", `${3 + index}年`),
    span("", overrides.education || "本科"),
    span("", overrides.jobStatus || "离职-随时到岗"),
  ].filter((item) => item.textContent);
  const expectationChildren = [];
  if (!overrides.ambiguousExpectation) {
    if (overrides.city !== false) expectationChildren.push(span("", overrides.city || "深圳"));
    expectationChildren.push(el("i", { class: "join-shape line" }, [], ""));
    if (overrides.position !== false) expectationChildren.push(span("", overrides.position || "后端工程师"));
  }
  const expectationText = overrides.ambiguousExpectation ? "深圳 后端工程师" : "";
  const salaryNodes = [];
  if (overrides.salary !== false) salaryNodes.push(span("salary-wrap", overrides.salary || `${20 + index}-30K`));
  if (overrides.salaryFallback) salaryNodes.push(span("", overrides.salaryFallback));
  const button = el("button", { class: "btn-greet" }, [], "打招呼");
  const cardAttrs = {
    class: overrides.cardClass || "card-item",
    "data-geekid": id,
    hidden: overrides.hidden,
    rect: overrides.rect,
    displayNone: overrides.displayNone,
    visibilityHidden: overrides.visibilityHidden,
    connected: overrides.connected,
    zeroRect: overrides.zeroRect,
  };
  if (overrides.ariaHidden) cardAttrs["aria-hidden"] = "true";
  return el("li", cardAttrs, [
    el("div", { class: "name-wrap" }, [span("name", overrides.name || "同名候选人")]),
    ...salaryNodes,
    el("div", { class: "base-info" }, baseInfo),
    el("div", { class: "expect-wrap" }, [el("div", { class: "content" }, [el("div", { class: "join-text-wrap" }, expectationChildren, expectationText)])]),
    el("div", { class: "geek-desc" }, [el("div", { class: overrides.ellipsis ? "content ellipsis" : "content" }, [], overrides.advantage || "熟悉 Python、分布式系统…")]),
    el("div", { class: "tags-wrap" }, (overrides.tags || ["Python", "FastAPI"]).map((item) => span("tag-item", item))),
    timeline("work-exps", overrides.work || [["2022-2025", `最近公司${index} · 平台工程师`]]),
    timeline("edu-exps", overrides.edu || [["2018-2022", `大学${index} · 计算机科学`]]),
    button,
  ]);
}

function placeholderCard(id, attrs = {}) {
  return el("li", { class: "card-item skeleton", "data-geekid": id, ...attrs }, [
    el("div", { class: "placeholder" }, [], "加载中"),
  ]);
}

function recommendDoc(cards = [], extra = []) {
  const root = el("div", { id: "recommend-list" }, [el("div", {}, [el("ul", { class: "card-list" }, cards)])].concat(extra));
  const main = el("main", {}, [root]);
  return { querySelector(selector) { return main.querySelector(selector); }, querySelectorAll(selector) { return main.querySelectorAll(selector); } };
}

function activeListDoc(groups, labels = []) {
  const labelNodes = labels.map(({ text, type, active = false, controls = "" }) => el("button", {
    class: active ? "active" : "",
    "aria-selected": active ? "true" : "false",
    "data-tab": type,
    "aria-controls": controls,
  }, [], text));
  const listNodes = groups.map(({ type, cards }) => el("ul", {
    class: `${type.toLowerCase()}-list`,
    "data-list-type": type,
  }, cards));
  const wrapper = el("div", { class: "candidate-page" }, [el("nav", { class: "tabs" }, labelNodes), ...listNodes]);
  const main = el("main", {}, [wrapper]);
  return { querySelector(selector) { return main.querySelector(selector); }, querySelectorAll(selector) { return main.querySelectorAll(selector); } };
}

function docWithoutRoot() {
  const main = el("main", {}, [confirmedCard("outside", 1)]);
  return { querySelector(selector) { return main.querySelector(selector); }, querySelectorAll(selector) { return main.querySelectorAll(selector); } };
}

const win = {
  innerWidth: 1024,
  innerHeight: 768,
  getComputedStyle(element) {
    if (element.attrs.displayNone) return { display: "none", visibility: "visible", opacity: "1" };
    if (element.attrs.visibilityHidden) return { display: "block", visibility: "hidden", opacity: "1" };
    return { display: "block", visibility: "visible", opacity: String(element.attrs.opacity == null ? 1 : element.attrs.opacity) };
  },
};

function assertFailure(result, reasonCode) {
  assert.equal(result.ok, false);
  assert.equal(result.status, "FAILED");
  assert.equal(result.reason_code, reasonCode);
  assert.equal(result.loaded_candidate_count, 0);
  assert(result.anonymous_counts);
}

function main() {
  assert.equal(reader._test.sourceListTypeFromSignal("recommend-list"), "RECOMMEND");
  let result = reader.readLoadedCandidateListCards(docWithoutRoot(), win, { session_seed: "missing-root" });
  assertFailure(result, "CURRENT_CANDIDATE_LIST_ROOT_NOT_FOUND");
  assert.equal(result.anonymous_counts.recommend_list_root_count, 0);

  result = reader.readLoadedCandidateListCards(recommendDoc([]), win, { session_seed: "no-cards" });
  assertFailure(result, "CURRENT_CANDIDATE_CARD_NOT_FOUND");
  assert.equal(result.failure_stage, "CARD_DISCOVERY");
  assert.equal(result.anonymous_counts.recommend_list_root_count, 1);
  assert.equal(result.source_list_type, "RECOMMEND");
  assert.equal(result.anonymous_counts.card_item_count, 0);

  result = reader.readLoadedCandidateListCards(recommendDoc([], [el("div", { class: "empty-state" }, [], "暂无候选人")]), win, { session_seed: "empty" });
  assert.equal(result.ok, true);
  assert.equal(result.status, "EMPTY_LIST");
  assert.equal(result.loaded_candidate_count, 0);

  const fiveCards = [1, 2, 3, 4, 5].map((index) => confirmedCard(`g${index}`, index, { name: `候选人${index}` }));
  result = reader.readLoadedCandidateListCards(recommendDoc(fiveCards), win, { session_seed: "five" });
  assert.equal(result.ok, true);
  assert.equal(result.status, "RESULT_READY");
  assert.equal(result.loaded_candidate_count, 5);
  assert.equal(result.anonymous_counts.recommend_list_root_count, 1);
  assert.equal(result.anonymous_counts.card_item_count, 5);
  assert.equal(result.anonymous_counts.loaded_card_count, 5);
  assert.equal(result.profiles[0].fields.age.value, "26岁");
  assert.equal(result.profiles[0].fields.work_years.value, "4年");
  assert.equal(result.profiles[0].fields.education.value, "本科");
  assert.equal(result.profiles[0].fields.job_search_status.value, "离职-随时到岗");
  assert.equal(Object.prototype.hasOwnProperty.call(result.profiles[0].fields, "activity_status"), false);
  assert.equal(result.profiles[0].fields.expected_city.value, "深圳");
  assert.equal(result.profiles[0].fields.expected_position.value, "后端工程师");
  assert.equal(result.profiles[0].fields.expected_salary.value, "21-30K");
  assert.equal(result.profiles[0].fields.expectation_summary.state, "PRESENT");
  assert.equal(result.profiles[0].fields.advantage_summary.state, "TRUNCATED_OR_PARTIAL");

  result = reader.readLoadedCandidateListCards(recommendDoc([confirmedCard("communication", 1, { advantage: "擅长跨团队沟通和平台治理" })]), win, { session_seed: "communication" });
  assert.equal(result.profiles[0].fields.advantage_summary.value, "擅长跨团队沟通和平台治理");
  assert.deepEqual(result.profiles[0].fields.skill_tags.value, ["Python", "FastAPI"]);
  assert.deepEqual(result.profiles[0].fields.work_experiences.value, ["2022-2025 最近公司1 · 平台工程师"]);
  assert.deepEqual(result.profiles[0].fields.education_experiences.value, ["2018-2022 大学1 · 计算机科学"]);
  assert(!JSON.stringify(result.profiles[0].prescreen_input).includes("候选人1"));
  assert(!JSON.stringify(result.profiles[0].prescreen_input).includes("g1"));
  assert.equal(Object.prototype.hasOwnProperty.call(result.profiles[0].prescreen_input.visible_fields, "activity_status"), false);
  assert(!JSON.stringify(result.profiles[0]).includes("打招呼"));

  result = reader.readLoadedCandidateListCards(recommendDoc([confirmedCard("real-expect", 1, {
    city: "临沂",
    position: "Python",
    salary: "13-19K",
  })]), win, { session_seed: "real-expect" });
  assert.equal(result.profiles[0].fields.expected_city.value, "临沂");
  assert.equal(result.profiles[0].fields.expected_position.value, "Python");
  assert.equal(result.profiles[0].fields.expected_salary.value, "13-19K");

  result = reader.readLoadedCandidateListCards(recommendDoc([confirmedCard("negotiable", 1, { salary: "面议" })]), win, { session_seed: "negotiable" });
  assert.equal(result.profiles[0].fields.expected_salary.value, "面议");

  result = reader.readLoadedCandidateListCards(recommendDoc([confirmedCard("fallback-salary", 1, { salary: false, salaryFallback: "17-23K" })]), win, { session_seed: "fallback-salary" });
  assert.equal(result.profiles[0].fields.expected_salary.value, "17-23K");

  result = reader.readLoadedCandidateListCards(recommendDoc([confirmedCard("no-salary", 1, { salary: false })]), win, { session_seed: "no-salary" });
  assert.equal(result.profiles[0].fields.expected_salary.state, "MISSING");
  assert(!String(result.profiles[0].fields.expected_salary.value).includes("2022-2025"));


  result = reader.readLoadedCandidateListCards(recommendDoc([confirmedCard("missing-position", 1, { position: false, salary: "10-13K" })]), win, { session_seed: "missing-position" });
  assert.equal(result.profiles[0].fields.expected_city.value, "深圳");
  assert.equal(result.profiles[0].fields.expected_position.state, "AMBIGUOUS");
  assert.equal(result.profiles[0].fields.expected_salary.value, "10-13K");

  result = reader.readLoadedCandidateListCards(recommendDoc([
    confirmedCard("partial-top", 1, { rect: { left: 0, top: -40, right: 420, bottom: 80, width: 420, height: 120 } }),
    confirmedCard("partial-bottom", 2, { rect: { left: 0, top: 720, right: 420, bottom: 840, width: 420, height: 120 } }),
    confirmedCard("offscreen", 3, { rect: { left: 0, top: 900, right: 420, bottom: 1020, width: 420, height: 120 } }),
    confirmedCard("hidden", 4, { hidden: true }),
  ]), win, { session_seed: "partial" });
  assert.equal(result.loaded_candidate_count, 3);
  assert.equal(result.anonymous_counts.card_item_count, 4);
  assert.equal(result.anonymous_counts.hidden_or_placeholder_count, 1);

  const fifteenCards = Array.from({ length: 15 }, (_unused, index) => confirmedCard(`loaded-${index + 1}`, index + 1, {
    name: `候选人${index + 1}`,
    rect: { left: 0, top: index * 180, right: 420, bottom: index * 180 + 130, width: 420, height: 130 },
  }));
  result = reader.readLoadedCandidateListCards(recommendDoc(fifteenCards), win, { session_seed: "fifteen" });
  assert.equal(result.loaded_candidate_count, 15);
  assert.equal(result.batch_loaded_count, 15);
  assert.equal(result.batch_valid_count, 15);
  assert.equal(result.anonymous_counts.loaded_card_count, 15);
  assert.equal(result.profiles[14].fields.expected_position.value, "后端工程师");

  result = reader.readLoadedCandidateListCards(recommendDoc([
    confirmedCard("valid", 1),
    confirmedCard("display-none", 2, { displayNone: true }),
    confirmedCard("visibility-hidden", 3, { visibilityHidden: true }),
    confirmedCard("hidden-attr", 4, { hidden: true }),
    confirmedCard("aria-hidden", 5, { ariaHidden: true }),
    confirmedCard("detached", 6, { connected: false }),
    confirmedCard("zero-rect", 7, { zeroRect: true }),
    placeholderCard("skeleton"),
    el("li", { class: "card-item", "data-geekid": "empty" }, [], ""),
  ]), win, { session_seed: "hidden-kinds" });
  assert.equal(result.loaded_candidate_count, 1);
  assert.equal(result.anonymous_counts.card_item_count, 9);
  assert.equal(result.anonymous_counts.hidden_or_placeholder_count, 8);

  result = reader.readLoadedCandidateListCards(recommendDoc([confirmedCard("hidden-only", 1, { hidden: true })]), win, { session_seed: "hidden-only" });
  assertFailure(result, "LOADED_CARD_FILTER_REJECTED_ALL");

  result = reader.readLoadedCandidateListCards(recommendDoc([confirmedCard("missing-base", 1, { baseInfo: false })]), win, { session_seed: "missing-base" });
  assert.equal(result.loaded_candidate_count, 1);
  assert.equal(result.profiles[0].fields.age.state, "MISSING");
  assert.equal(result.profiles[0].fields.work_years.state, "MISSING");
  assert.equal(result.profiles[0].fields.education.state, "MISSING");
  assert.equal(result.profiles[0].fields.job_search_status.state, "MISSING");

  result = reader.readLoadedCandidateListCards(recommendDoc([confirmedCard("ambiguous-expect", 1, { ambiguousExpectation: true })]), win, { session_seed: "ambiguous" });
  assert.equal(result.profiles[0].fields.expected_city.state, "AMBIGUOUS");
  assert.equal(result.profiles[0].fields.expected_position.state, "AMBIGUOUS");
  assert.equal(result.profiles[0].fields.expected_salary.value, "21-30K");
  assert.equal(result.profiles[0].fields.expectation_summary.value, "深圳 后端工程师");

  result = reader.readLoadedCandidateListCards(recommendDoc([
    confirmedCard("multi", 1, {
      tags: ["Python", "FastAPI", "SQL"],
      work: [["2020-2022", "公司A · 后端"], ["2022-2025", "公司B · 平台"]],
      edu: [["2014-2018", "大学A · 软件工程"], ["2018-2021", "大学B · 计算机"]],
    }),
  ]), win, { session_seed: "multi" });
  assert.deepEqual(result.profiles[0].fields.skill_tags.value, ["Python", "FastAPI", "SQL"]);
  assert.equal(result.profiles[0].fields.work_experiences.value.length, 2);
  assert.equal(result.profiles[0].fields.education_experiences.value.length, 2);

  result = reader.readLoadedCandidateListCards(recommendDoc([
    confirmedCard("same-1", 1, { name: "同名候选人", city: "深圳" }),
    confirmedCard("same-2", 2, { name: "同名候选人", city: "上海" }),
  ]), win, { session_seed: "same-name" });
  assert.equal(result.loaded_candidate_count, 2);
  assert.notEqual(result.profiles[0].session_candidate_key, result.profiles[1].session_candidate_key);
  assert.equal(result.profiles[0].fields.expected_city.value, "深圳");
  assert.equal(result.profiles[1].fields.expected_city.value, "上海");

  const locateCards = [
    confirmedCard("locate-1", 1, { name: "同名候选人", city: "深圳", position: "Python" }),
    confirmedCard("locate-2", 2, { name: "同名候选人", city: "上海", position: "Java" }),
  ];
  const locateDocument = recommendDoc(locateCards);
  const locateRead = reader.readLoadedCandidateListCards(locateDocument, win, { session_seed: "locate" });
  const located = reader._test.locateCandidateCard(locateDocument, win, {
    session_seed: "locate",
    session_candidate_key: locateRead.profiles[0].session_candidate_key,
  });
  assert.equal(located.ok, true);
  assert.equal(located.match_method, "SESSION_KEY");
  assert.equal(located.matched_card_position, 1);
  assert.equal(locateCards[0].scrollIntoViewCalls.length, 1);

  const fallbackLocated = reader._test.locateCandidateCard(locateDocument, win, {
    session_seed: "locate",
    session_candidate_key: "missing-session-key",
    match_hints: { display_name: "同名候选人", age: "26岁", expected_city: "深圳", expected_position: "Python" },
  });
  assert.equal(fallbackLocated.ok, true);
  assert.equal(fallbackLocated.match_method, "VISIBLE_FIELDS_UNIQUE");
  assert.equal(fallbackLocated.matched_card_position, 1);

  const ambiguousCards = [
    confirmedCard("ambiguous-locate-1", 1, { name: "同名候选人", city: "深圳", position: "Python" }),
    confirmedCard("ambiguous-locate-2", 1, { name: "同名候选人", city: "深圳", position: "Python" }),
  ];
  const ambiguousLocate = reader._test.locateCandidateCard(recommendDoc(ambiguousCards), win, {
    session_seed: "ambiguous-locate",
    session_candidate_key: "missing-session-key",
    match_hints: { display_name: "同名候选人", age: "26岁", expected_city: "深圳", expected_position: "Python" },
  });
  assert.equal(ambiguousLocate.ok, false);
  assert.equal(ambiguousLocate.reason_code, "CANDIDATE_CARD_MATCH_NOT_UNIQUE");

  assert.equal(result.writes_storage, false);
  assert.equal(result.writes_logs, false);
  assert.equal(result.writes_reports, false);
  assert.equal(result.writes_network, false);
  assert.equal(result.ai_prescreen_run, false);
  assert.equal(result.real_action_performed, false);

  const latestCards = [confirmedCard("latest-1", 1, { name: "最新候选人1" }), confirmedCard("latest-2", 2, { name: "最新候选人2" })];
  result = reader.readLoadedCandidateListCards(activeListDoc([
    { type: "recommend", cards: [confirmedCard("recommend-hidden", 3)] },
    { type: "latest", cards: latestCards },
  ], [{ text: "推荐", type: "RECOMMEND" }, { text: "最新", type: "LATEST", active: true }]), win, { session_seed: "latest" });
  assert.equal(result.ok, true);
  assert.equal(result.source_list_type, "LATEST");
  assert.equal(result.loaded_candidate_count, 2);
  assert.equal(result.profiles[0].display_name.value, "最新候选人1");

  result = reader.readLoadedCandidateListCards(activeListDoc([
    { type: "recommend", cards: [confirmedCard("recommend-a", 1)] },
    { type: "latest", cards: [confirmedCard("latest-a", 2)] },
  ]), win, { session_seed: "ambiguous-lists" });
  assertFailure(result, "CURRENT_CANDIDATE_LIST_AMBIGUOUS");
  assert.equal(result.source_list_type, "UNKNOWN_ACTIVE_LIST");
}

main();
