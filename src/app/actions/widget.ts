'use server';

import { revalidatePath } from 'next/cache';
import { and, eq, inArray } from 'drizzle-orm';
import { currentUserId } from '@/auth';
import { db } from '@/db/client';
import { userMarks, words } from '@/db/schema';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ids = (x: unknown): x is string[] => Array.isArray(x) && x.length > 0 && x.length <= 100 && x.every((id) => typeof id === 'string' && UUID.test(id));

/** Thêm từ vào widget (trang /widget chạy lần lượt các từ). */
export async function addToWidget(wordIds: string[]): Promise<{ ok: true; added: number } | { ok: false; error: 'login' | 'invalid' }> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  if (!ids(wordIds)) return { ok: false, error: 'invalid' };
  const valid = await db.select({ id: words.id }).from(words).where(inArray(words.id, wordIds));
  if (!valid.length) return { ok: false, error: 'invalid' };
  const added = await db.insert(userMarks).values(valid.map((w) => ({ userId, kind: 'widget' as const, itemType: 'word' as const, itemId: w.id })))
    .onConflictDoNothing().returning({ id: userMarks.itemId });
  revalidatePath('/widget');
  return { ok: true, added: added.length };
}

/** Bỏ một từ, hoặc tất cả khi không truyền id. */
export async function removeFromWidget(wordId?: string): Promise<{ ok: boolean }> {
  const userId = await currentUserId();
  if (!userId || (wordId !== undefined && !UUID.test(String(wordId)))) return { ok: false };
  await db.delete(userMarks).where(and(eq(userMarks.userId, userId), eq(userMarks.kind, 'widget'), eq(userMarks.itemType, 'word'), wordId ? eq(userMarks.itemId, wordId) : undefined));
  revalidatePath('/widget');
  return { ok: true };
}
