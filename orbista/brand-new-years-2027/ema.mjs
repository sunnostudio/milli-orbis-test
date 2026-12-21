/*
 * ミリ神社 絵馬 ページ
 */

import {
  EMA_TALENTS,
  formatEmaDate,
  getEmaTalent,
  loadEmaLogo,
  renderEma
} from "./ema-art.mjs";
import {
  EMA_MARK_NONE,
  EMA_TALENT_MARKS
} from "./ema-talent-marks.mjs";
import {
  canvasToPngBlob,
  canvasToPngFile,
  deliverEmaImage,
  emaFilename,
  isIOSDevice,
  openEmaX
} from "./ema-share.mjs";
import {
  clampChars,
  countChars,
  isEmaBlocked
} from "./ema-filter.mjs";
import { initEmaGallery } from "./ema-gallery.mjs";

const WISH_MAX = 40;
const NAME_MAX = 12;

const EMA_FONT_LOADS = [
  '400 32px "Shippori Mincho"',
  '500 32px "Shippori Mincho"',
  '600 32px "Shippori Mincho"',
  '700 32px "Shippori Mincho"',
  '400 16px "Noto Sans JP"',
  '500 16px "Noto Sans JP"',
  '600 16px "Noto Sans JP"'
];

const canvas = document.querySelector("#emaCanvas");
const form = document.querySelector("#emaForm");
const wishInput = document.querySelector("#emaWish");
const nameInput = document.querySelector("#emaName");
const wishCount = document.querySelector("#wishCount");
const nameCount = document.querySelector("#nameCount");
const talentGrid = document.querySelector("#talentGrid");
const errorBox = document.querySelector("#emaError");
const statusBox = document.querySelector("#emaStatus");
const saveButton = document.querySelector("#emaSave");
const xButton = document.querySelector("#emaX");
const actionsBar = document.querySelector(".ema-actions");
const actionsHintText = document.querySelector("#emaActionsHintText");
const zoomOpenButton = document.querySelector("#emaZoomOpen");
const zoomDialog = document.querySelector("#emaZoomDialog");
const zoomImage = document.querySelector("#emaZoomImage");
const galleryDialog = document.querySelector("#emaGalleryDialog");
const galleryDialogImage = document.querySelector("#emaGalleryDialogImage");
const galleryDialogCaption = document.querySelector("#emaGalleryDialogCaption");
const galleryDialogStatus = document.querySelector("#emaGalleryDialogStatus");
const galleryDialogSave = document.querySelector("#emaGalleryDialogSave");
const galleryCanvas = document.createElement("canvas");
const iosDevice = isIOSDevice();

const state = {
  wish: "",
  nickname: "",
  talentId: "",
  blocked: false,
  logo: null,
  date: formatEmaDate(),
  busy: false
};

let blobCache = { key: "", blob: null, promise: null };
let renderQueued = false;
let fontLoadTimer = 0;
let statusTimer = 0;
let galleryControls = null;
let galleryView = null;
let galleryOpenToken = 0;

function loadEmaFonts(text = "") {
  if (!document.fonts || typeof document.fonts.load !== "function") {
    return Promise.resolve();
  }

  const sample = String(text || "ミリ神社奉納願い事ニックネーム0123456789BRAND NEW YEARS 2027");
  const loads = EMA_FONT_LOADS.map((font) => document.fonts.load(font, sample));
  const timeout = new Promise((resolve) => window.setTimeout(resolve, 4000));

  return Promise.race([
    Promise.allSettled(loads).then(() => document.fonts.ready),
    timeout
  ]).catch(() => {});
}

function requestFontLoad(text) {
  window.clearTimeout(fontLoadTimer);
  fontLoadTimer = window.setTimeout(() => {
    loadEmaFonts(text);
  }, 220);
}

function dateKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

function currentKey() {
  return JSON.stringify({
    wish: state.wish,
    nickname: state.nickname,
    talentId: state.talentId,
    date: state.date,
    blocked: state.blocked
  });
}

function invalidateBlob() {
  blobCache = { key: "", blob: null, promise: null };
}

function ensureBlob() {
  const key = currentKey();
  if (blobCache.key === key && blobCache.blob) return Promise.resolve(blobCache.blob);
  if (blobCache.key === key && blobCache.promise) return blobCache.promise;

  blobCache = { key, blob: null, promise: null };
  blobCache.promise = canvasToPngBlob(canvas).then((blob) => {
    if (blobCache.key === key) blobCache.blob = blob;
    return blob;
  });
  return blobCache.promise;
}

function updateCounters() {
  wishCount.textContent = String(countChars(state.wish));
  nameCount.textContent = String(countChars(state.nickname));
}

