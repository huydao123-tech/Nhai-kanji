-- Schema cho bản dựng lại Nhai Kanji. Postgres 15+ (Supabase).
-- Truy cập: chỉ server Next.js kết nối (Drizzle, connection string phía server).
-- RLS bật trên mọi bảng, không có policy => anon/public key không đọc/ghi được gì.
-- Phân quyền nằm ở data layer: mọi query bảng người dùng đều lọc theo user_id của session.

create extension if not exists pg_trgm;

-- ============================================================
-- NỘI DUNG (đọc công khai, chỉ admin ghi)
-- ============================================================

create table radicals (
  id uuid primary key default gen_random_uuid(),
  number smallint not null unique check (number between 1 and 214),
  glyph text not null,
  variants text[] not null default '{}',
  han_viet text not null,
  meaning_vi text not null,
  strokes smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table kanji (
  id uuid primary key default gen_random_uuid(),
  char text not null unique,
  han_viet text[] not null default '{}',
  meaning_vi text not null default '',
  meaning_en text not null default '',
  on_readings text[] not null default '{}',
  kun_readings text[] not null default '{}',
  strokes smallint not null,
  jlpt_level smallint check (jlpt_level between 1 and 5),
  level_order integer,
  radical_id uuid references radicals(id) on delete set null,
  mnemonic_vi text not null default '',
  reading_rule_vi text not null default '',
  kanjivg_svg text,
  published boolean not null default false,
  -- Hán Việt + nghĩa, chữ thường, bỏ dấu; app ghi khi lưu (array_to_string không IMMUTABLE nên không index trực tiếp được).
  search_text text not null default '',
  source jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (jlpt_level, level_order)
);
create index kanji_level_idx on kanji (jlpt_level, level_order);
create index kanji_radical_idx on kanji (radical_id);
create index kanji_search_trgm on kanji using gin (search_text gin_trgm_ops);

-- Chiết tự: một chữ gồm các thành phần; thành phần có thể là kanji khác (đệ quy thành sơ đồ).
create table kanji_components (
  id uuid primary key default gen_random_uuid(),
  kanji_id uuid not null references kanji(id) on delete cascade,
  part_text text not null,
  part_kanji_id uuid references kanji(id) on delete set null,
  part_radical_id uuid references radicals(id) on delete set null,
  role text not null default 'part' check (role in ('meaning','sound','part')),
  note_vi text not null default '',
  ord smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kanji_id, ord)
);
create index kanji_components_part_idx on kanji_components (part_kanji_id);

create table words (
  id uuid primary key default gen_random_uuid(),
  headword text not null,
  reading text not null,
  pitch_accent smallint[] not null default '{}',
  pos text[] not null default '{}',
  han_viet text not null default '',
  meaning_vi text not null default '',
  meaning_en text not null default '',
  image_key text,
  audio_key text,
  jmdict_id integer,
  jlpt_level smallint check (jlpt_level between 1 and 5),
  published boolean not null default false,
  source jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (headword, reading)
);
create index words_jmdict_idx on words (jmdict_id);
create index words_headword_trgm on words using gin (headword gin_trgm_ops);
create index words_reading_trgm on words using gin (reading gin_trgm_ops);

