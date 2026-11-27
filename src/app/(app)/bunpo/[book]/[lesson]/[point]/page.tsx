import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Activity, ArrowLeft, ChevronLeft, ChevronRight, Pencil, Target, TextSearch, TriangleAlert, type LucideIcon } from 'lucide-react';
import { FormationDark } from '@/components/bunpo/formation';
import { GrammarSrs } from '@/components/bunpo/grammar-srs';
import { LearnedToggle } from '@/components/bunpo/learned-toggle';
import { AddToNotebook } from '@/components/notebooks/add-to-notebook';
import { SpeakButton } from '@/components/speak-button';
import { Furigana } from '@/components/tango/furigana';
import { FuriganaToggle } from '@/components/tango/lesson-tools';
import { buttonClass } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { TAG_VI } from '@/lib/grammar-labels';
import { grammarMeaning, grammarPoint, lessonCode } from '@/lib/grammar';

type Props = { params: Promise<{ book: string; lesson: string; point: string }> };

// Nội dung chung cho mọi người (trạng thái "đã thuộc", "ghi nhớ" hỏi sau phía client): ISR.
export const revalidate = 86400;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { book, lesson, point } = await params;
  const d = await grammarPoint(book, lesson, point);
  if (!d) return { title: 'Không tìm thấy' };
  return { title: `${d.point.pattern} · ${d.book.title}`, description: `${d.point.pattern}: ${grammarMeaning(d.point).text}. ${d.point.formation}` };
}

function Panel({ icon: Icon, title, color, children }: { icon: LucideIcon; title: string; color: string; children: React.ReactNode }) {
  return (
    <section className="min-h-[142px] rounded-md bg-term p-5 text-white">
      <h2 className={cn('flex items-center gap-2 text-xs font-bold tracking-wide uppercase', color)}><Icon className="size-3.5" aria-hidden /> {title}</h2>
      <div className="mt-3 text-sm leading-[23px]">{children}</div>
    </section>
  );
}

const Bullets = ({ items }: { items: string[] }) => items.length ? (
  <ul className="flex flex-col gap-1.5">
    {items.map((x, i) => <li key={i} className="relative pl-4 before:absolute before:top-2 before:left-0 before:size-1.5 before:rounded-full before:bg-gray-500">{x}</li>)}
  </ul>
) : <p className="text-gray-400">Chưa soạn.</p>;

// Đoạn soạn nhiều dòng thành từng gạch đầu dòng.
const lines = (s: string) => s.split('\n').map((x) => x.trim().replace(/^[-•]\s*/, '')).filter(Boolean);

export default async function GrammarPointPage({ params }: Props) {
  const { book, lesson, point } = await params;
  const d = await grammarPoint(book, lesson, point);
  if (!d) notFound();
  const p = d.point;
  const meaning = grammarMeaning(p);
  const base = `/bunpo/${d.book.slug}`;
  const href = (x: { lessonSlug: string; slug: string }) => `${base}/${x.lessonSlug}/${x.slug}`;
  const usage = p.usageVi.length ? p.usageVi : p.tags.map((t) => TAG_VI[t] ?? t).map((t) => t.charAt(0).toUpperCase() + t.slice(1));
  const notes = p.notesVi.length ? p.notesVi : p.notesEn ? [p.notesEn] : [];

  return (
    <div className="mx-auto flex w-full max-w-[1152px] flex-col pt-3">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1">
          <Link href={`${base}/${d.lesson.slug}`} lang="ja" className="inline-flex items-center gap-1.5 text-sm text-accent hover:underline"><ArrowLeft className="size-3.5" aria-hidden /> {lessonCode(d.lesson)} – {d.lesson.ord}課 {d.lesson.first}</Link>
          <h1 lang="ja" className="mt-2.5 font-jp text-3xl leading-[1.5] font-bold sm:text-4xl [overflow-wrap:anywhere]">{p.pattern}</h1>
          <p className="mt-2 text-base text-text-muted">{meaning.text}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <FuriganaToggle />
          <Link href={`${base}/${d.lesson.slug}/${p.slug}/exercise`} className="flex h-10 items-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:brightness-110"><Pencil className="size-4" aria-hidden /> Làm bài tập</Link>
          <GrammarSrs pointId={p.id} />
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Panel icon={Activity} title="Cấu trúc" color="text-gray-400">{p.formation ? <FormationDark formation={p.formation} /> : <p className="text-gray-400">Chưa soạn.</p>}</Panel>
        <Panel icon={TextSearch} title="Giải nghĩa" color="text-[#a3b3ff]"><Bullets items={p.explanationVi ? lines(p.explanationVi) : [meaning.text]} /></Panel>
        <Panel icon={Target} title="Phạm vi sử dụng" color="text-[#05df72]"><Bullets items={usage} /></Panel>
        <Panel icon={TriangleAlert} title="Lưu ý" color="text-[#ffb900]"><Bullets items={notes} /></Panel>
      </div>

      <h2 className="mt-9 flex items-center gap-2 text-[24px] leading-8 font-medium text-text"><span aria-hidden className="h-6 w-1.5 rounded-full bg-[#51a2ff]" /> Ví dụ</h2>
      <ol className="mt-3.5 flex flex-col gap-3">
        {d.examples.map((e) => (
          <li key={e.id} className="relative flex min-h-[92px] flex-col justify-center rounded-md bg-term py-3 pr-16 pl-5 text-white">
            <Furigana text={e.furigana || e.jp} className="font-jp text-base leading-[1.9] font-bold" />
            <p className="mt-0.5 text-sm text-gray-400">{e.vi || e.en}</p>
            <SpeakButton text={e.jp} label={e.jp} className="absolute top-1/2 right-4 -translate-y-1/2 text-gray-400 hover:bg-white/10 hover:text-white" />
          </li>
        ))}
      </ol>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {d.prev && <Link href={href(d.prev)} lang="ja" className={buttonClass('outline', 'sm')}><ChevronLeft aria-hidden /> <span className="font-jp">{d.prev.pattern}</span></Link>}
        <span className="mx-auto flex gap-2"><LearnedToggle pointId={p.id} /><AddToNotebook kind="grammar" itemId={p.id} label={p.pattern} /></span>
        {d.next && <Link href={href(d.next)} lang="ja" className={buttonClass('outline', 'sm')}><span className="font-jp">{d.next.pattern}</span> <ChevronRight aria-hidden /></Link>}
      </div>
    </div>
  );
}
