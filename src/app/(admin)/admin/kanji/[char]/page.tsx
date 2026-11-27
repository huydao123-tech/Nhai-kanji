import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { and, asc, desc, eq, gt, lt } from 'drizzle-orm';
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { db } from '@/db/client';
import { kanji, kanjiComponents, radicals } from '@/db/schema';
import { LevelBadge } from '@/components/ui/badge';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { KanjiEditor } from './kanji-editor';

type Props = { params: Promise<{ char: string }> };

const parseChar = (raw: string) => {
  const c = decodeURIComponent(raw);
  return [...c].length === 1 ? c : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Sửa ${parseChar((await params).char) ?? ''}` };
}

export default async function AdminKanjiEdit({ params }: Props) {
  const c = parseChar((await params).char);
  if (!c) notFound();
  const [row] = await db
    .select({ k: kanji, radical: { glyph: radicals.glyph, number: radicals.number, hanViet: radicals.hanViet } })
    .from(kanji)
    .leftJoin(radicals, eq(radicals.id, kanji.radicalId))
    .where(eq(kanji.char, c))
    .limit(1);
  if (!row) notFound();
  const { k, radical } = row;

  const sameLevel = k.jlptLevel ? eq(kanji.jlptLevel, k.jlptLevel) : undefined;
  const [parts, [prev], [next]] = await Promise.all([
    db.select({ part: kanjiComponents.partText, role: kanjiComponents.role, noteVi: kanjiComponents.noteVi })
      .from(kanjiComponents).where(eq(kanjiComponents.kanjiId, k.id)).orderBy(asc(kanjiComponents.ord)),
    k.levelOrder
      ? db.select({ c: kanji.char }).from(kanji).where(and(sameLevel, lt(kanji.levelOrder, k.levelOrder))).orderBy(desc(kanji.levelOrder)).limit(1)
      : Promise.resolve([]),
    k.levelOrder
      ? db.select({ c: kanji.char }).from(kanji).where(and(sameLevel, gt(kanji.levelOrder, k.levelOrder))).orderBy(asc(kanji.levelOrder)).limit(1)
      : Promise.resolve([]),
  ]);

  const nav = (ch: string | undefined, dir: 'prev' | 'next') =>
    ch ? (
      <Link href={`/admin/kanji/${encodeURIComponent(ch)}`} className={buttonClass('outline', 'sm')} aria-label={dir === 'prev' ? `Chữ trước: ${ch}` : `Chữ sau: ${ch}`}>
        {dir === 'prev' && <ChevronLeft aria-hidden />}
        <span className="font-jp">{ch}</span>
        {dir === 'next' && <ChevronRight aria-hidden />}
      </Link>
    ) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/admin/kanji" className={buttonClass('ghost', 'sm')}><ChevronLeft aria-hidden /> Danh sách</Link>
        <div className="ml-auto flex gap-2">
          {nav(prev?.c, 'prev')}
          {nav(next?.c, 'next')}
          <Link href={`/${encodeURIComponent(k.char)}`} target="_blank" className={buttonClass('outline', 'sm')}>
            Xem trang <ExternalLink aria-hidden />
          </Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <Card className="flex h-fit flex-col gap-3">
          <div className="flex items-start justify-between">
            <div className="font-jp text-glyph leading-none">{k.char}</div>
            {k.jlptLevel && <LevelBadge level={k.jlptLevel} />}
          </div>
          <dl className="grid grid-cols-[72px_1fr] gap-x-2 gap-y-1.5 text-sm">
            <dt className="text-text-muted">Nghĩa EN</dt><dd>{k.meaningEn || '—'}</dd>
            <dt className="text-text-muted">On</dt><dd className="font-jp">{k.onReadings.join('、') || '—'}</dd>
            <dt className="text-text-muted">Kun</dt><dd className="font-jp">{k.kunReadings.join('、') || '—'}</dd>
            <dt className="text-text-muted">Số nét</dt><dd>{k.strokes}</dd>
            <dt className="text-text-muted">Bộ thủ</dt>
            <dd>{radical ? <><span className="font-jp">{radical.glyph}</span> · {radical.number}{radical.hanViet && ` · ${radical.hanViet.toUpperCase()}`}</> : '—'}</dd>
          </dl>
          <p className="text-xs text-text-subtle">Dữ liệu gốc từ KANJIDIC2, chỉ đọc.</p>
        </Card>

        <KanjiEditor
          key={k.char}
          nextChar={next?.c ?? null}
          initial={{
            char: k.char,
            hanViet: k.hanViet,
            meaningVi: k.meaningVi,
            mnemonicVi: k.mnemonicVi,
            readingRuleVi: k.readingRuleVi,
            published: k.published,
            components: parts,
          }}
        />
      </div>
    </div>
  );
}
