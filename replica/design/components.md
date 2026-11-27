# Components

Class Tailwind dùng token: màu `bg-surface`, `text-text`, `text-text-muted`, `border-border`, `bg-accent text-on-accent`…; cỡ chữ `text-sm`, `text-xl`, `text-display`; bo góc `rounded-md`, `rounded-lg`; bóng `shadow-card`. Không viết mã hex trong component.
Nền tảng: shadcn/ui (Radix) cho mọi thứ có tương tác (dialog, popover, tabs, combobox, tooltip). Icon: Lucide. Ảnh `Sxx` = `replica/screens/frames*/key/kxx`.

## Khung trang

```
AppSidebar
  layout    cột dọc rộng sidebar-w (104px), nền sidebar, viền phải border; mục: icon 20px trên, nhãn 2xs dưới, cao ~64px
  states    default, hover (bg surface-muted), active (bg sidebar-active, rounded-lg), focus-visible
  variants  link (Kanji, JLPT, Trọng âm, Xếp hạng); nhóm có menu con (Tango, Bunpo, BJT, Cá nhân hoá, Cộng đồng, Cài đặt) mở Popover bên phải; mục nổi bật (Trọn đời, Nâng cấp) màu cta + icon vương miện
  a11y      <nav aria-label>, mục active aria-current="page"; menu con là Radix DropdownMenu, mở bằng Enter/Space, đóng Esc, mũi tên di chuyển
  mobile    < md: thành thanh tab dưới 5 mục + "Thêm" mở Sheet
  used on   mọi trang nhóm (app)

AppHeader
  layout    cao header-h (52px), nền surface, viền dưới border; trái: nút ← (chỉ trang focus) + logo; phải: Streak, Notifications, UserMenu
  parts     Streak: icon lửa + số ngày, tooltip "Chuỗi n ngày học"; Notifications: chuông + badge đỏ số chưa đọc, Popover danh sách; UserMenu: avatar tròn 36px viền cta, DropdownMenu (Hồ sơ, Cài đặt, Ngôn ngữ, Giao diện sáng/tối, Đăng xuất); chưa đăng nhập: nút "Đăng nhập"
  a11y      badge có sr-only "n thông báo chưa đọc"

FloatingHelp
  layout    góc phải dưới, nút pill cta "Nhắn tin" + icon; linh vật (ảnh của mình, không dùng linh vật gốc) phía trên
  a11y      nút thật, aria-label; không che nút điều khiển flashcard ở mobile (đẩy lên trên bottom bar)
```

## Primitives

