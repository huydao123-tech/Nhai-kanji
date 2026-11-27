// Truy vấn kanji (chỉ server). Nội dung công khai: chỉ đọc bản ghi published.
import { and, arrayOverlaps, asc, eq, gt, inArray, lt, desc, count, isNotNull, like, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '@/db/client';
import { kanji, kanjiComponents, kanjiWords, lessonWords, radicals, vocabLessons, vocabSets, words, type PartNode } from '@/db/schema';
import type { KanjiCellData } from '@/components/kanji/kanji-cell';

export const LEVELS = [5, 4, 3, 2, 1] as const;

/** Nghĩa hiển thị: tiếng Việt nếu đã soạn, chưa có thì tiếng Anh từ KANJIDIC2. */
export const displayMeaning = (k: { meaningVi: string; meaningEn: string }) =>
  ({ text: k.meaningVi || k.meaningEn, lang: k.meaningVi ? ('vi' as const) : ('en' as const) });

export async function kanjiByLevel(level: number): Promise<KanjiCellData[]> {
  const rows = await db
    .select({ char: kanji.char, hanViet: kanji.hanViet, meaningVi: kanji.meaningVi, meaningEn: kanji.meaningEn, level: kanji.jlptLevel })
    .from(kanji)
    .where(and(eq(kanji.published, true), eq(kanji.jlptLevel, level)))
    .orderBy(asc(kanji.levelOrder));
  return rows.map(toCell);
}

export async function levelCounts(): Promise<Record<number, number>> {
  const rows = await db
    .select({ level: kanji.jlptLevel, n: count() })
    .from(kanji)
    .where(eq(kanji.published, true))
    .groupBy(kanji.jlptLevel);
  return Object.fromEntries(rows.filter((r) => r.level).map((r) => [r.level!, r.n]));
}

export async function kanjiDetail(char: string) {
  const [row] = await db
    .select({ k: kanji, radical: { number: radicals.number, glyph: radicals.glyph, hanViet: radicals.hanViet } })
    .from(kanji)
    .leftJoin(radicals, eq(radicals.id, kanji.radicalId))
    .where(and(eq(kanji.char, char), eq(kanji.published, true)))
    .limit(1);
  if (!row) return null;

  const { k } = row;
  let prev: string | null = null;
  let next: string | null = null;
  if (k.jlptLevel && k.levelOrder) {
    const sameLevel = and(eq(kanji.published, true), eq(kanji.jlptLevel, k.jlptLevel));
    const [p] = await db.select({ c: kanji.char }).from(kanji).where(and(sameLevel, lt(kanji.levelOrder, k.levelOrder))).orderBy(desc(kanji.levelOrder)).limit(1);
    const [n] = await db.select({ c: kanji.char }).from(kanji).where(and(sameLevel, gt(kanji.levelOrder, k.levelOrder))).orderBy(asc(kanji.levelOrder)).limit(1);
    prev = p?.c ?? null;
    next = n?.c ?? null;
  }
  return { ...k, radical: row.radical, prev, next };
}

const toCell = (r: { char: string; hanViet: string[]; meaningVi: string; meaningEn: string; level: number | null }): KanjiCellData =>
  ({ char: r.char, hanViet: r.hanViet, meaning: displayMeaning(r).text, level: r.level });

/** 214 bộ thủ kèm số kanji đang hiện thuộc mỗi bộ. */
export async function radicalList() {
  return db
    .select({
      number: radicals.number, glyph: radicals.glyph, hanViet: radicals.hanViet, meaningVi: radicals.meaningVi,
      strokes: radicals.strokes, variants: radicals.variants,
      kanjiCount: sql<number>`(select count(*) from kanji k where k.radical_id = "radicals"."id" and k.published and k.jlpt_level is not null)`.mapWith(Number),
    })
    .from(radicals)
    .orderBy(asc(radicals.number));
}

export async function radicalDetail(number: number) {
  const [r] = await db.select().from(radicals).where(eq(radicals.number, number)).limit(1);
  if (!r) return null;
  const rows = await db
    .select({ char: kanji.char, hanViet: kanji.hanViet, meaningVi: kanji.meaningVi, meaningEn: kanji.meaningEn, level: kanji.jlptLevel })
    .from(kanji)
    .where(and(eq(kanji.radicalId, r.id), eq(kanji.published, true), isNotNull(kanji.jlptLevel)))
    .orderBy(desc(kanji.jlptLevel), asc(kanji.levelOrder));
  return { ...r, kanji: rows.map(toCell) };
}

/** Chiết tự: bộ phận kèm link sang chữ (nếu đang hiện) và tên bộ thủ. */
export async function kanjiParts(kanjiId: string) {
  const partKanji = alias(kanji, 'part_kanji');
  return db
    .select({
      part: kanjiComponents.partText,
      role: kanjiComponents.role,
      noteVi: kanjiComponents.noteVi,
      linkChar: partKanji.char,
      partHanViet: partKanji.hanViet,
      radicalHanViet: radicals.hanViet,
    })
    .from(kanjiComponents)
    .leftJoin(partKanji, and(eq(partKanji.id, kanjiComponents.partKanjiId), eq(partKanji.published, true)))
    .leftJoin(radicals, eq(radicals.id, kanjiComponents.partRadicalId))
    .where(eq(kanjiComponents.kanjiId, kanjiId))
    .orderBy(asc(kanjiComponents.ord));
}

const WORDS_PER_KANJI = 20;

/** Từ chứa chữ: từ trong các bài từ vựng công khai (N5 trước), thiếu thì thêm từ ví dụ JMdict đã chọn khi import. */
export async function kanjiWordList(kanjiId: string, char: string) {
  const cols = { id: words.id, headword: words.headword, reading: words.reading, hanViet: words.hanViet, pitch: words.pitchAccent, meaningVi: words.meaningVi, meaningEn: words.meaningEn };
  const visible = and(eq(words.published, true), eq(words.private, false));
  const [lesson, extra] = await Promise.all([
    db.select({ ...cols, set: vocabSets.slug, lesson: vocabLessons.slug, level: vocabSets.jlptLevel, lessonOrd: vocabLessons.ord, ord: lessonWords.ord })
      .from(words)
      .innerJoin(lessonWords, eq(lessonWords.wordId, words.id))
      .innerJoin(vocabLessons, eq(vocabLessons.id, lessonWords.lessonId))
      .innerJoin(vocabSets, and(eq(vocabSets.id, vocabLessons.setId), eq(vocabSets.published, true)))
      .where(and(visible, like(words.headword, `%${char}%`)))
      .orderBy(desc(vocabSets.jlptLevel), asc(vocabLessons.ord), asc(lessonWords.ord)),
    db.select(cols).from(kanjiWords).innerJoin(words, eq(words.id, kanjiWords.wordId))
      .where(and(eq(kanjiWords.kanjiId, kanjiId), visible)).orderBy(asc(kanjiWords.ord)),
  ]);
  const seen = new Set<string>();
  const out: (Pick<(typeof extra)[number], 'id' | 'headword' | 'reading' | 'hanViet' | 'pitch'> & { meaning: ReturnType<typeof displayMeaning>; href: string | null })[] = [];
  for (const w of [...lesson.map((l) => ({ ...l, href: `/tango/${l.set}/${l.lesson}#w-${l.id}` })), ...extra.map((e) => ({ ...e, href: null }))]) {
    if (seen.has(w.id) || out.length >= WORDS_PER_KANJI) continue;
    seen.add(w.id);
    out.push({ id: w.id, headword: w.headword, reading: w.reading, hanViet: w.hanViet, pitch: w.pitch, meaning: displayMeaning(w), href: w.href });
  }
  return out;
}

export type DiagramNode ={ e: string; r?: PartNode['r']; name: string; link: string | null; c?: DiagramNode[] };

/** Sơ đồ chiết tự: cây KanjiVG kèm âm Hán Việt (của kanji hoặc bộ thủ) và link sang chữ đang hiện. */
export async function partsDiagram(tree: PartNode | null): Promise<DiagramNode | null> {
  if (!tree?.c?.length) return null;
  const glyphs = new Set<string>();
  const walk = (n: PartNode) => { glyphs.add(n.e); n.c?.forEach(walk); };
  walk(tree);
  const list = [...glyphs];
  const [ks, rs] = await Promise.all([
    db.select({ char: kanji.char, hanViet: kanji.hanViet, level: kanji.jlptLevel, published: kanji.published })
      .from(kanji).where(inArray(kanji.char, list)),
    db.select({ glyph: radicals.glyph, variants: radicals.variants, hanViet: radicals.hanViet }).from(radicals)
      .where(or(inArray(radicals.glyph, list), arrayOverlaps(radicals.variants, list))),
  ]);
  const kanjiOf = new Map(ks.map((k) => [k.char, k]));
  const radicalName = new Map<string, string>();
  for (const r of rs) for (const g of [r.glyph, ...r.variants]) if (!radicalName.has(g)) radicalName.set(g, r.hanViet);

  const build = (n: PartNode): DiagramNode => {
    const k = kanjiOf.get(n.e);
    return {
      e: n.e,
      ...(n.r && { r: n.r }),
      name: (k?.hanViet[0] ?? radicalName.get(n.e) ?? '').toUpperCase(),
      link: k?.published && k.level ? k.char : null,
      ...(n.c?.length && { c: n.c.map(build) }),
    };
  };
  return build(tree);
}

/** Tách các path `d` từ SVG KanjiVG đã lưu. */
export const strokePaths = (svg: string | null) => (svg ? [...svg.matchAll(/\bd="([^"]+)"/g)].map((m) => m[1]) : []);
