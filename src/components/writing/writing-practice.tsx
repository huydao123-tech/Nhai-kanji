'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Eraser, Lightbulb, RotateCcw } from 'lucide-react';
import { Button, buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useT } from '@/i18n/client';
import { cn } from '@/lib/cn';
import type { KanjiInfo } from '@/lib/kanji-info';
import { finishPractice } from '@/lib/practice';
import { pathPoints, resample, type Pt } from '@/lib/strokes';

type Mode = 'trace' | 'memory';
const SIZE = 109; // khung KanjiVG
const K = 16;
const HINT_AFTER = 2;
const PASS_MISSES = 2; // tối đa số nét sai để chữ được tính là viết được

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mean = (a: Pt[], b: Pt[]) => a.reduce((s, p, i) => s + dist(p, b[i]), 0) / a.length;

/** Nét vẽ có khớp nét mẫu không: gần về vị trí, đúng hướng, đầu và cuối nét không lệch quá. */
function matches(user: Pt[], d: string) {
  const ref = resample(pathPoints(d), K), u = resample(user, K);
  const avg = mean(u, ref), reversed = mean([...u].reverse(), ref);
  return avg < 17 && dist(u[0], ref[0]) < 26 && dist(u[K - 1], ref[K - 1]) < 28 && avg <= reversed + 1;
}

function Pad({ info, mode, onDone }: { info: KanjiInfo; mode: Mode; onDone: (misses: number) => void }) {
  const t = useT();
  const svg = useRef<SVGSVGElement>(null);
  const [done, setDone] = useState(0);
  const [misses, setMisses] = useState(0);
  const [streakMiss, setStreakMiss] = useState(0);
  const [hint, setHint] = useState(false);
  const [drawing, setDrawing] = useState<Pt[] | null>(null);
  const [bad, setBad] = useState<Pt[] | null>(null);
  const total = info.paths.length;
  const finished = done >= total;
  const showNext = !finished && (mode === 'trace' || hint || streakMiss >= HINT_AFTER);

  const reset = () => { setDone(0); setMisses(0); setStreakMiss(0); setHint(false); setBad(null); };
  const point = (e: React.PointerEvent): Pt => {
    const r = svg.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * SIZE, ((e.clientY - r.top) / r.height) * SIZE];
  };
  const end = () => {
    const s = drawing;
    setDrawing(null);
    if (!s || finished) return;
    if (s.length > 1 && matches(s, info.paths[done])) {
      setBad(null); setDone(done + 1); setStreakMiss(0); setHint(false);
      if (done + 1 >= total) onDone(misses);
    } else {
      setBad(s); setMisses((m) => m + 1); setStreakMiss((m) => m + 1);
    }
  };
  const line = (p: Pt[]) => p.map((q) => q.map((n) => n.toFixed(1)).join(',')).join(' ');

  return (
    <div className="flex flex-col gap-3">
      <svg ref={svg} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`Khung viết chữ ${info.char}, nét ${Math.min(done + 1, total)} trên ${total}`}
        className={cn('stroke-anim aspect-square w-full touch-none rounded-lg border-2 bg-surface', finished ? 'border-success' : 'border-border')}
        onPointerDown={(e) => { if (finished) return; e.currentTarget.setPointerCapture(e.pointerId); setBad(null); setDrawing([point(e)]); }}
        onPointerMove={(e) => { if (drawing) { const p = point(e); setDrawing((s) => s && [...s, p]); } }}
        onPointerUp={end} onPointerCancel={() => setDrawing(null)}>
        <line x1={SIZE / 2} y1="0" x2={SIZE / 2} y2={SIZE} className="stroke-border" strokeDasharray="3 3" strokeWidth="0.6" />
        <line x1="0" y1={SIZE / 2} x2={SIZE} y2={SIZE / 2} className="stroke-border" strokeDasharray="3 3" strokeWidth="0.6" />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
          {mode === 'trace' && info.paths.map((d, i) => i >= done && <path key={`g${i}`} d={d} className="stroke-border-strong" strokeWidth="4" opacity="0.6" />)}
          {showNext && <path key={`h${done}-${streakMiss}`} d={info.paths[done]} pathLength={1} className="drawing stroke-accent" strokeWidth="3" opacity="0.7" style={{ ['--stroke-ms' as string]: '900ms' }} />}
          {info.paths.slice(0, done).map((d, i) => <path key={i} d={d} className={finished ? 'stroke-success' : 'stroke-text'} strokeWidth="4.5" />)}
          {bad && <polyline points={line(bad)} className="stroke-danger" strokeWidth="3.5" opacity="0.6" />}
          {drawing && <polyline points={line(drawing)} className="stroke-text" strokeWidth="4" />}
        </g>
      </svg>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setHint(true)} disabled={finished || mode === 'trace'}><Lightbulb aria-hidden /> Gợi ý nét</Button>
        <Button size="sm" variant="ghost" onClick={reset} disabled={!done && !misses}><Eraser aria-hidden /> Viết lại</Button>
        <span role="status" className={cn('ml-auto text-sm', finished ? 'font-semibold text-success' : 'text-text-muted')}>
          {finished ? `${t('c.correct')} · sai ${misses} nét` : bad ? 'Nét này chưa đúng, thử lại' : `Nét ${done + 1}/${total}`}
        </span>
      </div>
    </div>
  );
}

