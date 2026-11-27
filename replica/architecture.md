# Architecture: bản dựng lại Nhai Kanji

Dựng lại chức năng từ `replica/recon.md` và `replica/features.csv`. Code, nội dung và dữ liệu viết mới hoặc lấy từ nguồn mở; không dùng code, API riêng hay nội dung của nhaikanji.com.

## Stack

| lớp | chọn | vì sao |
| --- | --- | --- |
| web | Next.js 16 App Router + TypeScript (Turbopack) | Giống bản gốc; Server Components đọc DB trực tiếp, `loading.tsx` cho skeleton từng route; SSG/ISR cho hơn 2000 trang kanji (SEO). |
| UI | Tailwind CSS v4 + shadcn/ui (Radix) | Bản gốc dùng đúng bộ này; có sẵn dialog, combobox, tabs, segmented. Token màu lấy từ `/replica-design`. |
| i18n | Tự viết (`src/i18n`, dịch ở client) | 8 ngôn ngữ giao diện (vi, en, th, id, ko, fil, ne, my). Nội dung học chỉ vi (+ en) lúc đầu. |
| database | Postgres trên Supabase | Một DB, có sẵn backup, `pg_trgm` cho tìm kiếm, Storage cho ảnh/audio. |
| ORM | Drizzle | Schema TypeScript sát SQL, migration bằng drizzle-kit, nhẹ trên serverless. |
| auth | Email + mật khẩu tự viết (`src/auth.ts`, scrypt), phiên trong bảng `sessions` | Đổi từ Auth.js + Google (2026-11-22). Phiên trong DB để thu hồi được. |
| SRS | ts-fsrs (MIT) | Thuật toán FSRS, tốt hơn SM-2, có sẵn cho TypeScript. |
| tiếng Nhật | wanakana (MIT) cho romaji→kana; kuromoji.js (Apache-2.0) cho tách từ ở "Phân tích câu" | Chạy cục bộ, không cần dịch vụ ngoài. |
| vẽ kanji | KanjiCanvas (kiểm tra license trước khi dùng) hoặc nhận dạng tự viết từ nét KanjiVG | Nhận dạng offline trong trình duyệt, không gọi API ngoài. |
| AI | **Không dùng.** Đã bỏ toàn bộ tích hợp AI (quyết định 2026-11-22): nội dung soạn tay ở /admin, bài tập chấm bằng so đáp án mẫu. | |
| audio | TTS sinh sẵn một lần → lưu Cloudflare R2 / Supabase Storage | Không sinh audio lúc người dùng bấm; rẻ và nhanh. |
| PDF | Trang in A4 bằng CSS `@page` + `window.print()` | Xem trước chính là bản in, không cần thư viện PDF; chữ Nhật hiển thị đúng font. |
| payments | PayOS (VietQR chuyển khoản) | Phù hợp hộ kinh doanh Việt Nam, VND; Stripe không hỗ trợ merchant VN. |
| email | Resend | Thông báo thanh toán, xoá tài khoản. Ít dùng. |
| jobs | Vercel Cron | Hết hạn Premium, tổng hợp bảng xếp hạng tuần. |
| hosting | Vercel + Supabase (region Singapore) | Gần Việt Nam, rẻ khi ít người dùng. |

## Nguồn dữ liệu mở (thay cho DB đã mất)

| dữ liệu | nguồn | license | ghi chú |
| --- | --- | --- | --- |
| kanji: On/Kun, nghĩa EN, số nét, bộ thủ | KANJIDIC2 (EDRDG) | CC BY-SA 4.0 | Hơn 13.000 chữ; lấy khoảng 2.500 chữ thường dùng. |
| thứ tự nét (SVG) | KanjiVG | CC BY-SA 3.0 | Dùng cho ảnh nét đánh số, luyện viết, PDF. |
| âm Hán Việt | Unihan `kVietnamese` | Unicode License | Cần duyệt lại vì một chữ có nhiều âm. |
| cấp JLPT | danh sách JLPT của tanos.co.uk (Jonathan Waller) | CC BY | JLPT chính thức không công bố danh sách từ 2010; đây là danh sách cộng đồng. |
| từ vựng | JMdict (EDRDG) | CC BY-SA 4.0 | Không có nghĩa tiếng Việt: soạn trong admin. |
| câu ví dụ | Tatoeba | CC BY 2.0 FR | Có bản dịch EN, VI ít; dịch trong admin. |
| trọng âm | Kanjium | kiểm tra license trước khi dùng | Vị trí trọng âm cho cách đọc. |

**Phải tự soạn** (trong admin): chiết tự, gợi ý cách nhớ, giải nghĩa ngữ pháp, bài tập ngữ pháp, đề thi thử. Dữ liệu CC BY-SA kéo theo nghĩa vụ ghi nguồn và chia sẻ cùng license cho phần dữ liệu phái sinh: cần trang `/about/data-sources`.

