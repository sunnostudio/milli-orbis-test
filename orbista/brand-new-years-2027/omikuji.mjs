import {
  composeStandardFortune,
  drawFortune,
  drawTalentJewel,
  fortuneTypes,
  formatJapanDate,
  getJapanDateKey
} from "./omikuji-core.mjs";
import { createGemSvg } from "./gem-art.mjs";
import { getGemPalette } from "./gem-palettes.mjs";
import {
  createFortuneCard,
  createGemCard,
  createXShareSheetText,
  deliverImage,
  fortuneImageFilename,
  gemImageFilename,
  isIOSDevice,
  isMobileShareDevice,
  openXShare,
  supportsFileShare
} from "./omikuji-share.mjs";

const STORAGE_KEY = "orbista.brand-new-years-2027.omikuji.v1";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const narrowScreen = window.matchMedia("(max-width: 959px)");
const tiltScreen = window.matchMedia("(min-width: 960px) and (hover: hover) and (pointer: fine)");
const fileShareSupported = supportsFileShare();
const iosShareSheet = isIOSDevice() && fileShareSupported;
const mobileShareSheet = isMobileShareDevice() && fileShareSupported;

const panel = document.querySelector(".omikuji-panel");
const picker = document.querySelector(".type-picker");
const drawButton = document.querySelector("#drawButton");
const drawLabel = drawButton.querySelector(".draw-button__label");
const status = document.querySelector("#drawStatus");
const countdown = document.querySelector("#drawCountdown");
const result = document.querySelector("#fortuneResult");
const placeholder = document.querySelector("#resultPlaceholder");
const drawingOverlay = document.querySelector("#drawingOverlay");
const typeInputs = [...document.querySelectorAll('input[name="fortune-type"]')];
const debugBar = document.querySelector("#debugBar");

let history = {};
let storageReady = true;
let isDrawing = false;
let dayKey = getJapanDateKey();
let currentFortune = null;
let currentPreview = false;
let shareBusy = false;
let shareGeneration = 0;
let shareCache = { full: null, gem: null };
let shareTasks = new Map();

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function setStatus(message, tone = "") {
  status.textContent = message;
  if (tone) {
    status.dataset.tone = tone;
  } else {
    delete status.dataset.tone;
  }
}

function setDrawLabel(text) {
  drawLabel.textContent = text;
}

function isSpecialFortune(fortune) {
  return Boolean(fortune && fortune.category && fortune.category !== "standard");
}

function specialInitial(fortune) {
  const name = fortune.displayName || fortune.talent || fortune.categoryLabel || fortune.rank || "ミ";
  const cleaned = String(name).replace(/^ミリプロ/, "");
  return [...cleaned][0] || "ミ";
}

function buildPortrait(fortune) {
  const wrap = el("div", "fortune__portrait");
  wrap.style.setProperty("--special-accent", fortune.accent || "#c39b50");

  const showFallback = () => {
    if (wrap.querySelector(".fortune__portrait-initial")) return;
    wrap.classList.add("is-fallback");
    wrap.append(el("span", "fortune__portrait-initial", specialInitial(fortune)));
  };

  if (!fortune.icon) {
    showFallback();
    return wrap;
  }

  const image = document.createElement("img");
  image.src = fortune.icon;
  image.alt = "";
  image.width = 160;
  image.height = 160;
  image.loading = "eager";
  image.decoding = "async";
  image.addEventListener("error", () => {
    image.remove();
    showFallback();
  }, { once: true });
  wrap.append(image);
  return wrap;
}

function buildSpecialHero(fortune) {
  const hero = el("section", "fortune__special-hero");
  hero.setAttribute("aria-label", "特別運勢");

  const badge = el("p", "fortune__special-badge");
  badge.append(el("span", "fortune__special-badge-main", "特別運勢"));
  if (fortune.specialLabel) {
    badge.append(el("span", "fortune__special-badge-category", fortune.specialLabel));
  }
  hero.append(badge);

  hero.append(buildPortrait(fortune));

  const name = fortune.displayName || fortune.talent;
  if (name) hero.append(el("p", "fortune__special-name", name));
  if (fortune.catchphrase) hero.append(el("p", "fortune__special-catch", fortune.catchphrase));

  return hero;
}

