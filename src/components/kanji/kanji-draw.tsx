'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Eraser, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

type Pt = [number, number];

/** Vẽ kanji để tra: gửi nét lên /api/recognize sau mỗi nét. */
export function KanjiDraw({ className, compact }: { className?: string; compact?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [strokes, setStrokes] = useState<Pt[][]>([]);
  const current = useRef<Pt[] | null>(null);
  const [chars, setChars] = useState<string[]>([]);
  const [error, setError] = useState(false);

  const redraw = (list: Pt[][]) => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const { width, height } = el.getBoundingClientRect();
    if (el.width !== Math.round(width * dpr)) { el.width = Math.round(width * dpr); el.height = Math.round(height * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = getComputedStyle(el).color;
    ctx.lineWidth = Math.max(4, width / 40);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of list) {
      ctx.beginPath();
      s.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (s.length === 1) ctx.lineTo(s[0][0] + 0.1, s[0][1]);
      ctx.stroke();
    }
  };

  useEffect(() => {
    redraw(strokes);
    if (!strokes.length) { setChars([]); return; }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch('/api/recognize', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ strokes }),
          signal: ctrl.signal,
        });
        const data = (await res.json()) as { chars?: string[] };
        setChars(data.chars ?? []);
        setError(!res.ok);
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setError(true);
      }
    }, 120);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [strokes]);

  const point = (e: React.PointerEvent): Pt => {
    const r = canvas.current!.getBoundingClientRect();
    return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10];
  };

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className={cn('relative aspect-square w-full overflow-hidden border bg-surface', compact ? 'rounded-md border-gray-300 dark:border-border-strong' : 'rounded-lg border-border')}>
        <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full">
          <line x1="50" y1="0" x2="50" y2="100" className="stroke-border" strokeDasharray="2 2" strokeWidth="0.5" />
          <line x1="0" y1="50" x2="100" y2="50" className="stroke-border" strokeDasharray="2 2" strokeWidth="0.5" />
        </svg>
        {!strokes.length && !compact && (
          <span className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-text-subtle">Vẽ kanji vào đây</span>
        )}
        <canvas
          ref={canvas}
          aria-label="Khung vẽ kanji. Vẽ từng nét bằng chuột hoặc ngón tay; chữ gợi ý hiện bên dưới."
          className="relative size-full touch-none text-text"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            current.current = [point(e)];
            redraw([...strokes, current.current]);
          }}
          onPointerMove={(e) => {
            if (!current.current) return;
            current.current.push(point(e));
            redraw([...strokes, current.current]);
          }}
          onPointerUp={() => {
            const s = current.current;
            current.current = null;
            if (s) setStrokes((prev) => [...prev, s.length > 400 ? s.filter((_, i) => i % Math.ceil(s.length / 400) === 0) : s]);
          }}
          onPointerCancel={() => { current.current = null; redraw(strokes); }}
        />
      </div>

      <div className={cn('flex items-center gap-2', compact && !strokes.length && 'hidden')}>
        <Button type="button" size="sm" variant="outline" onClick={() => setStrokes((s) => s.slice(0, -1))} disabled={!strokes.length}>
          <Undo2 aria-hidden /> Hoàn tác
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setStrokes([])} disabled={!strokes.length}>
          <Eraser aria-hidden /> Xoá
        </Button>
        <span className="ml-auto text-xs text-text-subtle">{strokes.length ? `${strokes.length} nét` : ''}</span>
      </div>

      <div aria-live="polite" className={compact ? undefined : 'min-h-12'}>
        {error ? (
          <p className="text-xs text-danger">Không nhận dạng được. Thử lại.</p>
        ) : chars.length ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Chữ gợi ý">
            {chars.map((c) => (
              <li key={c}>
                <Link href={`/${encodeURIComponent(c)}`} className="grid size-11 place-items-center rounded-md border border-border bg-surface font-jp text-2xl hover:border-accent hover:bg-accent-soft">
                  {c}
                </Link>
              </li>
            ))}
          </ul>
        ) : compact ? null : (
          <p className="text-xs text-text-subtle">Viết đúng thứ tự nét sẽ cho kết quả chính xác hơn.</p>
        )}
      </div>
    </div>
  );
}