```
Button
  variants  primary (bg accent, text on-accent), cta (bg cta), highlight (bg highlight, text on-highlight), outline (bg surface, border), ghost, danger (bg danger)
  sizes     sm 32px, md 40px, lg 48px; icon-only vuông cùng cỡ
  states    default, hover (*-hover), active (scale .98), focus-visible (2px ring focus), disabled (opacity .5, không hover), loading (spinner thay icon, giữ nhãn)
  tokens    radius md, font sm/600
  a11y      <button>; loading: aria-busy, nhãn vẫn đọc được
  used on   Học ngay, Làm bài tập, Bắt đầu, Nộp bài, Thêm cả bài vào ôn tập, Phân tích, In / Lưu PDF

Card
  variants  default (bg surface, border, rounded-lg, shadow-card), practice (bg practice, text on-practice, rounded-lg), soft (bg surface-muted)
  padding   16 (sm), 20, 24 (lg)

Badge / Chip
  variants  level (bg level-nX, text on-level-nX, font xs/700, rounded-md), pos-tag (từ loại, nền xanh nhạt, text accent, xs), soft (Beta, Premium: viền + nền nhạt), count (số trong tab)
  a11y      chỉ chữ; màu không là thông tin duy nhất (level luôn có chữ N1–N5)

Tabs
  variants  underline (Việt → Nhật | Nhật → Việt | Sắp xếp; có Badge count), pill-grid (N5 · N4 … · 214 Bộ thủ; ô active nền mint viền success), segmented (Lộ trình mặc định / của tôi; Cơ bản / Nâng cao / Tự nhập; Sắp xếp / Gõ lại), big-tab (Kanji / Từ vựng / Ngữ pháp ở /anki, active nền cta)
  a11y      Radix Tabs: role tablist, mũi tên trái/phải, Home/End

SearchCombobox
  layout    input cao 40, viền border-input, icon kính lúp; Popover gợi ý: dòng = glyph lớn · cách đọc · ÂM HÁN VIỆT · nghĩa
  states    rỗng (placeholder), đang gõ (debounce 150ms), loading, không có kết quả, lỗi
  a11y      role combobox, aria-expanded, mũi tên chọn, Enter mở, Esc đóng; hỗ trợ IME (không tìm khi đang compose)

Dialog / AlertDialog
  layout    max-w 420 (form) / 480 (chọn loại), overlay đen 50%, rounded-lg, shadow-pop
  variants  form (Tạo sổ tay: input + Huỷ/Tạo), choice (Chọn loại Flashcard: 2 thẻ lớn icon + tiêu đề + mô tả), confirm danger (Thoát khỏi bài thi?: Tiếp tục làm / Thoát)
  a11y      focus vào phần tử đầu, trap focus, Esc đóng (trừ confirm thi: Esc = Tiếp tục làm)

Progress
  variants  bar (h-2, nền border, phần đầy accent hoặc success), slider (Ngày 1 → Ngày N, thumb accent), thin (h-1 dưới thẻ practice)
  a11y      role progressbar + aria-valuenow; slider là Radix Slider

Skeleton
  rule      mỗi route có loading.tsx vẽ đúng bố cục trang (khối xám bo góc, nhịp pulse nhẹ); không spinner toàn trang

KbdHint
  layout    dòng chữ xs on-practice-muted, phím trong <kbd> nền practice-raised
  used on   mọi chế độ học ("Space lật · Z biết · X chưa biết · C thêm deck · R nghe audio")

FuriganaToggle
  layout    Button outline sm "漢 Furigana" + icon mắt gạch; lưu cookie, áp dụng toàn trang bằng class trên <html>
  a11y      aria-pressed

EmptyState
  layout    card trắng, tiêu đề lg, mô tả sm muted, một nút primary
  used on   /anki chưa có thẻ, sổ tay trống
```

## Kanji

```
KanjiCell
  layout    ô vuông ~52px, glyph jp 24px, bg cell-nX, viền cell-nX-border, rounded-md
  states    default, hover (đậm viền, nhô shadow-raised), focus-visible, visited/seen (đậm nền, dùng ở băng chuyền ngày), selected (viền 2px success)
  a11y      <a> tới /[kanji], aria-label "日, NHẬT, ngày"

KanjiGrid
  layout    lưới auto-fill minmax(52px,1fr), gap 8, cuộn trong card; header card: "Kanji N5" + Button Flashcard / Luyện viết (chip outline) + link "Tạo file" bên phải

DrawPad
  layout    canvas vuông, lưới 2x2 nét đứt border; nút xoá, hoàn tác
  states    trống, đang vẽ, có gợi ý (hàng 10 kanji bên dưới)
  a11y      có lối khác (ô tìm kiếm) vì canvas không dùng được bằng bàn phím

StrokeOrderCard
  layout    card trắng vuông, SVG KanjiVG nét đen + số thứ tự nét đỏ nhạt; nút tròn accent góc phải dưới (mở luyện viết / animation)
  a11y      <figure> + figcaption "n nét"

KanjiAttributes
  layout    tiêu đề "字 - HÁN VIỆT" 2xl + nút sao; danh sách nhãn: giá trị (giá trị màu accent đậm); "Gợi ý cách nhớ" chữ thành phần là link

ComponentTree (sơ đồ chiết tự)
  layout    canvas rộng có toolbar 3 nút (lên chữ cha, mở tab mới, toàn màn hình); nút = chữ thành phần, cạnh nối
  states    loading, không có dữ liệu chiết tự ("Đang cập nhật")
  a11y      kèm danh sách lồng nhau (ul) đọc được bằng screen reader

WordRow
  layout    icon tay · từ (kanji tô accent) · (cách đọc có khung trọng âm) · HÁN VIỆT · nghĩa · loa; dòng chẵn nền surface-muted
  used on   chi tiết kanji, học theo ngày

KanjiPager
  layout    pill nổi góc phải dưới "‹ 字 ›"

DayStrip
  layout    nút ‹ › hai đầu, 10 KanjiCell lớn hơn (64px); footer cố định "Kiểm tra" · "Còn n chữ chưa xem"
```

