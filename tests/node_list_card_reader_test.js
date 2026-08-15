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
    this._text = text;
    children.forEach((child) => { child.parentElement = this; });
  }
  getAttribute(name) { return this.attrs[name] || ""; }
  get className() { return this.attrs.class || ""; }
  get textContent() { return `${this._text || ""} ${this.children.map((child) => child.textContent).join(" ")}`.trim(); }
  contains(other) { return other === this || this.children.some((child) => child.contains(other)); }
  closest(selector) {
    let current = this;
    while (current) {
      if (matchesSelectorList(current, selector)) return current;
      current = current.parentElement;
    }
    return null;
  }
  getBoundingClientRect() {
    if (this.attrs.rect) return this.attrs.rect;
    if (this.attrs.hidden) return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
    return { left: 0, top: 0, right: 320, bottom: 120, width: 320, height: 120 };
  }
  querySelectorAll(selector) {
    return selector.split(",").flatMap((part) => querySingleSelector(this, part.trim()));
  }
}

function descendants(root) {
  return [root].concat(root.children.flatMap(descendants));
}

function querySingleSelector(root, selector) {
  const parts = selector.trim().split(/\s+/).filter(Boolean);
  const all = descendants(root);
  if (parts.length === 1) return all.filter((item) => matches(item, parts[0]));
  const last = parts[parts.length - 1];
  const parentSelector = parts.slice(0, -1).join(" ");
  return all.filter((item) => matches(item, last) && item.parentElement && item.parentElement.closest(parentSelector));
}

function matchesSelectorList(element, selector) {
  return selector.split(",").some((part) => matches(element, part.trim()));
}

function matches(element, selector) {
  if (!element || !selector) return false;
  const tag = element.tagName.toLowerCase();
  if (selector === "*") return true;
  if (selector.startsWith(".")) return (` ${element.className} `).includes(` ${selector.slice(1)} `);
  const attrPresence = selector.match(/^\[([^=\]]+)\]$/);
  if (attrPresence) return !!element.getAttribute(attrPresence[1]);
  const attrMatch = selector.match(/^\[([^=]+)=['"]?([^'"]+)['"]?\]$/);
  if (attrMatch) return element.getAttribute(attrMatch[1]) === attrMatch[2];
  const tagAttr = selector.match(/^([a-z0-9]+)\[([^=\]]+)(?:=['"]?([^'"]+)['"]?)?\]$/i);
  if (tagAttr) {
    if (tag !== tagAttr[1].toLowerCase()) return false;
    return tagAttr[3] == null ? !!element.getAttribute(tagAttr[2]) : element.getAttribute(tagAttr[2]) === tagAttr[3];
  }
  const tagClass = selector.match(/^([a-z0-9]+)\.([a-z0-9_-]+)$/i);
  if (tagClass) return tag === tagClass[1].toLowerCase() && (` ${element.className} `).includes(` ${tagClass[2]} `);
  return tag === selector.toLowerCase();
}

function el(tag, attrs, children, text) { return new FakeElement(tag, attrs, children, text); }
function textEl(cls, text, attrs = {}) { return el("span", { class: cls, ...attrs }, [], text); }

function standardCard(id, overrides = {}) {
  const children = [
    textEl("name", overrides.name || "候选人A"),
    textEl("meta", overrides.age === false ? "本科" : "28岁"),
    textEl("meta", overrides.workYears || "5年"),
    textEl("education", overrides.education || "本科"),
    textEl("job-status", "离职-随时到岗"),
    textEl("active", "今日活跃"),
    textEl("city", overrides.city || "深圳"),
    textEl("position", "后端工程师"),
    overrides.salary === false ? null : textEl("salary-wrap", "20-30K"),
    textEl("advantage ellipsis", overrides.advantage || "熟悉 Python、分布式系统…"),
    el("div", { class: "skills" }, [textEl("tag", "Python"), textEl("tag", "FastAPI")]),
    textEl("company", "最近公司A · 后端负责人"),
    overrides.secondWork ? textEl("company", "最近公司B · 平台工程师") : null,
    textEl("school", "某大学"),
    textEl("major", "计算机科学"),
    el("button", {}, [], "打招呼"),
  ].filter(Boolean);
  return el("li", { class: "card-item", "data-geekid": id, hidden: overrides.hidden, rect: overrides.rect }, [el("div", { class: "candidate-card-wrap" }, [el("div", { class: "card-inner" }, children)])]);
}

