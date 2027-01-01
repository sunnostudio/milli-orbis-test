# ミリ神社 絵馬「みんなの絵馬」掲示機能

作成日: 2026-12-21 / 実装: `orbista/brand-new-years-2027/ema.html`・`ema.mjs`・`ema-gallery.mjs`・`ema-gallery-dialog.mjs`・`home-gallery.mjs`・`ema-filter.mjs`

## 1. 概要

- ミリ神社の絵馬ページで作成した絵馬を、明示的な同意を得た場合だけ Firebase Realtime Database の `millipro/emaGallery` に保存し、ページ内の「みんなの絵馬」に一覧表示する余力枠の機能。
- 画像そのものは保存せず、保存した願い事・ニックネーム・飾り・投稿日時から `ema-art.mjs` の `renderEma()` で再生成する。
- 同意しない場合、絵馬は従来どおりブラウザー内で生成・保存・X共有のみ行い、サーバーへは送信しない。
- 受付は 2027年1月31日まで（クライアント側で JST 判定）。終了後も一覧の閲覧は可能。
- Firebase の設定がない・権限がない場合もページ自体は動作し、掲示時に「準備中」または「利用できません」を表示する。

## 2. 保存データ `millipro/emaGallery/{pushId}`

| field | 型 | 必須 | 内容 |
|---|---|---|---|
| `wish` | string | ○ | 願い事（1〜40文字。端末側でコードポイント40文字に制限） |
| `nickname` | string | ○ | ニックネーム（0〜12文字。空文字可） |
| `talentId` | string | ○ | 飾り。`konomi`／`nono`／`akubi`／`koma`／`raco`／`yura`／`nuhu`／`tsukuri`／`liz`／`rei`／`mahoro`／`aoi`／`mayoi`／`milchan` のいずれか、なしは空文字 |
| `createdAt` | number | ○ | `Date.now()` |
| `consent` | boolean | ○ | 常に `true`（掲示同意済みのみ書き込み） |

- 表示用IDは push ID の末尾6文字（`No. xxxxxx`）。
- `.read` は親の `millipro` の `.read: true` を継承して公開。書き込みは新規作成のみ（`!data.exists()`）で、クライアントからの更新・削除は不可。運営は Firebase コンソールから削除する。
- RTDB の文字列長は UTF-16 単位で判定されるため、ルールでは願い事80・ニックネーム24まで許容し、表示・再生成時にクライアント側でコードポイント基準に丸める。

## 3. Firebase ルール適用（必須・コンソール手動）

`database.rules.json` の `millipro/emaGallery` を **2027年1月1日の公開前に** Firebase コンソールへ反映する。適用前は書き込みが `PERMISSION_DENIED` になり、絵馬ページでは「現在、飾る受付の準備中です」と表示される。

```json
"emaGallery": {
  ".indexOn": "createdAt",
  "$entryId": {
    ".write": "!data.exists()",
    ".validate": "newData.hasChildren(['wish','nickname','talentId','createdAt','consent'])",
    "wish": {
      ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 80"
    },
    "nickname": {
      ".validate": "newData.isString() && newData.val().length <= 24"
    },
    "talentId": {
      ".validate": "newData.isString() && (newData.val() === '' || newData.val() === 'konomi' || newData.val() === 'nono' || newData.val() === 'akubi' || newData.val() === 'koma' || newData.val() === 'raco' || newData.val() === 'yura' || newData.val() === 'nuhu' || newData.val() === 'tsukuri' || newData.val() === 'liz' || newData.val() === 'rei' || newData.val() === 'mahoro' || newData.val() === 'aoi' || newData.val() === 'mayoi' || newData.val() === 'milchan')"
    },
    "createdAt": {
      ".validate": "newData.isNumber() && newData.val() > 0"
    },
    "consent": {
      ".validate": "newData.val() === true"
    },
    "$other": {
      ".validate": false
    }
  }
}
```

