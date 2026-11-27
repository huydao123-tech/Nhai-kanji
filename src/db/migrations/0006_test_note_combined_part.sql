-- Ghi chú nguồn của đề (vd. "Đề do AI soạn – có thể có lỗi"), hiện trên trang đề.
alter table jlpt_tests add column if not exists note text not null default '';

-- N2/N1: một phần gộp 言語知識（文字・語彙・文法）・読解.
alter table test_parts drop constraint if exists test_parts_kind_check;
alter table test_parts add constraint test_parts_kind_check check (kind in ('vocab', 'grammar_reading', 'language_reading', 'listening'));
