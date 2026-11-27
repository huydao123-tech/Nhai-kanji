import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ChevronLeft, ChevronRight, FilePenLine, Headphones, Info, Layers, MapPin, ScanText, Target, Grid2x2X, Zap } from 'lucide-react';
import { FlashcardDeck } from '@/components/flashcard-deck';
import { Cloze } from '@/components/tango/cloze';
import { Cram } from '@/components/tango/cram';
import { FeedbackLink, FuriganaToggle, LessonAddButtons } from '@/components/tango/lesson-tools';
import { Listening } from '@/components/tango/listening';
import { MatchGame } from '@/components/tango/match-game';
import { Quiz } from '@/components/tango/quiz';
import { TermList } from '@/components/tango/term-list';
import { buttonClass } from '@/components/ui/button';
import { T } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { clozeItems, listenItems } from '@/lib/sentences';
import { distractorPool, vocabLesson } from '@/lib/vocab';
import { isLoggedIn } from '@/server/admin';

type Props = { params: Promise<{ set: string; lesson: string }>; searchParams: Promise<{ mode?: string }> };

const MODES = [
  { id: 'flashcard', label: 'mode.flashcard', icon: Layers },
  { id: 'quiz', label: 'mode.quiz', icon: Target },
  { id: 'cram', label: 'mode.cram', icon: Zap },
  { id: 'cloze', label: 'mode.cloze', icon: ScanText },
  { id: 'listen', label: 'mode.listen', icon: Headphones },
  { id: 'game', label: 'mode.game', icon: Grid2x2X },
] as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { set, lesson } = await params;
  const d = await vocabLesson(set, lesson, await isLoggedIn());
  if (!d) return { title: 'Không tìm thấy' };
  if (!d.set.published) return { title: `${d.set.title} · ${d.lesson.title}`, robots: { index: false } };
  return {
    title: `${d.set.title} · ${d.lesson.title}`,
    description: `${d.lesson.words} từ: ${d.words.slice(0, 8).map((w) => `${w.headword} (${w.meaning.text.split(';')[0]})`).join(', ')}…`,
  };
}

