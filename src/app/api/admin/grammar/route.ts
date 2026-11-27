import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { auth } from '@/auth';
import { db } from '@/db/client';
import { grammarBooks, grammarLessons, grammarPoints } from '@/db/schema';
import { TAG_VI } from '@/lib/grammar-labels';
import { fold } from '@/lib/text';

// Route handler (không phải server action) để trang admin không tải lại sau mỗi lần lưu.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const clip = (s: unknown, n: number) => (typeof s === 'string' ? s.trim().slice(0, n) : '');

export async function POST(req: Request) {
  const s = await auth();
  if (s?.user?.role !== 'admin') return Response.json({ error: 'Không có quyền.' }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { id?: unknown; meaningVi?: unknown; explanationVi?: unknown } | null;
  if (!body || !UUID.test(String(body.id))) return Response.json({ error: 'Không hợp lệ.' }, { status: 400 });

  const id = String(body.id);
  const meaningVi = clip(body.meaningVi, 300);
  const explanationVi = clip(body.explanationVi, 2000);
  const [p] = await db
    .select({ pattern: grammarPoints.pattern, romaji: grammarPoints.romaji, meaningEn: grammarPoints.meaningEn, tags: grammarPoints.tags, slug: grammarPoints.slug, lesson: grammarLessons.slug, book: grammarBooks.slug })
    .from(grammarPoints)
    .innerJoin(grammarLessons, eq(grammarLessons.id, grammarPoints.lessonId))
    .innerJoin(grammarBooks, eq(grammarBooks.id, grammarLessons.bookId))
    .where(eq(grammarPoints.id, id))
    .limit(1);
  if (!p) return Response.json({ error: 'Không tìm thấy mẫu.' }, { status: 404 });

  await db.update(grammarPoints).set({
    meaningVi, explanationVi, updatedAt: new Date(),
    searchText: fold([p.pattern, p.romaji, p.meaningEn, meaningVi, ...p.tags.map((t) => TAG_VI[t] ?? t)].join(' ')),
  }).where(eq(grammarPoints.id, id));
  revalidatePath(`/bunpo/${p.book}/${p.lesson}/${p.slug}`);
  revalidatePath(`/bunpo/${p.book}/${p.lesson}/${p.slug}/exercise`);
  return Response.json({ ok: true });
}
