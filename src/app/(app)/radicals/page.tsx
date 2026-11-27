import type { Metadata } from 'next';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { radicalList } from '@/lib/kanji';

export const metadata: Metadata = {
  title: '214 bộ thủ',
  description: '214 bộ thủ Khang Hy: âm Hán Việt, ý nghĩa, dạng biến thể và các kanji JLPT thuộc mỗi bộ.',
};
export const revalidate = 3600;

export default async function RadicalsPage() {
  const list = await radicalList();
  const groups = Map.groupBy(list, (r) => r.strokes);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h1 className="text-xl">214 bộ thủ</h1>
        <p className="text-sm text-text-muted">
          Bộ thủ là phần dùng để xếp chữ trong từ điển và thường gợi ý nghĩa của chữ. Chọn một bộ để xem các kanji thuộc bộ đó.
        </p>
        <nav aria-label="Nhảy tới số nét" className="mt-3 flex flex-wrap gap-1.5">
          {[...groups.keys()].map((s) => (
            <a key={s} href={`#net-${s}`} className="rounded-md border border-border px-2 py-1 text-xs hover:bg-surface-muted">{s} nét</a>
          ))}
        </nav>
      </Card>

      {[...groups].map(([strokes, items]) => (
        <Card key={strokes} id={`net-${strokes}`} className="scroll-mt-20">
          <h2 className="mb-3 text-lg">{strokes} nét <span className="text-sm font-normal text-text-muted">· {items.length} bộ</span></h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-2">
            {items.map((r) => (
              <li key={r.number}>
                <Link
                  href={`/radicals/${r.number}`}
                  className={cn(
                    'flex h-full items-center gap-3 rounded-md border border-border bg-surface p-2.5 transition-[border-color,box-shadow] hover:border-accent hover:shadow-raised',
                    r.kanjiCount === 0 && 'opacity-60',
                  )}
                >
                  <span className="font-jp text-3xl leading-none">{r.glyph}</span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-bold uppercase">{r.hanViet}</span>
                    <span className="truncate text-xs text-text-muted">{r.meaningVi}</span>
                    <span className="text-2xs text-text-subtle">#{r.number} · {r.kanjiCount} chữ</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
