/*
 * ミリ神社 絵馬 画像生成
 * Canvas 2Dで絵馬を描く。
 */

import { drawTalentDeco, drawTalentMark } from "./ema-talent-marks.mjs";

export const EMA_WIDTH = 1200;
export const EMA_HEIGHT = 1080;

const TAU = Math.PI * 2;
const SERIF = '"Shippori Mincho", "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif';
const SANS = '"Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';

const COLORS = {
  ink: "#3a2412",
  inkSoft: "#5b3a1e",
  gold: "#c39b50",
  goldDeep: "#85662d",
  goldLight: "#e6c27a",
  red: "#a8443f",
  redDeep: "#7e2f2c",
  cream: "#fbf3e2",
  paper: "#f8f1e4",
  pine: "#3f6048",
  indigo: "#31445f"
};

const PLAQUE = Object.freeze({
  x: 190,
  y: 150,
  w: 820,
  h: 710,
  roof: 110,
  radius: 18
});

export const EMA_TALENTS = Object.freeze([
  { id: "konomi", name: "甘狼このみ", short: "このみ", color: "#5f97a4", mark: "paw" },
  { id: "nono", name: "音ノ乃のの", short: "のの", color: "#6d609d", mark: "headphones" },
  { id: "akubi", name: "あくび・でもんすぺーど", short: "あくび", color: "#5c1125", mark: "spade" },
  { id: "koma", name: "小廻こま", short: "こま", color: "#d09559", mark: "top", watermark: "light", watermarkAlpha: 0.22 },
  { id: "raco", name: "音ノ瀬らこ", short: "らこ", color: "#cba60b", mark: "shell", watermark: "light", watermarkAlpha: 0.26 },
  { id: "yura", name: "ゆらぎゆら", short: "ゆら", color: "#7f96bf", mark: "moon" },
  { id: "nuhu", name: "虹深°ぬふ", short: "ぬふ", color: "#c6989a", mark: "pen", watermark: "light", watermarkAlpha: 0.28 },
  { id: "tsukuri", name: "眠雲ツクリ", short: "つくり", color: "#a8a6ab", mark: "cloud" },
  { id: "liz", name: "雨夜リズ", short: "リズ", color: "#617a7a", mark: "umbrella" },
  { id: "rei", name: "夕霧レイ", short: "レイ", color: "#7e97b1", mark: "glasses" },
  { id: "mahoro", name: "鹿乃まほろ", short: "まほろ", color: "#EF454A", mark: "strawberry" },
  { id: "aoi", name: "海琳あおい", short: "あおい", color: "#aed056", mark: "turtle" },
  { id: "mayoi", name: "旋風マヨイ", short: "マヨイ", color: "#ed91bd", mark: "ghost" },
  { id: "milchan", name: "ミリちゃん", short: "ミリちゃん", color: "#74a5ae", mark: "fish" }
]);

const TALENT_BY_ID = new Map(EMA_TALENTS.map((talent) => [talent.id, talent]));

/* ------------------------------------------------------------------ */
/*  Small helpers                                                      */
/* ------------------------------------------------------------------ */

