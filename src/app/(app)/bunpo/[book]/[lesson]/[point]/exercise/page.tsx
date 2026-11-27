import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ExerciseView } from '@/components/bunpo/exercise-view';
import { LearnedToggle } from '@/components/bunpo/learned-toggle';
import { FuriganaToggle } from '@/components/tango/lesson-tools';
import { grammarMeaning, grammarPoint, lessonCode, translateItems } from '@/lib/grammar';

type Props = { params: Promise<{ book: string; lesson: string; point: string }> };

export const revalidate = 86400;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { book, lesson, point } = await params;
  const d = await grammarPoint(book, lesson, point);
  return d ? { title: `Bài tập ${d.point.pattern}`, robots: { index: false } } : { title: 'Không tìm thấy' };
}

export default async function ExercisePage({ params }: Props) {
  const { book, lesson, point } = await params;
  const d = await grammarPoint(book, lesson, point);
  if (!d) notFound();
  return (
    <div className="mx-auto flex w-full max-w-[1152px] flex-col pt-[15px]">
      <div className="flex items-start justify-between gap-4">
        <Link href={`/bunpo/${d.book.slug}/${d.lesson.slug}/${d.point.slug}`} className="inline-flex items-center gap-1.5 text-sm text-accent hover:underline"><ArrowLeft className="size-3.5" aria-hidden /> Quay lại mẫu ngữ pháp</Link>
        <FuriganaToggle />
      </div>
      <p lang="ja" className="mt-1 text-xs font-normal text-text-muted">{d.book.title} · {lessonCode(d.lesson)} – {d.lesson.ord}課 {d.lesson.first}</p>
      <h1 lang="ja" className="font-jp text-3xl leading-[46px] font-bold [overflow-wrap:anywhere]">{d.point.pattern}</h1>
      <p className="mb-2 text-base text-text-muted">{grammarMeaning(d.point).text}</p>
      <ExerciseView items={translateItems(d.examples)} exercises={d.exercises} />
      <div className="mt-6 flex justify-end"><LearnedToggle pointId={d.point.id} /></div>
    </div>
  );
}