create table word_examples (
  id uuid primary key default gen_random_uuid(),
  word_id uuid not null references words(id) on delete cascade,
  jp text not null,
  vi text not null default '',
  audio_key text,
  image_key text,
  ord smallint not null default 0,
  source jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index word_examples_word_idx on word_examples (word_id, ord);

-- Từ vựng chứa chữ kanji (cột phải trang chi tiết). Tính lại khi import.
create table kanji_words (
  kanji_id uuid not null references kanji(id) on delete cascade,
  word_id uuid not null references words(id) on delete cascade,
  ord smallint not null default 0,
  primary key (kanji_id, word_id)
);
create index kanji_words_word_idx on kanji_words (word_id);

create table vocab_sets (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  jlpt_level smallint not null check (jlpt_level between 1 and 5),
  kind text not null check (kind in ('course','extra')),
  description text not null default '',
  has_audio_focus boolean not null default false,
  ord smallint not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table vocab_chapters (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references vocab_sets(id) on delete cascade,
  title_jp text not null default '',
  title_vi text not null,
  ord smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (set_id, ord)
);

create table vocab_lessons (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references vocab_sets(id) on delete cascade,
  chapter_id uuid references vocab_chapters(id) on delete set null,
  slug text not null,
  title text not null,
  subtitle text not null default '',
  ord smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (set_id, slug),
  unique (set_id, ord)
);
create index vocab_lessons_chapter_idx on vocab_lessons (chapter_id);

create table lesson_words (
  lesson_id uuid not null references vocab_lessons(id) on delete cascade,
  word_id uuid not null references words(id) on delete restrict,
  ord smallint not null,
  primary key (lesson_id, word_id)
);
create index lesson_words_word_idx on lesson_words (word_id);

create table grammar_books (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  jlpt_level smallint not null check (jlpt_level between 1 and 5),
  description text not null default '',
  ord smallint not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table grammar_lessons (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references grammar_books(id) on delete cascade,
  slug text not null,
  part smallint not null default 1,
  ord smallint not null,
  title text not null,
  topic_vi text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (book_id, slug),
  unique (book_id, ord)
);

create table grammar_points (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references grammar_lessons(id) on delete cascade,
  slug text not null,
  pattern text not null,
  meaning_vi text not null,
  -- [{"kind":"N"},{"kind":"V","form":"TTT"},{"kind":"text","value":"くらい"}]
  structure jsonb not null default '[]',
  explanation_vi text not null default '',
  usage_vi text[] not null default '{}',
  notes_vi text[] not null default '{}',
  ord smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lesson_id, slug)
);
create index grammar_points_pattern_trgm on grammar_points using gin (pattern gin_trgm_ops);

create table grammar_examples (
  id uuid primary key default gen_random_uuid(),
  point_id uuid not null references grammar_points(id) on delete cascade,
  jp text not null,
  vi text not null,
  audio_key text,
  ord smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index grammar_examples_point_idx on grammar_examples (point_id, ord);

create table grammar_related (
  point_id uuid not null references grammar_points(id) on delete cascade,
  related_id uuid not null references grammar_points(id) on delete cascade,
  primary key (point_id, related_id),
  check (point_id <> related_id)
);

create table grammar_exercises (
  id uuid primary key default gen_random_uuid(),
  point_id uuid not null references grammar_points(id) on delete cascade,
  kind text not null check (kind in ('vi_ja','ja_vi','arrange')),
  prompt text not null,
  answer text not null,
  hint text not null default '',
  tokens text[] not null default '{}',
  ord smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index grammar_exercises_point_idx on grammar_exercises (point_id, kind, ord);

create table jlpt_tests (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  jlpt_level smallint not null check (jlpt_level between 1 and 5),
  kind text not null default 'jlpt' check (kind in ('jlpt','bjt')),
  title text not null,
  is_free boolean not null default false,
  ord smallint not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kind, jlpt_level, slug)
);

create table test_parts (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references jlpt_tests(id) on delete cascade,
  kind text not null check (kind in ('vocab','grammar_reading','listening')),
  duration_min smallint not null check (duration_min > 0),
  ord smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (test_id, ord)
);

create table test_mondai (
  id uuid primary key default gen_random_uuid(),
  part_id uuid not null references test_parts(id) on delete cascade,
  label text not null,
  kind_label text not null default '',
  instruction text not null,
  passage text,
  audio_key text,
  ord smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (part_id, ord)
);

create table test_questions (
  id uuid primary key default gen_random_uuid(),
  mondai_id uuid not null references test_mondai(id) on delete cascade,
  stem text not null,
  choices text[] not null check (array_length(choices, 1) between 2 and 4),
  correct smallint not null check (correct between 1 and 4),
  explanation_vi text not null default '',
  transcript text,
  audio_key text,
  ord smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (mondai_id, ord)
);

-- ============================================================
-- NGƯỜI DÙNG (Auth.js Drizzle adapter + phần riêng)
-- ============================================================

create table users (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text unique,
  email_verified timestamptz,
  image text,
  role text not null default 'user' check (role in ('user','admin')),
  locale text not null default 'vi' check (locale in ('vi','en','th','id','ko','fil','ne','my')),
  plan text not null default 'free' check (plan in ('free','premium','lifetime')),
  plan_expires_at timestamptz,
  credits integer not null default 0 check (credits >= 0),
  timezone text not null default 'Asia/Ho_Chi_Minh',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table accounts (
  user_id uuid not null references users(id) on delete cascade,
  type text not null,
  provider text not null,
  provider_account_id text not null,
  refresh_token text,
  access_token text,
  expires_at integer,
  token_type text,
  scope text,
  id_token text,
  session_state text,
  primary key (provider, provider_account_id)
);
create index accounts_user_idx on accounts (user_id);

create table sessions (
  session_token text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires timestamptz not null
);
create index sessions_user_idx on sessions (user_id);

-- Thẻ SRS (FSRS) cho kanji / từ / mẫu ngữ pháp.
create table srs_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  item_type text not null check (item_type in ('kanji','word','grammar')),
  item_id uuid not null,
  due timestamptz not null default now(),
  stability double precision not null default 0,
  difficulty double precision not null default 0,
  elapsed_days integer not null default 0,
  scheduled_days integer not null default 0,
  reps integer not null default 0,
  lapses integer not null default 0,
  state smallint not null default 0 check (state between 0 and 3),
  last_review timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);
create index srs_cards_due_idx on srs_cards (user_id, item_type, due);

create table srs_reviews (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references srs_cards(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 4),
  state_before smallint not null,
  reviewed_at timestamptz not null default now(),
  client_review_id uuid not null,
  unique (user_id, client_review_id)
);
create index srs_reviews_user_time_idx on srs_reviews (user_id, reviewed_at);

-- Sao / widget / tiến độ đã xem dùng chung một dạng (user, loại, item).
create table user_marks (
  user_id uuid not null references users(id) on delete cascade,
  kind text not null check (kind in ('bookmark','widget','seen','learned')),
  item_type text not null check (item_type in ('kanji','word','grammar','lesson')),
  item_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, kind, item_type, item_id)
);
create index user_marks_item_idx on user_marks (user_id, item_type, kind);

create table notebooks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  kind text not null check (kind in ('vocab','grammar')),
  title text not null check (length(title) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index notebooks_user_idx on notebooks (user_id, kind);

create table notebook_items (
  id uuid primary key default gen_random_uuid(),
  notebook_id uuid not null references notebooks(id) on delete cascade,
  item_id uuid,
  -- mục tự nhập: {"headword":"学生","reading":"がくせい","meaning":"học sinh"}
  custom jsonb,
  ord integer not null,
  created_at timestamptz not null default now(),
  check ((item_id is null) <> (custom is null))
);
create index notebook_items_nb_idx on notebook_items (notebook_id, ord);

create table user_roadmaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  title text not null,
  per_day smallint not null default 10 check (per_day between 1 and 50),
  kanji_ids uuid[] not null,
  start_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index user_roadmaps_user_idx on user_roadmaps (user_id);

create table test_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  part_id uuid not null references test_parts(id) on delete cascade,
  started_at timestamptz not null default now(),
  deadline_at timestamptz not null,
  submitted_at timestamptz,
  answers jsonb not null default '{}',
  flagged uuid[] not null default '{}',
  score smallint,
  total smallint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index test_attempts_user_idx on test_attempts (user_id, part_id, started_at desc);
-- Mỗi người chỉ có một lượt đang làm cho một phần thi.
create unique index test_attempts_open_uq on test_attempts (user_id, part_id) where submitted_at is null;

-- XP và streak: một dòng mỗi ngày (theo múi giờ của user), bảng xếp hạng cộng theo tuần/tháng.
create table daily_activity (
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  xp integer not null default 0 check (xp >= 0),
  primary key (user_id, day)
);
create index daily_activity_day_idx on daily_activity (day, xp desc);

create table credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  delta integer not null check (delta <> 0),
  reason text not null check (reason in ('signup','purchase','plan_grant','ai_grade','ai_format','ai_sentence','ai_reading','refund','admin')),
  ref text,
  created_at timestamptz not null default now()
);
create index credit_ledger_user_idx on credit_ledger (user_id, created_at desc);

create table orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete restrict,
  product text not null check (product in ('premium_month','premium_year','lifetime','credits_pack')),
  amount_vnd bigint not null check (amount_vnd > 0),
  currency text not null default 'VND',
  status text not null default 'pending' check (status in ('pending','paid','cancelled','refunded')),
  provider text not null default 'payos',
  provider_order_code bigint not null unique,
  paid_at timestamptz,
  raw jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_user_idx on orders (user_id, created_at desc);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  title text not null,
  body text not null default '',
  link text,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications (user_id, created_at desc);

create table notification_reads (
  user_id uuid not null references users(id) on delete cascade,
  notification_id uuid not null references notifications(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, notification_id)
);

create table feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  kind text not null check (kind in ('content_error','idea','support')),
  item_type text,
  item_id uuid,
  page text,
  message text not null check (length(message) between 1 and 4000),
  status text not null default 'open' check (status in ('open','done','wontfix')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index feedback_status_idx on feedback (status, created_at desc);

-- Bật RLS, không tạo policy: chỉ kết nối server (bỏ qua RLS) mới truy cập được.
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
