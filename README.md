# Nhai Kanji (bản dựng lại)

Học kanji, từ vựng, ngữ pháp và luyện đề JLPT. Next.js 16 + Postgres (Supabase), đăng nhập bằng email + mật khẩu.
Kế hoạch, recon, schema, design: thư mục [`replica/`](replica/) (đọc `architecture.md` trước).

## Chạy lần đầu

```powershell
npm install
copy .env.example .env.local   # điền DATABASE_URL nếu dùng Supabase (xem dưới)
npm run db:migrate             # tạo bảng
npm run data:fetch             # tải KANJIDIC2, KanjiVG, JMdict, CVDICT, OpenJLPT, danh sách JLPT về data/raw (~33 MB)
npm run data:import            # nhập 2211 kanji N5–N1 + 214 bộ thủ + chiết tự mặc định
npm run data:vocab             # nhập 7811 từ vựng N5–N1, chia bài, câu ví dụ
npm run data:words             # chọn từ ví dụ (JMdict) cho trang từng chữ kanji
npm run data:grammar           # nhập 526 mẫu ngữ pháp N5–N1 + sinh bài tập
npm run data:tests             # nhập đề luyện JLPT tự soạn (data/tests/*.json)
npm run dev                    # http://localhost:3000
```

Chưa có `DATABASE_URL` thì `npm run dev` tự bật Postgres cục bộ (PGlite, lưu ở `.data/pglite`, cổng 54329).
Script `db:migrate` / `data:*` / `build` cũng tự dùng DB này, chạy được cả khi dev đang mở.
`npm run build` cần DB có dữ liệu vì trang bộ thủ được dựng tĩnh lúc build.

## Đăng ký / đăng nhập

Bằng email + mật khẩu ở `/register` và `/login`. Mật khẩu băm scrypt, phiên lưu ở bảng `sessions` (cookie `nk_session`, 30 ngày; DB chỉ giữ SHA-256 của token). Sai mật khẩu 5 lần thì khoá email đó 15 phút (đếm trong bộ nhớ của một tiến trình; chạy nhiều tiến trình thì mỗi tiến trình đếm riêng).

- **Quyền xem:** ai đã đăng nhập cũng xem được mọi nội dung (cả bộ từ / đề bạn nhập riêng); không có giới hạn Premium.
- **`ADMIN_EMAILS`:** email trong danh sách thành admin khi đăng ký / đăng nhập (vào được `/admin`).
- **`AUTH_ALLOWED_EMAILS`:** đặt thì chỉ các email đó đăng ký / đăng nhập được. Nên đặt khi deploy công khai, để tài liệu riêng không lộ cho người lạ.
- **Chưa có** xác nhận email và quên mật khẩu. Vì vậy hãy tự đăng ký email admin ngay sau khi deploy. Quên mật khẩu: xoá user đó trong Supabase (Table Editor → `users`) rồi đăng ký lại (mất tiến độ học của tài khoản đó).

## Dùng Postgres trên Supabase

