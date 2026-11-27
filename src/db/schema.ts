// Drizzle cho các bảng đang dùng. Nguồn sự thật của cấu trúc là migrations/*.sql; file này phải khớp với nó.
import { sql } from 'drizzle-orm';
import {
  boolean, date, doublePrecision, integer, jsonb, pgTable, primaryKey, smallint, text, timestamp, unique, uuid,
} from 'drizzle-orm/pg-core';

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const stamps = () => ({
  createdAt: ts('created_at').notNull().defaultNow(),
  updatedAt: ts('updated_at').notNull().defaultNow(),
});

export const radicals = pgTable('radicals', {
  id: uuid('id').primaryKey().defaultRandom(),
  number: smallint('number').notNull().unique(),
  glyph: text('glyph').notNull(),
  variants: text('variants').array().notNull().default(sql`'{}'`),
  hanViet: text('han_viet').notNull(),
  meaningVi: text('meaning_vi').notNull(),
  strokes: smallint('strokes').notNull(),
  ...stamps(),
});

export const kanji = pgTable('kanji', {
  id: uuid('id').primaryKey().defaultRandom(),
  char: text('char').notNull().unique(),
  hanViet: text('han_viet').array().notNull().default(sql`'{}'`),
  meaningVi: text('meaning_vi').notNull().default(''),
  meaningEn: text('meaning_en').notNull().default(''),
  onReadings: text('on_readings').array().notNull().default(sql`'{}'`),
  kunReadings: text('kun_readings').array().notNull().default(sql`'{}'`),
  strokes: smallint('strokes').notNull(),
  jlptLevel: smallint('jlpt_level'),
  levelOrder: integer('level_order'),
  radicalId: uuid('radical_id').references(() => radicals.id, { onDelete: 'set null' }),
  mnemonicVi: text('mnemonic_vi').notNull().default(''),
  readingRuleVi: text('reading_rule_vi').notNull().default(''),
  kanjivgSvg: text('kanjivg_svg'),
  published: boolean('published').notNull().default(false),
  searchText: text('search_text').notNull().default(''),
  source: jsonb('source').notNull().default({}),
  partsTree: jsonb('parts_tree').$type<PartNode>(),
  ...stamps(),
}, (t) => [unique().on(t.jlptLevel, t.levelOrder)]);

/** Nút trong cây cấu tạo chữ (KanjiVG). r: vai trò của nút trong nút cha. */
export type PartNode = { e: string; r?: 'sound' | 'meaning'; c?: PartNode[] };

export type ComponentRole = 'meaning' | 'sound' | 'part';

export const kanjiComponents = pgTable('kanji_components', {
  id: uuid('id').primaryKey().defaultRandom(),
  kanjiId: uuid('kanji_id').notNull().references(() => kanji.id, { onDelete: 'cascade' }),
  partText: text('part_text').notNull(),
  partKanjiId: uuid('part_kanji_id').references(() => kanji.id, { onDelete: 'set null' }),
  partRadicalId: uuid('part_radical_id').references(() => radicals.id, { onDelete: 'set null' }),
  role: text('role', { enum: ['meaning', 'sound', 'part'] }).notNull().default('part'),
  noteVi: text('note_vi').notNull().default(''),
  ord: smallint('ord').notNull(),
  ...stamps(),
}, (t) => [unique().on(t.kanjiId, t.ord)]);

export const words = pgTable('words', {
  id: uuid('id').primaryKey().defaultRandom(),
  headword: text('headword').notNull(),
  reading: text('reading').notNull(),
  pitchAccent: smallint('pitch_accent').array().notNull().default(sql`'{}'`),
  pos: text('pos').array().notNull().default(sql`'{}'`),
  hanViet: text('han_viet').notNull().default(''),
  meaningVi: text('meaning_vi').notNull().default(''),
  meaningEn: text('meaning_en').notNull().default(''),
  imageKey: text('image_key'),
  audioKey: text('audio_key'),
  jmdictId: integer('jmdict_id'),
  jlptLevel: smallint('jlpt_level'),
  published: boolean('published').notNull().default(false),
  /** Chỉ thuộc bộ riêng tư: không hiện ở trang kanji / tìm kiếm công khai. */
  private: boolean('private').notNull().default(false),
  searchText: text('search_text').notNull().default(''),
  source: jsonb('source').notNull().default({}),
  ...stamps(),
}, (t) => [unique().on(t.headword, t.reading)]);

