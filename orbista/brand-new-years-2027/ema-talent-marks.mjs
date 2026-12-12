/*
 * ミリ神社 絵馬 タレントマーク
 * data.js の fanMark（各タレントの既存SVGアイコン）を Canvas で描く。
 * fanMark が絵文字・未定義のタレントは、data.js の DECO_SVG と
 * images/talents/mayoi-ghost-shadow.svg で補う。
 */

export const EMA_TALENT_MARKS = Object.freeze({
  "konomi": "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\"><g fill=\"#5f97a4\"><circle cx=\"5.8\" cy=\"8.4\" r=\"2\"/><circle cx=\"11\" cy=\"6.2\" r=\"2.1\"/><circle cx=\"16.2\" cy=\"8.4\" r=\"2\"/><ellipse cx=\"12\" cy=\"15.2\" rx=\"4.6\" ry=\"3.6\"/><path d=\"M10 18.6h4l.9 2H9.1z\"/></g></svg>",
  "nono": "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\"><g fill=\"none\" stroke=\"#6d609d\" stroke-width=\"2.3\" stroke-linecap=\"round\"><path d=\"M5.5 12.6a6.5 6.5 0 0 1 13 0\"/></g><g fill=\"#6d609d\"><rect x=\"3.6\" y=\"11.9\" width=\"4\" height=\"6\" rx=\"2\"/><rect x=\"16.4\" y=\"11.9\" width=\"4\" height=\"6\" rx=\"2\"/><rect x=\"6.3\" y=\"14.4\" width=\"11.4\" height=\"2.6\" rx=\"1.3\"/></g></svg>",
  "akubi": "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\"><g fill=\"#5c1125\"><path d=\"M12 4.2c-2.3 2.3-5.2 5.1-7 6.7-1 .9-.7 2.7.7 3.1.7.2 1.4 0 2-.5-.1 2-1 3.6-2.6 4.8l.7 1.2h12.4l.7-1.2c-1.6-1.2-2.5-2.8-2.6-4.8.6.5 1.3.7 2 .5 1.4-.4 1.7-2.2.7-3.1-1.8-1.6-4.7-4.4-7-6.7z\"/><path d=\"M8 2.4c-.4-1-1.9-.7-1.8.4l.2 3.1c1-.3 1.5-1.5 1.6-3.5z\"/><path d=\"M16 2.4c.4-1 1.9-.7 1.8.4l-.2 3.1c-1-.3-1.5-1.5-1.6-3.5z\"/></g></svg>",
  "koma": "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\"><g fill=\"#d09559\"><path d=\"M2.2 13.2l19.6-.2L20.3 11H3.7z\"/><rect x=\"3.4\" y=\"10.6\" width=\"17.2\" height=\"1.6\" rx=\".5\"/><rect x=\"4.6\" y=\"4.6\" width=\"14.8\" height=\"2.1\" rx=\".6\"/><rect x=\"6.8\" y=\"12.4\" width=\"1.7\" height=\"6.4\" rx=\".4\"/><rect x=\"15.5\" y=\"12.4\" width=\"1.7\" height=\"6.4\" rx=\".4\"/><rect x=\"6.7\" y=\"18.4\" width=\"10.6\" height=\"1.1\" rx=\".3\"/></g></svg>",
  "raco": "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\"><g fill=\"#cba60b\"><ellipse cx=\"12\" cy=\"14.4\" rx=\"6\" ry=\"5.2\"/><circle cx=\"8\" cy=\"10.6\" r=\"1.7\"/><circle cx=\"16\" cy=\"10.6\" r=\"1.7\"/><path d=\"M10.8 13.2h2.4l-.5 1.9h-1.4z\" fill=\"#fdf3cf\"/></g><g fill=\"none\" stroke=\"#cba60b\" stroke-width=\"1.1\" stroke-linecap=\"round\"><path d=\"M4.6 15.2h3M16.4 15.2h3M4.8 12l2.9.7M19.2 12l-2.9.7\"/></g></svg>",
  "yura": "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\"><g fill=\"#7f96bf\"><path d=\"M14.9 3.1a8.5 8.5 0 1 0 6.6 9.2 6.9 6.9 0 0 1-6.6-9.2z\"/><circle cx=\"5.2\" cy=\"17.8\" r=\"1.8\"/><circle cx=\"9.4\" cy=\"21.2\" r=\"1.1\"/><circle cx=\"19.8\" cy=\"15.8\" r=\"1.4\"/></g></svg>",
  "nuhu": "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\"><g fill=\"#c6989a\"><rect x=\"10.4\" y=\"14.4\" width=\"3.2\" height=\"6.2\" rx=\"1\"/><path d=\"M10.4 18.4L12 21.6l1.6-3.2z\"/></g><g fill=\"none\" stroke=\"#c6989a\" stroke-width=\"1.8\" stroke-linecap=\"round\"><path d=\"M6.2 13.2a5.8 5.8 0 0 1 11.6 0\"/><path d=\"M3.8 13.2a8.2 8.2 0 0 1 16.4 0\"/></g></svg>",
  "tsukuri": "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\"><g fill=\"#a8a6ab\"><path d=\"M7.2 17.6a4.2 4.2 0 0 1-.8-8.3 5.4 5.4 0 0 1 10.4.4c1.5.3 2.5 1.6 2.5 3.2 0 1.9-1.4 3.4-3.3 3.5-.9 1.2-2.4 1.9-4 1.9-1.2 0-2.4-.3-3.3-1z\"/><path d=\"M17.2 14.8l-3.6-3.6 1.2-1.1a3.2 3.2 0 0 0-3.7-4.7c.5 1 .4 2-.4 2.9l-5.2 5.2a1.1 1.1 0 0 0 1.5 1.5l3.4-3.4 3.6 3.6a1.1 1.1 0 0 0 1.5-1.5z\"/></g></svg>",
  "liz": "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\"><g fill=\"none\" stroke=\"#617a7a\" stroke-width=\"1.9\" stroke-linecap=\"round\"><path d=\"M3.4 12.6a8.6 8.6 0 0 1 17.2 0z\"/><path d=\"M12 12.8v6.2a2 2 0 0 0 4 0\"/><path d=\"M12 3.6v1.4\"/></g></svg>",
  "rei": "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\"><g fill=\"#7e97b1\"><circle cx=\"8.4\" cy=\"12\" r=\"4.1\"/><circle cx=\"15.6\" cy=\"12\" r=\"4.1\"/><rect x=\"9.2\" y=\"10.4\" width=\"5.6\" height=\"3.2\" rx=\"1.6\"/></g><g fill=\"none\" stroke=\"#7e97b1\" stroke-width=\"1.7\" stroke-linecap=\"round\"><path d=\"M4.3 11.4l-.6-1.7a2.6 2.6 0 0 1 2.7-3.3\"/><path d=\"M19.7 11.4l.6-1.7a2.6 2.6 0 0 0-2.7-3.3\"/></g><g fill=\"#fff\" opacity=\".8\"><circle cx=\"6.7\" cy=\"10.4\" r=\"1.1\"/><circle cx=\"13.9\" cy=\"10.6\" r=\"1.1\"/></g></svg>",
  "mahoro": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M50,90 C30,72 14,58 14,40 C14,26 24,16 36,16 C42,16 47,19 50,25 C53,19 58,16 64,16 C76,16 86,26 86,40 C86,58 70,72 50,90 Z\"/><g fill=\"#6fbf73\"><path d=\"M50,33 C45,25 37,20 28,21 C37,25 43,30 47,36 C45,27 41,20 37,13 C41,20 47,27 50,33 Z\"/><path d=\"M50,33 C55,25 63,20 72,21 C63,25 57,30 53,36 C55,27 59,20 63,13 C59,20 53,27 50,33 Z\"/><path d=\"M46,28 C46,20 48,13 50,8 C52,13 54,20 54,28 C51,32 49,32 46,28 Z\"/></g><g fill=\"#ffe14d\"><ellipse cx=\"30\" cy=\"44\" rx=\"2.6\" ry=\"3.6\"/><ellipse cx=\"50\" cy=\"38\" rx=\"2.6\" ry=\"3.6\"/><ellipse cx=\"70\" cy=\"44\" rx=\"2.6\" ry=\"3.6\"/><ellipse cx=\"38\" cy=\"58\" rx=\"2.6\" ry=\"3.6\"/><ellipse cx=\"62\" cy=\"58\" rx=\"2.6\" ry=\"3.6\"/><ellipse cx=\"50\" cy=\"72\" rx=\"2.6\" ry=\"3.6\"/><ellipse cx=\"30\" cy=\"62\" rx=\"2.2\" ry=\"3\"/><ellipse cx=\"70\" cy=\"62\" rx=\"2.2\" ry=\"3\"/></g></svg>",
  "aoi": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><g fill=\"currentColor\"><ellipse cx=\"48\" cy=\"54\" rx=\"25\" ry=\"19\"/><circle cx=\"76\" cy=\"48\" r=\"9\"/><path d=\"M26,50 L10,40 L17,55 L9,62 L25,61 Z\"/><path d=\"M30,66 L22,80 L35,72 Z\"/><path d=\"M60,66 L56,82 L69,71 Z\"/><path d=\"M22,44 L10,42 L19,52 Z\"/></g><g stroke=\"#fff\" stroke-width=\"3\" fill=\"none\" opacity=\"0.9\" stroke-linecap=\"round\"><path d=\"M37,46 L43,62\"/><path d=\"M49,42 L49,64\"/><path d=\"M61,46 L55,62\"/></g><circle cx=\"78\" cy=\"46\" r=\"1.8\" fill=\"#fff\"/></svg>",
  "mayoi": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 140\">\n  <path fill=\"#89516d\" fill-rule=\"evenodd\" d=\"M60 7C31 7 11 28 11 57v61c0 7 5 10 11 6l12-9 13 10 13-10 13 10 13-10 12 9c6 4 11 1 11-6V57C109 28 89 7 60 7Zm-14 50a5 8 0 1 0 0 16 5 8 0 0 0 0-16Zm28 0a5 8 0 1 0 0 16 5 8 0 0 0 0-16Z\"/>\n</svg>",
  "milchan": "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\"><g fill=\"#74a5ae\"><ellipse cx=\"12\" cy=\"14.6\" rx=\"6.4\" ry=\"5.2\"/><circle cx=\"8.4\" cy=\"10.8\" r=\"1.6\"/><circle cx=\"15.6\" cy=\"10.8\" r=\"1.6\"/><path d=\"M10.8 13.6h2.4l-.5 1.8h-1.4z\" fill=\"#e6f4f7\"/></g><g fill=\"none\" stroke=\"#74a5ae\" stroke-width=\"1.1\" stroke-linecap=\"round\"><path d=\"M5 16.2h3M16 16.2h3\"/></g></svg>"
});

