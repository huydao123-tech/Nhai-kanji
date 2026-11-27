-- Tìm từ vựng: chữ, kana, romaji, Hán Việt, nghĩa (chữ thường, bỏ dấu); app ghi khi import / lưu.
alter table words add column if not exists search_text text not null default '';
create index if not exists words_search_trgm on words using gin (search_text gin_trgm_ops);
create index if not exists words_level_idx on words (jlpt_level);

-- Câu ví dụ: bản dịch tiếng Anh (Tatoeba), furigana dạng {漢字|かな}, id câu trên Tatoeba để ghi nguồn.
alter table word_examples add column if not exists en text not null default '';
alter table word_examples add column if not exists furigana text not null default '';
alter table word_examples add column if not exists tatoeba_id integer;
