/*
 * ミリ神社 おみくじ用 宝石ビジュアル生成
 * 依存なし・SVGのみ。丸ブリリアントカットを斜め上から見た構図で組み立てる。
 */

const DEG = Math.PI / 180;
const CX = 400;

const GIRDLE = { cx: 400, cy: 430, rx: 232, ry: 88 };
const TABLE = { cx: 400, cy: 359, rx: 126, ry: 45 };
const CULET = [400, 656];

function ep(ellipse, deg) {
  const rad = deg * DEG;
  return [
    ellipse.cx + ellipse.rx * Math.cos(rad),
    ellipse.cy + ellipse.ry * Math.sin(rad)
  ];
}

function round(value) {
  return Math.round(value * 100) / 100;
}

function points(list) {
  return list.map(([x, y]) => `${round(x)},${round(y)}`).join(" ");
}

function polygon(list, attrs) {
  return `<polygon points="${points(list)}" ${attrs}/>`;
}

function polyline(list, attrs) {
  return `<polyline points="${points(list)}" ${attrs}/>`;
}

function escapeXml(value) {
  return String(value).replace(/[&<>\"]/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;"
  }[char]));
}

function linearGradient(id, stops, options = {}) {
  const {
    x1 = 0,
    y1 = 0,
    x2 = 0,
    y2 = 1,
    units = "objectBoundingBox"
  } = options;
  const body = stops.map(([offset, color, opacity = 1]) =>
    `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`
  ).join("");
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" gradientUnits="${units}">${body}</linearGradient>`;
}

function radialGradient(id, stops, options = {}) {
  const {
    cx = "50%",
    cy = "50%",
    r = "50%",
    units = "objectBoundingBox"
  } = options;
  const body = stops.map(([offset, color, opacity = 1]) =>
    `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`
  ).join("");
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" gradientUnits="${units}">${body}</radialGradient>`;
}

function sparklePath(x, y, radius, waist = 0.1) {
  const k = radius * waist;
  return [
    `M ${round(x)} ${round(y - radius)}`,
    `Q ${round(x + k)} ${round(y - k)} ${round(x + radius)} ${round(y)}`,
    `Q ${round(x + k)} ${round(y + k)} ${round(x)} ${round(y + radius)}`,
    `Q ${round(x - k)} ${round(y + k)} ${round(x - radius)} ${round(y)}`,
    `Q ${round(x - k)} ${round(y - k)} ${round(x)} ${round(y - radius)}`,
    "Z"
  ].join(" ");
}

function levelFor(angle, jitter) {
  const rad = angle * DEG;
  const dot = (Math.cos(rad) - Math.sin(rad)) * Math.SQRT1_2;
  let base = ((1 - dot) / 2) * 5;
  if (angle > 235 && angle < 305) base += 1.6;
  return Math.max(0, Math.min(5, Math.round(base + jitter)));
}

function clampLevel(value) {
  return Math.max(0, Math.min(5, Math.round(value)));
}

function facetArea(list) {
  let area = 0;
  for (let index = 0; index < list.length; index += 1) {
    const [x1, y1] = list[index];
    const [x2, y2] = list[(index + 1) % list.length];
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area) / 2;
}

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function buildMotif(palette, seed, uid) {
  const kind = palette.motif;
  if (!kind) return "";
  const colors = palette.motifColors ?? ["#ffffff", "#ffffff"];
  const strength = palette.motifStrength ?? 1;
  const random = makeRandom(seed);
  const blur = (key) => `filter="url(#${uid(key)})"`;
  const alpha = (value) => round(Math.min(0.48, value * strength));

  if (kind === "waves") {
    let out = "<g>";
    for (let index = 0; index < 5; index += 1) {
      const y = 340 + index * 38;
      out += `<path d="M 100 ${y} Q 220 ${y - 20} 360 ${y + 2} T 700 ${y - 6}" fill="none" stroke="${colors[index % 2]}" stroke-width="${round(16 - index * 1.4)}" opacity="${alpha(0.2 + index * 0.035)}" ${blur("b4")}/>`;
    }
    out += `<ellipse cx="290" cy="410" rx="104" ry="26" fill="${colors[0]}" opacity="${alpha(0.2)}" ${blur("b8")} transform="rotate(-8 290 410)"/>`;
    out += `<ellipse cx="520" cy="470" rx="76" ry="20" fill="${colors[0]}" opacity="${alpha(0.16)}" ${blur("b8")} transform="rotate(6 520 470)"/>`;
    out += `<ellipse cx="386" cy="360" rx="70" ry="16" fill="${colors[0]}" opacity="${alpha(0.14)}" ${blur("b8")} transform="rotate(-4 386 360)"/>`;
    out += "</g>";
    return out;
  }

  if (kind === "bands") {
    let out = "<g>";
    for (let index = 0; index < 8; index += 1) {
      const y = 310 + index * 42;
      const color = colors[index % 2];
      out += `<path d="M 70 ${y} Q 230 ${y - 24} 400 ${y + 8} T 730 ${y - 10}" fill="none" stroke="${color}" stroke-width="${index % 2 === 0 ? 18 : 10}" opacity="${alpha(index % 2 === 0 ? 0.18 : 0.28)}" ${blur("b4")}/>`;
    }
    out += "</g>";
    return out;
  }

  if (kind === "rings") {
    let out = `<g transform="rotate(-10 400 500)">`;
    for (let index = 0; index < 7; index += 1) {
      const rx = 54 + index * 36;
      const ry = 22 + index * 19;
      const color = colors[index % 2];
      out += `<ellipse cx="392" cy="500" rx="${rx}" ry="${ry}" fill="none" stroke="${color}" stroke-width="${index % 2 === 0 ? 11 : 6}" opacity="${alpha(index % 2 === 0 ? 0.3 : 0.22)}" ${blur("b4")}/>`;
    }
    out += "</g>";
    return out;
  }

  if (kind === "clouds") {
    let out = "<g>";
    for (let index = 0; index < 14; index += 1) {
      const x = 170 + random() * 460;
      const y = 320 + random() * 300;
      const rx = 40 + random() * 96;
      const ry = 16 + random() * 36;
      out += `<ellipse cx="${round(x)}" cy="${round(y)}" rx="${round(rx)}" ry="${round(ry)}" fill="${colors[index % 2]}" opacity="${alpha(0.08 + random() * 0.1)}" ${blur("b8")} transform="rotate(${round(-24 + random() * 48)} ${round(x)} ${round(y)})"/>`;
    }
    out += "</g>";
    return out;
  }

  if (kind === "opal") {
    let out = "<g>";
    for (let index = 0; index < 8; index += 1) {
      const x = 200 + random() * 400;
      const y = 340 + random() * 260;
      const rx = 32 + random() * 54;
      const ry = 16 + random() * 28;
      out += `<ellipse cx="${round(x)}" cy="${round(y)}" rx="${round(rx)}" ry="${round(ry)}" fill="${colors[index % colors.length]}" opacity="${alpha(0.16 + random() * 0.1)}" ${blur("b8")} transform="rotate(${round(-30 + random() * 60)} ${round(x)} ${round(y)})"/>`;
    }
    for (let index = 0; index < 24; index += 1) {
      const x = 170 + random() * 460;
      const y = 320 + random() * 300;
      const rx = 8 + random() * 28;
      const ry = 4 + random() * 13;
      out += `<ellipse cx="${round(x)}" cy="${round(y)}" rx="${round(rx)}" ry="${round(ry)}" fill="${colors[index % colors.length]}" opacity="${alpha(0.16 + random() * 0.14)}" ${blur("b4")} transform="rotate(${round(-30 + random() * 60)} ${round(x)} ${round(y)})"/>`;
    }
    for (let index = 0; index < 18; index += 1) {
      const x = 180 + random() * 440;
      const y = 330 + random() * 280;
      const radius = 1.5 + random() * 3.4;
      out += `<circle cx="${round(x)}" cy="${round(y)}" r="${round(radius)}" fill="${colors[index % colors.length]}" opacity="${round(0.45 + random() * 0.3)}"/>`;
    }
    out += "</g>";
    return out;
  }

  if (kind === "flash") {
    return `<g>
      <path d="M 120 500 L 690 330 L 710 420 L 160 600 Z" fill="${colors[0]}" opacity=".1" ${blur("b14")}/>
      <path d="M 190 570 L 640 410 L 660 470 L 230 640 Z" fill="${colors[1]}" opacity=".09" ${blur("b14")}/>
    </g>`;
  }

  return "";
}

export const diamondPalette = {
  crown: [
    ["#ffffff", "#f3fdff", "#d9f5ff"],
    ["#f6feff", "#dcf6ff", "#b6e5f8"],
    ["#e0f7ff", "#bce8fa", "#90c9e3"],
    ["#bde6f8", "#93c8e1", "#6799b8"],
    ["#93c8e1", "#6a9fbd", "#457494"],
    ["#689cba", "#4a7b99", "#2e5677"]
  ],
  pavilion: [
    ["#0a2138", "#123a5c", "#2a6488"],
    ["#0e2a45", "#1b4c70", "#3a7a9e"],
    ["#143a58", "#2a6488", "#5a9dbd"],
    ["#1d4d6e", "#3f7fa2", "#7fbdd8"],
    ["#2a6488", "#5a9dbd", "#a8dcef"],
    ["#3f7fa2", "#7fbdd8", "#d8f4ff"]
  ],
  girdle: [
    ["#ffffff", "#e8fbff", "#bdebfb"],
    ["#e6faff", "#c2ecfa", "#94cde5"],
    ["#b9e5f7", "#8fc4de", "#6497b6"],
    ["#7fb4d1", "#5b8eac", "#3a6686"],
    ["#4a7b99", "#35617f", "#224864"]
  ],
  warm: ["#fff8e8", "#ffe9bf", "#e8bf7a", "#b98a45"],
  halo: ["#c9f2ff", "#8fd8f8", "#5a9fd0"],
  caustic: ["#ffffff", "#bff0ff", "#bff0ff"],
  cutLabel: "ラウンドブリリアントカット"
};

