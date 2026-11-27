'use client';

import { useCallback, useEffect, useState } from 'react';
import { PracticeBar, PracticeResult, isTyping, practiceBox } from '@/components/practice/parts';
import { Furigana } from '@/components/tango/furigana';
import { Button } from '@/components/ui/button';
import { PARTICLES } from '@/config/particles';
import { useT } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { finishPractice, shuffle } from '@/lib/practice';

type Item = { id: string; jp: string; vi: string; answer: string };
type Question = Item & { options: string[] };
const ALL: Item[] = PARTICLES.flatMap((p) => p.quiz.map((q, i) => ({ id: `${p.p}${i}`, ...q, answer: p.p })));
// Trợ từ thay được cho nhau trong cùng chỗ trống: không đưa vào phương án nhiễu.
const CONFUSABLE: Record<string, string[]> = {
  は: ['が', 'も'], が: ['は', 'も'], を: ['は', 'も', 'が', 'だけ'], に: ['へ', 'は', 'も'], で: ['に', 'と', 'は'], と: ['や', 'も', 'に', 'は', 'も'], も: ['は', 'が'],
  や: ['と', 'も', 'の', 'か'], から: ['より', 'に', 'は', 'も'], まで: ['に', 'は', 'も'], しか: ['も', 'は', 'だけ'], のに: ['が', 'ので', 'から'], より: ['は', 'も', 'が', 'のに'], の: ['は'],
};
const build = (list: Item[]): Question[] => shuffle(list).map((q) => ({
  ...q,
  options: shuffle([q.answer, ...shuffle(['は', 'が', 'を', 'に', 'で', 'と', 'も', 'の', 'から', 'まで', 'より', 'しか'].filter((p) => p !== q.answer && !CONFUSABLE[q.answer]?.includes(p))).slice(0, 3)]),
}));

export function ParticleQuiz() {
  const t = useT();
  const [qs, setQs] = useState<Question[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [wrong, setWrong] = useState<Question[]>([]);
  const start = useCallback((l: Item[]) => { setQs(build(l)); setI(0); setPicked(null); setWrong([]); }, []);

  const q = qs?.[i];
  const choose = useCallback((o: string) => { if (!q || picked !== null) return; setPicked(o); if (o !== q.answer) setWrong((w) => [...w, q]); }, [q, picked]);
  const next = useCallback(() => {
    if (picked === null || !qs) return;
    setPicked(null); setI(i + 1);
    if (i + 1 >= qs.length) finishPractice(qs.length - wrong.length);
  }, [picked, qs, i, wrong.length]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!q || isTyping(e)) return;
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) { e.preventDefault(); choose(q.options[n - 1]); }
      else if (e.key === 'Enter' && picked !== null && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, choose, next, picked]);

  if (!qs) return <Button variant="cta" size="lg" className="self-start" onClick={() => start(ALL)}>{t('c.start')} · {ALL.length} câu</Button>;
  if (!q) {
    return <PracticeResult score={qs.length - wrong.length} total={qs.length} onRestart={() => start(ALL)} onRetry={() => start(wrong)}
      wrong={wrong.map((w) => ({ key: w.id, left: w.jp.replace(/\{([^|}]+)\|[^}]+\}/g, '$1').replace('＿', `【${w.answer}】`), right: w.vi }))} />;
  }
  return (
    <div className={practiceBox}>
      <div className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-lg bg-practice-raised p-5 text-center">
        <Furigana text={q.jp.replace('＿', picked !== null ? `【${q.answer}】` : '（　）')} className="font-jp text-2xl leading-loose" />
        <p className="text-on-practice-muted">{q.vi}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {q.options.map((o, k) => (
          <button key={o} type="button" lang="ja" disabled={picked !== null} onClick={() => choose(o)}
            className={cn('rounded-lg border-2 px-4 py-3 font-jp text-xl', picked !== null && o === q.answer ? 'border-success bg-success text-on-success' : picked === o ? 'border-danger bg-danger text-on-danger' : 'border-practice-raised bg-practice-bar', picked !== null && o !== q.answer && o !== picked && 'opacity-60')}>
            <span className="mr-2 text-xs opacity-70">{k + 1}</span>{o}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <span className="text-sm text-on-practice-muted">{i + 1}/{qs.length}</span>
        <Button variant="cta" onClick={next} disabled={picked === null}>{t('c.next')} (Enter)</Button>
      </div>
      <PracticeBar value={i} total={qs.length} />
    </div>
  );
}
