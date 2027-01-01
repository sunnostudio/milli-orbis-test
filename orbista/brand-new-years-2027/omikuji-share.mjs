/*
 * ミリ神社 ミリみくじ 画像書き出し・X共有
 * 依存なし。結果をCanvasで描き、PNGとして保存／共有する。
 */

import { formatJapanDate, getJapanDateKey } from "./omikuji-core.mjs";

// XのOGPカードキャッシュを避けるため、共有URLにはバージョンを付ける。
const SITE_URL = "https://milli-orbis-portal.pages.dev/orbista/brand-new-years-2027/omikuji?v=2";
const CARD_WIDTH = 1080;
const CARD_PADDING = 78;
const CARD_CONTENT_WIDTH = CARD_WIDTH - CARD_PADDING * 2;

const SERIF = '"Yu Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif';
const SANS = '"Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
const BRAND_LOGO_URL = new URL("./assets/shrine/brand-new-years-2027-logo-600.webp", import.meta.url).href;

const COLORS = {
  navy: "#17253d",
  navySoft: "#263b59",
  ink: "#26334a",
  muted: "#657184",
  paper: "#fffaf0",
  paperWhite: "#fffdf8",
  red: "#b44b47",
  redDeep: "#863b3a",
  gold: "#c39b50",
  goldDeep: "#85662d",
  goldLight: "#e6c27a",
  line: "rgba(31, 48, 73, .14)",
  lineGold: "rgba(195, 155, 80, .4)"
};

const RANK_COLORS = {
  "大吉": "#a8423e",
  "吉": "#22405f",
  "中吉": "#35536f",
  "小吉": "#4e6278",
  "凶": "#646b76"
};

const NO_LINE_START = new Set([
  "、", "。", "，", "．", "・", "：", "；", "？", "！", "ー", "〜",
  "）", "］", "｝", "」", "』", "〉", "》", "〕", "】", "〙", "〗", "〟",
  "’", "”", "｠", "»", "ぁ", "ぃ", "ぅ", "ぇ", "ぉ", "っ", "ゃ", "ゅ", "ょ", "ゎ",
  "ァ", "ィ", "ゥ", "ェ", "ォ", "ッ", "ャ", "ュ", "ョ", "ヮ", "ヵ", "ヶ", "々", "ゝ", "ゞ", "ヽ", "ヾ"
]);

const NO_LINE_END = new Set([
  "（", "［", "｛", "「", "『", "〈", "《", "〔", "【", "〘", "〖", "〝", "‘", "“", "｟", "«"
]);

let segmenter;

/* ------------------------------------------------------------------ */
/*  Small helpers                                                      */
/* ------------------------------------------------------------------ */

function setFont(ctx, size, weight, family) {
  ctx.font = `${weight} ${size}px ${family}`;
}

function fontOf(size, weight, family) {
  return `${weight} ${size}px ${family}`;
}

function tokenize(text) {
  if (segmenter === undefined) {
    segmenter = typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter("ja", { granularity: "word" })
      : null;
  }
  if (!segmenter) return [...text];
  return [...segmenter.segment(text)].map((item) => item.segment);
}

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

function drawLines(ctx, lines, x, y, lineHeight, align = "left") {
  const previousAlign = ctx.textAlign;
  ctx.textAlign = align;
  lines.forEach((line, index) => {
    if (line) ctx.fillText(line, x, y + index * lineHeight);
  });
  ctx.textAlign = previousAlign;
}

function drawLine(ctx, x1, x2, y, color, width = 1) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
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

function roundRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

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
    tileCtx.arc(x, y, radius, 0, Math.PI * 2);
    tileCtx.fill();
  }

  return ctx.createPattern(tile, "repeat");
}

