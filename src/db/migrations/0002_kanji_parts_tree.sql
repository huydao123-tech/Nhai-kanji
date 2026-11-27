-- Cây cấu tạo chữ từ KanjiVG (CC BY-SA 3.0), dùng cho sơ đồ chiết tự.
-- Dạng: {"e": "会", "c": [{"e": "人", "r": "meaning"}, {"e": "云", "c": [...]}]}; r = "sound" | "meaning".
alter table kanji add column if not exists parts_tree jsonb;
