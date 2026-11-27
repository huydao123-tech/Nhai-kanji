import 'server-only';
import { and, asc, desc, eq, ilike, inArray, isNotNull, or, sql } from 'drizzle-orm';
import { isKana, toHiragana, toKana, toKatakana } from 'wanakana';
import { db } from '@/db/client';
import { grammarBooks, grammarLessons, grammarPoints, kanji, lessonWords, vocabLessons, vocabSets, words } from '@/db/schema';
import { displayMeaning } from '@/lib/kanji';
import { fold } from '@/lib/text';

export type SearchItem = { char: string; hanViet: string[]; meaning: string; reading: string; level: number | null };

const HAN = /\p{Script=Han}/u;
const LIMIT = 10;
const cols = {
  char: kanji.char, hanViet: kanji.hanViet, meaningVi: kanji.meaningVi, meaningEn: kanji.meaningEn,
  onReadings: kanji.onReadings, kunReadings: kanji.kunReadings, level: kanji.jlptLevel, levelOrder: kanji.levelOrder,
};
type Row = { char: string; hanViet: string[]; meaningVi: string; meaningEn: string; onReadings: string[]; kunReadings: string[]; level: number | null; levelOrder: number | null };

const visible = and(eq(kanji.published, true), isNotNull(kanji.jlptLevel));
const byLevel = [desc(kanji.jlptLevel), asc(kanji.levelOrder)];
const toItem = (r: Row): SearchItem => ({
  char: r.char, hanViet: r.hanViet, meaning: displayMeaning(r).text, level: r.level,
  reading: r.onReadings[0] ?? r.kunReadings[0] ?? '',
});
const escapeLike = (s: string) => s.replace(/[%_\\]/g, '\\$&');

async function byChars(q: string) {
  const chars = [...new Set([...q].filter((c) => HAN.test(c)))].slice(0, LIMIT);
  const rows = await db.select(cols).from(kanji).where(and(eq(kanji.published, true), inArray(kanji.char, chars)));
  return chars.map((c) => rows.find((r) => r.char === c)).filter((r): r is Row => Boolean(r));
}

/** Âm On (katakana) hoặc Kun (hiragana, bỏ dấu . và -) bắt đầu bằng chuỗi kana. */
async function byReading(kana: string) {
  const hira = toHiragana(kana);
  const kata = toKatakana(kana);
  const rows = await db
    .select(cols)
    .from(kanji)
    .where(and(visible, or(
      sql`exists (select 1 from unnest(${kanji.onReadings}) r where r like ${escapeLike(kata) + '%'})`,
      sql`exists (select 1 from unnest(${kanji.kunReadings}) r where replace(replace(r, '.', ''), '-', '') like ${escapeLike(hira) + '%'})`,
    )))
    .orderBy(...byLevel)
    .limit(60);
  const kun = (k: string) => k.replace(/[.-]/g, '');
  const exact = (r: Row) => (r.onReadings.includes(kata) || r.kunReadings.some((k) => kun(k) === hira) ? 0 : 1);
  // Hiện đúng âm đã khớp thay cho âm On đầu tiên.
  const matched = (r: Row) => r.onReadings.find((o) => o.startsWith(kata)) ?? r.kunReadings.find((k) => kun(k).startsWith(hira)) ?? '';
  return rows
    .sort((a, b) => exact(a) - exact(b))
    .slice(0, LIMIT)
    .map((r) => ({ ...r, onReadings: [matched(r)] }));
}

/** Hán Việt / nghĩa, không phân biệt dấu. Âm Hán Việt khớp trọn được xếp trước. */
async function byText(q: string) {
  const f = fold(q);
  const rows = await db
    .select(cols)
    .from(kanji)
    .where(and(visible, ilike(kanji.searchText, `%${escapeLike(f)}%`)))
    .orderBy(...byLevel)
    .limit(80);
  const lower = q.toLowerCase();
  const words = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(Boolean);
  const rank = (r: Row) => {
    const hv = r.hanViet.map(fold);
    if (r.hanViet[0] === lower) return 0;
    if (r.hanViet.includes(lower)) return 1;
    if (hv[0] === f) return 2;
    if (hv.includes(f)) return 3;
    if (words(r.meaningVi || r.meaningEn).includes(f)) return 4;
    if (hv.some((h) => h.startsWith(f))) return 5;
    return 6;
  };
  return rows.map((r) => ({ r, k: rank(r) })).sort((a, b) => a.k - b.k).map((x) => x.r).slice(0, LIMIT);
}

export type WordSearchItem = { id: string; headword: string; reading: string; hanViet: string; meaning: string; level: number | null; href: string };

