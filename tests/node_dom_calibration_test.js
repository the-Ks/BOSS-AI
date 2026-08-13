const assert = require("assert");
const fs = require("fs");
const path = require("path");

const calibration = require("../browser_extension/dom_calibration.js");
const evidence = require("../browser_extension/calibration_evidence.js");
const protocol = require("../browser_extension/screening_protocol.js");

const FIELD_STRUCTURAL_DETECTORS = [
  "LABEL_VALUE_PARENT_CHILD_SLOTS",
  "LABEL_VALUE_SIBLING",
  "SECTION_HEADING_FOLLOWING_REGION",
];
const LAYOUT_SHADOW_DETECTORS = [
  "SAME_CONTAINER_LABEL_VALUE",
  "TOP_COMPOSITE_SUMMARY",
  "HEADING_NESTED_CONTENT_REGION",
];

function unwrapPairedOverlayAfter(envelope) {
  assert.equal(envelope.ok, true);
  assert(envelope.redacted_report, "paired overlay after must return a redacted report envelope");
  return envelope.redacted_report;
}

class FakeElement {
  constructor(tagName, options = {}) {
    this.tagName = String(tagName || "div").toUpperCase();
    this.parentElement = null;
    this.ownerDocument = null;
    this.children = [];
    this._text = String(options.text || "");
    this._rect = options.rect || { width: 100, height: 20 };
    this._style = options.style || {};
    this._pseudoStyle = options.pseudoStyle || {};
    this.disabled = options.disabled === true;
    this.contentDocument = options.contentDocument || null;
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
    getComputedStyle(element, pseudoElement) {
      if (pseudoElement && element && element._pseudoStyle && element._pseudoStyle[pseudoElement]) {
        return {
          display: element._pseudoStyle[pseudoElement].display || "block",
          visibility: element._pseudoStyle[pseudoElement].visibility || "visible",
          opacity: element._pseudoStyle[pseudoElement].opacity || "1",
          content: element._pseudoStyle[pseudoElement].content || "\"\"",
          width: element._pseudoStyle[pseudoElement].width || "0px",
          height: element._pseudoStyle[pseudoElement].height || "0px",
          borderBottomWidth: element._pseudoStyle[pseudoElement].borderBottomWidth || "0px",
        };
      }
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
  const top = index * 140;
  const rect = hidden ? { left: 0, top, right: 0, bottom: top, width: 0, height: 0 } : { left: 20, top, right: 340, bottom: top + 120, width: 320, height: 120 };
  const childRect = hidden ? { left: 0, top, right: 0, bottom: top, width: 0, height: 0 } : { left: 32, top: top + 8, right: 172, bottom: top + 26, width: 140, height: 18 };
  const buttonRect = hidden || options.hiddenButton === true
    ? { left: 0, top, right: 0, bottom: top, width: 0, height: 0 }
    : { left: 240, top: top + 76, right: 320, bottom: top + 108, width: 80, height: 32 };
  const tagCount = Number(options.tagCount || 0);
  const timelineCount = Number(options.timelineCount || 0);
  const children = [
    new FakeElement("div", { className: "candidate-title", text: "MASKED_TITLE", rect: childRect }),
    new FakeElement("span", { className: "candidate-education", text: "MASKED_EDUCATION", rect: childRect }),
    new FakeElement("span", { className: "candidate-experience", text: "MASKED_EXPERIENCE", rect: childRect }),
    new FakeElement("span", { className: "candidate-salary", text: "MASKED_SALARY", rect: childRect }),
    new FakeElement("div", {
      className: "skill-tag-region",
      rect: { left: 32, top: top + 34, right: 220, bottom: top + 58, width: 188, height: 24 },
      children: Array.from({ length: tagCount }, (_item, tagIndex) => new FakeElement("span", {
        className: "tag-item",
        text: `MASKED_TAG_${tagIndex}`,
        rect: { left: 32 + tagIndex * 42, top: top + 36, right: 68 + tagIndex * 42, bottom: top + 54, width: 36, height: 18 },
      })),
    }),
    new FakeElement("div", {
      className: "timeline-region",
      rect: { left: 32, top: top + 60, right: 220, bottom: top + 110, width: 188, height: 50 },
      children: Array.from({ length: timelineCount }, (_item, timelineIndex) => new FakeElement("div", {
        className: "timeline-item",
        text: `MASKED_TIMELINE_${timelineIndex}`,
        rect: { left: 32, top: top + 62 + timelineIndex * 16, right: 180, bottom: top + 76 + timelineIndex * 16, width: 148, height: 14 },
      })),
    }),
  ];
  if (options.withButton !== false) {
    children.push(new FakeElement("button", {
      className: "greet-button",
      text: "打招呼",
      rect: buttonRect,
      style: options.hiddenButton === true ? { display: "none" } : {},
    }));
  }
  return new FakeElement("article", {
    className: options.className || "candidate-card",
    attrs: options.vueScoped ? { "data-v-anonymous": "fixture" } : {},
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
      hiddenButton: options.hiddenButtonIndex === index,
      tagCount: typeof options.tagCount === "function" ? options.tagCount(index) : options.tagCount,
      timelineCount: typeof options.timelineCount === "function" ? options.timelineCount(index) : options.timelineCount,
      vueScoped: options.vueScoped === true,
    })),
  });
}

function makeDetailLikeListCard(index = 0) {
  return new FakeElement("article", {
    className: "candidate-detail-card profile-detail result-card",
    rect: { left: 20, top: index * 148, right: 420, bottom: index * 148 + 132, width: 400, height: 132 },
    children: [
      makeFieldRow("expected-title", "summary-value", "期望", "岗位"),
      makeFieldRow("education", "summary-value", "学历", "本科"),
      makeFieldRow("experience", "summary-value", "经验", "3-5年"),
      makeFieldRow("salary", "summary-value", "薪资", "20-30K"),
      new FakeElement("button", {
        className: "greet-button",
        text: "联系",
        rect: { left: 330, top: index * 148 + 80, right: 390, bottom: index * 148 + 112, width: 60, height: 32 },
      }),
    ],
  });
}

function makeDetailLikePureList(cardCount = 3) {
  return new FakeElement("section", {
    className: "candidate-list",
    rect: { width: 460, height: cardCount * 148 + 20 },
    children: Array.from({ length: cardCount }, (_item, index) => makeDetailLikeListCard(index)),
  });
}

function makeAnonymousListItem(index, options = {}) {
  const hidden = options.hidden === true;
  const top = index * 150;
  const liRect = hidden ? { left: 0, top, right: 0, bottom: top, width: 0, height: 0 } : { left: 20, top, right: 420, bottom: top + 136, width: 400, height: 136 };
  const cardRect = hidden ? { left: 0, top, right: 0, bottom: top, width: 0, height: 0 } : { left: 28, top: top + 8, right: 412, bottom: top + 128, width: 384, height: 120 };
  const tagCount = typeof options.tagCount === "function" ? options.tagCount(index) : Number(options.tagCount || 2);
  const timelineCount = typeof options.timelineCount === "function" ? options.timelineCount(index) : Number(options.timelineCount || 2);
  const children = [
    new FakeElement("div", {
      className: "content-columns",
      rect: { left: 36, top: top + 16, right: 290, bottom: top + 112, width: 254, height: 96 },
      children: [
        new FakeElement("div", { className: "summary-block", text: `MASKED_SUMMARY_${index}`, rect: { left: 36, top: top + 20, right: 260, bottom: top + 42, width: 224, height: 22 } }),
        options.optionalMissing === true ? null : new FakeElement("div", { className: "optional-block", text: `MASKED_OPTIONAL_${index}`, rect: { left: 36, top: top + 44, right: 260, bottom: top + 62, width: 224, height: 18 } }),
        new FakeElement("div", {
          className: "tag-cluster",
          rect: { left: 36, top: top + 66, right: 250, bottom: top + 86, width: 214, height: 20 },
          children: Array.from({ length: tagCount }, (_item, tagIndex) => new FakeElement("span", {
            className: "tag-chip",
            text: `MASKED_TAG_${index}_${tagIndex}`,
            rect: { left: 36 + tagIndex * 36, top: top + 66, right: 68 + tagIndex * 36, bottom: top + 84, width: 32, height: 18 },
          })),
        }),
      ],
    }),
    new FakeElement("div", {
      className: "timeline-column",
      rect: { left: 292, top: top + 16, right: 344, bottom: top + 112, width: 52, height: 96 },
      children: Array.from({ length: timelineCount }, (_item, timelineIndex) => new FakeElement("div", {
        className: "timeline-node",
        text: `MASKED_STEP_${index}_${timelineIndex}`,
        rect: { left: 300, top: top + 20 + timelineIndex * 20, right: 340, bottom: top + 36 + timelineIndex * 20, width: 40, height: 16 },
      })),
    }),
  ].filter(Boolean);
  if (options.withButton !== false) {
    children.push(new FakeElement("div", {
      className: "action-side",
      rect: { left: 348, top: top + 70, right: 404, bottom: top + 112, width: 56, height: 42 },
      children: [new FakeElement("button", {
        className: "action-anchor",
        text: "联系",
        rect: options.hiddenButton === true
          ? { left: 0, top, right: 0, bottom: top, width: 0, height: 0 }
          : { left: 352, top: top + 76, right: 398, bottom: top + 108, width: 46, height: 32 },
        style: options.hiddenButton === true ? { display: "none" } : {},
      })],
    }));
  }
  return new FakeElement("li", {
    className: options.itemClassName || "result-item",
    attrs: options.attrs || {},
    rect: liRect,
    children: [
      new FakeElement("div", {
        className: options.cardClassName || `result-card css-type-${(index % 3) + 1}`,
        rect: cardRect,
        children,
      }),
    ],
  });
}

function makeAnonymousListOwner(cardCount = 5, options = {}) {
  return new FakeElement("section", {
    className: options.sceneClassName || "scene-a-list",
    attrs: options.sceneId ? { id: options.sceneId } : {},
    rect: { left: 0, top: 0, right: 460, bottom: cardCount * 150 + 40, width: 460, height: cardCount * 150 + 40 },
    children: [
      new FakeElement("nav", {
        className: "utility-menu",
        rect: { left: 0, top: 0, right: 120, bottom: 30, width: 120, height: 30 },
        children: [new FakeElement("ul", {
          className: "menu-owner",
          rect: { left: 0, top: 0, right: 120, bottom: 30, width: 120, height: 30 },
          children: Array.from({ length: 3 }, (_item, index) => new FakeElement("li", {
            className: "menu-item",
            text: `MASKED_MENU_${index}`,
            rect: { left: index * 40, top: 0, right: index * 40 + 36, bottom: 24, width: 36, height: 24 },
          })),
        })],
      }),
      new FakeElement("div", {
        className: "list-shell",
        rect: { left: 12, top: 40, right: 440, bottom: cardCount * 150 + 40, width: 428, height: cardCount * 150 },
        children: [new FakeElement("ul", {
          className: "item-owner",
          rect: { left: 16, top: 44, right: 430, bottom: cardCount * 150 + 36, width: 414, height: cardCount * 150 - 8 },
          children: Array.from({ length: cardCount }, (_item, index) => makeAnonymousListItem(index, {
            withButton: options.withoutButtonIndex !== index,
            hidden: options.hiddenIndex === index,
            hiddenButton: options.hiddenButtonIndex === index,
            optionalMissing: typeof options.optionalMissing === "function" ? options.optionalMissing(index) : false,
            tagCount: typeof options.tagCount === "function" ? options.tagCount(index) : options.tagCount,
            timelineCount: typeof options.timelineCount === "function" ? options.timelineCount(index) : options.timelineCount,
            attrs: options.itemAttrs || {},
          })),
        })],
      }),
    ],
  });
}

function makeSceneTabs(activeScenes = [], options = {}) {
  const activeSet = new Set(Array.isArray(activeScenes) ? activeScenes : [activeScenes].filter(Boolean));
  const parentActiveSet = new Set(Array.isArray(options.parentActiveScenes) ? options.parentActiveScenes : [options.parentActiveScene].filter(Boolean));
  const childActiveSet = new Set(Array.isArray(options.childActiveScenes) ? options.childActiveScenes : [options.childActiveScene].filter(Boolean));
  const pseudoActiveSet = new Set(Array.isArray(options.pseudoActiveScenes) ? options.pseudoActiveScenes : [options.pseudoActiveScene].filter(Boolean));
  const includeAria = options.includeAria !== false;
  const includeActiveClass = options.includeActiveClass !== false;
  const tabFor = (scene, label, index) => {
    const active = activeSet.has(scene);
    const childActive = childActiveSet.has(scene);
    const pseudoActive = pseudoActiveSet.has(scene);
    const sceneClass = scene === "CURRENT_JOB_RECOMMENDED" ? "scene-a-tab" : "scene-b-tab";
    const extraClass = typeof options.extraClassForScene === "function" ? ` ${options.extraClassForScene(scene)}` : "";
    const tab = new FakeElement("button", {
      className: `candidate-scene-tab ${sceneClass}${active && includeActiveClass ? " is-active" : ""}${extraClass}`,
      text: label,
      attrs: {
        role: "tab",
        ...(includeAria ? { "aria-selected": active ? "true" : "false" } : {}),
      },
      rect: { left: 20 + index * 84, top: 0, right: 96 + index * 84, bottom: 28, width: 76, height: 28 },
      pseudoStyle: pseudoActive ? {
        "::after": { display: "block", visibility: "visible", opacity: "1", content: "\"\"", width: "32px", height: "2px" },
      } : {},
      children: childActive ? [new FakeElement("span", {
        className: "tab-indicator is-current",
        rect: { left: 24 + index * 84, top: 24, right: 88 + index * 84, bottom: 28, width: 64, height: 4 },
      })] : [],
    });
    if (!parentActiveSet.has(scene)) return tab;
    return new FakeElement("div", {
      className: "scene-shell is-selected",
      rect: { left: 18 + index * 84, top: 0, right: 98 + index * 84, bottom: 30, width: 80, height: 30 },
      children: [tab],
    });
  };
  return new FakeElement("nav", {
    className: "candidate-scene-tabs",
    attrs: options.navRole === false ? {} : { role: "tablist" },
    rect: { left: 16, top: 0, right: 210, bottom: 34, width: 194, height: 34 },
    children: [
      tabFor("CURRENT_JOB_RECOMMENDED", "scene-a", 0),
      tabFor("CURRENT_JOB_LATEST", "scene-b", 1),
    ],
  });
}

function makeFieldRow(labelClassName, valueClassName, labelText, valueText) {
  return new FakeElement("div", {
    className: `${labelClassName}-row detail-field-row`,
    rect: { width: 240, height: 24 },
    children: [
      new FakeElement("span", { className: `${labelClassName}-label`, text: labelText, rect: { width: 60, height: 18 } }),
      new FakeElement("span", { className: valueClassName, text: valueText, rect: { width: 120, height: 18 } }),
    ],
  });
}

function detailFieldNodes() {
  return [
    new FakeElement("h2", { className: "detail-current-title", text: "职位", rect: { width: 160, height: 24 } }),
    makeFieldRow("expected-title", "detail-expected-title", "期望", "岗位"),
    makeFieldRow("location", "detail-location", "地点", "地区"),
    makeFieldRow("education", "detail-education", "学历", "本科"),
    makeFieldRow("experience", "detail-experience", "经验", "3-5年"),
    makeFieldRow("salary", "detail-salary", "薪资", "20-30K"),
    new FakeElement("section", { className: "detail-summary", text: "经历结构摘要字段，仅用于离线夹具。", rect: { width: 260, height: 80 } }),
    new FakeElement("div", {
      className: "detail-skill-list",
      rect: { width: 220, height: 32 },
      children: [
        new FakeElement("span", { className: "detail-skill-chip", text: "技能", rect: { width: 40, height: 18 } }),
        new FakeElement("span", { className: "detail-skill-chip", text: "标签", rect: { width: 40, height: 18 } }),
      ],
    }),
  ];
}

function detailActionButton(text = "操作") {
  return new FakeElement("button", { className: "greet-button", text, rect: { width: 88, height: 32 } });
}

function makeDetail() {
  return new FakeElement("aside", {
    className: "candidate-detail current expect location education work-year salary summary skill",
    rect: { width: 360, height: 500 },
    children: [...detailFieldNodes(), detailActionButton()],
  });
}

function makeDetailRootChain() {
  const narrow = new FakeElement("div", {
    className: "candidate-detail-narrow",
    rect: { width: 220, height: 90 },
    children: [
      new FakeElement("h3", { className: "detail-current-title", text: "职位", rect: { width: 120, height: 20 } }),
      detailActionButton("操作"),
    ],
  });
  const selected = new FakeElement("div", {
    className: "candidate-detail-inner",
    rect: { width: 300, height: 420 },
    children: [...detailFieldNodes(), narrow],
  });
  const middle = new FakeElement("div", {
    className: "candidate-detail-middle",
    rect: { width: 320, height: 460 },
    children: [selected],
  });
  return new FakeElement("aside", {
    className: "candidate-detail-outer",
    attrs: { "data-type": "anonymous-fixture" },
    rect: { width: 360, height: 500 },
    children: [middle],
  });
}

function makeSharedGenericDetail() {
  return new FakeElement("aside", {
    className: "candidate-detail modal-panel current position expect location education work-year salary summary skill",
    rect: { width: 360, height: 220 },
    children: [
      new FakeElement("div", { className: "candidate title summary skill", text: "通用短文本", rect: { width: 180, height: 24 } }),
      detailActionButton("操作"),
    ],
  });
}

function makeMultipleCurrentTitleDetail() {
  return new FakeElement("aside", {
    className: "candidate-detail",
    rect: { width: 360, height: 260 },
    children: [
      new FakeElement("div", { className: "detail-current-title", text: "职位", rect: { width: 160, height: 24 } }),
      new FakeElement("div", { className: "detail-current-title", text: "岗位", rect: { width: 160, height: 24 } }),
      detailActionButton("操作"),
    ],
  });
}

function makeShapeOnlyDetail() {
  return new FakeElement("aside", {
    className: "candidate-detail",
    rect: { width: 360, height: 220 },
    children: [
      new FakeElement("div", { className: "anonymous-slot", text: "本科", rect: { width: 120, height: 18 } }),
      new FakeElement("div", { className: "anonymous-slot", text: "20-30K", rect: { width: 120, height: 18 } }),
      detailActionButton("操作"),
    ],
  });
}

function makeParentSlotRow(labelText, valueText, options = {}) {
  const top = Number(options.top || 0);
  return new FakeElement("div", {
    className: options.className || "anonymous-row",
    text: labelText,
    rect: { left: 20, top, right: 320, bottom: top + 28, width: 300, height: 28 },
    children: [
      new FakeElement("span", {
        className: options.valueClassName || "anonymous-value",
        text: valueText,
        rect: { left: 120, top: top + 4, right: 280, bottom: top + 24, width: 160, height: 20 },
      }),
    ],
  });
}

function makeSectionBlock(headingText, bodyElement, options = {}) {
  const top = Number(options.top || 0);
  return new FakeElement("section", {
    className: options.className || "anonymous-section",
    rect: { left: 20, top, right: 340, bottom: top + 110, width: 320, height: 110 },
    children: [
      new FakeElement("h3", { className: "anonymous-heading", text: headingText, rect: { left: 24, top: top + 4, right: 220, bottom: top + 24, width: 196, height: 20 } }),
      bodyElement,
    ],
  });
}

function makeGenericStructuredDetail(options = {}) {
  const metaRows = [
    makeParentSlotRow("学历", "本科", { top: 112 }),
    makeParentSlotRow("经验", "3-5年", { top: 144 }),
    makeParentSlotRow("地点", "地区", { top: 176 }),
  ];
  if (options.reorderedMeta === true) {
    metaRows.reverse();
  }
  return new FakeElement("aside", {
    className: "candidate-detail",
    rect: { width: 380, height: 720 },
    children: [
      makeParentSlotRow("当前职位", "岗位", { top: 8 }),
      makeSectionBlock("求职期望", new FakeElement("div", {
        className: "anonymous-expectation-slots",
        rect: { left: 24, top: 42, right: 330, bottom: 106, width: 306, height: 64 },
        children: [
          makeParentSlotRow("期望职位", "岗位", { top: 46 }),
          makeParentSlotRow("期望薪资", "20-30K", { top: 78 }),
        ],
      }), { top: 36 }),
      new FakeElement("section", {
        className: "anonymous-meta",
        rect: { left: 20, top: 108, right: 340, bottom: 212, width: 320, height: 104 },
        children: metaRows,
      }),
      makeSectionBlock("个人优势", new FakeElement("div", {
        className: "anonymous-narrative",
        text: "这是一段匿名合成的较长经历结构描述，用于验证 section heading 到 bounded region 的结构关系。",
        rect: { left: 24, top: 238, right: 330, bottom: 304, width: 306, height: 66 },
      }), { top: 216 }),
      makeSectionBlock("技能", new FakeElement("ul", {
        className: "anonymous-chip-list",
        rect: { left: 24, top: 338, right: 330, bottom: 374, width: 306, height: 36 },
        children: [
          new FakeElement("li", { className: "anonymous-chip", text: "技能", rect: { left: 28, top: 342, right: 80, bottom: 364, width: 52, height: 22 } }),
          new FakeElement("li", { className: "anonymous-chip", text: "标签", rect: { left: 88, top: 342, right: 140, bottom: 364, width: 52, height: 22 } }),
        ],
      }), { top: 316 }),
      detailActionButton("操作"),
    ],
  });
}

function makeCandidateVisibleFieldsDetail(options = {}) {
  const includeSensitive = options.includeSensitive !== false;
  const workExperience = (company, role, department, tenure, description, skills, top) => new FakeElement("article", {
    className: "anonymous-work-experience",
    rect: { left: 24, top, right: 350, bottom: top + 150, width: 326, height: 150 },
    children: [
      makeParentSlotRow("公司", company, { top: top + 8 }),
      makeParentSlotRow("职位", role, { top: top + 40 }),
      makeParentSlotRow("部门", department, { top: top + 72 }),
      makeParentSlotRow("任职时间", tenure, { top: top + 104 }),
      makeParentSlotRow("工作内容", description, { top: top + 136 }),
      new FakeElement("ul", {
        className: "anonymous-skill-tags",
        rect: { left: 28, top: top + 170, right: 340, bottom: top + 196, width: 312, height: 26 },
        children: skills.map((skill, index) => new FakeElement("li", {
          className: "anonymous-skill",
          text: skill,
          rect: { left: 28 + index * 60, top: top + 174, right: 80 + index * 60, bottom: top + 192, width: 52, height: 18 },
        })),
      }),
    ],
  });
  const selfDescription = includeSensitive
    ? "负责业务平台建设，微信: synthetic_wx_001，邮箱 test@example.com，手机号 13800000000，Token abc123"
    : "负责业务平台建设，能独立推进需求落地。";
  return new FakeElement("aside", {
    className: "candidate-detail",
    rect: { width: 420, height: 980 },
    children: [
      makeParentSlotRow("姓名", "合成候选人甲", { top: 8 }),
      makeParentSlotRow("活跃状态", "刚刚活跃", { top: 40 }),
      makeParentSlotRow("年龄", "29岁", { top: 72 }),
      makeParentSlotRow("学历", "本科", { top: 104 }),
      makeParentSlotRow("工作年限", "5年", { top: 136 }),
      makeParentSlotRow("求职状态", "离职-随时到岗", { top: 168 }),
      makeParentSlotRow("当前职位", "后端工程师", { top: 200 }),
      makeSectionBlock("个人优势", new FakeElement("p", {
        className: "anonymous-description",
        text: selfDescription,
        rect: { left: 24, top: 238, right: 350, bottom: 300, width: 326, height: 62 },
      }), { top: 228 }),
      makeSectionBlock("求职期望", new FakeElement("div", {
        className: "anonymous-expectation",
        rect: { left: 24, top: 330, right: 350, bottom: 470, width: 326, height: 140 },
        children: [
          makeParentSlotRow("期望城市", "深圳", { top: 338 }),
          makeParentSlotRow("期望岗位", "后端开发", { top: 370 }),
          makeParentSlotRow("期望行业", "企业服务", { top: 402 }),
          makeParentSlotRow("期望薪资", "20-30K", { top: 434 }),
        ],
      }), { top: 320 }),
      makeSectionBlock("工作经历", new FakeElement("div", {
        className: "anonymous-work-list",
        rect: { left: 24, top: 500, right: 370, bottom: 900, width: 346, height: 400 },
        children: [
          workExperience("合成科技有限公司", "后端工程师", "平台部", "2020.01-2022.12", "负责订单系统建设", ["Python", "SQL"], 508),
          workExperience("合成云服务公司", "高级后端工程师", "", "2023.01-至今", "负责服务稳定性建设", ["Go", "微服务"], 710),
        ],
      }), { top: 490, className: "anonymous-work-section" }),
      detailActionButton("操作"),
    ],
  });
}

