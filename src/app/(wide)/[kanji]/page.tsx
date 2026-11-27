import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { KanjiFinder } from '@/components/kanji/kanji-finder';
import { KanjiWords } from '@/components/kanji/kanji-words';
import { PartsDiagram } from '@/components/kanji/parts-diagram';
import { SoundRules } from '@/components/kanji/sound-rules';
import { StrokeCard } from '@/components/kanji/stroke-card';
import { KanjiStar } from '@/components/srs-star';
import { displayMeaning, kanjiDetail, kanjiParts, kanjiWordList, partsDiagram, strokePaths, type DiagramNode } from '@/lib/kanji';
import { readingRange } from '@/lib/pitch';

type Props = { params: Promise<{ kanji: string }> };

// ISR: không dựng sẵn lúc build; mỗi chữ dựng ở lần xem đầu rồi lưu cache. Admin lưu thì revalidatePath.
export const revalidate = 86400;
export async function generateStaticParams() {
  return [];
}

// Chỉ nhận đúng một ký tự (kể cả chữ ngoài BMP).
const parseChar = (raw: string) => {
  const c = decodeURIComponent(raw);
  return [...c].length === 1 ? c : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = parseChar((await params).kanji);
  const k = c ? await kanjiDetail(c) : null;
  if (!k) return { title: 'Không tìm thấy' };
  return {
    title: `${k.char} ${k.hanViet[0]?.toUpperCase() ?? ''}`.trim(),
    description: `${k.char}: ${displayMeaning(k).text}. Âm On ${k.onReadings.join('、')}; âm Kun ${k.kunReadings.join('、')}.`,
  };
}

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <p><span>{label}: </span>{children}</p>
);

const Values = ({ items }: { items: string[] }) => items.length
  ? <>{items.map((x, i) => <span key={i}><strong lang="ja" className="font-jp font-bold text-brand">{x}</strong>{i < items.length - 1 && <strong>,&nbsp;&nbsp;</strong>}</span>)}</>
  : <>—</>;