export function createGemSvg({ id, name, talent, mineral, palette = diamondPalette }) {
  if (palette.cut && palette.cut !== "round") {
    return createShapedGemSvg({ id, name, talent, mineral, palette });
  }

  const uid = (key) => `${id}-${key}`;
  const ref = (key) => `url(#${uid(key)})`;

  const tableColors = palette.table ?? ["#eafaff", "#c9eafa", "#8fc4de", "#5f97b6"];
  const tableShadowColor = palette.tableShadow ?? "#08243c";
  const fireColors = palette.fire ?? ["#ff7a9e", "#ffb36b", "#ffe66d", "#7bf0b0", "#6bd8ff", "#b79bff"];
  const rimColors = palette.rim ?? ["#ffffff", "#e5faff", "#9fdcf7", "#f5d49a", "#c99a4f"];
  const culetColors = palette.culet ?? ["#ffffff", "#dff8ff", "#9fdcf7"];
  const highlightColor = palette.highlight ?? "#dff8ff";
  const tableEdgeColor = palette.tableEdge ?? "#3f6f90";
  const culetDotColor = palette.culetDot ?? "#0c2b44";
  const motif = buildMotif(palette, hashString(id), uid);
  const veil = palette.veil
    ? `<rect x="0" y="0" width="800" height="800" fill="${palette.veil.color}" opacity="${palette.veil.opacity}"/>`
    : "";

  const facetMarkup = (list, level, { split = false, stroke = "rgba(244,253,255,.3)" } = {}) => {
    if (split && list.length >= 3 && facetArea(list) > 1200) {
      const centerX = list.reduce((sum, [x]) => sum + x, 0) / list.length;
      const centerY = list.reduce((sum, [, y]) => sum + y, 0) / list.length;
      const offsets = [0, 1, -1, 0];
      return list.map((start, index) => {
        const end = list[(index + 1) % list.length];
        const facetLevel = clampLevel(level + offsets[index % offsets.length]);
        return polygon([start, end, [centerX, centerY]], `fill="${ref(`crown${facetLevel}`)}" stroke="${stroke}" stroke-width=".65" stroke-linejoin="round"`);
      }).join("");
    }
    return polygon(list, `fill="${ref(`crown${level}`)}" stroke="${stroke}" stroke-width=".8" stroke-linejoin="round"`);
  };

  const girdle = Array.from({ length: 32 }, (_, index) =>
    ep(GIRDLE, index * 11.25)
  );
  const girdleInner = Array.from({ length: 32 }, (_, index) => {
    const [x, y] = ep(GIRDLE, index * 11.25);
    return [GIRDLE.cx + (x - GIRDLE.cx) * 0.95, GIRDLE.cy + (y - GIRDLE.cy) * 0.95];
  });
  const table = Array.from({ length: 8 }, (_, index) =>
    ep(TABLE, 22.5 + index * 45)
  );

  const silhouette = [
    `M ${round(table[5][0])} ${round(table[5][1])}`,
    `L ${round(table[6][0])} ${round(table[6][1])}`,
    `L ${round(table[7][0])} ${round(table[7][1])}`,
    `Q 612 365 ${GIRDLE.cx + GIRDLE.rx} ${GIRDLE.cy}`,
    `L ${CULET[0]} ${CULET[1]}`,
    `L ${GIRDLE.cx - GIRDLE.rx} ${GIRDLE.cy}`,
    `Q 188 365 ${round(table[4][0])} ${round(table[4][1])}`,
    `L ${round(table[5][0])} ${round(table[5][1])}`,
    "Z"
  ].join(" ");

  const defs = [];

  palette.crown.forEach((stops, index) => {
    defs.push(linearGradient(uid(`crown${index}`), [
      [0, stops[0]],
      [0.46, stops[1]],
      [1, stops[2]]
    ], { x1: 200, y1: 240, x2: 620, y2: 560, units: "userSpaceOnUse" }));
  });

  palette.pavilion.forEach((stops, index) => {
    defs.push(linearGradient(uid(`pav${index}`), [
      [0, stops[0]],
      [0.55, stops[1]],
      [1, stops[2]]
    ], { x1: 400, y1: 430, x2: 400, y2: 656, units: "userSpaceOnUse" }));
  });

  palette.girdle.forEach((stops, index) => {
    defs.push(linearGradient(uid(`girdle${index}`), [
      [0, stops[0]],
      [0.5, stops[1]],
      [1, stops[2]]
    ], { x1: 180, y1: 330, x2: 630, y2: 530, units: "userSpaceOnUse" }));
  });

  defs.push(
    linearGradient(uid("gold"), [
      [0, "#fff4d8", 0.9],
      [0.45, "#ffdf9e", 0.85],
      [1, "#c99a4f", 0.8]
    ], { x1: 430, y1: 510, x2: 640, y2: 440, units: "userSpaceOnUse" }),
    linearGradient(uid("tableBase"), [
      [0, tableColors[0], 0.95],
      [0.35, tableColors[1], 0.94],
      [0.7, tableColors[2], 0.92],
      [1, tableColors[3], 0.9]
    ], { x1: 300, y1: 300, x2: 530, y2: 430, units: "userSpaceOnUse" }),
    radialGradient(uid("tableShadow"), [
      [0, tableShadowColor, 0],
      [0.38, tableShadowColor, 0.06],
      [0.7, tableShadowColor, 0.5],
      [1, tableShadowColor, 0.8]
    ], { cx: 400, cy: 359, r: 142, units: "userSpaceOnUse" }),
    radialGradient(uid("tableLight"), [
      [0, "#ffffff", 0],
      [0.55, "#ffffff", 0.04],
      [0.86, "#ffffff", 0.2],
      [1, "#ffffff", 0.32]
    ], { cx: 400, cy: 359, r: 142, units: "userSpaceOnUse" }),
    linearGradient(uid("window"), [
      [0, "#ffffff", 0],
      [0.32, "#ffffff", 0.66],
      [0.68, "#ffffff", 0.22],
      [1, "#ffffff", 0]
    ], { x1: 270, y1: 300, x2: 470, y2: 380, units: "userSpaceOnUse" }),
    linearGradient(uid("rainbow"), fireColors.map((color, index) => [
      index / (fireColors.length - 1),
      color,
      0.9
    ]), { x1: 280, y1: 380, x2: 560, y2: 540, units: "userSpaceOnUse" }),
    linearGradient(uid("shade"), [
      [0, "#061827", 0],
      [0.42, "#061827", 0.03],
      [0.74, "#061827", 0.24],
      [1, "#061827", 0.52]
    ], { x1: 220, y1: 280, x2: 660, y2: 640, units: "userSpaceOnUse" }),
    linearGradient(uid("rim"), [
      [0, rimColors[0], 0.95],
      [0.3, rimColors[1], 0.8],
      [0.58, rimColors[2], 0.62],
      [0.8, rimColors[3], 0.55],
      [1, rimColors[4], 0.7]
    ], { x1: 170, y1: 290, x2: 650, y2: 660, units: "userSpaceOnUse" }),
    radialGradient(uid("halo"), [
      [0, palette.halo[0], 0.4],
      [0.36, palette.halo[1], 0.18],
      [0.68, palette.halo[2], 0.06],
      [1, palette.halo[2], 0]
    ]),
    radialGradient(uid("caustic"), [
      [0, palette.caustic[0], 0.85],
      [0.4, palette.caustic[1], 0.4],
      [1, palette.caustic[2], 0]
    ]),
    radialGradient(uid("sparkle"), [
      [0, "#ffffff", 1],
      [0.28, "#ffffff", 0.98],
      [0.58, "#e6faff", 0.6],
      [1, "#e6faff", 0]
    ]),
    radialGradient(uid("culetGlow"), [
      [0, culetColors[0], 0.9],
      [0.35, culetColors[1], 0.45],
      [1, culetColors[2], 0]
    ]),
    `<filter id="${uid("b1")}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.1"/></filter>`,
    `<filter id="${uid("b2")}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>`,
    `<filter id="${uid("b4")}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter>`,
    `<filter id="${uid("b8")}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>`,
    `<filter id="${uid("b14")}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="14"/></filter>`,
    `<clipPath id="${uid("gemClip")}"><path d="${silhouette}"/></clipPath>`,
    `<clipPath id="${uid("tableClip")}">${polygon(table, "")}</clipPath>`
  );

  const midRing = Array.from({ length: 17 }, (_, index) => {
    const [x, y] = girdle[index];
    return [x + (CULET[0] - x) * 0.42, y + (CULET[1] - y) * 0.42];
  });

  let pavilion = "";
  for (let index = 0; index < 16; index += 1) {
    const start = girdle[index];
    const end = girdle[index + 1];
    const midStart = midRing[index];
    const midEnd = midRing[index + 1];
    const mid = 5.625 + index * 11.25;
    const distance = Math.abs(mid - 90);
    let baseLevel;
    if (distance < 24) baseLevel = 5;
    else if (distance < 48) baseLevel = 4;
    else if (distance < 72) baseLevel = 3;
    else if (distance < 96) baseLevel = 2;
    else if (distance < 120) baseLevel = 1;
    else baseLevel = 0;
    const bandJitter = index % 2 === 0 ? 0.8 : -0.8;
    const bandLevel = Math.max(0, Math.min(4, Math.round(baseLevel + bandJitter)));
    const mainLevel = Math.max(0, Math.min(5, Math.round(baseLevel - 1 - bandJitter * 0.3)));

    pavilion += polygon([start, end, midEnd, midStart], `fill="${ref(`pav${bandLevel}`)}" opacity=".94" stroke="rgba(210,245,255,.2)" stroke-width=".7" stroke-linejoin="round"`);
    pavilion += polygon([midStart, midEnd, CULET], `fill="${ref(`pav${mainLevel}`)}" stroke="rgba(200,240,255,.18)" stroke-width=".7" stroke-linejoin="round"`);
  }
  pavilion += polyline(midRing, `fill="none" stroke="rgba(226,250,255,.24)" stroke-width=".8" stroke-linejoin="round"`);

  let crown = "";
  for (let index = 0; index < 8; index += 1) {
    const axis = 22.5 + index * 45;
    const tableStart = table[index];
    const tableEnd = table[(index + 1) % 8];
    const left = girdle[(1 + index * 4) % 32];
    const tip = girdle[(2 + index * 4) % 32];
    const right = girdle[(3 + index * 4) % 32];
    const starTip = girdle[(4 + index * 4) % 32];
    const nextLeft = girdle[(5 + index * 4) % 32];
    const jitter = index % 2 === 0 ? 0.85 : -0.85;

    const kiteLeft = levelFor(axis - 6, jitter);
    const kiteRight = levelFor(axis + 6, -jitter);
    const star = levelFor(axis + 22.5, jitter * 0.7);
    const girdleRight = levelFor(axis + 17, -jitter * 0.5);
    const girdleLeft = levelFor(axis + 28, jitter * 0.5);

    const isFront = axis > 30 && axis < 150;
    if (isFront) {
      const mid = [(tableStart[0] + tip[0]) / 2, (tableStart[1] + tip[1]) / 2];
      crown += facetMarkup([tableStart, left, mid], Math.min(5, kiteLeft + 1), { stroke: "rgba(244,253,255,.3)" });
      crown += facetMarkup([left, tip, mid], Math.max(0, kiteLeft - 1), { stroke: "rgba(210,240,255,.22)" });
      crown += facetMarkup([tableStart, mid, right], Math.min(5, kiteRight + 1), { stroke: "rgba(244,253,255,.26)" });
      crown += facetMarkup([mid, tip, right], Math.max(0, kiteRight - 1), { stroke: "rgba(210,240,255,.2)" });

      const starA = [(tableStart[0] + starTip[0]) / 2, (tableStart[1] + starTip[1]) / 2];
      const starB = [(tableEnd[0] + starTip[0]) / 2, (tableEnd[1] + starTip[1]) / 2];
      crown += facetMarkup([tableStart, tableEnd, starB, starA], Math.min(5, star + 1), { stroke: "rgba(255,255,255,.28)" });
      crown += facetMarkup([starA, starB, starTip], Math.max(0, star - 1), { stroke: "rgba(210,240,255,.2)" });
    } else {
      crown += facetMarkup([tableStart, left, tip], kiteLeft, { stroke: "rgba(244,253,255,.3)" });
      crown += facetMarkup([tableStart, tip, right], kiteRight, { stroke: "rgba(244,253,255,.26)" });
      crown += facetMarkup([tableStart, tableEnd, starTip], star, { stroke: "rgba(255,255,255,.3)" });
    }
    crown += polygon([tableStart, right, starTip], `fill="${ref(`crown${girdleRight}`)}" opacity=".95" stroke="rgba(255,255,255,.24)" stroke-width=".7" stroke-linejoin="round"`);
    crown += polygon([tableEnd, starTip, nextLeft], `fill="${ref(`crown${girdleLeft}`)}" opacity=".92" stroke="rgba(255,255,255,.22)" stroke-width=".7" stroke-linejoin="round"`);
  }

  let girdleBand = "";
  for (let index = 0; index < 32; index += 1) {
    const angle = index * 11.25 + 5.625;
    const outerA = girdle[index];
    const outerB = girdle[(index + 1) % 32];
    const innerB = girdleInner[(index + 1) % 32];
    const innerA = girdleInner[index];
    const isGold = angle > 8 && angle < 86;
    if (isGold) {
      girdleBand += polygon([outerA, outerB, innerB, innerA], `fill="${ref("gold")}" opacity="${0.32 + 0.22 * Math.sin((angle - 8) / 78 * Math.PI)}" stroke="rgba(255,244,214,.3)" stroke-width=".5" stroke-linejoin="round"`);
    } else {
      const level = Math.min(4, levelFor(angle, index % 2 === 0 ? 0.5 : -0.5));
      girdleBand += polygon([outerA, outerB, innerB, innerA], `fill="${ref(`girdle${level}`)}" stroke="rgba(255,255,255,.22)" stroke-width=".5" stroke-linejoin="round"`);
    }
  }

  const tableShape = polygon(table, `fill="${ref("tableBase")}"`);

  let tableRays = "";
  for (let index = 0; index < 8; index += 1) {
    const corner = 22.5 + index * 45;
    const a = ep({ ...TABLE, rx: TABLE.rx * 0.97, ry: TABLE.ry * 0.97 }, corner - 4.5);
    const b = ep({ ...TABLE, rx: TABLE.rx * 0.97, ry: TABLE.ry * 0.97 }, corner + 4.5);
    const midA = ep({ ...TABLE, rx: TABLE.rx * 0.97, ry: TABLE.ry * 0.97 }, corner + 18);
    const midB = ep({ ...TABLE, rx: TABLE.rx * 0.97, ry: TABLE.ry * 0.97 }, corner + 27);
    tableRays += polygon([[TABLE.cx, TABLE.cy], a, b], `fill="${ref("tableShadow")}" opacity="${index % 2 === 0 ? 0.95 : 0.72}"`);
    tableRays += polygon([[TABLE.cx, TABLE.cy], midA, midB], `fill="${ref("tableLight")}" opacity="${index % 2 === 0 ? 0.7 : 0.5}"`);
  }

  const tableInner = polygon(
    Array.from({ length: 8 }, (_, index) =>
      ep({ ...TABLE, rx: TABLE.rx * 0.72, ry: TABLE.ry * 0.72 }, 22.5 + index * 45)
    ),
    `fill="none" stroke="rgba(255,255,255,.18)" stroke-width=".7"`
  );

  const tableDecor = `<g clip-path="url(#${uid("tableClip")})">
    <ellipse cx="348" cy="335" rx="88" ry="15" transform="rotate(-38 348 335)" fill="${ref("window")}" filter="url(#${uid("b8")})" opacity=".55"/>
    <ellipse cx="470" cy="393" rx="40" ry="7" transform="rotate(-38 470 393)" fill="#ffe8bc" opacity=".16" filter="url(#${uid("b4")})"/>
    ${tableRays}
    ${tableInner}
    <circle cx="${TABLE.cx}" cy="${TABLE.cy}" r="34" fill="${ref("culetGlow")}" opacity=".5" filter="url(#${uid("b4")})"/>
    <circle cx="${TABLE.cx}" cy="${TABLE.cy}" r="5" fill="${culetDotColor}" opacity=".28"/>
    <path d="${sparklePath(TABLE.cx, TABLE.cy, 14, 0.07)}" fill="${ref("sparkle")}" opacity=".8"/>
    <path d="${sparklePath(456, 369, 5, 0.12)}" fill="${ref("sparkle")}" opacity=".45"/>
    <path d="${sparklePath(346, 399, 4, 0.12)}" fill="${ref("sparkle")}" opacity=".4"/>
  </g>`;

  const tableBorder = [
    polygon(table, `fill="none" stroke="${tableEdgeColor}" stroke-width="1" stroke-linejoin="round" opacity=".3"`),
    polyline([table[4], table[5], table[6]], `fill="none" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" opacity=".3"`),
    polyline([table[0], table[1], table[2], table[3]], `fill="none" stroke="${ref("gold")}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" opacity=".38"`)
  ].join("");

  const pavilionHighlights = [
    `<path d="M 168 430 A 232 88 0 0 0 632 430" fill="none" stroke="#061827" stroke-width="5" opacity=".34" filter="url(#${uid("b2")})" transform="translate(0 3)"/>`,
    `<ellipse cx="400" cy="540" rx="48" ry="86" fill="${highlightColor}" opacity=".18" filter="url(#${uid("b14")})"/>`,
    `<ellipse cx="400" cy="542" rx="17" ry="66" fill="#ffffff" opacity=".26" filter="url(#${uid("b8")})"/>`,
    `<ellipse cx="400" cy="630" rx="44" ry="22" fill="#020b18" opacity=".48" filter="url(#${uid("b8")})"/>`,
    `<path d="M 400 518 L 400 642" stroke="#ffffff" stroke-width="1.1" opacity=".2" filter="url(#${uid("b1")})"/>`,
    `<path d="M 360 512 L 388 636" stroke="${highlightColor}" stroke-width="1" opacity=".14" filter="url(#${uid("b1")})"/>`,
    `<path d="M 440 512 L 412 636" stroke="${highlightColor}" stroke-width="1" opacity=".14" filter="url(#${uid("b1")})"/>`
  ].join("");

  const crownHighlights = [
    `<ellipse cx="286" cy="322" rx="82" ry="26" transform="rotate(-28 286 322)" fill="#ffffff" opacity=".22" filter="url(#${uid("b14")})"/>`,
    `<path d="M ${round(table[0][0])} ${round(table[0][1] + 4)} L ${round(table[1][0])} ${round(table[1][1] + 4)} L ${round(table[2][0])} ${round(table[2][1] + 4)} L ${round(table[3][0])} ${round(table[3][1] + 4)}" fill="none" stroke="#1a3f5c" stroke-width="5" opacity=".22" filter="url(#${uid("b2")})"/>`,
    `<path d="M 168 430 A 232 88 0 0 0 632 430" fill="none" stroke="#061827" stroke-width="3" opacity=".3" filter="url(#${uid("b2")})"/>`,
    `<path d="M 168 430 A 232 88 0 0 1 632 430" fill="none" stroke="#ffffff" stroke-width="1.1" opacity=".24" filter="url(#${uid("b1")})"/>`,
    `<path d="M 516 342 Q 612 365 632 430" fill="none" stroke="#ffe9bd" stroke-width="2.4" opacity=".3" filter="url(#${uid("b2")})"/>`,
    `<path d="M 284 342 Q 188 365 168 430" fill="none" stroke="#ffffff" stroke-width="2" opacity=".42" filter="url(#${uid("b1")})"/>`
  ].join("");

  const fire = [
    `<path d="M 430 486 L 520 540 L 442 560 Z" fill="${ref("rainbow")}" opacity=".18" filter="url(#${uid("b2")})"/>`,
    `<path d="M 380 492 L 462 566 L 388 558 Z" fill="${ref("rainbow")}" opacity=".12" filter="url(#${uid("b4")})"/>`
  ].join("");

  const outlineLayer = [
    `<path d="${silhouette}" fill="none" stroke="${ref("rim")}" stroke-width="6" opacity=".14" filter="url(#${uid("b4")})"/>`,
    `<path d="${silhouette}" fill="none" stroke="${ref("rim")}" stroke-width="1.6" stroke-linejoin="round"/>`,
    `<path d="M ${GIRDLE.cx - GIRDLE.rx} ${GIRDLE.cy} A ${GIRDLE.rx} ${GIRDLE.ry} 0 0 0 ${GIRDLE.cx + GIRDLE.rx} ${GIRDLE.cy}" fill="none" stroke="#ffffff" stroke-width="1.1" opacity=".4"/>`
  ].join("");

  const sparkleData = [
    [196, 240, 25, 0.95, 0],
    [610, 262, 15, 0.8, 0.8],
    [662, 488, 20, 0.9, 1.6],
    [540, 646, 12, 0.7, 2.4],
    [166, 520, 11, 0.65, 3.1],
    [408, 126, 9, 0.58, 1.2],
    [706, 610, 8, 0.54, 2.1],
    [296, 712, 7, 0.5, 0.5],
    [252, 390, 8, 0.55, 1.9],
    [566, 394, 6, 0.48, 2.8]
  ];
  const sparkles = sparkleData.map(([x, y, radius, opacity, delay]) =>
    `<path d="${sparklePath(x, y, radius)}" fill="${ref("sparkle")}" opacity="${opacity}" class="gem-sparkle" style="animation-delay:${delay}s"/>`
  ).join("");

  return `<svg class="gem-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" role="img" aria-labelledby="${uid("title")} ${uid("desc")}" preserveAspectRatio="xMidYMid meet">
  <title id="${uid("title")}">${escapeXml(name)}</title>
  <desc id="${uid("desc")}">${escapeXml(talent)}をイメージした${escapeXml(mineral)}の宝石。${escapeXml(name)}。</desc>
  <defs>${defs.join("")}</defs>
  <g class="gem-aura">
    <ellipse cx="${CX}" cy="390" rx="340" ry="318" fill="${ref("halo")}" class="gem-halo"/>
    <ellipse cx="${CX}" cy="430" rx="318" ry="292" fill="none" stroke="#e6c27a" stroke-width="1" opacity=".16"/>
    <ellipse cx="${CX}" cy="700" rx="188" ry="20" fill="#020b18" opacity=".5" filter="url(#${uid("b14")})"/>
    <ellipse cx="${CX}" cy="702" rx="202" ry="26" fill="${ref("caustic")}" filter="url(#${uid("b14")})" opacity=".88"/>
    <path d="M 220 700 Q 400 668 580 700" fill="none" stroke="${ref("rainbow")}" stroke-width="5" filter="url(#${uid("b4")})" opacity=".24"/>
    <path d="M 258 696 Q 400 678 542 696" fill="none" stroke="#ffffff" stroke-width="1.5" filter="url(#${uid("b2")})" opacity=".38"/>
  </g>
  <g class="gem-float">
    <g transform="rotate(-7 400 450)">
      <g class="gem-body">
        <path d="${silhouette}" fill="#020b18" opacity=".35" filter="url(#${uid("b8")})" transform="translate(0 12)"/>
        <g clip-path="url(#${uid("gemClip")})">
          ${pavilion}
          ${pavilionHighlights}
          ${crown}
          ${tableShape}
          ${tableDecor}
          ${tableBorder}
          ${motif}
          ${veil}
          ${girdleBand}
          <rect x="0" y="0" width="800" height="800" fill="${ref("shade")}"/>
          <g class="gem-sheen">
            <rect x="-300" y="0" width="240" height="800" fill="#ffffff" opacity=".13" transform="rotate(20 400 400)"/>
          </g>
          ${crownHighlights}
          ${fire}
        </g>
        ${outlineLayer}
      </g>
      ${sparkles}
    </g>
  </g>
</svg>`;
}
function pearOutline(cx, cy, rx, ry, n) {
  const topCy = cy - ry * 0.32;
  const topRy = ry * 0.68;
  const right = [cx + rx, topCy];
  const left = [cx - rx, topCy];
  const bottom = [cx, cy + ry];
  const points = [];
  const steps = 44;
  const cubic = (p0, c1, c2, p3, t) => {
    const mt = 1 - t;
    return [
      mt * mt * mt * p0[0] + 3 * mt * mt * t * c1[0] + 3 * mt * t * t * c2[0] + t * t * t * p3[0],
      mt * mt * mt * p0[1] + 3 * mt * mt * t * c1[1] + 3 * mt * t * t * c2[1] + t * t * t * p3[1]
    ];
  };

  const rightOut = [cx + rx, cy + ry * 0.2];
  const rightIn = [cx + rx * 0.05, cy + ry * 0.9];
  for (let index = 0; index <= steps; index += 1) {
    points.push(cubic(right, rightOut, rightIn, bottom, index / steps));
  }

  const leftIn = [cx - rx * 0.05, cy + ry * 0.9];
  const leftOut = [cx - rx, cy + ry * 0.2];
  for (let index = 1; index <= steps; index += 1) {
    points.push(cubic(bottom, leftIn, leftOut, left, index / steps));
  }

  const arcSteps = 64;
  for (let index = 1; index < arcSteps; index += 1) {
    const theta = Math.PI + (index / arcSteps) * Math.PI;
    points.push([cx + rx * Math.cos(theta), topCy + topRy * Math.sin(theta)]);
  }

  return samplePolygon(points, n);
}

