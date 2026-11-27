import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, Pencil } from 'lucide-react';
import { currentUserId } from '@/auth';
import { Practice } from '@/components/bunpo/practice';
import { FuriganaToggle } from '@/components/tango/lesson-tools';
import { grammarLesson, learnedPointIds, lessonCode, lessonName, lessonTopic } from '@/lib/grammar';

type Props = { params: Promise<{ book: string; lesson: string }> };

const MAX = 12;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { book, lesson } = await params;
  const d = await grammarLesson(book, lesson);
  return d ? { title: `${d.book.title} - ${lessonCode(d.lesson)}` } : { title: 'Không tìm thấy' };
}

export default async function GrammarLessonPage({ params }: Props) {
  const [{ book, lesson }, userId] = await Promise.all([params, currentUserId()]);
  const d = await grammarLesson(book, lesson);
  if (!d) notFound();
  const learned = userId ? await learnedPointIds(userId) : new Set<string>();
  // Luyện cả bài: mỗi mẫu tối đa 2 câu, tổng tối đa MAX câu.
  const perPoint = new Map<string, number>();
  const picked = d.exercises.filter((e) => {
    const n = perPoint.get(e.pointId) ?? 0;
    if (n >= 2) return false;
    perPoint.set(e.pointId, n + 1);
    return true;
  }).slice(0, MAX);
  const base = `/bunpo/${d.book.slug}`;
  const label = (l: NonNullable<typeof d.prev>) => [lessonName(l), lessonTopic(l.topic)].filter(Boolean).join(' · ');

  return (
    <div className="mx-auto flex w-full max-w-[1152px] flex-col pt-2.5">
      <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm">
        {d.prev
          ? <Link href={`${base}/${d.prev.slug}`} lang="ja" className="inline-flex min-w-0 items-center gap-1.5 text-accent hover:underline"><ArrowLeft className="size-3.5 shrink-0" aria-hidden /> {label(d.prev)}</Link>
          : <Link href={base} className="inline-flex items-center gap-1.5 text-accent hover:underline"><ArrowLeft className="size-3.5" aria-hidden /> {d.book.title}</Link>}
        {d.next && <Link href={`${base}/${d.next.slug}`} lang="ja" className="ml-auto inline-flex min-w-0 items-center gap-1.5 text-accent hover:underline">{label(d.next)} <ArrowRight className="size-3.5 shrink-0" aria-hidden /></Link>}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl leading-[46px] font-bold">
          <Link href={base} className="hover:text-accent">{d.book.title}</Link> - <span lang="ja">{lessonCode(d.lesson)}</span>
        </h1>
        <FuriganaToggle />
      </div>
      <p lang="ja" className="text-base text-text-muted">{label(d.lesson)}</p>

      <ul className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-2">
        {d.lesson.points.map((p) => (
          <li key={p.id} className="flex min-h-[84px] items-center rounded-md border border-gray-200 bg-surface pr-2 hover:border-brand dark:border-border">
            <Link href={`${base}/${d.lesson.slug}/${p.slug}`} className="flex min-w-0 flex-1 items-center gap-2 self-stretch py-3 pl-5">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span lang="ja" className="font-jp text-[18px] leading-7 font-bold [overflow-wrap:anywhere]">{p.pattern}</span>
                <span className="text-sm text-text-muted">{p.meaning.text}</span>
              </span>
              {learned.has(p.id) && <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="Đã thuộc" />}
              <ChevronRight className="mr-3 size-4 shrink-0 text-gray-300" aria-hidden />
            </Link>
            <Link href={`${base}/${d.lesson.slug}/${p.slug}/exercise`} aria-label={`Làm bài tập mẫu ${p.pattern}`} title="Làm bài tập" className="grid size-10 shrink-0 place-items-center rounded-md bg-brand text-white hover:brightness-110"><Pencil className="size-4" aria-hidden /></Link>
          </li>
        ))}
      </ul>

      {picked.length > 0 && (
        <details className="mt-6 rounded-md border border-gray-200 bg-surface dark:border-border">
          <summary className="cursor-pointer px-5 py-3 text-sm font-semibold">Luyện cả bài · {picked.length} câu</summary>
          <div className="border-t border-border p-5"><Practice exercises={picked} /></div>
        </details>
      )}
    </div>
  );
}
