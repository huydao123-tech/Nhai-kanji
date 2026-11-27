import 'server-only';
import { and, asc, count, desc, eq, inArray, isNotNull, isNull } from 'drizzle-orm';
import { db } from '@/db/client';
import { XP, addXp } from '@/lib/activity';
import { jlptTests, testAttempts, testMondai, testParts, testQuestions, type PartKind } from '@/db/schema';

export const PART_LABEL: Record<PartKind, { jp: string; vi: string }> = {
  vocab: { jp: '言語知識（文字・語彙）', vi: 'Từ vựng' },
  grammar_reading: { jp: '言語知識（文法）・読解', vi: 'Ngữ pháp – Đọc hiểu' },
  language_reading: { jp: '言語知識（文字・語彙・文法）・読解', vi: 'Kiến thức ngôn ngữ – Đọc hiểu' },
  listening: { jp: '聴解', vi: 'Nghe hiểu' },
};

/** Nộp sau hạn tối đa chừng này vẫn nhận đáp án gửi kèm (độ trễ mạng). */
export const GRACE_MS = 10_000;

/** Đề riêng tư (published = false) chỉ hiện khi includePrivate (tài khoản admin). */
const visible = (includePrivate: boolean) => (includePrivate ? undefined : eq(jlptTests.published, true));

export async function levelTestCounts(includePrivate = false) {
  const rows = await db.select({ level: jlptTests.jlptLevel, n: count() }).from(jlptTests)
    .where(and(visible(includePrivate), eq(jlptTests.kind, 'jlpt'))).groupBy(jlptTests.jlptLevel);
  return Object.fromEntries(rows.map((r) => [r.level, r.n])) as Record<number, number>;
}

async function partsWithCounts(testIds: string[]) {
  if (!testIds.length) return [];
  return db
    .select({ id: testParts.id, testId: testParts.testId, kind: testParts.kind, durationMin: testParts.durationMin, ord: testParts.ord, questions: count(testQuestions.id) })
    .from(testParts)
    .leftJoin(testMondai, eq(testMondai.partId, testParts.id))
    .leftJoin(testQuestions, eq(testQuestions.mondaiId, testMondai.id))
    .where(inArray(testParts.testId, testIds))
    .groupBy(testParts.id)
    .orderBy(asc(testParts.ord));
}

export async function levelTests(level: number, includePrivate = false) {
  const tests = await db.select().from(jlptTests)
    .where(and(visible(includePrivate), eq(jlptTests.kind, 'jlpt'), eq(jlptTests.jlptLevel, level)))
    .orderBy(asc(jlptTests.ord), asc(jlptTests.slug));
  const parts = await partsWithCounts(tests.map((t) => t.id));
  return tests.map((t) => ({ ...t, parts: parts.filter((p) => p.testId === t.id) }));
}

export async function testDetail(level: number, slug: string, includePrivate = false) {
  const [t] = await db.select().from(jlptTests)
    .where(and(visible(includePrivate), eq(jlptTests.kind, 'jlpt'), eq(jlptTests.jlptLevel, level), eq(jlptTests.slug, slug))).limit(1);
  if (!t) return null;
  return { ...t, parts: await partsWithCounts([t.id]) };
}

/** Lượt làm của người dùng cho các phần: lượt đang mở + lượt đã nộp tốt nhất / gần nhất. */
export async function userPartAttempts(userId: string, partIds: string[]) {
  if (!partIds.length) return new Map<string, { open: { id: string; deadlineAt: Date } | null; best: number | null; last: { id: string; score: number; total: number } | null; count: number }>();
  const rows = await db.select().from(testAttempts)
    .where(and(eq(testAttempts.userId, userId), inArray(testAttempts.partId, partIds)))
    .orderBy(desc(testAttempts.startedAt));
  const out = new Map<string, { open: { id: string; deadlineAt: Date } | null; best: number | null; last: { id: string; score: number; total: number } | null; count: number }>();
  for (const id of partIds) {
    const mine = rows.filter((r) => r.partId === id);
    const done = mine.filter((r) => r.submittedAt && r.total);
    const open = mine.find((r) => !r.submittedAt);
    out.set(id, {
      open: open ? { id: open.id, deadlineAt: open.deadlineAt } : null,
      best: done.length ? Math.max(...done.map((r) => Math.round((r.score! / r.total!) * 100))) : null,
      last: done[0] ? { id: done[0].id, score: done[0].score!, total: done[0].total! } : null,
      count: done.length,
    });
  }
  return out;
}