function shapedOutline(shape, { cx = 400, cy = 430, rx = 230, ry = 120, n = 32, corner = 40 } = {}) {
  if (shape === "pear") {
    return pearOutline(cx, cy, rx, ry, n);
  }

  if (shape === "emerald" || shape === "radiant") {
    const c = Math.min(corner, Math.min(rx, ry) * 0.9);
    const verts = [
      [cx + rx, cy - ry + c],
      [cx + rx, cy + ry - c],
      [cx + rx - c, cy + ry],
      [cx - rx + c, cy + ry],
      [cx - rx, cy + ry - c],
      [cx - rx, cy - ry + c],
      [cx - rx + c, cy - ry],
      [cx + rx - c, cy - ry]
    ];
    return n === 8 ? verts : samplePolygon(verts, n);
  }

  const list = [];
  for (let index = 0; index < n; index += 1) {
    const t = (index / n) * Math.PI * 2;
    let nx;
    let ny;
    if (shape === "cushion") {
      const cos = Math.cos(t);
      const sin = Math.sin(t);
      nx = Math.sign(cos) * Math.sqrt(Math.abs(cos));
      ny = Math.sign(sin) * Math.sqrt(Math.abs(sin));
    } else {
      nx = Math.cos(t);
      ny = Math.sin(t);
    }
    list.push([cx + rx * nx, cy + ry * ny]);
  }
  return list;
}