function selectedType() {
  return typeInputs.find((input) => input.checked)?.value;
}

function getTodayRecord(type) {
  const record = history[type];
  return record?.date === getJapanDateKey() ? record : null;
}

function readHistory() {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch (error) {
    console.warn("保存されたミリみくじ履歴を読み込めませんでした。", error);
  }

  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn("壊れたミリみくじ履歴を削除できませんでした。", error);
  }
  return {};
}

function updateBadges() {
  for (const badge of document.querySelectorAll("[data-badge]")) {
    const type = badge.dataset.badge;
    badge.hidden = !storageReady || !getTodayRecord(type);
  }
}

function clearResult() {
  currentFortune = null;
  currentPreview = false;
  resetShareCache();
  result.replaceChildren();
  result.hidden = true;
  placeholder.hidden = false;
}

function resetShareCache() {
  shareGeneration += 1;
  shareCache = { full: null, gem: null };
  shareTasks = new Map();
}

function getShareBlob(kind, fortune = currentFortune, preview = currentPreview) {
  if (!fortune) return Promise.reject(new Error("ミリみくじ結果がありません。"));
  if (shareCache[kind]) return Promise.resolve(shareCache[kind]);
  if (shareTasks.has(kind)) return shareTasks.get(kind);

  const generation = shareGeneration;
  const svg = result.querySelector(".jewel-stage svg");
  const task = (async () => {
    const blob = kind === "gem"
      ? await createGemCard(fortune.gemstone, { gemSvg: svg })
      : await createFortuneCard(fortune, { gemSvg: svg, preview });
    if (generation === shareGeneration) shareCache[kind] = blob;
    return blob;
  })().finally(() => {
    if (shareTasks.get(kind) === task) shareTasks.delete(kind);
  });

  shareTasks.set(kind, task);
  return task;
}

function scheduleSharePreload() {
  const fortune = currentFortune;
  if (!fortune || !mobileShareSheet) return;

  const run = () => {
    if (fortune !== currentFortune) return;
    getShareBlob("full", fortune).catch((error) => {
      console.warn("共有画像を準備できませんでした。", error);
    });
    if (fortune.type === "jewel") {
      getShareBlob("gem", fortune).catch((error) => {
        console.warn("宝石画像を準備できませんでした。", error);
      });
    }
  };

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(run, { timeout: 1600 });
  } else {
    window.setTimeout(run, 800);
  }
}

function setActionStatus(message, tone = "") {
  const node = result.querySelector(".fortune__action-status");
  if (!node) return;
  node.textContent = message;
  if (tone) {
    node.dataset.tone = tone;
  } else {
    delete node.dataset.tone;
  }
}

/* ------------------------------------------------------------------ */
/*  Render                                                             */
/* ------------------------------------------------------------------ */

function buildJewelFeature(gemstone) {
  const feature = el("section", "jewel-feature");
  feature.setAttribute("aria-label", "タレント宝石");

  const stage = el("div", "jewel-stage");
  stage.innerHTML = createGemSvg({
    id: gemstone.id,
    name: gemstone.name,
    talent: gemstone.talent,
    mineral: gemstone.mineral,
    palette: getGemPalette(gemstone.id)
  });

  feature.append(stage);
  feature.append(el("p", "jewel-kicker", "TALENT GEM"));
  feature.append(el("p", "jewel-talent", gemstone.talent));
  feature.append(el("h3", "jewel-name", gemstone.name));
  feature.append(el("p", "jewel-mineral", `着想元：${gemstone.mineral}`));

  const details = el("details", "jewel-details");
  details.append(el("summary", "", "宝石に込めた思い"));
  details.append(el("p", "jewel-description", gemstone.description));
  feature.append(details);

  feature.append(el("p", "jewel-note", "宝石の名前やタレントとの結びつけは、ファンによる創作イメージです。"));
  return feature;
}

