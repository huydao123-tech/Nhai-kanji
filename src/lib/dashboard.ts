import 'server-only';
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { jlptTests, srsCards, testAttempts, testParts } from '@/db/schema';
import { activitySummary } from '@/lib/activity';
import { dayKanji, levelOrderIndex, roadmapDays, seenKanjiIds } from '@/lib/roadmap';

export type Today = {
  streak: number; xp: number;
  due: { kanji: number; word: number; grammar: number; total: number };
  cards: number;
  nextDay: { day: number; level: number; seen: number; size: number } | null;
  openTest: { id: string; title: string; level: number; minutesLeft: number } | null;
};

/** Tóm tắt "hôm nay" cho trang chủ: chuỗi ngày, thẻ đến hạn, ngày lộ trình kế tiếp, đề đang làm dở. */
export async function todaySummary(userId: string): Promise<Today> {
  const now = new Date();
  const [activity, byType, days, index, seen, [open]] = await Promise.all([
    activitySummary(userId),
    db.select({
      type: srsCards.itemType,
      total: sql<number>`count(*)`.mapWith(Number),
      due: sql<number>`count(*) filter (where ${srsCards.due} <= ${now.toISOString()}::timestamptz)`.mapWith(Number),
    }).from(srsCards).where(eq(srsCards.userId, userId)).groupBy(srsCards.itemType),
    roadmapDays(), levelOrderIndex(), seenKanjiIds(userId),
    db.select({ id: testAttempts.id, deadline: testAttempts.deadlineAt, title: jlptTests.title, level: jlptTests.jlptLevel })
      .from(testAttempts).innerJoin(testParts, eq(testParts.id, testAttempts.partId)).innerJoin(jlptTests, eq(jlptTests.id, testParts.testId))
      .where(and(eq(testAttempts.userId, userId), isNull(testAttempts.submittedAt), gt(testAttempts.deadlineAt, now)))
      .orderBy(desc(testAttempts.startedAt)).limit(1),
  ]);
  const due = { kanji: 0, word: 0, grammar: 0, total: 0 };
  let cards = 0;
  for (const r of byType) { due[r.type] = r.due; due.total += r.due; cards += r.total; }
  // Ngày đầu tiên chưa xem hết chữ; đã bắt đầu học thì mới gợi ý.
  let nextDay: Today['nextDay'] = null;
  if (seen.size) {
    for (const d of days) {
      const ks = dayKanji(d, index);
      const n = ks.filter((k) => seen.has(k.id)).length;
      if (n < ks.length) { nextDay = { day: d.day, level: d.level, seen: n, size: ks.length }; break; }
    }
  }
  return {
    streak: activity.streak, xp: activity.today, due, cards, nextDay,
    openTest: open ? { id: open.id, title: open.title, level: open.level, minutesLeft: Math.max(1, Math.round((open.deadline.getTime() - now.getTime()) / 60000)) } : null,
  };
}
