'use server';

import { revalidatePath } from 'next/cache';
import { and, count, eq, inArray, sql } from 'drizzle-orm';
import { currentUserId } from '@/auth';
import { db } from '@/db/client';
import { grammarPoints, notebookItems, notebooks, words } from '@/db/schema';
import { userNotebooks, type NotebookKind } from '@/lib/notebooks';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_NOTEBOOKS = 100;
const MAX_ITEMS = 2000;
type Result = { ok: boolean; error?: 'login' | 'invalid' | 'limit' };

const uuid = (x: unknown): x is string => typeof x === 'string' && UUID.test(x);
const title = (x: unknown) => (typeof x === 'string' ? x.trim().slice(0, 120) : '');
const isKind = (x: unknown): x is NotebookKind => x === 'vocab' || x === 'grammar';

/** Sổ tay của chính người dùng, hoặc null. */
async function own(userId: string, id: unknown) {
  if (!uuid(id)) return null;
  const [nb] = await db.select({ id: notebooks.id, kind: notebooks.kind }).from(notebooks).where(and(eq(notebooks.id, id), eq(notebooks.userId, userId))).limit(1);
  return nb ?? null;
}
const touch = (id: string) => db.update(notebooks).set({ updatedAt: new Date() }).where(eq(notebooks.id, id));

export async function createNotebook(kind: NotebookKind, rawTitle: string): Promise<Result & { id?: string }> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  const name = title(rawTitle);
  if (!isKind(kind) || !name) return { ok: false, error: 'invalid' };
  const [{ n }] = await db.select({ n: count() }).from(notebooks).where(eq(notebooks.userId, userId));
  if (n >= MAX_NOTEBOOKS) return { ok: false, error: 'limit' };
  const [nb] = await db.insert(notebooks).values({ userId, kind, title: name }).returning({ id: notebooks.id });
  revalidatePath('/notebooks');
  return { ok: true, id: nb.id };
}

export async function renameNotebook(id: string, rawTitle: string): Promise<Result> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  const name = title(rawTitle);
  if (!name || !uuid(id)) return { ok: false, error: 'invalid' };
  const done = await db.update(notebooks).set({ title: name, updatedAt: new Date() }).where(and(eq(notebooks.id, id), eq(notebooks.userId, userId))).returning({ id: notebooks.id });
  revalidatePath('/notebooks');
  revalidatePath(`/notebooks/${id}`);
  return { ok: done.length > 0 };
}

export async function deleteNotebook(id: string): Promise<Result> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  if (!uuid(id)) return { ok: false, error: 'invalid' };
  const done = await db.delete(notebooks).where(and(eq(notebooks.id, id), eq(notebooks.userId, userId))).returning({ id: notebooks.id });
  revalidatePath('/notebooks');
  return { ok: done.length > 0 };
}

const nextOrd = (id: string) => sql<number>`(select coalesce(max(ord), 0) + 1 from notebook_items where notebook_id = ${id}::uuid)`;

async function full(id: string) {
  const [{ n }] = await db.select({ n: count() }).from(notebookItems).where(eq(notebookItems.notebookId, id));
  return n >= MAX_ITEMS;
}

/** Thêm / bỏ một từ hoặc mẫu ngữ pháp trong sổ tay. */
export async function toggleNotebookItem(notebookId: string, itemId: string, on: boolean): Promise<Result> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  const nb = await own(userId, notebookId);
  if (!nb || !uuid(itemId)) return { ok: false, error: 'invalid' };
  const mine = and(eq(notebookItems.notebookId, nb.id), eq(notebookItems.itemId, itemId));
  if (!on) {
    await db.delete(notebookItems).where(mine);
  } else {
    const table = nb.kind === 'vocab' ? words : grammarPoints;
    const [item] = await db.select({ id: table.id }).from(table).where(eq(table.id, itemId)).limit(1);
    if (!item) return { ok: false, error: 'invalid' };
    const [has] = await db.select({ id: notebookItems.id }).from(notebookItems).where(mine).limit(1);
    if (!has) {
      if (await full(nb.id)) return { ok: false, error: 'limit' };
      await db.insert(notebookItems).values({ notebookId: nb.id, itemId, ord: nextOrd(nb.id) });
    }
  }
  await touch(nb.id);
  revalidatePath(`/notebooks/${nb.id}`);
  return { ok: true };
}

/** Thêm mục tự nhập. */
export async function addCustomItem(notebookId: string, raw: { headword: string; reading?: string; meaning?: string }): Promise<Result> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  const nb = await own(userId, notebookId);
  const clean = (x: unknown, n: number) => (typeof x === 'string' ? x.trim().slice(0, n) : '');
  const headword = clean(raw?.headword, 100);
  if (!nb || !headword) return { ok: false, error: 'invalid' };
  if (await full(nb.id)) return { ok: false, error: 'limit' };
  await db.insert(notebookItems).values({ notebookId: nb.id, custom: { headword, reading: clean(raw.reading, 100), meaning: clean(raw.meaning, 500) }, ord: nextOrd(nb.id) });
  await touch(nb.id);
  revalidatePath(`/notebooks/${nb.id}`);
  return { ok: true };
}

export async function removeEntry(notebookId: string, entryId: string): Promise<Result> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, error: 'login' };
  const nb = await own(userId, notebookId);
  if (!nb || !uuid(entryId)) return { ok: false, error: 'invalid' };
  await db.delete(notebookItems).where(and(eq(notebookItems.id, entryId), eq(notebookItems.notebookId, nb.id)));
  await touch(nb.id);
  revalidatePath(`/notebooks/${nb.id}`);
  return { ok: true };
}

export type PickList = { loggedIn: boolean; notebooks: { id: string; title: string; has: boolean }[] };

/** Danh sách sổ tay để chọn, kèm sổ nào đã có mục này. */
export async function notebooksFor(kind: NotebookKind, itemId: string): Promise<PickList> {
  const userId = await currentUserId();
  if (!userId || !isKind(kind) || !uuid(itemId)) return { loggedIn: Boolean(userId), notebooks: [] };
  const list = await userNotebooks(userId, kind);
  const has = list.length
    ? new Set((await db.select({ id: notebookItems.notebookId }).from(notebookItems).where(and(eq(notebookItems.itemId, itemId), inArray(notebookItems.notebookId, list.map((l) => l.id))))).map((r) => r.id))
    : new Set<string>();
  return { loggedIn: true, notebooks: list.map((l) => ({ id: l.id, title: l.title, has: has.has(l.id) })) };
}