function makeSectionedRealDomLikeCandidateVisibleFieldsDetail(options = {}) {
  const leakyWrapper = new FakeElement("div", {
    className: "anonymous-leaky-wrapper",
    text: options.withLeakyExpectationLabel === false ? "" : "期望城市",
    rect: { left: 16, top: 250, right: 390, bottom: 820, width: 374, height: 570 },
    children: [
      makeSectionBlock("求职期望", new FakeElement("div", {
        className: "anonymous-expectation-region",
        rect: { left: 24, top: 280, right: 360, bottom: 420, width: 336, height: 140 },
        children: [
          makeParentSlotRow("期望城市", "深圳", { top: 288 }),
          makeParentSlotRow("期望岗位", "后端开发", { top: 320 }),
          makeParentSlotRow("期望行业", "企业服务", { top: 352 }),
          makeParentSlotRow("期望薪资", "20-30K", { top: 384 }),
        ],
      }), { top: 264 }),
      makeSectionBlock("工作经历", new FakeElement("div", {
        className: "anonymous-work-region",
        rect: { left: 24, top: 450, right: 360, bottom: 600, width: 336, height: 150 },
        children: [
          new FakeElement("article", {
            className: "anonymous-work-card",
            rect: { left: 28, top: 460, right: 350, bottom: 590, width: 322, height: 130 },
            children: [
              makeParentSlotRow("公司", "合成科技有限公司", { top: 468 }),
              makeParentSlotRow("职位", "后端工程师", { top: 500 }),
              makeParentSlotRow("任职时间", "2021.03-2024.06", { top: 532 }),
              makeParentSlotRow("工作内容", "负责订单系统建设", { top: 564 }),
            ],
          }),
        ],
      }), { top: 434 }),
      makeSectionBlock("教育经历", new FakeElement("div", {
        className: "anonymous-education-region",
        rect: { left: 24, top: 630, right: 360, bottom: 735, width: 336, height: 105 },
        children: [
          makeParentSlotRow("学校", "合成大学", { top: 638 }),
          makeParentSlotRow("专业", "计算机科学与技术", { top: 670 }),
          makeParentSlotRow("学历", "本科", { top: 702 }),
          makeParentSlotRow("时间", "2019-2023", { top: 734 }),
        ],
      }), { top: 614 }),
    ],
  });
  return new FakeElement("aside", {
    className: "candidate-detail modal-panel current position expect location education work-year salary summary skill",
    rect: { left: 0, top: 0, right: 420, bottom: 900, width: 420, height: 900 },
    children: [
      makeParentSlotRow("姓名", "合成候选人丁", { top: 8 }),
      makeParentSlotRow("活跃状态", "今日活跃", { top: 40 }),
      makeParentSlotRow("年龄", "28岁", { top: 72 }),
      makeParentSlotRow("学历", "本科", { top: 104 }),
      makeParentSlotRow("工作年限", "5年", { top: 136 }),
      makeParentSlotRow("求职状态", "在职-考虑机会", { top: 168 }),
      makeParentSlotRow("当前职位", "后端工程师", { top: 200 }),
      makeSectionBlock("个人优势", new FakeElement("p", {
        className: "anonymous-description",
        text: "负责业务平台建设，能独立推进需求落地。",
        rect: { left: 24, top: 236, right: 350, bottom: 248, width: 326, height: 12 },
      }), { top: 220 }),
      leakyWrapper,
      detailActionButton("操作"),
    ],
  });
}

function makeEducationOnlyCandidateVisibleFieldsDetail() {
  return new FakeElement("aside", {
    className: "candidate-detail modal-panel current position education",
    rect: { left: 0, top: 0, right: 420, bottom: 460, width: 420, height: 460 },
    children: [
      makeParentSlotRow("姓名", "合成候选人戊", { top: 8 }),
      makeParentSlotRow("学历", "本科", { top: 40 }),
      makeSectionBlock("教育经历", new FakeElement("div", {
        className: "anonymous-education-region",
        rect: { left: 24, top: 100, right: 360, bottom: 240, width: 336, height: 140 },
        children: [
          makeParentSlotRow("学校", "深圳合成大学", { top: 108 }),
          makeParentSlotRow("专业", "计算机科学与技术", { top: 140 }),
          makeParentSlotRow("学历", "本科", { top: 172 }),
          makeParentSlotRow("时间", "2019-2023", { top: 204 }),
        ],
      }), { top: 84 }),
      detailActionButton("操作"),
    ],
  });
}

function makeEducationLeakyExpectationLabelDetail() {
  return new FakeElement("aside", {
    className: "candidate-detail modal-panel current position education",
    rect: { left: 0, top: 0, right: 420, bottom: 460, width: 420, height: 460 },
    children: [
      makeParentSlotRow("姓名", "合成候选人己", { top: 8 }),
      new FakeElement("div", {
        className: "anonymous-cross-section-shell",
        text: "期望城市",
        rect: { left: 20, top: 84, right: 390, bottom: 260, width: 370, height: 176 },
        children: [
          makeSectionBlock("教育经历", new FakeElement("div", {
            className: "anonymous-education-region",
            rect: { left: 24, top: 100, right: 360, bottom: 240, width: 336, height: 140 },
            children: [
              new FakeElement("div", {
                className: "anonymous-education-copy",
                text: "计算机科学与技术 · 本科 · 2019-2023",
                rect: { left: 28, top: 112, right: 340, bottom: 134, width: 312, height: 22 },
              }),
            ],
          }), { top: 84 }),
        ],
      }),
      detailActionButton("操作"),
    ],
  });
}

function makeNestedNoisyCandidateVisibleFieldsDetail() {
  const nestedText = (text, top = 0, className = "anonymous-copy") => new FakeElement("div", {
    className,
    rect: { left: 24, top, right: 330, bottom: top + 22, width: 306, height: 22 },
    children: [
      new FakeElement("span", {
        className: "anonymous-inline",
        text,
        rect: { left: 28, top: top + 2, right: 310, bottom: top + 20, width: 282, height: 18 },
      }),
    ],
  });
  const noisyRow = (label, value, top) => new FakeElement("div", {
    className: "anonymous-noisy-row",
    rect: { left: 20, top, right: 360, bottom: top + 30, width: 340, height: 30 },
    children: [
      nestedText(label, top + 2, "anonymous-left-cell"),
      new FakeElement("span", { className: "anonymous-separator", text: "：", rect: { left: 108, top: top + 4, right: 118, bottom: top + 22, width: 10, height: 18 } }),
      nestedText(value, top + 2, "anonymous-right-cell"),
      new FakeElement("span", { className: "anonymous-noise", text: "·", rect: { left: 318, top: top + 4, right: 326, bottom: top + 22, width: 8, height: 18 } }),
    ],
  });
  const section = (heading, body, top) => new FakeElement("section", {
    className: "anonymous-block",
    rect: { left: 18, top, right: 378, bottom: top + 150, width: 360, height: 150 },
    children: [
      new FakeElement("div", {
        className: "anonymous-caption",
        rect: { left: 22, top: top + 4, right: 340, bottom: top + 28, width: 318, height: 24 },
        children: [new FakeElement("span", { className: "anonymous-caption-text", text: heading, rect: { left: 24, top: top + 6, right: 220, bottom: top + 24, width: 196, height: 18 } })],
      }),
      body,
    ],
  });
  const workCard = (company, role, department, tenure, description, skills, top) => new FakeElement("article", {
    className: "anonymous-history-card",
    rect: { left: 24, top, right: 362, bottom: top + 180, width: 338, height: 180 },
    children: [
      noisyRow("公司", company, top + 4),
      noisyRow("职位", role, top + 34),
      noisyRow("部门", department, top + 64),
      noisyRow("任职时间", tenure, top + 94),
      noisyRow("工作内容", description, top + 124),
      new FakeElement("div", {
        className: "anonymous-token-area",
        rect: { left: 28, top: top + 154, right: 340, bottom: top + 178, width: 312, height: 24 },
        children: skills.map((skill, index) => nestedText(skill, top + 156, `anonymous-token-${index}`)),
      }),
    ],
  });
  const noiseNodes = Array.from({ length: 20 }, (_item, index) => new FakeElement("div", {
    className: "anonymous-layout-node",
    rect: { left: 380, top: 10 + index * 8, right: 398, bottom: 18 + index * 8, width: 18, height: 8 },
    children: [new FakeElement("span", {
      className: "anonymous-layout-mark",
      text: `MASKED_LAYOUT_${index}`,
      rect: { left: 382, top: 10 + index * 8, right: 396, bottom: 18 + index * 8, width: 14, height: 8 },
    })],
  }));
  return new FakeElement("aside", {
    className: "candidate-detail modal-panel current position expect location education work-year salary summary skill",
    rect: { left: 0, top: 0, right: 420, bottom: 1120, width: 420, height: 1120 },
    children: [
      noisyRow("姓名", "合成候选人丙", 8),
      noisyRow("活跃状态", "今日活跃", 40),
      noisyRow("年龄", "31岁", 72),
      noisyRow("学历", "本科", 104),
      noisyRow("工作年限", "6年", 136),
      noisyRow("求职状态", "在职-考虑机会", 168),
      noisyRow("当前职位", "数据工程师", 200),
      section("个人优势", nestedText("负责匿名数据平台建设，能推进复杂需求落地。", 250, "anonymous-paragraph"), 236),
      section("求职期望", new FakeElement("div", {
        className: "anonymous-intent-box",
        rect: { left: 24, top: 414, right: 360, bottom: 550, width: 336, height: 136 },
        children: [
          noisyRow("期望城市", "广州", 420),
          noisyRow("期望岗位", "数据开发", 452),
          noisyRow("期望行业", "企业软件", 484),
          noisyRow("期望薪资", "25-35K", 516),
        ],
      }), 392),
      section("工作经历", new FakeElement("div", {
        className: "anonymous-history-list",
        rect: { left: 24, top: 588, right: 370, bottom: 976, width: 346, height: 388 },
        children: [
          workCard("合成数据有限公司", "数据工程师", "数据平台部", "2021.03-2023.08", "负责离线数仓建设", ["Python", "SQL"], 594),
          workCard("合成智能公司", "高级数据工程师", "", "2023.09-至今", "负责指标平台稳定性建设", ["Spark", "调度"], 782),
        ],
      }), 566),
      section("技能", new FakeElement("div", {
        className: "anonymous-token-wrap",
        rect: { left: 24, top: 1010, right: 360, bottom: 1060, width: 336, height: 50 },
        children: [
          nestedText("Python", 1014, "anonymous-token"),
          nestedText("SQL", 1014, "anonymous-token"),
          nestedText("数据仓库", 1014, "anonymous-token"),
        ],
      }), 986),
      ...noiseNodes,
      detailActionButton("操作"),
    ],
  });
}

function makeNestedSectionHeading(label, top) {
  return new FakeElement("div", {
    className: "anonymous-section-toolbar",
    rect: { left: 22, top, right: 360, bottom: top + 28, width: 338, height: 28 },
    children: [
      new FakeElement("span", { className: "anonymous-icon", text: "·", rect: { left: 24, top: top + 6, right: 32, bottom: top + 20, width: 8, height: 14 } }),
      new FakeElement("div", {
        className: "anonymous-heading-shell",
        rect: { left: 38, top: top + 4, right: 180, bottom: top + 24, width: 142, height: 20 },
        children: [
          new FakeElement("div", {
            className: "anonymous-heading-inner",
            rect: { left: 40, top: top + 5, right: 178, bottom: top + 23, width: 138, height: 18 },
            children: [new FakeElement("span", { className: "anonymous-heading-leaf", text: label, rect: { left: 42, top: top + 6, right: 176, bottom: top + 22, width: 134, height: 16 } })],
          }),
        ],
      }),
      new FakeElement("button", { className: "anonymous-action", text: "展开", rect: { left: 300, top: top + 4, right: 348, bottom: top + 24, width: 48, height: 20 } }),
    ],
  });
}

function makeNestedSectionBlock(label, bodyElement, top) {
  return new FakeElement("section", {
    className: "anonymous-real-section",
    rect: { left: 18, top, right: 380, bottom: top + 150, width: 362, height: 150 },
    children: [
      makeNestedSectionHeading(label, top + 4),
      new FakeElement("div", {
        className: "anonymous-section-content",
        rect: { left: 24, top: top + 36, right: 370, bottom: top + 144, width: 346, height: 108 },
        children: [bodyElement],
      }),
    ],
  });
}

function makeNestedRealDomSectionDiscoveryDetail() {
  const workCard = new FakeElement("article", {
    className: "anonymous-history-card",
    rect: { left: 28, top: 448, right: 350, bottom: 560, width: 322, height: 112 },
    children: [
      makeParentSlotRow("公司", "合成科技有限公司", { top: 452 }),
      makeParentSlotRow("职位", "后端工程师", { top: 484 }),
      makeParentSlotRow("任职时间", "2021.03-2024.06", { top: 516 }),
      makeParentSlotRow("工作内容", "负责订单系统建设", { top: 548 }),
    ],
  });
  return new FakeElement("aside", {
    className: "candidate-detail modal-panel current position expect location education work-year salary summary skill",
    rect: { left: 0, top: 0, right: 420, bottom: 980, width: 420, height: 980 },
    children: [
      makeParentSlotRow("姓名", "合成候选人庚", { top: 8 }),
      makeParentSlotRow("学历", "本科", { top: 40 }),
      makeParentSlotRow("工作年限", "5年", { top: 72 }),
      makeNestedSectionBlock("个人优势", new FakeElement("p", {
        className: "anonymous-description",
        text: "负责业务平台建设，能独立推进需求落地。",
        rect: { left: 28, top: 144, right: 350, bottom: 178, width: 322, height: 34 },
      }), 104),
      makeNestedSectionBlock("求职期望", new FakeElement("div", {
        className: "anonymous-expectation-region",
        rect: { left: 28, top: 292, right: 350, bottom: 390, width: 322, height: 98 },
        children: [
          makeParentSlotRow("期望城市", "深圳", { top: 296 }),
          makeParentSlotRow("期望岗位", "后端开发", { top: 328 }),
          makeParentSlotRow("期望行业", "企业服务", { top: 360 }),
          makeParentSlotRow("期望薪资", "20-30K", { top: 392 }),
        ],
      }), 252),
      makeNestedSectionBlock("工作经历", new FakeElement("div", {
        className: "anonymous-work-region",
        rect: { left: 28, top: 444, right: 350, bottom: 570, width: 322, height: 126 },
        children: [workCard],
      }), 404),
      makeNestedSectionBlock("项目经历", new FakeElement("div", {
        className: "anonymous-project-region",
        rect: { left: 28, top: 604, right: 350, bottom: 690, width: 322, height: 86 },
        children: [makeParentSlotRow("工作内容", "负责项目交付", { top: 612 })],
      }), 564),
      makeNestedSectionBlock("教育经历", new FakeElement("div", {
        className: "anonymous-education-region",
        rect: { left: 28, top: 764, right: 350, bottom: 878, width: 322, height: 114 },
        children: [
          makeParentSlotRow("学校", "合成大学", { top: 772 }),
          makeParentSlotRow("专业", "计算机科学与技术", { top: 804 }),
          makeParentSlotRow("学历", "本科", { top: 836 }),
          makeParentSlotRow("时间", "2019-2023", { top: 868 }),
        ],
      }), 724),
      detailActionButton("操作"),
    ],
  });
}

function makeV2ExperienceOverviewBranch() {
  const item = (title, body, top) => new FakeElement("li", {
    className: "overview-item",
    rect: { left: 460, top, right: 760, bottom: top + 80, width: 300, height: 80 },
    children: [
      new FakeElement("h3", { className: "overview-item-title", text: title, rect: { left: 470, top: top + 6, right: 690, bottom: top + 26, width: 220, height: 20 } }),
      new FakeElement("p", { className: "overview-item-copy", text: body, rect: { left: 470, top: top + 34, right: 730, bottom: top + 66, width: 260, height: 32 } }),
    ],
  });
  return new FakeElement("aside", {
    className: "experience-overview-side profile-summary",
    rect: { left: 440, top: 0, right: 780, bottom: 620, width: 340, height: 620 },
    children: [
      new FakeElement("div", {
        className: "operation-bar action-panel",
        rect: { left: 450, top: 8, right: 770, bottom: 56, width: 320, height: 48 },
        children: [
          new FakeElement("button", { className: "operation-button", text: "收藏", rect: { left: 460, top: 16, right: 520, bottom: 44, width: 60, height: 28 } }),
          new FakeElement("button", { className: "operation-button", text: "转发", rect: { left: 530, top: 16, right: 590, bottom: 44, width: 60, height: 28 } }),
        ],
      }),
      new FakeElement("h4", { className: "overview-title", text: "经历概览", rect: { left: 460, top: 72, right: 560, bottom: 96, width: 100, height: 24 } }),
      new FakeElement("ul", {
        className: "overview-timeline",
        rect: { left: 452, top: 108, right: 760, bottom: 420, width: 308, height: 312 },
        children: [
          item("合成科技有限公司", "2021.03-2024.06", 116),
          item("高级后端工程师", "2024.07-至今", 208),
          item("合成大学", "本科", 300),
        ],
      }),
    ],
  });
}

function makeV2ExpandedDiagnosticFixture(options = {}) {
  const identityChildren = options.withIdentity === false ? [] : [
    new FakeElement("span", { className: "candidate-name identity-name", text: "合成候选人壬", rect: { left: 24, top: 12, right: 124, bottom: 32, width: 100, height: 20 } }),
    new FakeElement("span", { className: "candidate-age", text: "25岁", rect: { left: 132, top: 12, right: 172, bottom: 32, width: 40, height: 20 } }),
    new FakeElement("span", { className: "candidate-education", text: "本科", rect: { left: 180, top: 12, right: 220, bottom: 32, width: 40, height: 20 } }),
    new FakeElement("span", { className: "candidate-years", text: "2年", rect: { left: 228, top: 12, right: 266, bottom: 32, width: 38, height: 20 } }),
  ];
  const formalSections = options.withFormalSections === false ? [] : [
    makeSectionBlock("期望职位", new FakeElement("div", {
      className: "expectation-main",
      rect: { left: 24, top: 92, right: 390, bottom: 190, width: 366, height: 98 },
      children: [
        makeParentSlotRow("期望城市", "深圳", { top: 100 }),
        makeParentSlotRow("期望岗位", "后端开发", { top: 132 }),
        makeParentSlotRow("期望薪资", "20-30K", { top: 164 }),
      ],
    }), { top: 60 }),
    makeSectionBlock("个人描述", new FakeElement("p", {
      className: "candidate-description-copy",
      text: "负责合成业务系统建设，能独立推进需求落地。",
      rect: { left: 24, top: 232, right: 390, bottom: 292, width: 366, height: 60 },
    }), { top: 200 }),
    makeSectionBlock("工作经历", new FakeElement("div", {
      className: "main-work-list",
      rect: { left: 24, top: 342, right: 410, bottom: 540, width: 386, height: 198 },
      children: [
        new FakeElement("article", {
          className: "main-work-card",
          rect: { left: 28, top: 350, right: 400, bottom: 530, width: 372, height: 180 },
          children: [
            new FakeElement("h3", { className: "work-item-title", text: "合成科技有限公司", rect: { left: 32, top: 358, right: 240, bottom: 378, width: 208, height: 20 } }),
            new FakeElement("h4", { className: "work-item-role", text: "后端工程师", rect: { left: 32, top: 386, right: 180, bottom: 406, width: 148, height: 20 } }),
            makeParentSlotRow("任职时间", "2021.03-2024.06", { top: 414 }),
            makeParentSlotRow("工作内容", "负责订单系统建设", { top: 446 }),
          ],
        }),
      ],
    }), { top: 310 }),
  ];
  const mainDetail = new FakeElement("section", {
    className: "main-detail-branch",
    rect: { left: 0, top: 0, right: 430, bottom: 620, width: 430, height: 620 },
    children: [
      new FakeElement("header", {
        className: "identity-summary candidate-basic",
        rect: { left: 16, top: 4, right: 410, bottom: 48, width: 394, height: 44 },
        children: identityChildren,
      }),
      ...formalSections,
    ],
  });
  const sideBranch = makeV2ExperienceOverviewBranch();
  const surface = new FakeElement("div", {
    className: "candidate-detail-surface",
    rect: { left: 0, top: 0, right: 800, bottom: 660, width: 800, height: 660 },
    children: [mainDetail, sideBranch],
  });
  const appShell = options.withAppShell === false ? null : new FakeElement("main", {
    className: "app-shell page-layout",
    rect: { left: 0, top: 0, right: 1040, bottom: 720, width: 1040, height: 720 },
    children: [
      new FakeElement("nav", { className: "app-nav", text: "导航", rect: { left: 0, top: 0, right: 800, bottom: 40, width: 800, height: 40 } }),
      new FakeElement("section", { className: "candidate-list-wrapper", rect: { left: 0, top: 44, right: 220, bottom: 660, width: 220, height: 616 }, children: [makeAnonymousListItem(0)] }),
      surface,
    ],
  });
  return {
    documentRef: new FakeDocument([appShell || surface], "Anonymous BOSS v2 Fixture"),
    appShell,
    surface,
    mainDetail,
    sideBranch,
  };
}

function assertV2DiagnosticPrivacy(report) {
  const json = JSON.stringify(report);
  [
    "合成候选人壬",
    "合成科技有限公司",
    "合成大学",
    "后端工程师",
    "负责订单系统建设",
    "candidate-detail-surface",
    "identity-summary",
    "overview-timeline",
    "href",
    "src",
    "aria-label",
    "platform-candidate-id",
    "token=secret",
  ].forEach((rawValue) => {
    assert(!json.includes(rawValue), rawValue);
  });
}

function makeLargeParentSectionDiscoveryDetail() {
  return new FakeElement("aside", {
    className: "candidate-detail modal-panel current position expect location education work-year salary summary skill",
    rect: { left: 0, top: 0, right: 440, bottom: 720, width: 440, height: 720 },
    children: [
      makeParentSlotRow("姓名", "合成候选人辛", { top: 8 }),
      new FakeElement("div", {
        className: "anonymous-aggregate-parent",
        text: "求职期望 工作经历 教育经历 深圳 合成科技有限公司 合成大学",
        rect: { left: 16, top: 60, right: 410, bottom: 680, width: 394, height: 620 },
        children: [
          makeNestedSectionBlock("求职期望", new FakeElement("div", {
            className: "anonymous-expectation-region",
            rect: { left: 28, top: 104, right: 360, bottom: 202, width: 332, height: 98 },
            children: [
              makeParentSlotRow("期望城市", "杭州", { top: 108 }),
              makeParentSlotRow("期望岗位", "后端开发", { top: 140 }),
              makeParentSlotRow("期望薪资", "20-30K", { top: 172 }),
            ],
          }), 68),
          makeNestedSectionBlock("工作经历", new FakeElement("div", {
            className: "anonymous-work-region",
            rect: { left: 28, top: 264, right: 360, bottom: 362, width: 332, height: 98 },
            children: [
              makeParentSlotRow("公司", "合成科技有限公司", { top: 268 }),
              makeParentSlotRow("职位", "后端工程师", { top: 300 }),
            ],
          }), 228),
          makeNestedSectionBlock("教育经历", new FakeElement("div", {
            className: "anonymous-education-region",
            rect: { left: 28, top: 424, right: 360, bottom: 522, width: 332, height: 98 },
            children: [
              makeParentSlotRow("学校", "合成大学", { top: 428 }),
              makeParentSlotRow("学历", "本科", { top: 460 }),
              makeParentSlotRow("时间", "2019-2023", { top: 492 }),
            ],
          }), 388),
        ],
      }),
      detailActionButton("操作"),
    ],
  });
}

function makeIntervalFallbackSectionDiscoveryDetail() {
  const title = (label, top) => makeNestedSectionHeading(label, top);
  return new FakeElement("aside", {
    className: "candidate-detail modal-panel current position expect location education work-year salary summary skill",
    rect: { left: 0, top: 0, right: 760, bottom: 520, width: 760, height: 520 },
    children: [
      makeParentSlotRow("姓名", "合成候选人壬", { top: 8 }),
      title("求职期望", 64),
      makeParentSlotRow("期望城市", "成都", { top: 100 }),
      makeParentSlotRow("期望岗位", "后端开发", { top: 132 }),
      makeParentSlotRow("期望薪资", "18-28K", { top: 164 }),
      new FakeElement("div", {
        className: "anonymous-independent-panel",
        rect: { left: 520, top: 116, right: 720, bottom: 150, width: 200, height: 34 },
        children: [new FakeElement("div", {
          className: "anonymous-side-row",
          text: "期望城市",
          rect: { left: 540, top: 120, right: 710, bottom: 148, width: 170, height: 28 },
          children: [new FakeElement("span", {
            className: "anonymous-side-value",
            text: "右栏城市",
            rect: { left: 610, top: 124, right: 700, bottom: 144, width: 90, height: 20 },
          })],
        })],
      }),
      title("工作经历", 220),
      makeParentSlotRow("公司", "合成服务公司", { top: 258 }),
      makeParentSlotRow("职位", "后端工程师", { top: 290 }),
      title("教育经历", 350),
      makeParentSlotRow("学校", "合成学院", { top: 388 }),
      makeParentSlotRow("学历", "本科", { top: 420 }),
      detailActionButton("操作"),
    ],
  });
}

