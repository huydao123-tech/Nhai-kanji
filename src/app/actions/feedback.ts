'use server';

import { revalidatePath } from 'next/cache';
import { and, count, eq, gt } from 'drizzle-orm';
import { currentUserId } from '@/auth';
import { db } from '@/db/client';
import { feedback } from '@/db/schema';
import { assertAdmin } from '@/server/admin';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PER_HOUR = 20;

/** Gửi góp ý sửa lỗi (cần đăng nhập, tối đa 20 góp ý mỗi giờ). */
export async function sendFeedback(input: { message: string; page: string; itemType?: 'word' | 'kanji' | 'lesson'; itemId?: string }): Promise<{ ok: boolean; error?: 'login' | 'invalid' | 'limit' }> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  const message = typeof input?.message === 'string' ? input.message.trim().slice(0, 4000) : '';
  if (!message) return { ok: false, error: 'invalid' };
  const [{ n }] = await db.select({ n: count() }).from(feedback).where(and(eq(feedback.userId, userId), gt(feedback.createdAt, new Date(Date.now() - 3600_000))));
  if (n >= PER_HOUR) return { ok: false, error: 'limit' };
  await db.insert(feedback).values({
    userId, kind: 'content_error', message, page: String(input.page ?? '').slice(0, 300),
    itemType: input.itemType && ['word', 'kanji', 'lesson'].includes(input.itemType) ? input.itemType : null,
    itemId: input.itemId && UUID.test(input.itemId) ? input.itemId : null,
  });
  return { ok: true };
}

export async function setFeedbackStatus(formData: FormData) {
  await assertAdmin();
  const id = String(formData.get('id') ?? ''), status = String(formData.get('status') ?? '');
  if (!UUID.test(id) || !(status === 'open' || status === 'done' || status === 'wontfix')) return;
  await db.update(feedback).set({ status, updatedAt: new Date() }).where(eq(feedback.id, id));
  revalidatePath('/admin/feedback');
}