- `".indexOn": "createdAt"` は `orderByChild("createdAt").limitToLast(...)` 用。未設定だと警告が出て全件取得になる。
- `$other: { ".validate": false }` を使う場合、既知の子フィールド（`wish` / `nickname` / `talentId` / `createdAt` / `consent`）それぞれに明示的な `.validate` が必要。明示しないと `$other` が既知フィールドにも一致して全書き込みが `PERMISSION_DENIED` になり、「準備中」表示のままになる。
- 既存の `millipro` 配下の他ノード（`users` / `gallery` / `linker` など）のルールは変更しない。`database.rules.json` 全体を反映する場合も差分を確認すること。

手順:

1. Firebase コンソール（プロジェクト `millipro-shared`）→ Realtime Database → ルールを開く。
2. `millipro` 配下に上記 `emaGallery` を追加する（または `database.rules.json` の内容を反映する）。
3. ルール公開後、本番またはローカルから絵馬を1件掲示し、一覧に表示されることを確認する。
4. テスト投稿は Firebase コンソールの `millipro/emaGallery` から削除する。

## 4. クライアント仕様

- 入力フィルターは `ema-filter.mjs`（`NG_JP` / `NG_EN`、NFKC 正規化＋空白除去）を絵馬生成・共有・掲示で共用する。
- 掲示ボタンは「願い事が有効」「NG 非該当」「同意チェック済み」の場合のみ有効。
- スパム対策（クライアント側）:
  - ハニーポット入力欄（`#emaTrap`）
  - 同一端末から30秒間隔・1日3枚まで（LocalStorage 判定）
  - 同じ内容（願い事・ニックネーム・飾り）の重複掲示を抑止
  - 1日の上限・連続投稿の判定はブラウザー保存のため、完全な不正防止ではない。荒らしが続く場合は Firebase Authentication の必須化やコンソールでの削除で対応する。
- 一覧（絵馬ページ）:
  - セクションが画面付近に来たら `IntersectionObserver` で遅延読み込み。
  - `orderByChild("createdAt").limitToLast(12)` で取得し、「もっと見る」で12件ずつ最大48件まで表示。新規投稿はリアルタイムで反映。
  - 読み込み失敗時は「再読み込み」ボタンを表示。
- 一覧（お正月本編 `index.html`）:
  - 本編にも読み取り専用の「みんなの絵馬」セクションを設置。最新6件を初期表示し、セクションのセンチネルが画面付近に来たら12件ずつ古い絵馬を追加読み込みする無限スクロール（`initEmaGalleryFeed`）。件数上限は設けず、最古まで読み込むと「すべての絵馬を表示しました。」を表示する。
  - 読み込みは `IntersectionObserver` でセクションが画面付近に来てから開始。`orderByChild("createdAt")` と `endAt(createdAt, key)` + `limitToLast` のカーソル方式で取得する。読み込み時点のスナップショットのため、新規投稿は再読み込みで反映される。
  - カード生成・データ検証・NGフィルター・通報リンクは絵馬ページの一覧と共通。読み込み失敗時は「再読み込み」ボタンを表示。
- カードを開くと `ema-art.mjs` で再生成した絵馬をダイアログ表示し、「画像を保存」でPNG保存（iPhone/iPadは共有シート）できる（`ema-gallery-dialog.mjs` を絵馬ページ・本編で共用）。
- 通報・削除依頼:
  - 各カードの「通報・削除依頼」から `/contact.html?entry=service&target=orbis&kind=remove&body=...#contactPageRoot` を開く。
  - `scripts/contact.js` の `renderPageForm()` が `kind` と `body` のクエリパラメータを初期値として反映する（`contact.html` のスクリプトバージョンを `?v=20261221` に更新）。
- Firebase SDK（compat 10.12.2）は初回利用時に gstatic から動的読み込みし、ルートの `firebase-config.js` を利用する。

## 5. 運用手順

1. 不適切な掲示・通報があった場合、Firebase コンソールの `millipro/emaGallery` から該当レコードを削除する。
2. 削除依頼は `contactQueue` に `entry:service`・`target:orbis`・`kind:remove` で届く。本文に絵馬IDと内容が入る。
3. イベント終了後（2027年2月1日以降）は新規掲示不可。一覧のアーカイブ／削除方針は別途判断する。
4. プライバシーポリシー（`privacy.html` と `data/i18n.js` の日本語・英語）に、みんなの絵馬の収集情報・公開範囲・削除手順を追記済み。
