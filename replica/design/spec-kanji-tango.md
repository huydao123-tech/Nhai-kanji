# Đặc tả đo từ ảnh chụp: trang kanji và trang từ vựng

Nguồn: 4 ảnh người dùng gửi 2026-11-23. Màn hình 1536 px CSS, DPI 125%.
Cỡ chữ suy ra bằng cách so bề rộng chữ với `system-ui`: ảnh kanji zoom 90% (1 px CSS = 1,125 px ảnh), ảnh từ vựng zoom 67% (1 px CSS = 0,8333 px ảnh). Mọi số dưới đây là px CSS.

Không dựng lại: logo, linh vật, ảnh minh hoạ thẻ, mục lục, nút "Nhắn tin", "Nâng cấp / Trọn đời", chữ quảng cáo và gợi ý nhớ của trang gốc.

## Khung chung
- Header 48 (kể cả viền dưới 2 `#99a1af`); avatar 44 nền cam, vòng vàng `#fdc700`; ngọn lửa xám + số.
- Sidebar 96, viền phải 2 `#99a1af`; mục 78×65, icon 20, chữ 10; mục đang chọn nền `#e8ebed`. Cài đặt ghim đáy. Mục cá nhân gom vào menu con "Cá nhân hoá".
- Nền `#d4e8f7`, lưới sáng hơn `#e0eef9`, ô 20.

## Kanji `/[kanji]`: không sidebar, nền trắng
- Trái 60% / phải 40%, viền `#e5e7eb`. Khối trên cao 329: cột trái 25% (tìm + vẽ), phải 75%. Khối dưới: sơ đồ chiết tự.
- Tìm kiếm: nút 40 cao, chữ 14 semibold, icon mũi tên hai chiều. Khung vẽ vuông 220, viền `#d1d5dc`, bo 10, hai đường đứt.
- Thẻ nét: vuông 219, viền `#e5e7eb`, cách trên 71; nét đen; số nét xám 14; nút tròn 36 `#0095ff` góc phải dưới.
- Tiêu đề 36, chữ thường, "字 - HÁN VIỆT"; nút sao 41×36 viền; dòng chữ 14, giãn 24: nhãn đen, giá trị `#0095ff` đậm; "→ Quy tắc chuyển âm" `#ff6900` đậm; gợi ý nhớ xanh, chữ trong ngoặc cam đậm.
- Sơ đồ: 3 nút 40×40 góc phải trên (đổi chiều, đặt lại, toàn màn hình), cách nhau 4.
- Cột phải lề 32: tiêu đề cam 16 đậm, nút vàng `#fdc700` viền `#f0b100` cao 31. Dòng cao 36 bo 10, dòng lẻ nền `#f3f4f6`, chữ 16: icon tay · từ (chữ đang xem xanh đậm) · (cách đọc có trọng âm, phần âm của chữ xanh đậm) - HÁN VIỆT - nghĩa · loa.
- Viên chuyển chữ 113×42 góc phải dưới.

## `/tango`: cột 1152
- H1 36 đậm, hai dòng 16 (gạch chân vàng), ô tìm cao 45 bo 10.
- Mỗi cấp: vạch 5 + "N5" 24 đậm + "Trình độ…" 14. Hai thẻ 568×210, cách 16.
  - Giáo trình: nền nhạt, viền 1, tên 14, "N5" 48 đậm, dải màu 67 (số từ 18, mô tả 14).
  - Extra: viền dày 24, ruột nền 10% màu.
  - Màu: N5 `#0095ff`, N4 `#0077cc`, N3 `#005999`, N2 / N1 đậm dần.

## `/tango/[set]/[lesson]`: cột 992
- "← Quay lại" 14 xanh, tiêu đề 24 đậm; phải: Furigana, Góp ý sửa lỗi, Tạo file luyện viết.
- Thẻ: khung 406 `#2e3856`, chữ 48; sao + cài đặt góc phải; mũi tên tròn 40 hai bên; dải phím tắt 36 `#3b4468`; thanh điều khiển 72 `#1a1f36`; vạch tiến độ 4 `#364153`.
- Cảnh báo `#fffbeb` chữ `#bb4d00` 14. Sáu thẻ chế độ 155×59 cách 12, đang chọn viền `#2b7fff` nền `#eff6ff` có ghim.
- "Thuật ngữ trong bài này (n)" 21 semibold; nút widget trắng, nút ôn tập vàng.
- Thẻ từ `#2a2f4a`, cách 12, lề 20: cột trái (số 12, chữ 24, nhãn 11), vạch dọc, cách đọc 16 + gạch trọng âm cam, Hán Việt 16 xám, nghĩa 16; kẻ ngang `#363e54`; câu ví dụ 16 + dịch 14; loa và menu "…".