function paintBackground(ctx, width, height) {
  const base = ctx.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, "#fffdf8");
  base.addColorStop(0.5, "#fffaf0");
  base.addColorStop(1, "#f7ecd9");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  const goldGlow = ctx.createRadialGradient(width * 0.1, -100, 0, width * 0.1, -100, 760);
  goldGlow.addColorStop(0, "rgba(195, 155, 80, .2)");
  goldGlow.addColorStop(1, "rgba(195, 155, 80, 0)");
  ctx.fillStyle = goldGlow;
  ctx.fillRect(0, 0, width, height);

  const redGlow = ctx.createRadialGradient(width * 1.02, 40, 0, width * 1.02, 40, 620);
  redGlow.addColorStop(0, "rgba(180, 75, 71, .09)");
  redGlow.addColorStop(1, "rgba(180, 75, 71, 0)");
  ctx.fillStyle = redGlow;
  ctx.fillRect(0, 0, width, height);

  const navyGlow = ctx.createRadialGradient(width * 0.5, height + 180, 0, width * 0.5, height + 180, 700);
  navyGlow.addColorStop(0, "rgba(31, 48, 73, .08)");
  navyGlow.addColorStop(1, "rgba(31, 48, 73, 0)");
  ctx.fillStyle = navyGlow;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = makePaperPattern(ctx);
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(195, 155, 80, .52)";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(26.5, 26.5, width - 53, height - 53);
  ctx.strokeStyle = "rgba(195, 155, 80, .2)";
  ctx.lineWidth = 1;
  ctx.strokeRect(37.5, 37.5, width - 75, height - 75);
  for (const [x, y] of [[37.5, 37.5], [width - 37.5, 37.5], [37.5, height - 37.5], [width - 37.5, height - 37.5]]) {
    drawDiamond(ctx, x, y, 4.5, "rgba(195, 155, 80, .42)");
  }
  drawDiamond(ctx, width / 2, 26.5, 5.5, COLORS.gold);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Gem rasterisation                                                  */
/* ------------------------------------------------------------------ */

async function rasterizeGem(svgElement) {
  if (!svgElement) return null;

  const clone = svgElement.cloneNode(true);
  clone.removeAttribute("class");
  clone.setAttribute("width", "800");
  clone.setAttribute("height", "800");
  clone.setAttribute("preserveAspectRatio", "xMidYMid meet");

  const markup = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([markup], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);

  try {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
    if (typeof image.decode === "function") {
      await image.decode();
    } else {
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
      });
    }
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

let brandLogoPromise;

function loadBrandLogo() {
  if (!brandLogoPromise) {
    brandLogoPromise = new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Brand New Yearsロゴを読み込めませんでした。"));
      image.src = BRAND_LOGO_URL;
    });
  }
  return brandLogoPromise;
}

const portraitCache = new Map();

function loadPortrait(fortune) {
  if (!fortune?.icon) return Promise.resolve(null);
  const url = new URL(fortune.icon, import.meta.url).href;
  if (!portraitCache.has(url)) {
    portraitCache.set(url, new Promise((resolve) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = url;
    }));
  }
  return portraitCache.get(url);
}

function drawImageCover(ctx, image, x, y, size) {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) return;
  const ratio = Math.max(size / width, size / height);
  const drawWidth = width * ratio;
  const drawHeight = height * ratio;
  ctx.drawImage(
    image,
    x + (size - drawWidth) / 2,
    y + (size - drawHeight) / 2,
    drawWidth,
    drawHeight
  );
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG画像を作成できませんでした。"));
    }, "image/png");
  });
}

function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function createCardCanvas(width, height) {
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.textBaseline = "top";
  return { canvas, ctx };
}

function finishCard(contentCanvas, height) {
  const { canvas, ctx } = createCardCanvas(CARD_WIDTH, height);
  paintBackground(ctx, CARD_WIDTH, height);
  ctx.drawImage(contentCanvas, 0, 0);
  return canvas;
}

/* ------------------------------------------------------------------ */
/*  Card sections                                                      */
/* ------------------------------------------------------------------ */

function specialLabel(fortune, preview) {
  if (preview) return "プレビュー";
  if (fortune.category === "standard") return "";
  return "特別運勢";
}

function specialInitial(fortune) {
  const name = fortune.displayName || fortune.talent || fortune.categoryLabel || fortune.rank || "ミ";
  const cleaned = String(name).replace(/^ミリプロ/, "");
  return [...cleaned][0] || "ミ";
}

