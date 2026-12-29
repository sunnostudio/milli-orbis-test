/*
 * みんなの絵馬 拡大ダイアログ
 * 絵馬ページとお正月本編ページで共用する。
 * 保存データから絵馬を再生成し、拡大表示・PNG保存を行う。
 */

import {
  formatEmaDate,
  loadEmaLogo,
  renderEma
} from "./ema-art.mjs";
import {
  canvasToPngBlob,
  deliverEmaImage,
  emaFilename
} from "./ema-share.mjs";

const EMA_FONT_LOADS = [
  '400 32px "Shippori Mincho"',
  '500 32px "Shippori Mincho"',
  '600 32px "Shippori Mincho"',
  '700 32px "Shippori Mincho"',
  '400 16px "Noto Sans JP"',
  '500 16px "Noto Sans JP"',
  '600 16px "Noto Sans JP"'
];
const EMA_FONT_STYLESHEET = "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600&family=Shippori+Mincho:wght@400;500;600;700&display=swap";
let fontStylesheetPromise = null;

function ensureEmaFontStylesheet() {
  if (document.querySelector('link[rel="stylesheet"][href*="Shippori+Mincho"]')) {
    return Promise.resolve();
  }
  if (!fontStylesheetPromise) {
    fontStylesheetPromise = new Promise((resolve) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = EMA_FONT_STYLESHEET;
      link.onload = () => resolve();
      link.onerror = () => resolve();
      document.head.append(link);
      window.setTimeout(resolve, 4000);
    });
  }
  return fontStylesheetPromise;
}

export async function loadEmaFonts(text = "") {
  if (!document.fonts || typeof document.fonts.load !== "function") {
    return;
  }

  await ensureEmaFontStylesheet();
  const sample = String(text || "ミリ神社奉納願い事ニックネーム0123456789BRAND NEW YEARS 2027");
  const loads = EMA_FONT_LOADS.map((font) => document.fonts.load(font, sample));
  const timeout = new Promise((resolve) => window.setTimeout(resolve, 4000));

  await Promise.race([
    Promise.allSettled(loads).then(() => document.fonts.ready),
    timeout
  ]).catch(() => {});
}

export function createEmaGalleryDialog({
  dialog,
  image,
  caption,
  status,
  saveButton,
  onError
} = {}) {
  if (!dialog || !image) {
    return {
      openEntry() {},
      close() {},
      release() {}
    };
  }

  const canvas = document.createElement("canvas");
  let view = null;
  let openToken = 0;
  let logo = null;

  function setDialogStatus(message = "") {
    if (status) status.textContent = message;
  }

  function release() {
    if (view?.url) URL.revokeObjectURL(view.url);
    view = null;
    openToken += 1;
    image.removeAttribute("src");
    delete image.dataset.url;
    if (caption) caption.textContent = "";
    if (saveButton) saveButton.disabled = true;
    setDialogStatus();
  }

  function close() {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }

  function saveImage() {
    if (!view?.blob || !saveButton) return;
    const current = view;
    saveButton.disabled = true;
    setDialogStatus("画像を準備しています…");

    deliverEmaImage(current.blob, current.filename, {
      title: "ミリ神社の絵馬",
      text: "ミリ神社の絵馬"
    }).then((result) => {
      if (result === "shared") {
        setDialogStatus("共有が完了しました。写真アプリへ保存できます。");
      } else if (result === "cancelled") {
        setDialogStatus("共有をキャンセルしました。");
      } else if (result === "unsupported") {
        setDialogStatus("このブラウザーでは共有シートを開けません。Safariでお試しください。");
      } else if (result === "downloaded") {
        setDialogStatus("画像をダウンロードしました。");
      } else {
        setDialogStatus("画像を保存できませんでした。もう一度お試しください。");
      }
    }).catch((error) => {
      console.error(error);
      setDialogStatus("画像を保存できませんでした。もう一度お試しください。");
    }).finally(() => {
      if (view === current && saveButton) saveButton.disabled = false;
    });
  }

  async function openEntry(entry) {
    if (!entry) return;

    const token = ++openToken;
    if (view?.url) URL.revokeObjectURL(view.url);
    view = null;
    if (saveButton) saveButton.disabled = true;
    setDialogStatus("絵馬を準備しています…");

    try {
      await loadEmaFonts(`${entry.wish}${entry.nickname}`);
      if (!logo) logo = await loadEmaLogo();
      if (token !== openToken) return;

      const dateLabel = formatEmaDate(new Date(entry.createdAt));
      renderEma(canvas, {
        wish: entry.wish,
        nickname: entry.nickname,
        talentId: entry.talentId,
        date: dateLabel,
        logo,
        blocked: false
      });
      const blob = await canvasToPngBlob(canvas);
      if (token !== openToken) return;

      const url = URL.createObjectURL(blob);
      const idText = `No. ${entry.id.slice(-6)}`;
      const namePart = entry.nickname ? `、ニックネーム「${entry.nickname}」` : "";
      image.src = url;
      image.dataset.url = url;
      image.alt = `願い事「${entry.wish}」${namePart}の絵馬`;
      if (caption) {
        caption.textContent = `${idText} — ${entry.nickname || "名無し"}`;
      }
      view = {
        entry,
        blob,
        url,
        filename: emaFilename(`${dateLabel}-${entry.id.slice(-6)}`)
      };
      if (saveButton) saveButton.disabled = false;
      setDialogStatus();

      if (typeof dialog.showModal === "function") {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    } catch (error) {
      if (token !== openToken) return;
      console.warn("みんなの絵馬を表示できませんでした。", error);
      setDialogStatus("絵馬を表示できませんでした。時間をおいて、もう一度お試しください。");
      if (typeof onError === "function") {
        onError("みんなの絵馬を表示できませんでした。時間をおいて、もう一度お試しください。");
      }
    }
  }

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });
  dialog.addEventListener("close", release);
  saveButton?.addEventListener("click", saveImage);

  return { openEntry, close, release };
}