export const EMA_TALENT_DECOS = Object.freeze({
  "konomi": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><g fill=\"currentColor\"><ellipse cx=\"50\" cy=\"66\" rx=\"24\" ry=\"20\"/><ellipse cx=\"14\" cy=\"30\" rx=\"12\" ry=\"15\"/><ellipse cx=\"36\" cy=\"18\" rx=\"12\" ry=\"15\"/><ellipse cx=\"64\" cy=\"18\" rx=\"12\" ry=\"15\"/><ellipse cx=\"86\" cy=\"30\" rx=\"12\" ry=\"15\"/></g></svg>",
  "nono": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M37,79 L37,20 L83,8 L83,60\"/><circle cx=\"23\" cy=\"80\" r=\"12\"/><circle cx=\"70\" cy=\"70\" r=\"12\"/></g></svg>",
  "akubi": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M48,6 C28,24 16,36 16,52 C16,63 24,70 34,70 C40,70 45,67 48,63 L48,72 L36,72 L30,88 L70,88 L64,72 L52,72 L52,63 C55,67 60,70 66,70 C76,70 84,63 84,52 C84,36 72,24 52,6 Z\"/></svg>",
  "koma": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M50,6 L88,28 L88,72 L50,94 L12,72 L12,28 Z\"/></svg>",
  "raco": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><g><path fill=\"currentColor\" d=\"M14,52 A36,36 0 0 1 86,52 Z\"/><path d=\"M50,54 L20,54 M50,54 L28,46 M50,54 L50,44 M50,54 L72,46 M50,54 L80,54\" stroke=\"#fff\" stroke-width=\"5\" stroke-linecap=\"round\"/></g></svg>",
  "yura": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"7\" stroke-linecap=\"round\"><circle cx=\"50\" cy=\"50\" r=\"28\"/><path d=\"M36,36 C40,30 46,27 52,26\"/></g></svg>",
  "nuhu": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><g><circle cx=\"50\" cy=\"52\" r=\"32\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"7\"/><circle cx=\"26\" cy=\"34\" r=\"7\" fill=\"currentColor\"/><circle cx=\"68\" cy=\"28\" r=\"7\" fill=\"currentColor\"/><circle cx=\"80\" cy=\"54\" r=\"7\" fill=\"currentColor\"/><circle cx=\"60\" cy=\"76\" r=\"7\" fill=\"currentColor\"/><circle cx=\"50\" cy=\"58\" r=\"8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"7\"/></g></svg>",
  "tsukuri": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M70,66 A16,16 0 0 0 68,34 A22,22 0 0 0 26,30 A15,15 0 0 0 28,66 Z\"/></svg>",
  "liz": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M50,6 C60,20 74,28 74,46 C74,61 63,72 50,72 C37,72 26,61 26,46 C26,28 40,20 50,6 Z\"/></svg>",
  "rei": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"7\"><circle cx=\"50\" cy=\"50\" r=\"34\"/><circle cx=\"50\" cy=\"50\" r=\"7\"/></g></svg>",
  "mahoro": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M50,90 C30,72 14,58 14,40 C14,26 24,16 36,16 C42,16 47,19 50,25 C53,19 58,16 64,16 C76,16 86,26 86,40 C86,58 70,72 50,90 Z\"/><g fill=\"#6fbf73\"><path d=\"M50,33 C45,25 37,20 28,21 C37,25 43,30 47,36 C45,27 41,20 37,13 C41,20 47,27 50,33 Z\"/><path d=\"M50,33 C55,25 63,20 72,21 C63,25 57,30 53,36 C55,27 59,20 63,13 C59,20 53,27 50,33 Z\"/><path d=\"M46,28 C46,20 48,13 50,8 C52,13 54,20 54,28 C51,32 49,32 46,28 Z\"/></g><g fill=\"#ffe14d\"><ellipse cx=\"30\" cy=\"44\" rx=\"2.6\" ry=\"3.6\"/><ellipse cx=\"50\" cy=\"38\" rx=\"2.6\" ry=\"3.6\"/><ellipse cx=\"70\" cy=\"44\" rx=\"2.6\" ry=\"3.6\"/><ellipse cx=\"38\" cy=\"58\" rx=\"2.6\" ry=\"3.6\"/><ellipse cx=\"62\" cy=\"58\" rx=\"2.6\" ry=\"3.6\"/><ellipse cx=\"50\" cy=\"72\" rx=\"2.6\" ry=\"3.6\"/><ellipse cx=\"30\" cy=\"62\" rx=\"2.2\" ry=\"3\"/><ellipse cx=\"70\" cy=\"62\" rx=\"2.2\" ry=\"3\"/></g></svg>",
  "aoi": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><g fill=\"currentColor\"><ellipse cx=\"48\" cy=\"54\" rx=\"25\" ry=\"19\"/><circle cx=\"76\" cy=\"48\" r=\"9\"/><path d=\"M26,50 L10,40 L17,55 L9,62 L25,61 Z\"/><path d=\"M30,66 L22,80 L35,72 Z\"/><path d=\"M60,66 L56,82 L69,71 Z\"/><path d=\"M22,44 L10,42 L19,52 Z\"/></g><g stroke=\"#fff\" stroke-width=\"3\" fill=\"none\" opacity=\"0.9\" stroke-linecap=\"round\"><path d=\"M37,46 L43,62\"/><path d=\"M49,42 L49,64\"/><path d=\"M61,46 L55,62\"/></g><circle cx=\"78\" cy=\"46\" r=\"1.8\" fill=\"#fff\"/></svg>",
  "mayoi": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 140\">\n  <path fill=\"#89516d\" fill-rule=\"evenodd\" d=\"M60 7C31 7 11 28 11 57v61c0 7 5 10 11 6l12-9 13 10 13-10 13 10 13-10 12 9c6 4 11 1 11-6V57C109 28 89 7 60 7Zm-14 50a5 8 0 1 0 0 16 5 8 0 0 0 0-16Zm28 0a5 8 0 1 0 0 16 5 8 0 0 0 0-16Z\"/>\n</svg>",
  "milchan": "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\"><g fill=\"#74a5ae\"><ellipse cx=\"12\" cy=\"14.6\" rx=\"6.4\" ry=\"5.2\"/><circle cx=\"8.4\" cy=\"10.8\" r=\"1.6\"/><circle cx=\"15.6\" cy=\"10.8\" r=\"1.6\"/><path d=\"M10.8 13.6h2.4l-.5 1.8h-1.4z\" fill=\"#e6f4f7\"/></g><g fill=\"none\" stroke=\"#74a5ae\" stroke-width=\"1.1\" stroke-linecap=\"round\"><path d=\"M5 16.2h3M16 16.2h3\"/></g></svg>"
});

