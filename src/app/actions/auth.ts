'use server';

import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { users } from '@/db/schema';
import { safeNext } from '@/lib/safe-next';
import {
  createSession, destroySession, dummyPasswordHash, hashPassword, isAdminEmail, isEmailAllowed, normalizeEmail, verifyPassword,
} from '@/auth';

export type AuthFormState = { error?: string; email?: string; name?: string } | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 200;

const str = (v: FormDataEntryValue | null) => (typeof v === 'string' ? v : '');

// Chặn dò mật khẩu: tối đa 5 lần sai / 15 phút cho mỗi email (bộ nhớ của tiến trình, đủ cho một server).
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;
const g = globalThis as unknown as { __loginFails?: Map<string, { n: number; until: number }> };
const fails = (g.__loginFails ??= new Map());
const isLocked = (email: string) => {
  const f = fails.get(email);
  if (f && f.until < Date.now()) fails.delete(email);
  return (fails.get(email)?.n ?? 0) >= MAX_FAILS;
};
const recordFail = (email: string) => {
  const f = fails.get(email);
  fails.set(email, { n: (f?.n ?? 0) + 1, until: f?.until ?? Date.now() + WINDOW_MS });
};

export async function loginAction(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = normalizeEmail(str(form.get('email')));
  const password = str(form.get('password'));
  if (!email || !password) return { error: 'Nhập email và mật khẩu.', email };
  if (isLocked(email)) return { error: 'Sai quá nhiều lần. Thử lại sau 15 phút.', email };

  const [user] = await db.select({ id: users.id, passwordHash: users.passwordHash, role: users.role })
    .from(users).where(eq(users.email, email)).limit(1);
  const ok = password.length <= MAX_PASSWORD
    && await verifyPassword(password, user?.passwordHash ?? await dummyPasswordHash())
    && Boolean(user?.passwordHash);
  if (!user || !ok || !isEmailAllowed(email)) {
    recordFail(email);
    return { error: 'Email hoặc mật khẩu không đúng.', email };
  }
  fails.delete(email);
  if (isAdminEmail(email) && user.role !== 'admin') {
    await db.update(users).set({ role: 'admin', updatedAt: new Date() }).where(eq(users.id, user.id));
  }
  await createSession(user.id);
  redirect(safeNext(form.get('next')));
}

export async function registerAction(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const name = str(form.get('name')).trim().slice(0, 60);
  const email = normalizeEmail(str(form.get('email')));
  const password = str(form.get('password'));
  const confirm = str(form.get('confirm'));
  const back = { email, name };

  if (!EMAIL_RE.test(email) || email.length > 254) return { ...back, error: 'Email không hợp lệ.' };
  if (password.length < MIN_PASSWORD) return { ...back, error: `Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự.` };
  if (password.length > MAX_PASSWORD) return { ...back, error: 'Mật khẩu quá dài.' };
  if (password !== confirm) return { ...back, error: 'Hai mật khẩu không khớp.' };
  if (!isEmailAllowed(email)) return { ...back, error: 'Email này chưa được phép đăng ký trên site.' };

  const passwordHash = await hashPassword(password);
  const role = isAdminEmail(email) ? 'admin' : 'user';
  // Email đã có (kể cả tài khoản cũ chưa đặt mật khẩu) thì không cho đăng ký đè: chưa có xác nhận email nên không chứng minh được chủ.
  const [user] = await db.insert(users).values({ email, name: name || null, passwordHash, role })
    .onConflictDoNothing({ target: users.email }).returning({ id: users.id });
  if (!user) return { ...back, error: 'Email này đã có tài khoản. Hãy đăng nhập.' };
  await createSession(user.id);
  redirect(safeNext(form.get('next')));
}

export async function signOutAction() {
  await destroySession();
  redirect('/');
}
