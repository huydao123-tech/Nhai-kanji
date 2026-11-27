'use server';

import { and, eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { currentUserId } from '@/auth';
import { db } from '@/db/client';
import { grammarPoints, kanji, srsCards, srsReviews, words } from '@/db/schema';
import { XP, addXp } from '@/lib/activity';
import { Rating, scheduler, toFsrs, type Grade } from '@/lib/srs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Result = { ok: true } | { ok: false; error: 'login' | 'invalid' | 'not_found' };

export async function addKanjiToSrs(kanjiId: string): Promise<Result> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  if (typeof kanjiId !== 'string' || !UUID.test(kanjiId)) return { ok: false, error: 'invalid' };

  const [k] = await db.select({ id: kanji.id }).from(kanji).where(and(eq(kanji.id, kanjiId), eq(kanji.published, true))).limit(1);
  if (!k) return { ok: false, error: 'not_found' };

  await db.insert(srsCards).values({ userId, itemType: 'kanji', itemId: k.id }).onConflictDoNothing();
  revalidatePath('/anki');
  return { ok: true };
}

/** Trạng thái thẻ của người đang xem: trang kanji dựng tĩnh nên phần này hỏi sau, phía client. */
export async function kanjiSrsStatus(kanjiId: string): Promise<{ loggedIn: boolean; inSrs: boolean }> {
  const userId = await currentUserId();
  if (!userId || typeof kanjiId !== 'string' || !UUID.test(kanjiId)) return { loggedIn: Boolean(userId), inSrs: false };
  const [row] = await db.select({ id: srsCards.id }).from(srsCards)
    .where(and(eq(srsCards.userId, userId), eq(srsCards.itemType, 'kanji'), eq(srsCards.itemId, kanjiId))).limit(1);
  return { loggedIn: true, inSrs: Boolean(row) };
}

/** Thêm nhiều chữ một lần (flashcard, học theo ngày). Chữ đã có thẻ thì bỏ qua. */
export async function addKanjiCharsToSrs(chars: string[]): Promise<{ ok: true; added: number } | { ok: false; error: 'login' | 'invalid' }> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  if (!Array.isArray(chars) || chars.length === 0 || chars.length > 100 || !chars.every((c) => typeof c === 'string' && [...c].length === 1)) {
    return { ok: false, error: 'invalid' };
  }
  const rows = await db.select({ id: kanji.id }).from(kanji).where(and(inArray(kanji.char, chars), eq(kanji.published, true)));
  if (!rows.length) return { ok: true, added: 0 };
  const inserted = await db
    .insert(srsCards)
    .values(rows.map((r) => ({ userId, itemType: 'kanji' as const, itemId: r.id })))
    .onConflictDoNothing()
    .returning({ id: srsCards.id });
  revalidatePath('/anki');
  return { ok: true, added: inserted.length };
}

/** Thêm từ vựng vào ôn tập (cả bài hoặc các từ chưa thuộc). */
export async function addWordsToSrs(wordIds: string[]): Promise<{ ok: true; added: number } | { ok: false; error: 'login' | 'invalid' }> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  if (!Array.isArray(wordIds) || wordIds.length === 0 || wordIds.length > 100 || !wordIds.every((id) => typeof id === 'string' && UUID.test(id))) {
    return { ok: false, error: 'invalid' };
  }
  const rows = await db.select({ id: words.id }).from(words).where(and(inArray(words.id, wordIds), eq(words.published, true)));
  if (!rows.length) return { ok: true, added: 0 };
  const inserted = await db
    .insert(srsCards)
    .values(rows.map((r) => ({ userId, itemType: 'word' as const, itemId: r.id })))
    .onConflictDoNothing()
    .returning({ id: srsCards.id });
  revalidatePath('/anki');
  return { ok: true, added: inserted.length };
}

/** Trong các mục này, mục nào đã có thẻ ôn. key: chữ kanji hoặc id từ. */
export async function srsKeys(type: 'kanji' | 'word', keys: string[]): Promise<{ loggedIn: boolean; keys: string[] }> {
  const userId = await currentUserId();
  if (!userId || !Array.isArray(keys) || !keys.length || keys.length > 200) return { loggedIn: Boolean(userId), keys: [] };
  if (type === 'kanji') {
    const chars = keys.filter((c) => typeof c === 'string' && [...c].length === 1);
    if (!chars.length) return { loggedIn: true, keys: [] };
    const rows = await db.select({ key: kanji.char }).from(srsCards).innerJoin(kanji, eq(kanji.id, srsCards.itemId))
      .where(and(eq(srsCards.userId, userId), eq(srsCards.itemType, 'kanji'), inArray(kanji.char, chars)));
    return { loggedIn: true, keys: rows.map((r) => r.key) };
  }
  const ids = keys.filter((id) => typeof id === 'string' && UUID.test(id));
  if (!ids.length) return { loggedIn: true, keys: [] };
  const rows = await db.select({ key: srsCards.itemId }).from(srsCards)
    .where(and(eq(srsCards.userId, userId), eq(srsCards.itemType, 'word'), inArray(srsCards.itemId, ids)));
  return { loggedIn: true, keys: rows.map((r) => r.key) };
}

