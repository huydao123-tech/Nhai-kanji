import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { and, eq } from 'drizzle-orm';
import { Check, ChevronLeft, X } from 'lucide-react';
import { auth } from '@/auth';
import { startAttempt } from '@/app/actions/jlpt';
import { db } from '@/db/client';
import { testAttempts } from '@/db/schema';
import { ExamScreen } from '@/components/jlpt/exam-screen';
import { Stem } from '@/components/jlpt/stem';
import { LevelBadge } from '@/components/ui/badge';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { GRACE_MS, PART_LABEL, finishAttempt, partContext, partQuestions } from '@/lib/jlpt';

export const metadata: Metadata = { title: 'Làm bài', robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AttemptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect(`/login?callbackUrl=${encodeURIComponent(`/thi/${id}`)}`);
  if (!UUID.test(id)) notFound();
  let [a] = await db.select().from(testAttempts).where(and(eq(testAttempts.id, id), eq(testAttempts.userId, userId))).limit(1);
  if (!a) notFound();
  const ctx = await partContext(a.partId, Boolean(session?.user?.id));
  if (!ctx) notFound();
  const part = PART_LABEL[ctx.part.kind];
  const backHref = `/jlpt-test/n${ctx.test.level}/${ctx.test.slug}`;
  const title = `JLPT N${ctx.test.level} · ${ctx.test.title}`;

  // Quá hạn mà chưa nộp: chấm phần đã lưu.
  if (!a.submittedAt && Date.now() > a.deadlineAt.getTime() + GRACE_MS) {
    await finishAttempt(a.id, a.partId, a.answers);
    [a] = await db.select().from(testAttempts).where(eq(testAttempts.id, id)).limit(1);
  }

  if (!a.submittedAt) {
    return (
      <ExamScreen
        attemptId={a.id}
        level={ctx.test.level}
        title={title}
        partName={part.vi}
        backHref={backHref}
        mondai={await partQuestions(a.partId, false)}
        initialAnswers={a.answers}
        initialFlagged={a.flagged}
        remainingMs={a.deadlineAt.getTime() - Date.now()}
      />
    );
  }

  // Kết quả + giải thích.
  const mondai = await partQuestions(a.partId, true);
  const score = a.score ?? 0;
  const total = a.total ?? 0;
  const pct = total ? Math.round((score / total) * 100) : 0;
  const minutes = Math.max(1, Math.round((a.submittedAt.getTime() - a.startedAt.getTime()) / 60_000));

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4 py-6">
      <Link href={backHref} className={cn(buttonClass('ghost', 'sm'), 'self-start')}><ChevronLeft aria-hidden /> {title}</Link>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge level={ctx.test.level} />
          <h1 className="text-xl">Kết quả · {part.vi}</h1>
        </div>
        <div className="flex flex-wrap items-end gap-6">
          <div>
            <div className="text-display leading-none">{score}<span className="text-2xl text-text-muted">/{total}</span></div>
            <div className="text-sm text-text-muted">{pct}% · làm trong {minutes} phút</div>
          </div>
          <form action={startAttempt} className="ml-auto">
            <input type="hidden" name="partId" value={a.partId} />
            <input type="hidden" name="back" value={backHref} />
            <button className={buttonClass('cta')}>Làm lại phần này</button>
          </form>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-text-subtle">
              <th className="py-1.5 font-semibold">Mondai</th>
              <th className="py-1.5 font-semibold">Dạng</th>
              <th className="py-1.5 text-right font-semibold">Đúng</th>
            </tr>
          </thead>
          <tbody>
            {mondai.map((m) => {
              const ok = m.questions.filter((q) => a.answers[q.id] === q.correct).length;
              return (
                <tr key={m.id} className="border-b border-border last:border-0">
                  <td className="py-1.5"><a href={`#m-${m.id}`} lang="ja" className="font-jp hover:underline">{m.label}</a></td>
                  <td className="py-1.5 text-text-muted">{m.kindLabel}</td>
                  <td className="py-1.5 text-right font-semibold">{ok}/{m.questions.length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="text-xs text-text-subtle">Đề tự soạn; điểm chỉ để tham khảo, không quy đổi theo thang điểm JLPT chính thức.</p>
      </Card>

      {mondai.map((m) => (
        <Card key={m.id} id={`m-${m.id}`} className="flex scroll-mt-4 flex-col gap-3">
          <h2 className="flex items-baseline gap-2"><span lang="ja" className="font-jp text-lg">{m.label}</span><span className="text-sm text-text-subtle">{m.kindLabel}</span></h2>
          {m.passage && <div className="rounded-md border border-border-strong px-4 py-3 font-jp leading-loose"><Stem text={m.passage} /></div>}
          {m.questions.map((q) => {
            const mine = a.answers[q.id];
            const right = mine === q.correct;
            return (
              <div key={q.id} className="flex flex-col gap-2 border-t border-border pt-3 first-of-type:border-0">
                <div className="flex items-start gap-3">
                  <span className={cn('grid size-7 shrink-0 place-items-center rounded-md text-xs font-bold text-surface', right ? 'bg-success' : 'bg-danger')} aria-label={right ? 'Đúng' : 'Sai'}>{q.number}</span>
                  <Stem text={q.stem} className="flex-1 font-jp text-lg leading-relaxed" />
                </div>
                <ul className="grid gap-1.5 sm:grid-cols-2">
                  {q.choices.map((c, k) => {
                    const n = k + 1;
                    return (
                      <li key={k} className={cn('flex items-center gap-2 rounded-md border px-3 py-1.5 font-jp',
                        n === q.correct ? 'border-success bg-success-soft' : n === mine ? 'border-danger bg-danger-soft' : 'border-border')}>
                        <span className="text-xs text-text-subtle">{n}</span>
                        <span lang="ja" className="flex-1">{c}</span>
                        {n === q.correct && <Check className="size-4 text-success" aria-label="Đáp án đúng" />}
                        {n === mine && n !== q.correct && <X className="size-4 text-danger" aria-label="Bạn chọn" />}
                      </li>
                    );
                  })}
                </ul>
                {!mine && <p className="text-xs text-danger">Bỏ trống</p>}
                {q.explanation && <p className="rounded-md bg-surface-muted px-3 py-2 text-sm">{q.explanation}</p>}
              </div>
            );
          })}
        </Card>
      ))}
    </div>
  );
}