export const EMA_MARK_NONE = "<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\"><g fill=\"#7e2f2c\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"2.4\" rx=\"1\"/><rect x=\"5\" y=\"9\" width=\"14\" height=\"1.8\" rx=\".9\"/><rect x=\"7\" y=\"11\" width=\"1.9\" height=\"8\" rx=\".5\"/><rect x=\"15.1\" y=\"11\" width=\"1.9\" height=\"8\" rx=\".5\"/><rect x=\"10.8\" y=\"11\" width=\"2.4\" height=\"4.2\" rx=\".4\"/></g></svg>";

const TAU = Math.PI * 2;
const SVG_CACHE = new Map();
const PRESENTATION = ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "fill-rule"];

function parseSvg(svgText) {
  const cached = SVG_CACHE.get(svgText);
  if (cached) return cached;
  const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
  const root = doc.documentElement;
  const raw = root.getAttribute("viewBox") || "0 0 24 24";
  const values = raw.trim().split(/[\s,]+/).map(Number);
  const box = values.length === 4 && values.every(Number.isFinite) ? values : [0, 0, 24, 24];
  const parsed = { root, box };
  SVG_CACHE.set(svgText, parsed);
  return parsed;
}

function shapePath(tag, node) {
  if (tag === "path") {
    const d = node.getAttribute("d");
    return d ? new Path2D(d) : null;
  }

  const path = new Path2D();
  if (tag === "circle") {
    const cx = Number(node.getAttribute("cx") || 0);
    const cy = Number(node.getAttribute("cy") || 0);
    const r = Number(node.getAttribute("r") || 0);
    path.arc(cx, cy, r, 0, TAU);
    return path;
  }
  if (tag === "ellipse") {
    const cx = Number(node.getAttribute("cx") || 0);
    const cy = Number(node.getAttribute("cy") || 0);
    const rx = Number(node.getAttribute("rx") || 0);
    const ry = Number(node.getAttribute("ry") || 0);
    path.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    return path;
  }
  if (tag === "rect") {
    const x = Number(node.getAttribute("x") || 0);
    const y = Number(node.getAttribute("y") || 0);
    const w = Number(node.getAttribute("width") || 0);
    const h = Number(node.getAttribute("height") || 0);
    let rx = node.hasAttribute("rx") ? Number(node.getAttribute("rx")) : Number.NaN;
    let ry = node.hasAttribute("ry") ? Number(node.getAttribute("ry")) : Number.NaN;
    if (!Number.isFinite(rx) && Number.isFinite(ry)) rx = ry;
    if (!Number.isFinite(ry) && Number.isFinite(rx)) ry = rx;
    rx = Math.min(Number.isFinite(rx) ? rx : 0, w / 2);
    ry = Math.min(Number.isFinite(ry) ? ry : 0, h / 2);
    if (!rx && !ry) {
      path.rect(x, y, w, h);
    } else {
      path.moveTo(x + rx, y);
      path.lineTo(x + w - rx, y);
      path.quadraticCurveTo(x + w, y, x + w, y + ry);
      path.lineTo(x + w, y + h - ry);
      path.quadraticCurveTo(x + w, y + h, x + w - rx, y + h);
      path.lineTo(x + rx, y + h);
      path.quadraticCurveTo(x, y + h, x, y + h - ry);
      path.lineTo(x, y + ry);
      path.quadraticCurveTo(x, y, x + rx, y);
      path.closePath();
    }
    return path;
  }
  return null;
}