function samplePolygon(points, count) {
  const out = [];
  const segments = points.length;
  for (let index = 0; index < count; index += 1) {
    const t = (index / count) * segments;
    const segment = Math.floor(t);
    const fraction = t - segment;
    const a = points[segment % segments];
    const b = points[(segment + 1) % segments];
    out.push([
      a[0] + (b[0] - a[0]) * fraction,
      a[1] + (b[1] - a[1]) * fraction
    ]);
  }
  return out;
}

function facetLevel(angle) {
  const rad = angle * DEG;
  const dot = Math.cos(rad - 225 * DEG);
  return Math.round(((1 - dot) / 2) * 5);
}

function centroid(list) {
  let x = 0;
  let y = 0;
  for (const [px, py] of list) {
    x += px;
    y += py;
  }
  return [x / list.length, y / list.length];
}

function extremeIndex(list, key, mode) {
  return list.reduce((best, point, index) => {
    if (mode === "min") return point[key] < list[best][key] ? index : best;
    return point[key] > list[best][key] ? index : best;
  }, 0);
}

function pathBetween(list, from, to, direction) {
  const n = list.length;
  const out = [];
  let index = from;
  const steps = direction > 0 ? (to - from + n) % n : (from - to + n) % n;
  for (let step = 0; step <= steps; step += 1) {
    out.push(list[index]);
    index = (index + direction + n) % n;
  }
  return out;
}

function culetSilhouette(points, culet) {
  const sorted = [...points, culet].slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const point of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) {
      lower.pop();
    }
    lower.push(point);
  }
  const upper = [];
  for (let index = sorted.length - 1; index >= 0; index -= 1) {
    const point = sorted[index];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) {
      upper.pop();
    }
    upper.push(point);
  }
  lower.pop();
  upper.pop();
  const hull = lower.concat(upper);
  return `M ${hull.map(([x, y]) => `${round(x)} ${round(y)}`).join(" L ")} Z`;
}

function averageY(list) {
  return list.reduce((sum, [, y]) => sum + y, 0) / list.length;
}

function frontHalf(list) {
  const left = extremeIndex(list, 0, "min");
  const right = extremeIndex(list, 0, "max");
  const forward = pathBetween(list, left, right, 1);
  const backward = pathBetween(list, left, right, -1);
  return averageY(forward) >= averageY(backward) ? forward : backward;
}

function topHalf(list) {
  const left = extremeIndex(list, 0, "min");
  const right = extremeIndex(list, 0, "max");
  const forward = pathBetween(list, right, left, 1);
  const backward = pathBetween(list, right, left, -1);
  return averageY(forward) <= averageY(backward) ? forward : backward;
}

