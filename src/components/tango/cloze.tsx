'use client';

import { useCallback, useEffect, useState } from 'react';
import { PracticeBar, PracticeResult, isTyping, practiceBox } from '@/components/practice/parts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useT } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { finishPractice, shuffle } from '@/lib/practice';
import type { ClozeItem } from '@/lib/sentences';
import { Furigana } from './furigana';

type Question = ClozeItem & { options: string[] };

function build(items: ClozeItem[], all: ClozeItem[], extra: string[]): Question[] {
  return shuffle(items).map((it) => {
    // Phương án nhiễu: ưu tiên từ cùng loại trong bài, thiếu thì lấy từ khác trong bộ.
    const same = shuffle(all.filter((x) => x.pos === it.pos).map((x) => x.answer));
    const pool = [...new Set([...same, ...shuffle(all.map((x) => x.answer)), ...shuffle(extra)])].filter((x) => x !== it.answer && !it.jp.includes(x));
    return { ...it, options: shuffle([it.answer, ...pool.slice(0, 3)]) };
  });
}

/** Câu có chỗ trống + bản dịch, chọn từ đúng. */
export function Cloze({ items, extra }: { items: ClozeItem[]; extra: string[] }) {
  const t = useT();
  const [qs, setQs] = useState<Question[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [wrong, setWrong] = useState<Question[]>([]);

  const start = useCallback((list: ClozeItem[]) => { setQs(build(list, items, extra)); setI(0); setPicked(null); setWrong([]); }, [items, extra]);
  useEffect(() => { start(items); }, [start, items]);

  const q = qs?.[i];
  const choose = useCallback((o: string) => {
    if (!q || picked !== null) return;
    setPicked(o);
    if (o !== q.answer) setWrong((w) => [...w, q]);
  }, [q, picked]);
  const next = useCallback(() => {
    if (picked === null || !qs) return;
    setPicked(null); setI(i + 1);
    if (i + 1 >= qs.length) finishPractice(qs.length - wrong.length);
  }, [picked, qs, i, wrong.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e) || !q) return;
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) { e.preventDefault(); choose(q.options[n - 1]); }
      else if ((e.key === 'Enter' || e.key === ' ') && picked !== null) { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, choose, next, picked]);

  if (!items.length) return <Card><p className="text-sm text-text-muted">{t('sent.none')}</p></Card>;
  if (!qs) return <div className="h-96 animate-pulse rounded-xl bg-practice" aria-busy="true" />;
  if (!q) {
    return <PracticeResult score={qs.length - wrong.length} total={qs.length} onRestart={() => start(items)} onRetry={() => start(wrong)}
      wrong={wrong.map((x) => ({ key: x.id, left: x.jp, right: x.answer }))} />;
  }

  return (
    <div className={practiceBox}>
      <div className="flex items-center justify-between gap-2 text-sm text-on-practice-muted">
        <span>{t('cloze.title')}</span>
        <span>{i + 1}/{qs.length}</span>
      </div>
      <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg bg-practice-raised p-6 text-center">
        {picked === null ? (
          <p lang="ja" className="font-jp text-2xl leading-relaxed">
            {q.before}<span className="mx-1 inline-block min-w-20 border-b-2 border-highlight">&nbsp;</span>{q.after}
          </p>
        ) : (
          <Furigana text={q.furigana || q.jp} className="font-jp text-2xl leading-loose" />
        )}
        <p className="text-on-practice-muted">{q.translation}</p>
        {picked !== null && <p className="text-sm">{q.answer}: {q.meaning}</p>}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {q.options.map((o, k) => {
          const s = picked === null ? 'idle' : o === q.answer ? 'right' : o === picked ? 'wrong' : 'dim';
          return (
            <button key={o} type="button" onClick={() => choose(o)} disabled={picked !== null}
              className={cn('flex items-center gap-3 rounded-lg border-2 px-4 py-3 text-left transition-colors',
                s === 'idle' && 'border-practice-raised bg-practice-bar hover:border-on-practice-muted',
                s === 'right' && 'border-success bg-success text-on-success', s === 'wrong' && 'border-danger bg-danger text-on-danger',
                s === 'dim' && 'border-practice-raised bg-practice-bar opacity-60')}>
              <span className="grid size-6 shrink-0 place-items-center rounded bg-practice-raised text-xs text-on-practice">{k + 1}</span>
              <span lang="ja" className="font-jp text-lg">{o}</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => choose('')} disabled={picked !== null} className="text-sm text-on-practice-muted underline-offset-2 hover:underline disabled:opacity-40">{t('c.skip')}</button>
        <Button variant="cta" onClick={next} disabled={picked === null}>{t('c.next')} (Enter)</Button>
      </div>
      <PracticeBar value={i} total={qs.length} />
    </div>
  );
}