function liveLikeCard(id, index, overrides = {}) {
  const meta = [
    textEl("profile-name", overrides.name || "同名候选人"),
    textEl("profile-meta", overrides.age === false ? "" : `${26 + index}岁`),
    textEl("profile-meta", `${3 + index}年`),
    textEl("profile-meta", overrides.education || "本科"),
    textEl("profile-status", "离职-随时到岗"),
    textEl("active-status", "今日活跃"),
  ].filter((item) => item.textContent);
  const expectation = [
    textEl("expect-city", index % 2 ? "上海" : "深圳"),
    textEl("expect-position", "后端工程师"),
    overrides.salary === false ? null : textEl("salary-wrap", `${20 + index}-30K`),
  ].filter(Boolean);
  const body = [
    el("div", { class: "summary advantage-text ellipsis" }, [], "熟悉 Python、分布式系统…"),
    el("div", { class: "skill-tags" }, [textEl("tag-item", "Python"), textEl("tag-item", "FastAPI")]),
    textEl("company-text", `最近公司${index} · 平台工程师`),
    textEl("school-text", `大学${index}`),
    textEl("major-text", "计算机科学"),
  ];
  const actions = [
    el("button", { class: "minor-action" }, [], "收藏"),
    el("button", { class: "greet-btn primary", role: "button" }, [], "打招呼"),
    el("button", { class: "minor-action" }, [], "不合适"),
  ];
  return el("section", { class: "geek-row-item", "data-geekid": id, rect: overrides.rect }, [
    el("div", { class: "avatar-wrap" }, [], ""),
    el("div", { class: "profile-column" }, meta),
    el("div", { class: "expect-column" }, expectation),
    el("div", { class: "body-column" }, body),
    el("div", { class: "action-column" }, actions),
  ]);
}

function textAnchorCard(id, index) {
  const card = liveLikeCard(id, index);
  const actionColumn = card.children.find((child) => child.className === "action-column");
  actionColumn.children = [
    el("div", { class: "greet-btn primary" }, [el("span", {}, [], "打招呼")]),
  ];
  actionColumn.children.forEach((child) => { child.parentElement = actionColumn; });
  return card;
}

function ambiguousCard(id) {
  const anchor = el("button", { class: "greet-btn" }, [], "打招呼");
  const inner = el("div", { class: "same-score-a", rect: { left: 0, top: 20, right: 320, bottom: 140, width: 320, height: 120 } }, [
    textEl("profile-name", "候选人A"),
    textEl("profile-meta", "28岁"),
    textEl("profile-meta", "本科"),
    textEl("salary-wrap", "20-30K"),
    anchor,
  ]);
  return el("article", { class: "same-score-b", "data-geekid": id, rect: { left: 0, top: 20, right: 320, bottom: 140, width: 320, height: 120 } }, [inner]);
}

function doc(cards, extra = []) {
  const main = el("main", {}, cards.concat(extra));
  return { querySelectorAll(selector) { return main.querySelectorAll(selector); } };
}

const win = {
  innerWidth: 1024,
  innerHeight: 768,
  getComputedStyle(element) {
    if (element.attrs.hidden) return { display: "none", visibility: "hidden", opacity: "1" };
    return { display: "block", visibility: "visible", opacity: String(element.attrs.opacity == null ? 1 : element.attrs.opacity) };
  },
};

function assertFailure(result, reasonCode) {
  assert.equal(result.ok, false);
  assert.equal(result.status, "FAILED");
  assert.equal(result.reason_code, reasonCode);
  assert.equal(result.visible_candidate_count, 0);
  assert(result.anonymous_counts);
}

