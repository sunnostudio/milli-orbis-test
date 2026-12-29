/*
 * ミリ神社 絵馬「みんなの絵馬」掲示
 * 希望者のみ Firebase Realtime Database の millipro/emaGallery へ保存し、
 * 公開一覧として読み込む。画像は保存せず、保存データから ema-art.mjs で再生成する。
 */

import { formatEmaDate, getEmaTalent } from "./ema-art.mjs";
import { EMA_MARK_NONE, EMA_TALENT_MARKS } from "./ema-talent-marks.mjs";
import { clampChars, countChars, isEmaBlocked } from "./ema-filter.mjs";

const DB_PATH = "millipro/emaGallery";
const SDK_BASE = "https://www.gstatic.com/firebasejs/10.12.2/";
const FIREBASE_CONFIG_URL = new URL("../../firebase-config.js", import.meta.url).href;
const WISH_MAX = 40;
const NAME_MAX = 12;
const PAGE_SIZE = 12;
const MAX_ITEMS = 48;
const MAX_DAILY_POSTS = 3;
const POST_COOLDOWN_MS = 30 * 1000;
const EVENT_END = Date.parse("2027-02-01T00:00:00+09:00");
const STORE_POSTS = "milli-ema-gallery-posts";
const STORE_LAST = "milli-ema-gallery-last";

const MSG = {
  needWish: "願い事を入力してください。",
  blocked: "入力内容を確認してください。",
  needConsent: "掲示に同意する場合は、チェックを入れてください。",
  ended: "みんなの絵馬に飾る受付は終了しました。",
  rate: "連続での掲示は30秒ほど空けてください。",
  daily: "1日に飾れる絵馬は3枚までです。明日またお試しください。",
  duplicate: "同じ内容の絵馬はすでに飾っています。",
  preparing: "現在、飾る受付の準備中です。公開まで今しばらくお待ちください。",
  unavailable: "現在、飾る受付を利用できません。時間をおいて、もう一度お試しください。",
  failed: "掲示できませんでした。時間をおいて、もう一度お試しください。",
  success: "みんなの絵馬に飾りました。下の「みんなの絵馬」に表示されます。"
};

const scriptPromises = new Map();
let dbPromise = null;

function loadScript(src) {
  if (scriptPromises.has(src)) return scriptPromises.get(src);
  const promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`スクリプトを読み込めませんでした: ${src}`));
    document.head.append(script);
  });
  scriptPromises.set(src, promise);
  return promise;
}

async function ensureDb() {
  if (dbPromise) return dbPromise;
  dbPromise = (async () => {
    if (typeof firebase === "undefined" || typeof firebase.database !== "function") {
      await loadScript(`${SDK_BASE}firebase-app-compat.js`);
      await loadScript(`${SDK_BASE}firebase-database-compat.js`);
    }
    if (typeof firebase === "undefined" || typeof firebase.database !== "function") {
      throw new Error("Firebaseを読み込めませんでした。");
    }
    if (typeof firebaseConfig === "undefined") {
      await loadScript(FIREBASE_CONFIG_URL);
    }
    if (typeof firebaseConfig === "undefined" || !firebaseConfig.databaseURL) {
      throw new Error("Firebase設定が見つかりません。");
    }
    if (!firebase.apps || !firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    return firebase.database();
  })().catch((error) => {
    dbPromise = null;
    throw error;
  });
  return dbPromise;
}

function readPosts() {
  try {
    const value = JSON.parse(localStorage.getItem(STORE_POSTS) || "[]");
    return Array.isArray(value) ? value.filter((post) => post && typeof post === "object") : [];
  } catch {
    return [];
  }
}

function writePosts(posts) {
  try {
    localStorage.setItem(STORE_POSTS, JSON.stringify(posts.slice(-20)));
  } catch {
    // localStorageが使えない環境では重複防止・回数制限なしで動作する
  }
}

function jstDateKey(timestamp) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date(timestamp));
}

function reportEnded(now = Date.now()) {
  return now >= EVENT_END;
}

