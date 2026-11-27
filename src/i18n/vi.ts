// Từ điển gốc: mọi khoá khai báo ở đây, các ngôn ngữ khác phải đủ khoá (kiểm tra bằng kiểu).
export const vi = {
  'nav.main': 'Điều hướng chính', 'nav.kanji': 'Kanji', 'nav.tango': 'Tango', 'nav.bunpo': 'Bunpo', 'nav.jlpt': 'JLPT', 'nav.roadmap': 'Lộ trình',
  'nav.review': 'Ôn tập', 'nav.write': 'Luyện viết', 'nav.notebooks': 'Sổ tay', 'nav.print': 'Tạo file', 'nav.leaderboard': 'Xếp hạng', 'nav.settings': 'Cài đặt', 'nav.more': 'Thêm', 'nav.personal': 'Cá nhân hoá', 'nav.widget': 'Widget',

  'c.login': 'Đăng nhập', 'c.register': 'Đăng ký', 'c.logout': 'Đăng xuất', 'c.save': 'Lưu', 'c.saved': 'Đã lưu.', 'c.cancel': 'Huỷ', 'c.delete': 'Xoá',
  'c.rename': 'Đổi tên', 'c.create': 'Tạo', 'c.close': 'Đóng', 'c.check': 'Kiểm tra', 'c.next': 'Câu tiếp', 'c.correct': 'Chính xác', 'c.wrong': 'Chưa đúng',
  'c.answer': 'Đáp án', 'c.skip': 'Câu này bó tay', 'c.start': 'Bắt đầu', 'c.restart': 'Làm lại từ đầu', 'c.retryWrong': 'Làm lại {n} câu sai', 'c.score': 'Đúng {n}/{total} câu',
  'c.loginToSave': 'Đăng nhập để lưu.', 'c.failed': 'Không lưu được, thử lại.', 'c.words': '{n} từ', 'c.chars': '{n} chữ', 'c.kanjiLevel': 'Kanji N{n}',

  'auth.loginSub': 'Lưu tiến độ học và lịch ôn tập.', 'auth.registerTitle': 'Tạo tài khoản', 'auth.registerSub': 'Đăng nhập để xem toàn bộ nội dung và lưu tiến độ học.',
  'auth.email': 'Email', 'auth.password': 'Mật khẩu', 'auth.confirm': 'Nhập lại mật khẩu', 'auth.name': 'Tên hiển thị', 'auth.nameHint': 'Không bắt buộc. Hiện trên bảng xếp hạng.',
  'auth.passwordHint': 'Ít nhất 8 ký tự.', 'auth.noAccount': 'Chưa có tài khoản?', 'auth.haveAccount': 'Đã có tài khoản?',

  'acc.open': 'Mở menu tài khoản', 'acc.account': 'Tài khoản', 'acc.admin': 'Soạn nội dung', 'acc.streak': '{n} ngày liên tiếp', 'acc.xpToday': '{n} XP hôm nay',

  'disp.title': 'Hiển thị', 'disp.theme': 'Giao diện', 'disp.light': 'Sáng', 'disp.dark': 'Tối', 'disp.system': 'Theo máy', 'disp.language': 'Ngôn ngữ',
  'disp.furigana': 'Furigana', 'disp.on': 'Bật', 'disp.off': 'Tắt',

  'mode.list': 'Danh sách', 'mode.flashcard': 'Flashcard', 'mode.quiz': 'Trắc nghiệm', 'mode.cram': 'Nhồi nhét', 'mode.cloze': 'Dịch câu', 'mode.listen': 'Nghe đuổi', 'mode.game': 'Trò chơi',
  'cram.reading': 'Cách đọc', 'cram.hanviet': 'Âm Hán', 'cram.placeReading': 'Gõ romaji, tự chuyển sang kana', 'cram.placeHanviet': 'Gõ âm Hán Việt (không cần dấu)',
  'cram.hint': 'Gợi ý ({n}/{max})', 'cram.note': 'Từ sai sẽ quay lại cuối lượt cho tới khi đúng. Tắt bộ gõ tiếng Việt khi gõ romaji.', 'cram.left': 'Còn {n} từ',
  'cloze.title': 'Chọn từ điền vào chỗ trống', 'sent.none': 'Bài này chưa có câu ví dụ phù hợp.',
  'listen.title': 'Nghe và dựng lại câu', 'listen.arrange': 'Sắp xếp', 'listen.type': 'Gõ lại', 'listen.play': 'Phát', 'listen.speed': 'Tốc độ', 'listen.empty': 'Bấm các cụm bên dưới theo thứ tự nghe được',
  'listen.place': 'Gõ câu nghe được (kana hoặc kanji)', 'listen.noVoice': 'Trình duyệt này không có giọng đọc tiếng Nhật. Cài giọng tiếng Nhật trong cài đặt hệ điều hành rồi tải lại trang.',

  'lb.title': 'Bảng xếp hạng', 'lb.sub': 'Điểm XP từ ôn tập, luyện tập, làm đề và học kanji. Tuần tính từ thứ Hai (giờ Việt Nam).', 'lb.week': 'Tuần này', 'lb.month': 'Tháng này', 'lb.all': 'Tất cả',
  'lb.empty': 'Chưa có ai ghi điểm trong thời gian này.', 'lb.you': 'bạn',

  'set.profile': 'Hồ sơ', 'set.timezone': 'Múi giờ', 'set.timezoneHint': 'Dùng để tính ngày học liên tiếp.', 'set.best': 'Chuỗi dài nhất', 'set.total': 'Tổng XP', 'set.streak': 'Chuỗi hiện tại', 'set.today': 'XP hôm nay',

  'home.lookup': 'Tra kanji', 'home.draw': 'Hoặc vẽ kanji', 'home.title': 'Kanji theo cấp JLPT', 'home.sub': 'Chọn một chữ để xem cách viết, âm đọc và thêm vào ôn tập.', 'home.radicals': 'Bộ thủ', 'home.roadmap': 'Lộ trình 10 chữ/ngày',
  'tango.title': 'Từ vựng JLPT', 'tango.alphabet': 'Bảng chữ cái kana', 'bunpo.title': 'Ngữ pháp JLPT', 'bunpo.conjugation': 'Chia thể', 'bunpo.sentence': 'Phân tích câu', 'bunpo.particles': 'Trợ từ',
  'jlpt.title': 'Luyện đề JLPT', 'road.title': 'Lộ trình học kanji', 'road.days': 'Ngày đã học', 'road.kanji': 'Kanji đã học', 'road.progress': 'Tiến độ', 'road.streak': 'Ngày liên tiếp',
  'rev.due': 'Đến hạn', 'rev.new': 'Thẻ mới', 'rev.total': 'Tổng số thẻ', 'rev.show': 'Hiện đáp án', 'rev.words': 'Từ vựng', 'rev.grammar': 'Ngữ pháp',
} as const;

export type Key = keyof typeof vi;
export type Dict = Record<Key, string>;