## Schema

36 bảng, xem `replica/schema.sql` (đã chạy thử trên Postgres 16 qua PGlite: tạo đủ bảng, RLS bật trên cả 36). Truy cập: **kiểm tra ở data layer**. Chỉ server Next.js kết nối DB; RLS bật trên mọi bảng nhưng không có policy, nên key công khai không đọc được gì. Mọi hàm đọc/ghi dữ liệu người dùng nhận `userId` từ session, không bao giờ từ client.

- Nội dung (20 bảng): `radicals`, `kanji`, `kanji_components` (chiết tự đệ quy), `words`, `word_examples`, `kanji_words`, `vocab_sets/chapters/lessons`, `lesson_words`, `grammar_books/lessons/points/examples/related/exercises`, `jlpt_tests`, `test_parts`, `test_mondai`, `test_questions`.
- Người dùng (16 bảng): `users`, `accounts`, `sessions`, `srs_cards`, `srs_reviews`, `user_marks` (sao / widget / đã xem / đã thuộc), `notebooks`, `notebook_items`, `user_roadmaps`, `test_attempts`, `daily_activity` (XP + streak), `credit_ledger` (chưa dùng: credit chỉ phục vụ AI, đã bỏ; xoá cùng `users.credits` khi dọn schema), `orders`, `notifications`, `notification_reads`, `feedback`.
- Ràng buộc quan trọng: một thẻ SRS mỗi (user, item); một lượt thi đang mở mỗi (user, phần thi) bằng unique index có điều kiện; `credits >= 0`; `provider_order_code` unique để webhook không cộng tiền hai lần; `srs_reviews.client_review_id` unique để bấm hai lần không tính hai lượt ôn.

## Routes (trang)

Route group `(app)` có sidebar; `(focus)` không có sidebar (chi tiết kanji, màn làm bài); `(admin)` cho soạn nội dung.

| route | màn | flow |
| --- | --- | --- |
| `/` | Trang chủ Kanji: tìm kiếm, vẽ, tab N5–N1 / bộ thủ, lưới | Tra kanji |
| `/[kanji]` | Chi tiết kanji (SSG + ISR) | Tra kanji |
| `/radicals`, `/radicals/[n]` | 214 bộ thủ | Tra kanji |
| `/roadmap`, `/learn/[day]` | Lộ trình 10 chữ/ngày, học theo ngày | Học hằng ngày |
| `/tango`, `/tango/[set]`, `/tango/[set]/[lesson]?mode=` | Bộ từ, mục lục, bài + 6 chế độ | Học từ vựng |
| `/alphabet` | Bảng kana | Học từ vựng |
| `/bunpo`, `/bunpo/[book]`, `/bunpo/[book]/[lesson]/[point]`, `…/exercise` | Ngữ pháp, mẫu, bài tập | Học ngữ pháp |
| `/bunpo/sentence`, `/bunpo/conjugation`, `/bunpo/particles` | Công cụ | Học ngữ pháp |
| `/jlpt-test`, `/jlpt-test/[level]`, `/jlpt-test/[level]/[test]` | Danh sách đề, trang đề | Luyện đề |
| `/jlpt-test/[level]/[test]/[part]` | Màn làm bài (focus) | Luyện đề |
| `/jlpt-test/attempt/[id]` | Kết quả + giải thích | Luyện đề |
| `/anki`, `/anki/review?type=` | Thống kê SRS, phiên ôn | Ôn tập |
| `/active-learning`, `/my-grammar`, `/my-grammar/[id]` | Sổ tay | Cá nhân hoá |
| `/create-file`, `/create-file/[template]` | Thư viện mẫu in, trình chỉnh A4 | Tạo file |
| `/leaderboard`, `/accent`, `/widget` | Xếp hạng, trọng âm, widget | Khác |
| `/nang-cap` | Bảng giá + thanh toán | Premium |
| `/settings` | Ngôn ngữ, theme, múi giờ, xoá tài khoản | Tài khoản |
| `/about`, `/terms`, `/privacy`, … (10 trang) | Chính sách (viết mới) | Tĩnh |
| `/admin/*` | Soạn kanji, chiết tự, từ, ngữ pháp, đề; duyệt feedback | Admin |

## API

Đọc nội dung: Server Components gọi thẳng data layer (`src/server/queries/*`), không có API riêng. Ghi: Server Actions. Route Handlers chỉ cho những thứ cần URL (webhook, tìm kiếm gợi ý).

