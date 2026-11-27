'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Pointer, Star, Volume2 } from 'lucide-react';
import { addWordsToSrs } from '@/app/actions/srs';
import { PitchReading } from '@/components/pitch-reading';
import { cn } from '@/lib/cn';
import { speak } from '@/lib/speak';

export type KanjiWordRow = { id: string; headword: string; reading: string; hanViet: string; pitch: number[]; meaning: string; href: string | null; mark: [number, number] | null };

/** Cột từ vựng của trang kanji: chữ đang xem và phần âm của nó được tô xanh. */
export function KanjiWords({ char, items }: { char: string; items: KanjiWordRow[] }) {
  const router = useRouter();
  const path = usePathname();
  const [msg, setMsg] = useState('');
  const [pending, start] = useTransition();
  const addAll = () => start(async () => {
    const r = await addWordsToSrs(items.map((w) => w.id)).catch(() => ({ ok: false as const, error: 'invalid' as const }));
    if (r.ok) setMsg(r.added ? `Đã thêm ${r.added} từ vào ôn tập.` : 'Các từ này đã có trong ôn tập.');
    else if (r.error === 'login') router.push(`/login?callbackUrl=${encodeURIComponent(path)}`);
    else setMsg('Không lưu được, thử lại.');
  });

  return (
    <section aria-labelledby="words-h" className="flex flex-col">
      <div className="mb-[5px] flex min-h-[31px] items-center justify-between gap-3">
        <h2 id="words-h" className="text-base font-extrabold text-orange-mark">Từ vựng trong (JLPT, Tango)</h2>
        {items.length > 0 && (
          <button type="button" onClick={addAll} disabled={pending} className="flex h-[31px] shrink-0 items-center gap-2 rounded-md border border-review-border bg-review px-3 text-sm font-semibold text-on-review hover:brightness-95 disabled:opacity-60">
            <Star className="size-4" aria-hidden /> Thêm tất cả vào ôn tập
          </button>
        )}
      </div>
      {msg && <p role="status" className="mb-1 text-right text-xs text-text-muted">{msg}</p>}
      {!items.length && <p className="text-sm text-text-muted">Chữ <span lang="ja" className="font-jp">{char}</span> ít xuất hiện trong từ thông dụng.</p>}
      <ul>
        {items.map((w) => {
          const body = (
            <>
              <Pointer className="size-3.5 shrink-0 text-text-subtle" aria-hidden />
              <span className="min-w-0 [overflow-wrap:anywhere]">
                <span lang="ja">{[...w.headword].map((c, i) => (c === char ? <strong key={i} className="font-bold text-brand">{c}</strong> : c))}</span>
                {w.reading !== w.headword && <span className="ml-3.5">(<PitchReading reading={w.reading} pitch={w.pitch} mark={w.mark} markClass="font-bold text-brand" />)</span>}
                {w.hanViet && <span><span className="mx-2.5">-</span><span className="uppercase">{w.hanViet}</span></span>}
                <span><span className="mx-2.5">-</span>{w.meaning}</span>
              </span>
            </>
          );
          const row = 'flex min-h-9 min-w-0 flex-1 items-center gap-1 pl-2 text-base leading-6';
          return (
            <li key={w.id} className="flex min-h-9 items-center rounded-md odd:bg-row-alt">
              {w.href ? <Link href={w.href} className={cn(row, 'hover:opacity-80')}>{body}</Link> : <div className={row}>{body}</div>}
              <button type="button" onClick={() => speak(w.reading)} aria-label={`Nghe ${w.headword}`} className="grid size-9 shrink-0 place-items-center text-gray-400 hover:text-brand"><Volume2 className="size-5.5" aria-hidden /></button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
