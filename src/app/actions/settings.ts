'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { currentUserId } from '@/auth';
import { TIMEZONES } from '@/config/timezones';
import { db } from '@/db/client';
import { users } from '@/db/schema';
import { LOCALES } from '@/i18n/locales';

export type SettingsState = { ok?: boolean; error?: string } | undefined;

export async function updateProfile(_: SettingsState, form: FormData): Promise<SettingsState> {
  const userId = await currentUserId();
  if (!userId) return { error: 'Cần đăng nhập.' };
  const name = String(form.get('name') ?? '').trim().slice(0, 60);
  const timezone = String(form.get('timezone') ?? '');
  if (!TIMEZONES.some((t) => t.id === timezone)) return { error: 'Múi giờ không hợp lệ.' };
  await db.update(users).set({ name: name || null, timezone, updatedAt: new Date() }).where(eq(users.id, userId));
  revalidatePath('/settings');
  return { ok: true };
}

export async function saveLocale(locale: string): Promise<{ ok: boolean }> {
  const userId = await currentUserId();
  if (!userId || !LOCALES.some((l) => l.id === locale)) return { ok: false };
  await db.update(users).set({ locale, updatedAt: new Date() }).where(eq(users.id, userId));
  return { ok: true };
}
