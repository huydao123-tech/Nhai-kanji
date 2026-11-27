import 'server-only';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { chunks } from '@/lib/ja-chunks';
import { grammarBooks, grammarExamples, grammarExercises, grammarLessons, grammarPoints, userMarks } from '@/db/schema';

export const grammarMeaning = (p: { meaningVi: string; meaningEn: string }) =>
  ({ text: p.meaningVi || p.meaningEn, lang: p.meaningVi ? ('vi' as const) : ('en' as const) });

export async function grammarBookList() {
  return db
    .select({
      id: grammarBooks.id, slug: grammarBooks.slug, title: grammarBooks.title, level: grammarBooks.jlptLevel, description: grammarBooks.description,
      lessons: sql<number>`(select count(*) from grammar_lessons l where l.book_id = "grammar_books"."id")`.mapWith(Number),
      points: sql<number>`(select count(*) from grammar_points p join grammar_lessons l on l.id = p.lesson_id where l.book_id = "grammar_books"."id")`.mapWith(Number),
    })
    .from(grammarBooks)
    .where(eq(grammarBooks.published, true))
    .orderBy(asc(grammarBooks.ord));
}

/** Sách + bài + mẫu (đủ cho mục lục và điều hướng trước/sau). */
export async function grammarBook(slug: string) {
  const [book] = await db.select().from(grammarBooks).where(and(eq(grammarBooks.slug, slug), eq(grammarBooks.published, true))).limit(1);
  if (!book) return null;
  const rows = await db
    .select({
      lessonId: grammarLessons.id, lessonSlug: grammarLessons.slug, lessonTitle: grammarLessons.title, topic: grammarLessons.topicVi, lessonOrd: grammarLessons.ord, part: grammarLessons.part,
      id: grammarPoints.id, slug: grammarPoints.slug, pattern: grammarPoints.pattern, meaningVi: grammarPoints.meaningVi, meaningEn: grammarPoints.meaningEn,
    })
    .from(grammarLessons)
    .innerJoin(grammarPoints, eq(grammarPoints.lessonId, grammarLessons.id))
    .where(eq(grammarLessons.bookId, book.id))
    .orderBy(asc(grammarLessons.ord), asc(grammarPoints.ord));
  const lessons: { id: string; slug: string; title: string; topic: string; part: number; ord: number; points: { id: string; slug: string; pattern: string; meaning: ReturnType<typeof grammarMeaning> }[] }[] = [];
  for (const r of rows) {
    let l = lessons.at(-1);
    if (!l || l.id !== r.lessonId) lessons.push((l = { id: r.lessonId, slug: r.lessonSlug, title: r.lessonTitle, topic: r.topic, part: r.part, ord: r.lessonOrd, points: [] }));
    l.points.push({ id: r.id, slug: r.slug, pattern: r.pattern, meaning: grammarMeaning(r) });
  }
  return { ...book, lessons };
}

export type Exercise = { id: string; pointId: string; pattern: string; kind: 'cloze' | 'arrange'; prompt: string; answer: string; hint: string; tokens: string[]; choices: string[] };

async function exercisesFor(pointIds: string[]): Promise<Exercise[]> {
  if (!pointIds.length) return [];
  const rows = await db
    .select({ id: grammarExercises.id, pointId: grammarExercises.pointId, pattern: grammarPoints.pattern, kind: grammarExercises.kind, prompt: grammarExercises.prompt,
      answer: grammarExercises.answer, hint: grammarExercises.hint, tokens: grammarExercises.tokens, choices: grammarExercises.choices })
    .from(grammarExercises)
    .innerJoin(grammarPoints, eq(grammarPoints.id, grammarExercises.pointId))
    .where(and(inArray(grammarExercises.pointId, pointIds), inArray(grammarExercises.kind, ['cloze', 'arrange'])))
    .orderBy(asc(grammarPoints.ord), asc(grammarExercises.ord));
  return rows as Exercise[];
}

export async function grammarPoint(bookSlug: string, lessonSlug: string, pointSlug: string) {
  const book = await grammarBook(bookSlug);
  const lesson = book?.lessons.find((l) => l.slug === lessonSlug);
  const ref = lesson?.points.find((p) => p.slug === pointSlug);
  if (!book || !lesson || !ref) return null;
  const flat = book.lessons.flatMap((l) => l.points.map((p) => ({ ...p, lessonSlug: l.slug })));
  const i = flat.findIndex((p) => p.id === ref.id);
  const [[point], examples, exercises] = await Promise.all([
    db.select().from(grammarPoints).where(eq(grammarPoints.id, ref.id)).limit(1),
    db.select().from(grammarExamples).where(eq(grammarExamples.pointId, ref.id)).orderBy(asc(grammarExamples.ord)),
    exercisesFor([ref.id]),
  ]);
  return {
    book: { slug: book.slug, title: book.title, level: book.jlptLevel },
    lesson: { slug: lesson.slug, title: lesson.title, topic: lesson.topic, part: lesson.part, ord: lesson.ord, first: lesson.points[0].pattern },
    point, examples, exercises,
    prev: flat[i - 1] ?? null,
    next: flat[i + 1] ?? null,
  };
}

export async function grammarLesson(bookSlug: string, lessonSlug: string) {
  const book = await grammarBook(bookSlug);
  const i = book?.lessons.findIndex((l) => l.slug === lessonSlug) ?? -1;
  if (!book || i < 0) return null;
  const lesson = book.lessons[i];
  return {
    book: { slug: book.slug, title: book.title, level: book.jlptLevel },
    lesson,
    prev: book.lessons[i - 1] ?? null,
    next: book.lessons[i + 1] ?? null,
    exercises: await exercisesFor(lesson.points.map((p) => p.id)),
  };
}

/** "第1部 3課" và "3課 〜わけだ": nhãn bài theo phần, số bài và mẫu đầu tiên. */
export const lessonCode = (l: { part: number; ord: number }) => `第${l.part}部 ${l.ord}課`;
export const lessonName = (l: { ord: number; points: { pattern: string }[] }) => `${l.ord}課 ${l.points[0]?.pattern ?? ''}`;
export const lessonTopic = (t: string) => t.split(/,\s*/).filter(Boolean).map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join(' · ');

export type TranslateItem = { id: string; jp: string; kana: string; furigana: string; text: string; lang: 'vi' | 'en'; words: string[] };

/** Câu ví dụ của mẫu làm bài dịch hai chiều; câu chưa có bản dịch tiếng Việt thì dùng bản tiếng Anh. */
export function translateItems(examples: { id: string; jp: string; furigana: string; vi: string; en: string }[]): TranslateItem[] {
  return examples.filter((e) => e.vi || e.en).map((e) => ({
    id: e.id, jp: e.jp, furigana: e.furigana, kana: e.furigana ? e.furigana.replace(/\{[^|}]+\|([^}]+)\}/g, '$1') : '',
    text: e.vi || e.en, lang: e.vi ? 'vi' : 'en', words: chunks(e.jp) ?? [],
  }));
}

export async function learnedPointIds(userId: string) {
  const rows = await db.select({ id: userMarks.itemId }).from(userMarks)
    .where(and(eq(userMarks.userId, userId), eq(userMarks.kind, 'learned'), eq(userMarks.itemType, 'grammar')));
  return new Set(rows.map((r) => r.id));
}
