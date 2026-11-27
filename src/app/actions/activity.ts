'use server';

import { currentUserId } from '@/auth';
import { addXp } from '@/lib/activity';

/** Xong một lượt luyện tập: mỗi câu đúng 1 XP (tối đa 100 mỗi lượt; tổng ngày có trần trong addXp). */
export async function recordPractice(correct: number): Promise<{ ok: boolean }> {
  const userId = await currentUserId();
  if (!userId || !Number.isInteger(correct) || correct < 1) return { ok: false };
  await addXp(userId, Math.min(correct, 100));
  return { ok: true };
}
