import Link from 'next/link';
import { cn } from '@/lib/cn';

const cellClass: Record<number, string> = {
  1: 'bg-cell-n1 border-cell-n1-border',
  2: 'bg-cell-n2 border-cell-n2-border',
  3: 'bg-cell-n3 border-cell-n3-border',
  4: 'bg-cell-n4 border-cell-n4-border',
  5: 'bg-cell-n5 border-cell-n5-border',
};

export type KanjiCellData = { char: string; hanViet: string[]; meaning: string; level: number | null };

export function KanjiCell({ k, className }: { k: KanjiCellData; className?: string }) {
  const hv = k.hanViet[0]?.toUpperCase() ?? '';
  return (
    <Link
      href={`/${encodeURIComponent(k.char)}`}
      aria-label={`${k.char}, ${hv}, ${k.meaning}`}
      title={`${hv} · ${k.meaning}`}
      className={cn(
        'group flex aspect-square flex-col items-center justify-center rounded-md border text-text',
        'transition-[box-shadow,border-color] duration-[120ms] hover:border-accent hover:shadow-raised',
        cellClass[k.level ?? 5],
        className,
      )}
    >
      <span className="font-jp text-2xl leading-none">{k.char}</span>
      <span className="mt-1 max-w-full truncate px-0.5 text-2xs text-text-muted">{hv}</span>
    </Link>
  );
}

export function KanjiGrid({ items }: { items: KanjiCellData[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-2">
      {items.map((k) => (
        <li key={k.char}>
          <KanjiCell k={k} />
        </li>
      ))}
    </ul>
  );
}
