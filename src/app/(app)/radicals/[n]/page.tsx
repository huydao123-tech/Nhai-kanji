import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { KanjiGrid } from '@/components/kanji/kanji-cell';
import { buttonClass } from '@/components/ui/button';
import { Card, EmptyState } from '@/components/ui/card';
import { radicalDetail } from '@/lib/kanji';

type Props = { params: Promise<{ n: string }> };
export const revalidate = 3600;
export async function generateStaticParams() {
  return [];
}

const parseN = (raw: string) => {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 214 ? n : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = parseN((await params).n);
  const r = n ? await radicalDetail(n) : null;
  if (!r) return { title: 'Không tìm thấy' };
  return {
    title: `Bộ ${r.hanViet.toUpperCase()} ${r.glyph}`,
    description: `Bộ thủ số ${r.number} ${r.glyph} (${r.hanViet}): ${r.meaningVi}. ${r.kanji.length} kanji JLPT thuộc bộ này.`,
  };
}

export default async function RadicalPage({ params }: Props) {
  const n = parseN((await params).n);
  if (!n) notFound();
  const r = await radicalDetail(n);
  if (!r) notFound();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Link href="/radicals" className={buttonClass('ghost', 'sm')}><ChevronLeft aria-hidden /> 214 bộ thủ</Link>
        <div className="ml-auto flex gap-2">
          {n > 1 && <Link href={`/radicals/${n - 1}`} className={buttonClass('outline', 'sm')} aria-label="Bộ trước"><ChevronLeft aria-hidden /> {n - 1}</Link>}
          {n < 214 && <Link href={`/radicals/${n + 1}`} className={buttonClass('outline', 'sm')} aria-label="Bộ sau">{n + 1} <ChevronRight aria-hidden /></Link>}
        </div>
      </div>

      <Card className="flex flex-wrap items-center gap-5">
        <div className="grid size-24 place-items-center rounded-lg bg-surface-muted font-jp text-6xl leading-none">{r.glyph}</div>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl">Bộ {r.hanViet.toUpperCase()}</h1>
          <p className="text-text-muted">{r.meaningVi}</p>
          <p className="text-sm text-text-subtle">
            Bộ số {r.number} · {r.strokes} nét
            {r.variants.length > 0 && <> · Biến thể: <span className="font-jp text-base text-text">{r.variants.join('　')}</span></>}
          </p>
        </div>
      </Card>

      {r.kanji.length ? (
        <Card>
          <h2 className="mb-4 text-lg">Kanji thuộc bộ {r.hanViet.toUpperCase()} <span className="text-sm font-normal text-text-muted">· {r.kanji.length} chữ, N5 → N1</span></h2>
          <KanjiGrid items={r.kanji} />
        </Card>
      ) : (
        <EmptyState title="Chưa có kanji JLPT thuộc bộ này">Bộ này ít gặp trong các chữ thi JLPT.</EmptyState>
      )}
    </div>
  );
}
