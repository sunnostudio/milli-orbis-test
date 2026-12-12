(() => {
  const OPEN_AT = Date.parse('2026-12-26T00:00:00+09:00');
  const countdown = document.querySelector('[data-countdown]');
  const openLink = document.querySelector('[data-open-link]');
  const openLabel = document.querySelector('[data-open-label]');
  const openNote = document.querySelector('[data-open-note]');

  if (!countdown) return;

  if (Date.now() >= OPEN_AT) {
    countdown.textContent = '特設サイト公開中';
    if (openNote) openNote.textContent = '特設サイト公開中です。';
    if (openLink && openLabel) {
      openLink.href = './';
      openLabel.textContent = '特設サイトへ';
    }
    return;
  }

  const days = Math.ceil((OPEN_AT - Date.now()) / 86400000);
  countdown.textContent = `特設サイト公開まで あと${days}日`;
})();