function renderFortune(fortune, { preview = false } = {}) {
  if (fortune.type === "jewel" && !fortune.gemstone) {
    throw new Error("宝石みくじの宝石データがありません。");
  }

  currentFortune = fortune;
  currentPreview = preview;
  resetShareCache();

  const paper = el("div", "fortune__paper");
  const special = isSpecialFortune(fortune);
  const clearSpecial = special && (fortune.category === "talent" || fortune.category === "milichan");

  if (special) {
    paper.classList.add("fortune__paper--special");
    paper.classList.add(clearSpecial ? "fortune__paper--clear" : "fortune__paper--group");
    paper.style.setProperty("--special-accent", fortune.accent || "#c39b50");
  }

  const head = el("header", "fortune__head");
  head.append(el("p", "fortune__type", fortune.typeLabel));
  head.append(el("p", "fortune__date", `${formatJapanDate()} のミリみくじ`));
  paper.append(head);

  if (preview) {
    paper.append(el("p", "fortune__special-preview", "大吉プールのプレビュー"));
  } else if (special) {
    paper.append(buildSpecialHero(fortune));
  }

  if (fortune.type === "jewel") {
    paper.append(buildJewelFeature(fortune.gemstone));
  }

  const verdict = el("section", "fortune__verdict");
  verdict.append(el("p", "fortune__verdict-label", "運勢"));

  const rank = el("p", "fortune__rank", fortune.rank);
  if (["大吉", "吉", "中吉", "小吉", "凶"].includes(fortune.rank)) {
    rank.dataset.rank = fortune.rank;
  } else {
    rank.classList.add("is-long");
  }
  verdict.append(rank);
  verdict.append(el("p", "fortune__message", fortune.message));
  paper.append(verdict);

  if (fortune.type === "love" && fortune.love) {
    const callout = el("div", "theme-callout");
    callout.append(el("strong", "", fortune.love.title));
    callout.append(el("p", "", fortune.love.value));
    paper.append(callout);
  }

  const fields = el("dl", "fortune__fields");
  for (const [label, value] of Object.entries(fortune.fields ?? {})) {
    const row = document.createElement("div");
    row.append(el("dt", "", label));
    row.append(el("dd", "", value));
    fields.append(row);
  }
  paper.append(fields);

  const foot = el("footer", "fortune__foot");
  foot.append(el("p", "", preview ? "プレビューは保存されません。" : "この結果はこの端末に保存されています。"));
  foot.append(el("span", "fortune__stamp", "ミリ神社"));
  paper.append(foot);

  const actions = el("div", "fortune__actions");
  const share = el("div", "fortune__share");

  const save = el("button", "fortune__share-button");
  save.type = "button";
  save.dataset.action = "save-image";
  save.append(el("span", "fortune__share-icon", "↓"));
  save.append(el("span", "fortune__share-label", "画像を保存"));
  if (iosShareSheet) {
    save.setAttribute("aria-label", "画像を保存（共有シートから写真に保存できます）");
    save.title = "共有シートから写真に保存できます";
  }

  const post = el("button", "fortune__share-button");
  post.type = "button";
  if (mobileShareSheet) {
    post.dataset.action = "share-x-image";
    post.setAttribute("aria-label", "Xに画像つきで共有（共有シートでXを選びます）");
    post.append(el("span", "fortune__share-icon", "↗"));
    post.append(el("span", "fortune__share-label", "画像つきX共有"));
    post.classList.add("fortune__share-button--primary");
  } else {
    post.dataset.action = "share-x";
    post.setAttribute("aria-label", "Xで共有（投稿文が入力された状態で開きます）");
    post.append(el("span", "fortune__share-icon", "↗"));
    post.append(el("span", "fortune__share-label", "Xで共有"));
    save.classList.add("fortune__share-button--primary");
  }

  if (mobileShareSheet) {
    share.append(post, save);
  } else {
    share.append(save, post);
  }

  actions.append(share);

  const shareNote = el("p", "fortune__share-note");
  if (mobileShareSheet) {
    shareNote.append(el("span", "", "「画像つきX共有」から共有シートでXを選ぶと、"));
    shareNote.append(el("span", "fortune__share-note-strong", "画像が付いた状態"));
    shareNote.append(el("span", "", "で投稿画面が開きます。"));
  } else {
    shareNote.append(el("span", "", "Xには画像が自動で付きません。"));
    shareNote.append(el("span", "fortune__share-note-strong", "「画像を保存」→"));
    shareNote.append(el("span", "fortune__share-note-nowrap", "投稿画面で添付。"));
  }
  actions.append(shareNote);

  if (iosShareSheet) {
    actions.append(el("p", "fortune__ios-hint", "「画像を保存」を押すと共有シートが開きます。写真に保存できます。"));
  }

  if (fortune.type === "jewel") {
    actions.append(el("p", "fortune__gem-note", "✦ 宝石の画像を写真フォルダに入れておくと、良いことがあるかも。"));
    const gemSave = el("button", "fortune__gem-save", "宝石だけ保存");
    gemSave.type = "button";
    gemSave.dataset.action = "save-gem";
    if (iosShareSheet) {
      gemSave.setAttribute("aria-label", "宝石だけ保存（共有シートから写真に保存できます）");
    }
    actions.append(gemSave);
  }

  const actionStatus = el("p", "fortune__action-status");
  actionStatus.setAttribute("role", "status");
  actionStatus.setAttribute("aria-live", "polite");
  actionStatus.setAttribute("aria-atomic", "true");
  actions.append(actionStatus);

  const again = el("button", "fortune__again", "ほかの種類を引く");
  again.type = "button";
  again.dataset.action = "back-to-picker";
  again.append(el("span", "", "↑"));
  actions.append(again);
  paper.append(actions);

  if (special) {
    const effect = el("span", clearSpecial ? "fortune__gloss" : "fortune__shimmer");
    effect.setAttribute("aria-hidden", "true");
    paper.append(effect);
  }

  result.replaceChildren(paper);
  result.hidden = false;
  placeholder.hidden = true;
  scheduleSharePreload();
}

