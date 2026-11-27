# Design system: cách đo và quyết định

Nguồn: 2 video quay màn hình 1920×1020 (Brave, zoom 100%) trong `replica/screens/` và 2 ảnh chụp. Màu lấy bằng ffmpeg: cắt vùng 3×3 px tại vị trí đã biết rồi lấy trung bình; chữ lấy pixel tối nhất trong vùng chữ lớn. Video nén H.264 nên sai số khoảng ±6 mỗi kênh; giá trị được làm tròn về bảng Tailwind gần nhất khi khớp.

## Màu đo được → token

| vai trò | đo | token | ghi chú |
| --- | --- | --- | --- |
| nền trang | #d6e8f6 | `bg` #d7e8f6 + lưới `bg-grid` 24px | |
| header, sidebar, card | #ffffff | `surface`, `sidebar` | |
| mục sidebar đang chọn | #e8eaec | `sidebar-active` #e8ebef | |
| ô kanji N5 / N4 | #d4f3eb / #d7e8fc | `cell-n5` #d1fae5 / `cell-n4` #dbeafe | N3/N2/N1 chưa thấy: suy theo màu cấp |
| tab cấp đang chọn | #c2e9e7 | dùng `cell-n5` + viền `success` | |
| thẻ học navy | #2e3754 | `practice` #2d3654 | |
| card ngữ pháp navy | #2b2f3e | dùng chung `practice` | |
| nút xanh (Phân tích) | #3b84ff | `accent` #1d4ed8 | **đậm hơn** để đạt AA |
| điều hướng câu đang chọn | #1b58f3 | `accent` | |
| nút cam (Bắt đầu, Nhắn tin) | #f05f05 / #f59509 | `cta` #c2410c | **đậm hơn**: chữ trắng trên #f05f05 chỉ ~3:1 |
| dải thẻ Tango, Học ngay | #0d9dfa | `band-1` #0369a1 | **đậm hơn**: chữ trắng trên #0d9dfa 2.8:1 |
| banner cảnh báo, gợi ý nhớ | #fefcea / #fffce6 | `warning-bg` #fefce8 | |
| JLPT N1…N5 | #d3000e #f16006 #eab709 #11e552 #347ffa | `level-n1…n5` | N4 đậm hơn (#15803d), N3 dùng chữ tối |
| thanh tiến độ | #0fd049 | `success` | |
| chữ tiêu đề | ≈#0d2537 | `text` #0f172a | |

Kết quả WCAG: `node replica/design/contrast.mjs replica/design/tokens.json` → 51 cặp, 0 trượt AA. Bản tối `tokens.dark.json` → 51 cặp, 0 trượt AA. Bốn chỗ bản gốc trượt AA đã sửa trong token (đậm hơn một bậc, giữ nguyên sắc).

## Chữ

- Font: **Inter** (OFL, có tiếng Việt) cho giao diện, **Noto Sans JP** (OFL) cho tiếng Nhật, **Noto Serif JP** cho glyph minh hoạ khi cần. Font gốc không xác định được (trang chặn công cụ tự động); logo chữ viết tay của bản gốc **không dùng**.
- Thang cỡ (px): 10 nhãn sidebar · 12 · 14 thân · 16 · 20 · 28 tiêu đề trang · 36 tiêu đề lớn · 48 số cấp trên thẻ · 64 glyph thẻ học. Đậm: 400 thân, 600 nhãn/nút, 700 tiêu đề, 800 số cấp.

## Khoảng cách, bo góc, bố cục

- Lưới 4px: 4 8 12 16 20 24 32 40 48 64. Card padding 16–24, gap giữa card 12–16, giữa section 32–48.
- Bo góc: 6 (ô nhỏ), 8 (nút, input, ô kanji), 12 (card), 16 (thẻ học lớn), pill.
- Header 52px. Sidebar 104px. Nội dung tối đa 1296px giữa trang. Trang bài học: cột chính 1114 + mục lục 312. Chi tiết kanji: cột trái 284 + giữa + phải (≈ 1:3:3). Màn làm bài: cột điều hướng 250.
- Breakpoint Tailwind mặc định; dưới 768px sidebar thành thanh tab dưới, mục lục thành Sheet.

## Tài sản: không dùng của bản gốc

- Icon: **Lucide** (ISC). Không vẽ lại icon gốc.
- Logo, linh vật (con chim/người tròn đội băng đô), tranh minh hoạ từ vựng: **không dùng**. Dùng chỗ trống trung tính khi dựng; tự vẽ hoặc đặt vẽ sau. Ảnh minh hoạ từ vựng có thể để trống cột ảnh lúc đầu.
- Chữ trên giao diện (nhãn, câu chào, trạng thái trống) viết mới.

## Thương hiệu

Bảng màu này mô phỏng bản gốc (xanh nhạt + navy + cam). Nếu bạn là chủ thương hiệu Nhai Kanji thì giữ được. Nếu không, chạy bước brand (đổi tên, logo, `accent`, `cta`, `practice`, `bg`) trước khi đưa lên mạng: tên vai trò giữ nguyên, chỉ đổi giá trị trong `tokens*.json` rồi chạy lại `build-css.mjs` và `contrast.mjs`.

## Chưa đo

Chế độ tối (đề xuất, chưa có ảnh), màu ô N3/N2/N1, trạng thái hover/active (video ít hover), animation lật thẻ, giao diện mobile.

## File

- `tokens.json`, `tokens.dark.json`: nguồn sự thật.
- `build-css.mjs` → `tokens.css`: biến CSS sáng/tối + `@theme inline` cho Tailwind v4 (`bg-surface`, `text-text-muted`, `bg-level-n5`…).
- `contrast.mjs`: kiểm tra WCAG (bản Node của `contrast.py`).
- `components.md`: spec component.
- Bước 4 của skill (dựng primitives trên route `/design`) làm ở đầu M0 khi đã có project Next.js.
