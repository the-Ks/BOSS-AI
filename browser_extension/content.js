const RISK_PATTERNS = [
  ["验证码", /验证码|人机验证|图形验证|滑动验证|captcha/i],
  ["访问频繁", /访问过于频繁|操作过于频繁|操作频繁|请求过于频繁|too many requests/i],
  ["账号异常", /账号异常|账户异常|安全风险|异常登录|unusual activity/i],
  ["登录失效", /登录失效|登录过期|请重新登录|重新登录/i],
];

class ContractError extends Error {
  constructor(message) {
    super(message);
    this.kind = "contract";
  }
}

class RiskError extends Error {
  constructor(message) {
    super(message);
    this.kind = "risk";
  }
}

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function visible(element) {
  if (!element) return false;
  const style = window.getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
}

function intersectsViewport(element, margin = 8) {
  if (!element) return false;
  const rect = element.getBoundingClientRect();
  const view = element.ownerDocument && element.ownerDocument.defaultView
    ? element.ownerDocument.defaultView
    : window;
  return rect.bottom > -margin
    && rect.right > -margin
    && rect.top < view.innerHeight + margin
    && rect.left < view.innerWidth + margin;
}

function isAutomationOverlayElement(element) {
  return !!(element && element.closest && element.closest("#boss-automation-overlay"));
}

function textOf(element) {
  return (element && (element.innerText || element.textContent) || "").replace(/\s+/g, " ").trim();
}

function shortText(value, limit = 120) {
  const normalized = String(value || "").replace(/\s+/g, " ").trim();
  return normalized.length > limit ? `${normalized.slice(0, limit)}...` : normalized;
}

function isTopFrame() {
  try {
    return window.self === window.top;
  } catch (_error) {
    return false;
  }
}

function safeUrlSummary(value) {
  try {
    const url = new URL(String(value || ""), window.location.href);
    return `${url.host}${url.pathname}`;
  } catch (_error) {
    return "";
  }
}

function iframeDocument(element) {
  try {
    return element && element.tagName === "IFRAME" ? element.contentDocument : null;
  } catch (_error) {
    return null;
  }
}

function descendantElements(root = document) {
  const results = [];
  const roots = root instanceof Document
    ? [root.documentElement]
    : root instanceof ShadowRoot
      ? Array.from(root.children)
      : root instanceof Element
        ? Array.from(root.children)
        : [];
  const stack = roots.filter(Boolean).reverse();
  while (stack.length) {
    const element = stack.pop();
    results.push(element);
    const frameDocument = iframeDocument(element);
    if (frameDocument && frameDocument.documentElement) {
      stack.push(frameDocument.documentElement);
    }
    if (element.shadowRoot) {
      stack.push(...Array.from(element.shadowRoot.children).reverse());
    }
    stack.push(...Array.from(element.children).reverse());
  }
  return results;
}

function visibleElements(selector, root = document) {
  return descendantElements(root).filter((element) => {
    try {
      return element.matches(selector) && visible(element);
    } catch (_error) {
      return false;
    }
  });
}

const TEXT_TARGET_SELECTOR = [
  "button",
  "a",
  "[role='button']",
  "[role='option']",
  "[role='menuitem']",
  "li",
  "span",
  "div",
].join(", ");

function exactTextElements(value, root = document) {
  return withoutNestedMatches(
    visibleElements(TEXT_TARGET_SELECTOR, root)
      .filter((element) => textOf(element) === value),
  );
}

function matchingTextElements(pattern, root = document) {
  return withoutNestedMatches(
    visibleElements(TEXT_TARGET_SELECTOR, root)
      .filter((element) => pattern.test(textOf(element))),
  );
}

function withoutNestedMatches(elements) {
  return elements.filter((element) => !elements.some(
    (other) => other !== element && other.contains(element),
  ));
}

function clickUnique(elements, description) {
  if (elements.length !== 1) {
    throw new ContractError(`无法唯一定位 BOSS 的${description}，已停止避免误操作`);
  }
  elements[0].click();
  return elements[0];
}

