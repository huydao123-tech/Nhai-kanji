import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { auth } from '@/auth';
import { lessonKanji, roadmapDays, seenKanjiIds } from '@/lib/roadmap';
import { LessonView } from './lesson-view';

type Props = { params: Promise<{ day: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Ngày ${Number((await params).day) || ''} · Lộ trình kanji` };
}

export default async function LearnDayPage({ params }: Props) {
  const n = Number((await params).day);
  const [days, session] = await Promise.all([roadmapDays(), auth()]);
  const d = Number.isInteger(n) ? days.find((x) => x.day === n) : undefined;
  if (!d) notFound();

  const userId = session?.user?.id;
  const [items, seen] = await Promise.all([lessonKanji(d), userId ? seenKanjiIds(userId) : Promise.resolve(new Set<string>())]);

  return (
    <LessonView
      day={d.day}
      level={d.level}
      items={items}
      initialSeen={items.filter((k) => seen.has(k.id)).map((k) => k.char)}
      loggedIn={Boolean(userId)}
      prevDay={d.day > 1 ? d.day - 1 : null}
      nextDay={d.day < days.length ? d.day + 1 : null}
    />
  );
}
