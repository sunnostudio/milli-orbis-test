/*
 * お正月本編「みんなの絵馬」
 * 最新の絵馬を数枚表示し、スクロールで過去の絵馬を追加読み込みする。
 */

import { initEmaGalleryFeed } from "./ema-gallery.mjs";
import { createEmaGalleryDialog } from "./ema-gallery-dialog.mjs";

const section = document.querySelector("#ema-gallery");
const grid = document.querySelector("#homeGalleryGrid");

if (section && grid) {
  let feed = null;
  const dialog = createEmaGalleryDialog({
    dialog: document.querySelector("#emaGalleryDialog"),
    image: document.querySelector("#emaGalleryDialogImage"),
    caption: document.querySelector("#emaGalleryDialogCaption"),
    status: document.querySelector("#emaGalleryDialogStatus"),
    saveButton: document.querySelector("#emaGalleryDialogSave"),
    onError: (message) => feed?.setStatus(message, "error")
  });

  feed = initEmaGalleryFeed({
    root: section,
    grid,
    status: document.querySelector("#homeGalleryStatus"),
    retry: document.querySelector("#homeGalleryRetry"),
    sentinel: document.querySelector("#homeGallerySentinel"),
    initialSize: 6,
    pageSize: 12,
    onOpenEntry: (entry) => dialog.openEntry(entry)
  });
}
