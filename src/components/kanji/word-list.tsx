import { Badge } from '@/components/ui/badge';

type Word = { headword: string; reading: string; hanViet: string; meaning: { text: string; lang: 'vi' | 'en' } };

/** Từ ví dụ: chữ đang xem được tô màu trong từ. */
export function WordList({ char, items }: { char: string; items: Word[] }) {
  return (
    <ul className="flex flex-col">
      {items.map((w) => (
        <li key={`${w.headword}|${w.reading}`} className="flex flex-col gap-0.5 border-b border-border py-2.5 last:border-0">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span lang="ja" className="font-jp text-xl">
              {[...w.headword].map((c, i) => (c === char ? <span key={i} className="text-accent">{c}</span> : c))}
            </span>
            <span lang="ja" className="font-jp text-sm text-text-muted">{w.reading}</span>
            {w.hanViet && <span className="text-xs font-bold tracking-wide text-text-subtle uppercase">{w.hanViet}</span>}
          </div>
          <p className="text-sm">
            {w.meaning.text}
            {w.meaning.lang === 'en' && <Badge className="ml-1.5 align-middle" title="Chưa có bản dịch tiếng Việt">EN</Badge>}
          </p>
        </li>
      ))}
    </ul>
  );
}
