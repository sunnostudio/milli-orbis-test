/* ============================================================
   ミリプロ2026年 歌唱楽曲ランキング（非公式集計）
   - ranking-data.js の RANKING_DATA を描画
   - タブ切替 / 検索 / メンバー絞り込み / もっと見る
   ============================================================ */
(function () {
  "use strict";

  var D = window.RANKING_DATA;
  var listEl = document.getElementById("rkList");
  if (!listEl) return;

  if (!D) {
    listEl.innerHTML = '<p class="rk-empty">ランキングデータを読み込めませんでした。</p>';
    return;
  }

  var UNISHARE_BASE = "https://milli-unishare.pages.dev/";
  var SEP = "\u001f";
  var PAGE_SIZE = 10;
  var PAGE_STEP = 20;

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function tr(key, fallback, vars) {
    var s = fallback;
    try {
      if (typeof T === "function") {
        var v = T(key, vars);
        if (v && v !== key) return v;
      }
    } catch (e) {}
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        s = String(s).replace(new RegExp("\\{" + k + "\\}", "g"), vars[k]);
      });
    }
    return s;
  }

  function fmtNum(n) {
    return String(Number(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function fmtTs(sec) {
    var n = Number(sec || 0);
    if (!n) return "";
    var m = Math.floor(n / 60);
    var s = n % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function fmtDate(d) {
    return String(d || "").replace(/-/g, ".");
  }

  function searchNorm(s) {
    return String(s || "")
      .normalize("NFKC")
      .replace(/[\u30A1-\u30F6]/g, function (c) {
        return String.fromCharCode(c.charCodeAt(0) - 0x60);
      })
      .toLowerCase()
      .replace(/[\s\u3000]+/g, "");
  }

  var memberObjects = (typeof MEMBERS !== "undefined" && Array.isArray(MEMBERS))
    ? MEMBERS
    : (Array.isArray(window.MEMBERS) ? window.MEMBERS : []);

  function findMemberByName(name) {
    for (var i = 0; i < memberObjects.length; i++) {
      if (memberObjects[i].name === name) return memberObjects[i];
    }
    return null;
  }

  function findMemberById(id) {
    for (var i = 0; i < memberObjects.length; i++) {
      if (memberObjects[i].id === id) return memberObjects[i];
    }
    return null;
  }

  function displayMemberName(m) {
    if (!m) return "";
    try {
      if (typeof mName === "function") return mName(m);
    } catch (e) {}
    return m.name || m.nameEn || "";
  }

  var memberByNameCache = Object.create(null);
  function memberInfoByName(name) {
    if (memberByNameCache[name]) return memberByNameCache[name];
    var m = findMemberByName(name);
    var info = {
      name: m ? displayMemberName(m) : name,
      color: m && m.color ? m.color : "#75b1c0"
    };
    memberByNameCache[name] = info;
    return info;
  }

  var memberByIdCache = Object.create(null);
  function memberInfoById(id) {
    if (id === "official") {
      return { name: tr("ranking.officialLabel", "ミリプロ公式"), color: "#8b7aa8" };
    }
    if (memberByIdCache[id]) return memberByIdCache[id];
    var m = findMemberById(id);
    var info = m
      ? { name: displayMemberName(m), color: m.color || "#75b1c0" }
      : { name: id || "official", color: "#75b1c0" };
    memberByIdCache[id] = info;
    return info;
  }

  /* ---------- データ整形 ---------- */
  var datasets = {
    overall: (D.overall || []).map(function (r) {
      return { rank: r[0], song: r[1], artist: r[2], isVocaloid: !!r[3], performances: r[4], videos: r[5], members: r[6] };
    }),
    vocaloid: (D.vocaloid || []).map(function (r) {
      return { rank: r[0], song: r[1], artist: r[2], isVocaloid: true, performances: r[3], videos: r[4], members: r[5] };
    }),
    short_vocaloid: (D.short_vocaloid || []).map(function (r) {
      return { rank: r[0], song: r[1], artist: r[2], isVocaloid: true, performances: r[3], videos: r[4], members: r[5] };
    }),
    by_member: (D.by_member || []).map(function (r) {
      return { member: r[0], rankInMember: r[1], song: r[2], artist: r[3], performances: r[4] };
    }),
    official_reference: (D.official_reference || []).map(function (r) {
      return { rank: r[0], song: r[1], artist: r[2], isVocaloid: !!r[3], performances: r[4], videos: r[5], members: r[6] };
    })
  };

  var members = D.members || [];
  var memberOrder = Object.create(null);
  members.forEach(function (name, i) { memberOrder[name] = i; });

  var memberCounts = Object.create(null);
  (D.by_member || []).forEach(function (r) {
    memberCounts[r[0]] = (memberCounts[r[0]] || 0) + 1;
  });

  datasets.by_member.sort(function (a, b) {
    var ao = memberOrder[a.member] !== undefined ? memberOrder[a.member] : 999;
    var bo = memberOrder[b.member] !== undefined ? memberOrder[b.member] : 999;
    if (ao !== bo) return ao - bo;
    return a.rankInMember - b.rankInMember;
  });

  // 曲（曲名＋アーティスト）ごとの歌唱メンバー一覧
  var membersBySong = Object.create(null);
  datasets.by_member.forEach(function (row) {
    var key = row.song + SEP + row.artist;
    if (!membersBySong[key]) membersBySong[key] = [];
    if (membersBySong[key].indexOf(row.member) === -1) membersBySong[key].push(row.member);
  });

  function songKey(item) {
    return item.song + SEP + item.artist;
  }

  function buildHay(item, tab) {
    var parts = [item.song, item.artist];
    if (tab === "by_member") {
      parts.push(item.member);
      var mi = memberInfoByName(item.member);
      parts.push(mi.name);
    } else {
      var mlist = membersBySong[songKey(item)] || [];
      for (var i = 0; i < mlist.length; i++) {
        parts.push(mlist[i]);
        parts.push(memberInfoByName(mlist[i]).name);
      }
      var key = songKey(item);
      var links = D.links && D.links[key];
      if (links && links.length) {
        for (var j = 0; j < links.length; j++) {
          var li = memberInfoById(links[j][2]);
          if (li && li.name) parts.push(li.name);
        }
      }
    }
    return searchNorm(parts.join(" "));
  }

  Object.keys(datasets).forEach(function (tab) {
    datasets[tab].forEach(function (item) {
      item._hay = buildHay(item, tab);
    });
  });

  /* ---------- 初期表示・集計値 ---------- */
  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }

  var meta = D.meta || {};
  var totals = meta.totals || {};
  setText("rkAsOf", meta.as_of || "2026-12-30 10:52 UTC");
  setText("rkNoteAsOf", meta.as_of || "2026-12-30 10:52 UTC");
  setText("rkPeriod", meta.period || "2026-01-01〜2026-12-30");
  setText("rkScope", meta.scope || "ミリプロ タレント12チャンネル（公式・公式切り抜きチャンネルは別枠）");
  setText("rkStatSongs", fmtNum(totals.songs != null ? totals.songs : datasets.overall.length));
  setText("rkStatPerformances", fmtNum(totals.performances != null ? totals.performances : 0));
  setText("rkStatVocaloid", fmtNum(totals.vocaloid_songs != null ? totals.vocaloid_songs : datasets.vocaloid.length));
  setText("rkStatShort", fmtNum(datasets.short_vocaloid.length));
  setText("rkStatMemberRows", fmtNum(datasets.by_member.length));
  setText("rkStatOfficial", fmtNum(datasets.official_reference.length));

  setText("rkTabCountOverall", fmtNum(datasets.overall.length));
  setText("rkTabCountVocaloid", fmtNum(datasets.vocaloid.length));
  setText("rkTabCountShort", fmtNum(datasets.short_vocaloid.length));
  setText("rkTabCountMember", fmtNum(datasets.by_member.length));
  setText("rkTabCountOfficial", fmtNum(datasets.official_reference.length));

  /* ---------- コントロール ---------- */
  var searchEl = $("rkSearch");
  var memberSelect = $("rkMemberSelect");
  var chipsEl = $("rkMemberChips");
  var countEl = $("rkCount");
  var activeNoteEl = $("rkActiveNote");
  var emptyEl = $("rkEmpty");
  var moreEl = $("rkMore");
  var tabEls = Array.prototype.slice.call(document.querySelectorAll(".rk-tab"));

  var state = {
    tab: "overall",
    q: "",
    member: "",
    filtered: [],
    shown: 0
  };

  function populateMemberSelect() {
    if (!memberSelect) return;
    members.forEach(function (name) {
      var opt = document.createElement("option");
      opt.value = name;
      var info = memberInfoByName(name);
      var count = memberCounts[name] || 0;
      var en = false;
      try { en = window.milliLang && window.milliLang.get() === "en"; } catch (e) {}
      opt.textContent = en
        ? info.name + " (" + fmtNum(count) + ")"
        : info.name + "（" + fmtNum(count) + "）";
      memberSelect.appendChild(opt);
    });
  }

  function renderChips() {
    if (!chipsEl) return;
    var html = '<button type="button" class="rk-member-chip-btn" data-member="" style="--mc:var(--accent-deep)">' +
      esc(tr("ranking.allMembers", "すべてのメンバー")) +
      ' <span class="rk-chip-count">' + fmtNum(datasets.by_member.length) + "</span></button>";
    members.forEach(function (name) {
      var info = memberInfoByName(name);
      html += '<button type="button" class="rk-member-chip-btn" data-member="' + esc(name) + '" style="--mc:' + esc(info.color) + '">' +
        '<span class="rk-chip-dot" aria-hidden="true"></span>' +
        esc(info.name) +
        ' <span class="rk-chip-count">' + fmtNum(memberCounts[name] || 0) + "</span></button>";
    });
    chipsEl.innerHTML = html;
  }

  function updateChipsActive() {
    if (!chipsEl) return;
    var btns = chipsEl.querySelectorAll(".rk-member-chip-btn");
    for (var i = 0; i < btns.length; i++) {
      var active = (btns[i].getAttribute("data-member") || "") === state.member;
      btns[i].classList.toggle("is-active", active);
      btns[i].setAttribute("aria-pressed", active ? "true" : "false");
    }
  }

  function updateTabs() {
    tabEls.forEach(function (btn) {
      var active = btn.getAttribute("data-tab") === state.tab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    if (chipsEl) chipsEl.hidden = state.tab !== "by_member";
    updateChipsActive();
  }

  function tabNote() {
    var len = state.filtered.length;
    if (state.tab === "overall") {
      return tr("ranking.tabNoteOverall", "総合ランキング（全{total}曲）", { total: fmtNum(datasets.overall.length) });
    }
    if (state.tab === "vocaloid") {
      return tr("ranking.tabNoteVocaloid", "ボカロ曲ランキング（全{total}曲）", { total: fmtNum(datasets.vocaloid.length) });
    }
    if (state.tab === "short_vocaloid") {
      return tr("ranking.tabNoteShort", "ショート・メドレー部門のボカロ曲（全{total}曲）", { total: fmtNum(datasets.short_vocaloid.length) });
    }
    if (state.tab === "by_member") {
      return tr("ranking.tabNoteMember", "メンバー別ランキング（全{total}行）", { total: fmtNum(datasets.by_member.length) });
    }
    return tr("ranking.tabNoteOfficial", "公式・公式切り抜きチャンネル参考ランキング（全{total}曲・タレント集計外）", { total: fmtNum(datasets.official_reference.length) });
  }

  /* ---------- フィルタ ---------- */
  function currentRows() {
    var rows = datasets[state.tab] || [];
    var q = searchNorm(state.q);
    var member = state.member;
    return rows.filter(function (item) {
      if (state.tab === "by_member") {
        if (member && item.member !== member) return false;
      } else if (member) {
        var mlist = membersBySong[songKey(item)] || [];
        if (mlist.indexOf(member) === -1) return false;
      }
      if (q && item._hay.indexOf(q) === -1) return false;
      return true;
    });
  }

  /* ---------- カード描画 ---------- */
  function linkUrl(row) {
    var id = row[0];
    var start = Number(row[1] || 0);
    return UNISHARE_BASE + "#watch=" + encodeURIComponent(id) + (start ? "&t=" + start : "");
  }

  function videoLinkHtml(row, songTitle) {
    var info = memberInfoById(row[2] || "official");
    var start = Number(row[1] || 0);
    var date = row[3] || "";
    var kind = row[4];
    var ts = fmtTs(start);
    var parts = [];
    if (ts) parts.push(ts);
    if (date) parts.push(fmtDate(date));
    if (!date && kind === 1) parts.push(tr("ranking.linkKindOfficial", "公式"));
    else if (!date && kind === 2) parts.push(tr("ranking.linkKaraoke", "歌枠"));
    var aria = tr("ranking.videoAria", "Milli Unishareで見る: {song} / {member}", {
      song: songTitle,
      member: info.name
    });
    return '<a class="rk-link" href="' + esc(linkUrl(row)) + '" target="_blank" rel="noopener" title="' + esc(aria) + '" aria-label="' + esc(aria) + '">' +
      '<span class="rk-link-play" aria-hidden="true">▶</span>' +
      '<span class="rk-link-text"><span class="rk-link-member">' + esc(info.name) + "</span>" +
      (parts.length ? '<span class="rk-link-meta">' + esc(parts.join(" · ")) + "</span>" : "") +
      "</span>" +
      '<span class="rk-link-arrow" aria-hidden="true">↗</span>' +
      "</a>";
  }

  function linksHtml(item) {
    var links = (D.links && D.links[songKey(item)]) || [];
    if (!links.length) {
      return '<div class="rk-links-wrap">' +
        '<div class="rk-links">' +
          '<a class="rk-link rk-link-fallback" href="' + UNISHARE_BASE + '" target="_blank" rel="noopener">' +
            '<span class="rk-link-play" aria-hidden="true">↗</span>' +
            '<span class="rk-link-text"><span class="rk-link-member">' + esc(tr("ranking.fallbackLink", "Milli Unishareでこの曲を探す")) + "</span>" +
            '<span class="rk-link-meta">' + esc(tr("ranking.fallbackNote", "動画リンク未紐付け")) + "</span></span>" +
            '<span class="rk-link-arrow" aria-hidden="true">↗</span>' +
          "</a>" +
        "</div>" +
      "</div>";
    }
    var visible = links.slice(0, 3);
    var rest = links.slice(3);
    var html = '<div class="rk-links-wrap">' +
      '<div class="rk-links-head"><span>' + esc(tr("ranking.videoLinksHeading", "Milli Unishareで見る")) + "</span>" +
      '<span class="rk-links-count">' + fmtNum(links.length) + "</span></div>" +
      '<div class="rk-links">' + visible.map(function (row) { return videoLinkHtml(row, item.song); }).join("") + "</div>";
    if (rest.length) {
      html += '<details class="rk-more-links"><summary>' +
        esc(tr("ranking.moreLinks", "他の動画リンクを見る（+{n}件）", { n: fmtNum(rest.length) })) +
        '</summary><div class="rk-links rk-links-all">' +
        rest.map(function (row) { return videoLinkHtml(row, item.song); }).join("") +
        "</div></details>";
    }
    html += "</div>";
    return html;
  }

  function memberTagsHtml(item) {
    if (state.tab === "official_reference" || state.tab === "by_member") return "";
    var mlist = membersBySong[songKey(item)] || [];
    if (!mlist.length) return "";
    return '<div class="rk-member-tags">' + mlist.map(function (name) {
      var info = memberInfoByName(name);
      return '<span class="rk-member-tag" style="--mc:' + esc(info.color) + '">' + esc(info.name) + "</span>";
    }).join("") + "</div>";
  }

  function cardHtml(item) {
    var isMemberTab = state.tab === "by_member";
    var rank = isMemberTab ? item.rankInMember : item.rank;
    var rankClass = rank <= 3 ? " is-" + rank : "";
    var podium = rank <= 3 ? " is-podium" : "";
    var rankLabel = rank <= 3 ? "TOP" : "RANK";

    var badges = "";
    if (!isMemberTab && item.isVocaloid) {
      badges += '<span class="rk-badge rk-badge-vocaloid">' + esc(tr("ranking.vocaloidBadge", "ボカロ")) + "</span>";
    }
    if (isMemberTab) {
      var mi = memberInfoByName(item.member);
      badges += '<span class="rk-badge rk-badge-member" style="--mc:' + esc(mi.color) + '">' + esc(mi.name) + "</span>";
    }

    var meta = '<span><strong>' + fmtNum(item.performances) + "</strong> " + esc(tr("ranking.unitPerformances", "回歌唱")) + "</span>";
    if (isMemberTab) {
      meta += "<span>" + esc(tr("ranking.memberRank", "メンバー内 {rank}位", { rank: fmtNum(rank) })) + "</span>";
    } else {
      meta += "<span>" + esc(tr("ranking.videosStat", "動画{n}本", { n: fmtNum(item.videos) })) + "</span>";
      meta += "<span>" + esc(tr("ranking.membersStat", "歌唱メンバー{n}名", { n: fmtNum(item.members) })) + "</span>";
    }

    return '<article class="rk-card' + podium + '">' +
      '<div class="rk-rank' + rankClass + '" aria-label="' + esc(tr("ranking.rankAria", "{rank}位", { rank: fmtNum(rank) })) + '">' +
        '<span class="rk-rank-label">' + rankLabel + "</span>" +
        "<span>" + fmtNum(rank) + "</span>" +
      "</div>" +
      '<div class="rk-body">' +
        '<div class="rk-title-row"><h3 class="rk-song">' + esc(item.song) + "</h3>" + badges + "</div>" +
        '<p class="rk-artist">' + esc(item.artist) + "</p>" +
        '<div class="rk-meta">' + meta + "</div>" +
        memberTagsHtml(item) +
        linksHtml(item) +
      "</div>" +
    "</article>";
  }

  /* ---------- 描画制御 ---------- */
  function updateFooter() {
    var total = state.filtered.length;
    var shown = state.shown;
    if (!total) {
      if (countEl) countEl.textContent = tr("ranking.countEmpty", "0件");
      if (emptyEl) emptyEl.hidden = false;
      if (moreEl) moreEl.hidden = true;
      return;
    }
    if (emptyEl) emptyEl.hidden = true;
    if (countEl) {
      if (shown < total) {
        countEl.textContent = tr("ranking.countShown", "全{total}件中 {shown}件を表示", {
          total: fmtNum(total),
          shown: fmtNum(shown)
        });
      } else {
        countEl.textContent = tr("ranking.countAll", "全{total}件を表示", { total: fmtNum(total) });
      }
    }
    if (moreEl) {
      var rest = total - shown;
      moreEl.hidden = rest <= 0;
      if (rest > 0) {
        moreEl.textContent = tr("ranking.moreWithCount", "もっと見る（残り{n}件）", { n: fmtNum(rest) });
      }
    }
  }

  function appendRows(from, to) {
    var html = "";
    for (var i = from; i < to; i++) html += cardHtml(state.filtered[i]);
    if (html) listEl.insertAdjacentHTML("beforeend", html);
  }

  function renderReset() {
    state.filtered = currentRows();
    var initial = Math.min(PAGE_SIZE, state.filtered.length);
    listEl.innerHTML = "";
    if (initial > 0) appendRows(0, initial);
    state.shown = initial;
    if (emptyEl) emptyEl.hidden = state.filtered.length > 0;
    if (activeNoteEl) activeNoteEl.textContent = tabNote();
    updateFooter();
  }

  function loadMore() {
    if (state.shown >= state.filtered.length) return;
    var next = Math.min(state.shown + PAGE_STEP, state.filtered.length);
    appendRows(state.shown, next);
    state.shown = next;
    updateFooter();
  }

  /* ---------- イベント ---------- */
  tabEls.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = btn.getAttribute("data-tab") || "overall";
      if (next === state.tab) return;
      state.tab = next;
      updateTabs();
      renderReset();
    });
  });

  if (memberSelect) {
    memberSelect.addEventListener("change", function () {
      state.member = memberSelect.value || "";
      updateChipsActive();
      renderReset();
    });
  }

  if (chipsEl) {
    chipsEl.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest(".rk-member-chip-btn") : null;
      if (!btn) return;
      state.member = btn.getAttribute("data-member") || "";
      if (memberSelect) memberSelect.value = state.member;
      updateChipsActive();
      renderReset();
    });
  }

  var searchTimer = null;
  if (searchEl) {
    searchEl.addEventListener("input", function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        state.q = searchEl.value || "";
        renderReset();
      }, 120);
    });
  }

  if (moreEl) {
    moreEl.addEventListener("click", loadMore);
  }

  /* ---------- 初期化 ---------- */
  populateMemberSelect();
  renderChips();
  updateTabs();
  renderReset();
})();