/** Bỏ một từ khỏi ôn tập (mất lịch ôn của thẻ đó). */
export async function removeWordFromSrs(wordId: string): Promise<Result> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  if (typeof wordId !== 'string' || !UUID.test(wordId)) return { ok: false, error: 'invalid' };
  await db.delete(srsCards).where(and(eq(srsCards.userId, userId), eq(srsCards.itemType, 'word'), eq(srsCards.itemId, wordId)));
  revalidatePath('/anki');
  return { ok: true };
}

export async function setGrammarSrs(pointId: string, on: boolean): Promise<Result> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  if (typeof pointId !== 'string' || !UUID.test(pointId)) return { ok: false, error: 'invalid' };
  if (on) {
    const [p] = await db.select({ id: grammarPoints.id }).from(grammarPoints).where(eq(grammarPoints.id, pointId)).limit(1);
    if (!p) return { ok: false, error: 'not_found' };
    await db.insert(srsCards).values({ userId, itemType: 'grammar', itemId: p.id }).onConflictDoNothing();
  } else {
    await db.delete(srsCards).where(and(eq(srsCards.userId, userId), eq(srsCards.itemType, 'grammar'), eq(srsCards.itemId, pointId)));
  }
  revalidatePath('/anki');
  return { ok: true };
}

export async function grammarSrsStatus(pointId: string): Promise<{ loggedIn: boolean; inSrs: boolean }> {
  const userId = await currentUserId();
  if (!userId || typeof pointId !== 'string' || !UUID.test(pointId)) return { loggedIn: Boolean(userId), inSrs: false };
  const [row] = await db.select({ id: srsCards.id }).from(srsCards)
    .where(and(eq(srsCards.userId, userId), eq(srsCards.itemType, 'grammar'), eq(srsCards.itemId, pointId))).limit(1);
  return { loggedIn: true, inSrs: Boolean(row) };
}

export async function removeKanjiFromSrs(kanjiId: string): Promise<Result> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  if (typeof kanjiId !== 'string' || !UUID.test(kanjiId)) return { ok: false, error: 'invalid' };
  await db.delete(srsCards).where(and(eq(srsCards.userId, userId), eq(srsCards.itemType, 'kanji'), eq(srsCards.itemId, kanjiId)));
  revalidatePath('/anki');
  return { ok: true };
}

/**
 * Chấm một thẻ. clientReviewId do client sinh mỗi lần bấm: bấm đúp hoặc gửi lại
 * chỉ được tính một lần nhờ unique (user_id, client_review_id).
 */
export async function reviewCard(input: { cardId: string; rating: number; clientReviewId: string }): Promise<Result> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  const { cardId, rating, clientReviewId } = input ?? {};
  if (!UUID.test(String(cardId)) || !UUID.test(String(clientReviewId))) return { ok: false, error: 'invalid' };
  if (!([Rating.Again, Rating.Hard, Rating.Good, Rating.Easy] as number[]).includes(rating)) return { ok: false, error: 'invalid' };

  return db.transaction(async (tx) => {
    // Khoá dòng thẻ để hai lần chấm song song không ghi đè nhau.
    const [card] = await tx
      .select()
      .from(srsCards)
      .where(and(eq(srsCards.id, cardId), eq(srsCards.userId, userId)))
      .for('update')
      .limit(1);
    if (!card) return { ok: false, error: 'not_found' } as const;

    const inserted = await tx
      .insert(srsReviews)
      .values({ cardId, userId, rating, stateBefore: card.state, clientReviewId })
      .onConflictDoNothing()
      .returning({ id: srsReviews.id });
    if (!inserted.length) return { ok: true } as const; // đã chấm rồi

    const now = new Date();
    const { card: next } = scheduler.next(toFsrs(card), now, rating as Grade);
    await tx
      .update(srsCards)
      .set({
        due: next.due,
        stability: next.stability,
        difficulty: next.difficulty,
        scheduledDays: next.scheduled_days,
        learningSteps: next.learning_steps,
        reps: next.reps,
        lapses: next.lapses,
        state: next.state,
        lastReview: now,
        updatedAt: now,
      })
      .where(eq(srsCards.id, cardId));
    await addXp(userId, XP.review, tx);
    return { ok: true } as const;
  });
}
