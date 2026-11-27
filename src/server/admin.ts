import 'server-only';
import { notFound } from 'next/navigation';
import { auth } from '@/auth';

/** Trang admin: người không phải admin thấy 404 (không lộ là có trang admin). */
export async function requireAdminPage() {
  const s = await auth();
  if (s?.user?.role !== 'admin') notFound();
  return s.user;
}

/** Đã đăng nhập chưa: người đăng nhập xem được toàn bộ nội dung (kể cả bộ từ / đề không công khai). Gọi auth() nên trang thành động. */
export async function isLoggedIn() {
  return Boolean((await auth())?.user?.id);
}

/** Server action admin: kiểm tra lại quyền ở mỗi lần gọi, không tin trang đã kiểm. */
export async function assertAdmin() {
  const s = await auth();
  if (s?.user?.role !== 'admin') throw new Error('Không có quyền.');
  return s.user;
}