| method path | làm gì | ai gọi | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `GET /api/search?q=` | Gợi ý kanji / từ / mẫu ngữ pháp (chữ, kana, romaji, Hán Việt không dấu) | ai cũng được, rate limit theo IP | `q`, `type` | 10 kết quả | Tra cứu |
| `POST /api/recognize` | (dự phòng) nhận dạng nét vẽ nếu không chạy được trong trình duyệt | ai cũng được | danh sách nét | 10 kanji | Tra cứu |
| action `toggleMark` | Sao / widget / đánh dấu đã xem | đã đăng nhập | `kind, itemType, itemId` | trạng thái mới | Học |
| action `addToSrs` | Thêm một hoặc cả bài vào ôn tập | đã đăng nhập | `itemType, itemIds[]` | số thẻ thêm | Ôn tập |
| action `reviewCard` | Chấm một thẻ (FSRS), cộng XP | chủ thẻ | `cardId, rating, clientReviewId` | thẻ kế tiếp | Ôn tập |
| action `startAttempt` | Mở lượt thi, đặt deadline phía server | đã đăng nhập; đề trả phí cần Premium | `partId` | `attemptId, deadlineAt` | Luyện đề |
| action `saveAnswers` | Lưu nháp đáp án (debounce) | chủ lượt thi, trước deadline | `attemptId, answers, flagged` | ok | Luyện đề |
| action `submitAttempt` | Chấm điểm phía server, cộng XP | chủ lượt thi | `attemptId` | điểm + link kết quả | Luyện đề |
| action `checkExercise` | So câu trả lời với đáp án mẫu (chuẩn hoá kana) | ai cũng được | `exerciseId, answer` | đúng/sai + diff | Ngữ pháp |
| `POST /api/sentence` | Phân tích câu bằng kuromoji (tách từ, từ loại, cách đọc) | Premium | câu | token | Ngữ pháp |
| action `notebook.*` | Tạo / đổi tên / xoá sổ tay, thêm / bớt mục | chủ sổ | … | … | Cá nhân hoá |
| action `createOrder` | Tạo đơn PayOS | đã đăng nhập | `product` | `checkoutUrl` / QR | Premium |
| `POST /api/payos/webhook` | Xác nhận thanh toán, nâng gói | PayOS (kiểm chữ ký) | payload PayOS | 200 | Premium |
| action `submitFeedback` | Góp ý sửa lỗi / ý tưởng | ai cũng được, rate limit | `kind, item, message` | ok | Khác |
| action `deleteAccount` | Xoá user và dữ liệu cá nhân | chính user | xác nhận | đăng xuất | Tài khoản |
| `/admin` actions | CRUD nội dung, import dữ liệu | role admin | … | … | Admin |

Webhooks vào: PayOS. Webhooks ra: không.
Jobs (Vercel Cron): `expire-plans` mỗi giờ (hạ gói hết hạn); `leaderboard-snapshot` 00:05 thứ Hai giờ VN (chốt bảng tuần); `cleanup-attempts` mỗi ngày (đóng lượt thi quá deadline).
Script import (chạy tay, không chạy trên web): `scripts/import-kanjidic.ts`, `import-kanjivg.ts`, `import-unihan-hanviet.ts`, `import-jlpt-lists.ts`, `import-jmdict.ts`, `build-kanji-words.ts`.

## Những chỗ dễ vỡ

- **Ngày và streak:** "một ngày" tính theo `users.timezone` (mặc định Asia/Ho_Chi_Minh), ghi vào `daily_activity.day`. Không dùng ngày UTC, nếu không streak sẽ đứt lúc 7 giờ sáng.
- **Webhook trùng:** PayOS có thể gửi lại; `provider_order_code` unique, cập nhật `orders` từ `pending` sang `paid` trong một transaction, chỉ cấp gói khi đổi trạng thái thành công.
- **Gian lận thời gian thi:** deadline lưu ở server lúc mở lượt; nộp sau deadline chỉ chấm phần đã lưu.
- **Bấm đúp khi ôn:** `client_review_id` unique.
- **Tìm kiếm:** chuẩn hoá trước khi tìm: romaji → kana (wanakana), katakana → hiragana, Hán Việt bỏ dấu. App ghi sẵn cột `kanji.search_text` (Hán Việt + nghĩa, chữ thường, không dấu) khi lưu; index trigram trên cột đó.
- **SEO và tốc độ:** khoảng 2.500 trang kanji dựng tĩnh lúc build hoặc ISR; phần riêng của user (sao, đã thêm SRS) tải sau phía client.
- **License dữ liệu:** CC BY-SA yêu cầu ghi nguồn và chia sẻ cùng license cho dữ liệu phái sinh từ KANJIDIC2/JMdict/KanjiVG. Phần tự soạn (chiết tự, giải nghĩa) là của bạn.
- **Nội dung có bản quyền:** không chép danh sách bài của giáo trình thương mại (Minna, Shinkanzen, Mimikara) hay đề JLPT thật. Bộ từ vựng chia theo cấp và chủ đề tự đặt; đề thi là đề tự soạn theo đúng format.
- **Xoá tài khoản:** cascade xoá mọi dữ liệu người dùng; `orders` giữ lại (on delete restrict) vì nghĩa vụ kế toán, nên xoá tài khoản sẽ ẩn danh hoá user thay vì xoá cứng khi có đơn hàng.
- **Font và furigana:** dùng Noto Sans JP / Noto Serif JP (OFL); furigana bằng `<ruby>`, nút bật/tắt toàn trang lưu ở cookie.

