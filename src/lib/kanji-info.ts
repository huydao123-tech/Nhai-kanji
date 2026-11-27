import 'server-only';
import { and, asc, between, eq, inArray } from 'drizzle-orm';
import { db } from '@/db/client';
import { kanji } from '@/db/schema';
import { displayMeaning, strokePaths } from '@/lib/kanji';

export type KanjiInfo = { char: string; hanViet: string; meaning: string; on: string[]; kun: string[]; paths: string[] };
export const MAX_CHARS = 100;

const cols = { char: kanji.char, hanViet: kanji.hanViet, meaningVi: kanji.meaningVi, meaningEn: kanji.meaningEn, on: kanji.onReadings, kun: kanji.kunReadings, svg: kanji.kanjivgSvg };
type Row = { char: string; hanViet: string[]; meaningVi: string; meaningEn: string; on: string[]; kun: string[]; svg: string | null };
const toInfo = (r: Row): KanjiInfo => ({
  char: r.char, hanViet: (r.hanViet[0] ?? '').toUpperCase(), meaning: displayMeaning(r).text, on: r.on.slice(0, 3), kun: r.kun.slice(0, 3), paths: strokePaths(r.svg),
});

/** Theo đúng thứ tự yêu cầu; chữ không có trong DB bị bỏ qua. */
export async function kanjiInfo(chars: string[]): Promise<KanjiInfo[]> {
  const list = [...new Set(chars)].slice(0, MAX_CHARS);
  if (!list.length) return [];
  const rows = await db.select(cols).from(kanji).where(and(inArray(kanji.char, list), eq(kanji.published, true)));
  const map = new Map(rows.map((r) => [r.char, toInfo(r)]));
  return list.flatMap((c) => map.get(c) ?? []);
}

export async function kanjiInfoRange(level: number, from: number, to: number): Promise<KanjiInfo[]> {
  const rows = await db.select(cols).from(kanji)
    .where(and(eq(kanji.published, true), eq(kanji.jlptLevel, level), between(kanji.levelOrder, from, to))).orderBy(asc(kanji.levelOrder));
  return rows.map(toInfo);
}