export const wordExamples = pgTable('word_examples', {
  id: uuid('id').primaryKey().defaultRandom(),
  wordId: uuid('word_id').notNull().references(() => words.id, { onDelete: 'cascade' }),
  jp: text('jp').notNull(),
  vi: text('vi').notNull().default(''),
  en: text('en').notNull().default(''),
  furigana: text('furigana').notNull().default(''),
  tatoebaId: integer('tatoeba_id'),
  audioKey: text('audio_key'),
  imageKey: text('image_key'),
  ord: smallint('ord').notNull().default(0),
  source: jsonb('source').notNull().default({}),
  ...stamps(),
});

export const vocabSets = pgTable('vocab_sets', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  jlptLevel: smallint('jlpt_level').notNull(),
  kind: text('kind', { enum: ['course', 'extra'] }).notNull(),
  description: text('description').notNull().default(''),
  hasAudioFocus: boolean('has_audio_focus').notNull().default(false),
  ord: smallint('ord').notNull().default(0),
  published: boolean('published').notNull().default(false),
  ...stamps(),
});

export const vocabLessons = pgTable('vocab_lessons', {
  id: uuid('id').primaryKey().defaultRandom(),
  setId: uuid('set_id').notNull().references(() => vocabSets.id, { onDelete: 'cascade' }),
  chapterId: uuid('chapter_id'),
  slug: text('slug').notNull(),
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull().default(''),
  ord: smallint('ord').notNull(),
  ...stamps(),
}, (t) => [unique().on(t.setId, t.slug), unique().on(t.setId, t.ord)]);

export const lessonWords = pgTable('lesson_words', {
  lessonId: uuid('lesson_id').notNull().references(() => vocabLessons.id, { onDelete: 'cascade' }),
  wordId: uuid('word_id').notNull().references(() => words.id, { onDelete: 'restrict' }),
  ord: smallint('ord').notNull(),
  /** Nghĩa / Hán Việt riêng của bài (tài liệu riêng), ưu tiên hơn words. */
  meaningVi: text('meaning_vi').notNull().default(''),
  hanViet: text('han_viet').notNull().default(''),
}, (t) => [primaryKey({ columns: [t.lessonId, t.wordId] })]);

export const kanjiWords = pgTable('kanji_words', {
  kanjiId: uuid('kanji_id').notNull().references(() => kanji.id, { onDelete: 'cascade' }),
  wordId: uuid('word_id').notNull().references(() => words.id, { onDelete: 'cascade' }),
  ord: smallint('ord').notNull().default(0),
}, (t) => [primaryKey({ columns: [t.kanjiId, t.wordId] })]);

export const grammarBooks = pgTable('grammar_books', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  jlptLevel: smallint('jlpt_level').notNull(),
  description: text('description').notNull().default(''),
  ord: smallint('ord').notNull().default(0),
  published: boolean('published').notNull().default(false),
  ...stamps(),
});

