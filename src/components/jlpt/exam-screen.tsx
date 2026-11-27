'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, Flag, LogOut, Send } from 'lucide-react';
import { saveAnswers, submitAttempt } from '@/app/actions/jlpt';
import { LevelBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import type { ExamMondai } from '@/lib/jlpt';
import { Stem } from './stem';

type Props = {
  attemptId: string;
  level: number;
  title: string;
  partName: string;
  backHref: string;
  mondai: ExamMondai[];
  initialAnswers: Record<string, number>;
  initialFlagged: string[];
  /** Thời gian còn lại lúc server render (ms): đồng hồ chạy từ đây, không phụ thuộc giờ máy. */
  remainingMs: number;
};

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export function ExamScreen({ attemptId, level, title, partName, backHref, mondai, initialAnswers, initialFlagged, remainingMs }: Props) {
  const router = useRouter();
  const [answers, setAnswers] = useState(initialAnswers);
  const [flagged, setFlagged] = useState<string[]>(initialFlagged);
  const [left, setLeft] = useState(remainingMs);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'dirty' | 'error'>('saved');
  const [submitting, startSubmit] = useTransition();
  const submitDialog = useRef<HTMLDialogElement>(null);
  const exitDialog = useRef<HTMLDialogElement>(null);
  const submitted = useRef(false);
  const latest = useRef({ answers, flagged });
  latest.current = { answers, flagged };

  const questions = mondai.flatMap((m) => m.questions);
  const answered = questions.filter((q) => answers[q.id]).length;

  const submit = useCallback(() => {
    if (submitted.current) return;
    submitted.current = true;
    submitDialog.current?.close();
    startSubmit(async () => {
      await submitAttempt(attemptId, latest.current.answers);
      router.refresh();
    });
  }, [attemptId, router]);

  // Đồng hồ: đếm theo thời gian trôi trên máy kể từ lúc mở trang, mốc là số giây còn lại server tính.
  useEffect(() => {
    const t0 = performance.now();
    const id = setInterval(() => {
      const ms = remainingMs - (performance.now() - t0);
      setLeft(ms);
      if (ms <= 0) { clearInterval(id); submit(); }
    }, 500);
    return () => clearInterval(id);
  }, [remainingMs, submit]);

  // Lưu nháp sau mỗi thay đổi.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setSaveState('dirty');
    const t = setTimeout(async () => {
      setSaveState('saving');
      const r = await saveAnswers(attemptId, latest.current.answers, latest.current.flagged).catch(() => ({ ok: false, expired: false }));
      if (r.expired) submit();
      setSaveState(r.ok ? 'saved' : 'error');
    }, 800);
    return () => clearTimeout(t);
  }, [answers, flagged, attemptId, submit]);

  const choose = (qid: string, n: number) => setAnswers((a) => ({ ...a, [qid]: n }));
  const toggleFlag = (qid: string) => setFlagged((f) => (f.includes(qid) ? f.filter((x) => x !== qid) : [...f, qid]));
  const jump = (qid: string) => document.getElementById(`q-${qid}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });

  const urgent = left < 5 * 60_000;
  const grid = (
    <div className="flex flex-col gap-3">
      {mondai.map((m) => {
        const done = m.questions.filter((q) => answers[q.id]).length;
        return (
          <div key={m.id}>
            <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
              <span lang="ja" className="font-jp font-semibold">{m.label}</span>
              <span className="text-text-subtle">{done}/{m.questions.length}</span>
            </div>
            <div className="grid grid-cols-6 gap-1">
              {m.questions.map((q) => (
                <button key={q.id} type="button" onClick={() => jump(q.id)} aria-label={`Câu ${q.number}${answers[q.id] ? ', đã làm' : ''}${flagged.includes(q.id) ? ', đã đánh dấu' : ''}`}
                  className={cn('relative grid h-8 place-items-center rounded-md border text-xs font-semibold',
                    answers[q.id] ? 'border-accent bg-accent text-on-accent' : 'border-border bg-surface hover:bg-surface-muted')}>
                  {q.number}
                  {flagged.includes(q.id) && <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-cta" aria-hidden />}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-surface px-4 py-2.5">
        <LevelBadge level={level} />
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{title} · {partName}</div>
          <div className="text-xs text-text-muted">{answered}/{questions.length} câu · {saveState === 'saving' ? 'Đang lưu…' : saveState === 'dirty' ? 'Chưa lưu' : saveState === 'error' ? 'Lưu lỗi, sẽ thử lại khi chọn tiếp' : 'Đã lưu nháp'}</div>
        </div>
        <div role="timer" aria-live="off" aria-label={`Thời gian còn lại ${fmt(left)}`}
          className={cn('ml-auto flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-lg font-bold tabular-nums', urgent ? 'bg-danger-soft text-danger' : 'bg-surface-muted')}>
          <Clock className="size-4" aria-hidden /> {fmt(left)}
        </div>
        <Button variant="primary" size="sm" onClick={() => (answered < questions.length ? submitDialog.current?.showModal() : submit())} loading={submitting}>
          {!submitting && <Send aria-hidden />} Nộp bài
        </Button>
        <Button variant="ghost" size="sm" onClick={() => exitDialog.current?.showModal()}><LogOut aria-hidden /> Thoát</Button>
      </header>

      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-4 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-20 rounded-lg border border-border bg-surface p-3 shadow-card">{grid}</div>
        </aside>
        <details className="rounded-lg border border-border bg-surface p-3 lg:hidden">
          <summary className="cursor-pointer text-sm font-semibold">Danh sách câu ({answered}/{questions.length})</summary>
          <div className="mt-3">{grid}</div>
        </details>

        <main className="flex min-w-0 flex-col gap-6">
          {mondai.map((m) => (
            <section key={m.id} aria-labelledby={`m-${m.id}`} className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-card sm:p-5">
              <h2 id={`m-${m.id}`} className="flex items-baseline gap-2">
                <span lang="ja" className="font-jp text-lg">{m.label}</span>
                <span className="text-sm text-text-subtle">{m.kindLabel}</span>
              </h2>
              <p lang="ja" className="rounded-md bg-surface-muted px-3 py-2 font-jp text-sm">{m.instruction}</p>
              {m.passage && (
                <div className="rounded-md border border-border-strong px-4 py-3 font-jp text-base leading-loose">
                  <Stem text={m.passage} />
                </div>
              )}
              {m.questions.map((q) => (
                <div key={q.id} id={`q-${q.id}`} className="flex scroll-mt-24 flex-col gap-2 border-t border-border pt-3 first-of-type:border-0">
                  <div className="flex items-start gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-md bg-text text-xs font-bold text-surface">{q.number}</span>
                    <Stem text={q.stem} className="flex-1 font-jp text-lg leading-relaxed" />
                    <button type="button" onClick={() => toggleFlag(q.id)} aria-pressed={flagged.includes(q.id)} aria-label={`Đánh dấu câu ${q.number}`}
                      className={cn('grid size-8 shrink-0 place-items-center rounded-md hover:bg-surface-muted', flagged.includes(q.id) ? 'text-cta' : 'text-text-subtle')}>
                      <Flag className="size-4" fill={flagged.includes(q.id) ? 'currentColor' : 'none'} aria-hidden />
                    </button>
                  </div>
                  <div role="radiogroup" aria-label={`Câu ${q.number}`} className="grid gap-2 sm:grid-cols-2">
                    {q.choices.map((c, k) => {
                      const on = answers[q.id] === k + 1;
                      return (
                        <button key={k} type="button" role="radio" aria-checked={on} onClick={() => choose(q.id, k + 1)}
                          className={cn('flex items-start gap-2 rounded-md border-2 px-3 py-2 text-left font-jp', on ? 'border-accent bg-accent-soft' : 'border-border hover:bg-surface-muted')}>
                          <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border text-xs', on ? 'border-accent bg-accent text-on-accent' : 'border-border-strong')}>{k + 1}</span>
                          <span lang="ja">{c}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>
          ))}
          <div className="flex justify-end">
            <Button onClick={() => (answered < questions.length ? submitDialog.current?.showModal() : submit())} loading={submitting}>Nộp bài</Button>
          </div>
        </main>
      </div>

      <dialog ref={submitDialog} className="m-auto w-[min(92vw,420px)] rounded-lg border border-border bg-surface p-5 text-text shadow-pop backdrop:bg-black/40">
        <h2 className="text-lg">Nộp bài?</h2>
        <p className="mt-1 text-sm text-text-muted">Còn {questions.length - answered} câu chưa làm. Câu bỏ trống tính là sai.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => submitDialog.current?.close()}>Làm tiếp</Button>
          <Button onClick={submit}>Nộp bài</Button>
        </div>
      </dialog>
      <dialog ref={exitDialog} className="m-auto w-[min(92vw,420px)] rounded-lg border border-border bg-surface p-5 text-text shadow-pop backdrop:bg-black/40">
        <h2 className="text-lg">Thoát khỏi bài thi?</h2>
        <p className="mt-1 text-sm text-text-muted">Bài làm đã lưu nháp. Đồng hồ vẫn chạy: quay lại trước khi hết giờ để làm tiếp, hết giờ thì phần đã lưu sẽ được chấm.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => exitDialog.current?.close()}>Tiếp tục làm</Button>
          <Button variant="danger" onClick={async () => {
            // Lưu ngay phần chưa kịp lưu nháp rồi mới rời trang.
            await saveAnswers(attemptId, latest.current.answers, latest.current.flagged).catch(() => null);
            router.push(backHref);
          }}>Thoát</Button>
        </div>
      </dialog>
    </div>
  );
}