function showSavedResult(record) {
  const fortune = record.result;
  if (!fortune || !fortuneTypes[record.type] || fortune.type !== record.type) {
    throw new Error("保存されたミリみくじの形式が正しくありません。");
  }
  if (isSpecialFortune(fortune) && !fortune.specialLabel) {
    throw new Error("保存された特別運勢が旧形式です。");
  }
  if (fortune.pending) {
    throw new Error("保存された特別運勢は準備中です。");
  }
  renderFortune(fortune);
}

/* ------------------------------------------------------------------ */
/*  State                                                              */
/* ------------------------------------------------------------------ */

function updateSelectedType() {
  const type = selectedType();
  if (!type) return;

  updateBadges();
  const record = getTodayRecord(type);

  if (record) {
    try {
      showSavedResult(record);
      drawButton.disabled = true;
      setDrawLabel("本日は引いています");
      setStatus("本日の結果を表示しています。");
      return;
    } catch (error) {
      console.error(error);
      delete history[type];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
      } catch (storageError) {
        console.error(storageError);
      }
      updateBadges();
      clearResult();
      setStatus("保存された結果を読み込めなかったため、もう一度引けます。", "error");
      drawButton.disabled = !storageReady;
      setDrawLabel("ミリみくじを引く");
      return;
    }
  }

  clearResult();
  drawButton.disabled = !storageReady;
  setDrawLabel("ミリみくじを引く");
  setStatus(
    storageReady
      ? "この種類は、今日はまだ引いていません。"
      : "保存機能を利用できないため、抽選を停止しています。",
    storageReady ? "" : "error"
  );
}

function updateCountdown() {
  const now = Date.now();
  const jstNow = now + 9 * 60 * 60 * 1000;
  const day = 24 * 60 * 60 * 1000;
  const nextMidnight = (Math.floor(jstNow / day) + 1) * day - 9 * 60 * 60 * 1000;
  const remain = Math.max(0, nextMidnight - now);
  const minutes = Math.ceil(remain / 60000);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (minutes <= 0) {
    countdown.textContent = "まもなくリセット";
  } else if (hours > 0) {
    countdown.textContent = `リセットまで あと${hours}時間${rest}分`;
  } else {
    countdown.textContent = `リセットまで あと${rest}分`;
  }
}

function checkDayRollover() {
  const nextKey = getJapanDateKey();
  if (nextKey === dayKey) return;
  dayKey = nextKey;
  updateBadges();
  if (!isDrawing) updateSelectedType();
}

/* ------------------------------------------------------------------ */
/*  Draw                                                               */
/* ------------------------------------------------------------------ */

function beginDrawing() {
  isDrawing = true;
  panel.setAttribute("aria-busy", "true");
  picker.disabled = true;
  drawButton.disabled = true;
  drawingOverlay.hidden = false;
  setStatus("ミリみくじを振っています…");
}

