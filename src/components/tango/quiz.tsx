'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { markLessonLearned } from '@/app/actions/marks';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { finishPractice, shuffle } from '@/lib/practice';

export type QuizWord = { id: string; headword: string; reading: string; hanViet: string; meaning: string };
type Mode = 'reading' | 'meaning' | 'word';
type Question = { w: QuizWord; options: string[]; answer: string };

const MODES: { id: Mode; label: string }[] = [
  { id: 'reading', label: 'Cách đọc' },
  { id: 'meaning', label: 'Nghĩa' },
  { id: 'word', label: 'Từ' },
];
const PASS = 0.8;
const answerOf = (w: QuizWord, mode: Mode) => (mode === 'reading' ? w.reading : mode === 'meaning' ? w.meaning : w.headword);

function build(words: QuizWord[], pool: QuizWord[], mode: Mode): Question[] {
  const usable = mode === 'reading' ? words.filter((w) => w.headword !== w.reading) : words;
  const all = [...words, ...pool];
  return shuffle(usable).map((w) => {
    const answer = answerOf(w, mode);
    const others = shuffle([...new Set(all.map((x) => answerOf(x, mode)).filter((v) => v && v !== answer))]).slice(0, 3);
    return { w, answer, options: shuffle([answer, ...others]) };
  });
}