function paintHeader(ctx, fortune, { dateKey, preview = false } = {}) {
  const left = CARD_PADDING;
  const right = CARD_WIDTH - CARD_PADDING;
  const center = CARD_WIDTH / 2;

  setFont(ctx, 13, 600, SANS);
  ctx.fillStyle = COLORS.goldDeep;
  drawTracked(ctx, "BRAND NEW YEARS 2027", left, 76, 3.2, "left");

  setFont(ctx, 14, 400, SANS);
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = "right";
  ctx.fillText((dateKey || getJapanDateKey()).replaceAll("-", "."), right, 76);
  ctx.textAlign = "left";

  setFont(ctx, 15, 600, SANS);
  ctx.fillStyle = COLORS.goldDeep;
  drawTracked(ctx, "MILLI SHRINE", center, 116, 7, "center");

  setFont(ctx, 50, 700, SERIF);
  ctx.fillStyle = COLORS.navy;
  drawTracked(ctx, "ミリみくじ", center, 150, 10, "center");

  let typeSize = 22;
  let typeTracking = 2;
  setFont(ctx, typeSize, 600, SERIF);
  let typeWidth = measureTracked(ctx, fortune.typeLabel, typeTracking);
  if (typeWidth > 620) {
    typeSize = Math.max(16, Math.floor(typeSize * 620 / typeWidth));
    typeTracking = Math.max(1, Math.round(typeTracking * typeSize / 22));
    setFont(ctx, typeSize, 600, SERIF);
    typeWidth = measureTracked(ctx, fortune.typeLabel, typeTracking);
  }
  ctx.fillStyle = COLORS.navySoft;
  drawTracked(ctx, fortune.typeLabel, center, 240, typeTracking, "center");

  const ruleY = 256;
  drawLine(ctx, left, center - typeWidth / 2 - 30, ruleY, "rgba(195, 155, 80, .5)");
  drawLine(ctx, center + typeWidth / 2 + 30, right, ruleY, "rgba(195, 155, 80, .5)");
  drawDiamond(ctx, left, ruleY, 3.5, "rgba(195, 155, 80, .55)");
  drawDiamond(ctx, right, ruleY, 3.5, "rgba(195, 155, 80, .55)");

  let dividerY = 298;
  const label = specialLabel(fortune, preview);
  if (label) {
    setFont(ctx, 16, 600, SANS);
    const labelWidth = measureTracked(ctx, label, 1);
    const width = labelWidth + 42;
    const height = 34;
    const x = center - width / 2;
    const y = 280;
    roundRectPath(ctx, x, y, width, height, height / 2);
    ctx.fillStyle = "rgba(180, 75, 71, .05)";
    ctx.fill();
    ctx.strokeStyle = "rgba(180, 75, 71, .4)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = COLORS.redDeep;
    drawTracked(ctx, label, center, y + 8, 1, "center");
    dividerY = 334;
  }

  drawLine(ctx, left, right, dividerY, COLORS.lineGold);
  drawDiamond(ctx, center, dividerY, 5, COLORS.gold);
  return dividerY + 34;
}