function clickLast(elements, description) {
  if (!elements.length) throw new ContractError(`找不到${description}，已停止`);
  const target = elements[elements.length - 1];
  target.click();
  return target;
}

function dispatchInput(element, value) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  if (setter && setter.set && element instanceof HTMLInputElement) setter.set.call(element, value);
  else element.value = value;
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

function scopeControls(labelPattern) {
  return visibleElements("input, [role='combobox'], [aria-haspopup='listbox'], button")
    .filter((element) => {
      const metadata = [
        textOf(element),
        element.getAttribute("placeholder") || "",
        element.getAttribute("aria-label") || "",
        element.getAttribute("name") || "",
      ].join(" ");
      return labelPattern.test(metadata);
    });
}

async function setScopeControl(value, labelPattern, label) {
  const controls = scopeControls(labelPattern);
  if (controls.length !== 1) {
    throw new ContractError(`无法唯一定位 BOSS 的${label}控件，已停止避免误选`);
  }
  controls[0].click();
  await sleep(250);
  const inputs = visibleElements("input");
  const relatedInputs = inputs.filter((element) => {
    const metadata = [
      element.getAttribute("placeholder") || "",
      element.getAttribute("aria-label") || "",
      element.getAttribute("name") || "",
    ].join(" ");
    return labelPattern.test(metadata);
  });
  const editor = controls[0].matches("input")
    ? controls[0]
    : relatedInputs.length === 1
      ? relatedInputs[0]
      : inputs.length === 1
        ? inputs[0]
        : null;
  if (editor) {
    dispatchInput(editor, value);
    editor.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true }));
    editor.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", code: "Enter", bubbles: true }));
    await sleep(350);
    return;
  }
  const options = matchingTextElements(new RegExp(`^${escapeRegExp(value)}$`, "i"));
  if (!options.length) throw new ContractError(`打开${label}控件后没有找到选项：${value}`);
  clickLast(options, `${label}选项`);
  await sleep(350);
}

function visibleTopTextIncludes(value) {
  const expected = String(value || "").trim();
  if (!expected) return false;
  return visibleElements("header, section, div, span, a, button").some((element) => {
    const rect = element.getBoundingClientRect();
    const valueText = textOf(element);
    const locatorText = `${element.className || ""} ${safeDomPath(element)}`;
    return rect.top >= 0
      && rect.top < 140
      && valueText.length <= 180
      && valueText.includes(expected)
      && /header|head-wrap|sec-operate|op-category|filter|job|city|position|search/i.test(locatorText);
  });
}

function currentTopScopeText() {
  const candidates = visibleElements("header, section, div, span, a, button")
    .map((element) => {
      const rect = element.getBoundingClientRect();
      const valueText = textOf(element);
      const locatorText = `${element.className || ""} ${safeDomPath(element)}`;
      return { rect, valueText, locatorText };
    })
    .filter((item) => item.rect.top >= 0
      && item.rect.top < 140
      && item.valueText.length > 0
      && item.valueText.length <= 220
      && /header|head-wrap|sec-operate|op-category|filter|job|city|position|search/i.test(item.locatorText)
      && /推荐|最新|筛选|K|_|-|职位|岗位/.test(item.valueText))
    .sort((left, right) => right.valueText.length - left.valueText.length);
  return candidates.length ? candidates[0].valueText : "";
}