/** Trắc nghiệm 4 lựa chọn cho một bài từ vựng. */
export function Quiz({ words, pool, lessonId }: { words: QuizWord[]; pool: QuizWord[]; lessonId: string }) {
  const [mode, setMode] = useState<Mode>('meaning');
  // Câu hỏi trộn ngẫu nhiên: tạo sau khi mount để HTML server và client giống nhau (không lệch hydrate).
  const [qs, setQs] = useState<Question[] | null>(null);
  useEffect(() => { setQs(build(words, pool, 'meaning')); }, [words, pool]);
  const [full, setFull] = useState(true);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [wrong, setWrong] = useState<Question[]>([]);
  const [saved, setSaved] = useState(false);
  const scored = useRef<Question[] | null>(null);

  const start = useCallback((m: Mode, list?: QuizWord[]) => {
    setMode(m); setQs(build(list ?? words, pool, m)); setFull(!list); setI(0); setPicked(null); setWrong([]); setSaved(false);
  }, [words, pool]);

  const q = qs?.[i];
  const done = qs !== null && i >= qs.length;
  const score = (qs?.length ?? 0) - wrong.length;

  const choose = useCallback((opt: string) => {
    if (!q || picked !== null) return;
    setPicked(opt);
    if (opt !== q.answer) setWrong((w) => [...w, q]);
  }, [q, picked]);

  const next = useCallback(() => { if (picked !== null) { setPicked(null); setI((x) => x + 1); } }, [picked]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /input|textarea|select/i.test(e.target.tagName)) return;
      const n = Number(e.key);
      if (q && n >= 1 && n <= q.options.length) { e.preventDefault(); choose(q.options[n - 1]); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, choose, next]);

  useEffect(() => {
    if (!done || !qs || scored.current === qs) return;
    scored.current = qs;
    finishPractice(score);
  }, [done, qs, score]);

  useEffect(() => {
    if (done && full && qs.length && score >= PASS * qs.length && !saved) {
      setSaved(true);
      void markLessonLearned(lessonId);
    }
  }, [done, full, qs, score, saved, lessonId]);

  const tabs = useMemo(() => (
    <div role="tablist" aria-label="Dạng câu hỏi" className="flex gap-1 rounded-lg bg-practice-bar p-1">
      {MODES.map((m) => (
        <button key={m.id} role="tab" aria-selected={mode === m.id} type="button" onClick={() => start(m.id)}
          className={cn('rounded-md px-3 py-1.5 text-sm', mode === m.id ? 'bg-practice-raised font-semibold text-on-practice' : 'text-on-practice-muted hover:text-on-practice')}>
          {m.label}
        </button>
      ))}
    </div>
  ), [mode, start]);

  if (qs === null) return <div className="h-96 animate-pulse rounded-xl bg-practice" aria-busy="true" aria-label="Đang chuẩn bị câu hỏi" />;
  if (!qs.length || !q && !done) return null;

  if (done || !q) {
    const passed = full && score >= PASS * qs.length;
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl bg-practice p-6 text-center text-on-practice sm:p-8">
        {tabs}
        <h2 className="text-xl">Đúng {score}/{qs.length} câu</h2>
        {passed && <p className="text-sm text-on-practice-muted">Đạt từ 80%: bài này được tính là đã học.</p>}
        {wrong.length > 0 && (
          <ul className="w-full max-w-md text-left text-sm">
            {wrong.map((x) => (
              <li key={x.w.id} className="flex justify-between gap-3 border-b border-practice-raised py-1.5">
                <span lang="ja" className="font-jp">{x.w.headword}</span>
                <span className="text-on-practice-muted">{x.answer}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          {wrong.length > 0 && <Button variant="cta" onClick={() => start(mode, wrong.map((x) => x.w))}><RotateCcw aria-hidden /> Làm lại {wrong.length} câu sai</Button>}
          <Button variant={wrong.length ? 'ghost' : 'cta'} className={wrong.length ? 'text-on-practice hover:bg-practice-raised' : undefined} onClick={() => start(mode)}>Làm lại cả bài</Button>
        </div>
      </div>
    );
  }

  const prompt =
    mode === 'word' ? (
      <span className="flex flex-col items-center gap-1">
        {q.w.hanViet && <span className="text-sm font-bold tracking-wide text-on-practice-muted uppercase">{q.w.hanViet}</span>}
        <span className="text-2xl">{q.w.meaning}</span>
      </span>
    ) : (
      <span className="flex flex-col items-center gap-2">
        <span lang="ja" className="font-jp text-5xl sm:text-6xl">{q.w.headword}</span>
        {mode === 'meaning' && q.w.reading !== q.w.headword && <span lang="ja" className="font-jp text-on-practice-muted">{q.w.reading}</span>}
      </span>
    );

  return (
    <div className="flex flex-col gap-4 rounded-xl bg-practice p-4 text-on-practice sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {tabs}
        <span className="text-sm text-on-practice-muted">{i + 1}/{qs.length} · đúng {i + (picked !== null ? 1 : 0) - wrong.length}</span>
      </div>
      <div className="grid min-h-40 place-items-center rounded-lg bg-practice-raised p-6 text-center">{prompt}</div>
      <div className="grid gap-2 sm:grid-cols-2">
        {q.options.map((opt, k) => {
          const state = picked === null ? 'idle' : opt === q.answer ? 'right' : opt === picked ? 'wrong' : 'dim';
          return (
            <button
              key={opt}
              type="button"
              onClick={() => choose(opt)}
              disabled={picked !== null}
              className={cn(
                'flex items-center gap-3 rounded-lg border-2 px-4 py-3 text-left transition-colors',
                state === 'idle' && 'border-practice-raised bg-practice-bar hover:border-on-practice-muted',
                state === 'right' && 'border-success bg-success text-surface',
                state === 'wrong' && 'border-danger bg-danger text-on-danger',
                state === 'dim' && 'border-practice-raised bg-practice-bar opacity-60',
              )}
            >
              <span className="grid size-6 shrink-0 place-items-center rounded bg-practice-raised text-xs text-on-practice">{k + 1}</span>
              <span lang={mode === 'meaning' ? undefined : 'ja'} className={mode === 'meaning' ? '' : 'font-jp text-lg'}>{opt}</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => choose('')} disabled={picked !== null} className="text-sm text-on-practice-muted underline-offset-2 hover:underline disabled:opacity-40">Câu này bó tay</button>
        <Button onClick={next} disabled={picked === null} variant="cta">Câu tiếp (Enter)</Button>
      </div>
      <div className="h-1.5 overflow-hidden rounded-pill bg-practice-bar" aria-hidden>
        <div className="h-full bg-success transition-[width]" style={{ width: `${(i / qs.length) * 100}%` }} />
      </div>
    </div>
  );
}