## Học (nền practice)

```
PracticeShell
  layout    Card practice; góc trên: sao, cài đặt, Phóng to; thân: nội dung chế độ; dưới: KbdHint; thanh điều khiển nền practice-bar
  states    loading, đang học, hết thẻ (màn tổng kết), toàn màn hình

Flashcard
  layout    ảnh minh hoạ 128px (của mình), glyph 64px, loa; lật hiện cách đọc / nghĩa / ví dụ; mũi tên trước/sau
  controls  toggle Từ đơn / Ví dụ · nút ✗ (danger-soft) · "n / N" · nút ✓ (success-soft) · ⇄ JP→VI · lặp · tự chạy · trộn · toàn màn hình
  motion    lật 3D flip 400ms; reduced-motion: crossfade
  keys      Space lật, Z biết, X chưa biết, C thêm deck, R audio, ←/→
  a11y      mặt sau aria-live="polite" khi lật

ChoiceGrid
  layout    2x2, mỗi lựa chọn: số 1–4 nhỏ + nội dung; nền practice-raised, viền mờ
  states    default, hover, chọn đúng (viền + nền success), chọn sai (danger), khoá sau lần chọn đầu
  keys      1–4 chọn, Space tiếp, R audio; "Câu này bó tay" (bỏ qua)

RomajiInput
  layout    ô trống theo số kana (gạch dưới), input chuyển romaji → kana (wanakana), Button outline "Gợi ý (n/5)", Button cta "Kiểm tra"
  a11y      lang="ja" trên input; kết quả đọc qua aria-live

ArrangeTokens
  layout    hàng ô đáp án trống (viền nét đứt) + các mảnh từ (pill viền); click đưa vào/ra
  keys      1–9 chọn, Backspace xoá mảnh cuối, R nghe lại, Space tiếp

AudioBar
  layout    nút tròn + dải sóng + phát/lặp; tốc độ 0.5x 0.8x 1x 1.5x 2x (segmented, active highlight)

TermCard
  layout    Card practice: cột trái số thứ tự + từ xl + tag từ loại; cột phải cách đọc (gạch accent-mark ở mora trọng âm) · HÁN VIỆT (text-subtle hoa) · nghĩa; loa + menu …; dưới: ví dụ có ảnh 48px, JP, VI muted, loa

ModePicker
  layout    6 ô (Flashcard, Trắc nghiệm, Nhồi nhét, Dịch câu, Nghe đuổi, Trò chơi): icon + nhãn xs; active viền accent + chấm badge
  a11y      radiogroup; đổi ?mode= trên URL
```

## Danh sách và mục lục

