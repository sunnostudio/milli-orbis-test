/*
 * ミリ神社 絵馬 画像保存・X共有
 * 依存なし。CanvasをPNGにして保存／共有する。
 */

const SITE_URL = "https://milli-orbis-portal.pages.dev/orbista/brand-new-years-2027/ema";
const HASHTAGS = "#ミリ神社 #絵馬 #ORBISTA #BrandNewYears2027";

export function isIOSDevice() {
  const userAgent = navigator.userAgent || "";
  if (/iPad|iPhone|iPod/.test(userAgent)) return true;
  return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
}

export function emaFilename(dateKey) {
  const safe = String(dateKey || "2027-01-01").replace(/[^0-9A-Za-z-]+/g, "-");
  return `milli-ema-${safe}.png`;
}

export function createEmaXText({ wish = "", nickname = "" } = {}) {
  const cleanWish = String(wish).replace(/\s+/g, " ").trim();
  const cleanName = String(nickname).replace(/\s+/g, " ").trim();
  const lines = ["ミリ神社で絵馬を奉納しました🎋"];

  if (cleanWish) lines.push(`「${cleanWish}」`);
  if (cleanName) lines.push(`— ${cleanName}`);
  lines.push("", HASHTAGS, SITE_URL);

  return lines.join("\n");
}

export function createEmaXUrl(options = {}) {
  return `https://x.com/intent/post?text=${encodeURIComponent(createEmaXText(options))}`;
}

export function openEmaX(options = {}) {
  const link = document.createElement("a");
  link.href = createEmaXUrl(options);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.append(link);
  link.click();
  link.remove();
}

export function canvasToPngBlob(canvas) {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob !== "function") {
      reject(new Error("このブラウザーは画像の書き出しに対応していません。"));
      return;
    }
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("画像を書き出せませんでした。"));
    }, "image/png");
  });
}

export function canvasToPngFile(canvas, filename) {
  if (typeof File !== "function") return null;

  const dataUrl = canvas.toDataURL("image/png");
  const comma = dataUrl.indexOf(",");
  if (comma < 0) throw new Error("画像を書き出せませんでした。");

  const binary = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new File([bytes], filename, { type: "image/png" });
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

function canShareFile(file) {
  if (typeof navigator.share !== "function") return false;
  if (typeof navigator.canShare !== "function") return true;
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export async function deliverEmaImage(blob, filename, {
  title = "ミリ神社の絵馬",
  text = "ミリ神社の絵馬"
} = {}) {
  if (isIOSDevice()) {
    if (typeof File !== "function") return "unsupported";
    const file = blob instanceof File ? blob : new File([blob], filename, { type: "image/png" });
    if (!canShareFile(file)) return "unsupported";

    try {
      await navigator.share({ files: [file], title, text });
      return "shared";
    } catch (error) {
      if (error?.name === "AbortError") return "cancelled";
      console.warn("共有シートを開けませんでした。", error);
      return "blocked";
    }
  }

  downloadBlob(blob, filename);
  return "downloaded";
}