## Thứ tự build

1. **Lát cắt dọc (M0):** khung trang (sidebar, header, theme), đăng nhập Google, import KANJIDIC2 + KanjiVG + Hán Việt cho N5, trang chủ lưới N5, trang `/[kanji]` (nét, thuộc tính), "Thêm vào ôn tập" → `/anki` ôn một thẻ. Bảng: `kanji`, `radicals`, `users`, `accounts`, `sessions`, `srs_cards`, `srs_reviews`. Chứng minh toàn bộ stack.
2. **Admin nội dung (M1):** `/admin` soạn chiết tự, gợi ý nhớ, nghĩa Việt. Không có bước này thì không có nội dung cho các mốc sau.
3. **Kanji đủ (M2, must):** N4–N1, 214 bộ thủ, tìm kiếm + gợi ý, vẽ kanji, sơ đồ chiết tự, flashcard kanji, lộ trình + học theo ngày.
4. **Tango (M3, must):** import JMdict + câu ví dụ, bộ/bài/mục lục, flashcard, trắc nghiệm, danh sách thuật ngữ, thêm cả bài vào ôn tập.
5. **Bunpo (M4, must):** sách/bài/mẫu, bảng ký hiệu, tiến độ, bài tập có "Kiểm tra".
6. **JLPT (M5, must):** trang đề, màn làm bài, chấm điểm, kết quả + giải thích; soạn đề N5 đầu tiên.
7. **Should-haves (M6):** nhồi nhét, dịch câu, nghe đuổi, chia thể, phân tích câu, tạo file PDF, sổ tay, XP/streak/xếp hạng, 8 ngôn ngữ.
8. **Premium (M7):** bảng giá, PayOS, gói trọn đời, thông báo, trang chính sách, xoá tài khoản.
9. **Could-haves (M8):** trò chơi, widget, trọng âm, BJT, shadowing, đọc hiểu, lộ trình tự tạo.

## Ghi chú khi dựng M0

- **Next.js 16** thay cho 15 (bản ổn định lúc dựng). `params`/`searchParams` là Promise.
- **DB dev không cần Supabase:** `npm run dev` bật PGlite (Postgres WASM, lưu `.data/pglite`) qua cổng TCP 54329 rồi chạy `next dev` với `DATABASE_URL` trỏ vào đó. App và script luôn nói chuyện bằng postgres-js như với Postgres thật. **Không** mở thư mục PGlite trực tiếp trong app: Next 16 dev chạy worker ở tiến trình khác, hai tiến trình mở cùng thư mục làm WASM abort và hỏng dữ liệu (đã xảy ra một lần, bản hỏng để ở `.data/pglite-corrupt-20261122`).
- **(Đã gỡ cùng Auth.js)** Đăng nhập thử khi dev: `POST /api/dev-login` tạo user `dev@nhaikanji.test` + một dòng `sessions`, đặt cookie phiên của Auth.js (session database nên được nhận như phiên Google). Chỉ bật khi `NODE_ENV=development`.
- **Cấp JLPT tạm:** KANJIDIC2 chỉ có thang JLPT cũ 4 cấp; M0 quy đổi cũ 4 → N5 (103 chữ), cũ 3 → N4 (181 chữ). Thay bằng danh sách N5–N1 mới ở M2.
- **Hán Việt** lấy từ trường `vietnam` của KANJIDIC2 (nhiều âm, thứ tự chưa chuẩn: 会 ra "cối, hội, hụi"). Âm chính và nghĩa tiếng Việt soạn ở /admin (M1); trong lúc chờ, trang hiện nghĩa tiếng Anh kèm nhãn EN.
- **Số thứ tự nét:** file KanjiVG gộp không có vị trí số; app tự đặt cạnh điểm đầu nét và tránh chồng nhau.
- **`srs_cards.learning_steps`** thêm ở migration 0001 (ts-fsrs ≥ 5 cần).
- **Soft 404:** vì có `loading.tsx`, trang kanji không tồn tại trả 200 kèm noindex (hành vi streaming của Next). Xử lý khi làm SEO ở M2.
- Header gọi `auth()` nên mọi trang đang render động. Khi làm SSG/ISR cho trang kanji (M2), chuyển phần tài khoản sang client.

