'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUp, Maximize, Minimize, RotateCw } from 'lucide-react';
import type { DiagramNode } from '@/lib/kanji';
import { cn } from '@/lib/cn';

const ROLE = { sound: 'gợi âm', meaning: 'bộ thủ' } as const;
const COL = 132, ROW = 150, R = 34;

type Placed = { n: DiagramNode; x: number; y: number; depth: number };

/** Xếp cây: lá cách đều, nút cha ở giữa các con. */
function layout(tree: DiagramNode) {
  const nodes: Placed[] = [], edges: [Placed, Placed][] = [];
  let leaf = 0;
  const walk = (n: DiagramNode, depth: number): Placed => {
    const p: Placed = { n, x: 0, y: depth * ROW, depth };
    const kids = (n.c ?? []).map((c) => walk(c, depth + 1));
    p.x = kids.length ? (kids[0].x + kids[kids.length - 1].x) / 2 : leaf++ * COL;
    kids.forEach((k) => edges.push([p, k]));
    nodes.push(p);
    return p;
  };
  walk(tree, 0);
  return { nodes, edges, w: Math.max(0, (leaf - 1) * COL), h: Math.max(...nodes.map((p) => p.y)) };
}

/** Sơ đồ chiết tự: kéo để di chuyển, lăn chuột để phóng to, bấm vào bộ phận để mở chữ đó. */
export function PartsDiagram({ tree, char, name }: { tree: DiagramNode | null; char: string; name: string }) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState(true); // gốc ở trên
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [full, setFull] = useState(false);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const g = useMemo(() => layout(tree ?? { e: char, name, link: null }), [tree, char, name]);
  const y = (v: number) => (up ? v : g.h - v);
  // Khung nhìn tối thiểu để cây nhỏ (một, hai nút) không bị phóng quá to.
  const vw = Math.max(g.w + 160, 760), vh = Math.max(g.h + 190, 470);
  const box = `${g.w / 2 - vw / 2} ${g.h / 2 - vh / 2 + 10} ${vw} ${vh}`;

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === root.current);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  // Lăn chuột: cần listener không passive để chặn cuộn trang.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && document.fullscreenElement !== el) return; // ngoài toàn màn hình thì Ctrl + lăn mới phóng
      e.preventDefault();
      setView((v) => ({ ...v, k: Math.min(3, Math.max(0.4, v.k * (e.deltaY < 0 ? 1.1 : 1 / 1.1))) }));
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);
  const reset = useCallback(() => setView({ x: 0, y: 0, k: 1 }), []);
  const toggleFull = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void root.current?.requestFullscreen?.().catch(() => {}); };
  const open = (n: DiagramNode) => { if (!drag.current?.moved && n.link && n.link !== char) router.push(`/${encodeURIComponent(n.link)}`); };

  const btn = 'grid size-10 place-items-center rounded-md border border-gray-200 hover:bg-surface-muted dark:border-border';
  return (
    <div ref={root} className="relative size-full min-h-80 overflow-hidden bg-surface">
      <svg viewBox={box} className="absolute inset-0 size-full cursor-grab touch-none select-none active:cursor-grabbing" role="group" aria-label={`Sơ đồ chiết tự chữ ${char}`}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || e.buttons !== 1) return;
          const dx = e.clientX - d.x, dy = e.clientY - d.y;
          if (!d.moved && Math.hypot(dx, dy) < 4) return;
          if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, moved: true };
          const r = e.currentTarget.getBoundingClientRect();
          const s = Math.max(vw / r.width, vh / r.height);
          setView((v) => ({ ...v, x: v.x + dx * s, y: v.y + dy * s }));
        }}>
        <g transform={`translate(${view.x + (g.w / 2) * (1 - view.k)} ${view.y + (g.h / 2) * (1 - view.k)}) scale(${view.k})`}>
          {g.edges.map(([a, b], i) => {
            // Tên bộ phận nằm dưới vòng tròn: đường nối ở phía dưới phải chừa chỗ cho tên.
            const label = (p: Placed) => R + (p.n.r ? 40 : p.n.name ? 25 : 2);
            const upper = up ? a : b, lower = up ? b : a;
            const y1 = y(upper.y) + label(upper), y2 = y(lower.y) - R, mid = (y1 + y2) / 2;
            return <path key={i} d={`M${upper.x} ${y1}C${upper.x} ${mid} ${lower.x} ${mid} ${lower.x} ${y2}`} fill="none" className="stroke-border-strong" strokeWidth="2" />;
          })}
          {g.nodes.map((p, i) => {
            const link = p.n.link && p.n.link !== char;
            return (
              <g key={i} transform={`translate(${p.x} ${y(p.y)})`} onClick={() => open(p.n)} onKeyDown={(e) => { if (e.key === 'Enter') open(p.n); }} tabIndex={link ? 0 : undefined} role={link ? 'link' : undefined}
                aria-label={`${p.n.e} ${p.n.name}`} className={cn(link && 'cursor-pointer')}>
                <circle r={R} className={cn(p.depth === 0 ? 'fill-brand stroke-brand' : link ? 'fill-surface stroke-brand' : 'fill-surface stroke-border-strong')} strokeWidth="2" />
                <text y="13" textAnchor="middle" fontSize="36" lang="ja" className={cn('font-jp', p.depth === 0 ? 'fill-white' : 'fill-text')}>{p.n.e}</text>
                <text y={R + 18} textAnchor="middle" fontSize="13" fontWeight="700" className="fill-text">{p.n.name}</text>
                {p.n.r && <text y={R + 33} textAnchor="middle" fontSize="11" className="fill-text-subtle">{ROLE[p.n.r]}</text>}
              </g>
            );
          })}
        </g>
      </svg>
      <div className="absolute top-4 right-4 flex gap-1">
        <button type="button" onClick={() => setUp((v) => !v)} aria-pressed={up} aria-label="Đổi chiều sơ đồ" title="Đổi chiều sơ đồ" className={cn(btn, up ? 'bg-row-alt' : 'bg-surface')}><ArrowUp className={cn('size-4', !up && 'rotate-180')} aria-hidden /></button>
        <button type="button" onClick={reset} aria-label="Đặt lại vị trí" title="Đặt lại vị trí" className={cn(btn, 'bg-surface')}><RotateCw className="size-4" aria-hidden /></button>
        <button type="button" onClick={toggleFull} aria-label={full ? 'Thoát toàn màn hình' : 'Toàn màn hình'} title="Toàn màn hình" className={cn(btn, 'bg-surface')}>{full ? <Minimize className="size-4" aria-hidden /> : <Maximize className="size-4" aria-hidden />}</button>
      </div>
    </div>
  );
}