async function setScopeControlOrUseCurrent(value, labelPattern, label) {
  try {
    await setScopeControl(value, labelPattern, label);
  } catch (error) {
    if (error && error.kind === "contract" && visibleTopTextIncludes(value)) return;
    const currentScope = currentTopScopeText();
    if (error && error.kind === "contract" && /岗位|搜索词/.test(label) && currentScope) {
      reportDirectEvent("applying_filters", `未能安全改${label}，沿用当前页面：${shortText(currentScope, 90)}`);
      return;
    }
    throw error;
  }
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function safeDomPath(element) {
  const parts = [];
  let node = element;
  const ownerDocument = element && element.ownerDocument ? element.ownerDocument : document;
  while (node && node.nodeType === Node.ELEMENT_NODE && node !== ownerDocument.body && parts.length < 6) {
    let part = node.tagName.toLowerCase();
    if (node.id && !/^\d/.test(node.id)) {
      part += `#${node.id}`;
      parts.unshift(part);
      break;
    }
    const classes = Array.from(node.classList || [])
      .filter((name) => /^[A-Za-z_-][A-Za-z0-9_-]{1,40}$/.test(name))
      .slice(0, 2);
    if (classes.length) part += `.${classes.join(".")}`;
    if (node.parentElement) {
      const sameTag = Array.from(node.parentElement.children).filter(
        (child) => child.tagName === node.tagName,
      );
      if (sameTag.length > 1) part += `:nth-of-type(${sameTag.indexOf(node) + 1})`;
    }
    parts.unshift(part);
    node = node.parentElement;
  }
  const localPath = parts.join(" > ");
  if (ownerDocument !== document) {
    const frame = visibleElements("iframe").find((iframe) => iframeDocument(iframe) === ownerDocument);
    return frame ? `${safeDomPath(frame)} :: ${localPath}` : `iframe :: ${localPath}`;
  }
  return localPath;
}

function controlDescriptor(element) {
  const rect = element.getBoundingClientRect();
  const descriptor = {
    tag: element.tagName.toLowerCase(),
    role: element.getAttribute("role") || "",
    text: shortText(textOf(element), 80),
    placeholder: shortText(element.getAttribute("placeholder") || "", 80),
    aria_label: shortText(element.getAttribute("aria-label") || "", 80),
    class_name: shortText(element.className || "", 120),
    path: safeDomPath(element),
    top: Math.round(rect.top),
    left: Math.round(rect.left),
  };
  if (element.tagName === "IFRAME") descriptor.src = safeUrlSummary(element.getAttribute("src") || element.src || "");
  return descriptor;
}

function shadowRootCount() {
  return descendantElements(document).filter((element) => !!element.shadowRoot).length;
}

function uniqueDescriptors(elements, limit = 80) {
  const seen = new Set();
  const descriptors = [];
  for (const element of elements) {
    const descriptor = controlDescriptor(element);
    const key = `${descriptor.path}|${descriptor.text}|${descriptor.placeholder}|${descriptor.aria_label}`;
    if (seen.has(key)) continue;
    seen.add(key);
    descriptors.push(descriptor);
    if (descriptors.length >= limit) break;
  }
  return descriptors;
}

function closestProbeBlock(element) {
  let node = element;
  for (let level = 0; level < 6 && node; level += 1) {
    const value = textOf(node);
    if (value.length >= 30 && value.length <= 3000) return node;
    node = node.parentElement;
  }
  return element;
}

function filterPanelRegions() {
  const selectors = [
    "[role='dialog']",
    "[aria-modal='true']",
    "[class*='filter']",
    "[class*='drawer']",
    "[class*='modal']",
    "[class*='dialog']",
    "aside",
  ];
  const all = [];
  for (const selector of selectors) {
    for (const element of visibleElements(selector)) {
      if (!all.includes(element)) all.push(element);
    }
  }
  const panels = all.filter((element) => {
    const value = textOf(element);
    return value.includes("筛选条件") || (
      value.includes("牛人关键词")
      && value.includes("确定")
      && value.includes("清除")
    );
  });
  return panels.filter((element) => !panels.some((other) => other !== element && element.contains(other)));
}

function probeFilterRows(panel) {
  const knownLabels = [
    "年龄",
    "院校",
    "活跃度",
    "性别",
    "近期没有看过",
    "是否与同事交换简历",
    "专业",
    "牛人关键词",
    "跳槽频率",
    "经验要求",
    "学历要求",
    "求职意向",
    "薪资待遇",
  ];
  const rows = [];
  for (const label of knownLabels) {
    const labels = exactTextElements(label, panel);
    if (!labels.length) continue;
    let row = labels[0].parentElement;
    let best = labels[0];
    for (let level = 0; level < 5 && row; level += 1) {
      const value = textOf(row);
      if (value.includes(label) && value.length <= 450) best = row;
      row = row.parentElement;
    }
    rows.push({
      label,
      text: shortText(textOf(best), 220),
      path: safeDomPath(best),
    });
  }
  return rows;
}

function probeCandidateButtons() {
  const buttons = exactTextElements("打招呼");
  return buttons.slice(0, 20).map((button) => {
    let card = null;
    try {
      card = nearestCandidateCard(button);
    } catch (_error) {
      card = closestProbeBlock(button);
    }
    return {
      button: controlDescriptor(button),
      card_path: safeDomPath(card),
      card_text_length: textOf(card).length,
      card_buttons: uniqueDescriptors(visibleElements("button, [role='button']", card), 8),
    };
  });
}

function probePage() {
  checkRisk();
  const controls = visibleElements(
    "input, textarea, select, button, a, [role='button'], [role='combobox'], [aria-haspopup='listbox'], [class*='btn'], [class*='button'], [class*='filter'], [class*='greet']",
  ).filter((element) => {
    const rect = element.getBoundingClientRect();
    const value = [
      textOf(element),
      element.getAttribute("placeholder") || "",
      element.getAttribute("aria-label") || "",
    ].join(" ");
    return rect.top < 900 || /筛选|打招呼|确定|应用|取消|关闭|简历/.test(value);
  });
  const textMarkers = visibleElements("a, button, div, span, li").filter((element) => {
    const value = textOf(element);
    if (!value || value.length > 120) return false;
    return /筛选|打招呼|确定|应用|取消|关闭|简历|推荐|最新|沟通|牛人|职位|岗位|城市|搜索/.test(value);
  });
  const filterPanels = filterPanelRegions().slice(0, 3).map((panel) => ({
    path: safeDomPath(panel),
    text_length: textOf(panel).length,
    buttons: uniqueDescriptors(visibleElements("button, [role='button']", panel), 30),
    rows: probeFilterRows(panel),
  }));
  const details = detailRegions().slice(0, 3).map((region) => ({
    path: safeDomPath(region),
    text_length: textOf(region).length,
    buttons: uniqueDescriptors(visibleElements("button, [role='button']", region), 20),
  }));
  return {
    captured_at: new Date().toISOString(),
    page: {
      host: window.location.hostname,
      pathname: window.location.pathname,
      title: shortText(document.title, 120),
      is_top_frame: isTopFrame(),
      href: safeUrlSummary(window.location.href),
    },
    dom_summary: {
      element_count: descendantElements(document).length,
      shadow_root_count: shadowRootCount(),
      iframe_count: visibleElements("iframe").length,
      body_text_length: textOf(document.body).length,
    },
    risk_reason: riskReason(),
    controls: uniqueDescriptors(controls, 80),
    text_markers: uniqueDescriptors(textMarkers, 120),
    frames: uniqueDescriptors(visibleElements("iframe"), 20),
    visible_button_texts: Array.from(new Set(
      visibleElements("button, a, [role='button'], [class*='btn'], [class*='button']")
        .map((element) => shortText(textOf(element), 50))
        .filter(Boolean),
    )).slice(0, 80),
    filter_panels: filterPanels,
    candidate_greet_button_count: exactTextElements("打招呼").length,
    candidate_samples: probeCandidateButtons(),
    detail_regions: details,
  };
}

function nearestCandidateCard(button) {
  let node = button;
  for (let level = 0; level < 8 && node; level += 1) {
    const candidateText = textOf(node);
    if (candidateText.length >= 60 && candidateText.length <= 2500 && /期望|优势|工作|经历|本科|大专|技能/.test(candidateText)) {
      return node;
    }
    node = node.parentElement;
  }
  throw new ContractError("找不到“打招呼”按钮对应的候选人卡片");
}

function stableId(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `card-${(hash >>> 0).toString(16)}`;
}

function displayName(text) {
  for (const line of text.split(/\n+/).map((item) => item.trim())) {
    if (line && line.length <= 30 && !/在线|刚刚|年|本科|大专|期望|优势/.test(line)) return line;
  }
  return "";
}

function candidateCards() {
  const buttons = exactTextElements("打招呼");
  const results = [];
  const seen = new Set();
  for (const button of buttons) {
    const card = nearestCandidateCard(button);
    const cardText = textOf(card);
    const rawId = card.getAttribute("data-id") || card.getAttribute("data-candidate-id") || stableId(cardText);
    const candidateId = `card-${String(rawId).replace(/[^0-9A-Za-z_-]/g, "_")}`;
    if (seen.has(candidateId)) continue;
    card.setAttribute("data-boss-automation-id", candidateId);
    seen.add(candidateId);
    results.push({ candidate_id: candidateId, display_name: displayName(cardText) });
  }
  return results;
}

function riskReason() {
  const elements = visibleElements(`${TEXT_TARGET_SELECTOR}, p, label`)
    .filter((element) => intersectsViewport(element) && !isAutomationOverlayElement(element));
  const seen = new Set();
  for (const element of elements) {
    const text = [
      textOf(element),
      element.getAttribute("placeholder") || "",
      element.getAttribute("aria-label") || "",
    ].join(" ").trim();
    if (!text || text.length > 500 || seen.has(text)) continue;
    seen.add(text);
    for (const [label, pattern] of RISK_PATTERNS) {
      if (pattern.test(text)) return label;
    }
  }
  return "";
}

function checkRisk() {
  const reason = riskReason();
  if (reason) throw new RiskError(`检测到 BOSS 风控信号：${reason}`);
}

function detailRegions() {
  const selectors = [
    "[role='dialog']",
    "[aria-modal='true']",
    "[class*='drawer']",
    "[class*='modal']",
    "[class*='dialog']",
    "[class*='detail']",
    "[class*='resume']",
  ];
  const all = [];
  for (const selector of selectors) {
    for (const element of visibleElements(selector)) {
      if (!all.includes(element)) all.push(element);
    }
  }
  const usable = all.filter((element) => {
    const value = textOf(element);
    return value.length >= 80 && matchingTextElements(/^(打招呼|申请简历|交换简历|下载简历|查看简历)$/, element).length > 0;
  });
  return usable.filter((element) => !usable.some((other) => other !== element && element.contains(other)));
}

function detailRegion() {
  const regions = detailRegions();
  if (regions.length !== 1) {
    throw new ContractError("已点击候选人，但没有找到唯一的详情弹窗区域");
  }
  return regions[0];
}

async function prepareRecommendations(payload) {
  checkRisk();
  const job = payload.job_search || {};
  if (String(job.query || "").trim()) await setScopeControlOrUseCurrent(String(job.query).trim(), /职位|岗位|搜索|关键词/i, "岗位/搜索词");
  if (String(job.city || "").trim()) await setScopeControlOrUseCurrent(String(job.city).trim(), /城市|地区/i, "城市");

  const filterButtons = exactTextElements("筛选");
  clickUnique(filterButtons, "筛选按钮");
  await sleep(350);
  if (!exactTextElements("确定").length && !exactTextElements("应用").length) {
    throw new ContractError("点击“筛选”后没有出现筛选面板");
  }

  for (const [label, value] of Object.entries(payload.system_filters || {})) {
    if (!String(value).trim() || String(value).trim() === "不限") continue;
    const labels = exactTextElements(label);
    if (labels.length !== 1) throw new ContractError(`筛选面板中找不到唯一的“${label}”`);
    let row = labels[0].parentElement;
    let option = null;
    for (let level = 0; level < 5 && row && !option; level += 1) {
      option = exactTextElements(String(value), row).pop() || null;
      row = row.parentElement;
    }
    if (!option) throw new ContractError(`筛选面板中找不到“${label}=${value}”，已停止`);
    option.click();
  }

  const confirm = exactTextElements("确定");
  const apply = exactTextElements("应用");
  clickLast(confirm.length ? confirm : apply, "筛选面板确定/应用按钮");
  await sleep(1000);
  checkRisk();
  const candidates = candidateCards();
  if (!candidates.length) throw new ContractError("筛选完成后没有出现候选人列表或“打招呼”按钮");
  return { candidate_count: candidates.length };
}

async function inspectCandidate(payload) {
  checkRisk();
  const candidateId = String(payload.candidate_id || "");
  const card = visibleElements("[data-boss-automation-id]").find(
    (element) => element.getAttribute("data-boss-automation-id") === candidateId,
  );
  if (!card) throw new ContractError("找不到待检查的候选人卡片，已停止避免错配");
  card.click();
  await sleep(500);
  checkRisk();
  const region = detailRegion();
  const buttons = (pattern) => matchingTextElements(pattern, region);
  return {
    contract_version: "m1-visible-profile-v1",
    contract_status: "CONTRACT_INCOMPLETE",
    candidate_id: candidateId,
    display_name: displayName(textOf(card)),
    detail_text: textOf(region),
    has_greeting: buttons(/^打招呼$/).length > 0,
    has_resume_request: buttons(/申请简历|交换简历|请求简历|索要简历/).length > 0,
    has_download: buttons(/下载简历|查看简历|简历已同意|同意交换/).length > 0,
  };
}

function closeDetail() {
  const buttons = matchingTextElements(/^关闭$|^取消$|^×$/);
  if (buttons.length) buttons[buttons.length - 1].click();
  else document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
  return { closed: true };
}

class DirectStopError extends Error {
  constructor() {
    super("用户已停止页面演练");
    this.kind = "stopped";
  }
}

let directRun = false;
let directStopRequested = false;
let directOverlay = null;

function ensureDirectOverlay() {
  if (directOverlay && document.body.contains(directOverlay)) return directOverlay;
  directOverlay = document.createElement("aside");
  directOverlay.id = "boss-automation-overlay";
  directOverlay.style.cssText = [
    "position:fixed",
    "top:18px",
    "right:18px",
    "z-index:2147483647",
    "width:300px",
    "max-height:260px",
    "overflow:auto",
    "padding:14px",
    "border-radius:12px",
    "background:#13232b",
    "box-shadow:0 8px 28px rgba(0,0,0,.22)",
    "color:#e9f7f5",
    "font:13px/1.55 Microsoft YaHei,Segoe UI,sans-serif",
  ].join(";");
  const header = document.createElement("div");
  header.dataset.bossOverlayHeader = "true";
  header.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;font-weight:600";
  const title = document.createElement("span");
  title.textContent = "BOSS 招聘工作台";
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "关闭";
  close.style.cssText = "border:0;border-radius:6px;padding:3px 8px;background:#2b4650;color:#e9f7f5;cursor:pointer;font:12px Microsoft YaHei,Segoe UI,sans-serif";
  close.addEventListener("click", () => {
    if (directOverlay) directOverlay.remove();
    directOverlay = null;
  });
  header.appendChild(title);
  header.appendChild(close);
  directOverlay.appendChild(header);
  document.body.appendChild(directOverlay);
  return directOverlay;
}

function reportDirectEvent(event, message) {
  const safeMessage = String(message || "").slice(0, 500);
  const overlay = ensureDirectOverlay();
  const line = document.createElement("div");
  line.textContent = safeMessage || event;
  line.style.marginTop = "5px";
  overlay.appendChild(line);
  try {
    const pending = chrome.runtime.sendMessage({ type: "boss_direct_event", event, message: safeMessage });
    if (pending && typeof pending.catch === "function") pending.catch(() => {});
  } catch (_error) {
    // The page overlay remains visible even if the extension is reloaded.
  }
}

function checkDirectStop() {
  if (directStopRequested) throw new DirectStopError();
}

function normalizeTaskText(value) {
  return String(value || "").replace(/\s+/g, " ").trim().toLowerCase();
}

function matchProfileKeywords(text, keywords, mode) {
  const normalized = normalizeTaskText(text);
  const cleaned = [];
  for (const item of Array.isArray(keywords) ? keywords : []) {
    const keyword = String(item || "").trim();
    if (keyword && !cleaned.some((existing) => existing.toLowerCase() === keyword.toLowerCase())) cleaned.push(keyword);
  }
  const matched = cleaned.filter((keyword) => normalized.includes(normalizeTaskText(keyword)));
  const missing = cleaned.filter((keyword) => !matched.includes(keyword));
  return { matched, missing, passed: matched.length > 0 && (mode !== "all" || missing.length === 0) };
}

function m1ContractIncomplete() {
  return {
    ok: false,
    code: "CONTRACT_INCOMPLETE",
    message: "等待 M1/字段不足：真实候选人结构化字段尚未校准",
  };
}

function probeScore(data) {
  const summary = data && data.dom_summary ? data.dom_summary : {};
  return Number(summary.body_text_length || 0)
    + Number(summary.element_count || 0)
    + Number(data && data.candidate_greet_button_count || 0) * 1000
    + (data && data.filter_panels && data.filter_panels.length ? 500 : 0)
    + (data && data.text_markers && data.text_markers.some((item) => ["\u7b5b\u9009", "\u6253\u62db\u547c", "\u5019\u9009\u4eba", "\u725b\u4eba"].some((keyword) => String(item.text || "").includes(keyword))) ? 250 : 0);
}

function hasBusinessContent(data) {
  const summary = data && data.dom_summary ? data.dom_summary : {};
  const markerText = (data && data.text_markers ? data.text_markers : [])
    .map((item) => String(item.text || ""))
    .join(" ");
  return Number(data && data.candidate_greet_button_count || 0) > 0
    || !!(data && data.filter_panels && data.filter_panels.length)
    || Number(summary.body_text_length || 0) > 300
    || ["\u7b5b\u9009", "\u6253\u62db\u547c"].some((keyword) => markerText.includes(keyword));
}

function shouldLetChildFrameHandle() {
  if (!isTopFrame()) return false;
  const data = probePage();
  return Number((data.dom_summary || {}).iframe_count || 0) > 0 && !hasBusinessContent(data);
}

async function runDirectTask(config) {
  if (directRun) return;
  directRun = true;
  directStopRequested = false;
  const overlay = ensureDirectOverlay();
  const title = overlay.querySelector("[data-boss-overlay-header] span");
  if (title) title.textContent = "插件页面演练已启动";
  try {
    checkRisk();
    reportDirectEvent("applying_filters", "正在自动设置岗位、城市和系统筛选");
    await prepareRecommendations({
      job_search: config.job_search || {},
      system_filters: config.system_filters || {},
    });
    checkDirectStop();
    reportDirectEvent("filters_applied", "系统筛选已提交，正在读取候选人列表");
    const limitValue = Number((config.limits || {}).max_greetings_per_run);
    const limit = Number.isFinite(limitValue) ? Math.max(0, limitValue) : 10;
    const candidates = candidateCards().slice(0, limit);
    if (limit > 0 && !candidates.length) throw new ContractError("筛选后没有找到可读取的候选人");

    for (const candidate of candidates) {
      checkDirectStop();
      reportDirectEvent("candidate_inspected", "正在打开候选人详情并匹配关键词");
      const inspected = await inspectCandidate({ candidate_id: candidate.candidate_id });
      if (!inspected.detail_text || inspected.detail_text.trim().length < 20) {
        throw new ContractError("候选人详情文本不足，已停止避免误判");
      }
      const incomplete = m1ContractIncomplete();
      reportDirectEvent("candidate_skipped", `${incomplete.code}：${incomplete.message}`);
      closeDetail();
    }
    reportDirectEvent("completed", "插件页面演练完成");
  } catch (error) {
    if (error && error.kind === "stopped") reportDirectEvent("stopped", error.message);
    else reportDirectEvent("risk_stopped", (error && error.message) || "页面结构或风控信号异常，已停止");
  } finally {
    directRun = false;
    directStopRequested = false;
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message && message.type === "boss_readonly_calibration_scan") {
    if (!isTopFrame()) return false;
    if (!window.BossDomCalibration || typeof window.BossDomCalibration.scanDomCalibration !== "function") {
      sendResponse({ ok: false, kind: "contract", error: "只读校准模块未加载" });
      return false;
    }
    window.BossDomCalibration.scanDomCalibration(document, window)
      .then((report) => {
        if (!report.privacy_validation_result || !report.privacy_validation_result.ok) {
          sendResponse({
            ok: false,
            kind: "privacy",
            error: "脱敏校准报告未通过隐私校验",
            blocked_categories: report.privacy_validation_result ? report.privacy_validation_result.blocked_categories : [],
          });
          return;
        }
        sendResponse({ ok: true, data: report });
      })
      .catch((error) => sendResponse({
        ok: false,
        kind: error.kind || "contract",
        error: error.message || "只读扫描失败",
      }));
    return true;
  }
  if (message && message.type === "boss_direct_start") {
    if (shouldLetChildFrameHandle()) return false;
    if (directRun) {
      sendResponse({ ok: false, error: "当前页面已有插件演练正在运行" });
      return false;
    }
    sendResponse({ ok: true, started: true });
    runDirectTask(message.config || {});
    return false;
  }
  if (message && message.type === "boss_direct_stop") {
    directStopRequested = true;
    sendResponse({ ok: true, stopping: true });
    return false;
  }
  if (message && message.type === "boss_dom_probe") {
    try {
      const data = probePage();
      if (shouldLetChildFrameHandle()) return false;
      sendResponse({ ok: true, data });
    } catch (error) {
      sendResponse({ ok: false, kind: error.kind || "contract", error: error.message || "页面控件采集失败" });
    }
    return false;
  }
  return false;
});

