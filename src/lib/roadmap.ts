import 'server-only';
import { and, asc, between, eq, inArray } from 'drizzle-orm';
import { db } from '@/db/client';
import { kanji, kanjiWords, userMarks, words } from '@/db/schema';
import type { FlashCard } from '@/components/flashcard-deck';
import { LEVELS, displayMeaning, levelCounts, strokePaths } from '@/lib/kanji';

// Lộ trình mặc định: 10 chữ/ngày, đi N5 → N1 theo thứ tự trong cấp. Một ngày không trộn hai cấp.
export const PER_DAY = 10;
export const FLASHCARD_PART = 50;

export type Day = { day: number; level: number; from: number; to: number };

export async function roadmapDays(): Promise<Day[]> {
  const counts = await levelCounts();
  const days: Day[] = [];
  for (const level of LEVELS) {
    const n = counts[level] ?? 0;
    for (let from = 1; from <= n; from += PER_DAY) days.push({ day: days.length + 1, level, from, to: Math.min(from + PER_DAY - 1, n) });
  }
  return days;
}

const visibleLevel = (level: number) => and(eq(kanji.published, true), eq(kanji.jlptLevel, level));

/** Chữ của một đoạn trong cấp (theo level_order), dạng thẻ flashcard. */
export async function cardsInRange(level: number, from: number, to: number): Promise<FlashCard[]> {
  const rows = await db
    .select({ id: kanji.id, char: kanji.char, hanViet: kanji.hanViet, meaningVi: kanji.meaningVi, meaningEn: kanji.meaningEn, onReadings: kanji.onReadings, kunReadings: kanji.kunReadings })
    .from(kanji)
    .where(and(visibleLevel(level), between(kanji.levelOrder, from, to)))
    .orderBy(asc(kanji.levelOrder));
  return rows.map((r) => ({
    key: r.char, jp: r.char, hanViet: r.hanViet[0] ?? '', meaning: displayMeaning(r).text,
    reading: [r.onReadings.slice(0, 3).join('、'), r.kunReadings.slice(0, 3).join('、')].filter(Boolean).join('　·　'),
  }));
}

/** Dữ liệu trang học theo ngày: thêm nét, gợi ý nhớ và vài từ ví dụ. */
export async function lessonKanji(d: Day) {
  const rows = await db
    .select({
      id: kanji.id, char: kanji.char, hanViet: kanji.hanViet, meaningVi: kanji.meaningVi, meaningEn: kanji.meaningEn,
      onReadings: kanji.onReadings, kunReadings: kanji.kunReadings, mnemonicVi: kanji.mnemonicVi, svg: kanji.kanjivgSvg,
    })
    .from(kanji)
    .where(and(visibleLevel(d.level), between(kanji.levelOrder, d.from, d.to)))
    .orderBy(asc(kanji.levelOrder));
  const ws = rows.length
    ? await db
        .select({ kanjiId: kanjiWords.kanjiId, ord: kanjiWords.ord, headword: words.headword, reading: words.reading, hanViet: words.hanViet, meaningVi: words.meaningVi, meaningEn: words.meaningEn })
        .from(kanjiWords)
        .innerJoin(words, eq(words.id, kanjiWords.wordId))
        .where(inArray(kanjiWords.kanjiId, rows.map((r) => r.id)))
        .orderBy(asc(kanjiWords.ord))
    : [];
  return rows.map((r) => ({
    id: r.id,
    char: r.char,
    hanViet: r.hanViet.map((h) => h.toUpperCase()),
    meaning: displayMeaning(r),
    on: r.onReadings,
    kun: r.kunReadings,
    mnemonic: r.mnemonicVi,
    paths: strokePaths(r.svg),
    words: ws.filter((w) => w.kanjiId === r.id).slice(0, 4).map((w) => ({ headword: w.headword, reading: w.reading, hanViet: w.hanViet, meaning: displayMeaning(w) })),
  }));
}

export type LessonKanji = Awaited<ReturnType<typeof lessonKanji>>[number];

/** Id các kanji người dùng đã xem (đánh dấu khi mở chữ trong trang học theo ngày). */
export async function seenKanjiIds(userId: string): Promise<Set<string>> {
  const rows = await db.select({ id: userMarks.itemId }).from(userMarks)
    .where(and(eq(userMarks.userId, userId), eq(userMarks.kind, 'seen'), eq(userMarks.itemType, 'kanji')));
  return new Set(rows.map((r) => r.id));
}

/** Id + chữ theo (cấp, thứ tự) để vẽ thẻ ngày và tính tiến độ mà không tải cả bản ghi. */
export async function levelOrderIndex() {
  const rows = await db.select({ id: kanji.id, char: kanji.char, level: kanji.jlptLevel, order: kanji.levelOrder }).from(kanji)
    .where(eq(kanji.published, true));
  return new Map(rows.filter((r) => r.level && r.order).map((r) => [`${r.level}:${r.order}`, r]));
}

export const dayKanji = (d: Day, index: Awaited<ReturnType<typeof levelOrderIndex>>) =>
  Array.from({ length: d.to - d.from + 1 }, (_, i) => index.get(`${d.level}:${d.from + i}`)).filter((r) => r !== undefined);