## Ghi chú khi dựng M1

- **/admin** (route group `(admin)`): chỉ `users.role = 'admin'`; người khác nhận 404. Mỗi server action kiểm lại quyền (`assertAdmin`), không tin trang đã kiểm. Đăng nhập thử khi dev tạo sẵn user admin; trên production đặt role bằng SQL: `update users set role='admin' where email='…'`.
- **Soạn tay hoàn toàn:** danh sách có lọc (thiếu nghĩa Việt / đã soạn) và tiến độ; trang sửa có "Lưu và sang chữ sau" và Ctrl+S để soạn liền mạch. Bản đầu có Gemini viết nháp, đã gỡ cùng ngày theo quyết định bỏ AI.
- **Chiết tự** lưu ở `kanji_components`; bộ phận là kanji có trong DB thì nối `part_kanji_id` (trang công khai hiện link), là bộ thủ thì nối `part_radical_id`. Lưu = xoá hết bộ phận cũ rồi chèn lại trong một transaction.

## Ghi chú khi dựng M2

- **Cấp JLPT:** danh sách N5–N1 của Jonathan Waller (2211 chữ: 79 / 166 / 367 / 367 / 1232) lấy từ `ffe4/kanji-lists` (ghim commit) vì tanos.co.uk không còn truy cập được. Thay thang cũ 4 cấp của M0. Chữ rơi khỏi danh sách giữ bản ghi, chỉ bỏ cấp.
- **Hán Việt** vẫn từ trường `vietnam` của KANJIDIC2; thứ tự âm chưa chuẩn ở nhiều chữ, sửa ở /admin (import không ghi đè chữ đã có nghĩa Việt).
- **Bộ thủ:** tên Hán Việt, nghĩa, biến thể (亻, 氵, 扌…) cho 214 bộ ở `scripts/data/radicals-vi.ts`; chữ hiển thị dùng dạng Nhật (青, 黒…). Ghép bộ phận chiết tự với bộ thủ theo cả biến thể.
- **Chiết tự:** cây cấu tạo KanjiVG lưu ở `kanji.parts_tree` (migration 0002) cho sơ đồ; tầng đầu của cây làm chiết tự mặc định (`kanji_components`) cho chữ chưa soạn tay. Phần gợi âm lấy từ `kvg:phon`, bộ thủ từ `kvg:radical`.
- **Từ ví dụ:** `npm run data:words` chọn tối đa 8 từ thông dụng (có `ke_pri`) từ JMdict cho mỗi chữ; mọi kanji trong từ phải thuộc N5–N1. Xếp theo nhãn tần suất (ichi1/spec1 nặng hơn nf vì nf đếm theo báo), hoà điểm thì ưu tiên từ có kanji ở cấp dễ hơn. Hán Việt của từ ghép = âm chính của từng chữ. JMdict không có tiếng Việt: nghĩa hiện tiếng Anh kèm nhãn EN cho tới khi soạn.
- **Tìm kiếm** (`/api/search`): chữ Hán → khớp chữ; kana → âm On/Kun (tiền tố); chữ Latin → Hán Việt/nghĩa không dấu (`search_text`) và đồng thời thử như romaji qua wanakana. Âm Hán Việt khớp trọn đứng trước.
- **Vẽ kanji** (`/api/recognize`): so khớp với nét KanjiVG ngay trên server (mỗi nét 5 điểm cách đều, chuẩn hoá khung), tính cả theo thứ tự nét và không theo thứ tự. Không dùng thư viện ngoài. Thử với nét KanjiVG bị lệch, cong và đảo thứ tự: 60/60 chữ đúng hạng 1.
- **SEO:** header đọc phiên phía client (`/api/auth/session`), nút ôn tập hỏi trạng thái sau khi tải, nên `/[kanji]` và `/radicals/[n]` là ISR (dựng ở lần xem đầu); 404 trả đúng mã. `npm run build` cần DB vì `/radicals` dựng lúc build.
- **Lộ trình:** mặc định 10 chữ/ngày, N5 → N1, ngày không trộn hai cấp (223 ngày). Tiến độ = `user_marks(kind='seen')` ghi khi mở chữ trong `/learn/[day]`. Chưa có streak (M6) và "Lộ trình của tôi".
- **Font:** giao diện dùng system-ui + Zen Maru Gothic cho chữ Nhật (thay Noto Sans JP).

## Ghi chú khi dựng M3