async function executeCommand(action, payload) {
  if (action === "prepare_recommendations") return prepareRecommendations(payload);
  if (action === "list_candidates") {
    const limit = Number.isFinite(Number(payload.limit)) ? Number(payload.limit) : 10;
    return { candidates: candidateCards().slice(0, Math.max(0, limit)) };
  }
  if (action === "inspect_candidate") return inspectCandidate(payload);
  if (action === "close_detail") return closeDetail();
  if (action === "probe_page") return probePage();
  throw new ContractError(`扩展不支持页面动作：${action}`);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.type !== "boss_task_command") return false;
  if (shouldLetChildFrameHandle()) return false;
  executeCommand(message.action, message.payload || {})
    .then((data) => sendResponse({ ok: true, data }))
    .catch((error) => sendResponse({ ok: false, kind: error.kind || "contract", error: error.message || "页面动作失败" }));
  return true;
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message && message.type === "page_identity") {
    sendResponse({ host: window.location.hostname, title: document.title });
    return false;
  }
  return false;
});

let heartbeatTimer = null;
function sendHeartbeat() {
  try {
    const pending = chrome.runtime.sendMessage({
      type: "page_heartbeat",
      frame: {
        href: safeUrlSummary(window.location.href),
        is_top_frame: isTopFrame(),
        body_text_length: textOf(document.body).length,
        iframe_count: visibleElements("iframe").length,
      },
    });
    if (pending && typeof pending.catch === "function") pending.catch(() => {});
  } catch (_error) {
    // The extension may have been reloaded while this page script was alive.
    if (heartbeatTimer !== null) window.clearInterval(heartbeatTimer);
  }
}

sendHeartbeat();
heartbeatTimer = window.setInterval(sendHeartbeat, 5000);
