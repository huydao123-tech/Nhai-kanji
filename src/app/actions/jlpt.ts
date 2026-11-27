'use server';

import { redirect } from 'next/navigation';
import { and, eq, isNull } from 'drizzle-orm';
import { auth } from '@/auth';
import { db } from '@/db/client';
import { testAttempts } from '@/db/schema';
import { GRACE_MS, finishAttempt, openAttempt, partContext, partQuestions } from '@/lib/jlpt';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Chỉ giữ đáp án hợp lệ: id câu của phần này, giá trị trong số lựa chọn của câu. */
async function cleanAnswers(partId: string, raw: unknown) {
  const valid = new Map((await partQuestions(partId, false)).flatMap((m) => m.questions.map((q) => [q.id, q.choices.length] as const)));
  const out: Record<string, number> = {};
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      const n = valid.get(k);
      if (n && Number.isInteger(v) && (v as number) >= 1 && (v as number) <= n) out[k] = v as number;
    }
  }
  return { answers: out, valid };
}

/** Bắt đầu (hoặc tiếp tục) một phần thi rồi chuyển sang màn làm bài. Hạn nộp tính ở server. */
export async function startAttempt(formData: FormData) {
  const partId = String(formData.get('partId') ?? '');
  const back = String(formData.get('back') ?? '/jlpt-test');
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect(`/login?callbackUrl=${encodeURIComponent(back.startsWith('/') ? back : '/jlpt-test')}`);
  if (!UUID.test(partId)) redirect('/jlpt-test');

  const ctx = await partContext(partId, Boolean(session?.user?.id));
  if (!ctx || ctx.part.kind === 'listening') redirect('/jlpt-test');

  const open = await openAttempt(userId, partId);
  if (open && open.deadlineAt.getTime() + GRACE_MS > Date.now()) redirect(`/thi/${open.id}`);
  if (open) await finishAttempt(open.id, partId, open.answers); // quá hạn: chấm phần đã lưu

  const [a] = await db.insert(testAttempts)
    .values({ userId, partId, deadlineAt: new Date(Date.now() + ctx.part.durationMin * 60_000) })
    .onConflictDoNothing()
    .returning({ id: testAttempts.id });
  // Bấm hai lần cùng lúc: unique index chỉ cho một lượt mở; lấy lượt vừa tạo bởi request kia.
  const id = a?.id ?? (await openAttempt(userId, partId))?.id;
  redirect(id ? `/thi/${id}` : back);
}

async function ownAttempt(attemptId: string) {
  const userId = (await auth())?.user?.id;
  if (!userId || !UUID.test(String(attemptId))) return null;
  const [a] = await db.select().from(testAttempts).where(and(eq(testAttempts.id, attemptId), eq(testAttempts.userId, userId))).limit(1);
  return a ?? null;
}

/** Lưu nháp (gọi định kỳ khi đang làm). Sau hạn thì không nhận nữa. */
export async function saveAnswers(attemptId: string, rawAnswers: unknown, rawFlagged: unknown): Promise<{ ok: boolean; expired?: boolean }> {
  const a = await ownAttempt(attemptId);
  if (!a || a.submittedAt) return { ok: false };
  if (Date.now() > a.deadlineAt.getTime() + GRACE_MS) return { ok: false, expired: true };
  const { answers, valid } = await cleanAnswers(a.partId, rawAnswers);
  const flagged = Array.isArray(rawFlagged) ? rawFlagged.filter((x): x is string => typeof x === 'string' && valid.has(x)) : [];
  await db.update(testAttempts).set({ answers, flagged, updatedAt: new Date() }).where(and(eq(testAttempts.id, a.id), isNull(testAttempts.submittedAt)));
  return { ok: true };
}

/** Nộp bài: trước hạn thì dùng đáp án gửi kèm, sau hạn thì chỉ chấm phần đã lưu. */
export async function submitAttempt(attemptId: string, rawAnswers: unknown): Promise<{ ok: boolean }> {
  const a = await ownAttempt(attemptId);
  if (!a) return { ok: false };
  if (a.submittedAt) return { ok: true };
  const inTime = Date.now() <= a.deadlineAt.getTime() + GRACE_MS;
  const answers = inTime ? (await cleanAnswers(a.partId, rawAnswers)).answers : a.answers;
  await finishAttempt(a.id, a.partId, answers);
  return { ok: true };
}
