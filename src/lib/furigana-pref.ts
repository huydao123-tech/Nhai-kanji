// Bật / tắt furigana toàn trang: lưu trên máy, báo cho các nút khác trên trang.
const KEY = 'nk_furigana';
const EVENT = 'nk:furigana';

export function furiganaOn(): boolean {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return document.documentElement.dataset.furigana !== 'off'; }
}

export function setFurigana(on: boolean) {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* chế độ riêng tư: chỉ đổi trong trang */ }
  document.documentElement.dataset.furigana = on ? 'on' : 'off';
  window.dispatchEvent(new CustomEvent(EVENT, { detail: on }));
}

export function onFuriganaChange(f: (on: boolean) => void) {
  const h = (e: Event) => f(Boolean((e as CustomEvent<boolean>).detail));
  window.addEventListener(EVENT, h);
  return () => window.removeEventListener(EVENT, h);
}
