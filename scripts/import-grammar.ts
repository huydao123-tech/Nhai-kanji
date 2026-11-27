// Nhập ngữ pháp N5–N1 từ OpenJLPT (CC BY-SA 4.0): sách theo cấp, bài 6 mẫu, câu ví dụ, và bài tập sinh từ câu ví dụ
// (chọn mẫu điền chỗ trống; sắp xếp câu). Chạy lại an toàn: giữ nghĩa / giải thích / bản dịch tiếng Việt đã soạn,
// giữ id mẫu (tiến độ người học) theo slug.
//   npm run data:fetch && npm run data:grammar
import './load-env';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { and, eq, inArray, notInArray, sql } from 'drizzle-orm';
import { fold } from '../src/lib/text';
import { TAG_VI } from '../src/lib/grammar-labels';
import { chunks } from '../src/lib/ja-chunks';

const { ensureDatabase } = await import('./local-db');
const stopLocalDb = await ensureDatabase();
const { getConn } = await import('../src/db/client');
const conn = getConn();
const { grammarBooks, grammarLessons, grammarPoints, grammarExamples, grammarExercises } = await import('../src/db/schema');
const { db } = conn;

const PER_LESSON = 6;
type Ex = { ja: string; furigana?: string; en?: string };
type Point = { id: string; pattern: string; romaji: string; level: string; meaning: string; formation: string; examples: Ex[]; tags: string[]; notes?: string };

// Phần lõi của mẫu để làm chỗ trống: bỏ 〜, chú thích trong ngoặc, lấy cách viết đầu tiên.
const core = (p: string) => p.replace(/[〜～]/g, '').replace(/（[^）]*）|\([^)]*\)/g, '').split(/[／/・]/)[0].trim();