export default async function LessonPage({ params, searchParams }: Props) {
  const [{ set, lesson }, { mode: rawMode }] = await Promise.all([params, searchParams]);
  const d = await vocabLesson(set, lesson, await isLoggedIn());
  if (!d) notFound();
  const mode = MODES.find((m) => m.id === rawMode)?.id ?? 'flashcard';
  const base = `/tango/${d.set.slug}/${d.lesson.slug}`;
  const hrefOf = (slug: string) => `/tango/${d.set.slug}/${slug}${mode === 'flashcard' ? '' : `?mode=${mode}`}`;
  const loginHref = `/login?callbackUrl=${encodeURIComponent(base)}`;
  const simple = d.words.map((w) => ({ id: w.id, headword: w.headword, reading: w.reading, hanViet: w.hanViet, meaning: w.meaning.text }));
  const title = `${d.set.title} - ${d.lesson.title}`;

  return (
    <div className="mx-auto flex w-full max-w-[992px] flex-col">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 pt-[11px]">
          <Link href={`/tango/${d.set.slug}`} className="inline-flex items-center gap-1.5 text-sm text-accent hover:underline"><ArrowLeft className="size-3.5" aria-hidden /> Quay lại</Link>
          <h1 className="mt-1 text-[24px] leading-8 font-bold">{title}</h1>
        </div>
        <div className="flex flex-col items-end gap-1.5 sm:pt-[41px]">
          <div className="flex items-center gap-4"><FuriganaToggle /><FeedbackLink lessonId={d.lesson.id} about={title} /></div>
          <Link href={`/create-file/vocab?lesson=${d.set.slug}/${d.lesson.slug}`} className="flex h-[27px] items-center gap-1.5 rounded-md border border-[#8ec5ff] bg-[#eff6ff] px-3 text-xs font-semibold text-[#155dfc] hover:brightness-95 dark:border-accent dark:bg-accent-soft dark:text-accent">
            <FilePenLine className="size-3.5" aria-hidden /> Tạo file luyện viết
          </Link>
        </div>
      </div>

      <div className="mt-[21px]">
        {mode === 'flashcard' && (
          <FlashcardDeck
            srs="word" lessonId={d.lesson.id} loginHref={loginHref}
            cards={d.words.map((w) => ({
              key: w.id, jp: w.headword, reading: w.reading, hanViet: w.hanViet, meaning: w.meaning.text, pitch: w.pitch,
              ...(w.examples[0] && { example: { jp: w.examples[0].jp, furigana: w.examples[0].furigana, translation: w.examples[0].vi || w.examples[0].en } }),
            }))}
          />
        )}
        {mode === 'quiz' && <Quiz words={simple} pool={await distractorPool(d.set.slug, d.lesson.id)} lessonId={d.lesson.id} />}
        {mode === 'cram' && <Cram words={simple} />}
        {mode === 'cloze' && <Cloze items={clozeItems(d.words)} extra={(await distractorPool(d.set.slug, d.lesson.id, 20)).map((w) => w.headword)} />}
        {mode === 'listen' && <Listening items={listenItems(d.words)} />}
        {mode === 'game' && <MatchGame words={simple} />}
      </div>

      <p className="mt-8 flex min-h-[43px] items-center gap-2 rounded-md bg-[#fffbeb] px-3 py-2 text-sm text-[#bb4d00] dark:bg-warning-bg dark:text-warning-text">
        <Info className="size-4 shrink-0" aria-hidden /> Tắt bộ gõ tiếng Nhật / tiếng Việt khi học chế độ nhồi nhét
      </p>

      <h2 className="mt-[18px] text-[18px] leading-7 font-bold">Chọn chế độ học</h2>
      <nav aria-label="Chế độ học" className="mt-3.5 grid grid-cols-3 gap-3 sm:grid-cols-6">
        {MODES.map((m) => {
          const on = mode === m.id;
          const Icon = m.icon;
          return (
            <Link key={m.id} href={m.id === 'flashcard' ? base : `${base}?mode=${m.id}`} aria-current={on ? 'page' : undefined} scroll={false}
              className={cn('relative flex h-[59px] flex-col items-center justify-center gap-1 rounded-md border text-xs font-medium',
                on ? 'border-[#2b7fff] bg-[#eff6ff] text-[#155dfc] ring-2 ring-[#2b7fff]/25 dark:bg-accent-soft dark:text-accent' : 'border-gray-200 bg-gray-50 text-gray-500 hover:border-[#2b7fff] dark:border-border dark:bg-surface dark:text-text-muted')}>
              {on && <span aria-hidden className="absolute -top-2 left-1 grid h-4 w-6 place-items-center rounded-full bg-[#2b7fff] text-white"><MapPin className="size-2.5" /></span>}
              <Icon className="size-4" aria-hidden />
              <T k={m.label} />
            </Link>
          );
        })}
      </nav>

      <div className="mt-8 mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[20px] leading-7 font-bold">Thuật ngữ trong bài này ({d.words.length})</h2>
        <LessonAddButtons wordIds={d.words.map((w) => w.id)} />
      </div>
      <TermList words={d.words} offset={d.offset} />

      <nav aria-label="Bài trước và sau" className="mt-6 flex justify-between gap-2">
        {d.prev ? <Link href={hrefOf(d.prev.slug)} className={buttonClass('outline', 'sm')}><ChevronLeft aria-hidden /> {d.prev.title}</Link> : <span />}
        {d.next && <Link href={hrefOf(d.next.slug)} className={buttonClass('outline', 'sm')}>{d.next.title} <ChevronRight aria-hidden /></Link>}
      </nav>
    </div>
  );
}