function updateCanvasLabel() {
  const talent = getEmaTalent(state.talentId);
  const parts = [];
  parts.push(state.wish.trim() ? `願い事「${state.wish.trim()}」` : "願い事は未入力");
  if (state.nickname.trim()) parts.push(`ニックネーム「${state.nickname.trim()}」`);
  if (talent) parts.push(`飾り「${talent.name}」`);
  if (state.blocked) parts.push("入力内容の確認が必要");
  canvas.setAttribute("aria-label", `絵馬のプレビュー。${parts.join("、")}。`);
}

function updateActions() {
  const valid = Boolean(state.wish.trim()) && !state.blocked;
  saveButton.disabled = !valid || state.busy;
  xButton.disabled = !valid || state.busy;
  form.setAttribute("aria-busy", state.busy ? "true" : "false");
}

function clearError() {
  errorBox.hidden = true;
  errorBox.textContent = "";
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

function setStatus(message) {
  statusBox.textContent = message;
  window.clearTimeout(statusTimer);
  if (message) {
    statusTimer = window.setTimeout(() => {
      statusBox.textContent = "";
    }, 8000);
  }
}

function setGalleryDialogStatus(message = "") {
  if (galleryDialogStatus) galleryDialogStatus.textContent = message;
}

function releaseGalleryView() {
  if (galleryView?.url) URL.revokeObjectURL(galleryView.url);
  galleryView = null;
  galleryOpenToken += 1;
  if (galleryDialogImage) {
    galleryDialogImage.removeAttribute("src");
    delete galleryDialogImage.dataset.url;
  }
  if (galleryDialogCaption) galleryDialogCaption.textContent = "";
  if (galleryDialogSave) galleryDialogSave.disabled = true;
  setGalleryDialogStatus();
}

function closeGalleryDialog() {
  if (!galleryDialog) return;
  if (typeof galleryDialog.close === "function") {
    galleryDialog.close();
  } else {
    galleryDialog.removeAttribute("open");
  }
}

async function openGalleryEntry(entry) {
  if (!galleryDialog || !galleryDialogImage || !entry) return;

  const token = ++galleryOpenToken;
  if (galleryView?.url) URL.revokeObjectURL(galleryView.url);
  galleryView = null;
  if (galleryDialogSave) galleryDialogSave.disabled = true;
  setGalleryDialogStatus("絵馬を準備しています…");

  try {
    await loadEmaFonts(`${entry.wish}${entry.nickname}`);
    if (!state.logo) state.logo = await loadEmaLogo();
    if (token !== galleryOpenToken) return;

    const dateLabel = formatEmaDate(new Date(entry.createdAt));
    renderEma(galleryCanvas, {
      wish: entry.wish,
      nickname: entry.nickname,
      talentId: entry.talentId,
      date: dateLabel,
      logo: state.logo,
      blocked: false
    });
    const blob = await canvasToPngBlob(galleryCanvas);
    if (token !== galleryOpenToken) return;

    const url = URL.createObjectURL(blob);
    const idText = `No. ${entry.id.slice(-6)}`;
    const namePart = entry.nickname ? `、ニックネーム「${entry.nickname}」` : "";
    galleryDialogImage.src = url;
    galleryDialogImage.dataset.url = url;
    galleryDialogImage.alt = `願い事「${entry.wish}」${namePart}の絵馬`;
    if (galleryDialogCaption) {
      galleryDialogCaption.textContent = `${idText} — ${entry.nickname || "名無し"}`;
    }
    galleryView = {
      entry,
      blob,
      url,
      filename: emaFilename(`${dateLabel}-${entry.id.slice(-6)}`)
    };
    if (galleryDialogSave) galleryDialogSave.disabled = false;
    setGalleryDialogStatus();

    if (typeof galleryDialog.showModal === "function") {
      if (!galleryDialog.open) galleryDialog.showModal();
    } else {
      galleryDialog.setAttribute("open", "");
    }
  } catch (error) {
    if (token !== galleryOpenToken) return;
    console.warn("みんなの絵馬を表示できませんでした。", error);
    setStatus("みんなの絵馬を表示できませんでした。時間をおいて、もう一度お試しください。");
    setGalleryDialogStatus("絵馬を表示できませんでした。時間をおいて、もう一度お試しください。");
  }
}

function saveGalleryImage() {
  if (!galleryView?.blob) return;
  const view = galleryView;
  galleryDialogSave.disabled = true;
  setGalleryDialogStatus("画像を準備しています…");

  deliverEmaImage(view.blob, view.filename, {
    title: "ミリ神社の絵馬",
    text: "ミリ神社の絵馬"
  }).then((result) => {
    if (result === "shared") {
      setGalleryDialogStatus("共有が完了しました。写真アプリへ保存できます。");
    } else if (result === "cancelled") {
      setGalleryDialogStatus("共有をキャンセルしました。");
    } else if (result === "unsupported") {
      setGalleryDialogStatus("このブラウザーでは共有シートを開けません。Safariでお試しください。");
    } else if (result === "downloaded") {
      setGalleryDialogStatus("画像をダウンロードしました。");
    } else {
      setGalleryDialogStatus("画像を保存できませんでした。もう一度お試しください。");
    }
  }).catch((error) => {
    console.error(error);
    setGalleryDialogStatus("画像を保存できませんでした。もう一度お試しください。");
  }).finally(() => {
    if (galleryView === view && galleryDialogSave) galleryDialogSave.disabled = false;
  });
}

function openZoom() {
  if (!zoomDialog || !zoomImage) return;
  try {
    zoomImage.src = canvas.toDataURL("image/png");
  } catch {
    return;
  }
  zoomImage.alt = canvas.getAttribute("aria-label") || "絵馬のプレビュー";
  if (typeof zoomDialog.showModal === "function") {
    if (!zoomDialog.open) zoomDialog.showModal();
  } else {
    zoomDialog.setAttribute("open", "");
  }
}

function closeZoom() {
  if (!zoomDialog) return;
  if (typeof zoomDialog.close === "function") {
    zoomDialog.close();
  } else {
    zoomDialog.removeAttribute("open");
  }
}

function render() {
  state.blocked = isEmaBlocked(state.wish) || isEmaBlocked(state.nickname);
  renderEma(canvas, {
    wish: state.wish,
    nickname: state.nickname,
    talentId: state.talentId,
    date: state.date,
    logo: state.logo,
    blocked: state.blocked
  });
  updateCanvasLabel();
  updateActions();
  invalidateBlob();
  galleryControls?.syncPublishButton();

  if (state.blocked) {
    showError("入力内容に、絵馬へ書けない表現が含まれています。言葉を変えて、もう一度お試しください。");
  } else {
    clearError();
  }
}

function getDraft() {
  return {
    wish: state.wish,
    nickname: state.nickname,
    talentId: state.talentId
  };
}

function scheduleRender() {
  if (renderQueued) return;
  renderQueued = true;
  window.requestAnimationFrame(() => {
    renderQueued = false;
    render();
  });
}

function syncWish() {
  const clamped = clampChars(wishInput.value, WISH_MAX);
  if (wishInput.value !== clamped) wishInput.value = clamped;
  state.wish = clamped;
  updateCounters();
  scheduleRender();
  requestFontLoad(clamped);
}

function syncName() {
  const clamped = clampChars(nameInput.value, NAME_MAX);
  if (nameInput.value !== clamped) nameInput.value = clamped;
  state.nickname = clamped;
  updateCounters();
  scheduleRender();
  requestFontLoad(clamped);
}

function buildTalentGrid() {
  const options = [
    { id: "", short: "なし", color: "#7e2f2c", markSvg: EMA_MARK_NONE },
    ...EMA_TALENTS.map((talent) => ({
      id: talent.id,
      short: talent.short,
      color: talent.color,
      markSvg: EMA_TALENT_MARKS[talent.id] || ""
    }))
  ];

  const fragment = document.createDocumentFragment();
  options.forEach((option, index) => {
    const label = document.createElement("label");
    label.className = "talent-option";

    const input = document.createElement("input");
    input.className = "talent-option__input";
    input.type = "radio";
    input.name = "ema-talent";
    input.value = option.id;
    input.checked = index === 0;

    const body = document.createElement("span");
    body.className = "talent-option__body";

    const icon = document.createElement("span");
    icon.className = "talent-option__icon";
    icon.innerHTML = option.markSvg;
    icon.style.color = option.color;
    icon.setAttribute("aria-hidden", "true");

    const name = document.createElement("span");
    name.className = "talent-option__name";
    name.textContent = option.short;

    body.append(icon, name);
    label.append(input, body);
    fragment.append(label);
  });

  talentGrid.append(fragment);
}

function validateWish() {
  if (!state.wish.trim()) {
    showError("願い事を入力してください。");
    wishInput.focus();
    return false;
  }
  if (state.blocked) {
    showError("入力内容を確認してください。");
    wishInput.focus();
    return false;
  }
  return true;
}

function applyPlatformUI() {
  if (!iosDevice) return;

  const saveLabel = saveButton.querySelector(".ema-button__label");
  if (saveLabel) saveLabel.textContent = "画像を保存・共有";
  saveButton.setAttribute("aria-label", "画像を保存・共有（共有シートが開きます）");
  saveButton.title = "共有シートから写真アプリへ保存できます";

  if (actionsHintText) {
    actionsHintText.textContent = "先に「画像を保存・共有」で写真保存 → 投稿画面で添付。";
  }
}

function shareImageOnIOS() {
  state.busy = true;
  updateActions();
  setStatus("共有シートを準備しています…");

  try {
    // 共有APIはクリックと同じ処理内で呼ぶ必要があるため、
    // ここでは await を挟まずにPNGファイルを作って共有シートへ渡す。
    render();
    const filename = emaFilename(dateKey());
    const file = canvasToPngFile(canvas, filename);

    if (!file) {
      state.busy = false;
      updateActions();
      setStatus("このブラウザーでは共有シートを開けません。Safariで開いて、もう一度お試しください。");
      return;
    }

    deliverEmaImage(file, filename, { text: "ミリ神社の絵馬" })
      .then((result) => {
        if (result === "shared") {
          setStatus("共有が完了しました。写真アプリへ保存できます。");
        } else if (result === "cancelled") {
          setStatus("共有をキャンセルしました。");
        } else if (result === "unsupported") {
          setStatus("このブラウザーでは共有シートを開けません。Safariで開いて、もう一度お試しください。");
        } else {
          setStatus("共有シートを開けませんでした。もう一度「画像を保存・共有」をタップしてください。");
        }
      })
      .catch((error) => {
        console.error(error);
        setStatus("共有シートを開けませんでした。もう一度「画像を保存・共有」をタップしてください。");
      })
      .finally(() => {
        state.busy = false;
        updateActions();
      });
  } catch (error) {
    console.error(error);
    state.busy = false;
    updateActions();
    setStatus("画像を共有できませんでした。時間をおいて、もう一度お試しください。");
  }
}

async function downloadImage() {
  state.busy = true;
  updateActions();
  setStatus("画像を準備しています…");

  try {
    await loadEmaFonts(`${state.wish}${state.nickname}`);
    if (!state.logo) {
      state.logo = await loadEmaLogo();
    }
    render();
    const blob = await ensureBlob();
    const filename = emaFilename(dateKey());
    await deliverEmaImage(blob, filename, {
      text: "ミリ神社の絵馬"
    });
    setStatus("画像をダウンロードしました。Xに画像を付ける場合は、保存した画像を投稿画面で選んでください。");
  } catch (error) {
    console.error(error);
    setStatus("画像を保存できませんでした。時間をおいて、もう一度お試しください。");
  } finally {
    state.busy = false;
    updateActions();
  }
}

function saveImage() {
  if (!validateWish() || state.busy) return;

  if (iosDevice) {
    shareImageOnIOS();
  } else {
    downloadImage();
  }
}

function shareToX() {
  if (!validateWish()) return;

  openEmaX({ wish: state.wish, nickname: state.nickname });
  setStatus(iosDevice
    ? "Xの投稿画面を開きました。画像は自動で付きません。先に「画像を保存・共有」から写真に保存し、投稿画面で選んでください。"
    : "Xの投稿画面を開きました。画像は自動で付きません。先に「画像を保存」でダウンロードし、投稿画面で添付してください。");
}

buildTalentGrid();
applyPlatformUI();
updateCounters();
updateActions();

// スマホの追従バーは、フォームが見えてからせり上げる。
if (actionsBar && "IntersectionObserver" in window) {
  actionsBar.classList.add("is-armed");
  const actionsObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      actionsBar.classList.toggle("is-floating", entry.isIntersecting);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.03 });
  actionsObserver.observe(form);
}

