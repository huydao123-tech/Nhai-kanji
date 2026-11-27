import 'server-only';
import { cookies } from 'next/headers';
import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';
import { and, eq, gt, lt, ne } from 'drizzle-orm';
import { db } from '@/db/client';
import { sessions, users } from '@/db/schema';

/** Đăng nhập bằng email + mật khẩu, phiên lưu ở bảng sessions (xoá dòng là đăng xuất thiết bị đó). */

export const SESSION_COOKIE = 'nk_session';
const SESSION_DAYS = 30;

export type SessionUser = { id: string; name: string | null; email: string | null; image: string | null; role: 'user' | 'admin'; locale: string };
export type Session = { user: SessionUser };

// Danh sách email trong biến môi trường, ngăn bằng dấu phẩy.
const emailList = (v?: string) => new Set((v ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
/** Nếu đặt: chỉ các email này đăng ký / đăng nhập được (dùng khi site có nội dung chỉ dành cho người quen). */
export const isEmailAllowed = (email: string) => {
  const allowed = emailList(process.env.AUTH_ALLOWED_EMAILS);
  return allowed.size === 0 || allowed.has(email);
};
/** Các email này tự có quyền admin khi đăng ký / đăng nhập (vào được /admin). */
export const isAdminEmail = (email: string) => emailList(process.env.ADMIN_EMAILS).has(email);

export const normalizeEmail = (v: string) => v.trim().toLowerCase();

// ---------- Mật khẩu (scrypt, tham số lưu kèm để đổi được sau này) ----------

const SCRYPT = { N: 16384, r: 8, p: 1 };
const KEYLEN = 32;

function scryptAsync(password: string, salt: Buffer, keylen: number, opts: ScryptOptions) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize('NFKC'), salt, keylen, { ...opts, maxmem: 64 * 1024 * 1024 }, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, KEYLEN, SCRYPT);
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('base64url'), key.toString('base64url')].join('$');
}

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  const parts = stored?.split('$');
  if (!parts || parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, N, r, p, salt, hash] = parts;
  const expected = Buffer.from(hash, 'base64url');
  const key = await scryptAsync(password, Buffer.from(salt, 'base64url'), expected.length, { N: +N, r: +r, p: +p });
  return key.length === expected.length && timingSafeEqual(key, expected);
}

/** Băm giả khi email không tồn tại, để thời gian phản hồi không lộ email nào đã có tài khoản. */
let dummyHash: Promise<string> | null = null;
export const dummyPasswordHash = () => (dummyHash ??= hashPassword('nhaikanji-dummy-password'));

// ---------- Phiên ----------

// DB chỉ lưu SHA-256 của token: lộ bảng sessions cũng không dùng được để đăng nhập.
const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');

export async function createSession(userId: string) {
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000);
  await db.insert(sessions).values({ sessionToken: tokenHash(token), userId, expires });
  // Dọn phiên hết hạn của người này cho bảng khỏi phình.
  await db.delete(sessions).where(and(eq(sessions.userId, userId), lt(sessions.expires, new Date())));
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires,
  });
}

/** Xoá mọi phiên khác của người dùng (giữ phiên đang dùng). Trả về số phiên đã xoá. */
export async function destroyOtherSessions(userId: string): Promise<number> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const keep = token ? tokenHash(token) : '';
  const gone = await db.delete(sessions).where(and(eq(sessions.userId, userId), ne(sessions.sessionToken, keep))).returning({ t: sessions.sessionToken });
  return gone.length;
}

/** Xoá mọi phiên của người dùng, kể cả phiên đang dùng, và xoá cookie. */
export async function destroyAllSessions(userId: string) {
  await db.delete(sessions).where(eq(sessions.userId, userId));
  (await cookies()).delete(SESSION_COOKIE);
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.sessionToken, tokenHash(token)));
  jar.delete(SESSION_COOKIE);
}

/**
 * Phiên hiện tại (đọc cookie), hoặc null.
 * Không bọc React `cache`: bản bọc cache từng trả null ở route handler dù cookie và phiên hợp lệ (chưa rõ nguyên nhân).
 */
export async function auth(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 200) return null;
  const [row] = await db
    .select({ id: users.id, name: users.name, email: users.email, image: users.image, role: users.role, locale: users.locale })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.sessionToken, tokenHash(token)), gt(sessions.expires, new Date())))
    .limit(1);
  return row ? { user: { ...row, role: row.role ?? 'user' } } : null;
}

/** userId của người đang đăng nhập, hoặc null. Dùng ở server; không bao giờ nhận userId từ client. */
export async function currentUserId(): Promise<string | null> {
  return (await auth())?.user.id ?? null;
}