/** Luyện viết theo thứ tự nét: tô theo mẫu hoặc viết nhớ. */
export function WritingPractice({ items, title, nextHref, pickerHref }: { items: KanjiInfo[]; title: string; nextHref?: string; pickerHref: string }) {
  const t = useT();
  const list = useMemo(() => items.filter((k) => k.paths.length), [items]);
  const [mode, setMode] = useState<Mode>('trace');
  const [i, setI] = useState(0);
  const [results, setResults] = useState<Record<string, number>>({});
  const [round, setRound] = useState(0);
  const k = list[i];

  const restart = (m: Mode) => { setMode(m); setI(0); setResults({}); setRound((r) => r + 1); };
  const onDone = useCallback((misses: number) => { if (k) setResults((r) => ({ ...r, [k.char]: misses })); }, [k]);
  const next = () => {
    if (i + 1 >= list.length) finishPractice(Object.values(results).filter((m) => m <= PASS_MISSES).length);
    setI(i + 1);
  };
  const go = (n: number) => { setI(n); setRound((r) => r + 1); };

  if (!list.length) return <Card><p className="text-sm text-text-muted">Không có chữ nào để luyện.</p></Card>;

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <h1 className="text-lg">{t('nav.write')} <span className="text-sm font-normal text-text-muted">· {title}</span></h1>
        <div className="flex gap-1 rounded-lg border border-border p-1">
          {([['trace', 'Tô theo mẫu'], ['memory', 'Viết nhớ']] as const).map(([m, label]) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => restart(m)} className={cn('rounded-md px-3 py-1.5 text-sm', mode === m ? 'bg-accent font-semibold text-on-accent' : 'hover:bg-surface-muted')}>{label}</button>
          ))}
        </div>
        <Link href={pickerHref} className={buttonClass('ghost', 'sm', 'ml-auto')}>Chọn chữ khác</Link>
      </Card>

      <ul className="flex gap-1.5 overflow-x-auto p-1" aria-label="Các chữ">
        {list.map((x, n) => (
          <li key={x.char}>
            <button type="button" onClick={() => go(n)} aria-current={n === i} lang="ja"
              className={cn('grid size-11 place-items-center rounded-md border font-jp text-2xl',
                results[x.char] === undefined ? 'border-border bg-surface' : results[x.char] <= PASS_MISSES ? 'border-success bg-success-soft' : 'border-warning-border bg-warning-bg',
                n === i && 'ring-2 ring-accent')}>
              {mode === 'memory' && results[x.char] === undefined ? n + 1 : x.char}
            </button>
          </li>
        ))}
      </ul>

      {k ? (
        <div className="grid items-start gap-4 md:grid-cols-[minmax(0,420px)_1fr]">
          <Pad key={`${k.char}-${round}`} info={k} mode={mode} onDone={onDone} />
          <Card className="flex flex-col gap-3">
            <div className="text-2xl font-bold">{k.hanViet}</div>
            <p className="text-lg">{k.meaning}</p>
            <dl className="grid grid-cols-[4rem_1fr] gap-y-1 text-sm">
              <dt className="text-text-muted">Âm On</dt><dd lang="ja" className="font-jp">{k.on.join('、') || '—'}</dd>
              <dt className="text-text-muted">Âm Kun</dt><dd lang="ja" className="font-jp">{k.kun.join('、') || '—'}</dd>
              <dt className="text-text-muted">Số nét</dt><dd>{k.paths.length}</dd>
            </dl>
            {(mode === 'trace' || results[k.char] !== undefined) && <Link href={`/${encodeURIComponent(k.char)}`} className="text-sm text-accent hover:underline">Xem chi tiết chữ <span lang="ja" className="font-jp">{k.char}</span></Link>}
            <Button className="self-start" variant={results[k.char] === undefined ? 'outline' : 'cta'} onClick={next}>{i + 1 >= list.length ? 'Xem kết quả' : 'Chữ tiếp'} <ChevronRight aria-hidden /></Button>
          </Card>
        </div>
      ) : (
        <Card className="flex flex-col items-start gap-3">
          <h2 className="text-lg">Viết được {Object.values(results).filter((m) => m <= PASS_MISSES).length}/{list.length} chữ</h2>
          <p className="text-sm text-text-muted">Tính là viết được khi sai không quá {PASS_MISSES} nét.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="cta" onClick={() => restart(mode)}><RotateCcw aria-hidden /> {t('c.restart')}</Button>
            {mode === 'trace' && <Button variant="outline" onClick={() => restart('memory')}>Viết nhớ</Button>}
            {nextHref && <Link href={nextHref} className={buttonClass('outline')}>Nhóm tiếp <ChevronRight aria-hidden /></Link>}
          </div>
        </Card>
      )}
    </div>
  );
}