- **Từ vựng:** 7811 từ N5–N1 từ OpenJLPT (CC BY-SA 4.0; cấp theo Waller, mã/từ loại theo JMdict, câu ví dụ Tatoeba có furigana). `npm run data:vocab`. Mỗi cấp một bộ (`/tango/n5`…), bài 20 từ, từ phổ biến trước (nhãn tần suất JMdict). Bài cập nhật theo số thứ tự nên giữ id, tiến độ không mất khi import lại. Từ có ở nhiều cấp giữ cấp dễ nhất.
- **Không có nguồn mở nghĩa Nhật–Việt** đủ tin cậy về license: nghĩa từ hiện tiếng Anh (nhãn EN), soạn nghĩa Việt ở `/admin/words` (sửa trên bảng, Enter để lưu; lưu qua route handler `/api/admin/word` để trang admin không tải lại).
- **Âm Hán Việt chính** (ảnh hưởng tiêu đề kanji và Hán Việt của từ ghép): KANJIDIC2 xếp theo từ điển cũ (校 giáo, 生 sanh, 本 bổn). Import xếp lại bằng cách đếm âm trong từ ghép của CVDICT (CC BY-SA 4.0): nghĩa có số âm tiết bằng số chữ và mỗi âm khớp ứng viên thì tính phiếu; gộp phiếu qua biến thể KANJIDIC2 (発↔發). Chỉ đổi khi ≥ 3 phiếu và ≥ 2 lần âm cũ: 34 chữ đổi (校 hiệu, 生 sinh, 本 bản, 時 thời, 発 phát…). Chữ mà KANJIDIC2 thiếu hẳn âm đúng (画 họa, 晩 vãn) vẫn phải sửa tay. Thiều Chửu đã thử: thứ tự âm giống KANJIDIC2 nên không giúp được.
- **Học:** danh sách thuật ngữ (từ loại tiếng Việt, câu ví dụ furigana), flashcard (dùng chung với kanji: `components/flashcard-deck.tsx`), trắc nghiệm 3 dạng (cách đọc / nghĩa / từ, phím 1–4). Đạt ≥ 80% trắc nghiệm hoặc thuộc ≥ 80% flashcard cả bài → `user_marks(kind='learned', item_type='lesson')`.
- **Ôn tập:** `/anki?type=word` cho thẻ từ vựng; `reviewCard` dùng chung. "Thêm cả bài vào ôn tập" tạo thẻ cho 20 từ.
- **Tìm từ** (`/api/search?type=word`): chữ/kana (khớp chứa hoặc đầu cách đọc), romaji → kana, Hán Việt và nghĩa không dấu (`words.search_text`, migration 0003). Kết quả mở bài chứa từ, cuộn tới từ.
- Chưa làm: audio, ảnh minh hoạ, trọng âm, chế độ Nhồi nhét / Dịch câu / Nghe đuổi / Trò chơi (M6/M8), đánh dấu sao.
- **Bộ riêng tư** (`npm run data:set`, migration 0004): nhập CSV tài liệu của chủ site thành `vocab_sets.published = false`, phải đăng nhập mới xem (`isLoggedIn()` ở các trang Tango; trang thành động). Từ khớp đúng chữ + cách đọc thì dùng lại, nghĩa/Hán Việt của tài liệu lưu ở `lesson_words.meaning_vi/han_viet` (không ghi đè `words`); từ không khớp tạo dòng `words.private = true`, bị loại khỏi tìm kiếm công khai và trang kanji. Không đưa nội dung giáo trình thương mại vào bộ công khai.

## Ghi chú khi dựng M4

- **Ngữ pháp:** 526 mẫu N5–N1 từ OpenJLPT (CC BY-SA 4.0), `npm run data:grammar` (migration 0005). Mỗi cấp một sách, bài 6 mẫu, chủ đề bài từ tag. Import giữ id mẫu theo slug và giữ phần tiếng Việt đã soạn (nghĩa, giải thích, bản dịch câu ví dụ).
- **Cấu trúc:** chuỗi `formation` của OpenJLPT ("Verb-te + から") đổi sang chip ký hiệu (Vて, N, Aい, TTT…) ở `src/lib/grammar-labels.ts`; cùng bảng đó làm bảng ký hiệu trên `/bunpo`.
- **Bài tập sinh từ câu ví dụ:** chọn mẫu điền chỗ trống (lõi của mẫu có trong câu, 3 phương án nhiễu cùng bài/cấp; ~71% câu) và sắp xếp câu (tách cụm bằng `Intl.Segmenter` + gộp trợ từ/dấu câu; câu < 3 cụm bỏ qua). Chấm ở client; đạt ≥ 80% số câu của một mẫu → `user_marks(kind='learned', item_type='grammar')`. Đáp án trộn tất định theo id để không lệch hydrate.
- **Trang mẫu** ISR; trạng thái "Đã thuộc" hỏi sau phía client. Soạn tiếng Việt ở `/admin/grammar` (route handler `/api/admin/grammar`, làm mới trang mẫu).
- **DB dev:** chạy `npm run build` hoặc script nhập dữ liệu trong lúc `npm run dev` đang mở có thể làm vài request dev lỗi `26000 prepared statement does not exist` (bộ ghép kết nối của PGlite chạy tuần tự). Chỉ ảnh hưởng lúc đó; tải lại trang là hết. Postgres thật (Supabase) không bị.
- Chưa làm: mẫu liên quan, dịch Việt↔Nhật, thêm mẫu vào SRS, chia thể, phân tích câu, trợ từ (M6).