/** Phần thi + thông tin đề, cho màn làm bài và kết quả. */
export async function partContext(partId: string, includePrivate = false) {
  const [row] = await db
    .select({ part: testParts, test: { id: jlptTests.id, slug: jlptTests.slug, title: jlptTests.title, level: jlptTests.jlptLevel, isFree: jlptTests.isFree } })
    .from(testParts).innerJoin(jlptTests, eq(jlptTests.id, testParts.testId))
    .where(and(eq(testParts.id, partId), visible(includePrivate))).limit(1);
  return row ?? null;
}

/** Câu hỏi của một phần. withAnswers = false: không kèm đáp án / giải thích (gửi xuống trình duyệt khi đang làm). */
export async function partQuestions(partId: string, withAnswers: boolean) {
  const mondai = await db.select().from(testMondai).where(eq(testMondai.partId, partId)).orderBy(asc(testMondai.ord));
  const qs = mondai.length
    ? await db.select().from(testQuestions).where(inArray(testQuestions.mondaiId, mondai.map((m) => m.id))).orderBy(asc(testQuestions.ord))
    : [];
  let n = 0;
  return mondai.map((m) => ({
    id: m.id, label: m.label, kindLabel: m.kindLabel, instruction: m.instruction, passage: m.passage,
    questions: qs.filter((q) => q.mondaiId === m.id).map((q) => ({
      id: q.id, number: ++n, stem: q.stem, choices: q.choices,
      ...(withAnswers && { correct: q.correct, explanation: q.explanationVi }),
    })),
  }));
}

export type ExamMondai = Awaited<ReturnType<typeof partQuestions>>[number];

/** Chấm: số câu đúng trên tổng số câu của phần. */
export async function gradeAnswers(partId: string, answers: Record<string, number>) {
  const key = await db.select({ id: testQuestions.id, correct: testQuestions.correct })
    .from(testQuestions).innerJoin(testMondai, eq(testMondai.id, testQuestions.mondaiId)).where(eq(testMondai.partId, partId));
  return { score: key.filter((q) => answers[q.id] === q.correct).length, total: key.length };
}

/** Chấm và đóng lượt (chỉ khi còn mở). */
export async function finishAttempt(attemptId: string, partId: string, answers: Record<string, number>) {
  const { score, total } = await gradeAnswers(partId, answers);
  const [closed] = await db.update(testAttempts).set({ answers, score, total, submittedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(testAttempts.id, attemptId), isNull(testAttempts.submittedAt)))
    .returning({ userId: testAttempts.userId });
  if (closed) await addXp(closed.userId, score * XP.examCorrect); // chỉ lần đóng đầu tiên mới cộng
}

export async function openAttempt(userId: string, partId: string) {
  const [a] = await db.select().from(testAttempts)
    .where(and(eq(testAttempts.userId, userId), eq(testAttempts.partId, partId), isNull(testAttempts.submittedAt))).limit(1);
  return a ?? null;
}

export async function submittedCount(userId: string, partIds: string[]) {
  if (!partIds.length) return 0;
  const rows = await db.selectDistinct({ partId: testAttempts.partId }).from(testAttempts)
    .where(and(eq(testAttempts.userId, userId), inArray(testAttempts.partId, partIds), isNotNull(testAttempts.submittedAt)));
  return rows.length;
}
