// Tiện ích luyện tập phía client.
import { recordPractice } from '@/app/actions/activity';

/** Bắn khi vừa được cộng XP để header cập nhật streak. */
export const XP_EVENT = 'nk:xp';

/** Ghi điểm một lượt luyện tập (mỗi câu đúng 1 XP). Chưa đăng nhập thì bỏ qua. */
export function finishPractice(correct: number) {
  if (correct < 1) return;
  void recordPractice(correct).then((r) => { if (r.ok) window.dispatchEvent(new Event(XP_EVENT)); }).catch(() => {});
}

export function shuffle<T>(a: readonly T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/** Trộn tất định theo hạt giống: server và client ra cùng thứ tự (không lệch hydrate). */
export function seeded<T>(items: readonly T[], seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