let totals = { points: 0, examples: 0, cloze: 0, arrange: 0 };
for (const n of [5, 4, 3, 2, 1]) {
  const points = JSON.parse(readFileSync(join(process.cwd(), `data/raw/openjlpt-grammar-n${n}.json`), 'utf8')) as Point[];
  const lessons = Array.from({ length: Math.ceil(points.length / PER_LESSON) }, (_, i) => points.slice(i * PER_LESSON, (i + 1) * PER_LESSON));
  const cores = points.map((p) => core(p.pattern)).filter(Boolean);

  await db.transaction(async (tx) => {
    const [book] = await tx.insert(grammarBooks)
      .values({ slug: `n${n}`, title: `Ngữ pháp N${n}`, jlptLevel: n, ord: 6 - n, published: true,
        description: `${points.length} mẫu ngữ pháp N${n}, chia ${lessons.length} bài. Mỗi mẫu có cấu trúc, câu ví dụ và bài tập.` })
      .onConflictDoUpdate({ target: grammarBooks.slug, set: { description: sql`excluded.description`, updatedAt: sql`now()` } })
      .returning({ id: grammarBooks.id });

    const lessonRows = lessons.map((group, i) => {
      const freq = new Map<string, number>();
      for (const t of group.flatMap((p) => p.tags ?? [])) if (TAG_VI[t] && !['formal', 'written', 'casual'].includes(t)) freq.set(t, (freq.get(t) ?? 0) + 1);
      const topic = [...freq].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t]) => TAG_VI[t]).join(', ');
      return { bookId: book.id, slug: String(i + 1), ord: i + 1, title: `Bài ${i + 1}`, topicVi: topic };
    });
    const lessonIds = await tx.insert(grammarLessons).values(lessonRows)
      .onConflictDoUpdate({ target: [grammarLessons.bookId, grammarLessons.ord], set: { slug: sql`excluded.slug`, title: sql`excluded.title`, topicVi: sql`excluded.topic_vi`, updatedAt: sql`now()` } })
      .returning({ id: grammarLessons.id, ord: grammarLessons.ord });
    const lessonIdOf = new Map(lessonIds.map((l) => [l.ord, l.id]));

    // Mẫu đã có trong sách (theo slug): giữ id và phần tiếng Việt; dời sang bài mới nếu cần.
    const existing = new Map((await tx.select({ id: grammarPoints.id, slug: grammarPoints.slug, meaningVi: grammarPoints.meaningVi })
      .from(grammarPoints).innerJoin(grammarLessons, eq(grammarLessons.id, grammarPoints.lessonId))
      .where(eq(grammarLessons.bookId, book.id))).map((p) => [p.slug, p]));
    const pointIds = new Map<string, string>();
    for (const [li, group] of lessons.entries()) {
      for (const [pi, p] of group.entries()) {
        const fields = {
          lessonId: lessonIdOf.get(li + 1)!, pattern: p.pattern, romaji: p.romaji ?? '', meaningEn: p.meaning ?? '', formation: p.formation ?? '',
          notesEn: p.notes ?? '', tags: p.tags ?? [], ord: pi + 1,
          searchText: fold([p.pattern, p.romaji, p.meaning, existing.get(p.id)?.meaningVi ?? '', ...(p.tags ?? []).map((t) => TAG_VI[t] ?? t)].join(' ')),
        };
        const old = existing.get(p.id);
        if (old) {
          await tx.update(grammarPoints).set({ ...fields, updatedAt: new Date() }).where(eq(grammarPoints.id, old.id));
          pointIds.set(p.id, old.id);
        } else {
          const [row] = await tx.insert(grammarPoints).values({ ...fields, slug: p.id }).returning({ id: grammarPoints.id });
          pointIds.set(p.id, row.id);
        }
      }
    }
    const keep = [...pointIds.values()];
    const stale = [...existing.values()].filter((e) => !keep.includes(e.id)).map((e) => e.id);
    if (stale.length) await tx.delete(grammarPoints).where(inArray(grammarPoints.id, stale));
    await tx.delete(grammarLessons).where(and(eq(grammarLessons.bookId, book.id), notInArray(grammarLessons.ord, lessonRows.map((l) => l.ord))));

    // Câu ví dụ: thay toàn bộ, giữ bản dịch tiếng Việt đã soạn (khớp theo câu tiếng Nhật).
    const oldVi = new Map((await tx.select({ pointId: grammarExamples.pointId, jp: grammarExamples.jp, vi: grammarExamples.vi })
      .from(grammarExamples).where(inArray(grammarExamples.pointId, keep))).filter((e) => e.vi).map((e) => [`${e.pointId}|${e.jp}`, e.vi]));
    await tx.delete(grammarExamples).where(inArray(grammarExamples.pointId, keep));
    await tx.delete(grammarExercises).where(inArray(grammarExercises.pointId, keep));

    const exampleRows: (typeof grammarExamples.$inferInsert)[] = [];
    const exerciseRows: (typeof grammarExercises.$inferInsert)[] = [];
    for (const group of lessons) {
      const lessonCores = group.map((p) => core(p.pattern)).filter(Boolean);
      for (const p of group) {
        const pointId = pointIds.get(p.id)!;
        const c = core(p.pattern);
        let ord = 0;
        for (const [ei, e] of (p.examples ?? []).entries()) {
          exampleRows.push({ pointId, jp: e.ja, furigana: e.furigana ?? '', en: e.en ?? '', vi: oldVi.get(`${pointId}|${e.ja}`) ?? '', ord: ei });
          // Chọn mẫu điền chỗ trống: phương án nhiễu ưu tiên mẫu cùng bài, rồi cùng cấp.
          if (c && e.ja.includes(c)) {
            const others = [...new Set([...lessonCores, ...cores].filter((x) => x !== c && !x.includes(c) && !c.includes(x)))];
            const choices = [c, ...others.slice(0, 3)];
            if (choices.length === 4) {
              exerciseRows.push({ pointId, kind: 'cloze', prompt: e.ja.replace(c, '＿＿＿'), answer: c, hint: e.en ?? '', choices, ord: ord++ });
            }
          }
          const t = chunks(e.ja);
          if (t) exerciseRows.push({ pointId, kind: 'arrange', prompt: e.en ?? '', answer: e.ja, tokens: t, ord: ord++ });
        }
      }
    }
    for (let i = 0; i < exampleRows.length; i += 1000) await tx.insert(grammarExamples).values(exampleRows.slice(i, i + 1000));
    for (let i = 0; i < exerciseRows.length; i += 1000) await tx.insert(grammarExercises).values(exerciseRows.slice(i, i + 1000));
    totals.points += points.length; totals.examples += exampleRows.length;
    totals.cloze += exerciseRows.filter((x) => x.kind === 'cloze').length;
    totals.arrange += exerciseRows.filter((x) => x.kind === 'arrange').length;
  });
  console.log(`✓ N${n}: ${points.length} mẫu, ${lessons.length} bài`);
}

console.log(`✓ tổng ${totals.points} mẫu, ${totals.examples} câu ví dụ; bài tập: ${totals.cloze} điền chỗ trống, ${totals.arrange} sắp xếp câu`);
await conn.close();
await stopLocalDb();