function mulberry32(seed) {
  let value = seed;
  return () => {
    value |= 0;
    value = (value + 0x6D2B79F5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function setFont(ctx, size, weight, family = SERIF) {
  ctx.font = `${weight} ${size}px ${family}`;
}

function roundedRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawDiamond(ctx, x, y, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function measureTracked(ctx, text, tracking) {
  const chars = [...String(text)];
  return chars.reduce((sum, char) => sum + ctx.measureText(char).width, 0)
    + Math.max(0, chars.length - 1) * tracking;
}

function drawTracked(ctx, text, x, y, tracking, align = "left") {
  const chars = [...String(text)];
  const widths = chars.map((char) => ctx.measureText(char).width);
  const total = widths.reduce((sum, width) => sum + width, 0)
    + Math.max(0, chars.length - 1) * tracking;
  let cursor = x;
  if (align === "center") cursor -= total / 2;
  if (align === "right") cursor -= total;

  const previousAlign = ctx.textAlign;
  ctx.textAlign = "left";
  chars.forEach((char, index) => {
    ctx.fillText(char, cursor, y);
    cursor += widths[index] + tracking;
  });
  ctx.textAlign = previousAlign;
  return total;
}

let segmenter;

const ATTACH_TO_PREVIOUS = new Set([
  "に", "を", "は", "が", "で", "と", "へ", "も", "の", "や", "か", "ね", "よ", "な", "だ", "さ", "ぞ", "ぜ", "わ",
  "から", "まで", "より", "だけ", "しか", "ほど", "など", "って", "ばかり", "ながら", "ので", "のに", "けど",
  "けれど", "たら", "なら", "でも", "こそ", "すら", "さえ", "ます", "です", "せます", "れます", "けます", "げます", "びます", "みます", "ります", "います", "きます", "します", "なります", "あります", "できます", "されます"
]);

const SINGLE_HIRAGANA = /^[\u3041-\u309F]$/;

function tokenize(text) {
  if (segmenter === undefined) {
    segmenter = typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter("ja", { granularity: "word" })
      : null;
  }
  if (!segmenter) return [...text];

  const raw = [...segmenter.segment(text)].map((item) => item.segment);
  const merged = [];
  for (const token of raw) {
    if (!token) continue;
    const previous = merged[merged.length - 1];
    const first = [...token][0];
    if (previous && (ATTACH_TO_PREVIOUS.has(token) || SINGLE_HIRAGANA.test(token) || NO_LINE_START.has(first))) {
      merged[merged.length - 1] = previous + token;
    } else {
      merged.push(token);
    }
  }
  return merged;
}

const NO_LINE_START = new Set([
  "、", "。", "，", "．", "・", "：", "；", "？", "！", "ー", "〜",
  "）", "］", "｝", "」", "』", "〉", "》", "〕", "】", "〙", "〗", "〟",
  "’", "”", "｠", "»", "ぁ", "ぃ", "ぅ", "ぇ", "ぉ", "っ", "ゃ", "ゅ", "ょ", "ゎ",
  "ァ", "ィ", "ゥ", "ェ", "ォ", "ッ", "ャ", "ュ", "ョ", "ヮ", "ヵ", "ヶ", "々", "ゝ", "ゞ", "ヽ", "ヾ"
]);

const NO_LINE_END = new Set([
  "（", "［", "｛", "「", "『", "〈", "《", "〔", "【", "〘", "〖", "〝", "‘", "“", "｟", "«"
]);

function wrapText(ctx, text, maxWidth) {
  const source = String(text ?? "").replace(/\r\n?/g, "\n");
  const lines = [];

  for (const paragraph of source.split("\n")) {
    if (!paragraph) {
      lines.push("");
      continue;
    }

    let line = "";
    for (const token of tokenize(paragraph)) {
      if (!token) continue;
      if (!line && token === " ") continue;

      const candidate = line + token;
      if (line && ctx.measureText(candidate).width > maxWidth) {
        const first = [...token][0];
        if (NO_LINE_START.has(first) && ctx.measureText(candidate).width <= maxWidth * 1.12) {
          line = candidate;
        } else {
          lines.push(line.trimEnd());
          line = token.trimStart();
        }
      } else {
        line = candidate;
      }

      while (line && ctx.measureText(line).width > maxWidth) {
        const chars = [...line];
        if (chars.length <= 1) break;
        let cut = chars.length - 1;
        while (cut > 1 && ctx.measureText(chars.slice(0, cut).join("")).width > maxWidth) {
          cut -= 1;
        }
        while (cut < chars.length && NO_LINE_START.has(chars[cut])) {
          cut += 1;
        }
        lines.push(chars.slice(0, cut).join("").trimEnd());
        line = chars.slice(cut).join("").trimStart();
      }
    }

    if (line) lines.push(line.trimEnd());
  }

  for (let index = 0; index < lines.length - 1; index += 1) {
    const chars = [...lines[index]];
    if (chars.length && NO_LINE_END.has(chars[chars.length - 1])) {
      const moved = chars.pop();
      lines[index] = chars.join("");
      lines[index + 1] = moved + lines[index + 1];
    }
  }

  return lines.length ? lines : [""];
}

function wrapBalanced(ctx, text, maxWidth, targetLines) {
  const natural = wrapText(ctx, text, maxWidth);
  if (natural.length <= 1 || targetLines <= 1) return natural;
  if (natural.length > targetLines) return natural;

  let low = maxWidth * 0.35;
  let high = maxWidth;
  let best = natural;

  for (let step = 0; step < 22; step += 1) {
    const mid = (low + high) / 2;
    const lines = wrapText(ctx, text, mid);
    if (lines.length <= targetLines) {
      best = lines;
      high = mid;
    } else {
      low = mid;
    }
  }

  return best;
}

/* ------------------------------------------------------------------ */
/*  Talent marks (24 x 24)                                             */
/* ------------------------------------------------------------------ */

function markTorii(ctx, color) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(3, 7.4);
  ctx.quadraticCurveTo(12, 5.2, 21, 7.4);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(5.6, 10.8);
  ctx.lineTo(18.4, 10.8);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(7.4, 8.8);
  ctx.lineTo(7.4, 20);
  ctx.moveTo(16.6, 8.8);
  ctx.lineTo(16.6, 20);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(6, 20);
  ctx.lineTo(8.8, 20);
  ctx.moveTo(15.2, 20);
  ctx.lineTo(18, 20);
  ctx.stroke();
}

function markPaw(ctx, color) {
  ctx.fillStyle = color;
  for (const [x, y, r] of [[5.8, 8.4, 2], [9.8, 6.2, 2.1], [14.2, 6.2, 2.1], [18.2, 8.4, 2]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(12, 15.2, 4.6, 3.6, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, 18.6);
  ctx.lineTo(14, 18.6);
  ctx.lineTo(14.9, 20.6);
  ctx.lineTo(9.1, 20.6);
  ctx.closePath();
  ctx.fill();
}

function markHeadphones(ctx, color) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.3;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.arc(12, 13, 6.5, Math.PI, 0);
  ctx.stroke();

  roundedRectPath(ctx, 3.6, 11.9, 4, 6, 1.6);
  ctx.fill();
  roundedRectPath(ctx, 16.4, 11.9, 4, 6, 1.6);
  ctx.fill();
  roundedRectPath(ctx, 6.3, 14.4, 11.4, 2.6, 1.3);
  ctx.fill();
}

function markSpade(ctx, color) {
  ctx.fillStyle = color;
  ctx.fill(new Path2D("M12 4.2c-2.3 2.3-5.2 5.1-7 6.7-1 .9-.7 2.7.7 3.1.7.2 1.4 0 2-.5-.1 2-1 3.6-2.6 4.8l.7 1.2h12.4l.7-1.2c-1.6-1.2-2.5-2.8-2.6-4.8.6.5 1.3.7 2 .5 1.4-.4 1.7-2.2.7-3.1-1.8-1.6-4.7-4.4-7-6.7z"));
  ctx.fill(new Path2D("M8 2.4c-.4-1-1.9-.7-1.8.4l.2 3.1c1-.3 1.5-1.5 1.6-3.5z"));
  ctx.fill(new Path2D("M16 2.4c.4-1 1.9-.7 1.8.4l-.2 3.1c-1-.3-1.5-1.5-1.6-3.5z"));
}

function markTop(ctx, color, bg) {
  ctx.fillStyle = color;
  ctx.fillRect(11, 3, 2, 3.6);
  ctx.beginPath();
  ctx.moveTo(6, 7.6);
  ctx.lineTo(18, 7.6);
  ctx.lineTo(15.2, 15.8);
  ctx.lineTo(8.8, 15.8);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(8, 15.8, 8, 1.8);
  ctx.beginPath();
  ctx.moveTo(12, 17.6);
  ctx.lineTo(10.3, 21);
  ctx.lineTo(13.7, 21);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = bg;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(7.4, 10.5);
  ctx.lineTo(16.6, 10.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(8.2, 13);
  ctx.lineTo(15.8, 13);
  ctx.stroke();
}

function markShell(ctx, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.7;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(12, 20.5);
  ctx.bezierCurveTo(5.2, 18.8, 3.4, 12.2, 6.2, 7.2);
  ctx.bezierCurveTo(8.1, 4.2, 10.1, 6.2, 12, 6.2);
  ctx.bezierCurveTo(13.9, 6.2, 15.9, 4.2, 17.8, 7.2);
  ctx.bezierCurveTo(20.6, 12.2, 18.8, 18.8, 12, 20.5);
  ctx.closePath();
  ctx.stroke();

  for (let index = -2; index <= 2; index += 1) {
    ctx.beginPath();
    ctx.moveTo(12, 19.4);
    ctx.quadraticCurveTo(12 + index * 4.4, 12.5, 12 + index * 6.4, 7.2);
    ctx.stroke();
  }
}

function markMoon(ctx, color) {
  ctx.fillStyle = color;
  ctx.fill(new Path2D("M14.9 3.1a8.5 8.5 0 1 0 6.6 9.2 6.9 6.9 0 0 1-6.6-9.2z"));
  for (const [x, y, r] of [[5.2, 17.8, 1.8], [9.4, 21.2, 1.1], [19.8, 15.8, 1.4]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
}

function markPen(ctx, color) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(12, 3);
  ctx.lineTo(17.5, 11);
  ctx.lineTo(14.5, 19);
  ctx.lineTo(9.5, 19);
  ctx.lineTo(6.5, 11);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(12, 5);
  ctx.lineTo(12, 13);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(12, 14.5, 1.4, 0, TAU);
  ctx.fill();
}

function markCloud(ctx, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(5, 17.2);
  ctx.bezierCurveTo(2.2, 17.2, 2, 12.4, 5, 11.4);
  ctx.bezierCurveTo(5, 6.2, 11.8, 5.2, 13, 9.2);
  ctx.bezierCurveTo(16.8, 8.2, 20, 11, 19, 14.2);
  ctx.bezierCurveTo(22, 15, 21, 19, 18, 19);
  ctx.lineTo(6, 19);
  ctx.bezierCurveTo(4, 19, 4, 17.2, 5, 17.2);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(17.4, 4.2);
  ctx.lineTo(20.2, 4.2);
  ctx.lineTo(17.4, 7.2);
  ctx.lineTo(20.2, 7.2);
  ctx.stroke();
}

function markUmbrella(ctx, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.9;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.arc(12, 12.6, 8.6, Math.PI, 0);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(12, 12.8);
  ctx.lineTo(12, 19);
  ctx.bezierCurveTo(12, 21.5, 15, 21.5, 15, 19);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(12, 3.6);
  ctx.lineTo(12, 5);
  ctx.stroke();
}

function markGlasses(ctx, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;

  ctx.beginPath();
  ctx.arc(8.4, 12, 4.1, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(15.6, 12, 4.1, 0, TAU);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(12.5, 12);
  ctx.lineTo(11.5, 12);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(4.3, 11.4);
  ctx.lineTo(3.7, 9.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(19.7, 11.4);
  ctx.lineTo(20.3, 9.7);
  ctx.stroke();
}

function markStrawberry(ctx, color, bg) {
  ctx.fillStyle = color;
  ctx.fill(new Path2D("M12 7c-5 0-7 4-6 8 1 4 4 6 6 6s5-2 6-6c1-4-1-8-6-8z"));
  ctx.fill(new Path2D("M12 7 8 4l2.5 3.5L7 6l2.5 3L12 8l2.5 1L17 6l-3.5 1.5L16 4z"));

  ctx.fillStyle = bg;
  for (const [x, y] of [[9, 11], [12, 10.5], [15, 11], [10, 14], [13.5, 14.5], [12, 17.5]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, 0.55, 0.85, 0, 0, TAU);
    ctx.fill();
  }
}

function markTurtle(ctx, color, bg) {
  ctx.fillStyle = color;

  ctx.beginPath();
  ctx.ellipse(12, 13, 6.5, 4.8, 0, 0, TAU);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(19, 11, 2, 0, TAU);
  ctx.fill();

  for (const [x, y, rx, ry, angle] of [
    [6, 9, 2.2, 1.2, -0.6],
    [6, 17, 2.2, 1.2, 0.6],
    [17, 17, 2, 1, 0.5],
    [17, 9, 2, 1, -0.5]
  ]) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
    ctx.fill();
  }

  ctx.beginPath();
  ctx.moveTo(5.5, 13);
  ctx.lineTo(3, 12);
  ctx.lineTo(3, 14);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = bg;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(12, 13, 4, 2.8, 0, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(8, 13);
  ctx.lineTo(16, 13);
  ctx.stroke();
}

function markGhost(ctx, color, bg) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(5, 20);
  ctx.lineTo(5, 10);
  ctx.bezierCurveTo(5, 5, 8, 3, 12, 3);
  ctx.bezierCurveTo(16, 3, 19, 5, 19, 10);
  ctx.lineTo(19, 20);
  ctx.lineTo(16.5, 18);
  ctx.lineTo(14, 20);
  ctx.lineTo(12, 18);
  ctx.lineTo(10, 20);
  ctx.lineTo(7.5, 18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(9.5, 10, 1.2, 1.6, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(14.5, 10, 1.2, 1.6, 0, 0, TAU);
  ctx.fill();
}

function markFish(ctx, color, bg) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(12, 12, 6, 4, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18, 12);
  ctx.lineTo(22, 8);
  ctx.lineTo(22, 16);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(9, 8);
  ctx.lineTo(11, 5);
  ctx.lineTo(13, 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(8.5, 11, 1, 0, TAU);
  ctx.fill();
}

const MARK_DRAWERS = {
  torii: markTorii,
  paw: markPaw,
  headphones: markHeadphones,
  spade: markSpade,
  top: markTop,
  shell: markShell,
  moon: markMoon,
  pen: markPen,
  cloud: markCloud,
  umbrella: markUmbrella,
  glasses: markGlasses,
  strawberry: markStrawberry,
  turtle: markTurtle,
  ghost: markGhost,
  fish: markFish
};

function drawMark(ctx, mark, x, y, size, color, bg = COLORS.cream) {
  const drawer = MARK_DRAWERS[mark] || markTorii;
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  drawer(ctx, color, bg);
  ctx.restore();
}

function hexToRgb(hex) {
  const value = String(hex).replace("#", "");
  const full = value.length === 3 ? value.split("").map((char) => char + char).join("") : value;
  const number = Number.parseInt(full, 16);
  if (!Number.isFinite(number)) return { r: 95, g: 97, b: 164 };
  return { r: (number >> 16) & 255, g: (number >> 8) & 255, b: number & 255 };
}

function mixHex(a, b, ratio) {
  const first = hexToRgb(a);
  const second = hexToRgb(b);
  const toHex = (value) => Math.round(value).toString(16).padStart(2, "0");
  return `#${toHex(first.r + (second.r - first.r) * ratio)}${toHex(first.g + (second.g - first.g) * ratio)}${toHex(first.b + (second.b - first.b) * ratio)}`;
}

function contrastColor(hex) {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  if (luminance < 0.58) return hex;
  const mix = 0.28;
  const toHex = (channel) => Math.round(channel * (1 - mix)).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function drawMon(ctx, x, y, size, { color, mark, talentId = "", deepInk = false }) {
  const ink = deepInk ? mixHex(color, COLORS.ink, 0.5) : contrastColor(color);
  ctx.save();

  ctx.beginPath();
  ctx.arc(x, y, size / 2 + 2.5, 0, TAU);
  ctx.fillStyle = "rgba(251, 243, 226, .94)";
  ctx.fill();
  ctx.strokeStyle = "rgba(133, 102, 45, .5)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, size / 2 - 2, 0, TAU);
  ctx.fillStyle = COLORS.cream;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  const drawn = talentId ? drawTalentMark(ctx, talentId, x, y, size * 0.56, { color }) : false;
  if (!drawn) drawMark(ctx, mark, x, y, size * 0.56, ink, COLORS.cream);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Background                                                         */
/* ------------------------------------------------------------------ */

function makePaperPattern(ctx) {
  const tile = document.createElement("canvas");
  tile.width = 96;
  tile.height = 96;
  const tileCtx = tile.getContext("2d");
  const random = mulberry32(20270101);

  for (let index = 0; index < 170; index += 1) {
    const x = random() * 96;
    const y = random() * 96;
    const radius = 0.3 + random() * 1.5;
    tileCtx.fillStyle = random() > 0.55
      ? "rgba(120, 90, 50, .05)"
      : "rgba(255, 255, 255, .16)";
    tileCtx.beginPath();
    tileCtx.arc(x, y, radius, 0, TAU);
    tileCtx.fill();
  }

  return ctx.createPattern(tile, "repeat");
}

function drawAsanoha(ctx, x, y, radius, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = `rgba(195, 155, 80, ${alpha})`;
  ctx.lineWidth = 1.1;

  const vertices = [];
  for (let index = 0; index < 6; index += 1) {
    const angle = -Math.PI / 2 + (index * TAU) / 6;
    vertices.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
  }

  ctx.beginPath();
  vertices.forEach(([vx, vy], index) => {
    if (index === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  });
  ctx.closePath();
  ctx.stroke();

  for (const [vx, vy] of vertices) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(vx, vy);
    ctx.stroke();
  }

  for (let index = 0; index < 6; index += 1) {
    const [ax, ay] = vertices[index];
    const [bx, by] = vertices[(index + 1) % 6];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo((ax + bx) / 2, (ay + by) / 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawSeigaiha(ctx) {
  ctx.save();
  ctx.strokeStyle = "rgba(49, 68, 95, .045)";
  ctx.lineWidth = 1.1;
  for (let row = 0; row < 5; row += 1) {
    const y = EMA_HEIGHT - 12 - row * 26;
    const offset = (row % 2) * 34;
    for (let x = -34; x < EMA_WIDTH + 34; x += 68) {
      for (let radius = 10; radius <= 34; radius += 8) {
        ctx.beginPath();
        ctx.arc(x + offset, y, radius, Math.PI, 0);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawPlum(ctx, x, y, size, rotation, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = color;
  for (let index = 0; index < 5; index += 1) {
    const angle = (index * TAU) / 5;
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(angle) * size * 0.34,
      Math.sin(angle) * size * 0.34,
      size * 0.3,
      size * 0.22,
      angle,
      0,
      TAU
    );
    ctx.fill();
  }
  ctx.fillStyle = "rgba(195, 155, 80, .55)";
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.13, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx) {
  const base = ctx.createLinearGradient(0, 0, 0, EMA_HEIGHT);
  base.addColorStop(0, "#fffdf8");
  base.addColorStop(0.48, "#faf2e4");
  base.addColorStop(1, "#f1e3cc");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, EMA_WIDTH, EMA_HEIGHT);

  const goldGlow = ctx.createRadialGradient(EMA_WIDTH * 0.12, -90, 0, EMA_WIDTH * 0.12, -90, 760);
  goldGlow.addColorStop(0, "rgba(195, 155, 80, .22)");
  goldGlow.addColorStop(1, "rgba(195, 155, 80, 0)");
  ctx.fillStyle = goldGlow;
  ctx.fillRect(0, 0, EMA_WIDTH, EMA_HEIGHT);

  const redGlow = ctx.createRadialGradient(EMA_WIDTH * 0.93, 120, 0, EMA_WIDTH * 0.93, 120, 560);
  redGlow.addColorStop(0, "rgba(168, 68, 63, .1)");
  redGlow.addColorStop(1, "rgba(168, 68, 63, 0)");
  ctx.fillStyle = redGlow;
  ctx.fillRect(0, 0, EMA_WIDTH, EMA_HEIGHT);

  const bottomGlow = ctx.createRadialGradient(EMA_WIDTH * 0.5, EMA_HEIGHT + 160, 0, EMA_WIDTH * 0.5, EMA_HEIGHT + 160, 700);
  bottomGlow.addColorStop(0, "rgba(49, 68, 95, .08)");
  bottomGlow.addColorStop(1, "rgba(49, 68, 95, 0)");
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, EMA_WIDTH, EMA_HEIGHT);

  // 絵馬の後ろに薄く覗く日の丸。
  const sun = ctx.createRadialGradient(EMA_WIDTH * 0.5, 322, 40, EMA_WIDTH * 0.5, 322, 318);
  sun.addColorStop(0, "rgba(168, 68, 63, .07)");
  sun.addColorStop(0.7, "rgba(168, 68, 63, .05)");
  sun.addColorStop(1, "rgba(168, 68, 63, 0)");
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(EMA_WIDTH * 0.5, 322, 318, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = makePaperPattern(ctx);
  ctx.fillRect(0, 0, EMA_WIDTH, EMA_HEIGHT);
  ctx.restore();

  drawSeigaiha(ctx);

  drawAsanoha(ctx, 96, 108, 190, 0.055);
  drawAsanoha(ctx, EMA_WIDTH - 86, 126, 210, 0.05);
  drawAsanoha(ctx, 78, EMA_HEIGHT - 92, 150, 0.04);
  drawAsanoha(ctx, EMA_WIDTH - 92, EMA_HEIGHT - 110, 170, 0.045);

  drawPlum(ctx, 142, 262, 44, 0.4, "rgba(168, 68, 63, .14)");
  drawPlum(ctx, 1056, 330, 34, -0.3, "rgba(168, 68, 63, .12)");
  drawPlum(ctx, 116, 780, 30, 0.8, "rgba(195, 155, 80, .16)");
  drawPlum(ctx, 1082, 748, 40, -0.6, "rgba(168, 68, 63, .11)");
  drawPlum(ctx, 286, 986, 26, 0.2, "rgba(195, 155, 80, .14)");
  drawPlum(ctx, 916, 1002, 30, -0.9, "rgba(168, 68, 63, .1)");

  ctx.save();
  ctx.strokeStyle = "rgba(195, 155, 80, .5)";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(26.5, 26.5, EMA_WIDTH - 53, EMA_HEIGHT - 53);
  ctx.strokeStyle = "rgba(195, 155, 80, .2)";
  ctx.lineWidth = 1;
  ctx.strokeRect(37.5, 37.5, EMA_WIDTH - 75, EMA_HEIGHT - 75);
  for (const [x, y] of [
    [37.5, 37.5],
    [EMA_WIDTH - 37.5, 37.5],
    [37.5, EMA_HEIGHT - 37.5],
    [EMA_WIDTH - 37.5, EMA_HEIGHT - 37.5]
  ]) {
    drawDiamond(ctx, x, y, 4.5, "rgba(195, 155, 80, .42)");
  }
  drawDiamond(ctx, EMA_WIDTH / 2, 26.5, 5.5, COLORS.gold);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Plaque                                                             */
/* ------------------------------------------------------------------ */

function plaquePath(ctx, x, y, w, h, roof, radius = PLAQUE.radius) {
  const cx = x + w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + roof);
  ctx.lineTo(cx - 24, y + 10);
  ctx.quadraticCurveTo(cx, y - 2, cx + 24, y + 10);
  ctx.lineTo(x + w, y + roof);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.closePath();
}

function drawWood(ctx) {
  const { x, y, w, h, roof } = PLAQUE;
  const cx = x + w / 2;
  const random = mulberry32(20270101);

  const wood = ctx.createLinearGradient(x, y, x + w, y + h);
  wood.addColorStop(0, "#d9ad72");
  wood.addColorStop(0.32, "#cd9b5f");
  wood.addColorStop(0.64, "#bf8649");
  wood.addColorStop(1, "#a96f38");
  ctx.fillStyle = wood;
  ctx.fill();

  const light = ctx.createRadialGradient(cx, y + 170, 0, cx, y + 170, 430);
  light.addColorStop(0, "rgba(255, 240, 208, .28)");
  light.addColorStop(1, "rgba(255, 240, 208, 0)");
  ctx.fillStyle = light;
  ctx.fill();

  ctx.save();
  plaquePath(ctx, x, y, w, h, roof);
  ctx.clip();

  for (let index = 0; index < 72; index += 1) {
    const startX = x + random() * w;
    const amplitude = 2.5 + random() * 9;
    const phase = random() * TAU;
    const width = 0.55 + random() * 1.8;
    const alpha = 0.025 + random() * 0.055;
    ctx.strokeStyle = `rgba(90, 55, 25, ${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(startX, y + roof * 0.5);
    for (let step = 1; step <= 5; step += 1) {
      const py = y + roof * 0.5 + ((h - roof * 0.5) * step) / 5;
      const px = startX + Math.sin(phase + step * 0.9) * amplitude;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  for (let index = 0; index < 10; index += 1) {
    const startX = x + random() * w;
    const amplitude = 2 + random() * 6;
    const phase = random() * TAU;
    ctx.strokeStyle = "rgba(255, 238, 206, .07)";
    ctx.lineWidth = 1.2 + random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(startX, y + roof * 0.5);
    for (let step = 1; step <= 4; step += 1) {
      const py = y + roof * 0.5 + ((h - roof * 0.5) * step) / 4;
      const px = startX + Math.sin(phase + step * 1.1) * amplitude;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  for (const [kx, ky, kr] of [
    [x + w * 0.26, y + h * 0.43, 20],
    [x + w * 0.79, y + h * 0.66, 26],
    [x + w * 0.56, y + h * 0.84, 15]
  ]) {
    for (let ring = 0; ring < 4; ring += 1) {
      ctx.strokeStyle = `rgba(86, 51, 21, ${0.075 - ring * 0.012})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(kx, ky, kr + ring * 7, (kr + ring * 7) * 0.55, 0.25, 0, TAU);
      ctx.stroke();
    }
  }

  const leftLight = ctx.createLinearGradient(x, 0, x + 36, 0);
  leftLight.addColorStop(0, "rgba(255, 242, 214, .35)");
  leftLight.addColorStop(1, "rgba(255, 242, 214, 0)");
  ctx.fillStyle = leftLight;
  ctx.fillRect(x, y, 36, h);

  const rightShade = ctx.createLinearGradient(x + w - 48, 0, x + w, 0);
  rightShade.addColorStop(0, "rgba(74, 40, 12, 0)");
  rightShade.addColorStop(1, "rgba(74, 40, 12, .26)");
  ctx.fillStyle = rightShade;
  ctx.fillRect(x + w - 48, y, 48, h);

  const bottomShade = ctx.createLinearGradient(0, y + h - 120, 0, y + h);
  bottomShade.addColorStop(0, "rgba(74, 40, 12, 0)");
  bottomShade.addColorStop(1, "rgba(74, 40, 12, .16)");
  ctx.fillStyle = bottomShade;
  ctx.fillRect(x, y + h - 120, w, 120);

  ctx.restore();

  plaquePath(ctx, x, y, w, h, roof);
  ctx.strokeStyle = "rgba(255, 242, 214, .55)";
  ctx.lineWidth = 2.6;
  ctx.stroke();

  plaquePath(ctx, x - 1.5, y - 1.5, w + 3, h + 3, roof + 1.5);
  ctx.strokeStyle = "rgba(80, 45, 20, .42)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function drawCord(ctx) {
  const { x, y, w, roof } = PLAQUE;
  const cx = x + w / 2;
  const holeY = y + roof * 0.36;

  ctx.save();
  ctx.lineCap = "round";

  ctx.strokeStyle = "rgba(90, 50, 35, .22)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, holeY);
  ctx.stroke();

  ctx.strokeStyle = COLORS.redDeep;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, holeY);
  ctx.stroke();

  ctx.strokeStyle = COLORS.red;
  ctx.lineWidth = 2.2;
  for (const offset of [-1.5, 1.5]) {
    ctx.beginPath();
    ctx.moveTo(cx + offset, 0);
    for (let py = 0; py <= holeY; py += 8) {
      ctx.lineTo(cx + offset + Math.sin(py / 9) * 1.7, py);
    }
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(255, 220, 190, .5)";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(cx - 1, 0);
  ctx.lineTo(cx - 1, holeY);
  ctx.stroke();

  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(cx, 64, 7, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "rgba(133, 102, 45, .6)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 245, 220, .5)";
  ctx.beginPath();
  ctx.arc(cx - 2, 62, 2, 0, TAU);
  ctx.fill();

  ctx.restore();
}

function drawHole(ctx) {
  const { x, y, w, roof } = PLAQUE;
  const cx = x + w / 2;
  const holeY = y + roof * 0.36;

  ctx.save();
  ctx.fillStyle = "#4b2a12";
  ctx.beginPath();
  ctx.arc(cx, holeY, 11, 0, TAU);
  ctx.fill();

  ctx.fillStyle = "#2c1709";
  ctx.beginPath();
  ctx.arc(cx, holeY, 7.5, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 225, 180, .55)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, holeY, 12.5, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

function drawSeal(ctx, x, y, size) {
  const half = size / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.045);

  roundedRectPath(ctx, -half, -half, size, size, 5);
  ctx.fillStyle = COLORS.red;
  ctx.fill();
  ctx.strokeStyle = COLORS.redDeep;
  ctx.lineWidth = 2;
  ctx.stroke();

  // 手で押した朱印のような、ごく淡いかすれ。
  const rand = mulberry32(20270101);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-half + 2, -half + 2, size - 4, size - 4);
  ctx.clip();
  ctx.fillStyle = "rgba(251, 239, 224, .16)";
  for (let index = 0; index < 28; index += 1) {
    ctx.beginPath();
    ctx.arc(
      -half + rand() * size,
      -half + rand() * size,
      0.6 + rand() * 1.8,
      0,
      TAU
    );
    ctx.fill();
  }
  ctx.restore();

  roundedRectPath(ctx, -half + 4, -half + 4, size - 8, size - 8, 3);
  ctx.strokeStyle = "rgba(255, 240, 220, .38)";
  ctx.lineWidth = 1;
  ctx.stroke();

  setFont(ctx, size * 0.34, 600, SERIF);
  ctx.fillStyle = "#fbefe0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("奉", 0, -size * 0.17);
  ctx.fillText("納", 0, size * 0.17);
  ctx.restore();
}

function drawPlaque(ctx, { talent, date }) {
  const { x, y, w, h, roof } = PLAQUE;
  const cx = x + w / 2;
  const headerY = y + 150;

  ctx.save();
  ctx.shadowColor = "rgba(60, 35, 15, .28)";
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 18;
  plaquePath(ctx, x, y, w, h, roof);
  ctx.fillStyle = "#b57f43";
  ctx.fill();
  ctx.restore();

  ctx.save();
  plaquePath(ctx, x, y, w, h, roof);
  ctx.clip();
  drawWood(ctx);
  ctx.restore();

  plaquePath(ctx, x + 20, y + 26, w - 40, h - 46, roof - 12);
  ctx.strokeStyle = "rgba(116, 77, 31, .45)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  plaquePath(ctx, x + 26, y + 32, w - 52, h - 58, roof - 16);
  ctx.strokeStyle = "rgba(255, 236, 200, .22)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // 屋根の縁に沿った金の化粧線。
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + 22, y + roof - 9);
  ctx.lineTo(cx - 21, y + 19);
  ctx.quadraticCurveTo(cx, y + 7, cx + 21, y + 19);
  ctx.lineTo(x + w - 22, y + roof - 9);
  ctx.strokeStyle = "rgba(255, 238, 203, .38)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x + 22, y + roof + 1);
  ctx.lineTo(cx - 21, y + 29);
  ctx.quadraticCurveTo(cx, y + 17, cx + 21, y + 29);
  ctx.lineTo(x + w - 22, y + roof + 1);
  ctx.strokeStyle = "rgba(116, 77, 31, .24)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  drawHole(ctx);

  const talentMark = talent ? talent.mark : "torii";
  const talentColor = talent ? talent.color : COLORS.redDeep;

  if (talent) {
    // Member Guide のカードに使われているタレント別のメイン飾りSVGを、
    // 中央に一つだけ大きく淡く透かす。
    const isLight = talent.watermark === "light";
    const watermarkAlpha = talent.watermarkAlpha ?? 0.17;
    const watermarkColor = mixHex(talentColor, COLORS.ink, isLight ? 0.42 : 0.34);
    const watermarkSize = 380;

    ctx.save();
    ctx.globalAlpha = watermarkAlpha;
    const drawn = drawTalentDeco(ctx, talent.id, cx, y + 440, watermarkSize, {
      color: watermarkColor,
      override: watermarkColor
    });
    if (!drawn) {
      drawTalentMark(ctx, talent.id, cx, y + 440, watermarkSize, {
        color: watermarkColor,
        override: watermarkColor
      });
    }
    ctx.restore();

    const tint = ctx.createRadialGradient(cx, y + 440, 0, cx, y + 440, 350);
    tint.addColorStop(0, `${talentColor}1a`);
    tint.addColorStop(0.6, `${talentColor}0d`);
    tint.addColorStop(1, `${talentColor}00`);
    ctx.fillStyle = tint;
    ctx.fillRect(x + 24, y + 220, w - 48, 460);
  } else {
    ctx.save();
    ctx.globalAlpha = 0.1;
    drawMark(ctx, "torii", cx, y + 440, 360, COLORS.redDeep, "rgba(0,0,0,0)");
    ctx.restore();
  }

  // 透かしの上に淡い和紙のベールを重ね、願い事の可読性を保つ。
  const veil = ctx.createRadialGradient(cx, y + 430, 30, cx, y + 430, 400);
  veil.addColorStop(0, "rgba(251, 243, 226, .1)");
  veil.addColorStop(0.58, "rgba(251, 243, 226, .05)");
  veil.addColorStop(1, "rgba(251, 243, 226, 0)");
  ctx.fillStyle = veil;
  ctx.fillRect(x + 40, y + 200, w - 80, 470);

  drawMon(ctx, x + 84, headerY, 72, { color: talentColor, mark: talentMark, talentId: talent?.id, deepInk: talent?.watermark === "light" });

  setFont(ctx, 28, 600, SERIF);
  ctx.fillStyle = COLORS.inkSoft;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const titleWidth = measureTracked(ctx, "ミリ神社", 7);
  drawTracked(ctx, "ミリ神社", cx, headerY, 7, "center");

  const ruleGap = titleWidth / 2 + 26;
  const ruleStart = x + 134;
  const ruleEnd = x + w - 134;
  ctx.strokeStyle = "rgba(116, 77, 31, .38)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ruleStart, headerY);
  ctx.lineTo(cx - ruleGap, headerY);
  ctx.moveTo(cx + ruleGap, headerY);
  ctx.lineTo(ruleEnd, headerY);
  ctx.stroke();
  drawDiamond(ctx, ruleStart, headerY, 3.6, "rgba(133, 102, 45, .55)");
  drawDiamond(ctx, ruleEnd, headerY, 3.6, "rgba(133, 102, 45, .55)");

  drawSeal(ctx, x + w - 84, headerY, 64);

  setFont(ctx, 24, 600, SERIF);
  ctx.fillStyle = "rgba(60, 36, 14, .96)";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  drawTracked(ctx, date, x + 74, y + h - 30, 1.6, "left");

  setFont(ctx, 17, 600, SANS);
  ctx.fillStyle = "rgba(74, 44, 20, .86)";
  ctx.textAlign = "right";
  drawTracked(ctx, "BRAND NEW YEARS 2027", x + w - 74, y + h - 30, 1.2, "right");
}

/* ------------------------------------------------------------------ */
/*  Wish text                                                          */
/* ------------------------------------------------------------------ */

function drawWish(ctx, wish) {
  const { x, y, w } = PLAQUE;
  const cx = x + w / 2;
  const centerY = y + 380;
  const maxWidth = w - 170;
  const maxHeight = 300;
  const sizes = [104, 94, 84, 76, 68, 60, 56, 52, 48, 44, 40, 36, 32];
  const length = [...String(wish).replace(/\s+/g, "")].length;
  const targetLines = length <= 13 ? 1 : length <= 26 ? 2 : length <= 39 ? 3 : 4;
  let chosen = null;

  for (const size of sizes) {
    setFont(ctx, size, 600, SERIF);
    const lines = wrapBalanced(ctx, wish, maxWidth, targetLines);
    const lineHeight = Math.round(size * 1.62);
    if (lines.length <= targetLines && lines.length * lineHeight <= maxHeight) {
      chosen = { size, lines, lineHeight };
      break;
    }
  }

  if (!chosen) {
    for (const size of sizes) {
      setFont(ctx, size, 600, SERIF);
      const lines = wrapText(ctx, wish, maxWidth);
      const lineHeight = Math.round(size * 1.62);
      if (lines.length * lineHeight <= maxHeight) {
        chosen = { size, lines, lineHeight };
        break;
      }
    }
  }

  if (!chosen) {
    setFont(ctx, 30, 600, SERIF);
    const lines = wrapText(ctx, wish, maxWidth);
    chosen = { size: 30, lines, lineHeight: 50 };
  }

  const { size, lines, lineHeight } = chosen;
  const totalHeight = (lines.length - 1) * lineHeight;
  const startY = centerY - totalHeight / 2;

  ctx.save();
  setFont(ctx, size, 600, SERIF);
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(255, 247, 230, .5)";
  ctx.shadowBlur = 2;
  ctx.shadowOffsetY = 1;

  lines.forEach((line, index) => {
    if (!line) return;
    if (lines.length === 1 && size >= 60) {
      drawTracked(ctx, line, cx, startY + index * lineHeight, Math.round(size * 0.07), "center");
    } else {
      ctx.fillText(line, cx, startY + index * lineHeight);
    }
  });
  ctx.restore();

  // 文字ブロックの下端に合わせて、区切り線とニックネームの位置を決める。
  const visualBottom = startY + totalHeight + size * 0.34;
  const ruleY = Math.min(visualBottom + 42, y + 590);
  return { ruleY, size, lineCount: lines.length };
}

function drawWishRule(ctx, ruleY, talent) {
  const { x, w } = PLAQUE;
  const cx = x + w / 2;

  ctx.save();
  if (talent) {
    ctx.strokeStyle = `${talent.color}cc`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 100, ruleY);
    ctx.lineTo(cx + 100, ruleY);
    ctx.stroke();
    drawDiamond(ctx, cx, ruleY, 4.4, `${talent.color}dd`);
  } else {
    ctx.strokeStyle = "rgba(133, 102, 45, .62)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 84, ruleY);
    ctx.lineTo(cx + 84, ruleY);
    ctx.stroke();
    drawDiamond(ctx, cx, ruleY, 4.4, "rgba(133, 102, 45, .7)");
  }
  ctx.restore();
}

function drawNickname(ctx, nickname, ruleY = PLAQUE.y + 585) {
  const { x, w } = PLAQUE;
  const cx = x + w / 2;
  if (!nickname) return;

  ctx.save();
  setFont(ctx, 28, 500, SERIF);
  ctx.fillStyle = "rgba(74, 44, 20, .9)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const text = `— ${nickname}`;
  const tracking = 1.8;
  const width = measureTracked(ctx, text, tracking);
  if (width > w - 160) {
    const scaled = Math.max(16, 28 * ((w - 160) / width));
    setFont(ctx, scaled, 500, SERIF);
  }
  drawTracked(ctx, text, cx, ruleY + 38, tracking, "center");
  ctx.restore();
}

function drawPlaceholder(ctx) {
  const { x, y, w } = PLAQUE;
  const cx = x + w / 2;

  ctx.save();
  setFont(ctx, 38, 500, SERIF);
  ctx.fillStyle = "rgba(74, 44, 20, .5)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("願い事を書いてください", cx, y + 382);

  setFont(ctx, 18, 500, SANS);
  ctx.fillStyle = "rgba(74, 44, 20, .4)";
  drawTracked(ctx, "40文字まで", cx, y + 438, 2, "center");

  ctx.strokeStyle = "rgba(133, 102, 45, .32)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 70, y + 410);
  ctx.lineTo(cx + 70, y + 410);
  ctx.stroke();
  drawDiamond(ctx, cx, y + 410, 3.4, "rgba(133, 102, 45, .45)");
  ctx.restore();
}

function drawBlocked(ctx) {
  const { x, y, w } = PLAQUE;
  const cx = x + w / 2;

  ctx.save();
  setFont(ctx, 26, 600, SERIF);
  ctx.fillStyle = "rgba(126, 47, 44, .75)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("この言葉は絵馬にできません", cx, y + 380);
  setFont(ctx, 16, 500, SANS);
  ctx.fillStyle = "rgba(74, 44, 20, .55)";
  ctx.fillText("言葉を変えて、もう一度お試しください。", cx, y + 425);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Logo                                                               */
/* ------------------------------------------------------------------ */

const BRAND_LOGO_URL = new URL("./assets/shrine/brand-new-years-2027-logo-600.webp", import.meta.url).href;
let brandLogoPromise;

export function loadEmaLogo() {
  if (!brandLogoPromise) {
    brandLogoPromise = new Promise((resolve) => {
      if (typeof Image !== "function") {
        resolve(null);
        return;
      }
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = BRAND_LOGO_URL;
    });
  }
  return brandLogoPromise;
}

function drawLogo(ctx, logo) {
  const width = 220;
  const y = 898;

  // 木札と和紙の間にロゴが自然に馴染むよう、背後へ淡いクリームの光を敷く。
  const halo = ctx.createRadialGradient(EMA_WIDTH / 2, y + 34, 16, EMA_WIDTH / 2, y + 34, 210);
  halo.addColorStop(0, "rgba(255, 248, 232, .6)");
  halo.addColorStop(0.7, "rgba(255, 248, 232, .26)");
  halo.addColorStop(1, "rgba(255, 248, 232, 0)");
  ctx.save();
  ctx.fillStyle = halo;
  ctx.fillRect(EMA_WIDTH / 2 - 230, y - 24, 460, 190);
  ctx.restore();

  if (logo && logo.naturalWidth) {
    const height = width * (logo.naturalHeight / logo.naturalWidth);
    ctx.drawImage(logo, (EMA_WIDTH - width) / 2, y, width, height);
    return;
  }

  ctx.save();
  setFont(ctx, 18, 600, SERIF);
  ctx.fillStyle = "rgba(58, 36, 18, .72)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  drawTracked(ctx, "BRAND NEW YEARS 2027", EMA_WIDTH / 2, y + 26, 2.4, "center");
  setFont(ctx, 11, 500, SANS);
  ctx.fillStyle = "rgba(91, 58, 30, .55)";
  drawTracked(ctx, "— with a million wishes —", EMA_WIDTH / 2, y + 54, 1.4, "center");
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Public                                                             */
/* ------------------------------------------------------------------ */

export function formatEmaDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const pick = (type) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return `${pick("year")}.${pick("month")}.${pick("day")}`;
}

export function getEmaTalent(talentId) {
  return TALENT_BY_ID.get(talentId) ?? null;
}

export function renderEma(canvas, {
  wish = "",
  nickname = "",
  talentId = "",
  date = formatEmaDate(),
  logo = null,
  blocked = false
} = {}) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2Dを初期化できませんでした。");

  canvas.width = EMA_WIDTH;
  canvas.height = EMA_HEIGHT;

  const talent = getEmaTalent(talentId);
  ctx.clearRect(0, 0, EMA_WIDTH, EMA_HEIGHT);

  drawBackground(ctx);
  drawCord(ctx);
  drawPlaque(ctx, { talent, date });

  if (blocked) {
    drawBlocked(ctx);
  } else if (String(wish).trim()) {
    const layout = drawWish(ctx, wish);
    drawWishRule(ctx, layout.ruleY, talent);
    drawNickname(ctx, nickname, layout.ruleY);
  } else {
    drawPlaceholder(ctx);
  }

  drawLogo(ctx, logo);
  return canvas;
}

export async function createEmaCanvas(options = {}) {
  const canvas = document.createElement("canvas");
  const logo = await loadEmaLogo();
  renderEma(canvas, { ...options, logo });
  return canvas;
}
