-- Bộ từ riêng tư (vocab_sets.published = false) nhập từ tài liệu của chủ site: chỉ admin xem.
-- Từ tạo ra chỉ cho bộ riêng tư: không hiện ở chỗ công khai (trang kanji, tìm kiếm).
alter table words add column if not exists private boolean not null default false;
-- Nghĩa / Hán Việt theo tài liệu riêng cho từ dùng chung với bộ công khai: lưu ở mức bài, không ghi đè words.
alter table lesson_words add column if not exists meaning_vi text not null default '';
alter table lesson_words add column if not exists han_viet text not null default '';
