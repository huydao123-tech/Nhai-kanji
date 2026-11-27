-- Ngữ pháp từ OpenJLPT (CC BY-SA 4.0): nghĩa / cấu trúc / ghi chú tiếng Anh; tiếng Việt soạn ở admin.
alter table grammar_points alter column meaning_vi set default '';
alter table grammar_points add column if not exists romaji text not null default '';
alter table grammar_points add column if not exists meaning_en text not null default '';
alter table grammar_points add column if not exists formation text not null default '';
alter table grammar_points add column if not exists notes_en text not null default '';
alter table grammar_points add column if not exists tags text[] not null default '{}';
alter table grammar_points add column if not exists search_text text not null default '';
create index if not exists grammar_points_search_trgm on grammar_points using gin (search_text gin_trgm_ops);

alter table grammar_examples alter column vi set default '';
alter table grammar_examples add column if not exists en text not null default '';
alter table grammar_examples add column if not exists furigana text not null default '';

-- Bài tập sinh từ câu ví dụ: 'cloze' (chọn mẫu điền chỗ trống) bên cạnh các dạng có sẵn.
alter table grammar_exercises drop constraint if exists grammar_exercises_kind_check;
alter table grammar_exercises add constraint grammar_exercises_kind_check check (kind in ('vi_ja','ja_vi','arrange','cloze'));
alter table grammar_exercises add column if not exists choices text[] not null default '{}';