function sanitizeDraft(raw) {
  const wish = clampChars(String(raw?.wish ?? "").trim(), WISH_MAX);
  const nickname = clampChars(String(raw?.nickname ?? "").trim(), NAME_MAX);
  const rawTalentId = String(raw?.talentId ?? "");
  const talent = rawTalentId ? getEmaTalent(rawTalentId) : null;
  const talentId = talent ? talent.id : "";
  const blocked = isEmaBlocked(wish) || isEmaBlocked(nickname);
  const valid = Boolean(wish) && !blocked && countChars(wish) <= WISH_MAX && countChars(nickname) <= NAME_MAX;
  return {
    wish,
    nickname,
    talentId,
    blocked,
    valid,
    key: JSON.stringify([wish, nickname, talentId])
  };
}

function normalizeEntry(id, raw) {
  if (!id || !raw || typeof raw !== "object") return null;
  if (raw.consent !== true) return null;
  if (typeof raw.wish !== "string" || typeof raw.nickname !== "string" || typeof raw.talentId !== "string") return null;
  if (typeof raw.createdAt !== "number" || !Number.isFinite(raw.createdAt)) return null;

  const wish = clampChars(raw.wish.trim(), WISH_MAX);
  const nickname = clampChars(raw.nickname.trim(), NAME_MAX);
  if (!wish || isEmaBlocked(wish) || isEmaBlocked(nickname)) return null;

  const talent = raw.talentId ? getEmaTalent(raw.talentId) : null;
  return {
    id: String(id),
    wish,
    nickname,
    talentId: talent ? talent.id : "",
    createdAt: raw.createdAt
  };
}

function buildReportUrl(entry) {
  const body = [
    "【みんなの絵馬 通報・削除依頼】",
    `絵馬ID: ${entry.id}`,
    `願い事: ${entry.wish}`,
    `ニックネーム: ${entry.nickname || "なし"}`,
    "",
    "理由・ご連絡事項:"
  ].join("\n");
  const params = new URLSearchParams({
    entry: "service",
    target: "orbis",
    kind: "remove",
    body
  });
  return `/contact.html?${params.toString()}#contactPageRoot`;
}

function buildCard(entry, onOpenEntry) {
  const talent = entry.talentId ? getEmaTalent(entry.talentId) : null;
  const dateText = formatEmaDate(new Date(entry.createdAt));
  const nameText = `— ${entry.nickname || "名無し"}`;

  const item = document.createElement("li");
  item.className = "ema-card";

  const openButton = document.createElement("button");
  openButton.type = "button";
  openButton.className = "ema-card__open";
  openButton.setAttribute("aria-label", `${dateText} ${entry.wish} ${nameText} の絵馬を拡大して見る`);
  openButton.addEventListener("click", () => {
    if (typeof onOpenEntry === "function") onOpenEntry(entry);
  });

  const plaque = document.createElement("span");
  plaque.className = "ema-card__plaque";

  const top = document.createElement("span");
  top.className = "ema-card__top";

  const crest = document.createElement("span");
  crest.className = "ema-card__crest";
  crest.setAttribute("aria-hidden", "true");
  crest.innerHTML = talent ? (EMA_TALENT_MARKS[talent.id] || "") : EMA_MARK_NONE;
  if (talent) crest.style.color = talent.color;

  const date = document.createElement("span");
  date.className = "ema-card__date";
  date.textContent = dateText;

  top.append(crest, date);

  const wish = document.createElement("span");
  wish.className = "ema-card__wish";
  wish.textContent = entry.wish;

  const name = document.createElement("span");
  name.className = "ema-card__name";
  name.textContent = nameText;

  plaque.append(top, wish, name);
  openButton.append(plaque);

  const foot = document.createElement("div");
  foot.className = "ema-card__foot";

  const idLabel = document.createElement("span");
  idLabel.className = "ema-card__id";
  idLabel.textContent = `No. ${entry.id.slice(-6)}`;

  const report = document.createElement("a");
  report.className = "ema-card__report";
  report.href = buildReportUrl(entry);
  report.textContent = "通報・削除依頼";

  foot.append(idLabel, report);
  item.append(openButton, foot);
  return item;
}