export const grammarLessons = pgTable('grammar_lessons', {
  id: uuid('id').primaryKey().defaultRandom(),
  bookId: uuid('book_id').notNull().references(() => grammarBooks.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull(),
  part: smallint('part').notNull().default(1),
  ord: smallint('ord').notNull(),
  title: text('title').notNull(),
  topicVi: text('topic_vi').notNull().default(''),
  ...stamps(),
}, (t) => [unique().on(t.bookId, t.slug), unique().on(t.bookId, t.ord)]);

export const grammarPoints = pgTable('grammar_points', {
  id: uuid('id').primaryKey().defaultRandom(),
  lessonId: uuid('lesson_id').notNull().references(() => grammarLessons.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull(),
  pattern: text('pattern').notNull(),
  romaji: text('romaji').notNull().default(''),
  meaningVi: text('meaning_vi').notNull().default(''),
  meaningEn: text('meaning_en').notNull().default(''),
  formation: text('formation').notNull().default(''),
  structure: jsonb('structure').notNull().default([]),
  explanationVi: text('explanation_vi').notNull().default(''),
  notesEn: text('notes_en').notNull().default(''),
  usageVi: text('usage_vi').array().notNull().default(sql`'{}'`),
  notesVi: text('notes_vi').array().notNull().default(sql`'{}'`),
  tags: text('tags').array().notNull().default(sql`'{}'`),
  searchText: text('search_text').notNull().default(''),
  ord: smallint('ord').notNull(),
  ...stamps(),
}, (t) => [unique().on(t.lessonId, t.slug)]);

export const grammarExamples = pgTable('grammar_examples', {
  id: uuid('id').primaryKey().defaultRandom(),
  pointId: uuid('point_id').notNull().references(() => grammarPoints.id, { onDelete: 'cascade' }),
  jp: text('jp').notNull(),
  vi: text('vi').notNull().default(''),
  en: text('en').notNull().default(''),
  furigana: text('furigana').notNull().default(''),
  audioKey: text('audio_key'),
  ord: smallint('ord').notNull().default(0),
  ...stamps(),
});

export const grammarExercises = pgTable('grammar_exercises', {
  id: uuid('id').primaryKey().defaultRandom(),
  pointId: uuid('point_id').notNull().references(() => grammarPoints.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ['vi_ja', 'ja_vi', 'arrange', 'cloze'] }).notNull(),
  prompt: text('prompt').notNull(),
  answer: text('answer').notNull(),
  hint: text('hint').notNull().default(''),
  tokens: text('tokens').array().notNull().default(sql`'{}'`),
  choices: text('choices').array().notNull().default(sql`'{}'`),
  ord: smallint('ord').notNull(),
  ...stamps(),
});

export const jlptTests = pgTable('jlpt_tests', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull(),
  jlptLevel: smallint('jlpt_level').notNull(),
  kind: text('kind', { enum: ['jlpt', 'bjt'] }).notNull().default('jlpt'),
  title: text('title').notNull(),
  isFree: boolean('is_free').notNull().default(false),
  ord: smallint('ord').notNull().default(0),
  /** false = đề riêng tư (tài liệu của chủ site): phải đăng nhập mới thấy và làm. */
  published: boolean('published').notNull().default(false),
  note: text('note').notNull().default(''),
  ...stamps(),
}, (t) => [unique().on(t.kind, t.jlptLevel, t.slug)]);

export type PartKind = 'vocab' | 'grammar_reading' | 'language_reading' | 'listening';
export const testParts = pgTable('test_parts', {
  id: uuid('id').primaryKey().defaultRandom(),
  testId: uuid('test_id').notNull().references(() => jlptTests.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ['vocab', 'grammar_reading', 'language_reading', 'listening'] }).notNull(),
  durationMin: smallint('duration_min').notNull(),
  ord: smallint('ord').notNull(),
  ...stamps(),
}, (t) => [unique().on(t.testId, t.ord)]);

export const testMondai = pgTable('test_mondai', {
  id: uuid('id').primaryKey().defaultRandom(),
  partId: uuid('part_id').notNull().references(() => testParts.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  kindLabel: text('kind_label').notNull().default(''),
  instruction: text('instruction').notNull(),
  passage: text('passage'),
  audioKey: text('audio_key'),
  ord: smallint('ord').notNull(),
  ...stamps(),
}, (t) => [unique().on(t.partId, t.ord)]);

export const testQuestions = pgTable('test_questions', {
  id: uuid('id').primaryKey().defaultRandom(),
  mondaiId: uuid('mondai_id').notNull().references(() => testMondai.id, { onDelete: 'cascade' }),
  stem: text('stem').notNull(),
  choices: text('choices').array().notNull(),
  correct: smallint('correct').notNull(),
  explanationVi: text('explanation_vi').notNull().default(''),
  transcript: text('transcript'),
  audioKey: text('audio_key'),
  ord: smallint('ord').notNull(),
  ...stamps(),
}, (t) => [unique().on(t.mondaiId, t.ord)]);

export const testAttempts = pgTable('test_attempts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  partId: uuid('part_id').notNull().references(() => testParts.id, { onDelete: 'cascade' }),
  startedAt: ts('started_at').notNull().defaultNow(),
  deadlineAt: ts('deadline_at').notNull(),
  submittedAt: ts('submitted_at'),
  /** { [questionId]: chọn 1–4 } */
  answers: jsonb('answers').$type<Record<string, number>>().notNull().default({}),
  flagged: uuid('flagged').array().notNull().default(sql`'{}'`),
  score: smallint('score'),
  total: smallint('total'),
  ...stamps(),
});