function endDrawing() {
  isDrawing = false;
  panel.removeAttribute("aria-busy");
  picker.disabled = false;
  drawingOverlay.hidden = true;
}

function focusResult() {
  result.focus({ preventScroll: true });
  if (narrowScreen.matches) {
    result.scrollIntoView({
      behavior: reducedMotion.matches ? "auto" : "smooth",
      block: "start"
    });
  }
}

function finishDraw(type, fortune) {
  endDrawing();

  const record = {
    date: getJapanDateKey(),
    result: fortune,
    type
  };
  const nextHistory = { ...history, [type]: record };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextHistory));
  } catch (error) {
    console.error(error);
    storageReady = false;
    renderFortune(fortune);
    updateBadges();
    drawButton.disabled = true;
    setDrawLabel("本日は引いています");
    setStatus("結果を保存できませんでした。ブラウザーの保存設定を確認してください。", "error");
    focusResult();
    return;
  }

  history = nextHistory;
  renderFortune(fortune);
  updateBadges();
  drawButton.disabled = true;
  setDrawLabel("本日は引いています");
  setStatus("結果をこのブラウザーに保存しました。");
  focusResult();
}

drawButton.addEventListener("click", () => {
  if (!storageReady || isDrawing) return;

  const type = selectedType();
  if (!type) return;

  if (getTodayRecord(type)) {
    updateSelectedType();
    return;
  }

  let fortune;
  try {
    fortune = drawFortune(type);
  } catch (error) {
    console.error(error);
    setStatus("ミリみくじを抽選できませんでした。時間をおいてもう一度お試しください。", "error");
    return;
  }

  beginDrawing();
  window.setTimeout(() => finishDraw(type, fortune), reducedMotion.matches ? 220 : 1150);
});

for (const input of typeInputs) {
  input.addEventListener("change", () => {
    if (!isDrawing) updateSelectedType();
  });
}

async function handleImageAction(kind, button, { shareToX = false } = {}) {
  if (shareBusy || !currentFortune) return;

  const fortuneAtStart = currentFortune;
  const previewAtStart = currentPreview;
  const label = button.querySelector(".fortune__share-label");
  const originalLabel = label ? label.textContent : button.textContent;

  shareBusy = true;
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  if (label) {
    label.textContent = "準備中…";
  } else {
    button.textContent = "準備中…";
  }
  setActionStatus(shareToX
    ? "画像と投稿文を準備しています…"
    : kind === "gem" ? "宝石の画像を準備しています…" : "画像を準備しています…");

  try {
    const blob = await getShareBlob(kind, fortuneAtStart, previewAtStart);
    if (fortuneAtStart !== currentFortune) return;

    const filename = kind === "gem"
      ? gemImageFilename(fortuneAtStart.gemstone)
      : fortuneImageFilename(fortuneAtStart);
    const title = kind === "gem" ? "ミリ神社のタレント宝石" : "ミリ神社のミリみくじ";
    const text = shareToX
      ? createXShareSheetText(fortuneAtStart, { preview: previewAtStart })
      : kind === "gem"
        ? "ミリ神社のタレント宝石。写真フォルダに保存しておくと、良いことがあるかも。"
        : "ミリ神社のミリみくじ";
    const delivery = await deliverImage(blob, filename, {
      title,
      text,
      preferShareSheet: shareToX
    });
    if (fortuneAtStart !== currentFortune) return;

    if (shareToX) {
      if (delivery === "shared") {
        setActionStatus("画像つきで共有しました。");
      } else if (delivery === "cancelled") {
        setActionStatus("共有をキャンセルしました。");
      } else if (delivery === "blocked") {
        setActionStatus("画像を準備しました。もう一度ボタンを押すと共有シートが開きます。");
      } else {
        setActionStatus("画像を保存しました。Xの投稿画面で添付してください。");
      }
    } else if (delivery === "shared") {
      setActionStatus(kind === "gem" ? "宝石の画像を共有しました。" : "画像を共有しました。");
    } else if (delivery === "cancelled") {
      setActionStatus("共有をキャンセルしました。");
    } else if (delivery === "blocked") {
      setActionStatus("画像を準備しました。もう一度ボタンを押すと共有シートが開きます。");
    } else {
      setActionStatus(kind === "gem" ? "宝石の画像を保存しました。" : "画像を保存しました。");
    }
  } catch (error) {
    console.error(error);
    if (fortuneAtStart === currentFortune) {
      setActionStatus("画像を準備できませんでした。時間をおいてもう一度お試しください。", "error");
    }
  } finally {
    shareBusy = false;
    if (result.contains(button)) {
      button.disabled = false;
      button.removeAttribute("aria-busy");
      if (label) {
        label.textContent = originalLabel;
      } else {
        button.textContent = originalLabel;
      }
    }
  }
}

