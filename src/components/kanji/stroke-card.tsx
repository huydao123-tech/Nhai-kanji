'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ClipboardPenLine } from 'lucide-react';
import { labelPositions } from './stroke-order';

const STROKE_MS = 550;

/** Thẻ chữ có số thứ tự nét. Bấm vào chữ để xem cách viết; nút tròn mở trang luyện viết. */
export function StrokeCard({ char, paths }: { char: string; paths: string[] }) {
  const [run, setRun] = useState(0);
  const labels = labelPositions(paths);
  return (
    <figure className="relative size-[219px] shrink-0 rounded-md border border-gray-200 bg-surface dark:border-border">
      <button type="button" onClick={() => setRun((r) => r + 1)} aria-label={`Xem cách viết chữ ${char}`} className="block size-full cursor-pointer rounded-md">
        {paths.length ? (
          <svg key={run} viewBox="0 0 109 109" aria-hidden className="stroke-anim size-full p-[15px]" style={{ ['--stroke-ms' as string]: `${STROKE_MS}ms` }}>
            <g fill="none" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
              {run > 0 && paths.map((d, i) => <path key={`g${i}`} d={d} className="stroke-border" />)}
              {paths.map((d, i) => (
                <path key={i} d={d} pathLength={1} className={run > 0 ? 'drawing stroke-black dark:stroke-text' : 'stroke-black dark:stroke-text'} style={run > 0 ? { animationDelay: `${i * STROKE_MS}ms` } : undefined} />
              ))}
            </g>
            {labels.map((p, i) => <text key={i} x={p.x} y={p.y} fontSize="7.5" textAnchor="middle" className="fill-text-subtle">{i + 1}</text>)}
          </svg>
        ) : <span lang="ja" className="grid size-full place-items-center font-jp text-9xl">{char}</span>}
      </button>
      <Link href={`/write?chars=${encodeURIComponent(char)}`} aria-label={`Luyện viết chữ ${char}`} title="Luyện viết"
        className="absolute right-2 bottom-2 grid size-9 place-items-center rounded-full bg-brand text-white shadow-raised hover:brightness-110">
        <ClipboardPenLine className="size-5" aria-hidden />
      </Link>
      <figcaption className="sr-only">{char}, {paths.length} nét</figcaption>
    </figure>
  );
}
