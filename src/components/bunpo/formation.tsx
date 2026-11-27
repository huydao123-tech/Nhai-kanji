import { SYMBOLS, parseFormation } from '@/lib/grammar-labels';
import { cn } from '@/lib/cn';

const KIND_CLASS: Record<string, string> = {
  noun: 'bg-pos-noun text-surface',
  verb: 'bg-pos-verb text-surface',
  adj: 'bg-pos-adj text-surface',
  sentence: 'bg-pos-sentence text-surface',
};

/** Chip ký hiệu (N, Vて, Aい…). */
export function SymbolChip({ label, kind, title, className }: { label: string; kind: string; title?: string; className?: string }) {
  return (
    <span title={title} lang="ja" className={cn('inline-flex items-center rounded-md px-1.5 py-0.5 font-jp text-sm font-bold', KIND_CLASS[kind] ?? 'bg-pos-plain text-surface', className)}>
      {label}
    </span>
  );
}

const DARK: Record<string, string> = {
  noun: 'border-[#0084d1] bg-[#1c4468] text-[#b8e6fe]', verb: 'border-[#00a63e] bg-[#1c4a45] text-[#7bf1a8]', adj: 'border-[#c2703a] bg-[#4a3a44] text-[#ffd6a7]', sentence: 'border-[#8b5cf6] bg-[#3d3566] text-[#ddd6ff]',
};

/** Cấu trúc dạng ô nhỏ trên thẻ tối của trang mẫu. */
export function FormationDark({ formation }: { formation: string }) {
  const parts = parseFormation(formation);
  const box = 'inline-flex min-h-[25px] items-center rounded-[4px] border px-2 font-jp text-sm';
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {parts.map((alts, i) => (
        <span key={i} className="flex flex-wrap items-center gap-1.5">
          {i > 0 && <span aria-hidden className={cn(box, 'border-[#4b5270] px-1.5 text-gray-300')}>+</span>}
          {alts.map((p, k) => (
            <span key={k} className="flex items-center gap-1.5">
              {k > 0 && <span className="text-gray-400">/</span>}
              {p.type === 'symbol'
                ? <><span title={p.desc} lang="ja" className={cn(box, 'font-bold', DARK[p.kind] ?? 'border-[#4b5270] text-gray-100')}>{p.label}</span>{p.note && <span className="text-xs text-gray-400">({p.note})</span>}</>
                : <span lang="ja" className={cn(box, 'border-[#4b5270] text-gray-100')}>{p.value}</span>}
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}

/** Bảng ký hiệu dùng trong cấu trúc. */
export function SymbolLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Bảng ký hiệu">
      {SYMBOLS.map((s) => (
        <li key={s.code} className="flex items-center gap-1.5 text-sm">
          <SymbolChip label={s.label} kind={s.kind} />
          <span className="text-text-muted">{s.desc}</span>
        </li>
      ))}
    </ul>
  );
}