function main() {
  let result = reader.readVisibleCandidateListCards(doc([]), win, { session_seed: "test" });
  assert.equal(result.ok, false);
  assert.equal(result.reason_code, "LIST_CARD_ANCHOR_NOT_FOUND");

  result = reader.readVisibleCandidateListCards(doc([], [el("div", { class: "empty-state" }, [], "暂无候选人")]), win, { session_seed: "test" });
  assert.equal(result.ok, true);
  assert.equal(result.status, "EMPTY_LIST");
  assert.equal(result.visible_candidate_count, 0);

  result = reader.readVisibleCandidateListCards(doc([standardCard("g1")]), win, { session_seed: "test" });
  assert.equal(result.status, "RESULT_READY");
  assert.equal(result.visible_candidate_count, 1);
  const profile = result.profiles[0];
  assert(/^session-candidate-001-[a-z0-9]+$/.test(profile.session_candidate_key));
  assert.equal(profile.session_candidate_key_source, "session_salted_platform_hint");
  assert.equal(profile.raw_platform_id_exported, false);
  assert.notEqual(profile.session_candidate_key, "g1");
  assert.equal(profile.fields.age.value, "28岁");
  assert.equal(profile.fields.education.value, "本科");
  assert.equal(profile.fields.expected_city.value, "深圳");
  assert.equal(profile.fields.expected_salary.value, "20-30K");
  assert.equal(profile.fields.advantage_summary.state, "TRUNCATED_OR_PARTIAL");
  assert.deepEqual(profile.fields.skill_tags.value, ["Python", "FastAPI"]);
  assert(!JSON.stringify(profile.prescreen_input).includes("候选人A"));
  assert(!JSON.stringify(profile.prescreen_input).includes("g1"));
  assert(!JSON.stringify(profile).includes("打招呼"));

  result = reader.readVisibleCandidateListCards(doc([liveLikeCard("lg1", 1), liveLikeCard("lg2", 2), liveLikeCard("lg3", 3), liveLikeCard("lg4", 4)]), win, { session_seed: "live" });
  assert.equal(result.ok, true);
  assert.equal(result.visible_candidate_count, 4);
  assert.equal(result.anonymous_counts.greeting_anchor_count, 4);
  assert.equal(result.anonymous_counts.resolved_card_count, 4);
  assert.equal(result.profiles[0].fields.work_years.value, "4年");
  assert.equal(result.profiles[0].fields.expected_salary.value, "21-30K");
  assert.equal(result.profiles[0].fields.recent_work_summary.value[0], "最近公司1 · 平台工程师");

  result = reader.readVisibleCandidateListCards(doc([textAnchorCard("txt1", 1), textAnchorCard("txt2", 2)]), win, { session_seed: "text-anchor" });
  assert.equal(result.ok, true);
  assert.equal(result.visible_candidate_count, 2);
  assert.equal(result.anonymous_counts.greeting_anchor_count, 2);

  result = reader.readVisibleCandidateListCards(doc([
    liveLikeCard("partial-top", 1, { rect: { left: 0, top: -40, right: 420, bottom: 80, width: 420, height: 120 } }),
    liveLikeCard("partial-bottom", 2, { rect: { left: 0, top: 720, right: 420, bottom: 840, width: 420, height: 120 } }),
    liveLikeCard("offscreen", 3, { rect: { left: 0, top: 900, right: 420, bottom: 1020, width: 420, height: 120 } }),
  ]), win, { session_seed: "partial" });
  assert.equal(result.visible_candidate_count, 2);
  assert.equal(result.anonymous_counts.rejected_visibility_count, 1);

  result = reader.readVisibleCandidateListCards(doc([standardCard("g1"), standardCard("g2", { secondWork: true })]), win, { session_seed: "test" });
  assert.equal(result.visible_candidate_count, 2);
  assert.equal(result.profiles[1].fields.recent_work_summary.value.length >= 2, true);

  result = reader.readVisibleCandidateListCards(doc([standardCard("dup"), standardCard("dup"), standardCard("hidden", { hidden: true })]), win, { session_seed: "test" });
  assert.equal(result.visible_candidate_count, 1);
  assert.equal(result.anonymous_counts.deduplicated_count, 1);

  result = reader.readVisibleCandidateListCards(doc([liveLikeCard("same-1", 1), liveLikeCard("same-2", 2)]), win, { session_seed: "same-name" });
  assert.equal(result.visible_candidate_count, 2);
  assert.notEqual(result.profiles[0].session_candidate_key, result.profiles[1].session_candidate_key);

  result = reader.readVisibleCandidateListCards(doc([standardCard("missing", { age: false, salary: false })]), win, { session_seed: "test" });
  assert.equal(result.profiles[0].fields.age.state, "MISSING");
  assert.equal(result.profiles[0].fields.expected_salary.state, "MISSING");
  assert.equal(result.writes_storage, false);
  assert.equal(result.writes_logs, false);
  assert.equal(result.writes_reports, false);

  const listContainer = el("div", { class: "candidate-list", rect: { left: 0, top: 0, right: 900, bottom: 700, width: 900, height: 700 } }, [
    liveLikeCard("container-a", 1),
    liveLikeCard("container-b", 2),
  ]);
  assert.equal(reader._test.resolveCandidateCardBoundary(listContainer.querySelectorAll("button")[1], { windowRef: win }).element.contains(listContainer), false);

  result = reader.readVisibleCandidateListCards(doc([el("section", { class: "plain-row" }, [el("button", { class: "greet-btn" }, [], "打招呼")])]), win, { session_seed: "bad-boundary" });
  assertFailure(result, "CARD_BOUNDARY_RESOLUTION_FAILED");

  result = reader.readVisibleCandidateListCards(doc([liveLikeCard("hidden-only", 1, { rect: { left: 0, top: 900, right: 420, bottom: 1020, width: 420, height: 120 } })]), win, { session_seed: "hidden-only" });
  assertFailure(result, "VISIBLE_CARD_FILTER_REJECTED_ALL");

  result = reader.readVisibleCandidateListCards(doc([ambiguousCard("amb")]), win, { session_seed: "ambiguous" });
  assertFailure(result, "CARD_BOUNDARY_AMBIGUOUS");
}

main();
