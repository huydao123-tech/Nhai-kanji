'use server';

import { revalidatePath } from 'next/cache';
import { eq, inArray } from 'drizzle-orm';
import { db } from '@/db/client';
import { kanji, kanjiComponents, radicals, type ComponentRole } from '@/db/schema';
import { assertAdmin } from '@/server/admin';
import { searchText } from '@/lib/text';

type Result = { ok: true } | { ok: false; error: string };

export type SaveKanjiInput = {
  char: string;
  hanViet: string[];
  meaningVi: string;
  mnemonicVi: string;
  readingRuleVi: string;
  published: boolean;
  components: { part: string; role: ComponentRole; noteVi: string }[];
};

const ROLES: ComponentRole[] = ['meaning', 'sound', 'part'];
const clip = (s: unknown, n: number) => (typeof s === 'string' ? s.trim().slice(0, n) : '');

export async function saveKanji(input: SaveKanjiInput): Promise<Result> {
  await assertAdmin();

  const hanViet = [...new Set((input.hanViet ?? []).map((h) => clip(h, 20).toLowerCase()).filter(Boolean))].slice(0, 8);
  const components = (input.components ?? [])
    .map((c) => ({ part: clip(c.part, 4), role: ROLES.includes(c.role) ? c.role : 'part', noteVi: clip(c.noteVi, 200) }))
    .filter((c) => c.part);
  if (components.some((c) => [...c.part].length !== 1)) return { ok: false, error: 'Mỗi bộ phận chiết tự phải là đúng một ký tự.' };
  if (components.length > 8) return { ok: false, error: 'Tối đa 8 bộ phận.' };

  const meaningVi = clip(input.meaningVi, 200);
  const [row] = await db.select({ id: kanji.id, meaningEn: kanji.meaningEn }).from(kanji).where(eq(kanji.char, input.char)).limit(1);
  if (!row) return { ok: false, error: 'Không tìm thấy chữ.' };

  // Bộ phận là kanji có trong DB thì nối link; là bộ thủ thì nối bộ thủ.
  const parts = [...new Set(components.map((c) => c.part))];
  const [partKanji, allRadicals] = parts.length
    ? await Promise.all([
        db.select({ id: kanji.id, char: kanji.char }).from(kanji).where(inArray(kanji.char, parts)),
        db.select({ id: radicals.id, glyph: radicals.glyph, variants: radicals.variants }).from(radicals),
      ])
    : [[], []];
  const kanjiIdOf = new Map(partKanji.map((k) => [k.char, k.id]));
  // Bộ thủ khớp cả dạng biến thể (亻, 氵, 扌…).
  const radicalIdOf = new Map<string, string>();
  for (const r of allRadicals) for (const g of [r.glyph, ...r.variants]) if (!radicalIdOf.has(g)) radicalIdOf.set(g, r.id);

  await db.transaction(async (tx) => {
    await tx
      .update(kanji)
      .set({
        hanViet,
        meaningVi,
        mnemonicVi: clip(input.mnemonicVi, 1000),
        readingRuleVi: clip(input.readingRuleVi, 600),
        published: Boolean(input.published),
        searchText: searchText([input.char, ...hanViet, meaningVi, row.meaningEn]),
        updatedAt: new Date(),
      })
      .where(eq(kanji.id, row.id));
    await tx.delete(kanjiComponents).where(eq(kanjiComponents.kanjiId, row.id));
    if (components.length) {
      await tx.insert(kanjiComponents).values(
        components.map((c, i) => ({
          kanjiId: row.id,
          partText: c.part,
          partKanjiId: c.part === input.char ? null : (kanjiIdOf.get(c.part) ?? null),
          partRadicalId: radicalIdOf.get(c.part) ?? null,
          role: c.role,
          noteVi: c.noteVi,
          ord: i + 1,
        })),
      );
    }
  });

  revalidatePath('/admin/kanji');
  revalidatePath(`/admin/kanji/${encodeURIComponent(input.char)}`);
  revalidatePath(`/${encodeURIComponent(input.char)}`);
  revalidatePath('/');
  return { ok: true };
}