export function initEmaGallery({ getDraft, onOpenEntry } = {}) {
  const consent = document.querySelector("#emaConsent");
  const trap = document.querySelector("#emaTrap");
  const publishButton = document.querySelector("#emaPublishBtn");
  const publishStatus = document.querySelector("#emaPublishStatus");
  const gallerySection = document.querySelector("#ema-gallery");
  const galleryStatus = document.querySelector("#emaGalleryStatus");
  const galleryGrid = document.querySelector("#emaGalleryGrid");
  const galleryRetry = document.querySelector("#emaGalleryRetry");
  const galleryMore = document.querySelector("#emaGalleryMore");
  const galleryMoreRow = document.querySelector("#emaGalleryMoreRow");

  let publishing = false;
  let publishedKey = "";
  let previousDraftKey = "";
  let galleryLoading = false;
  let galleryLoaded = false;
  let currentLimit = PAGE_SIZE;
  let activeQuery = null;

  function setPublishStatus(message = "", tone = "") {
    if (!publishStatus) return;
    publishStatus.textContent = message;
    if (tone) publishStatus.dataset.tone = tone;
    else delete publishStatus.dataset.tone;
  }

  function setGalleryStatus(message = "", tone = "") {
    if (!galleryStatus) return;
    galleryStatus.textContent = message;
    if (tone) galleryStatus.dataset.tone = tone;
    else delete galleryStatus.dataset.tone;
  }

  function syncPublishButton() {
    if (!publishButton) return;
    const draft = sanitizeDraft(getDraft?.());

    if (previousDraftKey !== draft.key) {
      previousDraftKey = draft.key;
      if (!publishing && publishStatus?.dataset.tone) setPublishStatus();
    }

    const ended = reportEnded();
    const alreadyPublished = Boolean(publishedKey) && publishedKey === draft.key;
    const label = publishButton.querySelector(".ema-button__label");
    if (label) {
      label.textContent = ended
        ? "受付終了"
        : alreadyPublished
          ? "この絵馬は飾りました"
          : "みんなの絵馬に飾る";
    }

    const disabled = publishing || ended || alreadyPublished || !draft.valid || !consent?.checked;
    publishButton.disabled = disabled;
    publishButton.setAttribute("aria-disabled", disabled ? "true" : "false");
  }

  function renderGallery(entries) {
    if (!galleryGrid) return;
    const fragment = document.createDocumentFragment();
    for (const entry of entries) {
      fragment.append(buildCard(entry, onOpenEntry));
    }
    galleryGrid.replaceChildren(fragment);
  }

  function handleGallerySnapshot(snapshot) {
    const entries = [];
    snapshot.forEach((child) => {
      const entry = normalizeEntry(child.key, child.val());
      if (entry) entries.push(entry);
    });
    entries.sort((a, b) => b.createdAt - a.createdAt);
    renderGallery(entries);

    if (galleryRetry) galleryRetry.hidden = true;
    if (entries.length === 0) {
      setGalleryStatus("まだ絵馬がありません。最初の一枚を飾ってみましょう。", "empty");
    } else {
      setGalleryStatus();
    }

    if (galleryMore) {
      const rawCount = snapshot.numChildren();
      const hasMore = rawCount >= currentLimit && currentLimit < MAX_ITEMS;
      galleryMore.textContent = "もっと見る";
      galleryMore.disabled = false;
      galleryMore.hidden = !hasMore;
      if (galleryMoreRow) galleryMoreRow.hidden = !hasMore;
    }
  }

  async function loadGallery(limit = currentLimit) {
    if (!galleryGrid || galleryLoading) return;
    galleryLoading = true;
    galleryLoaded = false;
    currentLimit = Math.min(MAX_ITEMS, Math.max(PAGE_SIZE, limit));

    if (activeQuery) {
      try {
        activeQuery.off();
      } catch {
        // 既存リスナーの解除に失敗しても新しい購読へ進む
      }
      activeQuery = null;
    }

    setGalleryStatus("絵馬を読み込んでいます…", "loading");
    if (galleryRetry) galleryRetry.hidden = true;
    if (galleryMore) {
      galleryMore.hidden = true;
      galleryMore.disabled = true;
    }
    if (galleryMoreRow) galleryMoreRow.hidden = true;

    try {
      const db = await ensureDb();
      const query = db.ref(DB_PATH).orderByChild("createdAt").limitToLast(currentLimit);
      activeQuery = query;
      query.on("value", (snapshot) => {
        if (activeQuery !== query) return;
        galleryLoading = false;
        galleryLoaded = true;
        handleGallerySnapshot(snapshot);
      }, (error) => {
        if (activeQuery !== query) return;
        console.warn("みんなの絵馬の読み込みに失敗しました。", error);
        activeQuery = null;
        galleryLoading = false;
        setGalleryStatus("みんなの絵馬を読み込めませんでした。時間をおいて再読み込みしてください。", "error");
        if (galleryRetry) galleryRetry.hidden = false;
      });
    } catch (error) {
      console.warn("みんなの絵馬の初期化に失敗しました。", error);
      galleryLoading = false;
      setGalleryStatus("みんなの絵馬を読み込めませんでした。時間をおいて再読み込みしてください。", "error");
      if (galleryRetry) galleryRetry.hidden = false;
    }
  }

  function requestGalleryLoad() {
    if (!galleryGrid || galleryLoading || activeQuery || galleryLoaded) return;
    loadGallery(currentLimit);
  }

  async function handlePublish() {
    if (publishing) return;

    const draft = sanitizeDraft(getDraft?.());
    if (!draft.wish) {
      setPublishStatus(MSG.needWish, "error");
      return;
    }
    if (draft.blocked) {
      setPublishStatus(MSG.blocked, "error");
      return;
    }
    if (reportEnded()) {
      setPublishStatus(MSG.ended, "error");
      syncPublishButton();
      return;
    }
    if (!consent?.checked) {
      setPublishStatus(MSG.needConsent, "error");
      return;
    }
    if ((trap?.value || "").trim()) {
      setPublishStatus(MSG.failed, "error");
      return;
    }

    const now = Date.now();
    const posts = readPosts();
    if (posts.some((post) => post.key === draft.key)) {
      setPublishStatus(MSG.duplicate, "error");
      publishedKey = draft.key;
      syncPublishButton();
      return;
    }

    let last = 0;
    try {
      last = Number(localStorage.getItem(STORE_LAST) || 0);
    } catch {
      last = 0;
    }
    if (last && now - last < POST_COOLDOWN_MS) {
      setPublishStatus(MSG.rate, "error");
      return;
    }

    const today = jstDateKey(now);
    if (posts.filter((post) => jstDateKey(post.at) === today).length >= MAX_DAILY_POSTS) {
      setPublishStatus(MSG.daily, "error");
      return;
    }

    publishing = true;
    publishButton?.setAttribute("aria-busy", "true");
    const label = publishButton?.querySelector(".ema-button__label");
    if (label) label.textContent = "飾っています…";
    setPublishStatus();
    syncPublishButton();

    try {
      const db = await ensureDb();
      const ref = db.ref(DB_PATH).push();
      const entryId = ref.key || "";
      await ref.set({
        wish: draft.wish,
        nickname: draft.nickname,
        talentId: draft.talentId,
        createdAt: now,
        consent: true
      });

      posts.push({ key: draft.key, id: entryId, at: now });
      writePosts(posts);
      try {
        localStorage.setItem(STORE_LAST, String(now));
      } catch {
        // 保存できない環境でも掲示自体は完了している
      }
      publishedKey = draft.key;
      if (consent) consent.checked = false;
      const idText = entryId ? `No. ${entryId.slice(-6)}` : "";
      setPublishStatus(`${MSG.success}${idText ? `（${idText}）` : ""}`, "success");

      if (!activeQuery) requestGalleryLoad();
    } catch (error) {
      console.warn("みんなの絵馬への掲示に失敗しました。", error);
      const code = error?.code || "";
      setPublishStatus(code === "PERMISSION_DENIED" ? MSG.preparing : MSG.unavailable, "error");
    } finally {
      publishing = false;
      publishButton?.removeAttribute("aria-busy");
      syncPublishButton();
    }
  }

  consent?.addEventListener("change", syncPublishButton);
  publishButton?.addEventListener("click", handlePublish);
  galleryRetry?.addEventListener("click", () => {
    if (!galleryLoading) loadGallery(currentLimit);
  });
  galleryMore?.addEventListener("click", () => {
    if (galleryLoading || currentLimit >= MAX_ITEMS) return;
    loadGallery(Math.min(MAX_ITEMS, currentLimit + PAGE_SIZE));
  });

  previousDraftKey = sanitizeDraft(getDraft?.()).key;
  syncPublishButton();
  if (reportEnded()) setPublishStatus(MSG.ended);

  if (gallerySection && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          observer.disconnect();
          requestGalleryLoad();
          break;
        }
      }
    }, { rootMargin: "400px 0px" });
    observer.observe(gallerySection);
  } else {
    requestGalleryLoad();
  }

  return {
    syncPublishButton,
    refreshGallery: requestGalleryLoad
  };
}

