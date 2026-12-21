/*
 * ミリ神社 絵馬 入力フィルター・文字数ヘルパー
 * 絵馬ジェネレーターと「みんなの絵馬」掲示で共通利用する。
 */

const NG_JP = /死ね|殺す|殺害|消えろ|レイプ|セックス|ヌード|痴漢|オナニー|援助交際|売春|暴力|脅迫|爆破|放火|テロ|差別|障害者/;
const NG_EN = /\b(kill|rape|sex|nude|terror|bomb)\b/i;

export function clampChars(value, max) {
  const chars = [...String(value ?? "")];
  return chars.length > max ? chars.slice(0, max).join("") : chars.join("");
}

export function countChars(value) {
  return [...String(value ?? "")].length;
}

export function normalizeForNg(value) {
  return String(value ?? "").normalize("NFKC").toLowerCase();
}

export function isEmaBlocked(value) {
  const normalized = normalizeForNg(value);
  const compact = normalized.replace(/[\s\u3000]+/g, "");
  return NG_JP.test(compact) || NG_EN.test(normalized);
}
