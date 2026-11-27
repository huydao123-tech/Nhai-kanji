import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { currentUserId } from '@/auth';
import { PrintEditor, type PrintWord } from '@/components/print/print-editor';
import { PRINT_TEMPLATES } from '@/config/print-templates';
import { kanjiInfoRange } from '@/lib/kanji-info';
import { notebookDetail } from '@/lib/notebooks';
import { vocabLesson } from '@/lib/vocab';

type Props = { params: Promise<{ template: string }>; searchParams: Promise<{ level?: string; lesson?: string; notebook?: string; chars?: string }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { template } = await params;
  return { title: PRINT_TEMPLATES.find((t) => t.id === template)?.title ?? 'Không tìm thấy' };
}

export default async function PrintPage({ params, searchParams }: Props) {
  const [{ template }, q] = await Promise.all([params, searchParams]);
  if (!PRINT_TEMPLATES.some((t) => t.id === template)) notFound();
  const userId = await currentUserId();

  let words: PrintWord[] = [];
  let chars = [...(q.chars ?? '')].filter((c) => /\p{Script=Han}/u.test(c)).slice(0, 100).join('');
  if (q.lesson) {
    const [set, lesson] = q.lesson.split('/');
    const d = set && lesson ? await vocabLesson(set, lesson, Boolean(userId)) : null;
    words = (d?.words ?? []).map((w) => ({ word: w.headword, reading: w.reading === w.headword ? '' : w.reading, meaning: w.meaning.text.split(';')[0] }));
  } else if (q.notebook && userId && UUID.test(q.notebook)) {
    const nb = await notebookDetail(userId, q.notebook);
    words = (nb?.entries ?? []).map((e) => ({ word: e.headword, reading: e.reading, meaning: e.meaning.split(';')[0] }));
  }
  const level = [1, 2, 3, 4, 5].find((l) => String(l) === q.level);
  if (!chars && level) chars = (await kanjiInfoRange(level, 1, 10)).map((k) => k.char).join('');
  return <PrintEditor template={template} initialChars={chars} initialWords={words.slice(0, 300)} />;
}