function createShapedGemSvg({ id, name, talent, mineral, palette }) {
  const uid = (key) => `${id}-${key}`;
  const ref = (key) => `url(#${uid(key)})`;
  const cut = palette.cut;
  const shape = palette.shape ?? (cut === "cabochon" ? "oval" : cut);
  const isCabochon = cut === "cabochon";
  const isSphere = cut === "sphere";
  const isEmerald = cut === "emerald";
  const isRadiant = cut === "radiant";
  const isFaceted = !isCabochon && !isSphere;

  const tableColors = palette.table ?? ["#eafaff", "#c9eafa", "#8fc4de", "#5f97b6"];
  const tableShadowColor = palette.tableShadow ?? "#08243c";
  const fireColors = palette.fire ?? ["#ff7a9e", "#ffb36b", "#ffe66d", "#7bf0b0", "#6bd8ff", "#b79bff"];
  const rimColors = palette.rim ?? ["#ffffff", "#e5faff", "#9fdcf7", "#f5d49a", "#c99a4f"];
  const culetColors = palette.culet ?? ["#ffffff", "#dff8ff", "#9fdcf7"];
  const highlightColor = palette.highlight ?? "#dff8ff";
  const tableEdgeColor = palette.tableEdge ?? "#3f6f90";
  const culetDotColor = palette.culetDot ?? "#0c2b44";
  const motif = buildMotif(palette, hashString(id), uid);
  const veil = palette.veil
    ? `<rect x="0" y="0" width="800" height="800" fill="${palette.veil.color}" opacity="${palette.veil.opacity}"/>`
    : "";

  const defs = [];
  palette.crown.forEach((stops, index) => {
    defs.push(linearGradient(uid(`crown${index}`), [
      [0, stops[0]],
      [0.46, stops[1]],
      [1, stops[2]]
    ], { x1: 200, y1: 240, x2: 620, y2: 560, units: "userSpaceOnUse" }));
  });
  palette.pavilion.forEach((stops, index) => {
    defs.push(linearGradient(uid(`pav${index}`), [
      [0, stops[0]],
      [0.55, stops[1]],
      [1, stops[2]]
    ], { x1: 400, y1: 430, x2: 400, y2: 656, units: "userSpaceOnUse" }));
  });
  palette.girdle.forEach((stops, index) => {
    defs.push(linearGradient(uid(`girdle${index}`), [
      [0, stops[0]],
      [0.5, stops[1]],
      [1, stops[2]]
    ], { x1: 180, y1: 330, x2: 630, y2: 530, units: "userSpaceOnUse" }));
  });

  defs.push(
    linearGradient(uid("gold"), [
      [0, "#fff4d8", 0.9],
      [0.45, "#ffdf9e", 0.85],
      [1, "#c99a4f", 0.8]
    ], { x1: 430, y1: 510, x2: 640, y2: 440, units: "userSpaceOnUse" }),
    linearGradient(uid("tableBase"), [
      [0, tableColors[1], 0.96],
      [0.4, tableColors[2], 0.94],
      [0.78, tableColors[2], 0.92],
      [1, tableColors[3], 0.9]
    ], { x1: 300, y1: 300, x2: 530, y2: 430, units: "userSpaceOnUse" }),
    radialGradient(uid("tableShadow"), [
      [0, tableShadowColor, 0],
      [0.38, tableShadowColor, 0.06],
      [0.7, tableShadowColor, 0.5],
      [1, tableShadowColor, 0.8]
    ], { cx: 400, cy: 360, r: 142, units: "userSpaceOnUse" }),
    radialGradient(uid("tableLight"), [
      [0, "#ffffff", 0],
      [0.55, "#ffffff", 0.04],
      [0.86, "#ffffff", 0.2],
      [1, "#ffffff", 0.32]
    ], { cx: 400, cy: 360, r: 142, units: "userSpaceOnUse" }),
    linearGradient(uid("window"), [
      [0, "#ffffff", 0],
      [0.32, "#ffffff", 0.66],
      [0.68, "#ffffff", 0.22],
      [1, "#ffffff", 0]
    ], { x1: 270, y1: 300, x2: 470, y2: 380, units: "userSpaceOnUse" }),
    linearGradient(uid("rainbow"), fireColors.map((color, index) => [
      index / (fireColors.length - 1),
      color,
      0.9
    ]), { x1: 280, y1: 380, x2: 560, y2: 540, units: "userSpaceOnUse" }),
    linearGradient(uid("shade"), [
      [0, "#061827", 0],
      [0.42, "#061827", 0.03],
      [0.74, "#061827", 0.24],
      [1, "#061827", 0.52]
    ], { x1: 220, y1: 280, x2: 660, y2: 640, units: "userSpaceOnUse" }),
    linearGradient(uid("rim"), [
      [0, rimColors[0], 0.95],
      [0.3, rimColors[1], 0.8],
      [0.58, rimColors[2], 0.62],
      [0.8, rimColors[3], 0.55],
      [1, rimColors[4], 0.7]
    ], { x1: 170, y1: 290, x2: 650, y2: 660, units: "userSpaceOnUse" }),
    radialGradient(uid("halo"), [
      [0, palette.halo[0], 0.4],
      [0.36, palette.halo[1], 0.18],
      [0.68, palette.halo[2], 0.06],
      [1, palette.halo[2], 0]
    ]),
    radialGradient(uid("caustic"), [
      [0, palette.caustic[0], 0.85],
      [0.4, palette.caustic[1], 0.4],
      [1, palette.caustic[2], 0]
    ]),
    radialGradient(uid("sparkle"), [
      [0, "#ffffff", 1],
      [0.28, "#ffffff", 0.98],
      [0.58, "#e6faff", 0.6],
      [1, "#e6faff", 0]
    ]),
    radialGradient(uid("culetGlow"), [
      [0, culetColors[0], 0.9],
      [0.35, culetColors[1], 0.45],
      [1, culetColors[2], 0]
    ]),
    `<filter id="${uid("b1")}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.1"/></filter>`,
    `<filter id="${uid("b2")}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>`,
    `<filter id="${uid("b4")}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter>`,
    `<filter id="${uid("b8")}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>`,
    `<filter id="${uid("b14")}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="14"/></filter>`
  );

  const cabRx = shape === "round" ? 202 : 228;
  const cabRy = shape === "round" ? 202 : 176;
  const cabCx = 400;
  const cabCy = 445;

  if (isCabochon) {
    defs.push(
      radialGradient(uid("cabDome"), [
        [0, palette.crown[0][0]],
        [0.3, palette.crown[1][1]],
        [0.62, palette.crown[3][1]],
        [0.86, palette.girdle[2][1]],
        [1, palette.pavilion[2][1]]
      ], { cx: "36%", cy: "28%", r: "84%" }),
      linearGradient(uid("cabBase"), [
        [0, palette.girdle[3][1]],
        [0.55, palette.pavilion[3][1]],
        [1, palette.pavilion[2][1]]
      ], { x1: 0, y1: 0, x2: 0, y2: 1 })
    );
  }

  if (isSphere) {
    defs.push(
      radialGradient(uid("sphereBase"), [
        [0, palette.crown[0][0]],
        [0.3, palette.crown[2][1]],
        [0.66, palette.girdle[2][1]],
        [1, palette.pavilion[2][1]]
      ], { cx: "35%", cy: "29%", r: "82%" }),
      radialGradient(uid("sphereShade"), [
        [0, "#ffffff", 0],
        [0.52, "#ffffff", 0],
        [0.8, "#020b18", 0.14],
        [1, "#020b18", 0.58]
      ], { cx: "34%", cy: "28%", r: "80%" })
    );
  }

  let outline;
  let table;
  let culet = [400, 650];
  let silhouette = "";
  let shadowPath = "";
  let outlineLayer = "";
  let girdleBand = "";
  let body = "";
  let highlights = "";
  let fire = "";
  let clipMarkup = "";

  if (isFaceted) {
    const isStep = cut === "emerald";
    const N = isStep ? 8 : 32;
    const stepCount = isStep ? 3 : 4;

    const girdleCenter = [400, shape === "pear" ? 470 : 450];
    const girdleRx = isStep ? 200 : shape === "pear" ? 190 : shape === "cushion" ? 210 : 205;
    const girdleRy = isStep ? 125 : shape === "pear" ? 155 : shape === "cushion" ? 125 : 122;
    const girdleCorner = isStep ? 52 : shape === "radiant" ? 45 : 36;

    const girdle = shapedOutline(shape, {
      cx: girdleCenter[0],
      cy: girdleCenter[1],
      rx: girdleRx,
      ry: girdleRy,
      n: N,
      corner: girdleCorner
    });

    if (isStep) {
      table = shapedOutline(shape, { cx: 400, cy: 390, rx: 125, ry: 65, n: 8, corner: 40 });
    } else if (isRadiant) {
      table = shapedOutline(shape, { cx: 400, cy: 390, rx: 110, ry: 55, n: 8, corner: 28 });
    } else if (shape === "pear") {
      table = shapedOutline(shape, { cx: 400, cy: 360, rx: 112, ry: 82, n: 16 });
    } else if (shape === "cushion") {
      table = shapedOutline(shape, { cx: 400, cy: 390, rx: 130, ry: 65, n: 16 });
    } else {
      table = shapedOutline(shape, { cx: 400, cy: 380, rx: 120, ry: 45, n: 8 });
    }

    const culet = [400, 665];
    const keelHalf = isStep ? 0 : 34;
    const tableCenter = centroid(table);
    const tableTop = topHalf(table);
    const tableLeft = tableTop[tableTop.length - 1];
    const tableRight = tableTop[0];
    const girdleLeft = girdle[extremeIndex(girdle, 0, "min")];
    const girdleRight = girdle[extremeIndex(girdle, 0, "max")];

    let pavilion = "";
    let crown = "";
    let tableRays = "";
    let girdleBand = "";
    let pavilionHighlights = "";
    let crownHighlights = "";
    let tableDecor = "";

    if (isStep) {
      let prevRing = girdle;
      for (let step = 1; step <= stepCount; step += 1) {
        const t = step / stepCount;
        const ring = girdle.map(([x, y]) => {
          const targetX = 400 + Math.sign(x - 400 || 1) * keelHalf;
          return [x + (targetX - x) * t, y + (culet[1] - y) * t];
        });
        for (let index = 0; index < N; index += 1) {
          const a = prevRing[index];
          const b = prevRing[(index + 1) % N];
          const c = ring[(index + 1) % N];
          const d = ring[index];
          const angle = Math.atan2(
            (a[1] + b[1]) / 2 - girdleCenter[1],
            (a[0] + b[0]) / 2 - 400
          ) / DEG;
          const front = (Math.sin(angle * DEG) + 1) / 2;
          const midX = (a[0] + b[0]) / 2;
          const side = Math.abs(midX - 400) < 40 ? 0 : midX < 400 ? 1 : -1;
          const level = clampLevel(2.2 + step * 0.45 + front * 0.8 + side * 0.1 + (step % 2 === 0 ? 0.3 : -0.3));
          const edge = front > 0.5 ? "rgba(6,24,39,.22)" : "rgba(255,255,255,.3)";
          pavilion += polygon([a, b, c, d], `fill="${ref(`pav${level}`)}" opacity=".96" stroke="${edge}" stroke-width=".7" stroke-linejoin="round"`);
        }
        pavilion += polyline(ring, `fill="none" stroke="rgba(226,250,255,.22)" stroke-width=".7" stroke-linejoin="round"`);
        prevRing = ring;
      }
      if (keelHalf > 0) {
        pavilion += `<path d="M ${400 - keelHalf} ${culet[1]} L ${400 + keelHalf} ${culet[1]}" stroke="#020b18" stroke-width="2" opacity=".4" filter="url(#${uid("b2")})"/>`;
      }

      let prevCrown = table;
      for (let step = 1; step <= stepCount; step += 1) {
        const t = step / stepCount;
        const ring = table.map(([x, y], index) => {
          const [gx, gy] = girdle[index];
          return [x + (gx - x) * t, y + (gy - y) * t];
        });
        for (let index = 0; index < N; index += 1) {
          const a = prevCrown[index];
          const b = prevCrown[(index + 1) % N];
          const c = ring[(index + 1) % N];
          const d = ring[index];
          const angle = Math.atan2(
            (a[1] + b[1]) / 2 - girdleCenter[1],
            (a[0] + b[0]) / 2 - 400
          ) / DEG;
          const front = (Math.sin(angle * DEG) + 1) / 2;
          const midX = (a[0] + b[0]) / 2;
          const side = Math.abs(midX - 400) < 40 ? 0 : midX < 400 ? 1 : -1;
          const level = clampLevel(1.8 + step * 0.5 + front * 0.7 + side * 0.3 + (step % 2 === 0 ? 0.8 : -0.8));
          const edge = front > 0.5 ? "rgba(6,24,39,.2)" : "rgba(255,255,255,.32)";
          crown += polygon([a, b, c, d], `fill="${ref(`crown${level}`)}" stroke="${edge}" stroke-width=".8" stroke-linejoin="round"`);
        }
        crown += polyline(ring, `fill="none" stroke="rgba(255,255,255,.22)" stroke-width=".7" stroke-linejoin="round"`);
        prevCrown = ring;
      }

      const facetRing = table.map(([x, y]) => [
        tableCenter[0] + (x - tableCenter[0]) * 0.82,
        tableCenter[1] + (y - tableCenter[1]) * 0.82
      ]);
      for (let index = 0; index < table.length; index += 1) {
        const a = table[index];
        const b = table[(index + 1) % table.length];
        const c = facetRing[(index + 1) % table.length];
        const d = facetRing[index];
        tableRays += polygon([a, b, c, d], `fill="${ref(index % 2 === 0 ? "tableShadow" : "tableLight")}" opacity=".14"`);
      }
      for (const scale of [0.82, 0.64, 0.46]) {
        const ring = table.map(([x, y]) => [
          tableCenter[0] + (x - tableCenter[0]) * scale,
          tableCenter[1] + (y - tableCenter[1]) * scale
        ]);
        tableRays += polyline([...ring, ring[0]], `fill="none" stroke="rgba(255,255,255,.16)" stroke-width=".7"`);
      }
      tableDecor = `<g clip-path="url(#${uid("tableClip")})">
        <ellipse cx="${round(tableCenter[0] - 52)}" cy="${round(tableCenter[1] - 16)}" rx="78" ry="14" transform="rotate(-34 ${round(tableCenter[0] - 52)} ${round(tableCenter[1] - 16)})" fill="${ref("window")}" filter="url(#${uid("b8")})" opacity=".4"/>
        ${tableRays}
        <circle cx="${round(tableCenter[0])}" cy="${round(tableCenter[1])}" r="30" fill="${ref("culetGlow")}" opacity=".45" filter="url(#${uid("b4")})"/>
        <circle cx="${round(tableCenter[0])}" cy="${round(tableCenter[1])}" r="4" fill="${culetDotColor}" opacity=".24"/>
        <path d="${sparklePath(tableCenter[0], tableCenter[1], 12, 0.08)}" fill="${ref("sparkle")}" opacity=".7"/>
      </g>`;
    } else {
      const midRing = girdle.map(([x, y]) => [
        x + (culet[0] - x) * 0.45,
        y + (culet[1] - y) * 0.45
      ]);
      const pavilionSegments = 16;
      for (let segment = 0; segment < pavilionSegments; segment += 1) {
        const i0 = Math.round((segment * N) / pavilionSegments) % N;
        const i1 = Math.round(((segment + 1) * N) / pavilionSegments) % N;
        const g0 = girdle[i0];
        const g1 = girdle[i1];
        const m0 = midRing[i0];
        const m1 = midRing[i1];
        const angle = Math.atan2(
          (g0[1] + g1[1]) / 2 - girdleCenter[1],
          (g0[0] + g1[0]) / 2 - 400
        ) / DEG;
        const front = (Math.sin(angle * DEG) + 1) / 2;
        const bandLevel = Math.min(4, clampLevel(2 + front * 3 + (segment % 2 === 0 ? 0.6 : -0.6)));
        const mainLevel = Math.min(4, clampLevel(1.5 + front * 2.5 + (segment % 2 === 0 ? -0.6 : 0.6)));
        pavilion += polygon([g0, g1, m1, m0], `fill="${ref(`pav${bandLevel}`)}" opacity=".94" stroke="rgba(210,245,255,.18)" stroke-width=".7" stroke-linejoin="round"`);
        pavilion += polygon([m0, m1, culet], `fill="${ref(`pav${mainLevel}`)}" stroke="rgba(200,240,255,.16)" stroke-width=".7" stroke-linejoin="round"`);
        pavilion += `<path d="M ${round(g0[0])} ${round(g0[1])} L ${culet[0]} ${culet[1]}" stroke="${segment % 2 === 0 ? "#ffffff" : "#020b18"}" stroke-width=".8" opacity="${segment % 2 === 0 ? 0.16 : 0.12}"/>`;
      }
      pavilion += polyline(midRing, `fill="none" stroke="rgba(226,250,255,.2)" stroke-width=".7" stroke-linejoin="round"`);

      const tableCrown = Array.from({ length: 8 }, (_, index) =>
        table[Math.round((index * table.length) / 8) % table.length]
      );
      if (shape === "cushion" || isRadiant) {
        const girdleCrown = Array.from({ length: 8 }, (_, index) => girdle[(index * 4) % N]);
        let prevRing = tableCrown;
        const crownRows = isRadiant ? 3 : 2;
        for (let row = 1; row <= crownRows; row += 1) {
          const t = row / crownRows;
          const ring = tableCrown.map(([x, y], index) => {
            const [gx, gy] = girdleCrown[index];
            return [x + (gx - x) * t, y + (gy - y) * t];
          });
          for (let index = 0; index < 8; index += 1) {
            const a = prevRing[index];
            const b = prevRing[(index + 1) % 8];
            const c = ring[(index + 1) % 8];
            const d = ring[index];
            const angle = Math.atan2(
              (a[1] + b[1]) / 2 - tableCenter[1],
              (a[0] + b[0]) / 2 - tableCenter[0]
            ) / DEG;
            const front = (Math.sin(angle * DEG) + 1) / 2;
            const side = Math.abs(Math.cos(angle * DEG));
            const corner = Math.abs(Math.sin(angle * DEG * 2));
            const base = clampLevel(
              2.2 + (1 - front) * 0.8 + side * 0.6 + corner * 0.8 + row * 0.35 +
              (index % 2 === 0 ? 0.35 : -0.35)
            );
            if ((row + index) % 2 === 0) {
              crown += polygon([a, b, c], `fill="${ref(`crown${clampLevel(base + 0.6)}`)}" stroke="rgba(255,255,255,.26)" stroke-width=".7" stroke-linejoin="round"`);
              crown += polygon([a, c, d], `fill="${ref(`crown${clampLevel(base - 0.6)}`)}" stroke="rgba(210,240,255,.2)" stroke-width=".7" stroke-linejoin="round"`);
            } else {
              crown += polygon([a, b, d], `fill="${ref(`crown${clampLevel(base - 0.6)}`)}" stroke="rgba(255,255,255,.26)" stroke-width=".7" stroke-linejoin="round"`);
              crown += polygon([b, c, d], `fill="${ref(`crown${clampLevel(base + 0.6)}`)}" stroke="rgba(210,240,255,.2)" stroke-width=".7" stroke-linejoin="round"`);
            }
          }
          prevRing = ring;
        }
      } else {
      for (let index = 0; index < 8; index += 1) {
        const tableStart = tableCrown[index];
        const tableEnd = tableCrown[(index + 1) % 8];
        const left = girdle[(index * 4 - 1 + N) % N];
        const tip = girdle[(index * 4) % N];
        const right = girdle[(index * 4 + 1) % N];
        const starTip = girdle[(index * 4 + 2) % N];
        const nextLeft = girdle[(index * 4 + 3) % N];
        const axis = Math.atan2(tip[1] - tableCenter[1], tip[0] - tableCenter[0]) / DEG;
        const starAxis = Math.atan2(starTip[1] - tableCenter[1], starTip[0] - tableCenter[0]) / DEG;
        const jitter = index % 2 === 0 ? 0.85 : -0.85;
        const kiteLeft = Math.min(4, levelFor(axis - 6, jitter));
        const kiteRight = Math.min(4, levelFor(axis + 6, -jitter));
        const star = Math.min(3, levelFor(starAxis, jitter * 0.7));
        const girdleRightLevel = Math.min(4, levelFor(axis + 17, -jitter * 0.5));
        const girdleLeftLevel = Math.min(4, levelFor(axis + 28, jitter * 0.5));
        const isFront = axis > 20 && axis < 160;
        const mid = [(tableStart[0] + tip[0]) / 2, (tableStart[1] + tip[1]) / 2];
        if (isFront) {
          crown += polygon([tableStart, left, mid], `fill="${ref(`crown${Math.min(5, kiteLeft + 1)}`)}" stroke="rgba(244,253,255,.3)" stroke-width=".7" stroke-linejoin="round"`);
          crown += polygon([left, tip, mid], `fill="${ref(`crown${Math.max(0, kiteLeft - 1)}`)}" stroke="rgba(210,240,255,.22)" stroke-width=".7" stroke-linejoin="round"`);
          crown += polygon([tableStart, mid, right], `fill="${ref(`crown${Math.min(5, kiteRight + 1)}`)}" stroke="rgba(244,253,255,.26)" stroke-width=".7" stroke-linejoin="round"`);
          crown += polygon([mid, tip, right], `fill="${ref(`crown${Math.max(0, kiteRight - 1)}`)}" stroke="rgba(210,240,255,.2)" stroke-width=".7" stroke-linejoin="round"`);
        } else {
          crown += polygon([tableStart, left, tip], `fill="${ref(`crown${kiteLeft}`)}" stroke="rgba(244,253,255,.3)" stroke-width=".7" stroke-linejoin="round"`);
          crown += polygon([tableStart, tip, right], `fill="${ref(`crown${kiteRight}`)}" stroke="rgba(244,253,255,.26)" stroke-width=".7" stroke-linejoin="round"`);
        }
        const starA = [(tableStart[0] + starTip[0]) / 2, (tableStart[1] + starTip[1]) / 2];
        const starB = [(tableEnd[0] + starTip[0]) / 2, (tableEnd[1] + starTip[1]) / 2];
        crown += polygon([tableStart, tableEnd, starB, starA], `fill="${ref(`crown${clampLevel(star + 1)}`)}" stroke="rgba(255,255,255,.3)" stroke-width=".7" stroke-linejoin="round"`);
        crown += polygon([starA, starB, starTip], `fill="${ref(`crown${Math.max(0, star - 1)}`)}" stroke="rgba(210,240,255,.2)" stroke-width=".7" stroke-linejoin="round"`);
        crown += polygon([tableStart, right, starTip], `fill="${ref(`crown${girdleRightLevel}`)}" opacity=".95" stroke="rgba(255,255,255,.24)" stroke-width=".7" stroke-linejoin="round"`);
        crown += polygon([tableEnd, starTip, nextLeft], `fill="${ref(`crown${girdleLeftLevel}`)}" opacity=".92" stroke="rgba(255,255,255,.22)" stroke-width=".7" stroke-linejoin="round"`);
      }
      }

      const rayCount = 8;
      for (let index = 0; index < rayCount; index += 1) {
        const point = table[Math.round((index * table.length) / rayCount) % table.length];
        tableRays += `<line x1="${round(tableCenter[0])}" y1="${round(tableCenter[1])}" x2="${round(point[0])}" y2="${round(point[1])}" stroke="${ref(index % 2 === 0 ? "tableShadow" : "tableLight")}" stroke-width="${index % 2 === 0 ? 7 : 4}" opacity=".45" filter="url(#${uid("b2")})"/>`;
      }
      const facetRing = table.map(([x, y]) => [
        tableCenter[0] + (x - tableCenter[0]) * 0.72,
        tableCenter[1] + (y - tableCenter[1]) * 0.72
      ]);
      for (let index = 0; index < table.length; index += 1) {
        const a = table[index];
        const b = table[(index + 1) % table.length];
        const c = facetRing[(index + 1) % table.length];
        const d = facetRing[index];
        tableRays += polygon([a, b, c, d], `fill="${ref(index % 2 === 0 ? "tableShadow" : "tableLight")}" opacity=".12"`);
      }
      for (const scale of [0.72, 0.44]) {
        const ring = table.map(([x, y]) => [
          tableCenter[0] + (x - tableCenter[0]) * scale,
          tableCenter[1] + (y - tableCenter[1]) * scale
        ]);
        tableRays += polyline([...ring, ring[0]], `fill="none" stroke="rgba(255,255,255,.16)" stroke-width=".7"`);
      }
      tableDecor = `<g clip-path="url(#${uid("tableClip")})">
        <ellipse cx="${round(tableCenter[0] - 55)}" cy="${round(tableCenter[1] - 14)}" rx="78" ry="14" transform="rotate(-34 ${round(tableCenter[0] - 55)} ${round(tableCenter[1] - 14)})" fill="${ref("window")}" filter="url(#${uid("b8")})" opacity=".4"/>
        ${tableRays}
        <circle cx="${round(tableCenter[0])}" cy="${round(tableCenter[1])}" r="30" fill="${ref("culetGlow")}" opacity=".45" filter="url(#${uid("b4")})"/>
        <circle cx="${round(tableCenter[0])}" cy="${round(tableCenter[1])}" r="4" fill="${culetDotColor}" opacity=".25"/>
        <path d="${sparklePath(tableCenter[0], tableCenter[1], 12, 0.08)}" fill="${ref("sparkle")}" opacity=".75"/>
        <path d="${sparklePath(tableCenter[0] + 60, tableCenter[1] + 22, 4.5, 0.12)}" fill="${ref("sparkle")}" opacity=".4"/>
      </g>`;
    }

    const tableShape = polygon(table, `fill="${ref("tableBase")}"`);
    const tableShadow = polygon(table, `fill="none" stroke="#020b18" stroke-width="10" opacity=".12" filter="url(#${uid("b14")})"`);
    const tableBorder = [
      polygon(table, `fill="none" stroke="${tableEdgeColor}" stroke-width="1.3" stroke-linejoin="round" opacity=".45"`),
      polyline(topHalf(table), `fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" opacity=".5"`),
      polyline(frontHalf(table), `fill="none" stroke="${ref("gold")}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" opacity=".3"`)
    ].join("");

    const front = frontHalf(girdle);
    const innerFront = front.map(([x, y]) => [
      400 + (x - 400) * 0.96,
      girdleCenter[1] + (y - girdleCenter[1]) * 0.96
    ]);
    for (let index = 0; index < front.length - 1; index += 1) {
      const a = front[index];
      const b = front[index + 1];
      const angle = Math.atan2(
        (a[1] + b[1]) / 2 - girdleCenter[1],
        (a[0] + b[0]) / 2 - 400
      ) / DEG;
      const level = clampLevel(facetLevel(angle));
      const isGold = angle > 8 && angle < 86;
      girdleBand += polygon([a, b, innerFront[index + 1], innerFront[index]], `fill="${isGold ? ref("gold") : ref(`girdle${level}`)}" opacity="${isGold ? 0.45 : 1}" stroke="rgba(255,255,255,.2)" stroke-width=".5" stroke-linejoin="round"`);
    }
    girdleBand += polyline(front, `fill="none" stroke="rgba(255,255,255,.26)" stroke-width=".8" stroke-linejoin="round"`);

    pavilionHighlights = [
      `<ellipse cx="400" cy="548" rx="46" ry="82" fill="${highlightColor}" opacity=".15" filter="url(#${uid("b14")})"/>`,
      `<ellipse cx="400" cy="550" rx="15" ry="60" fill="#ffffff" opacity=".22" filter="url(#${uid("b8")})"/>`,
      `<ellipse cx="400" cy="${isStep ? 642 : 636}" rx="42" ry="18" fill="#020b18" opacity="${isStep ? 0.18 : 0.4}" filter="url(#${uid("b8")})"/>`,
      `<path d="M 400 512 L 400 ${isStep ? 650 : 644}" stroke="#ffffff" stroke-width="1" opacity=".18" filter="url(#${uid("b1")})"/>`
    ].join("");

    crownHighlights = [
      `<ellipse cx="${round(tableCenter[0] - 70)}" cy="${round(tableCenter[1] + 2)}" rx="86" ry="24" transform="rotate(-28 ${round(tableCenter[0] - 70)} ${round(tableCenter[1] + 2)})" fill="#ffffff" opacity=".18" filter="url(#${uid("b14")})"/>`,
      `<path d="M ${round(tableLeft[0])} ${round(tableLeft[1])} L ${round(girdleLeft[0])} ${round(girdleLeft[1])}" stroke="#ffffff" stroke-width="1.5" opacity=".35" filter="url(#${uid("b1")})"/>`,
      `<path d="M ${round(girdleRight[0])} ${round(girdleRight[1])} L ${round(tableRight[0])} ${round(tableRight[1])}" stroke="#061827" stroke-width="2.4" opacity=".2" filter="url(#${uid("b2")})"/>`
    ].join("");

    body = `
      ${pavilion}
      ${pavilionHighlights}
      ${crown}
      ${tableShadow}
      ${tableShape}
      ${tableDecor}
      ${tableBorder}
      ${girdleBand}
    `;
    highlights = crownHighlights;
    fire = [
      `<path d="M 430 496 L 516 546 L 440 566 Z" fill="${ref("rainbow")}" opacity=".14" filter="url(#${uid("b2")})"/>`,
      `<path d="M 382 500 L 462 570 L 390 562 Z" fill="${ref("rainbow")}" opacity=".1" filter="url(#${uid("b4")})"/>`
    ].join("");

    silhouette = culetSilhouette([...girdle, ...table], culet);
    clipMarkup = `<path d="${silhouette}"/>`;
    shadowPath = `<path d="${silhouette}" fill="#020b18" opacity=".35" filter="url(#${uid("b8")})" transform="translate(0 12)"/>`;
    outlineLayer = [
      `<path d="${silhouette}" fill="none" stroke="${ref("rim")}" stroke-width="6" opacity=".14" filter="url(#${uid("b4")})"/>`,
      `<path d="${silhouette}" fill="none" stroke="${ref("rim")}" stroke-width="1.6" stroke-linejoin="round"/>`
    ].join("");
  } else if (isCabochon) {
    clipMarkup = `<ellipse cx="${cabCx}" cy="${cabCy}" rx="${cabRx}" ry="${cabRy}"/>`;
    shadowPath = `<ellipse cx="${cabCx}" cy="${cabCy + 14}" rx="${cabRx}" ry="${cabRy}" fill="#020b18" opacity=".35" filter="url(#${uid("b8")})" transform="translate(0 12)"/>`;
    const dome = `<ellipse cx="${cabCx}" cy="${cabCy}" rx="${cabRx}" ry="${cabRy}" fill="${ref("cabDome")}"/>`;
    const base = `<ellipse cx="${cabCx}" cy="${cabCy + 14}" rx="${cabRx}" ry="${cabRy}" fill="${ref("cabBase")}"/>`;
    const innerGlow = `<ellipse cx="${cabCx - 10}" cy="${cabCy + 26}" rx="${cabRx * 0.62}" ry="${cabRy * 0.5}" fill="${highlightColor}" opacity=".16" filter="url(#${uid("b14")})"/>`;
    const bottomShade = `<ellipse cx="${cabCx}" cy="${cabCy + cabRy * 0.66}" rx="${cabRx * 0.8}" ry="${cabRy * 0.24}" fill="${palette.pavilion[2][1]}" opacity=".22" filter="url(#${uid("b8")})"/>`;
    body = `${base}${dome}${innerGlow}${bottomShade}`;
    highlights = [
      `<ellipse cx="318" cy="362" rx="92" ry="50" transform="rotate(-30 318 362)" fill="#ffffff" opacity=".22" filter="url(#${uid("b14")})"/>`,
      `<ellipse cx="296" cy="350" rx="30" ry="15" transform="rotate(-30 296 350)" fill="#ffffff" opacity=".5" filter="url(#${uid("b4")})"/>`,
      `<ellipse cx="308" cy="344" rx="9" ry="4.5" transform="rotate(-30 308 344)" fill="#ffffff" opacity=".88" filter="url(#${uid("b1")})"/>`,
      `<ellipse cx="${cabCx + cabRx * 0.28}" cy="${cabCy + cabRy * 0.56}" rx="${cabRx * 0.3}" ry="${cabRy * 0.16}" transform="rotate(18 ${cabCx + cabRx * 0.28} ${cabCy + cabRy * 0.56})" fill="#ffffff" opacity=".1" filter="url(#${uid("b8")})"/>`
    ].join("");
    const rimStart = ep({ cx: cabCx, cy: cabCy, rx: cabRx, ry: cabRy }, 195);
    const rimEnd = ep({ cx: cabCx, cy: cabCy, rx: cabRx, ry: cabRy }, 285);
    const shadowStart = ep({ cx: cabCx, cy: cabCy, rx: cabRx, ry: cabRy }, 15);
    const shadowEnd = ep({ cx: cabCx, cy: cabCy, rx: cabRx, ry: cabRy }, 165);
    outlineLayer = [
      `<path d="M ${round(rimStart[0])} ${round(rimStart[1])} A ${cabRx} ${cabRy} 0 0 1 ${round(rimEnd[0])} ${round(rimEnd[1])}" fill="none" stroke="#ffffff" stroke-width="2.2" opacity=".5" filter="url(#${uid("b1")})"/>`,
      `<path d="M ${round(shadowStart[0])} ${round(shadowStart[1])} A ${cabRx} ${cabRy} 0 0 1 ${round(shadowEnd[0])} ${round(shadowEnd[1])}" fill="none" stroke="#020b18" stroke-width="4" opacity=".3" filter="url(#${uid("b4")})"/>`,
      `<ellipse cx="${cabCx}" cy="${cabCy}" rx="${cabRx}" ry="${cabRy}" fill="none" stroke="${ref("rim")}" stroke-width="1.6" opacity=".8"/>`
    ].join("");
  } else if (isSphere) {
    const radius = 192;
    const cx = 400;
    const cy = 445;
    clipMarkup = `<circle cx="${cx}" cy="${cy}" r="${radius}"/>`;
    shadowPath = `<circle cx="${cx}" cy="${cy + 12}" r="${radius}" fill="#020b18" opacity=".35" filter="url(#${uid("b8")})" transform="translate(0 12)"/>`;
    body = `
      <circle cx="${cx}" cy="${cy}" r="${radius}" fill="${ref("sphereBase")}"/>
      <circle cx="${cx}" cy="${cy}" r="${radius}" fill="${ref("sphereShade")}"/>
    `;
    highlights = [
      `<ellipse cx="320" cy="340" rx="54" ry="34" transform="rotate(-30 320 340)" fill="#ffffff" opacity=".32" filter="url(#${uid("b8")})"/>`,
      `<ellipse cx="304" cy="326" rx="16" ry="9" transform="rotate(-30 304 326)" fill="#ffffff" opacity=".8" filter="url(#${uid("b2")})"/>`,
      `<circle cx="299" cy="320" r="4" fill="#ffffff" opacity=".95"/>`,
      `<ellipse cx="332" cy="566" rx="42" ry="18" transform="rotate(22 332 566)" fill="${palette.halo[0]}" opacity=".2" filter="url(#${uid("b8")})"/>`,
      `<ellipse cx="400" cy="282" rx="14" ry="6" fill="#020b18" opacity=".72"/>`,
      `<ellipse cx="400" cy="280" rx="14" ry="6" fill="none" stroke="${palette.halo[0]}" stroke-width="1" opacity=".45"/>`,
      `<ellipse cx="396" cy="279" rx="4" ry="1.6" fill="#ffffff" opacity=".55"/>`,
      `<ellipse cx="400" cy="292" rx="22" ry="8" fill="#020b18" opacity=".22" filter="url(#${uid("b4")})"/>`
    ].join("");
    const rimStart = ep({ cx, cy, rx: radius, ry: radius }, 200);
    const rimEnd = ep({ cx, cy, rx: radius, ry: radius }, 290);
    outlineLayer = [
      `<path d="M ${round(rimStart[0])} ${round(rimStart[1])} A ${radius} ${radius} 0 0 1 ${round(rimEnd[0])} ${round(rimEnd[1])}" fill="none" stroke="#ffffff" stroke-width="2.4" opacity=".42" filter="url(#${uid("b1")})"/>`,
      `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${ref("rim")}" stroke-width="1.5" opacity=".7"/>`
    ].join("");
  }

  defs.push(`<clipPath id="${uid("gemClip")}">${clipMarkup}</clipPath>`);
  if (isFaceted) {
    defs.push(`<clipPath id="${uid("tableClip")}">${polygon(table, "")}</clipPath>`);
  }

  const aura = `<g class="gem-aura">
    <ellipse cx="400" cy="390" rx="340" ry="318" fill="${ref("halo")}" class="gem-halo"/>
    <ellipse cx="400" cy="430" rx="318" ry="292" fill="none" stroke="#e6c27a" stroke-width="1" opacity=".16"/>
    <ellipse cx="400" cy="700" rx="188" ry="20" fill="#020b18" opacity=".5" filter="url(#${uid("b14")})"/>
    <ellipse cx="400" cy="702" rx="202" ry="26" fill="${ref("caustic")}" filter="url(#${uid("b14")})" opacity=".88"/>
    <path d="M 220 700 Q 400 668 580 700" fill="none" stroke="${ref("rainbow")}" stroke-width="5" filter="url(#${uid("b4")})" opacity=".24"/>
    <path d="M 258 696 Q 400 678 542 696" fill="none" stroke="#ffffff" stroke-width="1.5" filter="url(#${uid("b2")})" opacity=".38"/>
  </g>`;

  const sparkleData = [
    [196, 240, 25, 0.95, 0],
    [610, 262, 15, 0.8, 0.8],
    [662, 488, 20, 0.9, 1.6],
    [540, 646, 12, 0.7, 2.4],
    [166, 520, 11, 0.65, 3.1],
    [408, 126, 9, 0.58, 1.2],
    [706, 610, 8, 0.54, 2.1],
    [296, 712, 7, 0.5, 0.5],
    [252, 390, 8, 0.55, 1.9],
    [566, 394, 6, 0.48, 2.8]
  ];
  const sparkles = sparkleData.map(([x, y, radius, opacity, delay]) =>
    `<path d="${sparklePath(x, y, radius)}" fill="${ref("sparkle")}" opacity="${opacity}" class="gem-sparkle" style="animation-delay:${delay}s"/>`
  ).join("");

  const cutText = palette.cutLabel ? `、${palette.cutLabel}` : "";
  const tilt = cut === "emerald" || isRadiant || shape === "cushion" ? 0 : -7;
  return `<svg class="gem-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" role="img" aria-labelledby="${uid("title")} ${uid("desc")}" preserveAspectRatio="xMidYMid meet">
  <title id="${uid("title")}">${escapeXml(name)}</title>
  <desc id="${uid("desc")}">${escapeXml(talent)}をイメージした${escapeXml(mineral)}の宝石${escapeXml(cutText)}。${escapeXml(name)}。</desc>
  <defs>${defs.join("")}</defs>
  ${aura}
  <g class="gem-float">
    <g transform="rotate(${tilt} 400 450)">
      <g class="gem-body">
        ${shadowPath}
        <g clip-path="url(#${uid("gemClip")})">
          ${body}
          ${motif}
          ${veil}
          <rect x="0" y="0" width="800" height="800" fill="${ref("shade")}"/>
          <g class="gem-sheen">
            <rect x="-300" y="0" width="240" height="800" fill="#ffffff" opacity=".13" transform="rotate(20 400 400)"/>
          </g>
          ${highlights}
          ${fire}
        </g>
        ${outlineLayer}
      </g>
      ${sparkles}
    </g>
  </g>
</svg>`;
}
