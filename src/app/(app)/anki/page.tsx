import type { Metadata } from 'next';
import Link from 'next/link';
import { and, asc, count, eq, lte, sql } from 'drizzle-orm';
import { auth } from '@/auth';
import { db } from '@/db/client';
import { grammarExamples, grammarPoints, kanji, srsCards, words } from '@/db/schema';
import { buttonClass } from '@/components/ui/button';
import { Card, EmptyState } from '@/components/ui/card';
import { T } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { displayMeaning } from '@/lib/kanji';
import { ReviewStats } from '@/components/review-stats';
import { srsStats } from '@/lib/srs-stats';
import { ReviewSession, type ReviewItem } from './review-session';

export const metadata: Metadata = { title: 'Ôn tập' };

const BATCH = 50;
const TYPES = [
  { id: 'kanji', label: 'nav.kanji', empty: 'Mở một chữ kanji và bấm “Thêm vào ôn tập” để tạo thẻ.', explore: { href: '/', label: 'Khám phá Kanji' } },
  { id: 'word', label: 'rev.words', empty: 'Mở một bài từ vựng và bấm “Thêm cả bài vào ôn tập”.', explore: { href: '/tango', label: 'Khám phá Từ vựng' } },
  { id: 'grammar', label: 'rev.grammar', empty: 'Mở một mẫu ngữ pháp và bấm “Thêm vào ôn tập”.', explore: { href: '/bunpo', label: 'Khám phá Ngữ pháp' } },
] as const;

type CardRow = typeof srsCards.$inferSelect;
const cardFields = (card: CardRow): ReviewItem['card'] => ({
  due: card.due.toISOString(), stability: card.stability, difficulty: card.difficulty, scheduledDays: card.scheduledDays,
  learningSteps: card.learningSteps, reps: card.reps, lapses: card.lapses, state: card.state, lastReview: card.lastReview?.toISOString() ?? null,
});

async function dueItems(userId: string, type: 'kanji' | 'word' | 'grammar', now: Date): Promise<ReviewItem[]> {
  const where = and(eq(srsCards.userId, userId), eq(srsCards.itemType, type), lte(srsCards.due, now));
  if (type === 'kanji') {
    const rows = await db
      .select({ card: srsCards, k: { char: kanji.char, hanViet: kanji.hanViet, meaningVi: kanji.meaningVi, meaningEn: kanji.meaningEn, onReadings: kanji.onReadings, kunReadings: kanji.kunReadings } })
      .from(srsCards).innerJoin(kanji, eq(kanji.id, srsCards.itemId)).where(where).orderBy(asc(srsCards.due)).limit(BATCH);
    return rows.map(({ card, k }) => ({
      id: card.id, kind: 'kanji', jp: k.char, reading: '', hanViet: k.hanViet.map((h) => h.toUpperCase()),
      meaning: displayMeaning(k).text, onReadings: k.onReadings, kunReadings: k.kunReadings, card: cardFields(card),
    }));
  }
  if (type === 'grammar') {
    const rows = await db
      .select({
        card: srsCards, p: { pattern: grammarPoints.pattern, meaningVi: grammarPoints.meaningVi, meaningEn: grammarPoints.meaningEn, formation: grammarPoints.formation },
        example: sql<string | null>`(select coalesce(nullif(e.furigana, ''), e.jp) from ${grammarExamples} e where e.point_id = "grammar_points"."id" order by e.ord limit 1)`,
      })
      .from(srsCards).innerJoin(grammarPoints, eq(grammarPoints.id, srsCards.itemId)).where(where).orderBy(asc(srsCards.due)).limit(BATCH);
    return rows.map(({ card, p, example }) => ({
      id: card.id, kind: 'grammar', jp: p.pattern, reading: '', hanViet: [], meaning: displayMeaning(p).text, onReadings: [], kunReadings: [],
      formation: p.formation, example: example ?? '', card: cardFields(card),
    }));
  }
  const rows = await db
    .select({ card: srsCards, w: { headword: words.headword, reading: words.reading, hanViet: words.hanViet, meaningVi: words.meaningVi, meaningEn: words.meaningEn } })
    .from(srsCards).innerJoin(words, eq(words.id, srsCards.itemId)).where(where).orderBy(asc(srsCards.due)).limit(BATCH);
  return rows.map(({ card, w }) => ({
    id: card.id, kind: 'word', jp: w.headword, reading: w.reading === w.headword ? '' : w.reading,
    hanViet: w.hanViet ? [w.hanViet.toUpperCase()] : [], meaning: displayMeaning(w).text, onReadings: [], kunReadings: [], card: cardFields(card),
  }));
}

export default async function AnkiPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const [{ type: rawType }, session] = await Promise.all([searchParams, auth()]);
  const userId = session?.user?.id;
  if (!userId) {
    return (
      <EmptyState
        title="Đăng nhập để ôn tập"
        action={<Link href="/login?callbackUrl=/anki" className={buttonClass('primary')}>Đăng nhập</Link>}
      >
        Thẻ ôn tập và lịch ôn được lưu theo tài khoản.
      </EmptyState>
    );
  }

  const type = TYPES.find((t) => t.id === rawType) ?? TYPES[0];
  const now = new Date();
  const [byType, items, charts] = await Promise.all([
    db
      .select({
        type: srsCards.itemType,
        total: count(),
        // Tham số trong sql`` thô không qua mapper của cột: truyền ISO string, không truyền Date.
        due: sql<number>`count(*) filter (where ${srsCards.due} <= ${now.toISOString()}::timestamptz)`.mapWith(Number),
        fresh: sql<number>`count(*) filter (where ${srsCards.state} = 0)`.mapWith(Number),
      })
      .from(srsCards)
      .where(eq(srsCards.userId, userId))
      .groupBy(srsCards.itemType),
    dueItems(userId, type.id, now),
    srsStats(userId),
  ]);
  const stats = byType.find((s) => s.type === type.id) ?? { total: 0, due: 0, fresh: 0 };

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Loại thẻ" className="flex gap-2">
        {TYPES.map((t) => {
          const s = byType.find((x) => x.type === t.id);
          return (
            <Link key={t.id} href={t.id === 'kanji' ? '/anki' : `/anki?type=${t.id}`} aria-current={t.id === type.id ? 'page' : undefined}
              className={cn(buttonClass(t.id === type.id ? 'cta' : 'outline', 'sm'))}>
              <T k={t.label} />{s?.due ? <span className="rounded-pill bg-surface/25 px-1.5 text-xs">{s.due}</span> : null}
            </Link>
          );
        })}
      </nav>

      <div className="grid grid-cols-3 gap-3">
        {([
          ['rev.due', stats.due],
          ['rev.new', stats.fresh],
          ['rev.total', stats.total],
        ] as const).map(([label, n]) => (
          <Card key={label} className="p-4">
            <div className="text-xs text-text-muted"><T k={label} /></div>
            <div className="text-xl">{n}</div>
          </Card>
        ))}
      </div>

      {items.length ? (
        <ReviewSession key={type.id} items={items} />
      ) : (
        <EmptyState
          title={stats.total ? 'Hết thẻ đến hạn' : 'Chưa có thẻ nào'}
          action={<Link href={type.explore.href} className={buttonClass('primary')}>{type.explore.label}</Link>}
        >
          {stats.total ? 'Bạn đã ôn xong lượt này. Thẻ sẽ quay lại khi đến lịch ôn.' : type.empty}
        </EmptyState>
      )}
      <ReviewStats stats={charts} />
    </div>
  );
}