/** Gợi ý nhớ: chữ trong ngoặc tô cam như "(力)". */
const Mnemonic = ({ text }: { text: string }) => (
  <span className="text-brand">{text.split(/(\([^()]+\)|（[^（）]+）)/g).map((p, i) => (/^[(（]/.test(p)
    ? <span key={i}>(<strong lang="ja" className="font-bold text-orange-mark">{p.slice(1, -1)}</strong>)</span> : p))}</span>
);

export default async function KanjiPage({ params }: Props) {
  const c = parseChar((await params).kanji);
  if (!c) notFound();
  const k = await kanjiDetail(c);
  if (!k) notFound();

  const [wordList, tree, parts] = await Promise.all([kanjiWordList(k.id, k.char), partsDiagram(k.partsTree), kanjiParts(k.id)]);
  const hv = k.hanViet.map((h) => h.toUpperCase());
  // Phần chiết tự soạn tay: ghi chú thay tên bộ phận tầng đầu; chữ không có cây KanjiVG thì dựng cây từ phần soạn tay.
  const note = new Map(parts.filter((p) => p.noteVi).map((p) => [p.part, p.noteVi]));
  const diagram: DiagramNode | null = tree
    ? { ...tree, c: tree.c?.map((n) => ({ ...n, name: note.get(n.e) ?? n.name })) }
    : parts.length
      ? { e: k.char, name: hv[0] ?? '', link: null, c: parts.map((p) => ({ e: p.part, ...(p.role !== 'part' && { r: p.role }), name: p.noteVi || (p.partHanViet?.[0] ?? p.radicalHanViet ?? '').toUpperCase(), link: p.linkChar })) }
      : null;
  const meaning = displayMeaning(k);
  const line = 'border-gray-200 dark:border-border';

  return (
    <div className="lg:grid lg:min-h-[calc(100dvh-var(--header-h))] lg:grid-cols-[60%_40%]">
      <div className={`flex flex-col lg:border-r ${line}`}>
        <div className={`flex flex-col border-b md:min-h-[329px] md:flex-row ${line}`}>
          <div className={`order-2 border-t md:order-none md:w-1/4 md:min-w-52 md:border-t-0 md:border-r ${line}`}>
            <KanjiFinder />
          </div>
          <div className="flex flex-1 flex-col items-center gap-4 px-4 pt-4 pb-6 sm:flex-row sm:items-start md:pt-[34px] md:pb-0">
            <div className="sm:mt-[37px]"><StrokeCard char={k.char} paths={strokePaths(k.kanjivgSvg)} /></div>
            <div className="min-w-0 flex-1 self-stretch text-sm leading-6 text-gray-900 dark:text-text">
              <div className="mb-[11px] flex flex-wrap items-center gap-3">
                <h1 className="text-4xl leading-10 font-normal"><span lang="ja">{k.char}</span>{hv[0] && ` - ${hv[0]}`}</h1>
                <KanjiStar kanjiId={k.id} char={k.char} />
              </div>
              <SoundRules note={k.readingRuleVi} />
              <Row label="Ý nghĩa"><strong className="font-bold text-brand">{meaning.text}</strong></Row>
              <Row label="Trình độ JLPT">{k.jlptLevel ? <Link href={k.jlptLevel === 5 ? '/' : `/?level=${k.jlptLevel}`} className="font-bold text-brand hover:underline">N{k.jlptLevel}</Link> : '—'}</Row>
              <Row label="Số nét"><strong className="font-bold text-brand">{k.strokes}</strong></Row>
              <Row label="Âm Kun"><Values items={k.kunReadings} /></Row>
              <Row label="Âm On"><Values items={k.onReadings} /></Row>
              {k.mnemonicVi && <Row label="Gợi ý cách nhớ"><Mnemonic text={k.mnemonicVi} /></Row>}
            </div>
          </div>
        </div>
        <div className="min-h-80 flex-1"><PartsDiagram key={k.char} tree={diagram} char={k.char} name={hv[0] ?? ''} /></div>
      </div>

      <div className="flex flex-col gap-6 px-4 pt-6 pb-24 sm:px-8 lg:pt-8">
        <KanjiWords
          char={k.char}
          items={wordList.map((w) => ({ id: w.id, headword: w.headword, reading: w.reading, hanViet: w.hanViet, pitch: w.pitch, meaning: w.meaning.text, href: w.href, mark: readingRange(w.headword, w.reading, k.char, k.onReadings, k.kunReadings) }))}
        />
        <p className="mt-auto text-2xs text-text-subtle">
          Dữ liệu chữ: <a className="underline" href="https://www.edrdg.org/wiki/index.php/KANJIDIC_Project">KANJIDIC2</a>, từ vựng: <a className="underline" href="https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project">JMdict</a> (EDRDG, CC BY-SA 4.0),{' '}
          <a className="underline" href="https://github.com/evanclan/OpenJLPT">OpenJLPT</a> (CC BY-SA 4.0). Nét và cấu tạo chữ: <a className="underline" href="https://kanjivg.tagaini.net">KanjiVG</a> (CC BY-SA 3.0). Cấp JLPT: Jonathan Waller (CC BY).
        </p>
      </div>

      <nav aria-label="Chữ trước và sau" className={`fixed right-0 bottom-[75px] z-20 flex h-[42px] w-[113px] items-center justify-between rounded-pill border bg-surface px-1 shadow-raised ${line}`}>
        {k.prev ? (
          <Link href={`/${encodeURIComponent(k.prev)}`} className="grid size-9 place-items-center rounded-full hover:bg-surface-muted" aria-label={`Chữ trước: ${k.prev}`}><ChevronLeft className="size-4.5" aria-hidden /></Link>
        ) : <span className="size-9" />}
        <span lang="ja" className="text-base">{k.char}</span>
        {k.next ? (
          <Link href={`/${encodeURIComponent(k.next)}`} className="grid size-9 place-items-center rounded-full hover:bg-surface-muted" aria-label={`Chữ sau: ${k.next}`}><ChevronRight className="size-4.5" aria-hidden /></Link>
        ) : <span className="size-9" />}
      </nav>
    </div>
  );
}
