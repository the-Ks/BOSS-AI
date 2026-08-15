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
      if (matches(current, selector)) return current;
      current = current.parentElement;
    }
    return null;
  }
  getBoundingClientRect() { return this.attrs.hidden ? { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 } : { left: 0, top: 0, right: 320, bottom: 120, width: 320, height: 120 }; }
  querySelectorAll(selector) {
    const parts = selector.trim().split(/\s+/);
    const all = descendants(this);
    if (parts.length === 1) return all.filter((item) => matches(item, parts[0]));
    const last = parts[parts.length - 1];
    const parentSelector = parts.slice(0, -1).join(" ");
    return all.filter((item) => matches(item, last) && item.parentElement && item.parentElement.closest(parentSelector));
  }
}

function descendants(root) {
  return [root].concat(root.children.flatMap(descendants));
}

function matches(element, selector) {
  if (!element) return false;
  const tag = element.tagName.toLowerCase();
  if (selector.startsWith(".")) return (` ${element.className} `).includes(` ${selector.slice(1)} `);
  const attrMatch = selector.match(/^\[([^=]+)=['"]?([^'"]+)['"]?\]$/);
  if (attrMatch) return element.getAttribute(attrMatch[1]) === attrMatch[2];
  const tagClass = selector.match(/^([a-z0-9]+)\.([a-z0-9_-]+)$/i);
  if (tagClass) return tag === tagClass[1].toLowerCase() && (` ${element.className} `).includes(` ${tagClass[2]} `);
  return tag === selector.toLowerCase();
}

function el(tag, attrs, children, text) { return new FakeElement(tag, attrs, children, text); }
function textEl(cls, text, attrs = {}) { return el("span", { class: cls, ...attrs }, [], text); }
function card(id, overrides = {}) {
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
  return el("li", { class: "card-item", "data-geekid": id, hidden: overrides.hidden }, [el("div", { class: "candidate-card-wrap" }, [el("div", { class: "card-inner" }, children)])]);
}
function doc(cards) { return { querySelectorAll(selector) { return el("main", {}, cards).querySelectorAll(selector); } }; }
const win = { getComputedStyle(element) { return element.attrs.hidden ? { display: "none", visibility: "hidden", opacity: "1" } : { display: "block", visibility: "visible", opacity: "1" }; } };

function main() {
  let result = reader.readVisibleCandidateListCards(doc([]), win, { session_seed: "test" });
  assert.equal(result.schema_version, "candidate_list_visible_profiles.v1");
  assert.equal(result.visible_candidate_count, 0);

  result = reader.readVisibleCandidateListCards(doc([card("g1")]), win, { session_seed: "test" });
  assert.equal(result.visible_candidate_count, 1);
  const profile = result.profiles[0];
  assert.equal(profile.session_candidate_key, "session-candidate-001");
  assert.equal(profile.fields.age.value, "28岁");
  assert.equal(profile.fields.education.value, "本科");
  assert.equal(profile.fields.expected_city.value, "深圳");
  assert.equal(profile.fields.expected_salary.value, "20-30K");
  assert.equal(profile.fields.advantage_summary.state, "TRUNCATED_OR_PARTIAL");
  assert.deepEqual(profile.fields.skill_tags.value, ["Python", "FastAPI"]);
  assert(!JSON.stringify(profile.prescreen_input).includes("候选人A"));
  assert(!JSON.stringify(profile.prescreen_input).includes("g1"));
  assert(!JSON.stringify(profile).includes("打招呼"));

  result = reader.readVisibleCandidateListCards(doc([card("g1"), card("g2", { secondWork: true })]), win, { session_seed: "test" });
  assert.equal(result.visible_candidate_count, 2);
  assert.equal(result.profiles[1].fields.recent_work_summary.value.length >= 2, true);

  result = reader.readVisibleCandidateListCards(doc([card("dup"), card("dup"), card("hidden", { hidden: true })]), win, { session_seed: "test" });
  assert.equal(result.visible_candidate_count, 1);

  result = reader.readVisibleCandidateListCards(doc([card("missing", { age: false, salary: false })]), win, { session_seed: "test" });
  assert.equal(result.profiles[0].fields.age.state, "MISSING");
  assert.equal(result.profiles[0].fields.expected_salary.state, "MISSING");
  assert.equal(result.writes_storage, false);
  assert.equal(result.writes_logs, false);
  assert.equal(result.writes_reports, false);
}

main();
