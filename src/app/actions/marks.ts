'use server';

import { and, eq, inArray } from 'drizzle-orm';
import { currentUserId } from '@/auth';
import { db } from '@/db/client';
import { XP, addXp } from '@/lib/activity';
import { grammarPoints, kanji, userMarks, vocabLessons } from '@/db/schema';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Đánh dấu hoàn thành một bài từ vựng (đạt trắc nghiệm hoặc thuộc hết flashcard). */
export async function markLessonLearned(lessonId: string): Promise<{ ok: boolean }> {
  const userId = await currentUserId();
  if (!userId || typeof lessonId !== 'string' || !UUID.test(lessonId)) return { ok: false };
  const [l] = await db.select({ id: vocabLessons.id }).from(vocabLessons).where(eq(vocabLessons.id, lessonId)).limit(1);
  if (!l) return { ok: false };
  await db.insert(userMarks).values({ userId, kind: 'learned', itemType: 'lesson', itemId: l.id }).onConflictDoNothing();
  return { ok: true };
}

/** Đánh dấu / bỏ đánh dấu đã thuộc các mẫu ngữ pháp (nút "Đã thuộc" hoặc làm đúng bài tập). */
export async function setGrammarLearned(pointIds: string[], learned: boolean): Promise<{ ok: boolean }> {
  const userId = await currentUserId();
  if (!userId || !Array.isArray(pointIds) || !pointIds.length || pointIds.length > 50 || !pointIds.every((id) => typeof id === 'string' && UUID.test(id))) return { ok: false };
  const valid = (await db.select({ id: grammarPoints.id }).from(grammarPoints).where(inArray(grammarPoints.id, pointIds))).map((p) => p.id);
  if (!valid.length) return { ok: false };
  if (learned) {
    await db.insert(userMarks).values(valid.map((id) => ({ userId, kind: 'learned' as const, itemType: 'grammar' as const, itemId: id }))).onConflictDoNothing();
  } else {
    await db.delete(userMarks).where(and(eq(userMarks.userId, userId), eq(userMarks.kind, 'learned'), eq(userMarks.itemType, 'grammar'), inArray(userMarks.itemId, valid)));
  }
  return { ok: true };
}

/** Trạng thái đã thuộc của một mẫu (trang mẫu có thể cache, hỏi sau phía client). */
export async function grammarLearnedStatus(pointId: string): Promise<{ loggedIn: boolean; learned: boolean }> {
  const userId = await currentUserId();
  if (!userId || !UUID.test(String(pointId))) return { loggedIn: Boolean(userId), learned: false };
  const [m] = await db.select({ id: userMarks.itemId }).from(userMarks)
    .where(and(eq(userMarks.userId, userId), eq(userMarks.kind, 'learned'), eq(userMarks.itemType, 'grammar'), eq(userMarks.itemId, pointId))).limit(1);
  return { loggedIn: true, learned: Boolean(m) };
}

/** Đánh dấu đã xem một kanji (tiến độ lộ trình). Chưa đăng nhập thì bỏ qua. */
export async function markKanjiSeen(char: string): Promise<{ ok: boolean }> {
  const userId = await currentUserId();
  if (!userId || typeof char !== 'string' || [...char].length !== 1) return { ok: false };
  const [k] = await db.select({ id: kanji.id }).from(kanji).where(and(eq(kanji.char, char), eq(kanji.published, true))).limit(1);
  if (!k) return { ok: false };
  const added = await db.insert(userMarks).values({ userId, kind: 'seen', itemType: 'kanji', itemId: k.id }).onConflictDoNothing().returning({ id: userMarks.itemId });
  if (added.length) await addXp(userId, XP.seen);
  return { ok: true };
}
