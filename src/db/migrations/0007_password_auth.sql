-- Đăng nhập bằng email + mật khẩu (thay Google / Auth.js). Mật khẩu lưu dạng băm scrypt, không lưu bản gốc.
alter table users add column if not exists password_hash text;
-- Phiên cũ của Auth.js lưu token thô; phiên mới lưu SHA-256 của token. Xoá phiên cũ (mọi người đăng nhập lại).
delete from sessions;