## Ghi chú khi dựng M5

- **Đề tự soạn** ở `data/tests/*.json` (commit cùng code), nhập bằng `npm run data:tests`. N5 Đề 1: 言語知識（文字・語彙）20 phút 21 câu + 言語知識（文法）・読解 40 phút 22 câu, theo format JLPT từ 2020, câu nào cũng có giải thích tiếng Việt. Cú pháp: `[[chữ]]` gạch chân, xuống dòng bằng `\n`. Import cập nhật theo số thứ tự (giữ id câu) vì đáp án trong `test_attempts.answers` lưu theo id câu.
- **Màn làm bài** `/thi/[id]` (route group `(focus)`, không sidebar). Hạn nộp đặt ở server lúc bắt đầu; đồng hồ đếm từ "thời gian còn lại" server tính (không tin giờ máy). Tự lưu nháp 0,8 giây sau mỗi thay đổi; thoát thì lưu ngay rồi rời trang. Khi đang làm, đáp án và giải thích không được gửi xuống trình duyệt.
- **Chấm ở server** (`submitAttempt`): trong hạn (+10 giây trễ mạng) nhận đáp án gửi kèm; quá hạn chỉ chấm phần đã lưu. Lượt mở quá hạn được chấm khi mở lại trang hoặc khi bắt đầu lượt mới. Một lượt mở mỗi (người, phần) nhờ unique index có điều kiện.
- Không giới hạn Premium (bỏ 2026-11-22): đăng nhập là làm được mọi đề. Điểm là số câu đúng, không quy đổi theo thang JLPT.
- Chưa làm: phần nghe (cần audio), đề N4–N1, thêm đề N5.
- **Thêm đề (sau M5):** đề tự soạn N3, N2, N1 số 1 (`data/tests/n{3,2,1}-de-1.json`; N3 2 phần 35 + 39 câu, N2 một phần gộp 105 phút 73 câu, N1 một phần 110 phút 69 câu). Phần gộp dùng kind `language_reading` (migration 0006). Vị trí đáp án đúng được cân bằng 1–4 bằng hoán vị có seed, đối chiếu nội dung đáp án không đổi.
- **Đề riêng tư từ PDF của chủ site:** `npm run data:pdf-tests -- <pdf> <cấp> <từ> <đến>` tách đề có lớp chữ (dựa vào bookmark; gạch chân / ô ★ dựng lại từ hình chữ nhật mảnh dưới dòng chữ; đáp án + giải thích từ trang đáp án) ra `data/private/tests/` (gitignore). `"private": true` → `jlpt_tests.published = false`, phải đăng nhập mới thấy / làm (`isLoggedIn()` ở các trang JLPT). Đã nhập N3, N4 đề 3–20 (36 đề, 2.371 câu, 925 câu có giải thích). Đề 1–2 (đề mẫu jlpt.jp) là ảnh scan nên chưa nhập; đề 3 của RIKEE chỉ dùng tự học cá nhân. Phần nghe của bộ đề chỉ có script nên bỏ qua.

## Ghi chú khi dựng M6