function paintSpecialPortrait(ctx, y, fortune, portraitImage) {
  const center = CARD_WIDTH / 2;
  const size = 172;
  const top = y + 6;
  const accent = fortune.accent || COLORS.gold;

  ctx.save();
  ctx.globalAlpha = .16;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(center, top + size / 2, size * .74, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(center, top + size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  if (portraitImage) {
    drawImageCover(ctx, portraitImage, center - size / 2, top, size);
  } else {
    ctx.fillStyle = accent;
    ctx.fillRect(center - size / 2, top, size, size);
    setFont(ctx, 64, 600, SERIF);
    ctx.fillStyle = "#fffdf8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(specialInitial(fortune), center, top + size / 2 + 2);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(255, 253, 248, .9)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(center, top + size / 2, size / 2 - 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(center, top + size / 2, size / 2 + 2, 0, Math.PI * 2);
  ctx.stroke();

  let cursor = top + size + 20;
  const name = fortune.displayName || fortune.talent;
  if (fortune.specialLabel && fortune.specialLabel !== name) {
    setFont(ctx, 13, 600, SANS);
    ctx.fillStyle = COLORS.goldDeep;
    drawTracked(ctx, fortune.specialLabel, center, cursor, 2, "center");
    cursor += 26;
  }

  if (name) {
    setFont(ctx, 34, 600, SERIF);
    ctx.fillStyle = COLORS.navy;
    ctx.textAlign = "center";
    ctx.fillText(name, center, cursor);
    ctx.textAlign = "left";
    cursor += 46;
  }

  if (fortune.catchphrase) {
    setFont(ctx, 18, 400, SERIF);
    ctx.fillStyle = COLORS.muted;
    const lines = wrapText(ctx, fortune.catchphrase, 760);
    drawLines(ctx, lines, center, cursor, 30, "center");
    cursor += lines.length * 30;
  }

  return cursor + 12;
}

function paintJewel(ctx, y, fortune, gemImage) {
  const center = CARD_WIDTH / 2;
  const artSize = 440;
  const artTop = y + 10;
  const stageY = artTop + artSize / 2;

  const glow = ctx.createRadialGradient(center, stageY, 20, center, stageY, 320);
  glow.addColorStop(0, "rgba(230, 194, 122, .26)");
  glow.addColorStop(0.58, "rgba(195, 155, 80, .1)");
  glow.addColorStop(1, "rgba(195, 155, 80, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(center, stageY, 320, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(195, 155, 80, .28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(center, stageY, 228, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(195, 155, 80, .12)";
  ctx.beginPath();
  ctx.arc(center, stageY, 214, 0, Math.PI * 2);
  ctx.stroke();

  if (gemImage) {
    ctx.drawImage(gemImage, center - artSize / 2, artTop, artSize, artSize);
  } else {
    ctx.strokeStyle = "rgba(195, 155, 80, .4)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(center, stageY, 120, 0, Math.PI * 2);
    ctx.stroke();
    setFont(ctx, 68, 600, SERIF);
    ctx.fillStyle = COLORS.goldDeep;
    ctx.textAlign = "center";
    ctx.fillText("宝", center, stageY - 34);
    ctx.textAlign = "left";
  }

  let cursor = artTop + artSize + 26;
  setFont(ctx, 13, 600, SANS);
  ctx.fillStyle = COLORS.goldDeep;
  drawTracked(ctx, "TALENT GEM", center, cursor, 6, "center");
  cursor += 24;

  setFont(ctx, 40, 600, SERIF);
  ctx.fillStyle = COLORS.navy;
  ctx.textAlign = "center";
  ctx.fillText(fortune.gemstone.talent, center, cursor);
  cursor += 54;

  setFont(ctx, 27, 600, SERIF);
  ctx.fillStyle = COLORS.redDeep;
  ctx.fillText(fortune.gemstone.name, center, cursor);
  cursor += 44;

  setFont(ctx, 16, 400, SANS);
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(`着想元：${fortune.gemstone.mineral}`, center, cursor);
  ctx.textAlign = "left";

  return cursor + 52;
}

function paintVerdict(ctx, y, fortune) {
  const center = CARD_WIDTH / 2;

  setFont(ctx, 14, 600, SANS);
  ctx.fillStyle = COLORS.goldDeep;
  drawTracked(ctx, "運 勢", center, y, 7, "center");

  const isLong = !RANK_COLORS[fortune.rank];
  const maxRankWidth = isLong ? 820 : 760;
  let fontSize = isLong ? 66 : 150;
  let tracking = isLong ? 6 : 12;

  setFont(ctx, fontSize, 700, SERIF);
  let rankWidth = measureTracked(ctx, fortune.rank, tracking);
  if (rankWidth > maxRankWidth) {
    fontSize = Math.max(44, Math.floor(fontSize * maxRankWidth / rankWidth));
    tracking = Math.max(2, Math.round(tracking * fontSize / (isLong ? 66 : 150)));
    setFont(ctx, fontSize, 700, SERIF);
    rankWidth = measureTracked(ctx, fortune.rank, tracking);
  }

  const lineHeight = Math.round(fontSize * (isLong ? 1.4 : 1.19));
  const rankTop = y + 34;

  ctx.fillStyle = RANK_COLORS[fortune.rank] || COLORS.navy;
  drawTracked(ctx, fortune.rank, center, rankTop, tracking, "center");

  const diamondY = rankTop + Math.round(lineHeight * 0.52);
  drawDiamond(ctx, center - rankWidth / 2 - 44, diamondY, 7, COLORS.gold);
  drawDiamond(ctx, center + rankWidth / 2 + 44, diamondY, 7, COLORS.gold);

  setFont(ctx, 26, 400, SERIF);
  ctx.fillStyle = COLORS.ink;
  const messageLines = wrapText(ctx, fortune.message, 840);
  const messageTop = rankTop + lineHeight + 18;
  drawLines(ctx, messageLines, center, messageTop, 46, "center");

  return messageTop + messageLines.length * 46 + 8;
}

function paintLove(ctx, y, fortune) {
  if (!fortune.love) return y;

  const left = CARD_PADDING;
  const width = CARD_CONTENT_WIDTH;
  const innerPadding = 28;

  setFont(ctx, 17, 600, SANS);
  const title = fortune.love.title || "恋のひとこと";

  setFont(ctx, 24, 400, SERIF);
  const lines = wrapText(ctx, fortune.love.value, width - innerPadding * 2);
  const height = 22 + 22 + 12 + lines.length * 40 + 22;
  const top = y + 26;

  const box = ctx.createLinearGradient(0, top, 0, top + height);
  box.addColorStop(0, "#fdf4f0");
  box.addColorStop(1, "#fbe9e3");
  roundRectPath(ctx, left, top, width, height, 6);
  ctx.fillStyle = box;
  ctx.fill();
  ctx.strokeStyle = "rgba(180, 75, 71, .26)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = COLORS.red;
  roundRectPath(ctx, left, top, 5, height, 2.5);
  ctx.fill();

  setFont(ctx, 17, 600, SANS);
  ctx.fillStyle = COLORS.redDeep;
  ctx.textAlign = "left";
  ctx.fillText(title, left + innerPadding, top + 22);

  setFont(ctx, 24, 400, SERIF);
  ctx.fillStyle = "#5f3434";
  drawLines(ctx, lines, left + innerPadding, top + 56, 40, "left");

  return top + height + 12;
}

function paintFields(ctx, y, fields) {
  const left = CARD_PADDING;
  const right = CARD_WIDTH - CARD_PADDING;
  const center = CARD_WIDTH / 2;
  const entries = Object.entries(fields || {});
  if (!entries.length) return y;

  drawLine(ctx, left, right, y + 20, COLORS.lineGold);
  drawDiamond(ctx, center, y + 20, 4.5, COLORS.gold);

  const gap = 56;
  const columnWidth = (CARD_CONTENT_WIDTH - gap) / 2;
  const rightX = left + columnWidth + gap;
  const rows = Math.ceil(entries.length / 2);
  let cursor = y + 42;

  for (let row = 0; row < rows; row += 1) {
    const leftEntry = entries[row];
    const rightEntry = entries[row + rows];

    setFont(ctx, 17, 600, SANS);
    const leftLabelLines = wrapText(ctx, leftEntry[0], columnWidth);
    const rightLabelLines = rightEntry ? wrapText(ctx, rightEntry[0], columnWidth) : [];
    const labelHeight = Math.max(leftLabelLines.length, rightLabelLines.length) * 24;

    setFont(ctx, 24, 400, SANS);
    const leftValueLines = wrapText(ctx, leftEntry[1], columnWidth);
    const rightValueLines = rightEntry ? wrapText(ctx, rightEntry[1], columnWidth) : [];
    const valueHeight = Math.max(leftValueLines.length, rightValueLines.length) * 41;
    const rowHeight = labelHeight + 8 + valueHeight + 20;

    setFont(ctx, 17, 600, SANS);
    ctx.fillStyle = COLORS.goldDeep;
    drawLines(ctx, leftLabelLines, left, cursor, 24, "left");
    if (rightEntry) drawLines(ctx, rightLabelLines, rightX, cursor, 24, "left");

    const valueTop = cursor + labelHeight + 8;
    setFont(ctx, 24, 400, SANS);
    ctx.fillStyle = COLORS.ink;
    drawLines(ctx, leftValueLines, left, valueTop, 41, "left");
    if (rightEntry) drawLines(ctx, rightValueLines, rightX, valueTop, 41, "left");

    if (row < rows - 1) {
      ctx.save();
      ctx.setLineDash([2, 8]);
      drawLine(ctx, left, right, cursor + rowHeight - 9, "rgba(31, 48, 73, .16)");
      ctx.restore();
    }

    cursor += rowHeight;
  }

  return cursor + 4;
}

function paintGemNote(ctx, y) {
  const center = CARD_WIDTH / 2;
  setFont(ctx, 17, 400, SANS);
  ctx.fillStyle = COLORS.muted;
  const lines = wrapText(ctx, "✦ 宝石の画像を写真フォルダに保存しておくと、良いことがあるかも。", 860);
  drawLines(ctx, lines, center, y + 12, 28, "center");
  return y + 12 + lines.length * 28 + 6;
}

function drawSeal(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  ctx.rotate(-4 * Math.PI / 180);

  roundRectPath(ctx, -size / 2, -size / 2, size, size, size * 0.08);
  ctx.fillStyle = "#a8423e";
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 250, 240, .55)";
  ctx.lineWidth = 1.4;
  roundRectPath(ctx, -size / 2 + 6, -size / 2 + 6, size - 12, size - 12, size * 0.05);
  ctx.stroke();

  setFont(ctx, Math.round(size * 0.32), 600, SERIF);
  ctx.fillStyle = "#fffaf0";
  ctx.textAlign = "center";
  ctx.fillText("ミリ", 0, -size * 0.2);
  ctx.fillText("神社", 0, size * 0.16);
  ctx.textAlign = "left";
  ctx.restore();
}

function paintFooter(ctx, y, { dateKey } = {}) {
  const left = CARD_PADDING;
  const right = CARD_WIDTH - CARD_PADDING;
  const top = y + 28;

  drawLine(ctx, left, right, y + 14, COLORS.lineGold);

  drawSeal(ctx, left, top, 74);

  setFont(ctx, 26, 600, SERIF);
  ctx.fillStyle = COLORS.navy;
  ctx.textAlign = "left";
  ctx.fillText("ミリ神社", left + 94, top + 4);

  setFont(ctx, 13, 400, SANS);
  ctx.fillStyle = COLORS.muted;
  ctx.fillText("ORBISTA Brand New Years 2027", left + 94, top + 42);

  setFont(ctx, 15, 400, SANS);
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = "right";
  ctx.fillText(`${dateKey ? formatDateKeyLabel(dateKey) : formatJapanDate()} のミリみくじ`, right, top + 8);
  ctx.fillText("milli-orbis-portal.pages.dev", right, top + 40);
  ctx.textAlign = "left";

  return top + 74 + 30;
}

function paintBrandLogo(ctx, y, logoImage) {
  if (!logoImage) return y;

  const width = 220;
  const height = width * (logoImage.naturalHeight / logoImage.naturalWidth);
  ctx.drawImage(logoImage, (CARD_WIDTH - width) / 2, y, width, height);
  return y + height;
}

function formatDateKeyLabel(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  if (!year || !month || !day) return formatJapanDate();
  return `${year}年${month}月${day}日`;
}

/* ------------------------------------------------------------------ */
/*  Full fortune card                                                  */
/* ------------------------------------------------------------------ */

export async function createFortuneCard(fortune, { gemSvg = null, preview = false } = {}) {
  if (!fortune) throw new Error("ミリみくじ結果がありません。");
  if (document.fonts?.ready) await document.fonts.ready;

  const dateKey = getJapanDateKey();
  const special = fortune.category && fortune.category !== "standard";
  const [gemImage, brandLogo, portrait] = await Promise.all([
    fortune.type === "jewel"
      ? rasterizeGem(gemSvg).catch((error) => {
        console.warn("宝石画像を書き出せませんでした。", error);
        return null;
      })
      : null,
    loadBrandLogo().catch((error) => {
      console.warn("Brand New Yearsロゴを読み込めませんでした。", error);
      return null;
    }),
    special ? loadPortrait(fortune) : null
  ]);

  const { canvas, ctx } = createCardCanvas(CARD_WIDTH, 4096);
  let cursor = paintHeader(ctx, fortune, { dateKey, preview });
  if (special) {
    cursor = paintSpecialPortrait(ctx, cursor, fortune, portrait);
  }
  if (fortune.type === "jewel" && fortune.gemstone) {
    cursor = paintJewel(ctx, cursor, fortune, gemImage);
  }
  cursor = paintVerdict(ctx, cursor, fortune);
  if (fortune.type === "love") cursor = paintLove(ctx, cursor, fortune);
  cursor = paintFields(ctx, cursor, fortune.fields);
  if (fortune.type === "jewel") cursor = paintGemNote(ctx, cursor);
  cursor = paintFooter(ctx, cursor, { dateKey });
  cursor = paintBrandLogo(ctx, cursor + 10, brandLogo);

  const height = Math.ceil(cursor + 48);
  if (height > canvas.height) {
    throw new Error("ミリみくじ画像が想定より大きくなりました。");
  }

  return canvasToBlob(finishCard(canvas, height));
}

/* ------------------------------------------------------------------ */
/*  Gem keepsake card                                                  */
/* ------------------------------------------------------------------ */

export async function createGemCard(gemstone, { gemSvg = null, dateKey = getJapanDateKey() } = {}) {
  if (!gemstone) throw new Error("宝石データがありません。");
  if (document.fonts?.ready) await document.fonts.ready;

  const [gemImage, brandLogo] = await Promise.all([
    rasterizeGem(gemSvg),
    loadBrandLogo().catch((error) => {
      console.warn("Brand New Yearsロゴを読み込めませんでした。", error);
      return null;
    })
  ]);
  if (!gemImage) throw new Error("宝石画像を書き出せませんでした。");

  const width = 1080;
  const height = 1080;
  const center = width / 2;
  const { canvas, ctx } = createCardCanvas(width, height);

  setFont(ctx, 13, 600, SANS);
  ctx.fillStyle = COLORS.goldDeep;
  drawTracked(ctx, "MILLI SHRINE", CARD_PADDING, 76, 3.2, "left");

  setFont(ctx, 14, 400, SANS);
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = "right";
  ctx.fillText(dateKey.replaceAll("-", "."), width - CARD_PADDING, 76);
  ctx.textAlign = "left";

  const artSize = 540;
  const artTop = 92;
  const stageY = artTop + artSize / 2;

  const glow = ctx.createRadialGradient(center, stageY, 30, center, stageY, 300);
  glow.addColorStop(0, "rgba(230, 194, 122, .3)");
  glow.addColorStop(0.62, "rgba(195, 155, 80, .1)");
  glow.addColorStop(1, "rgba(195, 155, 80, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(center, stageY, 300, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(195, 155, 80, .3)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(center, stageY, 280, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(195, 155, 80, .13)";
  ctx.beginPath();
  ctx.arc(center, stageY, 266, 0, Math.PI * 2);
  ctx.stroke();

  ctx.drawImage(gemImage, center - artSize / 2, artTop, artSize, artSize);

  setFont(ctx, 13, 600, SANS);
  ctx.fillStyle = COLORS.goldDeep;
  drawTracked(ctx, "TALENT GEM", center, 662, 6, "center");

  setFont(ctx, 46, 600, SERIF);
  ctx.fillStyle = COLORS.navy;
  ctx.textAlign = "center";
  ctx.fillText(gemstone.talent, center, 690);

  setFont(ctx, 30, 600, SERIF);
  ctx.fillStyle = COLORS.redDeep;
  ctx.fillText(gemstone.name, center, 744);

  setFont(ctx, 16, 400, SANS);
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(`着想元：${gemstone.mineral}`, center, 784);
  ctx.textAlign = "left";

  drawLine(ctx, CARD_PADDING, width - CARD_PADDING, 820, COLORS.lineGold);
  drawDiamond(ctx, center, 820, 4.5, COLORS.gold);

  const footerTop = 840;
  drawSeal(ctx, CARD_PADDING, footerTop, 60);

  setFont(ctx, 24, 600, SERIF);
  ctx.fillStyle = COLORS.navy;
  ctx.fillText("ミリ神社", CARD_PADDING + 78, footerTop + 2);

  setFont(ctx, 12, 400, SANS);
  ctx.fillStyle = COLORS.muted;
  ctx.fillText("ORBISTA Brand New Years 2027", CARD_PADDING + 78, footerTop + 36);

  setFont(ctx, 14, 400, SANS);
  ctx.textAlign = "right";
  ctx.fillText(`${formatDateKeyLabel(dateKey)} の宝石みくじ`, width - CARD_PADDING, footerTop + 8);
  ctx.fillText("milli-orbis-portal.pages.dev", width - CARD_PADDING, footerTop + 36);
  ctx.textAlign = "left";

  paintBrandLogo(ctx, 918, brandLogo);

  return canvasToBlob(finishCard(canvas, height));
}

/* ------------------------------------------------------------------ */
/*  X share                                                            */
/* ------------------------------------------------------------------ */

function truncateText(value, max) {
  const chars = [...String(value ?? "")];
  return chars.length > max ? `${chars.slice(0, max).join("")}…` : chars.join("");
}

function buildXShareLines(fortune, { preview = false } = {}) {
  if (!fortune) throw new Error("ミリみくじ結果がありません。");

  const special = fortune.category && fortune.category !== "standard";
  const lines = [];
  if (fortune.type === "jewel" && fortune.gemstone) {
    lines.push(`ミリ神社の宝石みくじで「${fortune.rank}」を引きました💎✨`);
    lines.push(`今日のタレント宝石は「${fortune.gemstone.name}」（${fortune.gemstone.talent}）！`);
    lines.push("きらきら運気が届きますように💫");
  } else if (fortune.type === "love") {
    lines.push(`ミリ神社の恋みくじで「${fortune.rank}」を引きました💗`);
    if (special && fortune.displayName) {
      lines.push(`${fortune.displayName}の特別運勢！`);
    }
    if (fortune.love?.value) {
      lines.push(`恋のひとこと：${truncateText(fortune.love.value, 44)}`);
    }
    lines.push("よいご縁がありますように🌷");
  } else if (special) {
    lines.push(`ミリ神社のミリみくじで、特別運勢「${fortune.rank}」を引きました🎋✨`);
    if (fortune.displayName) {
      lines.push(`${fortune.displayName}の特別運勢！`);
    }
    if (fortune.catchphrase) {
      lines.push(`「${fortune.catchphrase}」`);
    }
    lines.push("今日もよい一日になりますように🍀");
  } else {
    lines.push(`ミリ神社のミリみくじで「${fortune.rank}」を引きました🎋✨`);
    lines.push("今日の運勢、なんだかいい予感。");
  }

  if (preview) lines.push("（プレビュー）");
  lines.push("");
  lines.push("#ミリ神社 #ミリみくじ #おみくじ #ORBISTA #BrandNewYears2027");
  return lines;
}

export function createXShareText(fortune, options = {}) {
  return buildXShareLines(fortune, options).join("\n");
}

export function createXShareSheetText(fortune, options = {}) {
  return `${createXShareText(fortune, options)}\n${SITE_URL}`;
}

export function createXShareUrl(fortune, options = {}) {
  const params = new URLSearchParams({
    text: createXShareText(fortune, options),
    url: SITE_URL
  });
  return `https://x.com/intent/post?${params.toString()}`;
}

export function openXShare(fortune, options = {}) {
  const url = createXShareUrl(fortune, options);
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.append(link);
  link.click();
  link.remove();
  return url;
}

/* ------------------------------------------------------------------ */
/*  Save / share                                                       */
/* ------------------------------------------------------------------ */

export function isIOSDevice() {
  const userAgent = navigator.userAgent || "";
  if (/iPad|iPhone|iPod/.test(userAgent)) return true;
  return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
}

export function isAndroidDevice() {
  const userAgent = navigator.userAgent || "";
  return /Android/i.test(userAgent);
}

export function isMobileShareDevice() {
  return isIOSDevice() || isAndroidDevice();
}

export function supportsFileShare() {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function" || typeof File !== "function") {
    return false;
  }
  if (typeof navigator.canShare !== "function") return true;
  try {
    const probe = new File([new Uint8Array([137, 80, 78, 71])], "probe.png", { type: "image/png" });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

function safeName(value) {
  return String(value ?? "").replace(/[^a-z0-9-]+/gi, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

export function fortuneImageFilename(fortune, dateKey = getJapanDateKey()) {
  const gem = fortune?.type === "jewel" && fortune.gemstone ? `-${safeName(fortune.gemstone.id)}` : "";
  return `milli-mikuji-${dateKey}-${safeName(fortune?.type) || "result"}${gem}.png`;
}

export function gemImageFilename(gemstone) {
  return `milli-mikuji-gem-${safeName(gemstone?.id) || "talent"}.png`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function deliverImage(blob, filename, {
  title = "ミリ神社のミリみくじ",
  text = "ミリ神社のミリみくじ",
  preferShareSheet = false
} = {}) {
  if (typeof File !== "function") {
    downloadBlob(blob, filename);
    return "downloaded";
  }

  const file = new File([blob], filename, { type: "image/png" });
  let canShareFiles = false;
  if (typeof navigator.share === "function") {
    try {
      canShareFiles = typeof navigator.canShare !== "function"
        || navigator.canShare({ files: [file] });
    } catch {
      canShareFiles = false;
    }
  }

  if ((isIOSDevice() || preferShareSheet) && canShareFiles) {
    try {
      await navigator.share({ files: [file], title, text });
      return "shared";
    } catch (error) {
      if (error?.name === "AbortError") return "cancelled";
      if (error?.name === "NotAllowedError") return "blocked";
      console.warn("共有シートを開けませんでした。ダウンロードに切り替えます。", error);
    }
  }

  downloadBlob(blob, filename);
  return "downloaded";
}