function makeHeaderBoundarySectionDiscoveryDetail() {
  return new FakeElement("aside", {
    className: "candidate-detail modal-panel current position expect education work-year salary",
    rect: { left: 0, top: 0, right: 520, bottom: 360, width: 520, height: 360 },
    children: [
      makeParentSlotRow("姓名", "合成候选人癸", { top: 8 }),
      makeParentSlotRow("学历", "本科", { top: 40 }),
      makeNestedSectionBlock("求职期望", new FakeElement("div", {
        className: "anonymous-expectation-region",
        rect: { left: 28, top: 112, right: 350, bottom: 174, width: 322, height: 62 },
        children: [makeParentSlotRow("期望岗位", "后端开发", { top: 118 })],
      }), 76),
      new FakeElement("div", {
        className: "anonymous-after-first-heading-side-panel",
        rect: { left: 420, top: 210, right: 500, bottom: 238, width: 80, height: 28 },
        children: [new FakeElement("div", {
          className: "anonymous-after-heading-row",
          text: "学历",
          rect: { left: 420, top: 212, right: 500, bottom: 238, width: 80, height: 26 },
          children: [new FakeElement("span", {
            className: "anonymous-after-heading-value",
            text: "硕士",
            rect: { left: 462, top: 216, right: 500, bottom: 234, width: 38, height: 18 },
          })],
        })],
      }),
      detailActionButton("操作"),
    ],
  });
}

function makeRealDomCandidateGenerationDetail() {
  const chip = (text, top, left = 96, className = "anonymous-chip") => new FakeElement("span", {
    className,
    text,
    rect: { left, top, right: left + 96, bottom: top + 20, width: 96, height: 20 },
  });
  const looseSection = (label, children, top) => new FakeElement("div", {
    className: "anonymous-loose-section",
    rect: { left: 18, top, right: 390, bottom: top + 128, width: 372, height: 128 },
    children: [
      makeNestedSectionHeading(label, top + 4),
      new FakeElement("div", {
        className: "anonymous-noisy-section-body",
        rect: { left: 26, top: top + 38, right: 372, bottom: top + 122, width: 346, height: 84 },
        children,
      }),
    ],
  });
  const workCard = (top, company, role, tenure, description) => new FakeElement("article", {
    className: "anonymous-experience-card",
    rect: { left: 30, top, right: 360, bottom: top + 92, width: 330, height: 92 },
    children: [
      new FakeElement("div", { className: "anonymous-company-name", text: company, rect: { left: 34, top: top + 4, right: 260, bottom: top + 24, width: 226, height: 20 } }),
      new FakeElement("div", { className: "anonymous-role-name", text: role, rect: { left: 34, top: top + 28, right: 240, bottom: top + 48, width: 206, height: 20 } }),
      new FakeElement("div", { className: "anonymous-date-range", text: tenure, rect: { left: 34, top: top + 52, right: 180, bottom: top + 72, width: 146, height: 20 } }),
      new FakeElement("p", { className: "anonymous-work-copy", text: description, rect: { left: 34, top: top + 76, right: 350, bottom: top + 92, width: 316, height: 16 } }),
    ],
  });
  return new FakeElement("aside", {
    className: "candidate-detail modal-panel current position expect location education work-year salary summary skill",
    rect: { left: 0, top: 0, right: 430, bottom: 1060, width: 430, height: 1060 },
    children: [
      new FakeElement("header", {
        className: "anonymous-profile-header",
        rect: { left: 18, top: 8, right: 390, bottom: 78, width: 372, height: 70 },
        children: [
          new FakeElement("div", {
            className: "anonymous-name-line",
            rect: { left: 24, top: 12, right: 368, bottom: 40, width: 344, height: 28 },
            children: [
              new FakeElement("h2", { className: "anonymous-candidate-name", text: "合成候选人辰", rect: { left: 28, top: 14, right: 154, bottom: 38, width: 126, height: 24 } }),
              chip("31岁", 16, 168, "anonymous-meta-chip"),
              chip("硕士", 16, 222, "anonymous-meta-chip"),
              chip("8年", 16, 276, "anonymous-meta-chip"),
            ],
          }),
          new FakeElement("div", { className: "anonymous-status-line", text: "在职-考虑机会", rect: { left: 28, top: 44, right: 180, bottom: 64, width: 152, height: 20 } }),
        ],
      }),
      looseSection("期望职位", [
        new FakeElement("div", {
          className: "anonymous-expectation-chip-row",
          rect: { left: 30, top: 122, right: 362, bottom: 150, width: 332, height: 28 },
          children: [
            chip("算法工程师", 126, 34),
            chip("上海", 126, 142),
            chip("35-50K", 126, 210),
          ],
        }),
      ], 82),
      looseSection("个人优势", [
        new FakeElement("div", {
          className: "anonymous-description-shell",
          rect: { left: 30, top: 246, right: 362, bottom: 296, width: 332, height: 50 },
          children: [new FakeElement("p", { className: "anonymous-description-copy", text: "负责合成推荐业务系统建设，能独立推进复杂需求。", rect: { left: 34, top: 250, right: 356, bottom: 292, width: 322, height: 42 } })],
        }),
      ], 206),
      looseSection("工作经历", [
        workCard(372, "合成未来科技有限公司", "算法工程师", "2021.05-至今", "负责推荐系统建设"),
        workCard(468, "合成数据服务公司", "后端工程师", "2018.07-2021.04", "负责数据平台建设"),
      ], 332),
      looseSection("项目经历", [
        new FakeElement("article", {
          className: "anonymous-project-card",
          rect: { left: 30, top: 596, right: 360, bottom: 678, width: 330, height: 82 },
          children: [
            new FakeElement("div", { className: "anonymous-project-name", text: "合成智能推荐平台", rect: { left: 34, top: 600, right: 220, bottom: 620, width: 186, height: 20 } }),
            new FakeElement("div", { className: "anonymous-date-range", text: "2022.01-2023.06", rect: { left: 34, top: 624, right: 180, bottom: 644, width: 146, height: 20 } }),
            new FakeElement("p", { className: "anonymous-project-copy", text: "负责特征服务和排序链路建设", rect: { left: 34, top: 648, right: 350, bottom: 674, width: 316, height: 26 } }),
          ],
        }),
      ], 556),
      looseSection("教育经历", [
        new FakeElement("article", {
          className: "anonymous-education-card",
          rect: { left: 30, top: 724, right: 360, bottom: 820, width: 330, height: 96 },
          children: [
            new FakeElement("div", { className: "anonymous-school-name", text: "合成大学", rect: { left: 34, top: 728, right: 160, bottom: 748, width: 126, height: 20 } }),
            new FakeElement("div", { className: "anonymous-major-name", text: "计算机科学与技术", rect: { left: 34, top: 752, right: 220, bottom: 772, width: 186, height: 20 } }),
            new FakeElement("div", { className: "anonymous-degree-name", text: "硕士", rect: { left: 34, top: 776, right: 90, bottom: 796, width: 56, height: 20 } }),
            new FakeElement("div", { className: "anonymous-date-range", text: "2019-2023", rect: { left: 34, top: 800, right: 180, bottom: 820, width: 146, height: 20 } }),
          ],
        }),
      ], 684),
      detailActionButton("操作"),
    ],
  });
}

function makeHeaderIdentityZoneParserLedgerDetail(options = {}) {
  const top = Number(options.top || 0);
  const token = (text, left, className = "anonymous-identity-token") => new FakeElement("span", {
    className,
    text,
    rect: { left, top: top + 18, right: left + 96, bottom: top + 38, width: 96, height: 20 },
  });
  const identityChildren = options.inlineSummary === true
    ? [new FakeElement("div", {
      className: "anonymous-identity-inline-summary",
      text: "合成候选人申 | 28岁 | 本科 | 6年 | 离职·随时到岗",
      rect: { left: 72, top: top + 14, right: 330, bottom: top + 38, width: 258, height: 24 },
    })]
    : [
      new FakeElement("h2", { className: "anonymous-candidate-name", text: "合成候选人申", rect: { left: 72, top: top + 12, right: 180, bottom: top + 38, width: 108, height: 26 } }),
      token("28岁", 186),
      token("本科", 232),
      token("6年", 278),
      new FakeElement("span", { className: "anonymous-status-token", text: "离职·随时到岗", rect: { left: 72, top: top + 44, right: 210, bottom: top + 64, width: 138, height: 20 } }),
    ];
  return new FakeElement("aside", {
    className: "candidate-detail modal-panel current position expect location education work-year salary summary skill",
    rect: { left: 0, top: 0, right: 460, bottom: 980, width: 460, height: 980 },
    children: [
      new FakeElement("header", {
        className: "anonymous-profile-header",
        rect: { left: 16, top, right: 430, bottom: top + 86, width: 414, height: 86 },
        children: [
          new FakeElement("div", { className: "anonymous-avatar", rect: { left: 24, top: top + 14, right: 64, bottom: top + 54, width: 40, height: 40 } }),
          new FakeElement("div", {
            className: "anonymous-identity-summary",
            rect: { left: 68, top: top + 8, right: 332, bottom: top + 68, width: 264, height: 60 },
            children: identityChildren,
          }),
          new FakeElement("div", {
            className: "anonymous-action-toolbar",
            attrs: { role: "toolbar" },
            rect: { left: 334, top: top + 8, right: 430, bottom: top + 72, width: 96, height: 64 },
            children: [
              new FakeElement("button", { className: "anonymous-action-btn", text: "收藏", rect: { left: 338, top: top + 10, right: 382, bottom: top + 30, width: 44, height: 20 } }),
              new FakeElement("button", { className: "anonymous-action-btn", text: "转发", rect: { left: 384, top: top + 10, right: 428, bottom: top + 30, width: 44, height: 20 } }),
              new FakeElement("span", { className: "anonymous-action-span", attrs: { role: "button" }, text: "举报", rect: { left: 338, top: top + 36, right: 382, bottom: top + 56, width: 44, height: 20 } }),
              new FakeElement("span", { className: "anonymous-action-span", attrs: { tabindex: "0" }, text: "不合适", rect: { left: 384, top: top + 36, right: 430, bottom: top + 56, width: 46, height: 20 } }),
            ],
          }),
        ],
      }),
      detailActionButton("打招呼"),
      makeSectionBlock("求职期望", new FakeElement("div", {
        className: "anonymous-expectation-region",
        rect: { left: 24, top: top + 118, right: 360, bottom: top + 232, width: 336, height: 114 },
        children: [
          makeParentSlotRow("期望城市", "深圳", { top: top + 126 }),
          makeParentSlotRow("期望岗位", "后端开发", { top: top + 158 }),
          makeParentSlotRow("期望行业", "企业服务", { top: top + 190 }),
          makeParentSlotRow("期望薪资", "20-30K", { top: top + 222 }),
        ],
      }), { top: top + 96 }),
      makeSectionBlock("个人优势", new FakeElement("p", {
        className: "anonymous-description-copy",
        text: "负责合成业务系统建设，能独立推进需求落地。",
        rect: { left: 28, top: top + 266, right: 360, bottom: top + 308, width: 332, height: 42 },
      }), { top: top + 244 }),
      makeSectionBlock("工作经历", new FakeElement("article", {
        className: "anonymous-work-card",
        rect: { left: 24, top: top + 386, right: 370, bottom: top + 510, width: 346, height: 124 },
        children: [
          makeParentSlotRow("公司", "合成科技有限公司", { top: top + 394 }),
          makeParentSlotRow("职位", "后端工程师", { top: top + 426 }),
          makeParentSlotRow("任职时间", "2021.01-至今", { top: top + 458 }),
          makeParentSlotRow("工作内容", "负责订单系统建设", { top: top + 490 }),
        ],
      }), { top: top + 362 }),
      makeSectionBlock("教育经历", new FakeElement("article", {
        className: "anonymous-education-card",
        rect: { left: 24, top: top + 548, right: 370, bottom: top + 640, width: 346, height: 92 },
        children: [
          makeParentSlotRow("学校", "合成大学", { top: top + 556 }),
          makeParentSlotRow("专业", "计算机科学与技术", { top: top + 588 }),
          makeParentSlotRow("学历", "本科", { top: top + 620 }),
        ],
      }), { top: top + 524 }),
    ],
  });
}

function makeActionWrappedDisplayNameTrapDetail() {
  return new FakeElement("aside", {
    className: "candidate-detail modal-panel current position education work-year",
    rect: { left: 0, top: 0, right: 420, bottom: 300, width: 420, height: 300 },
    children: [
      new FakeElement("header", {
        className: "anonymous-profile-header",
        rect: { left: 18, top: 8, right: 390, bottom: 86, width: 372, height: 78 },
        children: [
          new FakeElement("div", { className: "anonymous-avatar", rect: { left: 24, top: 16, right: 64, bottom: 56, width: 40, height: 40 } }),
          new FakeElement("div", {
            className: "anonymous-action-toolbar",
            attrs: { role: "toolbar" },
            rect: { left: 72, top: 12, right: 220, bottom: 42, width: 148, height: 30 },
            children: [new FakeElement("button", { className: "anonymous-action-btn", children: [new FakeElement("span", { text: "收藏", rect: { left: 78, top: 16, right: 120, bottom: 36, width: 42, height: 20 } })] })],
          }),
          new FakeElement("div", {
            className: "anonymous-identity-meta-only",
            text: "28岁 本科 6年",
            rect: { left: 72, top: 48, right: 260, bottom: 68, width: 188, height: 20 },
          }),
        ],
      }),
      makeSectionBlock("个人优势", new FakeElement("p", { text: "匿名合成描述。", rect: { left: 24, top: 124, right: 330, bottom: 148, width: 306, height: 24 } }), { top: 100 }),
    ],
  });
}

function makeShortTextNoIdentityZoneDetail() {
  return new FakeElement("aside", {
    className: "candidate-detail modal-panel",
    rect: { left: 0, top: 0, right: 420, bottom: 260, width: 420, height: 260 },
    children: [
      new FakeElement("div", { className: "anonymous-short-copy", text: "甲乙", rect: { left: 24, top: 18, right: 80, bottom: 38, width: 56, height: 20 } }),
      new FakeElement("div", { className: "anonymous-short-copy", text: "丙丁", rect: { left: 88, top: 18, right: 144, bottom: 38, width: 56, height: 20 } }),
      new FakeElement("span", { text: "收藏", rect: { left: 152, top: 18, right: 204, bottom: 38, width: 52, height: 20 } }),
      makeSectionBlock("个人优势", new FakeElement("p", { text: "匿名合成描述。", rect: { left: 24, top: 84, right: 330, bottom: 108, width: 306, height: 24 } }), { top: 60 }),
    ],
  });
}
function makeUnqualifiedOverlayRegion(childCount = 100) {
  const childTags = ["button", "span", "h3", "h4", "div"];
  return new FakeElement("aside", {
    className: "overlay-region",
    rect: { left: 500, top: 0, right: 900, bottom: 720, width: 400, height: 720 },
    children: Array.from({ length: childCount }, (_item, index) => {
      const tag = childTags[index % childTags.length];
      return new FakeElement(tag, {
        className: "anonymous-node",
        text: tag === "div" ? "" : `MASKED_NODE_${index}`,
        rect: { left: 520, top: 8 + index * 3, right: 820, bottom: 28 + index * 3, width: 300, height: 20 },
      });
    }),
  });
}

function makeFieldTraceNoCandidateDetail(childCount = 97) {
  const groupCount = 4;
  const anonymousChildCount = Math.max(0, childCount - groupCount - 1);
  const anonymousLeaves = Array.from({ length: anonymousChildCount }, (_item, index) => new FakeElement("div", {
    className: "anonymous-node",
    text: `MASKED_NODE_${index}`,
    rect: { left: 20, top: 20 + index * 4, right: 320, bottom: 42 + index * 4, width: 300, height: 22 },
  }));
  const groups = Array.from({ length: groupCount }, (_item, groupIndex) => new FakeElement("section", {
    className: "anonymous-group",
    rect: { left: 12, top: 12 + groupIndex * 112, right: 340, bottom: 110 + groupIndex * 112, width: 328, height: 98 },
    children: anonymousLeaves.filter((_leaf, leafIndex) => leafIndex % groupCount === groupIndex),
  }));
  const children = groups.slice();
  children.push(detailActionButton("操作"));
  return new FakeElement("aside", {
    className: "candidate-detail modal-panel current position expect location education work-year salary summary skill",
    rect: { width: 380, height: 520 },
    children,
  });
}

function makeLayoutShadowDetail() {
  return new FakeElement("aside", {
    className: "candidate-detail",
    rect: { width: 420, height: 720 },
    children: [
      makeFieldRow("education", "anonymous-value", "学历", "本科"),
      new FakeElement("section", {
        className: "top-summary",
        rect: { width: 320, height: 96 },
        children: [
          new FakeElement("span", { className: "headline-region", text: "岗位", rect: { width: 80, height: 20 } }),
          new FakeElement("span", { className: "location-meta", text: "地区", rect: { width: 80, height: 20 } }),
          new FakeElement("span", { className: "education-meta", text: "本科", rect: { width: 80, height: 20 } }),
        ],
      }),
      new FakeElement("section", {
        className: "experience-section",
        rect: { width: 320, height: 120 },
        children: [
          new FakeElement("h3", { text: "工作经历", rect: { width: 120, height: 24 } }),
          new FakeElement("div", {
            className: "content-region",
            rect: { width: 280, height: 72 },
            children: [
              new FakeElement("span", { text: "经历结构摘要字段，仅用于离线夹具。", rect: { width: 240, height: 20 } }),
            ],
          }),
        ],
      }),
    ],
  });
}

function makeLayoutShadowRejectedDetail() {
  return new FakeElement("aside", {
    className: "candidate-detail",
    rect: { width: 420, height: 720 },
    children: [
      new FakeElement("span", {
        text: "本科",
        rect: { width: 100, height: 20 },
        style: { display: "none" },
      }),
      new FakeElement("section", {
        className: "broad-region",
        rect: { width: 420, height: 720 },
        children: Array.from({ length: 181 }, (_item, index) => new FakeElement("span", {
          text: `MASKED_LAYOUT_${index}`,
          rect: { width: 80, height: 18 },
        })),
      }),
    ],
  });
}

function assertDetectorLedgerConserved(trace, detectors = FIELD_STRUCTURAL_DETECTORS) {
  assert.equal(trace.detector_trace_version, calibration.DETAIL_STRUCTURAL_DETECTOR_TRACE_VERSION);
  assert.equal(trace.detector_invariant_status, "OK");
  assert.equal(trace.detector_type_count, detectors.length);
  assert.equal(trace.detector_attempt_count, trace.discovered_candidate_count * detectors.length);
  assert.equal(trace.detector_attempt_total, trace.discovered_candidate_count * detectors.length);
  assert.equal(trace.scheduled_attempt_total, trace.discovered_candidate_count * detectors.length);
  assert.equal(trace.executed_attempt_total, trace.discovered_candidate_count * detectors.length);
  assert.equal(trace.skipped_attempt_total, 0);
  assert.equal(trace.stage_counts.detector_attempts, trace.detector_attempt_total);
  assert.equal(trace.detector_attempt_count_semantics, "node_detector_outcome_total");
  assert.equal(trace.legacy_branch_detector_attempt_count_deprecated, true);
  assert.equal(trace.detector_ledgers.length, detectors.length);
  detectors.forEach((detector) => {
    const ledger = trace.detector_ledgers.find((item) => item.detector_id === detector);
    assert(ledger, detector);
    assert.equal(ledger.input_count, trace.discovered_candidate_count, detector);
    assert.equal(ledger.outcome_count, trace.discovered_candidate_count, detector);
    assert.equal(ledger.invariant_status, "OK", detector);
    assert.deepEqual(ledger.invariant_failure_reasons, [], detector);
    const total = Object.values(trace.detector_outcome_counts[detector]).reduce((sum, count) => sum + Number(count || 0), 0);
    assert.equal(total, trace.discovered_candidate_count, detector);
    assert(trace.detector_rejection_reason_counts[detector], detector);
  });
}

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

function assertConservedFieldTrace(trace) {
  assert(trace, "field pipeline trace must exist");
  assert.equal(trace.trace_version, "candidate-detail-field-trace-v1");
  assert.equal(trace.invariant_status, "OK");
  if (trace.detector_trace_version) {
    assertDetectorLedgerConserved(trace);
  }
  assert.equal(trace.text_exported, false);
  assert.equal(trace.selector_exported, false);
  assert.equal(trace.class_exported, false);
  assert.equal(trace.dom_path_exported, false);
  const terminalTotal = Object.values(trace.terminal_outcome_counts || {}).reduce((total, count) => total + Number(count || 0), 0);
  assert.equal(terminalTotal, trace.discovered_candidate_count);
  assert.equal(trace.stage_counts.discovered, trace.discovered_candidate_count);
  assert.equal(trace.stage_counts.terminal_outcomes_total, trace.discovered_candidate_count);
  assert.equal(trace.audit_export_summary.audit_total_count, trace.discovered_candidate_count);
  assert.equal(trace.audit_export_summary.audit_omitted_count, trace.audit_export_summary.audit_total_count - trace.audit_export_summary.audit_exported_count);
  const traceJson = JSON.stringify(trace);
  ["MASKED_NODE", "anonymous-node", "modal-panel", "XPath", "data-candidate-id"].forEach((rawValue) => {
    assert(!traceJson.includes(rawValue), rawValue);
  });
}

function assertNoDetailOverlay(report) {
  assert.equal(report.page_kind, "candidate_list");
  assert.equal(report.detail_overlay_state, "NOT_OBSERVED");
  assert.equal(report.detail_root_evidence.status, "DETAIL_ROOT_NOT_OBSERVED");
  assert.equal(report.detail_root_evidence.detail_root_qualified, false);
  assert.equal(report.field_evidence.status, "NOT_REQUIRED_FOR_CANDIDATE_LIST");
}

