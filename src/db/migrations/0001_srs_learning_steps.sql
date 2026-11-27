-- ts-fsrs >= 5 lưu bước học hiện tại của thẻ (learning_steps).
alter table srs_cards add column if not exists learning_steps integer not null default 0;