- **XP / streak** (`src/lib/activity.ts`, bảng `daily_activity`): ôn thẻ +2, xem chữ mới ở học theo ngày +1, đề thi +2 mỗi câu đúng (server chấm, chỉ lần nộp đầu), luyện tập +1 mỗi câu đúng (trình duyệt báo nên có thể gian lận: tối đa 100 mỗi lượt, 2000 mỗi ngày). Ngày tính theo `users.timezone` (đổi ở /settings). Streak giữ tới hết hôm nay nếu hôm qua có học. Header nghe sự kiện `nk:xp` để cập nhật ngay.
- **Xếp hạng** chỉ hiện tên hiển thị, không bao giờ hiện email; người không đặt tên hiện "Người học XXXX".
- **Nhồi nhét / Dịch câu / Nghe đuổi:** ở `/tango/[set]/[lesson]?mode=cram|cloze|listen`. Câu lấy từ `word_examples`; dịch câu chỉ dùng câu chứa nguyên dạng từ và khớp ranh giới từ (`src/lib/sentences.ts`). Từ riêng không có câu ví dụ thì hai chế độ sau trống. So kana bỏ qua hiragana/katakana và cách viết trường âm (`src/lib/ja-answer.ts`).
- **Âm thanh:** Web Speech API của trình duyệt (`src/lib/speak.ts`), không có file audio; máy không có giọng tiếng Nhật thì báo.
- **Chia thể** (`src/lib/conjugate.ts`): thuần quy tắc, 115 động từ tự soạn; "Tự nhập" đoán nhóm từ dạng ます / từ điển.
- **Phân tích câu:** kuromoji (`serverExternalPackages`, từ điển 17 MB đọc từ `node_modules`, kèm khi deploy bằng `outputFileTracingIncludes`). Không cần đăng nhập, tối đa 200 ký tự; chưa có giới hạn tần suất.
- **Sổ tay:** `/notebooks` gộp `/active-learning` và `/my-grammar` trong bản kế hoạch. Tối đa 100 sổ, 2000 mục mỗi sổ.
- **Luyện viết** (`/write`): so nét ở client với nét KanjiVG (vị trí trung bình, đầu/cuối, hướng); hình học nét dùng chung với nhận dạng ở `src/lib/strokes.ts`.
- **Tạo file** (`/create-file`): CSS `@page` A4, `window.print()`. Kana và chữ ngoài DB dùng chữ của font thay cho nét KanjiVG.
- **Ngôn ngữ** (`src/i18n`): không dùng next-intl; dịch ở client (`useT`, `<T k>`) để trang nội dung vẫn ISR. Mới phủ khung trang và các màn chính; các đoạn giải thích, thông báo lỗi từ server, trang công cụ ngữ pháp và tạo file vẫn tiếng Việt. Bản dịch chưa có người bản ngữ duyệt.
- **Sáng / tối, furigana:** lưu `localStorage`, đặt trước khi vẽ bằng `BootScript`.
- **Pooler:** `max_pipeline: 1` trong `src/db/client.ts`; đã thử bản production qua 6543 với 22 trang gọi song song.
- Chưa làm: dịch Việt↔Nhật cho ngữ pháp (cần câu tiếng Việt), mẫu liên quan, đánh dấu sao, trò chơi, trọng âm.

## Ghi chú khi dựng lại giao diện theo ảnh (2026-11-23)

- Đặc tả đo từ ảnh: `replica/design/spec-kanji-tango.md`. Ảnh chụp ở nhiều mức zoom trên màn 125%; số đo đã quy về 100%. So bằng Edge headless cùng kích thước và tỉ lệ điểm ảnh.
- **`/[kanji]`** chuyển sang route group `(wide)` (không sidebar, header có nút quay lại). Cột phải lấy từ trong các bài từ vựng công khai (N5 trước), thiếu thì thêm từ JMdict, tối đa 20. Phần âm của chữ trong cách đọc tìm bằng `readingRange` (`src/lib/pitch.ts`, kể cả biến âm và âm ngắt). Phần chiết tự soạn tay hiện trong sơ đồ.
- **Trọng âm:** `PitchReading` vẽ từ `words.pitch_accent`; cột này đang trống. Nguồn dự kiến: Kanjium accents.txt (CC BY-SA 4.0, ghi công Uros O.).
- **Sao** ở trang kanji và flashcard = thêm vào ôn tập. **Widget** dùng `user_marks(kind='widget')`.
- **Ngữ pháp:** sách → bài → mẫu → `/exercise`. Dịch hai chiều lấy từ câu ví dụ; so đáp án mẫu (Nhật: bỏ qua kana/kanji và dấu câu; chiều ngược lại: khớp hoặc gần giống theo số từ chung), không phải chấm điểm.
- Không dựng lại: logo, linh vật, ảnh minh hoạ, câu quảng cáo, nút Nhắn tin / Nâng cấp / AI đánh giá của trang gốc. Chuông thông báo chưa có.

## Ghi chú cải tiến (2026-11-27)

- **Bảo mật tài khoản** (/settings): đổi mật khẩu (cần mật khẩu cũ; đăng xuất các thiết bị khác), đăng xuất mọi thiết bị, xoá tài khoản (mật khẩu + gõ XOÁ; cascade xoá dữ liệu học; chặn nếu có đơn hàng).
- **Ô Hôm nay** ở trang chủ (`src/lib/dashboard.ts`): chuỗi ngày, thẻ đến hạn theo loại, ngày lộ trình chưa xem hết (chỉ khi đã bắt đầu), đề đang làm dở còn hạn.
- **Thống kê ôn tập** (/anki, `src/lib/srs-stats.ts`): thẻ đến hạn 14 ngày (quá hạn tính vào hôm nay) và bản đồ XP 26 tuần, theo múi giờ người dùng; có bảng số thay cho biểu đồ.
- **Giới hạn tần suất** (`src/lib/rate-limit.ts`, theo IP, trong bộ nhớ tiến trình): /api/sentence 30, /api/recognize 120, /api/search 120 lần mỗi phút.

