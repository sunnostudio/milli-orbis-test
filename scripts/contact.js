/* ============================================
   ContactHub: お問い合わせ集結ハブ送信基盤
   - 2系統 (service/millidex) を共有 Firebase の contactQueue へ push
   - 未ログイン可 + honeypot + 1分1件制限。仕様は docs/contact-hub.md
   - モーダルUIは acct-overlay/acct-box 意匠を流用し本JS内で生成
   ============================================ */
(function () {
  "use strict";

  var QUEUE = "contactQueue";
  var LIVE_QUEUE = "sightingsLive"; // 有志マップ即時反映用（公開読取・連絡先なし）
  var RATE_KEY = "milli-contact-last";
  var RATE_MS = 60000;
  var TARGETS = ["orbis", "unishare", "games", "other", "map", "goods"];
  var TARGET_LABEL = { orbis: "Milli Orbis", unishare: "Milli Unishare", games: "Milli Games", other: "その他", map: "有志マップ", goods: "過去グッズ申請" };
  var KINDS = ["request", "bug", "remove", "other"];
  var KIND_LABEL = { request: "追加依頼", bug: "バグ報告", remove: "削除依頼", other: "その他" };
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var DISCLAIMER = "※ 内容によっては対応できない場合があります。あらかじめご了承ください。";
  var PREFS = ["北海道","青森県","岩手県","宮城県","秋田県","山形県","福島県","茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県","新潟県","富山県","石川県","福井県","山梨県","長野県","岐阜県","静岡県","愛知県","三重県","滋賀県","京都府","大阪府","兵庫県","奈良県","和歌山県","鳥取県","島根県","岡山県","広島県","山口県","徳島県","香川県","愛媛県","高知県","福岡県","佐賀県","長崎県","熊本県","大分県","宮崎県","鹿児島県","沖縄県"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function trimStr(s, n) { s = String(s == null ? "" : s).trim(); return s.length > n ? s.slice(0, n) : s; }
  function getUid() {
    try { if (typeof getMilliproUid === "function") { var u = getMilliproUid(); if (u) return u; } } catch (e) {}
    try {
      var ud = JSON.parse(localStorage.getItem("millipro_userdata") || "null");
      if (ud && ud.playerId) return "pid:" + ud.playerId;
    } catch (e) {}
    return null;
  }
  function db() {
    try {
      if (typeof initFirebase === "function") initFirebase();
      if (typeof firebase === "undefined" || !firebase.apps || !firebase.apps.length) return null;
      return firebase.database();
    } catch (e) { return null; }
  }
  function rateBlocked() {
    try {
      var last = parseInt(localStorage.getItem(RATE_KEY) || "0", 10);
      return Date.now() - last < RATE_MS;
    } catch (e) { return false; }
  }
  function markSent() { try { localStorage.setItem(RATE_KEY, String(Date.now())); } catch (e) {} }

  /* ---------- 下書き自動保存（誤操作の入力消失対策。送信成功で削除） ---------- */
  function draftKey(entry) { return "milli-contact-draft-" + entry; }
  function saveDraft(entry, obj) {
    try { localStorage.setItem(draftKey(entry), JSON.stringify(obj || {})); } catch (e) {}
  }
  function loadDraft(entry) {
    try { return JSON.parse(localStorage.getItem(draftKey(entry)) || "{}") || {}; } catch (e) { return {}; }
  }
  function clearDraft(entry) { try { localStorage.removeItem(draftKey(entry)); } catch (e) {} }
  function collectFields(root) {
    var o = {};
    try {
      root.querySelectorAll("[data-f]").forEach(function (el) {
        var k = el.getAttribute("data-f");
        if (k && k !== "company") o[k] = el.value;
      });
    } catch (e) {}
    return o;
  }
  function restoreFields(root, vals) {
    if (!vals) return;
    try {
      root.querySelectorAll("[data-f]").forEach(function (el) {
        var k = el.getAttribute("data-f");
        if (k && k !== "company" && vals[k] != null) el.value = vals[k];
      });
    } catch (e) {}
  }

  /* 都道府県庁所在地（ジオコーディング失敗時のフォールバック） */
  var PREF_CAP = {
    "北海道": [43.06, 141.35], "青森県": [40.82, 140.74], "岩手県": [39.70, 141.15],
    "宮城県": [38.27, 141.00], "秋田県": [39.72, 140.10], "山形県": [38.24, 140.36],
    "福島県": [37.75, 140.47], "茨城県": [36.37, 140.47], "栃木県": [36.56, 139.88],
    "群馬県": [36.39, 139.06], "埼玉県": [35.86, 139.65], "千葉県": [35.61, 140.12],
    "東京都": [35.69, 139.69], "神奈川県": [35.45, 139.64], "新潟県": [37.92, 139.04],
    "富山県": [36.70, 137.21], "石川県": [36.56, 136.66], "福井県": [36.06, 136.22],
    "山梨県": [35.66, 138.57], "長野県": [36.65, 138.18], "岐阜県": [35.42, 136.76],
    "静岡県": [34.98, 138.38], "愛知県": [35.18, 136.91], "三重県": [34.72, 136.51],
    "滋賀県": [35.02, 135.87], "京都府": [35.01, 135.77], "大阪府": [34.69, 135.50],
    "兵庫県": [34.69, 135.18], "奈良県": [34.69, 135.81], "和歌山県": [34.23, 135.17],
    "鳥取県": [35.50, 134.24], "島根県": [35.47, 133.05], "岡山県": [34.66, 133.92],
    "広島県": [34.39, 132.46], "山口県": [34.19, 131.47], "徳島県": [34.07, 134.56],
    "香川県": [34.34, 134.04], "愛媛県": [33.84, 132.77], "高知県": [33.56, 133.53],
    "福岡県": [33.61, 130.42], "佐賀県": [33.25, 130.30], "長崎県": [32.75, 129.88],
    "熊本県": [32.80, 130.71], "大分県": [33.24, 131.61], "宮崎県": [31.91, 131.42],
    "鹿児島県": [31.56, 130.56], "沖縄県": [26.21, 127.68]
  };

  /* 店舗名＋都道府県をジオコーディング。失敗時は県庁所在地、両方なければ null */
  function geocodeShop(shop, pref) {
    var cap = PREF_CAP[pref] ? { lat: PREF_CAP[pref][0], lng: PREF_CAP[pref][1] } : null;
    try {
      if (typeof fetch === "undefined") return Promise.resolve(cap);
      var q = ((shop || "") + " " + (pref || "")).trim();
      if (!q) return Promise.resolve(cap);
      var url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=jp&q=" + encodeURIComponent(q);
      var done = false, timer = null;
      return new Promise(function (resolve) {
        timer = setTimeout(function () { if (!done) { done = true; resolve(cap); } }, 8000);
        fetch(url, { headers: { "Accept": "application/json" } }).then(function (r) {
          if (done) return null;
          return r.ok ? r.json() : null;
        }).then(function (j) {
          if (done) return;
          done = true; clearTimeout(timer);
          if (j && j[0] && isFinite(parseFloat(j[0].lat)) && isFinite(parseFloat(j[0].lon))) {
            resolve({ lat: parseFloat(j[0].lat), lng: parseFloat(j[0].lon) });
          } else resolve(cap);
        }).catch(function () { if (!done) { done = true; clearTimeout(timer); resolve(cap); } });
      });
    } catch (e) { return Promise.resolve(cap); }
  }

  /* 送信本体。成功時 {ok:true}、失敗時 {ok:false, error} を返す */
  function pushContact(entry, target, d) {
    d = d || {};
    if (d.company) return Promise.resolve({ ok: false, error: "spam" });
    if (entry !== "service" && entry !== "millidex") return Promise.resolve({ ok: false, error: "entry" });
    if (TARGETS.indexOf(target) === -1) return Promise.resolve({ ok: false, error: "target" });
    var body = trimStr(d.body, 2000);
    if (!body) return Promise.resolve({ ok: false, error: "empty" });
    if (rateBlocked()) return Promise.resolve({ ok: false, error: "rate" });
    var kind = "other", email = null;
    if (entry === "service") {
      kind = KINDS.indexOf(d.kind) >= 0 ? d.kind : "other";
      email = trimStr(d.email, 200);
      if (!email) return Promise.resolve({ ok: false, error: "emailRequired" });
      if (!EMAIL_RE.test(email)) return Promise.resolve({ ok: false, error: "email" });
    }
    var fields = {};
    ["shop", "pref", "date", "item", "member", "url", "image", "price", "period"].forEach(function (k) {
      if (d[k] != null && String(d[k]).trim() !== "") fields[k] = trimStr(d[k], 200);
    });
    if (target === "map" && (!fields.shop || !fields.pref || !fields.item)) {
      return Promise.resolve({ ok: false, error: "required" });
    }
    if (target === "goods" && !fields.item) return Promise.resolve({ ok: false, error: "required" });
    if (entry === "millidex" && target === "map") {
      // 有志マップは承認なし即時反映：公開ノードへ（連絡先・uid・UAは送らない）
      return geocodeShop(fields.shop, fields.pref).then(function (ll) {
        if (!ll) return { ok: false, error: "db" };
        var database2 = db();
        if (!database2) return { ok: false, error: "unavailable" };
        var rec2 = {
          entry: "millidex", target: "map",
          place: fields.shop, prefecture: fields.pref,
          date: fields.date || null, item: fields.item,
          memberId: fields.member || null, body: body,
          lat: ll.lat, lng: ll.lng, createdAt: Date.now()
        };
        return database2.ref(LIVE_QUEUE).push(rec2).then(function () {
          markSent();
          return { ok: true };
        }).catch(function () {
          return { ok: false, error: "db" };
        });
      });
    }
    var database = db();
    if (!database) return Promise.resolve({ ok: false, error: "unavailable" });
    var rec = {
      entry: entry, target: target,
      kind: entry === "service" ? kind : null,
      email: email,
      serviceNote: trimStr(d.serviceNote, 100) || null,
      subject: trimStr(d.subject, 100) || null,
      body: body, fields: fields,
      contact: entry === "service" ? (trimStr(d.xAccount, 200) || null) : (trimStr(d.contact, 200) || null),
      uid: getUid(), status: "pending", createdAt: Date.now(),
    };
    try { rec.ua = String(navigator.userAgent || "").slice(0, 120); } catch (e) {}
    return database.ref(QUEUE).push(rec).then(function () {
      markSent();
      return { ok: true };
    }).catch(function () {
      return { ok: false, error: "db" };
    });
  }

  var ERR_MSG = {
    spam: "送信できませんでした。",
    entry: "種別エラーです。開き直してお試しください。",
    target: "選択エラーです。開き直してお試しください。",
    empty: "本文を入力してください。",
    emailRequired: "メールアドレスを入力してください（迷惑行為防止のため必須です）。",
    email: "メールアドレスの形式が正しくありません。",
    rate: "連続投稿は1分ほど空けてください。",
    required: "必須項目を入力してください。",
    unavailable: "送信基盤に接続できませんでした。時間をおいてお試しください。",
    db: "送信できませんでした（権限または通信）。時間をおいてお試しください。",
  };

  /* ---------- モーダルUI ---------- */
  var overlay = null, boxBody = null, current = null;

  function ensureOverlay() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.id = "contactModal";
    overlay.className = "acct-overlay";
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = '<div class="acct-box" role="dialog" aria-modal="true" style="max-width:520px">'
      + '<button type="button" class="acct-close" data-contact-close aria-label="閉じる">×</button>'
      + '<div id="contactBoxBody" style="padding:0 22px 18px;overflow-y:auto;max-height:80vh"></div></div>';
    document.body.appendChild(overlay);
    boxBody = overlay.querySelector("#contactBoxBody");
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay || e.target.closest("[data-contact-close]")) close();
    });
    // 入力のたびに下書き保存（再描画・誤クローズでの消失対策）
    overlay.addEventListener("input", persistModalDraft);
    overlay.addEventListener("change", persistModalDraft);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  }
  function open() { ensureOverlay(); overlay.classList.add("open"); overlay.setAttribute("aria-hidden", "false"); }
  function close() { if (overlay) { overlay.classList.remove("open"); overlay.setAttribute("aria-hidden", "true"); } }

  function persistModalDraft() {
    try {
      if (!current || !boxBody) return;
      var d = collectFields(boxBody);
      d._target = current.target;
      d._kind = current.kind;
      d._entry = current.entry;
      d._at = Date.now();
      saveDraft(current.entry, d);
    } catch (e) {}
  }

  function validServiceTarget(t) { return t === "orbis" || t === "unishare" || t === "games" || t === "other"; }
  function validKind(k) { return KINDS.indexOf(k) >= 0; }

  function newerDraft() {
    try {
      var a = loadDraft("service"), b = loadDraft("millidex");
      var cand = [];
      if (a && (a._entry === "service" || a._entry === "millidex")) cand.push(a);
      if (b && (b._entry === "service" || b._entry === "millidex")) cand.push(b);
      cand.sort(function (x, y) { return (y._at || 0) - (x._at || 0); });
      var t = cand[0];
      if (!t) return null;
      var e = t._entry, g = t._target;
      if (e === "service" && !validServiceTarget(g)) g = "orbis";
      if (e === "millidex" && g !== "map" && g !== "goods") g = "map";
      return { entry: e, target: g, kind: validKind(t._kind) ? t._kind : "other" };
    } catch (e) { return null; }
  }

  function pillRow(name, opts, sel) {
    return '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0" data-pills="' + name + '">'
      + opts.map(function (o) {
        return '<button type="button" class="cd-style-btn' + (o.v === sel ? " active" : "") + '" data-val="' + o.v + '" aria-pressed="' + (o.v === sel) + '" style="flex:1;min-width:100px">'
          + esc(o.t) + "</button>";
      }).join("") + "</div>";
  }

  function destBanner(label) {
    return '<div style="background:var(--accent-soft);border:2px solid var(--accent);border-radius:12px;padding:8px 14px;font-weight:900;margin:6px 0 4px">📮 送信先：' + esc(label) + '</div>';
  }

  function stepLabel(n, text, anchor) {
    return '<div style="font-weight:900;margin:14px 0 2px;font-size:.9rem"' + (anchor ? ' data-step="' + anchor + '"' : '') + '><span style="display:inline-block;background:var(--accent-deep);color:#fff;border-radius:999px;padding:1px 10px;margin-right:6px;font-size:.78rem">STEP ' + n + '</span>' + esc(text) + '</div>';
  }

  /* 次のSTEPへ自動スクロール（中央寄せ。モーダル内・ページ両対応） */
  function scrollToStep(root, name) {
    try {
      if (!root || !root.querySelector) return;
      var el = root.querySelector('[data-step="' + name + '"]');
      if (!el || !el.scrollIntoView) return;
      var smooth = true;
      try { smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
      el.scrollIntoView(smooth ? { behavior: "smooth", block: "center" } : { block: "center" });
    } catch (e) {}
  }
  function field(label, inner, hint) {
    return '<label style="display:block;margin:10px 0 2px;font-weight:800;font-size:.82rem">' + label + "</label>" + inner
      + (hint ? '<p class="acct-hint" style="margin:2px 0 0">' + hint + "</p>" : "");
  }
  function input(name, ph, val, type) {
    return '<input class="mo-field" data-f="' + name + '" type="' + (type || "text") + '" placeholder="' + esc(ph || "") + '" value="' + esc(val || "") + '">';
  }
  function textarea(name, ph, rows) {
    return '<textarea class="mo-field" data-f="' + name + '" placeholder="' + esc(ph || "") + '" rows="' + (rows || 4) + '"></textarea>';
  }
  function memberOptions() {
    var ms = (typeof MEMBERS !== "undefined" && MEMBERS.length) ? MEMBERS : (window.MEMBERS || []);
    return '<option value="">選択なし</option>' + ms.map(function (m) {
      return '<option value="' + esc(m.id) + '">' + esc(m.name || m.id) + "</option>";
    }).join("");
  }
  function collect() {
    var o = {};
    boxBody.querySelectorAll("[data-f]").forEach(function (el) { o[el.getAttribute("data-f")] = el.value; });
    var hp = boxBody.querySelector('[data-f="company"]');
    o.company = hp ? hp.value : "";
    return o;
  }
  function showMsg(kind, text) {
    var el = boxBody.querySelector("[data-contact-msg]");
    if (el) { el.textContent = text; el.style.color = kind === "err" ? "#c0392b" : "var(--accent-deep)"; }
  }

  function renderService(sel, keepKind) {
    sel = sel || "orbis";
    if (!keepKind && !current.kind) current.kind = "other";
    var kind = current.kind || "other";
    var svcs = [{ v: "orbis", t: "Milli Orbis" }, { v: "unishare", t: "Milli Unishare" }, { v: "games", t: "Milli Games" }, { v: "other", t: "その他" }];
    boxBody.innerHTML = '<h3 style="margin:0 0 4px">お問い合わせ <span style="font-size:.72rem;color:var(--muted)">全サービス共通窓口</span></h3>'
      + '<p class="acct-hint">内容は運営が確認します（返信が必要な場合はメールアドレスへ）。</p>'
      + stepLabel(1, "対象サービスを選ぶ", "target")
      + pillRow("target", svcs, sel)
      + destBanner(TARGET_LABEL[sel])
      + stepLabel(2, "種別を選ぶ", "kind")
      + kindPillsHtml(kind)
      + stepLabel(3, "内容を入力する", "form")
      + field("サイト名・サービス名" + (sel === "other" ? "（必須）" : "（「その他」の場合のみ）"), input("serviceNote", "例：○○（URLがあれば本文へ）"))
      + field("件名（任意）", input("subject", "例：誤字の報告"))
      + field("本文（必須）", textarea("body", "お問い合わせ内容を記入してください", 5))
      + field("メールアドレス（必須）", input("email", "例：name@example.com", "", "email"), "迷惑行為防止のため必須です。返信に使います。")
      + field("Xアカウント（任意）", input("xAccount", "例：@SunSunmachi"), "XのDMでの連絡を希望する方はご記入ください。")
      + '<input data-f="company" type="text" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;top:0" aria-hidden="true">'
      + '<p class="acct-hint" style="margin:8px 0 0">' + DISCLAIMER + '</p>'
      + '<p class="acct-msg" data-contact-msg></p>'
      + '<button type="button" class="btn" data-contact-send style="width:100%;justify-content:center">送信する</button>';
    wirePills("target", function (v) { renderService(v, true); scrollToStep(boxBody, "kind"); });
    wireKindPills();
    wireSend("service", function () { return { target: current.target }; });
    restoreFields(boxBody, loadDraft("service"));
  }

  function kindPillsHtml(kind) {
    return '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0" data-kindpills>'
      + KINDS.map(function (k) {
        return '<button type="button" class="cd-style-btn' + (k === kind ? " active" : "") + '" data-val="' + k + '" aria-pressed="' + (k === kind) + '" style="flex:1;min-width:100px">' + esc(KIND_LABEL[k]) + "</button>";
      }).join("") + "</div>";
  }

  function wireKindPills() {
    var wrap = boxBody.querySelector("[data-kindpills]");
    if (!wrap) return;
    wrap.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-val]");
      if (!b) return;
      current.kind = b.getAttribute("data-val");
      wrap.querySelectorAll("button[data-val]").forEach(function (x) { var on = x === b; x.classList.toggle("active", on); x.setAttribute("aria-pressed", String(on)); });
      scrollToStep(boxBody, "form");
    });
  }

  function renderMillidex(sel) {
    sel = sel || "map";
    boxBody.innerHTML = '<h3 style="margin:0 0 4px">MilliDexへのお問い合わせ</h3>'
      + '<p class="acct-hint">有志マップの目撃情報は即時公開されます。過去グッズの追加依頼は運営が確認後にサイトへ反映します。</p>'
      + stepLabel(1, "送信先を選ぶ", "target")
      + pillRow("target", [{ v: "map", t: "有志マップ" }, { v: "goods", t: "過去グッズ申請" }], sel)
      + destBanner(TARGET_LABEL[sel])
      + stepLabel(2, "内容を入力する", "form")
      + '<div data-area="form"></div>'
      + '<input data-f="company" type="text" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;top:0" aria-hidden="true">'
      + '<p class="acct-hint" style="margin:8px 0 0">' + DISCLAIMER + '</p>'
      + '<p class="acct-msg" data-contact-msg></p>'
      + '<button type="button" class="btn" data-contact-send style="width:100%;justify-content:center">送信する</button>';
    wirePills("target", function (v) { renderMillidex(v); scrollToStep(boxBody, "form"); });
    renderMillidexFields(sel);
    wireSend("millidex", function () { return { target: current.target }; });
    restoreFields(boxBody, loadDraft("millidex"));
  }

  function renderMillidexFields(sel) {
    var area = boxBody.querySelector('[data-area="form"]');
    if (!area) return;
    if (sel === "map") {
      area.innerHTML = field("店舗名（必須）", input("shop", "例：アニメイト池袋本店"))
        + field("都道府県（必須）", '<select class="mo-field" data-f="pref"><option value="">選択してください</option>'
          + PREFS.map(function (p) { return '<option value="' + p + '">' + p + "</option>"; }).join("") + "</select>")
        + field("目撃日（任意）", input("date", "例：2026-09-06", "", "date"))
        + field("グッズ名（必須）", input("item", "例：レトロポップver. 缶バッジ"))
        + field("タレント（任意）", '<select class="mo-field" data-f="member">' + memberOptions() + "</select>")
        + field("補足・コメント", textarea("body", "在庫状況・売場の場所など", 3))
        + '<p class="acct-hint" style="margin:2px 0 0">投稿はそのまま公開されます。個人情報は書かないでください。</p>';
    } else {
      area.innerHTML = field("グッズ名（必須）", input("item", "例：○○記念グッズ アクリルスタンド"))
        + field("公式商品URL（任意）", input("url", "https://…", "", "url"))
        + field("画像URL（任意）", input("image", "https://…", "", "url"))
        + field("金額（任意）", input("price", "例：1800", "", "number"))
        + field("販売時期（任意）", input("period", "例：2025年8月〜9月"))
        + field("補足", textarea("body", "販売場所・受注期間など分かる範囲で", 3))
        + field("連絡先（任意）", input("contact", "X IDやメール（返信が必要な場合のみ）"));
    }
  }

  function wirePills(name, onPick) {
    var wrap = boxBody.querySelector('[data-pills="' + name + '"]');
    if (!wrap) return;
    wrap.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-val]");
      if (!b) return;
      current.target = b.getAttribute("data-val");
      onPick(current.target);
    });
  }
  /* 送信完了ビュー（モーダル・ページ共通文面） */
  function doneButtonsHtml(kind) {
    if (kind === "modal") {
      return '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">'
        + '<button type="button" class="btn" data-done-close style="flex:1;min-width:140px;justify-content:center">閉じる</button>'
        + '<button type="button" class="btn" data-done-again style="flex:1;min-width:140px;justify-content:center">続けて送る</button></div>';
    }
    return '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">'
      + '<a href="index.html" class="btn" style="flex:1;min-width:140px;justify-content:center;text-decoration:none">ホームに戻る</a>'
      + '<button type="button" class="btn" data-done-again style="flex:1;min-width:140px;justify-content:center">続けて送る</button></div>'
      + '<div data-done-switch style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"></div>';
  }
  function doneHtml(kind) {
    return '<div style="text-align:center;padding:12px 4px">'
      + '<div style="font-size:2.4rem" aria-hidden="true">📮</div>'
      + '<h3 style="margin:8px 0 4px">送信しました</h3>'
      + '<p class="acct-hint">ありがとうございます。いただいた情報はサイト改善に活用します。<br>内容によってはご連絡する場合がありますが、すべてには対応できないことをご了承ください。</p>'
      + doneButtonsHtml(kind) + '</div>';
  }

  function wireSend(entry, getTarget) {
    var btn = boxBody.querySelector("[data-contact-send]");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var d = collect();
      var t = getTarget();
      if (entry === "service") d.kind = current.kind || "other";
      btn.disabled = true;
      showMsg("ok", "送信中…");
      pushContact(entry, t.target, d).then(function (r) {
        btn.disabled = false;
        if (r.ok) {
          clearDraft(entry);
          var keepEntry = entry, keepTarget = t.target, keepKind = current.kind;
          boxBody.innerHTML = doneHtml("modal");
          var bc = boxBody.querySelector("[data-done-close]");
          if (bc) bc.addEventListener("click", function () { close(); });
          var ba = boxBody.querySelector("[data-done-again]");
          if (ba) ba.addEventListener("click", function () {
            if (keepEntry === "service") { current = { entry: "service", target: keepTarget, kind: keepKind || "other" }; renderService(keepTarget, true); }
            else { current = { entry: "millidex", target: keepTarget }; renderMillidex(keepTarget); }
          });
        } else {
          showMsg("err", ERR_MSG[r.error] || ERR_MSG.db);
        }
      });
    });
  }

  function openService() {
    current = { entry: "service", target: "orbis", kind: "other" };
    try {
      var dr = loadDraft("service");
      if (validServiceTarget(dr._target)) current.target = dr._target;
      if (validKind(dr._kind)) current.kind = dr._kind;
    } catch (e) {}
    ensureOverlay(); renderService(current.target, true); open();
  }
  function openMillidex(preset) {
    current = { entry: "millidex", target: preset === "goods" ? "goods" : "map" };
    ensureOverlay(); renderMillidex(current.target); open();
  }

  /* ---------- フッター＋ドロワー注入 ---------- */
  function inject() {
    try {
      var footers = document.querySelectorAll("footer");
      footers.forEach(function (ft) {
        if (ft.querySelector("[data-contacthub]")) return;
        var p = document.createElement("p");
        p.className = "source-note";
        p.setAttribute("data-contacthub", "1");
        p.innerHTML = 'お問い合わせ: <a href="javascript:void(0)" data-ch="service">全サービス</a> ／ <a href="javascript:void(0)" data-ch="millidex">MilliDex（マップ・グッズ申請）</a>';
        ft.appendChild(p);
      });
      var navs = document.querySelectorAll("#mobileNav");
      navs.forEach(function (nv) {
        if (nv.querySelector("[data-contacthub]")) return;
        var label = document.createElement("div");
        label.className = "drawer-section-label";
        label.textContent = "お問い合わせ";
        var a1 = document.createElement("a");
        a1.href = "javascript:void(0)"; a1.setAttribute("data-ch", "service"); a1.textContent = "全サービスへのお問い合わせ";
        var a2 = document.createElement("a");
        a2.href = "javascript:void(0)"; a2.setAttribute("data-ch", "millidex"); a2.className = "mobile-sub"; a2.textContent = "MilliDex（マップ・グッズ申請）";
        var wrap = document.createElement("div");
        wrap.setAttribute("data-contacthub", "1");
        wrap.appendChild(label); wrap.appendChild(a1); wrap.appendChild(a2);
        nv.appendChild(wrap);
      });
      document.addEventListener("click", function (e) {
        var a = e.target.closest("[data-ch]");
        if (!a) return;
        e.preventDefault();
        var k = a.getAttribute("data-ch");
        if (k === "service") openService();
        else if (k === "millidex-map") openMillidex("map");
        else if (k === "millidex-goods") openMillidex("goods");
        else openMillidex();
      });
    } catch (e) {}
  }

  /* ---------- 直リンク限定オープン（テスト用。UI導線は出さない） ---------- */
  /* ?contact=service | millidex-map | millidex-goods | millidex */
  function openFromUrl() {
    var v = null;
    try { v = new URLSearchParams(location.search).get("contact"); } catch (e) {}
    if (!v) return;
    try {
      if (v === "service") openService();
      else if (v === "millidex-map") openMillidex("map");
      else if (v === "millidex-goods") openMillidex("goods");
      else if (v === "millidex") openMillidex();
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", openFromUrl);
  else openFromUrl();

  /* ---------- 専用ページ用インライン描画 ---------- */
  function renderPageForm(root, preset) {
    if (!root) return;
    var pg = { entry: "service", target: "orbis", kind: "other" };
    var hasEntrySrc = false, hasTargetSrc = false, urlKind = null, prefillBody = null;
    try {
      var q = new URLSearchParams(location.search);
      var qk = q.get("kind");
      if (validKind(qk)) urlKind = qk;
      var qb = q.get("body");
      if (qb) prefillBody = trimStr(qb, 2000);
      if (q.get("entry") === "service" || q.get("entry") === "millidex") { pg.entry = q.get("entry"); hasEntrySrc = true; }
      var qt = q.get("target");
      if (qt === "map" || qt === "goods") { pg.entry = "millidex"; pg.target = qt; hasEntrySrc = true; hasTargetSrc = true; }
      else if (qt === "orbis" || qt === "unishare" || qt === "games" || qt === "other") { pg.entry = "service"; pg.target = qt; hasEntrySrc = true; hasTargetSrc = true; }
      if (preset) {
        if (preset.entry === "service" || preset.entry === "millidex") { pg.entry = preset.entry; hasEntrySrc = true; }
        if (preset.target && TARGETS.indexOf(preset.target) >= 0) { pg.target = preset.target; hasTargetSrc = true; }
      }
      if (!hasEntrySrc) {
        var best = newerDraft();
        if (best) {
          pg.entry = best.entry; pg.kind = best.kind;
          if (!hasTargetSrc) pg.target = best.target;
        }
      } else if (!hasTargetSrc) {
        var d0 = loadDraft(pg.entry);
        if (pg.entry === "service" && validServiceTarget(d0._target)) pg.target = d0._target;
        if (pg.entry === "millidex" && (d0._target === "map" || d0._target === "goods")) pg.target = d0._target;
        if (validKind(d0._kind)) pg.kind = d0._kind;
      }
      if (pg.entry === "service" && (pg.target === "map" || pg.target === "goods")) pg.target = "orbis";
      if (pg.entry === "millidex" && pg.target !== "map" && pg.target !== "goods") pg.target = "map";
      if (urlKind && pg.entry === "service") pg.kind = urlKind;
    } catch (e) {}
    function persistPageDraft() {
      try {
        var d = collectFields(root);
        d._entry = pg.entry; d._target = pg.target; d._kind = pg.kind;
        d._at = Date.now();
        saveDraft(pg.entry, d);
      } catch (e2) {}
    }
    try {
      if (root.dataset && !root.dataset.chDraftBound) {
        root.dataset.chDraftBound = "1";
        root.addEventListener("input", persistPageDraft);
        root.addEventListener("change", persistPageDraft);
      }
    } catch (e) {}
    function mergeKeep(keep) {
      try {
        var d = loadDraft(pg.entry);
        var out = {};
        for (var k in d) if (k.charAt(0) !== "_" && d[k] != null) out[k] = d[k];
        for (var k2 in keep) if (keep[k2] !== "" && keep[k2] != null) out[k2] = keep[k2];
        return out;
      } catch (e) { return keep; }
    }
    function pgTargets() {
      return pg.entry === "service"
        ? [{ v: "orbis", t: "Milli Orbis" }, { v: "unishare", t: "Milli Unishare" }, { v: "games", t: "Milli Games" }, { v: "other", t: "その他" }]
        : [{ v: "map", t: "有志マップ" }, { v: "goods", t: "過去グッズ申請" }];
    }
    function pgFields() {
      if (pg.entry === "millidex") {
        if (pg.target === "map") {
          return field("店舗名（必須）", input("shop", "例：アニメイト池袋本店"))
            + field("都道府県（必須）", '<select class="mo-field" data-f="pref"><option value="">選択してください</option>'
              + PREFS.map(function (p) { return '<option value="' + p + '">' + p + "</option>"; }).join("") + "</select>")
            + field("目撃日（任意）", input("date", "例：2026-09-06", "", "date"))
            + field("グッズ名（必須）", input("item", "例：レトロポップver. 缶バッジ"))
            + field("タレント（任意）", '<select class="mo-field" data-f="member">' + memberOptions() + "</select>")
            + field("補足・コメント", textarea("body", "在庫状況・売場の場所など", 3))
            + '<p class="acct-hint" style="margin:2px 0 0">投稿はそのまま公開されます。個人情報は書かないでください。</p>';
        }
        return field("グッズ名（必須）", input("item", "例：○○記念グッズ アクリルスタンド"))
          + field("公式商品URL（任意）", input("url", "https://…", "", "url"))
          + field("画像URL（任意）", input("image", "https://…", "", "url"))
          + field("金額（任意）", input("price", "例：1800", "", "number"))
          + field("販売時期（任意）", input("period", "例：2025年8月〜9月"))
          + field("補足", textarea("body", "販売場所・受注期間など分かる範囲で", 3))
          + field("連絡先（任意）", input("contact", "X IDやメール（返信が必要な場合のみ）"));
      }
      return (pg.target === "other" ? field("サイト名・サービス名", input("serviceNote", "例：○○（URLがあれば本文へ）")) : "")
        + field("件名（任意）", input("subject", "例：誤字の報告"))
        + field("本文（必須）", textarea("body", "お問い合わせ内容を記入してください", 5))
        + field("メールアドレス（必須）", input("email", "例：name@example.com", "", "email"), "迷惑行為防止のため必須です。返信に使います。")
        + field("Xアカウント（任意）", input("xAccount", "例：@SunSunmachi"), "XのDMでの連絡を希望する方はご記入ください。");
    }
    function snapshot() {
      var o = {};
      try { root.querySelectorAll("[data-f]").forEach(function (el) { o[el.getAttribute("data-f")] = el.value; }); } catch (e) {}
      return o;
    }
    function restore(o) {
      try {
        root.querySelectorAll("[data-f]").forEach(function (el) {
          var k = el.getAttribute("data-f");
          if (o[k] != null && k !== "company") el.value = o[k];
        });
      } catch (e) {}
    }
    function pgMsg(kind, text) {
      var el = root.querySelector("[data-pg-msg]");
      if (el) { el.textContent = text; el.style.color = kind === "err" ? "#c0392b" : "var(--accent-deep)"; }
    }
    function entryTabsHtml() {
      var tabs = [
        { v: "service", t: "全サービス", d: "バグ報告・要望・削除依頼など" },
        { v: "millidex", t: "MilliDex", d: "マップ目撃情報・グッズ追加申請" }
      ];
      return '<div style="display:flex;gap:10px;flex-wrap:wrap;margin:8px 0">'
        + tabs.map(function (o) {
          return '<button type="button" class="cd-style-btn' + (o.v === pg.entry ? " active" : "") + '" data-pg-entry="' + o.v + '" aria-pressed="' + (o.v === pg.entry) + '" style="flex:1;min-width:150px;padding:12px 10px;line-height:1.6">'
            + '<span style="display:block;font-size:1.02rem">📋 ' + esc(o.t) + '</span>'
            + '<span style="display:block;font-size:.72rem;font-weight:700;opacity:.85">' + esc(o.d) + '</span></button>';
        }).join("") + "</div>";
    }
    function draw() {
      var keep = snapshot();
      root.innerHTML = stepLabel(1, "窓口を選ぶ", "entry")
        + entryTabsHtml()
        + stepLabel(2, "送信先を選ぶ", "targets")
        + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">'
        + pgTargets().map(function (o) {
          return '<button type="button" class="cd-style-btn' + (o.v === pg.target ? " active" : "") + '" data-pg-target="' + o.v + '" aria-pressed="' + (o.v === pg.target) + '" style="flex:1;min-width:100px">' + esc(o.t) + "</button>";
        }).join("") + "</div>"
        + destBanner(TARGET_LABEL[pg.target])
        + (pg.entry === "service" ? stepLabel(3, "種別を選ぶ", "kind") + kindPillsHtml(pg.kind) + stepLabel(4, "内容を入力する", "form") : stepLabel(3, "内容を入力する", "form"))
        + pgFields()
        + '<input data-f="company" type="text" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;top:0" aria-hidden="true">'
        + '<p class="acct-hint" style="margin:8px 0 0">' + DISCLAIMER + '</p>'
        + '<p class="acct-msg" data-pg-msg></p>'
        + '<button type="button" class="btn" data-pg-send style="width:100%;justify-content:center">送信する</button>';
      restore(mergeKeep(keep));
      if (prefillBody) {
        var bodyField = root.querySelector('[data-f="body"]');
        if (bodyField) {
          bodyField.value = prefillBody;
          prefillBody = null;
        }
      }
      root.querySelectorAll("[data-pg-entry]").forEach(function (b) {
        b.addEventListener("click", function () {
          pg.entry = b.getAttribute("data-pg-entry");
          pg.target = pg.entry === "service" ? "orbis" : "map";
          draw();
          scrollToStep(root, "targets");
        });
      });
      root.querySelectorAll("[data-pg-target]").forEach(function (b) {
        b.addEventListener("click", function () {
          pg.target = b.getAttribute("data-pg-target");
          draw();
          scrollToStep(root, pg.entry === "service" ? "kind" : "form");
        });
      });
      var kw = root.querySelector("[data-kindpills]");
      if (kw) kw.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-val]");
        if (!b) return;
        pg.kind = b.getAttribute("data-val");
        kw.querySelectorAll("button[data-val]").forEach(function (x) { var on = x === b; x.classList.toggle("active", on); x.setAttribute("aria-pressed", String(on)); });
        scrollToStep(root, "form");
      });
      var btn = root.querySelector("[data-pg-send]");
      if (btn) btn.addEventListener("click", function () {
        var d = {};
        try { root.querySelectorAll("[data-f]").forEach(function (el) { d[el.getAttribute("data-f")] = el.value; }); } catch (e) {}
        d.kind = pg.kind || "other";
        btn.disabled = true;
        pgMsg("ok", "送信中…");
        pushContact(pg.entry, pg.target, d).then(function (r) {
          btn.disabled = false;
          if (r.ok) {
            clearDraft(pg.entry);
            var keepEntry = pg.entry, keepTarget = pg.target, keepKind = pg.kind;
            root.innerHTML = doneHtml("page");
            var sw = root.querySelector("[data-done-switch]");
            if (sw) {
              sw.innerHTML = (keepEntry === "service"
                ? '<button type="button" class="btn btn-ghost" data-done-goto="millidex-map" style="flex:1;min-width:140px;justify-content:center">有志マップを送る</button>'
                  + '<button type="button" class="btn btn-ghost" data-done-goto="millidex-goods" style="flex:1;min-width:140px;justify-content:center">過去グッズを申請する</button>'
                : '<button type="button" class="btn btn-ghost" data-done-goto="service" style="flex:1;min-width:140px;justify-content:center">全サービスにも送る</button>');
              sw.querySelectorAll("[data-done-goto]").forEach(function (g) {
                g.addEventListener("click", function () {
                  var v = g.getAttribute("data-done-goto");
                  if (v === "service") { pg.entry = "service"; pg.target = "orbis"; }
                  else { pg.entry = "millidex"; pg.target = v === "millidex-goods" ? "goods" : "map"; }
                  draw();
                });
              });
            }
            var ba = root.querySelector("[data-done-again]");
            if (ba) ba.addEventListener("click", function () {
              pg.entry = keepEntry; pg.target = keepTarget; pg.kind = keepKind || "other";
              draw();
            });
            try { root.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {}
          } else {
            pgMsg("err", ERR_MSG[r.error] || ERR_MSG.db);
          }
        });
      });
    }
    draw();
  }

  window.ContactHub = { openService: openService, openMillidex: openMillidex, push: pushContact, inject: inject, renderPageForm: renderPageForm };
})();
