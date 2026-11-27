'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { setGrammarLearned } from '@/app/actions/marks';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { finishPractice, seeded } from '@/lib/practice';
import type { Exercise } from '@/lib/grammar';

const PASS = 0.8;

type Result = { ex: Exercise; ok: boolean };

/** Luyện tập: chọn mẫu điền chỗ trống và sắp xếp câu, có nút Kiểm tra. Đạt ≥ 80% thì đánh dấu đã thuộc các mẫu. */
export function Practice({ exercises, onPassed }: { exercises: Exercise[]; onPassed?: () => void }) {
  const [list, setList] = useState(exercises);
  const [i, setI] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [choice, setChoice] = useState<string | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  const ex = list[i];
  const done = i >= list.length;
  const options = useMemo(() => (ex?.kind === 'cloze' ? seeded(ex.choices, ex.id) : []), [ex]);
  const pool = useMemo(() => {
    if (ex?.kind !== 'arrange') return [];
    let order = seeded(ex.tokens.map((_, k) => k), ex.id);
    if (order.every((v, k) => v === k)) order = [...order.slice(1), order[0]]; // không để đúng sẵn
    return order;
  }, [ex]);

  const isRight = ex && (ex.kind === 'cloze' ? choice === ex.answer : picked.map((k) => ex.tokens[k]).join('') === ex.answer);
  const ready = ex && (ex.kind === 'cloze' ? choice !== null : picked.length === ex.tokens.length);

  const check = useCallback(() => {
    if (!ex || checked || !ready) return;
    setChecked(true);
    setResults((r) => [...r, { ex, ok: Boolean(isRight) }]);
  }, [ex, checked, ready, isRight]);

  const next = useCallback(() => {
    if (!checked) return;
    setChecked(false); setChoice(null); setPicked([]); setI((x) => x + 1);
    if (i + 1 >= list.length) finishPractice(results.filter((r) => r.ok).length);
  }, [checked, i, list.length, results]);

  const restart = (l: Exercise[]) => { setList(l); setI(0); setResults([]); setChoice(null); setPicked([]); setChecked(false); setSaved(null); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /input|textarea|select/i.test(e.target.tagName)) return;
      if (e.key === 'Enter') { e.preventDefault(); if (checked) next(); else check(); }
      const n = Number(e.key);
      if (ex?.kind === 'cloze' && !checked && n >= 1 && n <= options.length) setChoice(options[n - 1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ex, checked, options, check, next]);

  // Xong lượt đầy đủ: mẫu nào làm đúng ≥ 80% số câu của nó thì đánh dấu đã thuộc.
  useEffect(() => {
    if (!done || list !== exercises || saved !== null || !results.length) return;
    const byPoint = new Map<string, { ok: number; all: number }>();
    for (const r of results) {
      const s = byPoint.get(r.ex.pointId) ?? { ok: 0, all: 0 };
      s.all++; if (r.ok) s.ok++;
      byPoint.set(r.ex.pointId, s);
    }
    const passed = [...byPoint].filter(([, s]) => s.ok >= PASS * s.all).map(([id]) => id);
    setSaved('');
    if (passed.length) {
      setGrammarLearned(passed, true).then((r) => {
        if (r.ok) { setSaved(`Đã đánh dấu thuộc ${passed.length} mẫu.`); onPassed?.(); }
      });
    }
  }, [done, list, exercises, results, saved, onPassed]);

  if (!exercises.length) return <p className="text-sm text-text-muted">Mẫu này chưa có bài tập.</p>;

  if (done) {
    const ok = results.filter((r) => r.ok).length;
    const wrong = results.filter((r) => !r.ok).map((r) => r.ex);
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg bg-surface-muted p-6 text-center">
        <h3 className="text-lg">Đúng {ok}/{results.length} câu</h3>
        {saved && <p className="text-sm text-success">{saved}</p>}
        <div className="flex flex-wrap justify-center gap-2">
          {wrong.length > 0 && <Button variant="cta" onClick={() => restart(wrong)}><RotateCcw aria-hidden /> Làm lại {wrong.length} câu sai</Button>}
          <Button variant="outline" onClick={() => restart(exercises)}>Làm lại từ đầu</Button>
        </div>
      </div>
    );
  }

  const answerLine = picked.map((k) => ex.tokens[k]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-xs text-text-muted">
        <span>{ex.kind === 'cloze' ? 'Chọn mẫu điền vào chỗ trống' : 'Sắp xếp thành câu đúng'} · <span lang="ja" className="font-jp">{ex.pattern}</span></span>
        <span>{i + 1}/{list.length}</span>
      </div>

      {ex.kind === 'cloze' ? (
        <>
          <p lang="ja" className="font-jp text-xl leading-relaxed">
            {ex.prompt.split('＿＿＿').map((part, k, arr) => (
              <span key={k}>
                {part}
                {k < arr.length - 1 && (
                  <span className={cn('mx-1 inline-block min-w-16 rounded-md border-b-2 px-2 text-center', checked ? (isRight ? 'border-success text-success' : 'border-danger text-danger') : 'border-accent text-accent')}>
                    {choice ?? '＿＿'}
                  </span>
                )}
              </span>
            ))}
          </p>
          {ex.hint && <p className="text-sm text-text-muted">{ex.hint}</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {options.map((o, k) => (
              <button key={o} type="button" disabled={checked} onClick={() => setChoice(o)} aria-pressed={choice === o}
                className={cn('flex items-center gap-2 rounded-md border-2 px-3 py-2 text-left font-jp',
                  checked && o === ex.answer ? 'border-success bg-success-soft' :
                  checked && o === choice ? 'border-danger bg-danger-soft' :
                  choice === o ? 'border-accent bg-accent-soft' : 'border-border hover:bg-surface-muted')}>
                <span className="grid size-5 place-items-center rounded bg-surface-muted text-2xs text-text-muted">{k + 1}</span>
                <span lang="ja">{o}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-text-muted">{ex.prompt}</p>
          <div className={cn('flex min-h-14 flex-wrap items-center gap-1.5 rounded-md border-2 border-dashed p-2', checked ? (isRight ? 'border-success' : 'border-danger') : 'border-border-strong')} aria-label="Câu của bạn">
            {answerLine.length === 0 && <span className="text-sm text-text-subtle">Bấm các cụm bên dưới theo đúng thứ tự</span>}
            {picked.map((k, pos) => (
              <button key={k} type="button" disabled={checked} onClick={() => setPicked((p) => p.filter((_, x) => x !== pos))}
                className="rounded-md bg-accent-soft px-2 py-1 font-jp text-lg text-accent hover:brightness-95" lang="ja">
                {ex.tokens[k]}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" aria-label="Các cụm từ">
            {pool.map((k) => (
              <button key={k} type="button" disabled={checked || picked.includes(k)} onClick={() => setPicked((p) => [...p, k])}
                className="rounded-md border border-border bg-surface px-2 py-1 font-jp text-lg disabled:opacity-30" lang="ja">
                {ex.tokens[k]}
              </button>
            ))}
          </div>
          {checked && !isRight && <p className="text-sm">Đáp án: <span lang="ja" className="font-jp text-base">{ex.answer}</span></p>}
        </>
      )}

      <div className="flex items-center justify-between gap-2">
        <p role="status" className={cn('flex items-center gap-1 text-sm font-semibold', isRight ? 'text-success' : 'text-danger')}>
          {checked && (isRight ? <><Check className="size-4" aria-hidden /> Chính xác</> : <><X className="size-4" aria-hidden /> Chưa đúng</>)}
        </p>
        {checked ? <Button onClick={next}>Câu tiếp (Enter)</Button> : <Button onClick={check} disabled={!ready}>Kiểm tra</Button>}
      </div>
    </div>
  );
}