result.addEventListener("click", (event) => {
  const trigger = event.target.closest?.("[data-action]");
  if (!trigger) return;

  const action = trigger.dataset.action;
  if (action === "back-to-picker") {
    typeInputs.find((input) => input.checked)?.focus({ preventScroll: true });
    panel.scrollIntoView({
      behavior: reducedMotion.matches ? "auto" : "smooth",
      block: "start"
    });
    return;
  }

  if (!currentFortune || shareBusy) return;

  if (action === "share-x") {
    try {
      openXShare(currentFortune, { preview: currentPreview });
      setActionStatus("Xの投稿画面を開きました。");
    } catch (error) {
      console.error(error);
      setActionStatus("Xの投稿画面を開けませんでした。", "error");
    }
    return;
  }

  if (action === "share-x-image") {
    void handleImageAction("full", trigger, { shareToX: true });
    return;
  }

  if (action === "save-image") {
    void handleImageAction("full", trigger);
  } else if (action === "save-gem") {
    void handleImageAction("gem", trigger);
  }
});

function resetTilt() {
  const paper = result.querySelector(".fortune__paper--clear");
  if (!paper) return;
  paper.style.removeProperty("--tilt-x");
  paper.style.removeProperty("--tilt-y");
}

result.addEventListener("pointermove", (event) => {
  if (!tiltScreen.matches || reducedMotion.matches) return;
  const paper = result.querySelector(".fortune__paper--clear");
  if (!paper) return;

  const rect = paper.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = Math.max(-0.5, Math.min(0.5, (event.clientX - rect.left) / rect.width - 0.5));
  const y = Math.max(-0.5, Math.min(0.5, (event.clientY - rect.top) / rect.height - 0.5));
  paper.style.setProperty("--tilt-x", `${(-y * 4).toFixed(2)}deg`);
  paper.style.setProperty("--tilt-y", `${(x * 4).toFixed(2)}deg`);
});

result.addEventListener("pointerleave", resetTilt);

/* ------------------------------------------------------------------ */
/*  Debug                                                              */
/* ------------------------------------------------------------------ */

if (new URLSearchParams(location.search).get("debug") === "1") {
  debugBar.hidden = false;

  debugBar.querySelector("#debugReset").addEventListener("click", () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      history = {};
      storageReady = true;
      updateSelectedType();
      setStatus("この端末のミリみくじ履歴をリセットしました。");
    } catch (error) {
      console.error(error);
      setStatus("履歴をリセットできませんでした。", "error");
    }
  });

  debugBar.querySelector("#debugPreview").addEventListener("click", () => {
    const type = selectedType();
    if (!type) return;

    try {
      const fortune = composeStandardFortune("大吉", type);
      if (type === "jewel") fortune.gemstone = drawTalentJewel();
      renderFortune(fortune, { preview: true });
      setStatus("大吉プールのプレビューです。抽選回数には含まず、保存もしていません。");
      focusResult();
    } catch (error) {
      console.error(error);
      setStatus("大吉の組み合わせを作れませんでした。", "error");
    }
  });
}

/* ------------------------------------------------------------------ */
/*  Init                                                               */
/* ------------------------------------------------------------------ */

try {
  history = readHistory();
} catch (error) {
  console.error(error);
  storageReady = false;
  setStatus("ミリみくじ履歴を読み込めませんでした。ブラウザーの保存設定を確認してください。", "error");
}

updateSelectedType();
updateCountdown();

window.setInterval(() => {
  updateCountdown();
  checkDayRollover();
}, 30000);

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  updateCountdown();
  checkDayRollover();
});