export const userMarks = pgTable('user_marks', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ['bookmark', 'widget', 'seen', 'learned'] }).notNull(),
  itemType: text('item_type', { enum: ['kanji', 'word', 'grammar', 'lesson'] }).notNull(),
  itemId: uuid('item_id').notNull(),
  createdAt: ts('created_at').notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.kind, t.itemType, t.itemId] })]);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name'),
  email: text('email').unique(),
  emailVerified: ts('email_verified'),
  image: text('image'),
  role: text('role', { enum: ['user', 'admin'] }).notNull().default('user'),
  locale: text('locale').notNull().default('vi'),
  plan: text('plan', { enum: ['free', 'premium', 'lifetime'] }).notNull().default('free'),
  /** scrypt$N$r$p$salt$hash (base64url). null: tài khoản chưa đặt mật khẩu. */
  passwordHash: text('password_hash'),
  planExpiresAt: ts('plan_expires_at'),
  credits: integer('credits').notNull().default(0),
  timezone: text('timezone').notNull().default('Asia/Ho_Chi_Minh'),
  ...stamps(),
});

// Tài khoản đăng nhập bên ngoài (OAuth) từ bản cũ dùng Auth.js; hiện không dùng, giữ lại để không mất dữ liệu.
export const accounts = pgTable('accounts', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  provider: text('provider').notNull(),
  providerAccountId: text('provider_account_id').notNull(),
  refresh_token: text('refresh_token'),
  access_token: text('access_token'),
  expires_at: integer('expires_at'),
  token_type: text('token_type'),
  scope: text('scope'),
  id_token: text('id_token'),
  session_state: text('session_state'),
}, (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })]);

export const sessions = pgTable('sessions', {
  sessionToken: text('session_token').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expires: ts('expires').notNull(),
});

/** XP mỗi ngày theo múi giờ của người dùng; streak tính từ các ngày có xp > 0. */
export const dailyActivity = pgTable('daily_activity', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  day: date('day', { mode: 'string' }).notNull(),
  xp: integer('xp').notNull().default(0),
}, (t) => [primaryKey({ columns: [t.userId, t.day] })]);

export const notebooks = pgTable('notebooks', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ['vocab', 'grammar'] }).notNull(),
  title: text('title').notNull(),
  ...stamps(),
});

export type CustomNote = { headword: string; reading?: string; meaning?: string };
/** Mục trong sổ tay: itemId (words.id / grammar_points.id) hoặc custom (mục tự nhập). */
export const notebookItems = pgTable('notebook_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  notebookId: uuid('notebook_id').notNull().references(() => notebooks.id, { onDelete: 'cascade' }),
  itemId: uuid('item_id'),
  custom: jsonb('custom').$type<CustomNote>(),
  ord: integer('ord').notNull(),
  createdAt: ts('created_at').notNull().defaultNow(),
});

export const feedback = pgTable('feedback', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  kind: text('kind', { enum: ['content_error', 'idea', 'support'] }).notNull(),
  itemType: text('item_type'),
  itemId: uuid('item_id'),
  page: text('page'),
  message: text('message').notNull(),
  status: text('status', { enum: ['open', 'done', 'wontfix'] }).notNull().default('open'),
  ...stamps(),
});

/** Đơn hàng (chưa dùng; bảng có từ migration đầu). Chỉ khai báo cột cần đọc. */
export const orders = pgTable('orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
  status: text('status').notNull(),
});

export const srsCards = pgTable('srs_cards', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  itemType: text('item_type', { enum: ['kanji', 'word', 'grammar'] }).notNull(),
  itemId: uuid('item_id').notNull(),
  due: ts('due').notNull().defaultNow(),
  stability: doublePrecision('stability').notNull().default(0),
  difficulty: doublePrecision('difficulty').notNull().default(0),
  elapsedDays: integer('elapsed_days').notNull().default(0),
  scheduledDays: integer('scheduled_days').notNull().default(0),
  learningSteps: integer('learning_steps').notNull().default(0),
  reps: integer('reps').notNull().default(0),
  lapses: integer('lapses').notNull().default(0),
  state: smallint('state').notNull().default(0),
  lastReview: ts('last_review'),
  ...stamps(),
}, (t) => [unique().on(t.userId, t.itemType, t.itemId)]);

export const srsReviews = pgTable('srs_reviews', {
  id: uuid('id').primaryKey().defaultRandom(),
  cardId: uuid('card_id').notNull().references(() => srsCards.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  rating: smallint('rating').notNull(),
  stateBefore: smallint('state_before').notNull(),
  reviewedAt: ts('reviewed_at').notNull().defaultNow(),
  clientReviewId: uuid('client_review_id').notNull(),
}, (t) => [unique().on(t.userId, t.clientReviewId)]);