/** Tìm từ vựng JLPT: chữ / kana (khớp đầu hoặc chứa), romaji, Hán Việt, nghĩa (không dấu). */
export async function searchWords(raw: string, includePrivate = false): Promise<WordSearchItem[]> {
  const q = raw.trim().slice(0, 30);
  if (!q) return [];
  const isJp = HAN.test(q) || isKana(q.replace(/\s/g, ''));
  const romaji = !isJp && /^[a-z' -]+$/i.test(q) && q.length >= 2 ? toKana(q.toLowerCase().replace(/\s/g, '')) : '';
  const kana = isJp ? toHiragana(q) : romaji && isKana(romaji) ? romaji : '';
  const like = `%${escapeLike(isJp ? q : fold(q))}%`;
  const rows = await db
    .select({
      id: words.id, headword: words.headword, reading: words.reading, hanViet: words.hanViet, meaningVi: words.meaningVi, meaningEn: words.meaningEn, level: words.jlptLevel,
      set: vocabSets.slug, lesson: vocabLessons.slug,
    })
    .from(words)
    .innerJoin(lessonWords, eq(lessonWords.wordId, words.id))
    .innerJoin(vocabLessons, eq(vocabLessons.id, lessonWords.lessonId))
    .innerJoin(vocabSets, eq(vocabSets.id, vocabLessons.setId))
    .where(and(eq(words.published, true), includePrivate ? undefined : and(eq(words.private, false), eq(vocabSets.published, true)), or(
      isJp ? or(ilike(words.headword, like), ilike(words.reading, `${escapeLike(kana || q)}%`)) : ilike(words.searchText, like),
      kana ? ilike(words.reading, `${escapeLike(kana)}%`) : undefined,
    )))
    .orderBy(desc(words.jlptLevel))
    .limit(80);
  const f = fold(q);
  const rank = (r: (typeof rows)[number]) =>
    r.headword === q || r.reading === kana ? 0
    : fold(r.hanViet) === f ? 1
    : r.headword.startsWith(q) || (kana && r.reading.startsWith(kana)) ? 2
    : fold(r.meaningVi || r.meaningEn).split(/[^a-z0-9]+/).includes(f) ? 3
    : 4;
  const seen = new Set<string>();
  return rows
    .map((r) => ({ r, k: rank(r) }))
    .sort((a, b) => a.k - b.k)
    .map(({ r }) => r)
    .filter((r) => !seen.has(r.id) && seen.add(r.id))
    .slice(0, LIMIT)
    .map((r) => ({
      id: r.id, headword: r.headword, reading: r.reading, hanViet: r.hanViet, meaning: displayMeaning(r).text, level: r.level,
      href: `/tango/${r.set}/${r.lesson}#w-${r.id}`,
    }));
}

export type GrammarSearchItem = { id: string; pattern: string; meaning: string; level: number; href: string };

/** Tìm mẫu ngữ pháp: chữ Nhật trong mẫu, romaji, nghĩa, chủ đề (không dấu). */
export async function searchGrammar(raw: string): Promise<GrammarSearchItem[]> {
  const q = raw.trim().slice(0, 30);
  if (!q) return [];
  const jp = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(q);
  const rows = await db
    .select({ id: grammarPoints.id, slug: grammarPoints.slug, pattern: grammarPoints.pattern, meaningVi: grammarPoints.meaningVi, meaningEn: grammarPoints.meaningEn,
      level: grammarBooks.jlptLevel, book: grammarBooks.slug, lesson: grammarLessons.slug })
    .from(grammarPoints)
    .innerJoin(grammarLessons, eq(grammarLessons.id, grammarPoints.lessonId))
    .innerJoin(grammarBooks, eq(grammarBooks.id, grammarLessons.bookId))
    .where(and(eq(grammarBooks.published, true), jp ? ilike(grammarPoints.pattern, `%${escapeLike(q)}%`) : ilike(grammarPoints.searchText, `%${escapeLike(fold(q))}%`)))
    .orderBy(desc(grammarBooks.jlptLevel), asc(grammarLessons.ord), asc(grammarPoints.ord))
    .limit(40);
  const bare = (p: string) => p.replace(/[〜～]/g, '');
  const rank = (r: (typeof rows)[number]) => (jp ? (bare(r.pattern).startsWith(q) ? 0 : 1) : 0);
  return rows
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, LIMIT)
    .map((r) => ({ id: r.id, pattern: r.pattern, meaning: r.meaningVi || r.meaningEn, level: r.level, href: `/bunpo/${r.book}/${r.lesson}/${r.slug}` }));
}

export async function searchKanji(raw: string): Promise<SearchItem[]> {
  const q = raw.trim().slice(0, 30);
  if (!q) return [];
  if (HAN.test(q)) return (await byChars(q)).map(toItem);
  if (isKana(q.replace(/\s/g, ''))) return (await byReading(q.replace(/\s/g, ''))).map(toItem);

  // Chữ Latin: vừa là Hán Việt / nghĩa, vừa có thể là romaji (nichi → にち).
  const romaji = /^[a-z' -]+$/i.test(q) && q.length >= 2 ? toKana(q.toLowerCase().replace(/\s/g, '')) : '';
  const [text, reading] = await Promise.all([
    byText(q),
    romaji && isKana(romaji) ? byReading(romaji) : Promise.resolve([]),
  ]);
  const seen = new Set<string>();
  return [...text, ...reading].filter((r) => !seen.has(r.char) && seen.add(r.char)).slice(0, LIMIT).map(toItem);
}