1. Tạo project ở [supabase.com](https://supabase.com) (region Singapore cho gần Việt Nam). Ghi lại **Database password** lúc tạo.
2. Bấm **Connect** (đầu trang project) → **Connection string** → chọn **Session pooler** (cổng 5432). Copy chuỗi, thay `[YOUR-PASSWORD]` bằng mật khẩu DB (bỏ cả ngoặc vuông; ký tự `@` trong mật khẩu viết thành `%40`), dán vào `DATABASE_URL` trong `.env.local`.
   Deploy lên Vercel thì dùng **Transaction pooler** (6543), vì Session pooler giới hạn số kết nối. App đặt `max_pipeline: 1` nên chạy được qua cả hai.
3. Tạo bảng và nạp dữ liệu lên Supabase:
   ```powershell
   npm run db:migrate
   ```
   ```powershell
   npm run data:import; npm run data:vocab; npm run data:words; npm run data:grammar; npm run data:tests
   ```
   (`data:fetch` chỉ cần chạy một lần; tài liệu riêng thì chạy lại `data:set` / đề PDF như mục dưới.)
4. Khởi động lại `npm run dev`, vào `/register` tạo tài khoản.

Có `DATABASE_URL` thì app không bật PGlite nữa. Dữ liệu ở PGlite cục bộ (`.data/pglite`) không tự chuyển sang Supabase; tài khoản cần đăng ký lại.
Khi deploy (Vercel): đặt `DATABASE_URL`, `ADMIN_EMAILS`, `AUTH_ALLOWED_EMAILS` trong Environment Variables.
App chỉ dùng Supabase như một Postgres; không dùng Supabase Auth.

## Lệnh

| lệnh | việc |
| --- | --- |
| `npm run dev` | dev server (tự bật DB cục bộ nếu cần) |
| `npm run build` | build production |
| `npm run typecheck` | kiểm tra kiểu |
| `npm run db:migrate` | chạy `src/db/migrations/*.sql` chưa chạy |
| `npm run data:fetch` / `data:import` / `data:vocab` / `data:words` / `data:grammar` / `data:tests` | tải và nhập dữ liệu kanji, từ vựng, từ ví dụ, ngữ pháp, đề thi |

### Đề thi riêng tư từ PDF

```powershell
npm run data:pdf-tests -- "D:/đường/dẫn/JLPT_N4_45_de.pdf" 4 3 20
```

```powershell
npm run data:tests
```

Tách các đề có lớp chữ (ảnh scan thì không tách được) ra `data/private/tests/` (nằm trong `.gitignore`), rồi nhập ở chế độ riêng tư: phải đăng nhập mới thấy và làm được. Đề tự soạn công khai nằm ở `data/tests/`.

### Bộ từ riêng tư (tài liệu của bạn)

```powershell
npm run data:set -- data/private/tu-vung-n4.csv --slug rieng-n4 --title "Từ vựng N4 (Bài 26–50)" --level 4
```

CSV có dòng tiêu đề `bai,tu,cach_doc,nghia,han_viet` (`bai`, `han_viet` không bắt buộc; không có `bai` thì chia mỗi `--size` từ một bài, mặc định 20).
Bộ nhập vào là **riêng tư**: phải đăng nhập mới thấy ở `/tango`; không hiện trong tìm kiếm công khai hay trang kanji.
Nghĩa trong file không ghi đè nghĩa của từ dùng chung với bộ công khai. Đặt file ở `data/private/` (đã nằm trong `.gitignore`).
Chạy lại cùng `--slug` để cập nhật bộ.

Sửa âm Hán Việt chính của chữ ở `/admin/kanji` thì chạy lại `data:vocab` và `data:words` để Hán Việt của từ ghép cập nhật theo.
| `npm run tokens` | sinh lại `tokens.css` từ `replica/design/tokens*.json` + kiểm tra tương phản |

Trang `/design` liệt kê token và primitives.

## Nguồn dữ liệu

- KANJIDIC2 © EDRDG, [CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html).
- KanjiVG © Ulrich Apel, [CC BY-SA 3.0](https://kanjivg.tagaini.net).
- JMdict © EDRDG, [CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html).
- Từ vựng và ngữ pháp JLPT: [OpenJLPT](https://github.com/evanclan/OpenJLPT) (CC BY-SA 4.0); câu ví dụ [Tatoeba](https://tatoeba.org) (CC BY 2.0 FR).
- CVDICT © Phong Phan, [CC BY-SA 4.0](https://github.com/ph0ngp/CVDICT) (chỉ dùng để xếp âm Hán Việt chính).
- Danh sách kanji JLPT N5–N1 © Jonathan Waller (tanos.co.uk), CC BY; bản JSON từ [ffe4/kanji-lists](https://github.com/ffe4/kanji-lists) (MIT).