function drawNode(ctx, node, inherited, options, alpha) {
  if (node.nodeType !== 1) return;
  const tag = node.tagName.toLowerCase();
  const next = { ...inherited };
  for (const name of PRESENTATION) {
    if (node.hasAttribute(name)) next[name] = node.getAttribute(name);
  }
  const ownOpacity = node.hasAttribute("opacity") ? Number(node.getAttribute("opacity")) : 1;
  const nextAlpha = alpha * (Number.isFinite(ownOpacity) ? ownOpacity : 1);

  if (tag === "svg" || tag === "g") {
    for (const child of node.children) drawNode(ctx, child, next, options, nextAlpha);
    return;
  }

  const path = shapePath(tag, node);
  if (!path) return;

  let fill = next.fill || "#000";
  let stroke = next.stroke || "none";
  if (options.override) {
    if (fill !== "none") fill = options.override;
    if (stroke !== "none") stroke = options.override;
  } else {
    if (fill === "currentColor") fill = options.color || "#000";
    if (stroke === "currentColor") stroke = options.color || "#000";
  }

  ctx.save();
  ctx.globalAlpha = ctx.globalAlpha * nextAlpha;
  if (fill !== "none") {
    ctx.fillStyle = fill;
    ctx.fill(path, next["fill-rule"] || "nonzero");
  }
  if (stroke !== "none") {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Number(next["stroke-width"] || 1);
    ctx.lineCap = next["stroke-linecap"] || "butt";
    ctx.lineJoin = next["stroke-linejoin"] || "miter";
    ctx.stroke(path);
  }
  ctx.restore();
}

function drawSvgMark(ctx, svgText, x, y, size, options = {}) {
  if (!svgText) return false;
  const { root, box } = parseSvg(svgText);
  const [vx, vy, vw, vh] = box;
  const scale = size / Math.max(vw, vh);
  ctx.save();
  ctx.translate(x - (vw * scale) / 2, y - (vh * scale) / 2);
  ctx.scale(scale, scale);
  ctx.translate(-vx, -vy);
  for (const child of root.children) drawNode(ctx, child, {}, options, options.alpha ?? 1);
  ctx.restore();
  return true;
}

export function drawTalentMark(ctx, talentId, x, y, size, options = {}) {
  return drawSvgMark(ctx, EMA_TALENT_MARKS[talentId], x, y, size, options);
}

export function drawTalentDeco(ctx, talentId, x, y, size, options = {}) {
  return drawSvgMark(ctx, EMA_TALENT_DECOS[talentId], x, y, size, options);
}
