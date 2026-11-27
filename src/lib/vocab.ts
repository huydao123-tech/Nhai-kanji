import 'server-only';
import { and, asc, count, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { lessonWords, userMarks, vocabLessons, vocabSets, wordExamples, words } from '@/db/schema';
import { displayMeaning } from '@/lib/kanji';

// Bộ riêng tư (published = false) chỉ hiện khi includePrivate (tài khoản admin).
const visibleSet = (includePrivate: boolean) => (includePrivate ? undefined : eq(vocabSets.published, true));
// Nghĩa / Hán Việt riêng của bài (bộ riêng tư) ưu tiên hơn của từ.
const lwMeaningVi = sql<string>`coalesce(nullif(${lessonWords.meaningVi}, ''), ${words.meaningVi})`;
const lwHanViet = sql<string>`coalesce(nullif(${lessonWords.hanViet}, ''), ${words.hanViet})`;

export async function vocabSetList(includePrivate = false) {
  return db
    .select({
      id: vocabSets.id, slug: vocabSets.slug, title: vocabSets.title, level: vocabSets.jlptLevel, description: vocabSets.description, kind: vocabSets.kind, hasAudioFocus: vocabSets.hasAudioFocus, published: vocabSets.published,
      lessons: sql<number>`(select count(*) from vocab_lessons l where l.set_id = "vocab_sets"."id")`.mapWith(Number),
      words: sql<number>`(select count(*) from lesson_words lw join vocab_lessons l on l.id = lw.lesson_id where l.set_id = "vocab_sets"."id")`.mapWith(Number),
    })
    .from(vocabSets)
    .where(visibleSet(includePrivate))
    .orderBy(asc(vocabSets.ord), asc(vocabSets.slug));
}

export async function vocabSet(slug: string, includePrivate = false) {
  const [set] = await db.select().from(vocabSets).where(and(eq(vocabSets.slug, slug), visibleSet(includePrivate))).limit(1);
  if (!set) return null;
  const lessons = await db
    .select({ id: vocabLessons.id, ord: vocabLessons.ord, slug: vocabLessons.slug, title: vocabLessons.title, subtitle: vocabLessons.subtitle, words: count(lessonWords.wordId) })
    .from(vocabLessons)
    .leftJoin(lessonWords, eq(lessonWords.lessonId, vocabLessons.id))
    .where(eq(vocabLessons.setId, set.id))
    .groupBy(vocabLessons.id)
    .orderBy(asc(vocabLessons.ord));
  return { ...set, lessons };
}

export type VocabWord = {
  id: string; headword: string; reading: string; hanViet: string; pos: string[]; pitch: number[];
  meaning: { text: string; lang: 'vi' | 'en' };
  examples: { jp: string; furigana: string; vi: string; en: string; tatoebaId: number | null }[];
};

async function wordsWithExamples(where: ReturnType<typeof eq>, orderBy = asc(lessonWords.ord)): Promise<VocabWord[]> {
  const rows = await db
    .select({ id: words.id, headword: words.headword, reading: words.reading, hanViet: lwHanViet, pos: words.pos, pitch: words.pitchAccent, meaningVi: lwMeaningVi, meaningEn: words.meaningEn })
    .from(lessonWords)
    .innerJoin(words, eq(words.id, lessonWords.wordId))
    .where(where)
    .orderBy(orderBy);
  const ex = rows.length
    ? await db.select({ wordId: wordExamples.wordId, jp: wordExamples.jp, furigana: wordExamples.furigana, vi: wordExamples.vi, en: wordExamples.en, tatoebaId: wordExamples.tatoebaId })
        .from(wordExamples).where(inArray(wordExamples.wordId, rows.map((r) => r.id))).orderBy(asc(wordExamples.ord))
    : [];
  return rows.map((r) => ({
    id: r.id, headword: r.headword, reading: r.reading, hanViet: r.hanViet, pos: r.pos, pitch: r.pitch, meaning: displayMeaning(r),
    examples: ex.filter((e) => e.wordId === r.id).map(({ wordId: _, ...e }) => e),
  }));
}

export async function vocabLesson(setSlug: string, lessonSlug: string, includePrivate = false) {
  const set = await vocabSet(setSlug, includePrivate);
  if (!set) return null;
  const i = set.lessons.findIndex((l) => l.slug === lessonSlug);
  if (i < 0) return null;
  const lesson = set.lessons[i];
  return {
    set: { slug: set.slug, title: set.title, level: set.jlptLevel, published: set.published },
    lesson,
    /** Số từ của các bài trước, để đánh số từ liên tục trong bộ. */
    offset: set.lessons.slice(0, i).reduce((n, l) => n + l.words, 0),
    prev: set.lessons[i - 1] ?? null,
    next: set.lessons[i + 1] ?? null,
    words: await wordsWithExamples(eq(lessonWords.lessonId, lesson.id)),
  };
}

/** Từ khác trong cùng bộ để làm phương án nhiễu cho trắc nghiệm. */
export async function distractorPool(setSlug: string, excludeLessonId: string, n = 60) {
  const rows = await db
    .select({ id: words.id, headword: words.headword, reading: words.reading, hanViet: lwHanViet, meaningVi: lwMeaningVi, meaningEn: words.meaningEn })
    .from(lessonWords)
    .innerJoin(vocabLessons, eq(vocabLessons.id, lessonWords.lessonId))
    .innerJoin(vocabSets, eq(vocabSets.id, vocabLessons.setId))
    .innerJoin(words, eq(words.id, lessonWords.wordId))
    .where(and(eq(vocabSets.slug, setSlug), sql`${vocabLessons.id} <> ${excludeLessonId}`))
    .orderBy(sql`random()`)
    .limit(n);
  return rows.map((r) => ({ id: r.id, headword: r.headword, reading: r.reading, hanViet: r.hanViet, meaning: displayMeaning(r).text }));
}

/** Các bài người dùng đã hoàn thành (đạt ở trắc nghiệm hoặc thuộc hết flashcard). */
export async function learnedLessonIds(userId: string, lessonIds: string[]) {
  if (!lessonIds.length) return new Set<string>();
  const rows = await db.select({ id: userMarks.itemId }).from(userMarks)
    .where(and(eq(userMarks.userId, userId), eq(userMarks.kind, 'learned'), eq(userMarks.itemType, 'lesson'), inArray(userMarks.itemId, lessonIds)));
  return new Set(rows.map((r) => r.id));
}