function makeAmbiguousParentSlotDetail() {
  return new FakeElement("aside", {
    className: "candidate-detail",
    rect: { width: 360, height: 300 },
    children: [
      new FakeElement("div", {
        className: "anonymous-row",
        text: "学历",
        rect: { width: 300, height: 42 },
        children: [
          new FakeElement("span", { className: "anonymous-value", text: "本科", rect: { width: 80, height: 20 } }),
          new FakeElement("span", { className: "anonymous-value", text: "硕士", rect: { width: 80, height: 20 } }),
        ],
      }),
      detailActionButton("操作"),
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
    allowed_attribute_names: [],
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
    unknown_reason: "WAITING_FOR_ACTIVE_SCENE_TAB_PROBE_MANUAL_EXPORT",
    frozen: false,
  };
  return {
    href: "https://www.zhipin.com/web/chat/recommend",
    title: "Anonymous BOSS Fixture",
    page_kind: pageKind,
    calibration_scene: scene,
    card_boundary_status: "VALID",
    card_boundary_reason_code: "",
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
    platform_id_attribute_name: "UNKNOWN",
    platform_id_value_format: "UNKNOWN",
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
  const documentRef = new FakeDocument([
    makeSceneTabs("CURRENT_JOB_RECOMMENDED"),
    makeList(17, {
      tagCount: 4,
      timelineCount: (index) => (index < 7 ? 3 : 2),
    }),
  ]);
  const report = await calibration.scanDomCalibration(documentRef, win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST",
    captured_at: "2026-08-08T00:00:00Z",
  });
  assert.equal(report.schema_version, "dom_calibration_report.v5");
  assert.equal(report.evidence_schema_version, "dom_calibration_evidence.v4");
  assert.equal(report.scanner_version, "m2a-readonly-scanner-v9");
  assert.equal(report.card_boundary_algorithm_version, "card-boundary-count-only-v2");
  assert.equal(report.list_extraction_mode, "COUNT_ONLY");
  assert.equal(report.field_evidence_status, "NOT_REQUIRED_FOR_CANDIDATE_LIST");
  assert.equal(report.page_kind, "candidate_list");
  assert.equal(report.candidate_card_boundary_status, "VALID");
  assert.equal(report.visible_candidate_card_count, 17);
  assert.equal(report.candidate_card_count, 17);
  assert.equal(report.field_evidence.status, "NOT_REQUIRED_FOR_CANDIDATE_LIST");
  assert.equal(report.field_evidence.list_page_requires_fields, false);
  assert.deepEqual(report.field_evidence.selector_observations, []);
  assert.equal(report.platform_id.exists, false);
  assert.equal(report.platform_id.attribute_name, "UNKNOWN");
  assert.equal(report.manual_calibration.scene, "CURRENT_VISIBLE_CANDIDATE_LIST");
  assert.equal(report.list_scope, "CURRENT_VISIBLE_CANDIDATE_LIST");
  assert.equal(report.list_scope_match, true);
  assert.equal(report.list_subtype, "RECOMMENDED");
  assert.equal(report.list_subtype_required_for_counting, false);
  assert.equal(report.manual_calibration.scene_match, true);
  assert.equal(report.greeting_control_evidence.per_card_counts.filter((item) => item.greeting_control_count === 1).length, 17);
  assert.equal(report.greeting_control_evidence.per_card_counts.filter((item) => item.greeting_control_count === 0).length, 0);
  assert.equal(report.greeting_control_evidence.generic_anchor_rejected, false);
  assert.equal(report.candidate_card_evidence.selector_observations.length, 1);
  assert(!report.candidate_card_evidence.selector_observations.some((item) => item.tag === "span" || item.expression === "span.tag-item"));
  assert(!report.candidate_card_evidence.selector_observations.some((item) => item.expression === "div.timeline-item"));
  assert(!report.candidate_card_evidence.selector_observations.some((item) => String(item.expression).includes("data-v-")));
  assert(!report.candidate_card_evidence.selector_observations.some((item) => String(item.expression).includes("nth-child")));
  assert(!report.candidate_card_evidence.selector_observations.some((item) => String(item.expression).includes("data-candidate-id")));
  assert(!JSON.stringify(report).includes("data-candidate-id"));
  assert(!JSON.stringify(report).includes("Python Backend Engineer"));
  assert.equal(report.candidate_card_evidence.raw_repeated_leaf_candidate_count >= 109, true);
  assert.equal(report.candidate_card_evidence.rejected_container_summary.contains_multiple_greeting_controls >= 1, true);
  assert.equal(report.real_selector_frozen, false);
  assert.equal(report.privacy_validation_result.ok, true);

  const partialControls = await calibration.scanDomCalibration(new FakeDocument([makeList(17, {
    withoutButtonIndex: 16,
    tagCount: 4,
    timelineCount: (index) => (index < 7 ? 3 : 2),
  })]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST" });
  assert.equal(partialControls.candidate_card_boundary_status, "VALID");
  assert.equal(partialControls.visible_candidate_card_count, 17);
  assert.equal(partialControls.greeting_control_evidence.per_card_counts.filter((item) => item.greeting_control_count === 1).length, 16);
  assert.equal(partialControls.greeting_control_evidence.per_card_counts.filter((item) => item.greeting_control_count === 0).length, 1);

  const anonymousListItems = await calibration.scanDomCalibration(new FakeDocument([makeAnonymousListOwner(5, {
    tagCount: (index) => (index % 2 === 0 ? 1 : 3),
    timelineCount: (index) => (index < 2 ? 1 : 4),
    optionalMissing: (index) => index === 3,
    withoutButtonIndex: 4,
    itemAttrs: { "data-v-anonymous": "ignored", "data-row-id": "ANONYMIZED_ID_SHOULD_NOT_IDENTIFY" },
  })]), fakeWindow("https://example.invalid/workspace/scene-a"), { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST" });
  assert.equal(anonymousListItems.page_kind, "candidate_list");
  assert.equal(anonymousListItems.candidate_card_boundary_status, "VALID");
  assert.equal(anonymousListItems.visible_candidate_card_count, 5);
  assert(anonymousListItems.candidate_card_selector_candidates.some((item) => item.tag === "li"), "count-only boundary should be the direct compound list item");
  assert(!anonymousListItems.candidate_card_selector_candidates.some((item) => item.tag === "div" && String(item.expression).includes("result-card")), "inner card wrapper must not beat the direct list item");
  assert(!JSON.stringify(anonymousListItems).includes("data-v-anonymous"));
  assert(!JSON.stringify(anonymousListItems).includes("ANONYMIZED_ID_SHOULD_NOT_IDENTIFY"));
  assert.equal(anonymousListItems.greeting_control_evidence.per_card_counts.filter((item) => item.greeting_control_count === 1).length, 4);
  assert.equal(anonymousListItems.greeting_control_evidence.per_card_counts.filter((item) => item.greeting_control_count === 0).length, 1);

  const activeRecommended = await calibration.scanDomCalibration(new FakeDocument([
    makeSceneTabs("CURRENT_JOB_RECOMMENDED"),
    makeAnonymousListOwner(5, { sceneClassName: "neutral-list" }),
  ]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST" });
  assert.equal(activeRecommended.page_kind, "candidate_list");
  assert.equal(activeRecommended.manual_calibration.scanner_scene, "CURRENT_JOB_RECOMMENDED");
  assert.equal(activeRecommended.list_subtype, "RECOMMENDED");
  assert.equal(activeRecommended.calibration_context.scanner_scene, "CURRENT_JOB_RECOMMENDED");
  assert.equal(activeRecommended.calibration_context.scanner_scene_reason_code, "active_scene_tab_detected");
  assert.equal(activeRecommended.manual_calibration.scene_match, true);
  const activeRecommendedProbe = activeRecommended.scene_tab_activation_probe.candidates.find((item) => item.scene === "CURRENT_JOB_RECOMMENDED");
  assert.equal(activeRecommendedProbe.self.aria_selected, "TRUE");
  assert(activeRecommendedProbe.self.signal_categories.includes("aria_selected_true"));
  assert(activeRecommendedProbe.self.signal_categories.includes("active_like_class"));

  const activeLatest = await calibration.scanDomCalibration(new FakeDocument([
    makeSceneTabs("CURRENT_JOB_LATEST"),
    makeAnonymousListOwner(5, { sceneClassName: "neutral-list" }),
  ]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST" });
  assert.equal(activeLatest.page_kind, "candidate_list");
  assert.equal(activeLatest.manual_calibration.scanner_scene, "CURRENT_JOB_LATEST");
  assert.equal(activeLatest.list_subtype, "LATEST");
  assert.equal(activeLatest.calibration_context.scanner_scene, "CURRENT_JOB_LATEST");
  assert.equal(activeLatest.calibration_context.scanner_scene_reason_code, "active_scene_tab_detected");
  assert.equal(activeLatest.manual_calibration.scene_match, true);

  const ambiguousActiveTabs = await calibration.scanDomCalibration(new FakeDocument([
    makeSceneTabs(["CURRENT_JOB_RECOMMENDED", "CURRENT_JOB_LATEST"]),
    makeAnonymousListOwner(5, { sceneClassName: "neutral-list" }),
  ]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST" });
  assert.equal(ambiguousActiveTabs.manual_calibration.scanner_scene, "UNKNOWN");
  assert.equal(ambiguousActiveTabs.list_subtype, "AMBIGUOUS");
  assert.equal(ambiguousActiveTabs.calibration_context.scanner_scene, "UNKNOWN");
  assert.equal(ambiguousActiveTabs.calibration_context.scanner_scene_reason_code, "scene_tab_state_ambiguous");
  assert.equal(ambiguousActiveTabs.manual_calibration.scene_match, true);
  assert.equal(ambiguousActiveTabs.list_scope_match, true);

  const noActiveTabs = await calibration.scanDomCalibration(new FakeDocument([
    makeSceneTabs([]),
    makeAnonymousListOwner(5, { sceneClassName: "neutral-list" }),
  ]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST" });
  assert.equal(noActiveTabs.manual_calibration.scanner_scene, "UNKNOWN");
  assert.equal(noActiveTabs.list_subtype, "UNKNOWN");
  assert.equal(noActiveTabs.calibration_context.scanner_scene, "UNKNOWN");
  assert.equal(noActiveTabs.calibration_context.scanner_scene_reason_code, "scene_tab_state_unavailable");
  assert.equal(noActiveTabs.manual_calibration.scene_match, true);
  assert.equal(noActiveTabs.list_scope_match, true);
  assert.equal(noActiveTabs.scene_tab_activation_probe.probe_schema_version, "scene_tab_activation_probe.v1");
  assert.equal(noActiveTabs.scene_tab_activation_probe.probe_status, "OBSERVED");
  assert.equal(noActiveTabs.scene_tab_activation_probe.candidate_count, 2);
  assert.equal(noActiveTabs.scene_tab_activation_probe.active_predicate_match_count, 0);
  assert.deepEqual(noActiveTabs.scene_tab_activation_probe.candidates.map((item) => item.scene).sort(), ["CURRENT_JOB_LATEST", "CURRENT_JOB_RECOMMENDED"].sort());
  assert(noActiveTabs.scene_tab_activation_probe.candidates.every((item) => item.current_active_predicate_matches === false));
  const oldV5WithoutProbe = { ...noActiveTabs };
  delete oldV5WithoutProbe.scene_tab_activation_probe;
  const oldV5Validation = evidence.validateCalibrationReportInput(oldV5WithoutProbe);
  assert.equal(oldV5Validation.ok, true);

  const manySceneTabCandidates = await calibration.scanDomCalibration(new FakeDocument([
    new FakeElement("nav", {
      className: "candidate-scene-tabs",
      attrs: { role: "tablist" },
      rect: { left: 16, top: 0, right: 720, bottom: 34, width: 704, height: 34 },
      children: Array.from({ length: 8 }, (_item, index) => new FakeElement("button", {
        className: `candidate-scene-tab ${index % 2 === 0 ? "scene-a-tab" : "scene-b-tab"}`,
        text: index % 2 === 0 ? "scene-a" : "scene-b",
        attrs: { role: "tab", "aria-selected": "false", "aria-label": `MASKED_LABEL_${index}?x=1#frag` },
        rect: { left: 20 + index * 84, top: 0, right: 96 + index * 84, bottom: 28, width: 76, height: 28 },
        children: Array.from({ length: index === 0 ? 6 : 0 }, (_child, childIndex) => new FakeElement("span", {
          className: childIndex === 0 ? "tab-indicator is-current" : `unsafe-child-${childIndex}-abcdef1234567890`,
          text: `MASKED_CHILD_${childIndex}`,
          rect: { left: 24, top: 24, right: 60, bottom: 28, width: 36, height: 4 },
        })),
      })),
    }),
    makeAnonymousListOwner(5, { sceneClassName: "neutral-list" }),
  ]), win, { calibration_scene: "CURRENT_JOB_RECOMMENDED" });
  assert.equal(manySceneTabCandidates.scene_tab_activation_probe.candidate_count, 8);
  assert.equal(manySceneTabCandidates.scene_tab_activation_probe.emitted_candidate_count, 6);
  assert.equal(manySceneTabCandidates.scene_tab_activation_probe.truncated_candidate_count, 2);
  assert.equal(manySceneTabCandidates.scene_tab_activation_probe.candidates[0].children.length, 4);
  assert.equal(manySceneTabCandidates.scene_tab_activation_probe.candidates[0].truncated_child_count, 2);
  const manyProbeJson = JSON.stringify(manySceneTabCandidates.scene_tab_activation_probe);
  assert(!manyProbeJson.includes("?x=1"));
  assert(!manyProbeJson.includes("#frag"));
  assert(!manyProbeJson.includes("MASKED_CHILD"));
  assert(!manyProbeJson.includes("abcdef1234567890"));

  const parentActiveProbeOnly = await calibration.scanDomCalibration(new FakeDocument([
    makeSceneTabs([], { includeAria: false, includeActiveClass: false, parentActiveScene: "CURRENT_JOB_LATEST", navRole: false }),
    makeAnonymousListOwner(5, { sceneClassName: "neutral-list" }),
  ]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST" });
  assert.equal(parentActiveProbeOnly.manual_calibration.scanner_scene, "UNKNOWN");
  assert.equal(parentActiveProbeOnly.calibration_context.scanner_scene_reason_code, "scene_tab_state_unavailable");
  const parentLatestProbe = parentActiveProbeOnly.scene_tab_activation_probe.candidates.find((item) => item.scene === "CURRENT_JOB_LATEST");
  assert(parentLatestProbe.parent_signal_categories.includes("active_like_class"));
  assert.equal(parentLatestProbe.current_active_predicate_matches, false);
  assert.equal(parentActiveProbeOnly.manual_calibration.scene_match, true);

  const childActiveProbeOnly = await calibration.scanDomCalibration(new FakeDocument([
    makeSceneTabs([], { includeAria: false, includeActiveClass: false, childActiveScene: "CURRENT_JOB_LATEST", navRole: false }),
    makeAnonymousListOwner(5, { sceneClassName: "neutral-list" }),
  ]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST" });
  assert.equal(childActiveProbeOnly.manual_calibration.scanner_scene, "UNKNOWN");
  const childLatestProbe = childActiveProbeOnly.scene_tab_activation_probe.candidates.find((item) => item.scene === "CURRENT_JOB_LATEST");
  assert(childLatestProbe.child_signal_categories.includes("active_like_class"));
  assert.equal(childActiveProbeOnly.evidence_summary.latest_scan_counted, true);

  const pseudoActiveProbeOnly = await calibration.scanDomCalibration(new FakeDocument([
    makeSceneTabs([], { includeAria: false, includeActiveClass: false, pseudoActiveScene: "CURRENT_JOB_LATEST", navRole: false }),
    makeAnonymousListOwner(5, { sceneClassName: "neutral-list" }),
  ]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST" });
  assert.equal(pseudoActiveProbeOnly.manual_calibration.scanner_scene, "UNKNOWN");
  const pseudoLatestProbe = pseudoActiveProbeOnly.scene_tab_activation_probe.candidates.find((item) => item.scene === "CURRENT_JOB_LATEST");
  assert.equal(pseudoLatestProbe.pseudo.after, "VISIBLE_INDICATOR");
  assert(!JSON.stringify(pseudoLatestProbe).includes("32px"));

  const unsafeTabProbe = await calibration.scanDomCalibration(new FakeDocument([
    makeSceneTabs([], {
      includeAria: false,
      includeActiveClass: false,
      navRole: false,
      extraClassForScene: (scene) => (scene === "CURRENT_JOB_LATEST" ? "hash-abcdef1234567890 phone-13800000000" : ""),
    }),
    makeAnonymousListOwner(5, { sceneClassName: "neutral-list" }),
  ]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST" });
  const unsafeProbeJson = JSON.stringify(unsafeTabProbe.scene_tab_activation_probe);
  assert(!unsafeProbeJson.includes("13800000000"));
  assert(!unsafeProbeJson.includes("abcdef1234567890"));
  assert.equal(unsafeTabProbe.privacy_validation_result.ok, true);

  const injectedUnsafeReport = {
    ...noActiveTabs,
    scene_tab_activation_probe: {
      ...noActiveTabs.scene_tab_activation_probe,
      leaked_value: "13800000000",
    },
  };
  const unsafeValidation = calibration.validateReportPrivacy(injectedUnsafeReport);
  assert.equal(unsafeValidation.ok, false);
  assert(unsafeValidation.blocked_categories.includes("phone"));

  const digestOnlyReport = {
    ...noActiveTabs,
    calibration_context: {
      ...noActiveTabs.calibration_context,
      redacted_structure_fingerprint: "0f2d306a8eb24c029cf2d18565341022",
    },
  };
  assert.equal(calibration.validateReportPrivacy(digestOnlyReport).ok, true);
  assert.equal(evidence.validateCalibrationReportInput(digestOnlyReport).ok, true);
  const disguisedPhoneDigestReport = {
    ...noActiveTabs,
    calibration_context: {
      ...noActiveTabs.calibration_context,
      redacted_structure_fingerprint: "13800000000",
    },
  };
  assert.equal(calibration.validateReportPrivacy(disguisedPhoneDigestReport).ok, false);
  assert.equal(evidence.validateCalibrationReportInput(disguisedPhoneDigestReport).ok, false);

  const latestWithInactiveRecommendedNoise = await calibration.scanDomCalibration(new FakeDocument([
    new FakeElement("div", {
      className: "content-region scene-a-recommend-token",
      text: "scene-a",
      rect: { left: 240, top: 0, right: 420, bottom: 24, width: 180, height: 24 },
    }),
    makeSceneTabs("CURRENT_JOB_LATEST"),
    makeAnonymousListOwner(5, { sceneClassName: "neutral-list" }),
  ]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST" });
  assert.equal(latestWithInactiveRecommendedNoise.manual_calibration.scanner_scene, "CURRENT_JOB_LATEST");
  assert.equal(latestWithInactiveRecommendedNoise.calibration_context.scanner_scene, "CURRENT_JOB_LATEST");
  assert.equal(latestWithInactiveRecommendedNoise.manual_calibration.scene_match, true);

  const frameOnlyLatest = await calibration.scanDomCalibration(new FakeDocument([
    new FakeElement("iframe", {
      contentDocument: new FakeDocument([makeSceneTabs("CURRENT_JOB_LATEST")]),
      rect: { left: 0, top: 0, right: 220, bottom: 40, width: 220, height: 40 },
    }),
    makeAnonymousListOwner(5, { sceneClassName: "neutral-list" }),
  ]), win, { calibration_scene: "CURRENT_JOB_LATEST" });
  assert.equal(frameOnlyLatest.manual_calibration.scanner_scene, "CURRENT_JOB_LATEST");
  assert.equal(frameOnlyLatest.calibration_context.scanner_scene_reason_code, "active_scene_tab_detected");
  assert.equal(frameOnlyLatest.manual_calibration.scene_match, true);

  const frameConflictTabs = await calibration.scanDomCalibration(new FakeDocument([
    makeSceneTabs("CURRENT_JOB_RECOMMENDED"),
    new FakeElement("iframe", {
      contentDocument: new FakeDocument([makeSceneTabs("CURRENT_JOB_LATEST")]),
      rect: { left: 0, top: 0, right: 220, bottom: 40, width: 220, height: 40 },
    }),
    makeAnonymousListOwner(5, { sceneClassName: "neutral-list" }),
  ]), win, { calibration_scene: "CURRENT_JOB_RECOMMENDED" });
  assert.equal(frameConflictTabs.manual_calibration.scanner_scene, "UNKNOWN");
  assert.equal(frameConflictTabs.calibration_context.scanner_scene_reason_code, "scene_tab_state_ambiguous");

  const pathOnlyCannotChooseSubtype = await calibration.scanDomCalibration(new FakeDocument([
    makeAnonymousListOwner(5, { sceneClassName: "neutral-list" }),
  ]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST" });
  assert.equal(pathOnlyCannotChooseSubtype.page_kind, "candidate_list");
  assert.equal(pathOnlyCannotChooseSubtype.manual_calibration.scanner_scene, "UNKNOWN");
  assert.equal(pathOnlyCannotChooseSubtype.calibration_context.scanner_scene, "UNKNOWN");
  assert.equal(pathOnlyCannotChooseSubtype.manual_calibration.scene_match, true);
  assert.equal(pathOnlyCannotChooseSubtype.list_subtype_required_for_counting, false);

  const conflictingFrameLikeTabs = await calibration.scanDomCalibration(new FakeDocument([
    makeSceneTabs("CURRENT_JOB_RECOMMENDED"),
    makeSceneTabs("CURRENT_JOB_LATEST"),
    makeAnonymousListOwner(5, { sceneClassName: "neutral-list" }),
  ]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST" });
  assert.equal(conflictingFrameLikeTabs.manual_calibration.scanner_scene, "UNKNOWN");
  assert.equal(conflictingFrameLikeTabs.list_subtype, "AMBIGUOUS");
  assert.equal(conflictingFrameLikeTabs.calibration_context.scanner_scene, "UNKNOWN");
  assert.equal(conflictingFrameLikeTabs.calibration_context.scanner_scene_reason_code, "scene_tab_state_ambiguous");
  assert.equal(conflictingFrameLikeTabs.manual_calibration.scene_match, true);

  const sceneConflict = await calibration.scanDomCalibration(new FakeDocument([makeAnonymousListOwner(3, {
    sceneClassName: "scene-b-list",
  })]), fakeWindow("https://example.invalid/workspace/scene-b"), { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST" });
  assert.equal(sceneConflict.page_kind, "candidate_list");
  assert.equal(sceneConflict.candidate_card_boundary_status, "VALID");
  assert.equal(sceneConflict.manual_calibration.scene_match, true);
  assert.equal(sceneConflict.evidence_summary.latest_scan_counted, true);
  assert.equal(sceneConflict.evidence_summary.latest_not_counted_reason, "");

  const fakeLeafList = new FakeDocument([
    makeSceneTabs("CURRENT_JOB_RECOMMENDED"),
    new FakeElement("nav", {
      className: "candidate-action-menu",
      rect: { left: 0, top: 0, right: 260, bottom: 60, width: 260, height: 60 },
      children: [
        new FakeElement("button", { className: "nav-greet", text: "打招呼", rect: { left: 10, top: 10, right: 80, bottom: 40, width: 70, height: 30 } }),
        new FakeElement("button", { className: "nav-greet", text: "打招呼", rect: { left: 90, top: 10, right: 160, bottom: 40, width: 70, height: 30 } }),
      ],
    }),
    new FakeElement("section", {
      className: "candidate-list",
      rect: { left: 0, top: 80, right: 340, bottom: 260, width: 340, height: 180 },
      children: Array.from({ length: 8 }, (_item, index) => new FakeElement("span", {
        className: "tag-item",
        text: `MASKED_MENU_TAG_${index}`,
        rect: { left: 20, top: 90 + index * 20, right: 100, bottom: 108 + index * 20, width: 80, height: 18 },
      })),
    }),
  ]);
  const fakeLeafReport = await calibration.scanDomCalibration(fakeLeafList, win, { calibration_scene: "CURRENT_JOB_RECOMMENDED" });
  assert.equal(fakeLeafReport.page_kind, "candidate_list");
  assert.equal(fakeLeafReport.candidate_card_boundary_status, "INVALID");
  assert.equal(fakeLeafReport.visible_candidate_card_count, "UNKNOWN");
  assert.equal(fakeLeafReport.evidence_summary.latest_scan_counted, false);
  assert.equal(fakeLeafReport.candidate_card_evidence.status, "CANDIDATE_CARD_BOUNDARY_INVALID");

  const nestedCards = new FakeDocument([
    new FakeElement("section", {
      className: "candidate-list",
      children: Array.from({ length: 4 }, (_, index) => new FakeElement("div", {
        className: "candidate-slot",
        rect: { left: 10, top: index * 150, right: 360, bottom: index * 150 + 130, width: 350, height: 130 },
        children: [makeCard(index, { className: "candidate-card inner-card", tagCount: 2, timelineCount: 2 })],
      })),
    }),
  ]);
  const nestedReport = await calibration.scanDomCalibration(nestedCards, win, { calibration_scene: "CURRENT_JOB_RECOMMENDED" });
  assert.equal(nestedReport.candidate_card_boundary_status, "VALID");
  assert.equal(nestedReport.visible_candidate_card_count, 4);
  assert(nestedReport.candidate_card_selector_candidates.some((item) => String(item.expression).includes("inner-card")));
  assert(!nestedReport.candidate_card_selector_candidates.some((item) => String(item.expression).includes("candidate-slot")));

  const competingWrapperCards = new FakeDocument([
    new FakeElement("section", {
      className: "candidate-list",
      children: Array.from({ length: 4 }, (_, index) => {
        const top = index * 180;
        return new FakeElement("div", {
          className: "candidate-shell rich-wrapper",
          rect: { left: 8, top, right: 390, bottom: top + 160, width: 382, height: 160 },
          children: [
            new FakeElement("article", {
              className: "candidate-core closest-card",
              rect: { left: 20, top: top + 8, right: 340, bottom: top + 128, width: 320, height: 120 },
              children: [
                new FakeElement("div", { className: "candidate-title", text: "MASKED_TITLE", rect: { width: 140, height: 18 } }),
                new FakeElement("span", { className: "candidate-education", text: "MASKED_EDUCATION", rect: { width: 80, height: 18 } }),
                new FakeElement("span", { className: "candidate-experience", text: "MASKED_EXPERIENCE", rect: { width: 80, height: 18 } }),
                new FakeElement("button", { className: "greet-button", text: "打招呼", rect: { width: 80, height: 32 } }),
              ],
            }),
            new FakeElement("div", { className: "shell-side-region", rect: { width: 40, height: 60 } }),
            new FakeElement("div", { className: "shell-footer-region", rect: { width: 200, height: 22 } }),
            new FakeElement("div", { className: "shell-extra-region", rect: { width: 160, height: 22 } }),
          ],
        });
      }),
    }),
  ]);
  const competingWrapperReport = await calibration.scanDomCalibration(competingWrapperCards, win, { calibration_scene: "CURRENT_JOB_RECOMMENDED" });
  assert.equal(competingWrapperReport.candidate_card_boundary_status, "VALID");
  assert.equal(competingWrapperReport.visible_candidate_card_count, 4);
  assert(competingWrapperReport.candidate_card_selector_candidates.some((item) => String(item.expression).includes("closest-card")));
  assert(!competingWrapperReport.candidate_card_selector_candidates.some((item) => String(item.expression).includes("rich-wrapper")));

  const frameA = new FakeDocument([makeList(2)]);
  const frameB = new FakeDocument([makeList(2)]);
  const crossFrame = new FakeDocument([
    new FakeElement("iframe", { contentDocument: frameA, rect: { left: 0, top: 0, right: 400, bottom: 200, width: 400, height: 200 } }),
    new FakeElement("iframe", { contentDocument: frameB, rect: { left: 0, top: 220, right: 400, bottom: 420, width: 400, height: 200 } }),
  ]);
  const crossFrameReport = await calibration.scanDomCalibration(crossFrame, win, { calibration_scene: "CURRENT_JOB_RECOMMENDED" });
  assert.equal(crossFrameReport.candidate_card_boundary_status, "UNKNOWN");
  assert.equal(crossFrameReport.visible_candidate_card_count, "UNKNOWN");
  assert.equal(crossFrameReport.candidate_card_evidence.boundary_reason_code, "multiple_valid_frames_without_unique_list");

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

  const detailLikePureListReport = await calibration.scanDomCalibration(new FakeDocument([
    makeDetailLikePureList(4),
  ]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST",
  });
  assertNoDetailOverlay(detailLikePureListReport);
  assert.equal(detailLikePureListReport.candidate_card_boundary_status, "VALID");
  assert.equal(detailLikePureListReport.visible_candidate_card_count, 4);
  assert(detailLikePureListReport.detail_root_evidence.rejected_candidates.every((item) => item.reason_code !== ""));

  const singleDetailLikeCardReport = await calibration.scanDomCalibration(new FakeDocument([
    makeDetailLikePureList(1),
  ]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST",
  });
  assert.notEqual(singleDetailLikeCardReport.detail_overlay_state, "UNIQUE_QUALIFIED");
  assert.equal(singleDetailLikeCardReport.detail_root_evidence.status, "DETAIL_ROOT_NOT_OBSERVED");

  const hiddenListWithDetail = new FakeDocument([
    makeList(15, { hidden: true }),
    makeDetail(),
  ]);
  const detailReport = await calibration.scanDomCalibration(hiddenListWithDetail, win, {
    calibration_scene: "CANDIDATE_DETAIL",
  });
  assert.equal(detailReport.page_kind, "candidate_detail");
  assert.equal(detailReport.visible_candidate_card_count, "UNKNOWN");
  assert.equal(detailReport.candidate_card_boundary_status, "UNKNOWN");
  assert.equal(detailReport.manual_calibration.scene, "CURRENT_VISIBLE_CANDIDATE_DETAIL");
  assert.equal(detailReport.manual_calibration.scene_match, true);
  assert.equal(detailReport.detail_scope, "CURRENT_VISIBLE_CANDIDATE_DETAIL");
  assert.equal(detailReport.detail_scope_match, true);
  assert.equal(detailReport.field_evidence_status, "DETAIL_FIELD_EVIDENCE_INSUFFICIENT");
  assert.equal(detailReport.detail_root_evidence.status, "DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN");
  assert.equal(detailReport.detail_root_evidence.detail_root_unique, true);
  assert.equal(detailReport.detail_root_evidence.detail_root_qualified, true);
  assert.equal(detailReport.detail_root_evidence.algorithm_version, "candidate-detail-root-ancestor-chain-v2");
  assert.equal(detailReport.detail_root_evidence.selected_root_exported, false);
  assert.equal(detailReport.detail_root_evidence.real_selector_frozen, false);
  assert.equal(detailReport.field_evidence.detail_page_requires_fields, true);
  assert(detailReport.field_evidence.observed_allowed_field_count >= 4);
  assert.equal(detailReport.field_evidence.selector_observations.length, 0);
  assert(detailReport.field_evidence.structural_observations.length > 0);
  assert.equal(detailReport.field_evidence.assignment_algorithm_version, "candidate-detail-field-structural-assignment-v3");
  assert(detailReport.detail_field_allowlist.some((item) => item.field_name === "current_title"));
  assert.equal(evidence.validateCalibrationReportInput(detailReport).ok, true);
  const detailJson = JSON.stringify(detailReport);
  assert(!detailJson.includes("MASKED_DETAIL_TITLE"));
  assert(!detailJson.includes("MASKED_SALARY"));
  assert(!detailJson.includes("MASKED_ACTION"));
  assert(!detailJson.includes("20-30K"));
  assert(!detailJson.includes("3-5年"));
  assert(!detailJson.includes("本科"));
  assert(!detailJson.includes("data-candidate-id"));
  assert(!detailJson.includes("candidate-detail\""));
  assert(!detailJson.includes("detail-current-title"));
  assert(!detailJson.includes("greet-button"));

  const listWithDetail = new FakeDocument([makeList(15), makeDetail()]);
  const mixedReport = await calibration.scanDomCalibration(listWithDetail, win, {
    calibration_scene: "CANDIDATE_DETAIL",
  });
  assert.equal(mixedReport.page_kind, "candidate_list_with_detail");
  assert.equal(mixedReport.composite_page_model, "candidate-list-detail-overlay-composite-v1");
  assert.equal(mixedReport.base_surface_state, "CANDIDATE_LIST");
  assert.equal(mixedReport.detail_overlay_state, "UNIQUE_QUALIFIED");
  assert.equal(mixedReport.field_execution_gate, "qualified-detail-root-field-gate-v1");
  assert.equal(mixedReport.manual_calibration.scene, "CURRENT_VISIBLE_CANDIDATE_DETAIL");
  assert.equal(mixedReport.detail_scope, "CURRENT_VISIBLE_CANDIDATE_DETAIL");
  assert.equal(mixedReport.detail_scope_match, true);
  assert.equal(mixedReport.manual_calibration.scene_match, true);

  const iframeDetailDocument = new FakeDocument([makeDetail()]);
  const topListWithIframeDetail = await calibration.scanDomCalibration(new FakeDocument([
    makeList(15),
    new FakeElement("iframe", { contentDocument: iframeDetailDocument, rect: { left: 500, top: 0, right: 900, bottom: 520, width: 400, height: 520 } }),
  ]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
  });
  assert.equal(topListWithIframeDetail.page_kind, "candidate_list_with_detail");
  assert.equal(topListWithIframeDetail.base_surface_state, "CANDIDATE_LIST");
  assert.equal(topListWithIframeDetail.detail_overlay_state, "UNIQUE_QUALIFIED");
  assert.equal(topListWithIframeDetail.detail_scope_match, true);

  const chainReport = await calibration.scanDomCalibration(new FakeDocument([makeDetailRootChain()]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
  });
  assert.equal(chainReport.detail_root_evidence.status, "DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN");
  assert.equal(chainReport.detail_root_evidence.reason_code, "");
  assert.equal(chainReport.detail_root_evidence.detail_root_unique, true);
  const selectedRoot = chainReport.detail_root_evidence.candidates.find((item) => item.root_candidate_ordinal === chainReport.detail_root_evidence.selected_root_ordinal);
  assert(selectedRoot);
  assert.equal(selectedRoot.chain_position_bucket, "middle");
  assert.equal(selectedRoot.coverage_signature_category, "MAX_FIELD_FAMILY_COVERAGE");
  assert(selectedRoot.contains_candidate_count >= 1);
  assert.equal(chainReport.detail_root_evidence.selected_root_exported, false);
  assert.equal(chainReport.real_selector_frozen, false);
  const chainJson = JSON.stringify(chainReport);
  assert(!chainJson.includes("candidate-detail-inner"));
  assert(!chainJson.includes("anonymous-fixture"));
  assert(!chainJson.includes("XPath"));

  const disjointDetailReport = await calibration.scanDomCalibration(new FakeDocument([
    makeDetail(),
    makeDetail(),
  ]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL" });
  assert.equal(disjointDetailReport.detail_root_evidence.status, "DETAIL_ROOT_AMBIGUOUS");
  assert.equal(disjointDetailReport.detail_root_evidence.reason_code, "candidate_detail_root_ambiguous");
  assert.notEqual(disjointDetailReport.detail_root_evidence.reason_code, "");

  const detailFrameA = new FakeDocument([makeDetail()]);
  const detailFrameB = new FakeDocument([makeDetail()]);
  const crossFrameDetailReport = await calibration.scanDomCalibration(new FakeDocument([
    new FakeElement("iframe", { contentDocument: detailFrameA, rect: { left: 0, top: 0, right: 400, bottom: 300, width: 400, height: 300 } }),
    new FakeElement("iframe", { contentDocument: detailFrameB, rect: { left: 0, top: 320, right: 400, bottom: 620, width: 400, height: 300 } }),
  ]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL" });
  assert.equal(crossFrameDetailReport.detail_root_evidence.status, "DETAIL_ROOT_AMBIGUOUS");
  assert.equal(crossFrameDetailReport.detail_root_evidence.audit_reason_code, "candidate_detail_root_cross_frame");

  const sharedGenericReport = await calibration.scanDomCalibration(new FakeDocument([makeSharedGenericDetail()]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
  });
  ["display_name", "current_title", "visible_experience_summary", "visible_skills"].forEach((fieldName) => {
    assert.equal(sharedGenericReport.field_evidence[fieldName].found, false);
    assert.equal(sharedGenericReport.field_evidence[fieldName].selector_candidate_count, 0);
  });
  ["display_name", "visible_experience_summary"].forEach((fieldName) => {
    assert.equal(sharedGenericReport.field_evidence[fieldName].unknown_reason, "AMBIGUOUS_SHARED_CANDIDATE");
    assert.equal(sharedGenericReport.field_evidence[fieldName].shared_candidate_count, 1);
  });
  ["current_title", "visible_skills"].forEach((fieldName) => {
    assert.equal(sharedGenericReport.field_evidence[fieldName].unknown_reason, "ABSENT");
    assert.equal(sharedGenericReport.field_evidence[fieldName].shared_candidate_count, 0);
  });
  assert.equal(sharedGenericReport.field_evidence.detail_field_qualified, false);

  const multipleFieldReport = await calibration.scanDomCalibration(new FakeDocument([makeMultipleCurrentTitleDetail()]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
  });
  assert.equal(multipleFieldReport.field_evidence.current_title.found, false);
  assert.equal(multipleFieldReport.field_evidence.current_title.unknown_reason, "AMBIGUOUS_MULTIPLE_CANDIDATES");

  const shapeOnlyReport = await calibration.scanDomCalibration(new FakeDocument([makeShapeOnlyDetail()]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
  });
  assert.equal(shapeOnlyReport.field_evidence.education.found, false);
  assert.equal(shapeOnlyReport.field_evidence.salary_expectation.found, false);
  assert.equal(shapeOnlyReport.detail_root_evidence.status, "DETAIL_ROOT_NOT_OBSERVED");
  assert.equal(shapeOnlyReport.field_evidence.field_probe_execution_status, "NOT_RUN_NO_QUALIFIED_DETAIL_ROOT");
  assert.equal(shapeOnlyReport.field_evidence.education.assignment_reason_code, "candidate_detail_structure_insufficient");
  assert.equal(shapeOnlyReport.field_evidence.salary_expectation.assignment_reason_code, "candidate_detail_structure_insufficient");

  const genericStructuredReport = await calibration.scanDomCalibration(new FakeDocument([makeGenericStructuredDetail()]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
  });
  assert.equal(genericStructuredReport.detail_root_evidence.status, "DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN");
  assert.equal(genericStructuredReport.detail_root_evidence.algorithm_version, "candidate-detail-root-ancestor-chain-v2");
  assert.equal(genericStructuredReport.field_evidence.assignment_algorithm_version, "candidate-detail-field-structural-assignment-v3");
  assert.equal(genericStructuredReport.field_evidence.detail_field_qualified, true);
  assert.equal(genericStructuredReport.field_evidence.required_field_missing_count, 0);
  assert.equal(genericStructuredReport.field_evidence.missing_required_field_count, 0);
  assert.equal(genericStructuredReport.field_evidence.ambiguous_required_field_count, 0);
  assert(genericStructuredReport.field_evidence.discovered_field_candidate_count >= 7);
  assert(genericStructuredReport.field_evidence.classified_field_candidate_count >= 7);
  assert(genericStructuredReport.field_evidence.assigned_unique_field_count >= 7);
  ["current_title", "expected_title", "location", "education", "experience_years", "salary_expectation", "visible_experience_summary"].forEach((fieldName) => {
    const field = genericStructuredReport.field_evidence[fieldName];
    assert.equal(field.found, true, fieldName);
    assert.equal(field.assignment_status, "OBSERVED_UNIQUE_NOT_FROZEN", fieldName);
    assert.equal(field.selector_candidate_count, 0, fieldName);
    assert.equal(field.selector_exported, false, fieldName);
    assert.equal(field.text_exported, false, fieldName);
    assert.equal(field.value_exported, false, fieldName);
  });
  assert.equal(genericStructuredReport.field_evidence.experience_years.example_type, "EXPERIENCE_RANGE");
  assert.equal(genericStructuredReport.field_evidence.visible_experience_summary.example_type, "BOUNDED_TEXT_LIKE");
  assert.notEqual(genericStructuredReport.field_evidence.visible_experience_summary.example_type, "EXPERIENCE_RANGE");
  assert(genericStructuredReport.field_evidence.visible_skills.found);
  assert.equal(genericStructuredReport.field_evidence.visible_skills.example_type, "CHIP_LIST_LIKE");
  const genericStructuredJson = JSON.stringify(genericStructuredReport);
  ["20-30K", "3-5年", "本科", "岗位", "地区", "匿名合成"].forEach((rawValue) => {
    assert(!genericStructuredJson.includes(rawValue), rawValue);
  });

  const visibleFields = calibration.extractCandidateVisibleFields(makeCandidateVisibleFieldsDetail(), win, {
    captured_at: "2026-08-08T00:00:02.000Z",
  });
  assert.equal(visibleFields.schema_version, "candidate_visible_fields.v1");
  assert.equal(visibleFields.source, "VISIBLE_PRE_EXCHANGE_DETAIL");
  assert.equal(visibleFields.fields.display_name.value, "合成候选人甲");
  assert.equal(visibleFields.fields.active_status.value, "刚刚活跃");
  assert.equal(visibleFields.fields.age_display.value, "29岁");
  assert.equal(visibleFields.fields.education.value, "本科");
  assert.equal(visibleFields.fields.work_years.value, "5年");
  assert.equal(visibleFields.fields.job_status.value, "离职-随时到岗");
  assert.equal(visibleFields.fields.current_role.value, "后端工程师");
  assert.equal(visibleFields.fields.self_description.value, "负责业务平台建设");
  assert.deepEqual(visibleFields.fields.expected_locations.map((item) => item.value), ["深圳"]);
  assert.deepEqual(visibleFields.fields.expected_roles.map((item) => item.value), ["后端开发"]);
  assert.deepEqual(visibleFields.fields.expected_industries.map((item) => item.value), ["企业服务"]);
  assert.equal(visibleFields.fields.expected_salary.value, "20-30K");
  assert.equal(visibleFields.work_experiences.length, 2);
  assert.equal(visibleFields.work_experiences[0].company, "合成科技有限公司");
  assert.equal(visibleFields.work_experiences[0].role, "后端工程师");
  assert.equal(visibleFields.work_experiences[0].department, "平台部");
  assert.equal(visibleFields.work_experiences[0].tenure, "2020.01-2022.12");
  assert.equal(visibleFields.work_experiences[0].description, "负责订单系统建设");
  assert.deepEqual(visibleFields.work_experiences[0].skill_tags, ["Python", "SQL"]);
  assert.equal(visibleFields.work_experiences[1].company, "合成云服务公司");
  assert.equal(visibleFields.field_count >= 13, true);
  assert.equal(visibleFields.rejected_sensitive_value_count, 4);
  const visibleFieldsJson = JSON.stringify(visibleFields);
  ["13800000000", "test@example.com", "synthetic_wx_001", "Token abc123"].forEach((rawValue) => {
    assert(!visibleFieldsJson.includes(rawValue), rawValue);
  });

  const sectionedVisibleFields = calibration.extractCandidateVisibleFields(makeSectionedRealDomLikeCandidateVisibleFieldsDetail(), win, {
    captured_at: "2026-08-08T00:00:02.500Z",
  });
  assert.equal(sectionedVisibleFields.fields.display_name.value, "合成候选人丁");
  assert.equal(sectionedVisibleFields.fields.education.value, "本科");
  assert.equal(sectionedVisibleFields.fields.work_years.value, "5年");
  assert.deepEqual(sectionedVisibleFields.fields.expected_locations.map((item) => item.value), ["深圳"]);
  assert.deepEqual(sectionedVisibleFields.fields.expected_roles.map((item) => item.value), ["后端开发"]);
  assert.deepEqual(sectionedVisibleFields.fields.expected_industries.map((item) => item.value), ["企业服务"]);
  assert.equal(sectionedVisibleFields.fields.expected_salary.value, "20-30K");
  assert.equal(sectionedVisibleFields.work_experiences.length, 1);
  assert.equal(sectionedVisibleFields.work_experiences[0].company, "合成科技有限公司");
  assert.equal(sectionedVisibleFields.work_experiences[0].role, "后端工程师");
  assert.equal(sectionedVisibleFields.work_experiences[0].tenure, "2021.03-2024.06");
  assert(!JSON.stringify(sectionedVisibleFields.fields.expected_locations || []).includes("本科"));
  assert(!JSON.stringify(sectionedVisibleFields.fields.expected_locations || []).includes("2019"));
  assert(!JSON.stringify(sectionedVisibleFields.fields.expected_roles || []).includes("计算机科学与技术"));
  assert(!JSON.stringify(sectionedVisibleFields.fields.expected_industries || []).includes("合成大学"));

  const educationOnlyVisibleFields = calibration.extractCandidateVisibleFields(makeEducationOnlyCandidateVisibleFieldsDetail(), win, {
    captured_at: "2026-08-08T00:00:02.750Z",
  });
  assert.equal(educationOnlyVisibleFields.fields.education.value, "本科");
  assert.equal(educationOnlyVisibleFields.fields.expected_locations, undefined);
  assert.equal(educationOnlyVisibleFields.fields.expected_roles, undefined);
  assert.equal(educationOnlyVisibleFields.fields.expected_industries, undefined);
  assert.equal(educationOnlyVisibleFields.fields.expected_salary, undefined);
  assert(!JSON.stringify(educationOnlyVisibleFields.fields).includes("2019-2023"));

  const educationLeakyVisibleFields = calibration.extractCandidateVisibleFields(makeEducationLeakyExpectationLabelDetail(), win, {
    captured_at: "2026-08-08T00:00:02.875Z",
  });
  assert.equal(educationLeakyVisibleFields.fields.expected_locations, undefined);
  assert.equal(educationLeakyVisibleFields.fields.expected_roles, undefined);
  assert.equal(educationLeakyVisibleFields.fields.expected_industries, undefined);
  assert.equal(educationLeakyVisibleFields.fields.expected_salary, undefined);
  assert(!JSON.stringify(educationLeakyVisibleFields.fields).includes("计算机科学与技术"));
  assert(!JSON.stringify(educationLeakyVisibleFields.fields).includes("2019-2023"));

  const noisyDetail = makeNestedNoisyCandidateVisibleFieldsDetail();
  const noisyDetailReport = await calibration.scanDomCalibration(new FakeDocument([noisyDetail]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
  });
  assert.equal(noisyDetailReport.detail_root_evidence.status, "DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN");
  assert.equal(noisyDetailReport.field_evidence.discovered_field_candidate_count >= 80, true);
  assert.equal(noisyDetailReport.field_evidence.structural_candidate_count, 0);
  assert.equal(noisyDetailReport.field_evidence.classified_field_candidate_count, 0);
  assert.equal(noisyDetailReport.field_evidence.assigned_unique_field_count, 0);
  const noisyVisibleFields = calibration.extractCandidateVisibleFields(noisyDetail, win, {
    captured_at: "2026-08-08T00:00:03.000Z",
  });
  assert.equal(noisyVisibleFields.fields.display_name.value, "合成候选人丙");
  assert.equal(noisyVisibleFields.fields.education.value, "本科");
  assert.equal(noisyVisibleFields.fields.work_years.value, "6年");
  assert.equal(noisyVisibleFields.fields.expected_salary.value, "25-35K");
  assert.equal(noisyVisibleFields.work_experiences.length, 2);
  assert.equal(noisyVisibleFields.work_experiences[0].company, "合成数据有限公司");
  assert.equal(noisyVisibleFields.field_count >= 13, true);

  const nestedSectionDiscoveryFields = calibration.extractCandidateVisibleFields(makeNestedRealDomSectionDiscoveryDetail(), win, {
    captured_at: "2026-08-08T00:00:03.100Z",
  });
  const nestedSectionDiscoveryStats = nestedSectionDiscoveryFields.parser_diagnostics;
  const nestedSectionCandidateTotal = nestedSectionDiscoveryStats.header_candidate_count
    + nestedSectionDiscoveryStats.job_expectation_candidate_count
    + nestedSectionDiscoveryStats.work_experience_candidate_count
    + nestedSectionDiscoveryStats.education_experience_candidate_count
    + nestedSectionDiscoveryStats.unknown_section_candidate_count;
  assert(nestedSectionDiscoveryStats.section_count > 1);
  assert(nestedSectionDiscoveryStats.recognized_heading_count >= 5);
  assert(nestedSectionDiscoveryStats.recognized_job_expectation_heading_count >= 1);
  assert(nestedSectionDiscoveryStats.recognized_personal_description_heading_count >= 1);
  assert(nestedSectionDiscoveryStats.recognized_work_experience_heading_count >= 1);
  assert(nestedSectionDiscoveryStats.recognized_project_experience_heading_count >= 1);
  assert(nestedSectionDiscoveryStats.recognized_education_experience_heading_count >= 1);
  assert(nestedSectionDiscoveryStats.job_expectation_candidate_count > 0);
  assert(nestedSectionDiscoveryStats.work_experience_candidate_count > 0);
  assert(nestedSectionDiscoveryStats.education_experience_candidate_count > 0);
  assert(nestedSectionDiscoveryStats.header_candidate_count < nestedSectionCandidateTotal);
  assert.deepEqual(nestedSectionDiscoveryFields.fields.expected_locations.map((item) => item.value), ["深圳"]);
  assert.equal(nestedSectionDiscoveryFields.work_experiences[0].company, "合成科技有限公司");
  ["求职期望", "个人优势", "工作经历", "项目经历", "教育经历"].forEach((heading) => {
    assert(!JSON.stringify(nestedSectionDiscoveryFields.fields).includes(heading), heading);
  });

  const largeParentFields = calibration.extractCandidateVisibleFields(makeLargeParentSectionDiscoveryDetail(), win, {
    captured_at: "2026-08-08T00:00:03.200Z",
  });
  const largeParentStats = largeParentFields.parser_diagnostics;
  assert(largeParentStats.recognized_heading_count >= 3);
  assert(largeParentStats.section_boundary_local_wrapper_count >= 3);
  assert.equal(largeParentStats.section_boundary_dom_interval_count, 0);
  assert.deepEqual(largeParentFields.fields.expected_locations.map((item) => item.value), ["杭州"]);
  assert.equal(largeParentFields.work_experiences[0].company, "合成科技有限公司");
  assert(!JSON.stringify(largeParentFields.fields.expected_locations || []).includes("合成大学"));
  assert.equal(largeParentStats.section_discovery_failed_reason, "");

  const intervalFallbackFields = calibration.extractCandidateVisibleFields(makeIntervalFallbackSectionDiscoveryDetail(), win, {
    captured_at: "2026-08-08T00:00:03.300Z",
  });
  const intervalFallbackStats = intervalFallbackFields.parser_diagnostics;
  assert(intervalFallbackStats.section_boundary_dom_interval_count >= 3);
  assert.deepEqual(intervalFallbackFields.fields.expected_locations.map((item) => item.value), ["成都"]);
  assert(!JSON.stringify(intervalFallbackFields.fields.expected_locations || []).includes("右栏城市"));
  assert.equal(intervalFallbackFields.work_experiences[0].company, "合成服务公司");

  const headerBoundaryFields = calibration.extractCandidateVisibleFields(makeHeaderBoundarySectionDiscoveryDetail(), win, {
    captured_at: "2026-08-08T00:00:03.400Z",
  });
  const headerBoundaryStats = headerBoundaryFields.parser_diagnostics;
  assert.equal(headerBoundaryFields.fields.display_name.value, "合成候选人癸");
  assert.equal(headerBoundaryFields.fields.education.value, "本科");
  assert.deepEqual(headerBoundaryFields.fields.expected_roles.map((item) => item.value), ["后端开发"]);
  assert(headerBoundaryStats.header_candidate_count <= 2);
  assert(headerBoundaryStats.unknown_section_candidate_count >= 1);
  assert(!JSON.stringify(headerBoundaryFields.fields).includes("硕士"));

  const realDomCandidateGenerationFields = calibration.extractCandidateVisibleFields(makeRealDomCandidateGenerationDetail(), win, {
    captured_at: "2026-08-08T00:00:03.500Z",
  });
  const realDomCandidateGenerationStats = realDomCandidateGenerationFields.parser_diagnostics;
  assert.equal(realDomCandidateGenerationFields.fields.display_name.value, "合成候选人辰");
  assert.equal(realDomCandidateGenerationFields.fields.age_display.value, "31岁");
  assert.equal(realDomCandidateGenerationFields.fields.education.value, "硕士");
  assert.equal(realDomCandidateGenerationFields.fields.work_years.value, "8年");
  assert.equal(realDomCandidateGenerationFields.fields.job_status.value, "在职-考虑机会");
  assert.deepEqual(realDomCandidateGenerationFields.fields.expected_roles.map((item) => item.value), ["算法工程师"]);
  assert.deepEqual(realDomCandidateGenerationFields.fields.expected_locations.map((item) => item.value), ["上海"]);
  assert.equal(realDomCandidateGenerationFields.fields.expected_salary.value, "35-50K");
  assert(realDomCandidateGenerationFields.fields.self_description.value.includes("合成推荐业务系统建设"));
  assert.equal(realDomCandidateGenerationFields.work_experiences.length, 2);
  assert.equal(realDomCandidateGenerationFields.work_experiences[0].company, "合成未来科技有限公司");
  assert.equal(realDomCandidateGenerationFields.work_experiences[0].role, "算法工程师");
  assert.equal(realDomCandidateGenerationFields.work_experiences[0].tenure, "2021.05-至今");
  assert.equal(realDomCandidateGenerationFields.work_experiences[0].description, "负责推荐系统建设");
  assert.equal(realDomCandidateGenerationFields.project_experiences.length, 1);
  assert.equal(realDomCandidateGenerationFields.project_experiences[0].project_name, "合成智能推荐平台");
  assert.equal(realDomCandidateGenerationFields.project_experiences[0].description, "负责特征服务和排序链路建设");
  assert.equal(realDomCandidateGenerationFields.education_experiences.length, 1);
  assert.equal(realDomCandidateGenerationFields.education_experiences[0].school, "合成大学");
  assert.equal(realDomCandidateGenerationFields.education_experiences[0].major, "计算机科学与技术");
  assert.equal(realDomCandidateGenerationFields.education_experiences[0].degree, "硕士");
  assert.equal(realDomCandidateGenerationFields.education_experiences[0].tenure, "2019-2023");
  assert.equal(realDomCandidateGenerationStats.recognized_job_expectation_heading_count, 1);
  assert(realDomCandidateGenerationStats.eligible_text_block_count >= 20);
  assert(realDomCandidateGenerationStats.header_token_count >= 5);
  assert(realDomCandidateGenerationStats.section_entry_count_total >= 4);
  assert(realDomCandidateGenerationStats.raw_candidate_count_total >= 14);
  assert(realDomCandidateGenerationStats.job_expectation_candidate_count >= 3);
  assert(realDomCandidateGenerationStats.work_experience_candidate_count >= 8);
  assert.equal(realDomCandidateGenerationStats.section_discovery_failed_reason, "");
  assert(realDomCandidateGenerationFields.field_count > 0);
  const realDomCandidateGenerationScalarJson = JSON.stringify(realDomCandidateGenerationFields.fields);
  assert(!realDomCandidateGenerationScalarJson.includes("2019-2023\""));
  assert(!JSON.stringify(realDomCandidateGenerationFields.fields.expected_locations || []).includes("计算机科学与技术"));
  assert(!JSON.stringify(realDomCandidateGenerationFields.fields.expected_roles || []).includes("本科"));
  assert(!JSON.stringify(realDomCandidateGenerationFields.fields.expected_salary || {}).includes("2019"));

  const headerIdentityFields = calibration.extractCandidateVisibleFields(makeHeaderIdentityZoneParserLedgerDetail(), win, {
    captured_at: "2026-08-08T00:00:03.600Z",
  });
  const headerIdentityStats = headerIdentityFields.parser_diagnostics;
  assert.equal(headerIdentityFields.fields.display_name.value, "合成候选人申");
  assert.equal(headerIdentityFields.fields.age_display.value, "28岁");
  assert.equal(headerIdentityFields.fields.education.value, "本科");
  assert.equal(headerIdentityFields.fields.work_years.value, "6年");
  assert.equal(headerIdentityFields.fields.job_status.value, "离职·随时到岗");
  assert.deepEqual(headerIdentityFields.fields.expected_locations.map((item) => item.value), ["深圳"]);
  assert.deepEqual(headerIdentityFields.fields.expected_roles.map((item) => item.value), ["后端开发"]);
  assert.equal(headerIdentityStats.identity_zone_status, "HEADER_IDENTITY_ZONE_QUALIFIED");
  assert(headerIdentityStats.identity_zone_qualified_count >= 1);
  assert(headerIdentityStats.interactive_control_excluded_count >= 5);
  assert(headerIdentityStats.action_control_signal_excluded_count >= 5);
  assert(!JSON.stringify(headerIdentityFields).includes("收藏"));
  assert(!JSON.stringify(headerIdentityFields).includes("打招呼"));

  const inlineHeaderIdentityFields = calibration.extractCandidateVisibleFields(makeHeaderIdentityZoneParserLedgerDetail({ inlineSummary: true }), win, {
    captured_at: "2026-08-08T00:00:03.700Z",
  });
  assert.equal(inlineHeaderIdentityFields.fields.display_name.value, "合成候选人申");
  assert.equal(inlineHeaderIdentityFields.fields.age_display.value, "28岁");
  assert.equal(inlineHeaderIdentityFields.fields.education.value, "本科");
  assert.equal(inlineHeaderIdentityFields.fields.work_years.value, "6年");
  assert.equal(inlineHeaderIdentityFields.fields.job_status.value, "离职·随时到岗");

  const actionTrapFields = calibration.extractCandidateVisibleFields(makeActionWrappedDisplayNameTrapDetail(), win, {
    captured_at: "2026-08-08T00:00:03.800Z",
  });
  assert.equal(actionTrapFields.fields.display_name, undefined);
  assert.notEqual(actionTrapFields.parser_diagnostics.identity_zone_status, "HEADER_IDENTITY_ZONE_QUALIFIED");
  assert(actionTrapFields.parser_diagnostics.interactive_control_excluded_count >= 1);
  assert(actionTrapFields.parser_diagnostics.action_control_signal_excluded_count >= 1);
  assert(!JSON.stringify(actionTrapFields).includes("收藏"));

  const noIdentityFields = calibration.extractCandidateVisibleFields(makeShortTextNoIdentityZoneDetail(), win, {
    captured_at: "2026-08-08T00:00:03.900Z",
  });
  assert.equal(noIdentityFields.fields.display_name, undefined);
  assert(["IDENTITY_ZONE_NOT_FOUND", "IDENTITY_ZONE_AMBIGUOUS"].includes(noIdentityFields.parser_diagnostics.identity_zone_status));
  assert(!JSON.stringify(noIdentityFields).includes("收藏"));
  const visibleFieldsReport = await calibration.scanDomCalibration(new FakeDocument([makeCandidateVisibleFieldsDetail()]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
  });
  const visibleFieldsReportJson = JSON.stringify(visibleFieldsReport);
  ["合成候选人甲", "负责业务平台建设", "合成科技有限公司", "后端开发"].forEach((rawValue) => {
    assert(!visibleFieldsReportJson.includes(rawValue), rawValue);
  });
  assert.equal(visibleFieldsReport.privacy_validation_result.ok, true);

  const reorderedStructuredReport = await calibration.scanDomCalibration(new FakeDocument([makeGenericStructuredDetail({ reorderedMeta: true })]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
  });
  assert.equal(reorderedStructuredReport.field_evidence.education.found, true);
  assert.equal(reorderedStructuredReport.field_evidence.experience_years.found, true);
  assert.equal(reorderedStructuredReport.field_evidence.location.found, true);
  assert.equal(reorderedStructuredReport.field_evidence.detail_field_qualified, true);

  const traceOnlyReport = await calibration.scanDomCalibration(new FakeDocument([makeFieldTraceNoCandidateDetail(97)]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
  });
  assert.equal(traceOnlyReport.detail_root_evidence.status, "DETAIL_ROOT_UNIQUE_OBSERVED_NOT_FROZEN");
  assert.equal(traceOnlyReport.field_evidence.discovered_field_candidate_count, 97);
  assert.equal(traceOnlyReport.field_evidence.structural_candidate_count, 0);
  assert.equal(traceOnlyReport.field_evidence.classified_field_candidate_count, 0);
  assert.equal(traceOnlyReport.field_evidence.assigned_unique_field_count, 0);
  assert.equal(traceOnlyReport.field_evidence.required_field_missing_count, 7);
  assertConservedFieldTrace(traceOnlyReport.field_evidence.field_pipeline_trace);
  assert.equal(traceOnlyReport.field_evidence.field_pipeline_trace.structural_candidate_count, 0);
  assert.equal(traceOnlyReport.field_evidence.field_pipeline_trace.classified_candidate_count, 0);
  assert.equal(traceOnlyReport.field_evidence.field_pipeline_trace.assigned_unique_field_count, 0);
  const noStructuralTrace = traceOnlyReport.field_evidence.field_pipeline_trace;
  assertDetectorLedgerConserved(noStructuralTrace);
  assert.equal(noStructuralTrace.detector_attempt_total, 291);
  assert.equal(noStructuralTrace.legacy_branch_detector_attempt_count, 0);
  assert(noStructuralTrace.audit_rows.every((row) => Array.isArray(row.detector_outcomes) && row.detector_outcomes.length >= 3));
  assert.equal(evidence.validateCalibrationReportInput(traceOnlyReport).ok, true);

  const ledgerRows = Array.from({ length: 2 }, () => ({
    detector_outcomes: FIELD_STRUCTURAL_DETECTORS.map((detector) => ({
      detector,
      outcome: "REJECTED",
      reason_code: `${detector}_REJECTED`,
    })),
  }));
  const ledgerSummary = calibration._test.detectorTraceSummary(ledgerRows, 2, FIELD_STRUCTURAL_DETECTORS);
  assert.equal(ledgerSummary.detector_invariant_status, "OK");
  assert.equal(ledgerSummary.detector_attempt_total, 6);
  assert.equal(calibration._test.validateDetectorLedgerSummary(ledgerSummary, 2, FIELD_STRUCTURAL_DETECTORS).invariant_status, "OK");
  const missingOutcomeSummary = calibration._test.detectorTraceSummary([{
    detector_outcomes: [{ detector: FIELD_STRUCTURAL_DETECTORS[0], outcome: "REJECTED", reason_code: "NO_LOCAL_PAIR" }],
  }], 1, FIELD_STRUCTURAL_DETECTORS);
  assert.equal(missingOutcomeSummary.detector_invariant_status, "FAILED");
  assert(missingOutcomeSummary.detector_invariant_failure_reasons.includes("PER_DETECTOR_OUTCOME_MISMATCH"));
  assert(calibration._test.validateDetectorLedgerSummary(missingOutcomeSummary, 1, FIELD_STRUCTURAL_DETECTORS).invariant_failure_reasons.includes("PER_DETECTOR_OUTCOME_MISMATCH"));
  const reasonMismatchSummary = cloneJson(ledgerSummary);
  reasonMismatchSummary.detector_ledgers[0].reason_counts = {};
  assert(calibration._test.validateDetectorLedgerSummary(reasonMismatchSummary, 2, FIELD_STRUCTURAL_DETECTORS).invariant_failure_reasons.includes("PER_DETECTOR_REASON_MISMATCH"));
  const duplicateDetectorSummary = cloneJson(ledgerSummary);
  duplicateDetectorSummary.detector_ledgers[1].detector_id = FIELD_STRUCTURAL_DETECTORS[0];
  assert(calibration._test.validateDetectorLedgerSummary(duplicateDetectorSummary, 2, FIELD_STRUCTURAL_DETECTORS).invariant_failure_reasons.includes("DETECTOR_ID_NOT_UNIQUE"));
  const detectorTypeMismatchSummary = cloneJson(ledgerSummary);
  detectorTypeMismatchSummary.detector_type_count = 2;
  assert(calibration._test.validateDetectorLedgerSummary(detectorTypeMismatchSummary, 2, FIELD_STRUCTURAL_DETECTORS).invariant_failure_reasons.includes("DETECTOR_TYPE_COUNT_MISMATCH"));
  const attemptMismatchSummary = cloneJson(ledgerSummary);
  attemptMismatchSummary.detector_attempt_total = 5;
  assert(calibration._test.validateDetectorLedgerSummary(attemptMismatchSummary, 2, FIELD_STRUCTURAL_DETECTORS).invariant_failure_reasons.includes("TOTAL_ATTEMPT_MISMATCH"));
  const invalidNumericSummary = cloneJson(ledgerSummary);
  invalidNumericSummary.scheduled_attempt_total = "6";
  invalidNumericSummary.detector_ledgers[0].accepted_count = -1;
  invalidNumericSummary.detector_ledgers[1].rejected_count = NaN;
  assert(calibration._test.validateDetectorLedgerSummary(invalidNumericSummary, 2, FIELD_STRUCTURAL_DETECTORS).invariant_failure_reasons.includes("INVALID_NON_NEGATIVE_INTEGER"));

  const layoutShadow = calibration._test.buildDetailLayoutShadowDetector(makeLayoutShadowDetail(), win, {
    qualified_detail_root_present: true,
  });
  assert.equal(layoutShadow.schema_version, calibration.DETAIL_LAYOUT_SHADOW_DETECTOR_VERSION);
  assert.equal(layoutShadow.shadow_only, true);
  assert.equal(layoutShadow.latest_scan_counted, false);
  assert.equal(layoutShadow.authoritative_field_pipeline_affected, false);
  assert.equal(layoutShadow.invariant_status, "OK");
  assert.equal(layoutShadow.detector_type_count, LAYOUT_SHADOW_DETECTORS.length);
  assert.equal(layoutShadow.detector_attempt_total, layoutShadow.candidate_input_count * LAYOUT_SHADOW_DETECTORS.length);
  assert(layoutShadow.accepted_relation_total >= 3);
  LAYOUT_SHADOW_DETECTORS.forEach((detector) => {
    const ledger = layoutShadow.detector_ledgers.find((item) => item.detector_id === detector);
    assert(ledger, detector);
    assert(ledger.accepted_count > 0, detector);
    assert.equal(ledger.input_count, layoutShadow.candidate_input_count, detector);
  });
  const layoutJson = JSON.stringify(layoutShadow);
  ["本科", "岗位", "地区", "经历结构摘要字段", "top-summary", "MASKED_LAYOUT", "XPath", "data-candidate-id"].forEach((rawValue) => {
    assert(!layoutJson.includes(rawValue), rawValue);
  });
  const notRunShadow = calibration._test.notRunDetailLayoutShadowDetector("NO_QUALIFIED_DETAIL_ROOT");
  assert.equal(notRunShadow.status, "NOT_EXECUTED");
  assert.equal(notRunShadow.invariant_status, "NOT_RUN");
  assert.equal(notRunShadow.detector_attempt_total, 0);
  const rejectedShadow = calibration._test.buildDetailLayoutShadowDetector(makeLayoutShadowRejectedDetail(), win, {
    qualified_detail_root_present: true,
  });
  assert.equal(rejectedShadow.accepted_relation_total, 0);
  assert.equal(rejectedShadow.status, "RECORDED_NO_RELATION_ACCEPTED");
  assert(rejectedShadow.detector_ledgers.some((ledger) => ledger.reason_counts.NOT_VISIBLE > 0));
  assert(rejectedShadow.detector_ledgers.some((ledger) => ledger.reason_counts.ANCESTOR_SCOPE_TOO_BROAD > 0));

  const ambiguousParentSlotReport = await calibration.scanDomCalibration(new FakeDocument([makeAmbiguousParentSlotDetail()]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
  });
  assert.equal(ambiguousParentSlotReport.field_evidence.education.found, false);
  assert.equal(ambiguousParentSlotReport.field_evidence.education.assignment_reason_code, "AMBIGUOUS_LABEL_VALUE_RELATION");

  const hiddenDetailReport = await calibration.scanDomCalibration(new FakeDocument([
    new FakeElement("aside", { className: "candidate-detail", style: { display: "none" }, rect: { width: 360, height: 500 }, children: detailFieldNodes().concat([detailActionButton()]) }),
  ]), win, { calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL" });
  assert.equal(hiddenDetailReport.detail_root_evidence.status, "DETAIL_ROOT_NOT_OBSERVED");
  assert.equal(hiddenDetailReport.detail_root_evidence.reason_code, "candidate_detail_not_observed");
  assert.equal(hiddenDetailReport.field_evidence.field_probe_execution_status, "NOT_RUN_NO_QUALIFIED_DETAIL_ROOT");
  assert.equal(hiddenDetailReport.field_evidence.discovered_field_candidate_count, 0);
  assert.equal(hiddenDetailReport.field_evidence.classified_field_candidate_count, 0);
  assert.equal(hiddenDetailReport.field_evidence.assigned_unique_field_count, 0);
  assert.deepEqual(hiddenDetailReport.field_evidence.structural_observations, []);

  const listOnlyDetailScan = await calibration.scanDomCalibration(new FakeDocument([makeList(15)]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_DETAIL",
  });
  assert.equal(listOnlyDetailScan.detail_root_evidence.status, "DETAIL_ROOT_NOT_OBSERVED");
  assert.equal(listOnlyDetailScan.detail_root_evidence.reason_code, "candidate_detail_not_observed");
  assert.equal(listOnlyDetailScan.page_kind, "candidate_list");
  assert.equal(listOnlyDetailScan.base_surface_state, "CANDIDATE_LIST");
  assert.equal(listOnlyDetailScan.detail_overlay_state, "NOT_OBSERVED");
  assert.equal(listOnlyDetailScan.detail_scope_match, false);
  assert.equal(listOnlyDetailScan.manual_calibration.scene_match, false);
  assert.equal(listOnlyDetailScan.field_evidence.field_probe_execution_status, "NOT_RUN_NO_QUALIFIED_DETAIL_ROOT");
  assert.equal(listOnlyDetailScan.field_evidence.field_probe_execution_reason_code, "candidate_detail_not_observed");
  assert.equal(listOnlyDetailScan.field_evidence.discovered_field_candidate_count, 0);
  assert.equal(listOnlyDetailScan.field_evidence.classified_field_candidate_count, 0);
  assert.equal(listOnlyDetailScan.field_evidence.assigned_unique_field_count, 0);
  assert.deepEqual(listOnlyDetailScan.field_evidence.structural_observations, []);
  assert(!JSON.stringify(listOnlyDetailScan.field_evidence).includes("inside_detail_root"));

  const baselineRejectsVisibleDetail = await calibration.capturePairedOverlayBaseline(new FakeDocument([
    makeList(15),
    makeGenericStructuredDetail(),
  ]), win, { pair_id: "pair-visible-detail" });
  assert.equal(baselineRejectsVisibleDetail.ok, false);
  assert.equal(baselineRejectsVisibleDetail.pair_status, "BASELINE_REJECTED_DETAIL_ALREADY_VISIBLE");
  assert.equal(baselineRejectsVisibleDetail.real_selector_frozen, false);

  const pairedList = makeList(15);
  const pairedDocument = new FakeDocument([pairedList]);
  const pairedBaseline = await calibration.capturePairedOverlayBaseline(pairedDocument, win, { pair_id: "pair-synthetic-success" });
  assert.equal(pairedBaseline.ok, true);
  assert.equal(pairedBaseline.pair_status, "BASELINE_CAPTURED_WAITING_FOR_USER_OPEN_DETAIL");
  assert.equal(pairedBaseline.probe_version, "candidate-detail-overlay-paired-delta-probe-v2");
  assert.equal(pairedBaseline.card_exclusion_gate, "candidate-list-card-hard-exclusion-v1");
  assert.equal(pairedBaseline.baseline_summary.list_card_exclusion_summary.status, "READY");
  assert.equal(pairedBaseline.evidence_request.one_capture_sufficient, true);
  pairedDocument.appendChild(makeGenericStructuredDetail());
  const pairedAfterEnvelope = await calibration.capturePairedOverlayAfter(pairedDocument, win, pairedBaseline._private_session, { pair_id: "pair-synthetic-success" });
  const pairedAfter = unwrapPairedOverlayAfter(pairedAfterEnvelope);
  assert.equal(pairedAfterEnvelope.candidate_visible_fields.schema_version, "candidate_visible_fields.v1");
  assert.equal(pairedAfterEnvelope.candidate_visible_fields_pipeline.schema_version, "candidate_visible_fields_pipeline.v2");
  assert.equal(pairedAfterEnvelope.candidate_visible_fields_pipeline.text_exported, false);
  assert.equal(pairedAfterEnvelope.candidate_visible_fields_pipeline.selector_exported, false);
  assert.equal(pairedAfterEnvelope.candidate_visible_fields_pipeline.dom_exported, false);
  assert.equal(pairedAfter.schema_version, "dom_calibration_report.v5");
  assert.equal(pairedAfter.scanner_version, "m2a-readonly-scanner-v9");
  assert.equal(pairedAfter.phase_status, "M2_A2_DETECTOR_LEDGER_UI_SEMANTICS_LAYOUT_SHADOW_READY");
  assert.equal(pairedAfter.next_required_status, "WAITING_FOR_CANDIDATE_DETAIL_LAYOUT_SHADOW_PAIRED_MANUAL_RETEST");
  assert.equal(pairedAfter.paired_overlay_probe.probe_version, "candidate-detail-overlay-paired-delta-probe-v2");
  assert.equal(pairedAfter.paired_overlay_probe.context_continuity_status, "CONTEXT_CONTINUOUS");
  assert.equal(pairedAfter.paired_overlay_probe.structural_delta_summary.delta_status, "DELTA_OBSERVED");
  assert(pairedAfter.paired_overlay_probe.structural_delta_summary.forwarded_candidate_count > 0);
  assert.equal(pairedAfter.paired_overlay_probe.region_convergence_summary.convergence_version, "candidate-detail-overlay-region-convergence-v1");
  assert.equal(pairedAfter.paired_overlay_probe.candidate_ledger_summary.ledger_version, "paired-overlay-candidate-ledger-v1");
  assert.equal(pairedAfter.paired_overlay_probe.candidate_ledger_summary.invariant_status, "OK");
  assert.equal(pairedAfter.paired_overlay_probe.root_field_dependency_audit.dependency_status, "NO_CIRCULAR_DEPENDENCY");
  assert.equal(pairedAfter.paired_overlay_probe.root_field_dependency_audit.pre_root_hint_uses_field_v3, false);
  assert.equal(pairedAfter.paired_overlay_probe.root_field_dependency_audit.field_v3_runs_before_root_qualified, false);
  assert.equal(pairedAfter.paired_overlay_probe.field_gate_summary.field_probe_execution_status, "EXECUTED_WITH_QUALIFIED_DETAIL_ROOT");
  assert.equal(pairedAfter.paired_overlay_probe.evidence_request.status, "NOT_REQUIRED_EVIDENCE_ALREADY_CAPTURED");
  assert.equal(pairedAfter.paired_overlay_probe.evidence_request.user_action, "NONE");
  assert.equal(pairedAfter.paired_overlay_probe.paired_diagnostic_evidence_obtained, true);
  assert.equal(pairedAfter.paired_overlay_probe.root_v2_forwarding_summary.root_input_mode, "paired_delta_candidates");
  assert.equal(pairedAfter.paired_overlay_probe.document_discovery_presence_guard_shadow.diagnostic_version, "document-discovery-presence-guard-shadow-v1");
  assert.equal(pairedAfter.paired_overlay_probe.document_discovery_presence_guard_shadow.latest_scan_counted, false);
  assert.equal(pairedAfter.paired_overlay_probe.document_discovery_presence_guard_shadow.baseline.root_input_mode, "document_discovery");
  assert.notEqual(pairedAfter.paired_overlay_probe.document_discovery_presence_guard_shadow.baseline.presence_guard_status, "NOT_APPLIED_PAIRED_PROVENANCE");
  assert.equal(pairedAfter.paired_overlay_probe.document_discovery_presence_guard_shadow.baseline.detail_overlay_state, "NOT_OBSERVED");
  assert.equal(pairedAfter.paired_overlay_probe.document_discovery_presence_guard_shadow.after.root_input_mode, "document_discovery");
  assert.equal(pairedAfter.paired_overlay_probe.latest_scan_counted, false);
  assert.equal(pairedAfter.evidence_summary.current_paired_diagnostic_counted, false);
  assert.equal(pairedAfter.evidence_summary.layout_shadow_manual_retest_completed, false);
  assert.equal(pairedAfter.evidence_summary.layout_shadow_latest_scan_counted, false);
  assert.equal(pairedAfter.evidence_summary.layout_shadow_authoritative_field_pipeline_affected, false);
  assert.equal(pairedAfter.detail_layout_shadow_detector.shadow_only, true);
  assert.equal(pairedAfter.detail_layout_shadow_detector.latest_scan_counted, false);
  assert.equal(pairedAfter.detail_layout_shadow_detector.authoritative_field_pipeline_affected, false);
  assert.equal(pairedAfter.real_selector_frozen, false);
  assert.equal(pairedAfter.privacy_validation_result.ok, true);
  const pairedJson = JSON.stringify(pairedAfter);
  ["20-30K", "3-5年", "本科", "匿名合成", "anonymous-row", "detail-current-title", "XPath", "data-candidate-id"].forEach((rawValue) => {
    assert(!pairedJson.includes(rawValue), rawValue);
  });
  assert(!pairedJson.includes("token_exported"));
  assert(pairedJson.includes("candidate_visible_fields_pipeline"));
  assert.equal(pairedAfter.candidate_visible_fields_pipeline.accepted_unique_field_count, pairedAfterEnvelope.candidate_visible_fields_pipeline.accepted_unique_field_count);
  const crowdedDocument = new FakeDocument([makeList(15)]);
  const crowdedBaseline = await calibration.capturePairedOverlayBaseline(crowdedDocument, win, { pair_id: "pair-105-like-ledger" });
  crowdedDocument.appendChild(new FakeElement("main", { className: "page-shell", rect: { width: 500, height: 600 } }));
  crowdedDocument.appendChild(new FakeElement("section", { className: "candidate-list-shadow", rect: { width: 500, height: 200 } }));
  crowdedDocument.appendChild(new FakeElement("iframe", { rect: { width: 300, height: 200 } }));
  crowdedDocument.appendChild(new FakeElement("div", { className: "app-root", rect: { width: 320, height: 160 } }));
  crowdedDocument.appendChild(makeUnqualifiedOverlayRegion(100));
  const crowdedAfter = unwrapPairedOverlayAfter(await calibration.capturePairedOverlayAfter(crowdedDocument, win, crowdedBaseline._private_session, { pair_id: "pair-105-like-ledger" }));
  const crowdedProbe = crowdedAfter.paired_overlay_probe;
  assert.equal(crowdedProbe.structural_delta_summary.discovered_candidate_count, 105);
  assert.equal(crowdedProbe.structural_delta_summary.hard_excluded_candidate_count, 4);
  assert.equal(crowdedProbe.structural_delta_summary.legacy_hard_exclusion_passed_count, 101);
  assert.equal(crowdedProbe.structural_delta_summary.projected_to_region_count, 101);
  assert.equal(crowdedProbe.structural_delta_summary.forwarded_candidate_count, 1);
  assert.equal(crowdedProbe.structural_delta_summary.root_actual_input_count, 1);
  assert.equal(crowdedProbe.structural_delta_summary.collapsed_descendant_or_equivalent_count, 100);
  assert.equal(crowdedProbe.audit_export_summary.audit_truncated, true);
  assert.equal(crowdedProbe.audit_export_summary.audit_limit, 40);
  assert.equal(crowdedProbe.audit_export_summary.audit_total_count, 105);
  assert.equal(crowdedProbe.audit_export_summary.audit_exported_count, 40);
  assert.equal(crowdedProbe.audit_export_summary.audit_omitted_count, 65);
  assert.equal(crowdedProbe.overlay_candidate_audit.length, 40);
  assert.equal(crowdedProbe.candidate_ledger_summary.invariant_status, "OK");
  assert.equal(crowdedProbe.candidate_ledger_summary.mapping_complete, true);
  assert.equal(crowdedProbe.candidate_ledger_summary.unmapped_count, 0);
  assert.equal(crowdedProbe.candidate_ledger_summary.raw_candidate_count, 105);
  assert.equal(crowdedProbe.candidate_ledger_summary.terminal_outcome_counts.HARD_EXCLUDED, 4);
  assert.equal(crowdedProbe.candidate_ledger_summary.terminal_outcome_counts.MAPPED_TO_REGION, 101);
  assert.equal(crowdedProbe.root_forwarding_map_summary.root_actual_input_count, 1);
  assert.equal(crowdedProbe.root_forwarding_map_summary.raw_candidate_mapped_count, 101);
  assert.equal(crowdedProbe.root_forwarding_map[0].mapped_raw_candidate_count, 101);
  assert.equal(crowdedProbe.root_forwarding_map[0].raw_candidate_ordinals_truncated, true);
  assert.equal(crowdedProbe.root_v2_input_summary.actual_input_count, 1);
  assert.equal(crowdedProbe.root_v2_input_summary.excludes_list_cards, true);
  assert.equal(crowdedProbe.root_v2_input_summary.excludes_list_card_descendants, true);
  assert.equal(crowdedProbe.root_v2_input_summary.excludes_iframe_boundary, true);
  assert.equal(crowdedProbe.root_v2_input_summary.excludes_trivial_leaves, true);
  assert.equal(crowdedProbe.root_v2_output_summary.root_candidate_count, 1);
  assert.equal(crowdedProbe.root_v2_output_summary.rejected_candidate_count, 1);
  assert.equal(crowdedProbe.field_gate_summary.field_probe_execution_status, "NOT_RUN_NO_QUALIFIED_DETAIL_ROOT");
  assert.equal(crowdedProbe.field_gate_summary.discovered_field_candidate_count, 0);
  assert.equal(crowdedProbe.field_gate_summary.classified_field_candidate_count, 0);
  assert.equal(crowdedProbe.field_gate_summary.assigned_unique_field_count, 0);
  assert.equal(crowdedAfter.field_evidence.field_probe_execution_status, "NOT_RUN_NO_QUALIFIED_DETAIL_ROOT");
  assert.equal(crowdedAfter.field_evidence.discovered_field_candidate_count, 0);
  assert.equal(crowdedAfter.field_evidence.classified_field_candidate_count, 0);
  assert.equal(crowdedAfter.field_evidence.assigned_unique_field_count, 0);
  assert.equal(crowdedProbe.root_field_dependency_audit.dependency_status, "NO_CIRCULAR_DEPENDENCY");
  assert.equal(crowdedProbe.root_field_dependency_audit.pre_root_hint_uses_field_v3, false);
  assert.equal(crowdedProbe.root_field_dependency_audit.field_v3_runs_before_root_qualified, false);
  assert(!JSON.stringify(crowdedAfter).includes("MASKED_NODE_"));
  const pairedListFirst = await evidence.addReportToSampleSet(null, report);
  const pairedListSecondReport = await calibration.scanDomCalibration(new FakeDocument([
    makeSceneTabs("CURRENT_JOB_LATEST"),
    makeAnonymousListOwner(6, {
      tagCount: 4,
      timelineCount: (index) => (index < 7 ? 3 : 2),
    }),
  ]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST",
    captured_at: "2026-08-08T00:00:01.500Z",
  });
  const pairedListSecond = await evidence.addReportToSampleSet(pairedListFirst.sample_set, pairedListSecondReport);
  assert.equal(pairedListSecond.summary.valid_count_only_sample_count, 2);
  const pairedSample = await evidence.addReportToSampleSet(pairedListSecond.sample_set, pairedAfter);
  assert.equal(pairedSample.ok, true);
  assert.equal(pairedSample.sample.counts_for_candidate_detail_evidence, false);
  assert.equal(pairedSample.sample.counts_for_candidate_detail_root_evidence, false);
  assert.equal(pairedSample.sample.counts_for_candidate_detail_field_evidence, false);
  assert.equal(pairedSample.sample.not_counted_reason, "PAIRED_OVERLAY_DIAGNOSTIC_NOT_COUNTED");
  assert.equal(pairedSample.summary.valid_count_only_sample_count, 2);
  assert.equal(pairedSample.summary.detail_observation_sample_count, 0);
  assert.equal(pairedSample.summary.detail_root_qualified_sample_count, 0);
  assert.equal(pairedSample.summary.detail_field_qualified_sample_count, 0);

  const noDeltaDocument = new FakeDocument([makeList(15)]);
  const noDeltaBaseline = await calibration.capturePairedOverlayBaseline(noDeltaDocument, win, { pair_id: "pair-no-delta" });
  const noDeltaAfter = unwrapPairedOverlayAfter(await calibration.capturePairedOverlayAfter(noDeltaDocument, win, noDeltaBaseline._private_session, { pair_id: "pair-no-delta" }));
  assert.equal(noDeltaAfter.paired_overlay_probe.pair_status, "AFTER_REJECTED_NO_STRUCTURAL_DELTA");
  assert.equal(noDeltaAfter.paired_overlay_probe.structural_delta_summary.delta_status, "NO_STRUCTURAL_DELTA");
  assert.equal(noDeltaAfter.paired_overlay_probe.root_v2_forwarding_summary.forwarded_candidate_count, 0);
  assert.equal(noDeltaAfter.field_evidence.field_probe_execution_status, "NOT_RUN_NO_QUALIFIED_DETAIL_ROOT");

  const changedContextBaseline = await calibration.capturePairedOverlayBaseline(new FakeDocument([makeList(15)]), win, { pair_id: "pair-context-change" });
  const changedContext = await calibration.capturePairedOverlayAfter(new FakeDocument([makeList(15), makeGenericStructuredDetail()]), win, changedContextBaseline._private_session, { pair_id: "pair-context-change" });
  assert.equal(changedContext.ok, false);
  assert.equal(changedContext.pair_status, "PAIR_CONTEXT_CHANGED");
  assert.equal(changedContext.reason_code, "frame_document_replaced");

  const cardDeltaList = makeList(15);
  const cardDeltaDocument = new FakeDocument([cardDeltaList]);
  const cardDeltaBaseline = await calibration.capturePairedOverlayBaseline(cardDeltaDocument, win, { pair_id: "pair-card-hard-exclusion" });
  cardDeltaList.appendChild(makeCard(16));
  const cardDeltaAfter = unwrapPairedOverlayAfter(await calibration.capturePairedOverlayAfter(cardDeltaDocument, win, cardDeltaBaseline._private_session, { pair_id: "pair-card-hard-exclusion" }));
  assert.equal(cardDeltaAfter.paired_overlay_probe.structural_delta_summary.forwarded_candidate_count, 0);
  assert(cardDeltaAfter.paired_overlay_probe.overlay_candidate_audit.some((item) => item.reason_code === "list_card_family_shape"));
  assert.equal(cardDeltaAfter.paired_overlay_probe.root_v2_forwarding_summary.root_reason_code, "paired_overlay_no_forwarded_candidate");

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
        children: [new FakeElement("span", { className: "title", text: "MASKED_TITLE" })],
      })),
    }),
  ]), win, { calibration_scene: "CURRENT_JOB_RECOMMENDED" });
  assert(vueOnly.candidate_card_selector_candidates.every((item) => !String(item.expression).includes("data-v-")));
  assert.equal(vueOnly.real_selector_frozen, false);

  const first = await evidence.addReportToSampleSet(null, report);
  assert.equal(first.ok, true);
  assert.equal(first.duplicate, false);
  assert.equal(first.summary.independent_sample_count, 1);
  assert.equal(first.summary.valid_count_only_sample_count, 1);
  assert.equal(first.summary.list_extraction_mode, "COUNT_ONLY");
  assert.equal(first.summary.field_evidence_status, "NOT_REQUIRED_FOR_CANDIDATE_LIST");
  assert.equal(first.summary.next_required_status, "WAITING_FOR_CURRENT_VISIBLE_CANDIDATE_LIST_MANUAL_RETEST");
  assert.deepEqual(first.summary.counted_list_scopes, ["CURRENT_VISIBLE_CANDIDATE_LIST"]);
  assert.deepEqual(first.summary.counted_manual_scenes, ["CURRENT_VISIBLE_CANDIDATE_LIST"]);
  assert.deepEqual(first.summary.legacy_counted_manual_scenes, []);
  assert.equal(first.summary.latest_scan_counted, true);

  const selectorKnownReport = {
    ...report,
    sample_id: "anonymous-selector-known",
    captured_at: "2026-08-08T00:00:00.100Z",
    candidate_card_selector_candidates: [{ expression: "article.synthetic-card", match_count: 15, frame_index: 0, frozen: false }],
    candidate_card_evidence: {
      ...report.candidate_card_evidence,
      selector_observations: [{ expression: "article.synthetic-card", match_count: 15, frame_index: 0, frozen: false }],
    },
    calibration_context: {
      ...report.calibration_context,
      redacted_structure_fingerprint: "anonymous-selector-known",
    },
  };
  const selectorUnknownReport = {
    ...report,
    sample_id: "anonymous-selector-unknown",
    captured_at: "2026-08-08T00:00:00.200Z",
    candidate_card_selector_candidates: [{ expression: "UNKNOWN", match_count: 15, frame_index: 0, frozen: false }],
    candidate_card_evidence: {
      ...report.candidate_card_evidence,
      selector_observations: [{ expression: "UNKNOWN", match_count: 15, frame_index: 0, frozen: false }],
    },
    calibration_context: {
      ...report.calibration_context,
      redacted_structure_fingerprint: "anonymous-selector-unknown",
    },
  };
  const selectorKnown = await evidence.addReportToSampleSet(null, selectorKnownReport);
  const selectorMixed = await evidence.addReportToSampleSet(selectorKnown.sample_set, selectorUnknownReport);
  assert.equal(selectorMixed.ok, true);
  assert.equal(selectorMixed.summary.valid_count_only_sample_count, 2);
  assert.equal(selectorMixed.summary.unique_card_selector_candidate_count, 1);
  assert.deepEqual(selectorMixed.summary.card_selector_candidates, ["article.synthetic-card"]);
  assert.equal(selectorMixed.summary.card_boundary_evidence_status, "LIST_COUNT_ONLY_CALIBRATION_COMPLETE");
  assert.equal(selectorMixed.summary.greeting_control_evidence_status, "LIST_COUNT_ONLY_CALIBRATION_COMPLETE");
  assert.equal(selectorMixed.summary.list_calibration_status, "COMPLETE");
  assert.equal(selectorMixed.summary.detail_calibration_status, "WAITING_FOR_FIRST_MANUAL_SAMPLE");
  assert.equal(selectorMixed.summary.phase_status, "M2_A2_DETECTOR_LEDGER_UI_SEMANTICS_LAYOUT_SHADOW_READY");
  assert.equal(selectorMixed.summary.next_required_status, "WAITING_FOR_CANDIDATE_DETAIL_LAYOUT_SHADOW_PAIRED_MANUAL_RETEST");
  assert.equal(selectorMixed.summary.valid_candidate_detail_sample_count, 0);
  assert.equal(selectorMixed.summary.detail_observation_sample_count, 0);
  assert.equal(selectorMixed.summary.detail_root_qualified_sample_count, 0);
  assert.equal(selectorMixed.summary.detail_field_qualified_sample_count, 0);
  assert.equal(selectorMixed.summary.real_selector_frozen, false);
  assert.deepEqual(selectorMixed.summary.counted_list_scopes, ["CURRENT_VISIBLE_CANDIDATE_LIST"]);
  assert.deepEqual(selectorMixed.summary.counted_manual_scenes, ["CURRENT_VISIBLE_CANDIDATE_LIST"]);
  assert.equal(selectorMixed.summary.next_suggested_scene, "CURRENT_VISIBLE_CANDIDATE_DETAIL");

  const selectorUnknownOnly = await evidence.addReportToSampleSet(null, selectorUnknownReport);
  assert.equal(selectorUnknownOnly.ok, true);
  assert.equal(selectorUnknownOnly.sample.candidate_card_boundary_status, "VALID");
  assert.equal(selectorUnknownOnly.summary.latest_card_boundary_status, "VALID");
  assert.equal(selectorUnknownOnly.summary.unique_card_selector_candidate_count, 0);
  assert.deepEqual(selectorUnknownOnly.summary.card_selector_candidates, []);
  assert.equal(selectorUnknownOnly.summary.card_boundary_evidence_status, "SINGLE_SAMPLE_INSUFFICIENT");

  const sameScene = await evidence.addReportToSampleSet(first.sample_set, {
    ...report,
    captured_at: "2026-08-08T00:00:01Z",
    sample_id: "different-sample-id",
  });
  assert.equal(sameScene.ok, true);
  assert.equal(sameScene.duplicate, true);
  assert.equal(sameScene.summary.independent_sample_count, 1);
  assert.equal(sameScene.summary.valid_count_only_sample_count, 1);
  assert.equal(sameScene.summary.duplicate_sample_count, 1);

  const otherSceneReport = await calibration.scanDomCalibration(documentRef, win, {
    calibration_scene: "CURRENT_JOB_LATEST",
    captured_at: "2026-08-08T00:00:02Z",
  });
  const second = await evidence.addReportToSampleSet(first.sample_set, otherSceneReport);
  assert.equal(second.ok, true);
  assert.equal(second.duplicate, true);
  assert.equal(second.sample.manual_scene, "CURRENT_VISIBLE_CANDIDATE_LIST");
  assert.equal(second.sample.raw_manual_scene, "CURRENT_JOB_LATEST");
  assert.equal(second.sample.counts_for_current_evidence, true);
  assert.equal(second.sample.not_counted_reason, "");
  assert.equal(second.summary.independent_sample_count, 1);
  assert.equal(second.summary.valid_count_only_sample_count, 1);
  assert.deepEqual(second.summary.counted_list_scopes, ["CURRENT_VISIBLE_CANDIDATE_LIST"]);

  const matchedLatestReport = await calibration.scanDomCalibration(new FakeDocument([
    makeSceneTabs("CURRENT_JOB_LATEST"),
    makeAnonymousListOwner(6, {
      tagCount: 4,
      timelineCount: (index) => (index < 7 ? 3 : 2),
    }),
  ]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST",
    captured_at: "2026-08-08T00:00:02.500Z",
  });
  const matchedLatest = await evidence.addReportToSampleSet(first.sample_set, matchedLatestReport);
  assert.equal(matchedLatest.ok, true);
  assert.equal(matchedLatest.sample.counts_for_current_evidence, true);
  assert.equal(matchedLatest.summary.valid_count_only_sample_count, 2);
  assert.equal(matchedLatest.summary.list_calibration_status, "COMPLETE");
  assert.equal(matchedLatest.summary.detail_calibration_status, "WAITING_FOR_FIRST_MANUAL_SAMPLE");
  assert.equal(matchedLatest.summary.phase_status, "M2_A2_DETECTOR_LEDGER_UI_SEMANTICS_LAYOUT_SHADOW_READY");
  assert.equal(matchedLatest.summary.next_required_status, "WAITING_FOR_CANDIDATE_DETAIL_LAYOUT_SHADOW_PAIRED_MANUAL_RETEST");
  assert.equal(matchedLatest.summary.next_suggested_scene, "CURRENT_VISIBLE_CANDIDATE_DETAIL");
  assert.equal(matchedLatest.summary.field_evidence_status, "DETAIL_FIELD_EVIDENCE_INSUFFICIENT");
  assert.equal(matchedLatest.summary.valid_candidate_detail_sample_count, 0);
  assert.equal(matchedLatest.summary.detail_observation_sample_count, 0);
  assert.equal(matchedLatest.summary.detail_root_qualified_sample_count, 0);
  assert.equal(matchedLatest.summary.detail_field_qualified_sample_count, 0);
  assert.deepEqual(matchedLatest.summary.counted_list_scopes, ["CURRENT_VISIBLE_CANDIDATE_LIST"]);
  assert.deepEqual(matchedLatest.summary.counted_manual_scenes, ["CURRENT_VISIBLE_CANDIDATE_LIST"]);

  const postCompletionListReport = await calibration.scanDomCalibration(new FakeDocument([
    makeSceneTabs("CURRENT_JOB_RECOMMENDED"),
    makeAnonymousListOwner(7, {
      tagCount: 4,
      timelineCount: (index) => (index < 7 ? 3 : 2),
    }),
  ]), win, {
    calibration_scene: "CURRENT_VISIBLE_CANDIDATE_LIST",
    captured_at: "2026-08-08T00:00:02.900Z",
  });
  const postCompletionList = await evidence.addReportToSampleSet(matchedLatest.sample_set, postCompletionListReport);
  assert.equal(postCompletionList.ok, true);
  assert.equal(postCompletionList.duplicate, false);
  assert.equal(postCompletionList.sample.counts_for_current_evidence, false);
  assert.equal(postCompletionList.sample.post_completion_list_observation, true);
  assert.equal(postCompletionList.sample.not_counted_reason, "POST_COMPLETION_LIST_OBSERVATION_NOT_COUNTED");
  assert.equal(postCompletionList.summary.valid_count_only_sample_count, 2);
  assert.equal(postCompletionList.summary.post_completion_list_observation_count, 1);
  assert.equal(postCompletionList.summary.latest_scan_counted, false);
  assert.equal(postCompletionList.summary.latest_post_completion_list_observation, true);
  assert.equal(postCompletionList.summary.latest_not_counted_reason, "POST_COMPLETION_LIST_OBSERVATION_NOT_COUNTED");
  assert.equal(postCompletionList.summary.list_calibration_status, "COMPLETE");

  const historicalThirdWasCounted = evidence.normalizeSampleSet({
    schema_version: "dom_calibration_sample_set.v4",
    samples: [
      { ...postCompletionList.sample, counts_for_current_evidence: true, post_completion_list_observation: false, not_counted_reason: "" },
      matchedLatest.sample_set.samples[1],
      matchedLatest.sample_set.samples[0],
    ],
    duplicate_sample_count: 0,
    list_duplicate_sample_count: 0,
    detail_duplicate_sample_count: 0,
  });
  assert.equal(historicalThirdWasCounted.summary.valid_count_only_sample_count, 2);
  assert.equal(historicalThirdWasCounted.summary.post_completion_list_observation_count, 1);
  assert.equal(historicalThirdWasCounted.summary.latest_scan_counted, false);
  assert.equal(historicalThirdWasCounted.summary.latest_not_counted_reason, "POST_COMPLETION_LIST_OBSERVATION_NOT_COUNTED");

  const countedDetail = await evidence.addReportToSampleSet(matchedLatest.sample_set, genericStructuredReport);
  assert.equal(countedDetail.ok, true);
  assert.equal(countedDetail.duplicate, false);
  assert.equal(countedDetail.sample.sample_kind, "candidate_detail_readonly");
  assert.equal(countedDetail.sample.counts_for_current_evidence, false);
  assert.equal(countedDetail.sample.counts_for_candidate_detail_evidence, true);
  assert.equal(countedDetail.sample.counts_for_candidate_detail_root_evidence, true);
  assert.equal(countedDetail.sample.counts_for_candidate_detail_field_evidence, true);
  assert.equal(countedDetail.summary.valid_count_only_sample_count, 2);
  assert.equal(countedDetail.summary.valid_candidate_detail_sample_count, 1);
  assert.equal(countedDetail.summary.detail_observation_sample_count, 1);
  assert.equal(countedDetail.summary.detail_root_qualified_sample_count, 1);
  assert.equal(countedDetail.summary.detail_field_qualified_sample_count, 1);
  assert.equal(countedDetail.summary.detail_calibration_status, "DETAIL_SAMPLE_OBSERVED_REVIEW_REQUIRED");
  assert.equal(countedDetail.summary.latest_detail_scan_counted, true);
  assert.equal(countedDetail.summary.latest_detail_scope, "CURRENT_VISIBLE_CANDIDATE_DETAIL");
  assert.equal(countedDetail.summary.real_selector_frozen, false);

  const legacyObservedDetailReport = {
    ...detailReport,
    sample_id: "legacy-detail-observation-only",
    captured_at: "2026-08-08T00:00:02.600Z",
    detail_root_evidence: {
      ...detailReport.detail_root_evidence,
      status: "DETAIL_ROOT_OBSERVED_NOT_FROZEN",
      detail_root_unique: false,
      detail_root_qualified: false,
      reason_code: "",
    },
    field_evidence: {
      ...detailReport.field_evidence,
      detail_field_qualified: false,
    },
    calibration_context: {
      ...detailReport.calibration_context,
      detail_root_status: "DETAIL_ROOT_OBSERVED_NOT_FROZEN",
      redacted_structure_fingerprint: "legacy-detail-observation-only",
    },
  };
  const legacyObservedDetail = await evidence.addReportToSampleSet(matchedLatest.sample_set, legacyObservedDetailReport);
  assert.equal(legacyObservedDetail.ok, true);
  assert.equal(legacyObservedDetail.sample.counts_for_candidate_detail_evidence, true);
  assert.equal(legacyObservedDetail.sample.counts_for_candidate_detail_root_evidence, false);
  assert.equal(legacyObservedDetail.sample.counts_for_candidate_detail_field_evidence, false);
  assert.equal(legacyObservedDetail.summary.detail_observation_sample_count, 1);
  assert.equal(legacyObservedDetail.summary.detail_root_qualified_sample_count, 0);
  assert.equal(legacyObservedDetail.summary.detail_field_qualified_sample_count, 0);

  const ambiguousDetailSample = await evidence.addReportToSampleSet(matchedLatest.sample_set, disjointDetailReport);
  assert.equal(ambiguousDetailSample.ok, true);
  assert.equal(ambiguousDetailSample.sample.counts_for_candidate_detail_evidence, false);
  assert.equal(ambiguousDetailSample.sample.counts_for_candidate_detail_root_evidence, false);
  assert.equal(ambiguousDetailSample.sample.counts_for_candidate_detail_field_evidence, false);
  assert.equal(ambiguousDetailSample.summary.detail_observation_sample_count, 0);
  assert.equal(ambiguousDetailSample.summary.detail_root_qualified_sample_count, 0);
  assert.equal(ambiguousDetailSample.summary.detail_field_qualified_sample_count, 0);

  const rootOnlyDetailSample = await evidence.addReportToSampleSet(matchedLatest.sample_set, multipleFieldReport);
  assert.equal(rootOnlyDetailSample.ok, true);
  assert.equal(rootOnlyDetailSample.sample.counts_for_candidate_detail_evidence, true);
  assert.equal(rootOnlyDetailSample.sample.counts_for_candidate_detail_root_evidence, true);
  assert.equal(rootOnlyDetailSample.sample.counts_for_candidate_detail_field_evidence, false);
  assert.equal(rootOnlyDetailSample.summary.detail_observation_sample_count, 1);
  assert.equal(rootOnlyDetailSample.summary.detail_root_qualified_sample_count, 1);
  assert.equal(rootOnlyDetailSample.summary.detail_field_qualified_sample_count, 0);

  const oldSubtypeFailedReport = {
    ...noActiveTabs,
    sample_id: "old-v5-subtype-failed-not-retro-counted",
    captured_at: "2026-08-08T00:00:02.750Z",
    manual_calibration: {
      ...noActiveTabs.manual_calibration,
      scene: "CURRENT_JOB_LATEST",
      scanner_scene: "UNKNOWN",
      scene_match: false,
      scene_mismatch_reason: "scanner_scene_subtype_unknown",
    },
    calibration_context: {
      ...noActiveTabs.calibration_context,
      manual_scene: "CURRENT_JOB_LATEST",
      scanner_scene: "UNKNOWN",
      scene_match: false,
      redacted_structure_fingerprint: "old-v5-subtype-failed-not-retro-counted",
    },
    evidence_summary: {
      ...noActiveTabs.evidence_summary,
      latest_manual_scene: "CURRENT_JOB_LATEST",
      latest_scanner_scene: "UNKNOWN",
      latest_scene_match: false,
      latest_scan_counted: false,
      latest_not_counted_reason: "manual_scene_does_not_match_scanner_page_state",
    },
  };
  delete oldSubtypeFailedReport.list_scope;
  delete oldSubtypeFailedReport.list_scope_match;
  delete oldSubtypeFailedReport.list_subtype;
  delete oldSubtypeFailedReport.list_subtype_reason_code;
  delete oldSubtypeFailedReport.list_subtype_required_for_counting;
  delete oldSubtypeFailedReport.manual_calibration.raw_scene;
  delete oldSubtypeFailedReport.manual_calibration.list_scope;
  delete oldSubtypeFailedReport.manual_calibration.list_scope_match;
  delete oldSubtypeFailedReport.manual_calibration.list_subtype_required_for_counting;
  delete oldSubtypeFailedReport.calibration_context.list_scope;
  delete oldSubtypeFailedReport.calibration_context.list_scope_match;
  delete oldSubtypeFailedReport.calibration_context.raw_manual_scene;
  const oldFailed = await evidence.addReportToSampleSet(first.sample_set, oldSubtypeFailedReport);
  assert.equal(oldFailed.ok, true);
  assert.equal(oldFailed.sample.counts_for_current_evidence, false);
  assert.equal(oldFailed.sample.not_counted_reason, "manual_scene_does_not_match_scanner_page_state");
  assert.equal(oldFailed.summary.valid_count_only_sample_count, 1);

  const mismatchReport = await calibration.scanDomCalibration(documentRef, win, {
    calibration_scene: "CANDIDATE_DETAIL",
    captured_at: "2026-08-08T00:00:03Z",
  });
  const mismatch = await evidence.addReportToSampleSet(second.sample_set, mismatchReport);
  assert.equal(mismatch.ok, true);
  assert.equal(mismatch.duplicate, false);
  assert.equal(mismatch.sample.sample_kind, "candidate_detail_readonly");
  assert.equal(mismatch.sample.counts_for_current_evidence, false);
  assert.equal(mismatch.sample.counts_for_candidate_detail_evidence, false);
  assert.equal(mismatch.summary.independent_sample_count, 1);
  assert.equal(mismatch.summary.valid_candidate_detail_sample_count, 0);

  const invalidBoundarySample = await evidence.addReportToSampleSet(second.sample_set, fakeLeafReport);
  assert.equal(invalidBoundarySample.ok, true);
  assert.equal(invalidBoundarySample.sample.counts_for_current_evidence, false);
  assert.equal(invalidBoundarySample.sample.not_counted_reason, "candidate_card_boundary_not_valid");
  assert.equal(invalidBoundarySample.summary.independent_sample_count, 1);
  assert.equal(invalidBoundarySample.summary.latest_visible_card_count, "UNKNOWN");
  assert.equal(invalidBoundarySample.summary.card_boundary_evidence_status, "CANDIDATE_CARD_BOUNDARY_INVALID");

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
  assert.equal(legacy.summary.independent_sample_count, 1);
  assert.equal(legacy.summary.legacy_sample_count, 1);
  assert.equal(legacy.summary.legacy_sample_warning, true);
  assert.equal(legacy.summary.valid_count_only_sample_count, 1);

  const oldV3Report = {
    schema_version: "dom_calibration_report.v3",
    report_family: "dom_calibration_report",
    source_report_schema_version: "dom_calibration_report.v2",
    evidence_schema_version: "dom_calibration_evidence.v2",
    sample_id: "old-v3-bad-boundary",
    captured_at: "2026-08-08T00:00:05Z",
    page_kind: "candidate_list",
    scanner_page_state: "candidate_list",
    page_origin: "https://www.zhipin.com",
    path_template: "/web/chat/recommend",
    title_type: "BOSS_RECRUITING_TITLE",
    frame_count: 1,
    frames: [{ index: 0, same_origin: true, safely_accessible: true, kind: "top" }],
    visible_candidate_card_count: 20,
    hidden_candidate_node_count: 0,
    candidate_card_count: 20,
    candidate_card_selector_candidates: [
      { expression: "span.tag-item", match_count: 68, frame_index: 0, frozen: false },
      { expression: "div.timeline-item", match_count: 41, frame_index: 0, frozen: false },
    ],
    fields: {},
    platform_id: { attribute_name: "UNKNOWN", exists: false, value_format: "UNKNOWN", hashed_samples: [], raw_value_stored: false },
    greeting_control: { selector_candidates: [], count: 0, visible_count: 0, disabled_count: 0, page_scoped_discovery_count: 17 },
    manual_calibration: {
      scene: "CURRENT_JOB_RECOMMENDED",
      scene_match: true,
      scene_mismatch_reason: "",
      scene_value_is_fixed_enum: true,
      saved_user_text: false,
    },
    calibration_context: {
      manual_scene: "CURRENT_JOB_RECOMMENDED",
      scanner_page_state: "candidate_list",
      scene_match: true,
      path_template: "/web/chat/recommend",
      frame_structure_summary: [{ index: 0, kind: "top", safely_accessible: true }],
      visible_card_count_bucket: "16+",
      redacted_structure_fingerprint: "anonymousbadboundaryv3",
      scanner_version: "m2a-readonly-scanner-v3",
      report_schema_version: "dom_calibration_report.v3",
      evidence_schema_version: "dom_calibration_evidence.v2",
    },
    candidate_card_evidence: {
      status: "SINGLE_SAMPLE_INSUFFICIENT",
      visible_card_count: 20,
      observed_card_count: 20,
      selector_observations: [{ expression: "span.tag-item", match_count: 68, frame_index: 0, frozen: false }],
      rejected_containers: [],
    },
    greeting_control_evidence: {
      status: "SINGLE_SAMPLE_INSUFFICIENT",
      selector_observations: [],
      per_card_counts: Array.from({ length: 20 }, (_item, index) => ({ card_index: index, frame_index: 0, greeting_control_count: 0 })),
      page_scoped_selector_used: false,
      generic_anchor_rejected: false,
      real_greeting_control_selector: "UNKNOWN",
      frozen: false,
    },
    page_classifier_evidence: { status: "STRUCTURAL_EVIDENCE_OBSERVED_NOT_FROZEN" },
    field_evidence: {},
    phase_status: "M2_A2_EVIDENCE_COLLECTION_READY",
    next_required_status: "WAITING_FOR_FIRST_V4_MANUAL_CALIBRATION_EXPORT",
    evidence_status: "CALIBRATION_EVIDENCE_INSUFFICIENT",
    evidence_collection_ready: true,
    selector_status: "CALIBRATION_EVIDENCE_INSUFFICIENT",
    real_selector_frozen: false,
    calibration_evidence_obtained: false,
    multi_sample_guidance: { single_sample_can_freeze: false },
    evidence_summary: {},
    privacy_rules: [],
    filtered_fields: [],
    unknowns: ["real_candidate_card_selector"],
    scanner_version: "m2a-readonly-scanner-v3",
    privacy_validation_result: { ok: true, blocked_categories: [] },
  };
  const oldV3 = await evidence.addReportToSampleSet(null, oldV3Report);
  assert.equal(oldV3.ok, true);
  assert.equal(oldV3.sample.counts_for_current_evidence, false);
  assert.equal(oldV3.sample.not_counted_reason, "INVALIDATED_BY_CARD_BOUNDARY_ALGORITHM_UPDATE");
  assert.equal(oldV3.summary.independent_sample_count, 0);
  assert.equal(oldV3.summary.invalidated_algorithm_sample_count, 1);
  assert.equal(oldV3.summary.card_boundary_evidence_status, "CANDIDATE_CARD_BOUNDARY_INVALID");

  const oldV4Report = {
    ...oldV3Report,
    schema_version: "dom_calibration_report.v4",
    source_report_schema_version: "dom_calibration_report.v3",
    evidence_schema_version: "dom_calibration_evidence.v3",
    sample_id: "old-v4-ancestor-boundary",
    candidate_card_boundary_status: "INVALID",
    card_boundary_algorithm_version: "card-boundary-ancestor-v2",
    card_instances_detected: false,
    real_candidate_card_selector: "UNKNOWN",
    scanner_version: "m2a-readonly-scanner-v4",
    calibration_context: {
      ...oldV3Report.calibration_context,
      scanner_version: "m2a-readonly-scanner-v4",
      report_schema_version: "dom_calibration_report.v4",
      evidence_schema_version: "dom_calibration_evidence.v3",
      card_boundary_algorithm_version: "card-boundary-ancestor-v2",
      candidate_card_boundary_status: "INVALID",
    },
    candidate_card_evidence: {
      ...oldV3Report.candidate_card_evidence,
      boundary_status: "INVALID",
      algorithm_version: "card-boundary-ancestor-v2",
    },
  };
  const oldV4 = await evidence.addReportToSampleSet(null, oldV4Report);
  assert.equal(oldV4.ok, true);
  assert.equal(oldV4.sample.counts_for_current_evidence, false);
  assert.equal(oldV4.sample.not_counted_reason, "PREVIOUS_ANCESTOR_ALGORITHM_NOT_COUNTED");
  assert.equal(oldV4.summary.independent_sample_count, 0);
  assert.equal(oldV4.summary.valid_count_only_sample_count, 0);
  assert.equal(oldV4.summary.legacy_sample_count, 1);
  assert.equal(oldV4.summary.invalidated_algorithm_sample_count, 0);

  const migratedV2Set = evidence.normalizeSampleSet({
    schema_version: "dom_calibration_sample_set.v2",
    samples: [{
      sample_id: "stored-old-v3",
      schema_version: "dom_calibration_report.v3",
      scanner_version: "m2a-readonly-scanner-v3",
      counts_for_current_evidence: true,
      report_fingerprint: "abc123",
    }],
    duplicate_sample_count: 0,
  });
  assert.equal(migratedV2Set.summary.independent_sample_count, 0);
  assert.equal(migratedV2Set.summary.invalidated_algorithm_sample_count, 1);

  const fieldInvalid = await calibration.buildCalibrationReport({
    ...makeSnapshot("CURRENT_JOB_RECOMMENDED", "candidate_list", 2),
    cards: makeSnapshot("CURRENT_JOB_RECOMMENDED", "candidate_list", 2).cards.map((card) => ({
      ...card,
      fields: { education: "EDUCATION_ENUM" },
    })),
  }, { calibration_scene: "CURRENT_JOB_RECOMMENDED" });
  assert.equal(fieldInvalid.fields.education.found, false);
  assert.equal(fieldInvalid.fields.education.unknown_reason, "NOT_REQUIRED_FOR_CANDIDATE_LIST");
  assert.equal(fieldInvalid.field_evidence.status, "NOT_REQUIRED_FOR_CANDIDATE_LIST");
  const diagnosticDocument = new FakeDocument([makeHeaderIdentityZoneParserLedgerDetail()], "BOSS Diagnostic Fixture");
  const diagnosticFirst = await calibration._test.captureRedactedDomStructureDiagnostic(diagnosticDocument, fakeWindow(), {
    captured_at: "2026-08-13T00:00:00.000Z",
  });
  assert.equal(diagnosticFirst.ok, true);
  const diagnosticReport = diagnosticFirst.data;
  assert.equal(diagnosticReport.schema_version, "dom_structure_diagnostic.v1");
  assert.equal(diagnosticReport.diagnostic_only, true);
  assert.equal(diagnosticReport.counts_for_evidence, false);
  assert.equal(diagnosticReport.real_selector_frozen, false);
  assert.equal(diagnosticReport.capture_scope, "CURRENT_UNIQUE_QUALIFIED_DETAIL_ROOT_ONLY");
  assert.deepEqual(diagnosticReport.authorized_use, ["IDENTITY_ZONE_DIAGNOSIS", "SECTION_HEADING_ENTRY_DIAGNOSIS"]);
  assert(diagnosticReport.prohibited_use.includes("SELECTOR_FREEZE"));
  assert.equal(diagnosticReport.one_shot.consumed_after_export, true);
  assert.equal(diagnosticReport.privacy.raw_text_exported, false);
  assert.equal(diagnosticReport.privacy.raw_class_exported, false);
  assert.equal(diagnosticReport.privacy.class_hash_salt_exported, false);
  assert(diagnosticReport.nodes.length > 10);
  assert.equal(diagnosticReport.nodes[0].node_id, "n001");
  assert.equal(diagnosticReport.nodes[0].parent_node_id, "");
  const diagnosticNodeById = new Map(diagnosticReport.nodes.map((node) => [node.node_id, node]));
  diagnosticReport.nodes.forEach((node, index) => {
    assert.equal(node.node_id, `n${String(index + 1).padStart(3, "0")}`);
    assert.equal(node.children_node_ids.length, node.child_count);
    if (node.parent_node_id) {
      const parent = diagnosticNodeById.get(node.parent_node_id);
      assert(parent, node.node_id);
      assert(parent.children_node_ids.includes(node.node_id), node.node_id);
    }
    node.children_node_ids.forEach((childId) => {
      const child = diagnosticNodeById.get(childId);
      assert(child, childId);
      assert.equal(child.parent_node_id, node.node_id);
    });
    assert(!Object.prototype.hasOwnProperty.call(node, "selector"));
    assert(!Object.prototype.hasOwnProperty.call(node, "raw_class"));
    assert(!Object.prototype.hasOwnProperty.call(node, "raw_id"));
    assert(!Object.prototype.hasOwnProperty.call(node, "textContent"));
    assert(!Object.prototype.hasOwnProperty.call(node, "innerText"));
  });
  assert(diagnosticReport.nodes.some((node) => node.text_type_enum === "SECTION_HEADING" && node.section_heading_subtype_enum === "JOB_EXPECTATION"));
  assert(diagnosticReport.nodes.some((node) => node.text_type_enum === "AGE"));
  assert(diagnosticReport.nodes.some((node) => node.text_type_enum === "EDUCATION"));
  assert(diagnosticReport.nodes.some((node) => node.text_type_enum === "WORK_YEARS"));
  assert(diagnosticReport.nodes.some((node) => node.identity_zone_candidate_signal === "IDENTITY_ZONE_CANDIDATE_SIGNAL"));
  const repeatedHashes = diagnosticReport.nodes.flatMap((node) => node.class_token_hashes || []).filter((hash, index, list) => list.indexOf(hash) !== index);
  assert(repeatedHashes.length > 0, "same class token should share a same-report hash");
  const diagnosticSecond = await calibration._test.captureRedactedDomStructureDiagnostic(diagnosticDocument, fakeWindow(), {
    captured_at: "2026-08-13T00:00:01.000Z",
  });
  assert.equal(diagnosticSecond.ok, true);
  assert.notDeepEqual(diagnosticSecond.data.nodes[0].class_token_hashes, diagnosticReport.nodes[0].class_token_hashes);
  const diagnosticJson = JSON.stringify(diagnosticReport);
  ["合成候选人申", "深圳", "后端开发", "企业服务", "合成科技有限公司", "负责订单系统建设", "candidate-detail", "anonymous-profile-header", "aria-label", "outerHTML", "innerHTML", "href", "src", "XPath"].forEach((rawValue) => {
    assert(!diagnosticJson.includes(rawValue), rawValue);
  });
  const oversizedDiagnostic = await calibration._test.buildRedactedDomStructureDiagnostic(new FakeElement("aside", {
    className: "candidate-detail modal-panel current position expect location education work-year salary summary skill",
    rect: { width: 420, height: 1200 },
    children: Array.from({ length: 1001 }, (_item, index) => new FakeElement("div", { text: `匿名节点${index}`, rect: { width: 80, height: 20 } })),
  }), fakeWindow());
  assert.equal(oversizedDiagnostic.ok, false);
  assert.equal(oversizedDiagnostic.error_code, "DIAGNOSTIC_NODE_LIMIT_EXCEEDED");

  const v2Fixture = makeV2ExpandedDiagnosticFixture();
  const v2Diagnostic = await calibration._test.buildExpandedRedactedDomStructureDiagnosticV2(v2Fixture.sideBranch, fakeWindow(), {
    captured_at: "2026-08-13T00:00:02.000Z",
  });
  assert.equal(v2Diagnostic.ok, true);
  const v2Report = v2Diagnostic.data;
  assert.equal(v2Report.schema_version, "dom_structure_diagnostic.v2");
  assert.equal(v2Report.capture_scope, "MINIMAL_COMMON_ANCESTOR_OF_IDENTITY_DETAIL_AND_V1_ROOT");
  assert.equal(v2Report.diagnostic_only, true);
  assert.equal(v2Report.counts_for_evidence, false);
  assert.equal(v2Report.real_selector_frozen, false);
  assert.equal(v2Report.v1_selected_root_included, true);
  assert.deepEqual(v2Report.diagnostic_markers, [
    "DIAGNOSTIC_ONLY_NOT_SELECTOR_EVIDENCE",
    "V2_SCOPE_NOT_AUTHORITATIVE_DETAIL_ROOT",
  ]);
  assert.equal(v2Report.scope_resolution.scope_status, "QUALIFIED");
  assert.equal(v2Report.scope_resolution.selected_scope_node_id, "n001");
  assert.notEqual(v2Report.scope_resolution.v1_selected_root_node_id, "n001");
  assert.equal(v2Report.scope_resolution.selected_ancestor_distance_from_v1_root, 1);
  assert.equal(v2Report.scope_resolution.identity_cluster_qualified_count >= 1, true);
  assert.equal(v2Report.scope_resolution.recognized_formal_section_subtype_count >= 2, true);
  assert(v2Report.scope_resolution.recognized_formal_section_subtypes.includes("JOB_EXPECTATION"));
  assert(v2Report.scope_resolution.recognized_formal_section_subtypes.includes("WORK_EXPERIENCE"));
  assert.equal(v2Report.summary.experience_overview_branch_count, 1);
  const v2NodesById = new Map(v2Report.nodes.map((node) => [node.node_id, node]));
  v2Report.nodes.forEach((node, index) => {
    assert.equal(node.node_id, `n${String(index + 1).padStart(3, "0")}`);
    assert.equal(node.children_node_ids.length, node.child_count);
    if (node.parent_node_id) {
      const parent = v2NodesById.get(node.parent_node_id);
      assert(parent, node.node_id);
      assert(parent.children_node_ids.includes(node.node_id), node.node_id);
    }
    node.children_node_ids.forEach((childId) => {
      const child = v2NodesById.get(childId);
      assert(child, childId);
      assert.equal(child.parent_node_id, node.node_id);
    });
    ["selector", "raw_class", "raw_id", "textContent", "innerText", "dom_path", "xpath", "coordinates"].forEach((key) => {
      assert(!Object.prototype.hasOwnProperty.call(node, key), `${node.node_id}:${key}`);
    });
  });
  const v2RootNode = v2Report.nodes.find((node) => node.relationship_enums.includes("V2_SCOPE_ROOT"));
  assert(v2RootNode);
  assert(!v2RootNode.direct_text_type_enums.includes("AGE"));
  assert(!v2RootNode.direct_text_type_enums.includes("WORK_YEARS"));
  assert(!v2RootNode.direct_text_type_enums.includes("SECTION_HEADING"));
  assert.equal(Number(v2RootNode.descendant_text_type_counts.AGE || 0) >= 1, true);
  assert.equal(Number(v2RootNode.descendant_text_type_counts.WORK_YEARS || 0) >= 1, true);
  assert.equal(Number(v2RootNode.descendant_formal_section_subtype_counts.WORK_EXPERIENCE || 0), 1);
  const formalHeadingNodes = v2Report.nodes.filter((node) => node.relationship_enums.includes("FORMAL_SECTION_HEADING"));
  assert.equal(formalHeadingNodes.filter((node) => node.direct_section_heading_subtype_enums.includes("WORK_EXPERIENCE")).length, 1);
  assert.equal(v2Report.nodes.some((node) => node.direct_text_type_enums.includes("SECTION_HEADING") && node.direct_section_heading_subtype_enums.includes("OTHER_SECTION_HEADING")), false);
  assert.equal(v2Report.nodes.some((node) => node.relationship_enums.includes("IDENTITY_CLUSTER_ROOT") && node.relationship_enums.includes("EXPERIENCE_OVERVIEW_BRANCH")), false);
  assert.equal(v2Report.nodes.filter((node) => node.relationship_enums.includes("V1_SELECTED_ROOT")).length, 1);
  assert.equal(v2Report.nodes.filter((node) => node.relationship_enums.includes("V2_SCOPE_ROOT")).length, 1);
  assertV2DiagnosticPrivacy(v2Report);
  const v2Second = await calibration._test.buildExpandedRedactedDomStructureDiagnosticV2(v2Fixture.sideBranch, fakeWindow(), {
    captured_at: "2026-08-13T00:00:03.000Z",
  });
  assert.equal(v2Second.ok, true);
  assert.notDeepEqual(v2Second.data.nodes[0].class_token_hashes, v2Report.nodes[0].class_token_hashes);
  const missingIdentityFixture = makeV2ExpandedDiagnosticFixture({ withIdentity: false, withAppShell: false });
  const missingIdentity = await calibration._test.buildExpandedRedactedDomStructureDiagnosticV2(missingIdentityFixture.sideBranch, fakeWindow());
  assert.equal(missingIdentity.ok, false);
  assert.equal(missingIdentity.error_code, "V2_EXPANDED_SCOPE_NOT_FOUND");
  const missingHeadingsFixture = makeV2ExpandedDiagnosticFixture({ withFormalSections: false, withAppShell: false });
  const missingHeadings = await calibration._test.buildExpandedRedactedDomStructureDiagnosticV2(missingHeadingsFixture.sideBranch, fakeWindow());
  assert.equal(missingHeadings.ok, false);
  assert.equal(missingHeadings.error_code, "V2_EXPANDED_SCOPE_NOT_FOUND");
  const appShellOnly = new FakeElement("main", {
    className: "app-shell page-layout",
    rect: { width: 800, height: 600 },
    children: [makeV2ExperienceOverviewBranch()],
  });
  new FakeDocument([appShellOnly]);
  const appShellRejected = await calibration._test.buildExpandedRedactedDomStructureDiagnosticV2(appShellOnly.children[0], fakeWindow());
  assert.equal(appShellRejected.ok, false);
  assert.equal(appShellRejected.error_code, "V2_SCOPE_APP_SHELL_REJECTED");
  const oversizedV2Root = new FakeElement("div", {
    className: "candidate-detail-surface",
    rect: { width: 800, height: 2000 },
    children: [
      new FakeElement("header", {
        className: "identity-summary",
        rect: { width: 400, height: 40 },
        children: [
          new FakeElement("span", { text: "25岁", rect: { width: 40, height: 20 } }),
          new FakeElement("span", { text: "本科", rect: { width: 40, height: 20 } }),
        ],
      }),
      makeSectionBlock("期望职位", new FakeElement("div", { text: "后端开发", rect: { width: 100, height: 20 } })),
      makeSectionBlock("工作经历", new FakeElement("div", { text: "负责订单系统建设", rect: { width: 100, height: 20 } })),
      ...Array.from({ length: 2001 }, (_item, index) => new FakeElement("div", { text: `匿名节点${index}`, rect: { width: 20, height: 10 } })),
      v2Fixture.sideBranch,
    ],
  });
  new FakeDocument([oversizedV2Root]);
  const oversizedV2 = await calibration._test.buildExpandedRedactedDomStructureDiagnosticV2(v2Fixture.sideBranch, fakeWindow());
  assert.equal(oversizedV2.ok, false);
  assert.equal(oversizedV2.error_code, "V2_DIAGNOSTIC_NODE_LIMIT_EXCEEDED");

  const strictRejected = evidence.validateCalibrationReportInput({
    ...legacyReport,
    unexpected: true,
  });
  assert.equal(strictRejected.ok, false);
  assert.equal(strictRejected.error_code, "CALIBRATION_REPORT_REJECTED");

  const request = protocol.buildScreeningRequest({
    job_key: "MASKED_JOB_KEY",
    screening_policy_version: "policy-v1",
    extension_candidate_id: "MASKED_EXTENSION_ROW",
    platform_candidate_id: "MASKED_PLATFORM_ID",
    visible_fields: {
      current_title: "MASKED_TITLE",
      raw_visible_fields: "must drop",
      age_or_age_range: "must drop",
      extension_candidate_id: "must drop",
    },
  });
  assert.equal(request.schema_version, "extension_screening_request.v1");
  assert.equal(request.visible_fields.current_title, "MASKED_TITLE");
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
  assert(!fixture.includes("data-candidate-id"));
  assert(!fixture.includes("Python Backend Engineer"));
  assert(!/1[3-9]\d{9}/.test(fixture));
  assert(!/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(fixture));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
