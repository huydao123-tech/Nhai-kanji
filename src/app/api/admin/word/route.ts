import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { auth } from '@/auth';
import { db } from '@/db/client';
import { words } from '@/db/schema';
import { fold } from '@/lib/text';

// Route handler thay vì server action: revalidatePath trong action làm trang admin tải lại,
// khiến dòng vừa soạn biến mất khỏi bộ lọc "thiếu nghĩa" và con trỏ nhảy chỗ.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const clip = (s: unknown, n: number) => (typeof s === 'string' ? s.trim().slice(0, n) : '');

export async function POST(req: Request) {
  const s = await auth();
  if (s?.user?.role !== 'admin') return Response.json({ error: 'Không có quyền.' }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { id?: unknown; meaningVi?: unknown; hanViet?: unknown } | null;
  if (!body || !UUID.test(String(body.id))) return Response.json({ error: 'Không hợp lệ.' }, { status: 400 });

  const id = String(body.id);
  const meaningVi = clip(body.meaningVi, 300);
  const hanViet = clip(body.hanViet, 80).toLowerCase();
  const [w] = await db.select({ headword: words.headword, reading: words.reading, meaningEn: words.meaningEn }).from(words).where(eq(words.id, id)).limit(1);
  if (!w) return Response.json({ error: 'Không tìm thấy từ.' }, { status: 404 });

  await db.update(words).set({
    meaningVi, hanViet, updatedAt: new Date(),
    searchText: fold([w.headword, w.reading, hanViet, meaningVi, w.meaningEn].join(' ')),
  }).where(eq(words.id, id));

  // Trang kanji (ISR) có danh sách từ ví dụ: làm mới các chữ có trong từ.
  for (const c of new Set([...w.headword].filter((ch) => /\p{Script=Han}/u.test(ch)))) revalidatePath(`/${encodeURIComponent(c)}`);
  return Response.json({ ok: true });
}