wishInput.addEventListener("input", syncWish);
nameInput.addEventListener("input", syncName);

talentGrid.addEventListener("change", (event) => {
  if (!(event.target instanceof HTMLInputElement)) return;
  state.talentId = event.target.value;
  scheduleRender();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  saveImage();
});

saveButton.addEventListener("click", saveImage);
xButton.addEventListener("click", shareToX);

zoomOpenButton?.addEventListener("click", openZoom);
canvas.addEventListener("click", openZoom);

zoomDialog?.addEventListener("click", (event) => {
  if (event.target === zoomDialog) closeZoom();
});

zoomDialog?.addEventListener("close", () => {
  zoomImage?.removeAttribute("src");
});

galleryDialog?.addEventListener("click", (event) => {
  if (event.target === galleryDialog) closeGalleryDialog();
});

galleryDialog?.addEventListener("close", releaseGalleryView);
galleryDialogSave?.addEventListener("click", saveGalleryImage);

if (document.fonts?.addEventListener) {
  document.fonts.addEventListener("loadingdone", scheduleRender);
}

wishInput.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
    event.preventDefault();
    saveImage();
  }
});

render();

galleryControls = initEmaGallery({
  getDraft,
  onOpenEntry: openGalleryEntry
});

loadEmaFonts().then(() => scheduleRender());

loadEmaLogo().then((logo) => {
  state.logo = logo;
  render();
});

// デバッグ用: URLに ?sample=1 を付けるとサンプル文面を入れる。
const params = new URLSearchParams(window.location.search);
if (params.get("sample") === "1") {
  wishInput.value = "ミリプロのみんなと、良い一年になりますように。";
  nameInput.value = "ミリ好き";
  syncWish();
  syncName();
}
