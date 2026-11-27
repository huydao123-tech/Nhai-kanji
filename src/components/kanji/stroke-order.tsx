'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';
import { pathPoints, resample } from '@/lib/strokes';

// Điểm bắt đầu nét (lệnh M đầu tiên) để đặt số thứ tự.
const start = (d: string) => {
  const m = d.match(/^[Mm]\s*([-\d.]+)[,\s]*([-\d.]+)/);
  return m ? { x: Number(m[1]), y: Number(m[2]) } : { x: 0, y: 0 };
};

const STROKE_MS = 550;

// File KanjiVG gộp không có vị trí số nét: thử các điểm quanh đầu nét, chọn chỗ xa mọi nét và các số đã đặt.
export function labelPositions(paths: string[]) {
  const ink = paths.flatMap((d) => { const p = pathPoints(d); return p.length > 1 ? resample(p, 24) : p; });
  const placed: { x: number; y: number }[] = [];
  return paths.map((d) => {
    const p = start(d);
    let best = { x: p.x - 5, y: p.y - 2 }, score = -Infinity;
    for (const r of [6, 8, 10]) {
      for (let k = 0; k < 16; k++) {
        const t = (k / 16) * 2 * Math.PI;
        const c = { x: p.x + r * Math.cos(t), y: p.y + r * Math.sin(t) }; // tâm của con số
        if (c.x < 4 || c.x > 105 || c.y < 5 || c.y > 105) continue;
        const free = Math.min(6.5, ...ink.map(([x, y]) => Math.hypot(x - c.x, y - c.y)));
        const apart = Math.min(8, ...placed.map((q) => Math.hypot(q.x - c.x, q.y - c.y)));
        const v = free * 2 + apart - r * 0.35 - (c.y > p.y ? 0.6 : 0); // hoà điểm thì gần và ở phía trên
        if (v > score) { score = v; best = c; }
      }
    }
    placed.push(best);
    return { x: best.x, y: best.y + 2.4 }; // y của <text> là chân chữ
  });
}

export function StrokeOrder({ char, paths }: { char: string; paths: string[] }) {
  const [run, setRun] = useState(0);
  const labels = labelPositions(paths);
  if (!paths.length) return null;

  return (
    <figure className="relative rounded-lg border border-border bg-surface p-3 shadow-card">
      <svg
        key={run}
        viewBox="0 0 109 109"
        role="img"
        aria-label={`Thứ tự nét chữ ${char}, ${paths.length} nét`}
        className="stroke-anim aspect-square w-full"
        style={{ ['--stroke-ms' as string]: `${STROKE_MS}ms` }}
      >
        <line x1="54.5" y1="0" x2="54.5" y2="109" className="stroke-border" strokeDasharray="3 3" strokeWidth="0.6" />
        <line x1="0" y1="54.5" x2="109" y2="54.5" className="stroke-border" strokeDasharray="3 3" strokeWidth="0.6" />
        {/* nét mờ làm nền khi đang vẽ */}
        {run > 0 && paths.map((d, i) => <path key={`g${i}`} d={d} fill="none" className="stroke-border" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />)}
        {paths.map((d, i) => (
          <path
            key={i}
            d={d}
            pathLength={1}
            fill="none"
            className={run > 0 ? 'drawing stroke-text' : 'stroke-text'}
            style={run > 0 ? { animationDelay: `${i * STROKE_MS}ms` } : undefined}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {labels.map((p, i) => (
          <text key={`n${i}`} x={p.x} y={p.y} className="fill-danger" fontSize="6.5" fontWeight="600" textAnchor="middle">
            {i + 1}
          </text>
        ))}
      </svg>
      <figcaption className="mt-1 text-center text-xs text-text-muted">{paths.length} nét</figcaption>
      <button
        type="button"
        onClick={() => setRun((r) => r + 1)}
        className="absolute right-3 bottom-3 grid size-10 place-items-center rounded-full bg-accent text-on-accent shadow-raised hover:bg-accent-hover"
        aria-label="Xem cách viết từng nét"
      >
        <Play className="size-4" aria-hidden />
      </button>
    </figure>
  );
}
