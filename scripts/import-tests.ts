// Nhập đề thi từ data/tests/*.json (đề tự soạn, công khai) và data/private/tests/*.json (tài liệu riêng của chủ site,
// "private": true → phải đăng nhập mới thấy). Cấu trúc: đề → phần → mondai → câu hỏi.
//   npm run data:tests
// Cập nhật theo số thứ tự nên id câu hỏi giữ nguyên: đáp án đã lưu trong các lượt làm (answers jsonb theo id) vẫn đúng.
// Cú pháp trong câu hỏi: [[chữ]] = gạch chân; （　） và ★ viết thẳng.
import './load-env';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { and, eq, notInArray, sql } from 'drizzle-orm';

type Q = { stem: string; choices: string[]; correct: number; explanation?: string };
type M = { label: string; kindLabel?: string; instruction: string; passage?: string; questions: Q[] };
type P = { kind: 'vocab' | 'grammar_reading' | 'language_reading' | 'listening'; durationMin: number; mondai: M[] };
type T = { level: number; slug: string; title: string; isFree?: boolean; private?: boolean; note?: string; source?: string; ord?: number; parts: P[] };

const dirs = [join(process.cwd(), 'data/tests'), join(process.cwd(), 'data/private/tests')].filter((d) => existsSync(d));
const tests = dirs.flatMap((dir) => readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => ({ file: f, t: JSON.parse(readFileSync(join(dir, f), 'utf8')) as T })));

// Kiểm tra trước khi ghi: đáp án đúng nằm trong số lựa chọn, 2–4 lựa chọn, không trùng.
const errors: string[] = [];
for (const { file, t } of tests) {
  if (!(t.level >= 1 && t.level <= 5) || !/^[a-z0-9-]+$/.test(t.slug)) errors.push(`${file}: level/slug không hợp lệ`);
  t.parts.forEach((p, pi) => p.mondai.forEach((m, mi) => m.questions.forEach((q, qi) => {
    const at = `${file} phần ${pi + 1} ${m.label}#${mi + 1} câu ${qi + 1}`;
    if (q.choices.length < 2 || q.choices.length > 4) errors.push(`${at}: cần 2–4 lựa chọn`);
    if (!(q.correct >= 1 && q.correct <= q.choices.length)) errors.push(`${at}: đáp án ${q.correct} ngoài khoảng`);
    if (new Set(q.choices).size !== q.choices.length) errors.push(`${at}: lựa chọn trùng nhau`);
  })));
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const { ensureDatabase } = await import('./local-db');
const stopLocalDb = await ensureDatabase();
const { getConn } = await import('../src/db/client');
const conn = getConn();
const { jlptTests, testParts, testMondai, testQuestions } = await import('../src/db/schema');
const { db } = conn;

for (const { t } of tests) {
  let count = 0;
  await db.transaction(async (tx) => {
    // Đề riêng tư xếp sau đề công khai; trong nhóm theo số đề.
    const num = Number(t.slug.match(/(\d+)$/)?.[1] ?? 0);
    const ord = t.ord ?? (t.private ? 100 + num : num);
    const note = t.note ?? t.source ?? '';
    const [test] = await tx.insert(jlptTests)
      .values({ slug: t.slug, jlptLevel: t.level, kind: 'jlpt', title: t.title, isFree: t.isFree ?? false, published: !t.private, note, ord })
      .onConflictDoUpdate({ target: [jlptTests.kind, jlptTests.jlptLevel, jlptTests.slug], set: { title: sql`excluded.title`, isFree: sql`excluded.is_free`, published: sql`excluded.published`, note: sql`excluded.note`, ord: sql`excluded.ord`, updatedAt: sql`now()` } })
      .returning({ id: jlptTests.id });
    const partIds: string[] = [];
    for (const [pi, p] of t.parts.entries()) {
      const [part] = await tx.insert(testParts).values({ testId: test.id, kind: p.kind, durationMin: p.durationMin, ord: pi + 1 })
        .onConflictDoUpdate({ target: [testParts.testId, testParts.ord], set: { kind: sql`excluded.kind`, durationMin: sql`excluded.duration_min`, updatedAt: sql`now()` } })
        .returning({ id: testParts.id });
      partIds.push(part.id);
      const mondaiIds: string[] = [];
      for (const [mi, m] of p.mondai.entries()) {
        const [mon] = await tx.insert(testMondai).values({ partId: part.id, label: m.label, kindLabel: m.kindLabel ?? '', instruction: m.instruction, passage: m.passage ?? null, ord: mi + 1 })
          .onConflictDoUpdate({ target: [testMondai.partId, testMondai.ord], set: { label: sql`excluded.label`, kindLabel: sql`excluded.kind_label`, instruction: sql`excluded.instruction`, passage: sql`excluded.passage`, updatedAt: sql`now()` } })
          .returning({ id: testMondai.id });
        mondaiIds.push(mon.id);
        for (const [qi, q] of m.questions.entries()) {
          await tx.insert(testQuestions).values({ mondaiId: mon.id, stem: q.stem, choices: q.choices, correct: q.correct, explanationVi: q.explanation ?? '', ord: qi + 1 })
            .onConflictDoUpdate({ target: [testQuestions.mondaiId, testQuestions.ord], set: { stem: sql`excluded.stem`, choices: sql`excluded.choices`, correct: sql`excluded.correct`, explanationVi: sql`excluded.explanation_vi`, updatedAt: sql`now()` } });
          count++;
        }
        await tx.delete(testQuestions).where(and(eq(testQuestions.mondaiId, mon.id), notInArray(testQuestions.ord, m.questions.map((_, i) => i + 1))));
      }
      await tx.delete(testMondai).where(and(eq(testMondai.partId, part.id), notInArray(testMondai.ord, p.mondai.map((_, i) => i + 1))));
    }
    await tx.delete(testParts).where(and(eq(testParts.testId, test.id), notInArray(testParts.ord, t.parts.map((_, i) => i + 1))));
  });
  console.log(`✓ N${t.level} ${t.title} (${t.slug}${t.private ? ', riêng tư' : ''}): ${t.parts.length} phần, ${count} câu`);
}

await conn.close();
await stopLocalDb();