```
LevelCard (Tango, Bunpo)
  layout    card cao ~120: tiêu đề nhỏ "Nhai Từ Vựng N5", "N5" display, dải band-x dưới (số lượng bold + mô tả xs, text on-band); bản Extra: viền dày band, nền trong band-soft
  states    hover nhô shadow-raised; khoá Premium (icon khoá + badge)

LessonToc
  layout    cột phải rộng lesson-toc; "Mục lục" + tên bộ + badge tiến độ "0/25" (success-soft); lưới 2 cột ô bài (tên, "n từ"); bài hiện tại viền accent + chấm; bản có chương: accordion
  mobile    thành Sheet mở từ nút "Mục lục"

LessonListItem (Bunpo)
  layout    card trắng: icon tài liệu · "第1部 第n課" xs muted · tiêu đề sm/600 · chủ đề xs · "n mẫu câu" phải + chevron
```

## Ngữ pháp

```
GrammarLegend
  layout    card trắng: dòng chip ký hiệu (N, V, A, Aい, Aな, S, TTT) mỗi chip màu pos-* + chú thích
StructureTokens
  layout    hàng chip ký hiệu + chữ (font jp) + dấu "/" "+" muted
GrammarInfoCard
  variants  Cấu trúc, Giải nghĩa, Phạm vi sử dụng, Lưu ý (mỗi loại một icon + tiêu đề xs hoa màu riêng); Card practice, lưới 2x2 ≥ md, 1 cột mobile
ExampleRow
  layout    Card practice dẹt: câu JP sm/600, dịch VI xs on-practice-muted, loa
ExerciseCard
  layout    số câu (ô vuông nền text, chữ trắng), nhãn "TIẾNG VIỆT", câu đề, "Hiện gợi ý", textarea "BẢN DỊCH CỦA BẠN (日本語)", hàng nút: Kiểm tra (primary), Xem đáp án (ghost)
  states    chưa làm, đã kiểm tra đúng/sai (diff)
ConjugationTile
  layout    ô trắng: icon màu + tên thể sm/600 + tên Nhật xs; active viền cta nền cam rất nhạt
```

## Luyện đề

```
TestLevelRow
  layout    card trắng viền màu cấp: ô vuông level-nX "N1", tên, phụ đề muted, chevron
TestSectionCard
  layout    icon trong ô nhạt · tiêu đề · tên Nhật xs · thời gian + số câu · trạng thái · Button cta "Bắt đầu →"; phần Nghe có thêm Button outline success "Nghe chép chính tả"
TestRunner (route focus, không sidebar)
  header    badge cấp · tên phần · "n/N câu" · Timer (pill viền danger, chấm đỏ, mm:ss) · "Chế độ câu hỏi" · Button primary "Nộp bài" · "Thoát"
  left      test-nav-w: danh sách 問題 (active nền accent chữ trắng), lưới số câu 6 cột (đã làm / chưa / đánh dấu) + chú thích
  main      khung đề (nền surface-muted viền), từng câu: số trong khung, câu (gạch chân từ hỏi), ChoiceGrid sáng 2x2, nút cờ đánh dấu
  states    đang làm, còn < 5 phút (timer nhấp nháy nhẹ), hết giờ (tự nộp), nộp xong → kết quả
  a11y      timer có aria-live="off" nhưng thông báo một lần ở 5 phút và 1 phút
```

## Cá nhân hoá

```
StatCard            icon màu + nhãn xs màu + số xl + chú thích xs muted (lộ trình: Đã học, Kanji, Streak, Tiến độ)
NotebookCard        icon trong ô tím nhạt + tên + "n mẫu"; hàng nút dưới: Sửa · Đổi tên · Xoá (danger)
PrintTemplateCard   ảnh xem trước A4 (render thật, không ảnh tĩnh) + tiêu đề sm/600 + mô tả xs; nhóm có thanh tiêu đề accent full-width
A4Preview           trang 210×297mm co theo khung, cuộn dọc; @media print chỉ in vùng này
PrintSidebar        "Mẫu in cùng loại" (3 thumbnail chọn), ô nhập chữ/từ, chọn nhanh N5–N1, Xoá hết, danh sách chỉnh sửa, cài đặt trang; với từ vựng: Nhập
```
