'use server';

import { redirect } from 'next/navigation';
import { count, eq } from 'drizzle-orm';
import { currentUserId, destroyAllSessions, destroyOtherSessions, hashPassword, verifyPassword } from '@/auth';
import { db } from '@/db/client';
import { orders, sessions, users } from '@/db/schema';
import { fold } from '@/lib/text';

export type AccountState = { ok?: string; error?: string } | undefined;

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 200;
const str = (v: FormDataEntryValue | null) => (typeof v === 'string' ? v : '');

async function own(form: FormData) {
  const userId = await currentUserId();
  if (!userId) return null;
  const [u] = await db.select({ id: users.id, hash: users.passwordHash }).from(users).where(eq(users.id, userId)).limit(1);
  if (!u?.hash) return null;
  const ok = await verifyPassword(str(form.get('current')).slice(0, MAX_PASSWORD), u.hash);
  return { id: u.id, ok };
}

/** Đổi mật khẩu: cần mật khẩu hiện tại; các thiết bị khác bị đăng xuất. */
export async function changePassword(_: AccountState, form: FormData): Promise<AccountState> {
  const next = str(form.get('password')), confirm = str(form.get('confirm'));
  if (next.length < MIN_PASSWORD) return { error: `Mật khẩu mới cần ít nhất ${MIN_PASSWORD} ký tự.` };
  if (next.length > MAX_PASSWORD) return { error: 'Mật khẩu quá dài.' };
  if (next !== confirm) return { error: 'Hai mật khẩu mới không khớp.' };
  const u = await own(form);
  if (!u) return { error: 'Cần đăng nhập.' };
  if (!u.ok) return { error: 'Mật khẩu hiện tại không đúng.' };
  await db.update(users).set({ passwordHash: await hashPassword(next), updatedAt: new Date() }).where(eq(users.id, u.id));
  const others = await destroyOtherSessions(u.id);
  return { ok: others ? `Đã đổi mật khẩu và đăng xuất ${others} thiết bị khác.` : 'Đã đổi mật khẩu.' };
}

/** Số thiết bị (phiên) đang đăng nhập. */
export async function sessionCount(): Promise<number> {
  const userId = await currentUserId();
  if (!userId) return 0;
  const [{ n }] = await db.select({ n: count() }).from(sessions).where(eq(sessions.userId, userId));
  return n;
}

/** Đăng xuất mọi thiết bị, kể cả máy này. */
export async function signOutEverywhere() {
  const userId = await currentUserId();
  if (userId) await destroyAllSessions(userId);
  redirect('/login');
}

/** Xoá tài khoản và toàn bộ dữ liệu học (thẻ ôn, sổ tay, bài làm…). Không hoàn tác được. */
export async function deleteAccount(_: AccountState, form: FormData): Promise<AccountState> {
  // Nhận cả XOÁ và XOA (gõ không dấu).
  if (fold(str(form.get('confirmText'))) !== 'xoa') return { error: 'Gõ XOÁ để xác nhận.' };
  const u = await own(form);
  if (!u) return { error: 'Cần đăng nhập.' };
  if (!u.ok) return { error: 'Mật khẩu không đúng.' };
  // Đơn hàng (nếu có) phải giữ lại theo nghĩa vụ kế toán nên chặn xoá cứng.
  const [{ n }] = await db.select({ n: count() }).from(orders).where(eq(orders.userId, u.id));
  if (n) return { error: 'Tài khoản có đơn hàng nên chưa xoá được tự động.' };
  await destroyAllSessions(u.id);
  await db.delete(users).where(eq(users.id, u.id));
  redirect('/');
}
