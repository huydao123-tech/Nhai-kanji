import 'server-only';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { grammarBooks, grammarLessons, grammarPoints, lessonWords, notebookItems, notebooks, vocabLessons, vocabSets, words } from '@/db/schema';
import { displayMeaning } from '@/lib/kanji';

export type NotebookKind = 'vocab' | 'grammar';

export const userNotebooks = (userId: string, kind?: NotebookKind) =>
  db.select({
    id: notebooks.id, kind: notebooks.kind, title: notebooks.title,
    items: sql<number>`(select count(*) from notebook_items i where i.notebook_id = "notebooks"."id")`.mapWith(Number),
  }).from(notebooks).where(and(eq(notebooks.userId, userId), kind ? eq(notebooks.kind, kind) : undefined)).orderBy(desc(notebooks.updatedAt));

export type NotebookEntry = { id: string; itemId: string | null; headword: string; reading: string; hanViet: string; meaning: string; href: string | null };

export async function notebookDetail(userId: string, id: string) {
  const [nb] = await db.select().from(notebooks).where(and(eq(notebooks.id, id), eq(notebooks.userId, userId))).limit(1);
  if (!nb) return null;
  const items = await db.select().from(notebookItems).where(eq(notebookItems.notebookId, id)).orderBy(asc(notebookItems.ord));
  const ids = items.flatMap((i) => (i.itemId ? [i.itemId] : []));
  const found = new Map<string, Omit<NotebookEntry, 'id' | 'itemId'>>();
  if (ids.length && nb.kind === 'vocab') {
    // Bài chứa từ: ưu tiên bộ công khai; nghĩa riêng của bài (bộ riêng) dùng khi từ chưa có nghĩa Việt.
    const rows = await db
      .selectDistinctOn([words.id], {
        id: words.id, headword: words.headword, reading: words.reading, hanViet: words.hanViet, meaningVi: words.meaningVi, meaningEn: words.meaningEn,
        lwVi: lessonWords.meaningVi, lwHv: lessonWords.hanViet, set: vocabSets.slug, lesson: vocabLessons.slug,
      })
      .from(words)
      .leftJoin(lessonWords, eq(lessonWords.wordId, words.id))
      .leftJoin(vocabLessons, eq(vocabLessons.id, lessonWords.lessonId))
      .leftJoin(vocabSets, eq(vocabSets.id, vocabLessons.setId))
      .where(inArray(words.id, ids))
      .orderBy(words.id, sql`(coalesce(${lessonWords.meaningVi}, '') <> '') desc`, desc(vocabSets.published));
    for (const r of rows) {
      found.set(r.id, {
        headword: r.headword, reading: r.reading === r.headword ? '' : r.reading, hanViet: r.hanViet || r.lwHv || '',
        meaning: displayMeaning({ meaningVi: r.meaningVi || r.lwVi || '', meaningEn: r.meaningEn }).text, href: r.set ? `/tango/${r.set}/${r.lesson}#w-${r.id}` : null,
      });
    }
  } else if (ids.length) {
    const rows = await db
      .select({ id: grammarPoints.id, pattern: grammarPoints.pattern, romaji: grammarPoints.romaji, meaningVi: grammarPoints.meaningVi, meaningEn: grammarPoints.meaningEn, slug: grammarPoints.slug, lesson: grammarLessons.slug, book: grammarBooks.slug })
      .from(grammarPoints).innerJoin(grammarLessons, eq(grammarLessons.id, grammarPoints.lessonId)).innerJoin(grammarBooks, eq(grammarBooks.id, grammarLessons.bookId))
      .where(inArray(grammarPoints.id, ids));
    for (const r of rows) found.set(r.id, { headword: r.pattern, reading: '', hanViet: '', meaning: displayMeaning(r).text, href: `/bunpo/${r.book}/${r.lesson}/${r.slug}` });
  }
  const entries: NotebookEntry[] = items.flatMap((i) => {
    if (i.custom) return [{ id: i.id, itemId: null, headword: i.custom.headword, reading: i.custom.reading ?? '', hanViet: '', meaning: i.custom.meaning ?? '', href: null }];
    const f = i.itemId ? found.get(i.itemId) : undefined;
    return f ? [{ id: i.id, itemId: i.itemId, ...f }] : [];
  });
  return { id: nb.id, kind: nb.kind, title: nb.title, entries };
}