/*
 * 本編ページ向け「みんなの絵馬」フィード
 * 最新の数枚を表示し、スクロールに応じて過去の絵馬を追加読み込みする。
 * カード生成・データ検証・NGフィルターは絵馬ページの一覧と共通。
 */
const FEED_INITIAL_SIZE = 6;
const FEED_PAGE_SIZE = 12;
const FEED_AUTO_LOAD_MARGIN = 400;

export function initEmaGalleryFeed({
  root,
  grid,
  status,
  retry,
  sentinel,
  initialSize = FEED_INITIAL_SIZE,
  pageSize = FEED_PAGE_SIZE,
  onOpenEntry
} = {}) {
  if (!grid) return null;

  const INITIAL = Math.max(1, initialSize);
  const PAGE = Math.max(1, pageSize);
  // endAt は境界の1件（すでに表示済み）も含むため、1件多く取得する。
  const PAGE_LIMIT = PAGE + 1;
  const supportsObserver = "IntersectionObserver" in window;

  const seen = new Set();
  let boundary = null;
  let hasMore = true;
  let loading = false;
  let loaded = false;
  let paused = false;
  let count = 0;
  let started = false;
  let actionMode = null;
  let startObserver = null;
  let sentinelObserver = null;

  function setStatus(message = "", tone = "") {
    if (!status) return;
    status.textContent = message;
    if (tone) status.dataset.tone = tone;
    else delete status.dataset.tone;
  }

  function setAction(mode = null) {
    actionMode = mode;
    if (!retry) return;
    retry.hidden = !mode;
    if (mode === "more") retry.textContent = "もっと見る";
    else if (mode) retry.textContent = "再読み込み";
  }

  function parseSnapshot(snapshot) {
    const raw = [];
    snapshot.forEach((child) => {
      raw.push({ id: child.key, value: child.val() });
    });

    const entries = [];
    for (const item of raw) {
      const entry = normalizeEntry(item.id, item.value);
      if (entry) entries.push(entry);
    }

    let nextBoundary = null;
    if (raw.length) {
      const oldest = raw[0];
      const createdAt = oldest.value?.createdAt;
      if (typeof createdAt === "number" && Number.isFinite(createdAt)) {
        nextBoundary = { createdAt, id: oldest.id };
      }
    }

    return { entries, rawCount: raw.length, nextBoundary };
  }

  function appendCards(entries) {
    if (!entries.length) return;
    const fragment = document.createDocumentFragment();
    for (const entry of entries) {
      fragment.append(buildCard(entry, onOpenEntry));
    }
    grid.append(fragment);
  }

  function stopSentinelObserver() {
    if (!sentinelObserver) return;
    sentinelObserver.disconnect();
    sentinelObserver = null;
  }

  function requestMore() {
    if (!loaded || loading || paused || !hasMore) return;
    loadMore();
  }

  function setupSentinelObserver() {
    if (!supportsObserver || !sentinel || sentinelObserver) return;
    sentinelObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) requestMore();
    }, { rootMargin: `${FEED_AUTO_LOAD_MARGIN}px 0px` });
    sentinelObserver.observe(sentinel);
  }

  function maybeAutoLoad() {
    if (!supportsObserver || !sentinel || !loaded || loading || paused || !hasMore) return;
    const rect = sentinel.getBoundingClientRect();
    if (rect.top <= window.innerHeight + FEED_AUTO_LOAD_MARGIN) requestMore();
  }

  async function loadInitial() {
    if (loading) return;
    loading = true;
    paused = false;
    setAction(null);
    stopSentinelObserver();
    setStatus("みんなの絵馬を読み込んでいます…", "loading");

    try {
      const db = await ensureDb();
      const snapshot = await db.ref(DB_PATH)
        .orderByChild("createdAt")
        .limitToLast(INITIAL)
        .once("value");
      const parsed = parseSnapshot(snapshot);

      seen.clear();
      grid.replaceChildren();
      const fresh = [];
      for (let i = parsed.entries.length - 1; i >= 0; i -= 1) {
        const entry = parsed.entries[i];
        if (seen.has(entry.id)) continue;
        seen.add(entry.id);
        fresh.push(entry);
      }
      appendCards(fresh);

      count = fresh.length;
      boundary = parsed.nextBoundary;
      hasMore = parsed.rawCount >= INITIAL && Boolean(boundary);
      loaded = true;

      if (count === 0) {
        setStatus("まだ絵馬がありません。最初の一枚を飾ってみましょう。", "empty");
        hasMore = false;
        setAction(null);
      } else if (hasMore) {
        setStatus();
        if (supportsObserver) setupSentinelObserver();
        else setAction("more");
      } else {
        setStatus("すべての絵馬を表示しました。", "end");
        setAction(null);
      }
    } catch (error) {
      console.warn("みんなの絵馬の読み込みに失敗しました。", error);
      loaded = false;
      setStatus("みんなの絵馬を読み込めませんでした。時間をおいて再読み込みしてください。", "error");
      setAction("retry-initial");
    } finally {
      loading = false;
      if (loaded && hasMore && !paused) {
        if (!supportsObserver) setAction("more");
        else window.requestAnimationFrame(maybeAutoLoad);
      }
    }
  }

  async function loadMore() {
    if (loading || !loaded || !hasMore || !boundary) return;
    loading = true;
    paused = false;
    setAction(null);
    setStatus("さらに読み込んでいます…", "loading");

    try {
      const db = await ensureDb();
      const snapshot = await db.ref(DB_PATH)
        .orderByChild("createdAt")
        .endAt(boundary.createdAt, boundary.id)
        .limitToLast(PAGE_LIMIT)
        .once("value");
      const parsed = parseSnapshot(snapshot);

      const fresh = [];
      for (let i = parsed.entries.length - 1; i >= 0; i -= 1) {
        const entry = parsed.entries[i];
        if (seen.has(entry.id)) continue;
        seen.add(entry.id);
        fresh.push(entry);
      }
      appendCards(fresh);

      count += fresh.length;
      if (parsed.nextBoundary) boundary = parsed.nextBoundary;
      hasMore = parsed.rawCount >= PAGE_LIMIT && fresh.length > 0;

      if (hasMore) {
        setStatus();
        if (!supportsObserver) setAction("more");
      } else {
        stopSentinelObserver();
        setAction(null);
        if (count === 0) {
          setStatus("まだ絵馬がありません。最初の一枚を飾ってみましょう。", "empty");
        } else {
          setStatus("すべての絵馬を表示しました。", "end");
        }
      }
    } catch (error) {
      console.warn("みんなの絵馬の続きを読み込めませんでした。", error);
      paused = true;
      setStatus("続きを読み込めませんでした。時間をおいて再読み込みしてください。", "error");
      setAction("retry-more");
    } finally {
      loading = false;
      if (hasMore && !paused) {
        if (!supportsObserver) setAction("more");
        else window.requestAnimationFrame(maybeAutoLoad);
      }
    }
  }

  retry?.addEventListener("click", () => {
    if (loading) return;
    if (actionMode === "more") {
      setAction(null);
      requestMore();
    } else if (actionMode === "retry-initial") {
      loadInitial();
    } else if (actionMode === "retry-more") {
      paused = false;
      setAction(null);
      loadMore();
    }
  });

  function start() {
    if (started) return;
    started = true;
    if (startObserver) {
      startObserver.disconnect();
      startObserver = null;
    }
    loadInitial();
  }

  if (root && supportsObserver) {
    startObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) start();
    }, { rootMargin: `${FEED_AUTO_LOAD_MARGIN}px 0px` });
    startObserver.observe(root);
  } else {
    start();
  }

  return {
    setStatus,
    refresh() {
      if (loading) return;
      loadInitial();
    }
  };
}
