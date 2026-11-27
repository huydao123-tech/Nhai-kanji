# Recon: nhaikanji.com

Ngày quét: 2026-11-22. Trạng thái: **một phần**. Chỉ quét được trang chủ và menu; mọi trang con tự chuyển hướng sang thocodehoctiengnhat.com khi mở bằng trình duyệt tự động, nên chưa xem được nội dung bên trong.

## Tech stack quan sát được
- Next.js App Router (route group `(main)`, có `loading.tsx` cho từng trang), React Server Components (`?_rsc=`)
- Tailwind + shadcn/ui (`bg-background text-foreground`, Radix popper), theme sáng/tối (`theme-color` #ffffff / #09090b)
- Google Identity Services (đăng nhập Google), Cloudflare (bot challenge, Insights)
- PWA meta (`apple-mobile-web-app-*`), OG/Twitter card, `share.png`
- App mobile cùng hệ: iOS `id6817405182`, Android `com.thocode.nihongo_app`

## Khung chung (mọi trang)
- **Sidebar trái** (icon + nhãn): Nhai Kanji · Nhai Tango ▸ · Nhai Bunpo ▸ · NhaiJLPT · NhaiBJT ▸ · Cá nhân hoá ▸ · Trọn đời (badge) · Trọng âm · Xếp hạng · Cộng đồng ▸ · Nâng cấp · Cài đặt ▸
- **Header**: logo, chuỗi ngày học (streak, icon lửa), chuông thông báo có badge, avatar/menu người dùng, nút Đăng nhập khi chưa login
- **Nút nổi**: linh vật + "Nhắn tin" (chat hỗ trợ)
- **Dialog chọn ngôn ngữ** lần đầu: Tiếng Việt, English, ไทย, Indonesia, 한국어, Filipino, नेपाली, မြန်မာ (8 ngôn ngữ)
- **Banner cài app** (App Store / Google Play)
- **Footer**: thông tin doanh nghiệp, 10 trang chính sách, Bảng giá, Hỗ trợ, Góp ý, Fanpage, link tải app

## Bản đồ route
| Nhóm | Route | Ghi chú |
|---|---|---|
| Kanji | `/` | Tìm kiếm (combobox: kanji / âm Hán Việt, gợi ý hiện kana · ÂM HÁN VIỆT · nghĩa), vẽ Kanji (canvas nhận dạng), 3 thẻ thống kê, tab trình độ N5–N1 + 214 Bộ thủ, hành động Flashcard / Luyện viết / Tạo file, lưới kanji "bấm để xem" |
| Kanji | `/[kanji]` | Chi tiết chữ (chiết tự, sơ đồ). **Chưa xem được** |
| Tango | `/tango`, `/alphabet` | Giáo trình từ vựng; bảng chữ cái |
| Bunpo | `/bunpo`, `/bunpo/sentence`, `/bunpo/conjugation`, `/bunpo/particles` | Giáo trình ngữ pháp; phân tích câu; chia thể; trợ từ |
| JLPT | `/jlpt-test`, `/jlpt-roadmap`, `/dokkai`, `/shadowing` | Đề mô phỏng JLPT; lộ trình; đọc hiểu; shadowing |
| BJT | `/tango/bjt-vocab`, `/bunpo/bjt-bunpo`, `/bjt/listening`, `/jlpt-test/bjt` | Từ vựng, ngữ pháp, nghe hiểu, luyện đề BJT |
| Cá nhân hoá | `/roadmap`, `/anki`, `/active-learning`, `/my-grammar`, `/widget`, `/create-file` | Lộ trình Kanji; ôn tập SRS; sổ tay từ vựng; sổ tay ngữ pháp; widget; tạo file PDF |
| Khác | `/accent`, `/leaderboard`, `/nang-cap` | Trọng âm; xếp hạng; bảng giá/nâng cấp |
| Chính sách | `/about`, `/terms`, `/privacy`, `/payment-policy`, `/pricing-policy`, `/service-policy`, `/service-conditions`, `/complaint-policy`, `/online-support`, `/delete-account` | Trang tĩnh |
| Cộng đồng | link ngoài | Fanpage, nhaitopik.com, nhaihsk.com, nhaitoeic.com |

## Màn hình đã thấy qua video (2026-11-22, 2 phút 15 giây, Brave, đã đăng nhập)
Ảnh chính: `replica/screens/frames/key/kNN_*.jpg`. Ghi cấu trúc, không ghi nội dung.

Quy ước chung:
- Nền xanh nhạt có lưới ô vuông mờ, card trắng bo góc; khối học tập (flashcard, quiz) nền navy đậm; nút hành động chính màu cam; nút "Nhắn tin" cam nổi góc phải dưới; linh vật AI nổi phía trên nút đó.
- Sidebar dọc hẹp chỉ có icon + nhãn nhỏ; mục đang chọn có nền xám bo góc; "Trọn đời" và "Nâng cấp" màu vàng/cam.
- Mỗi route có skeleton loading riêng, khớp bố cục trang (`loading.tsx`).
- Furigana bật/tắt bằng nút "漢 Furigana" ở góc trên các trang học.

### Kanji: `/` (k00, k04)
Hai cột. Trái: banner cài app; combobox tìm kiếm; canvas "Hoặc vẽ Kanji" (lưới 2×2 mờ); sơ đồ "Nhai" → 3 thẻ thống kê. Phải: "Khám phá Kanji theo trình độ" với tab N5 · N4 · N3 · N2 · N1 · 214 Bộ thủ; card "Kanji N5" có nút Flashcard, Luyện viết, Tạo file; lưới 11 cột ô kanji vuông (màu theo cấp: N5 xanh lá, N4 xanh dương), cuộn trong card.
- `/[kanji]` (ảnh chụp người dùng gửi, `/毛`): **không có sidebar app**, header có nút ← quay lại. Ba vùng:
  - Cột trái hẹp: combobox "Tìm kiếm…" + canvas vẽ kanji.
  - Giữa trên: card ảnh chữ với **thứ tự nét đánh số** (SVG nét), nút tròn xanh (luyện viết) góc card; bên phải là tiêu đề "字 - ÂM HÁN VIỆT" + nút sao; link cam "→ Quy tắc chuyển âm"; danh sách thuộc tính: Ý nghĩa, Trình độ JLPT, Số nét, Âm Kun, Âm On, Gợi ý cách nhớ (các chữ thành phần là link màu).
  - Giữa dưới: vùng lớn trống có toolbar 3 nút (↑, mở ngoài, toàn màn hình), nhiều khả năng là **canvas sơ đồ chiết tự** (tải sau).
  - Cột phải: "Từ vựng trong (Mina, Tango)" + nút vàng "Thêm tất cả vào ôn tập"; mỗi dòng: icon tay, từ (chữ kanji tô màu), cách đọc có trọng âm, Hán Việt, nghĩa, loa; dòng chẵn nền xám.
  - Góc phải dưới: pill điều hướng "‹ 字 ›" sang chữ trước/sau.

### Tango: `/tango` (k07, k20)
Hero "Học Bản Chất – Không Học Vẹt" + minh hoạ; ô tìm từ vựng; nhóm theo N5→N1, mỗi cấp 2 card: "Nhai Từ Vựng Nx" (giáo trình, có số từ, mô tả) và "Nhai Từ Vựng Nx Extra" (viền đậm, cho kỳ thi). N3/N2 có icon tai nghe ("luyện qua nghe").
- Bộ: `/tango/mina-n5`, `/tango/tango-n3` (skeleton: lưới 2 cột danh sách bài).
- Bài: `/tango/{bo}/{bai}` (k10, k11, k23, k27). Bố cục 2 cột:
  - Trái: "← Quay lại", tiêu đề bài (+ phụ đề chủ đề), nút Furigana, "Góp ý sửa lỗi", "Tạo file luyện viết".
  - **Flashcard** navy: ảnh minh hoạ, chữ lớn, icon loa, sao (đánh dấu), cài đặt; mũi tên trước/sau; thanh phím tắt (Space lật · Z biết · X chưa biết · C thêm deck · R nghe audio); thanh điều khiển: toggle "Từ đơn / Ví dụ", nút ✗ đỏ, "n / N", nút ✓ xanh, "⇄ JP→VI", lặp lại, tự chạy, trộn, toàn màn hình.
  - Banner vàng nhạt cảnh báo bộ gõ.
  - "Chọn chế độ học": 6 thẻ: Flashcard · Trắc nghiệm · Nhồi nhét · Dịch câu · Nghe đuổi · Trò chơi (`?mode=quiz|nhoinhet|dokkai|listening|…`).
  - "Thuật ngữ trong bài này (N)" + nút "Thêm cả bài vào widget", "Thêm cả bài vào ôn tập" (vàng). Mỗi từ là card navy: số thứ tự, chữ lớn, tag từ loại; cách đọc (đánh dấu trọng âm bằng gạch cam), âm Hán Việt in hoa, nghĩa; loa + menu "…"; câu ví dụ có ảnh minh hoạ, câu JP, câu VI mờ, loa.
  - Phải: "Mục lục" tên bộ + badge tiến độ "0/25"; lưới 2 cột ô bài (tên bài, số từ), bài đang học viền xanh. Bộ Extra: mục lục gom theo chương có thể mở/đóng.
- Chế độ **Trắc nghiệm** (k13): chữ + Hán Việt + nghĩa, 4 lựa chọn cách đọc đánh số 1–4; phím 1–4, Space, R; "Câu này bó tay"; tabs "Cách đọc / Kanji / Nghĩa"; thanh tiến độ dưới.
- Chế độ **Nhồi nhét** (k14): hiện nghĩa, ô trống theo số kana, ô gõ romaji (tự chuyển kana), nút "Gợi ý (0/5)", "Kiểm tra" cam; tabs "Cách đọc / Âm Hán"; "Phóng to".
- Chế độ **Dịch câu** (k16): câu JP có chỗ trống + dịch VI, 4 lựa chọn; "Bỏ qua thì nghe".
- Chế độ **Nghe đuổi** (k18): "Nghe và sắp xếp câu" với tab "Sắp xếp / Gõ lại"; thanh audio dạng sóng, nút phát/lặp; tốc độ 0.5x–2x; ô đáp án trống + các mảnh từ để chọn; phím 1–9, ⌫, R, Space.
- Chưa thấy: Trò chơi.

### Bunpo: `/bunpo` (k28, k29)
Hero "JLPT Mindmap – Càng học càng cuốn"; ô tìm mẫu ngữ pháp; bảng chú thích ký hiệu (N danh từ, V động từ, A tính từ, Aい, Aな, S câu, TTT thể thông thường) dạng chip màu; "Tiến độ tổng 0/822 mẫu · 0%"; nhóm "Nhai Ngữ Pháp" với card N5→N1 (số bài học, số mẫu, mô tả).
- Giáo trình: `/bunpo/{giao-trinh}` (k30): breadcrumb "← Ngữ pháp", badge cấp, tiêu đề + linh vật, số bài, thanh tiến độ, lưới 2 cột bài (第n部 第n課, tên mẫu, chủ đề, số mẫu câu).
- Mẫu ngữ pháp: `/bunpo/{giao-trinh}/{bai}/{mau}` (k33, k34): breadcrumb bài; tiêu đề mẫu lớn + nghĩa; nút Furigana; nút "Làm bài tập" xanh; link "Thêm vào ghi nhớ | lặp lại ngắt quãng"; 4 card navy dạng lưới 2×2: **Cấu trúc** (chip ký hiệu), **Giải nghĩa**, **Phạm vi sử dụng**, **Lưu ý**; "Ví dụ" danh sách card (JP đậm, VI mờ, loa); "Mẫu liên quan (beta)" 3 card; "Mẫu tiếp →".
- Bài tập: `/…/{mau}/exercise` (ảnh chụp người dùng gửi): "← Quay lại mẫu ngữ pháp", breadcrumb (giáo trình · 第n課 – Bài n), tiêu đề mẫu + nghĩa, mô tả số câu mỗi loại; chip "Đã trả lời 0/5 câu dịch"; 3 tab có đếm: **Việt → Nhật**, **Nhật → Việt**, **Sắp xếp ★**; hộp hướng dẫn xanh nhạt. Mỗi câu là card: số câu (ô đen), nhãn "TIẾNG VIỆT", câu đề, "Hiện gợi ý", textarea "BẢN DỊCH CỦA BẠN (日本語)", nút "Kiểm tra" (so đáp án mẫu), "AI đánh giá" kèm badge "3 credit" (chấm bằng Gemini), "Xem đáp án".
- **Phân tích câu** `/bunpo/sentence` (k37): badge Beta + Premium; ô nhập câu + nút "Phân tích"; chip câu mẫu dùng thử miễn phí.
- **Chia thể** `/bunpo/conjugation` (k38–k42): segmented "Cơ bản / Nâng cao / Tự nhập"; lưới 12 thể (từ điển, て, phủ định, quá khứ, khả năng, ý chí, mệnh lệnh, cấm chỉ, điều kiện, bị động, sai khiến, sai khiến bị động), mỗi thể có icon màu; khối navy "Luyện Thể X · 10 câu mỗi lượt" + nút "Bắt đầu"; bảng "Cách chia" theo Nhóm 1/2/3 với ví dụ. Chế độ Tự nhập: textarea nhập động từ thể ます + danh sách động từ hợp lệ + nút "Luyện".

### JLPT: `/jlpt-test` (k43)
Danh sách 5 card N1→N5, mỗi card ô màu cấp + tên + biệt danh; N5 ghi miễn phí.
- `/jlpt-test/n5` (k44): breadcrumb, tiêu đề "Nhai N5", lưới 2 cột đề (skeleton).
- Trang đề `/jlpt-test/n5/{de}` (k47): tiêu đề "NhaiJLPT N5 · Đề n"; chip tổng thời gian / số câu / "Đã làm 0/3 phần"; 3 card phần thi: Từ vựng, Ngữ pháp – Đọc hiểu, Nghe hiểu (thời gian, số câu, trạng thái, nút "Bắt đầu" cam; Nghe hiểu thêm "Nghe chép chính tả"); bảng tổng kết (thời gian, câu, % cao nhất, trạng thái).
- **Màn làm bài** (k45, k46): layout toàn màn không có sidebar app. Header: badge cấp, tên phần, "0/21 câu", đồng hồ đếm ngược đỏ, "Chế độ câu hỏi", "Nộp bài" xanh, "Thoát". Trái: danh sách 問題 (tên mondai + loại + tiến độ), lưới số câu (đã làm / chưa làm / đánh dấu). Giữa: khung đề bài, từng câu có số khung, câu gạch chân, 4 lựa chọn lưới 2×2, cờ đánh dấu. Dialog "Thoát khỏi bài thi?" với "Tiếp tục làm" / "Thoát" đỏ.

### Cá nhân hoá (video 2: `replica/screens/frames2/key/`)
- **Lộ trình Kanji** `/roadmap` (k00, k02): segmented "Lộ trình mặc định / Lộ trình của tôi"; tiêu đề "Lộ trình học Kanji · 10 chữ mỗi ngày · Tổng cộng N ngày"; 4 thẻ số liệu (Đã học x/N ngày, Kanji đã học, Streak ngày liên tiếp, Tiến độ %); 5 tab cấp N5→N1 (số chữ, số ngày); điều hướng "‹ Ngày n [badge cấp] ›"; slider Ngày 1 → Ngày N; card "Kanji ngày n · 10 chữ" + nút "Học ngay" và hàng 10 ô kanji.
- **Học theo ngày** `/learn/{ngay}` (k04–k08): header phụ "‹ Lộ trình", badge cấp + "Ngày n", thanh tiến độ xanh lá "n/10"; nút "Học bằng Flashcard", "Luyện viết", "Tạo file"; băng chuyền 10 ô kanji (ô đã xem xanh, đang chọn viền đậm); card chi tiết: Hán Việt, ảnh thứ tự nét + nút luyện viết, "Xem chi tiết", "+ Thêm vào mục ôn tập"; bên phải: Ý NGHĨA, GỢI Ý CÁCH NHỚ (nền vàng nhạt), "Từ vựng (n từ)" có sao + loa từng dòng. Footer cố định: "Kiểm tra", "Còn n chữ chưa xem".
  - Dialog "Chọn loại Flashcard": **Flashcard Kanji** (kanji + Hán Việt) / **Flashcard Từ vựng** (từ + cách đọc, có số từ). Flashcard mở dạng modal navy giống flashcard Tango (n/N, ✗/✓, JP⇄VI, lặp, chạy, trộn, cài đặt, "Xem chi tiết", sao).
- **Ôn tập SRS** `/anki` (k12): "Thống kê học tập" + mô tả chu kỳ 21 ngày; tab Kanji / Từ vựng / Ngữ pháp (tab chọn nền cam); trạng thái trống "Bắt đầu học tập" + nút "Khám phá Kanji".
- **Sổ tay ngữ pháp** `/my-grammar` (k15, k16): "‹ Trang chủ", tiêu đề + mô tả, nút "+ Tạo sổ tay mới"; dialog tạo (ô tên, Huỷ / Tạo); card sổ tay (icon, tên, số mẫu) với hàng nút Sửa · Đổi tên · Xoá (đỏ).
- **Tạo File luyện viết** `/create-file` (k17–k28): "Chọn mẫu in, xem trước trang A4 thật, tuỳ chỉnh ô, màu, kiểu chữ tô rồi in / lưu PDF". 3 nhóm (thanh tiêu đề xanh), mỗi nhóm 3 mẫu có ảnh xem trước:
  - Luyện kanji: Luyện viết theo thứ tự nét (`/create-file/stroke-order`) · Ô chữ lớn (`/big-char`) · Phiếu luyện viết mẫu gốc
  - Từ vựng: Luyện viết từ vựng (`/vocab`) · Bảng tự kiểm tra từ vựng · Nhìn cách đọc viết kanji
  - Đoạn văn & giấy luyện: Chép đoạn văn · Bài viết có furigana · Giấy ô vuông (genkō)
  - Trang trình chỉnh mẫu: "‹ Thư viện mẫu", tiêu đề, số trang, nút "In / Lưu PDF"; trái: xem trước A4; phải: "Mẫu in cùng loại" (đổi mẫu giữ nội dung), "Kanji / kana cần luyện" (textarea, chọn nhanh N5–N1, Xoá hết, danh sách chữ có thể sửa Hán Việt/nghĩa), "Trang"… Mẫu từ vựng: textarea "mỗi dòng một từ" hoặc dán JSON, nút "Nhập" và "AI Format" (1 credit), danh sách từ đã nhập.

### Hệ thống chung phát hiện thêm
- **AI credit**: các tính năng AI (AI đánh giá, AI Format…) trừ credit hiển thị dạng badge vàng "⚡ n credit". AI chấm bài dùng Gemini.

### Chưa có trong video
BJT, Sổ tay từ vựng, Widget, Lộ trình của tôi, Trọng âm, Xếp hạng, Nâng cấp/bảng giá, Cài đặt, menu avatar, thông báo, nội dung sơ đồ chiết tự, 214 bộ thủ, chế độ Trò chơi, màn kết quả sau khi nộp bài JLPT, kết quả AI đánh giá, ôn tập SRS khi có thẻ.

## Mô hình dữ liệu suy ra (sơ bộ)
- `users` (Google), `user_settings` (ngôn ngữ, theme), `streaks`, `xp_events`, `notifications`, `subscriptions` (Premium, gói Trọn đời)
- `kanji` (chữ, âm On/Kun, âm Hán Việt, nghĩa, cấp JLPT, số nét, bộ thủ), `radicals` (214), `kanji_components` (chiết tự: cây thành phần), `kanji_mnemonics`
- `vocab` (giáo trình/bài, từ, cách đọc, nghĩa, ví dụ), `grammar_points` (cấp, giáo trình Quốc dân / Chuyên sâu / Somatome)
- `tests`, `test_sections`, `questions`, `choices`, `test_attempts` (JLPT + BJT, có audio nghe hiểu)
- `srs_cards`, `srs_reviews` (SM-2/FSRS), `notebook_vocab`, `notebook_grammar`, `roadmap_progress`
- `feedback`, `support_messages`

Bổ sung từ video: `vocab_sets` (bộ, cấp, loại giáo trình/Extra) → `vocab_lessons` (chương, bài) → `vocab_items` (từ loại, cách đọc + vị trí trọng âm, Hán Việt, nghĩa, ảnh, audio, câu ví dụ + ảnh + audio); `grammar_books` → `grammar_lessons` → `grammar_points` (cấu trúc dạng token ký hiệu, giải nghĩa, phạm vi, lưu ý, ví dụ, mẫu liên quan, bài tập); `jlpt_tests` → `test_parts` (thời gian, số câu) → `mondai` → `questions`; `user_bookmarks` (sao), `user_deck_items`, `user_widget_items`.

## Còn thiếu (cần quét tiếp)
Xem mục "Chưa có trong video" ở trên.
