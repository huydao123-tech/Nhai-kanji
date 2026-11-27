import type { Dict } from './vi';

export const id: Dict = {
  'nav.main': 'Navigasi utama', 'nav.kanji': 'Kanji', 'nav.tango': 'Kosakata', 'nav.bunpo': 'Tata bahasa', 'nav.jlpt': 'JLPT', 'nav.roadmap': 'Rencana',
  'nav.review': 'Ulangan', 'nav.write': 'Menulis', 'nav.notebooks': 'Catatan', 'nav.print': 'Cetak', 'nav.leaderboard': 'Peringkat', 'nav.settings': 'Pengaturan', 'nav.more': 'Lainnya', 'nav.personal': 'Pribadi', 'nav.widget': 'Widget',

  'c.login': 'Masuk', 'c.register': 'Daftar', 'c.logout': 'Keluar', 'c.save': 'Simpan', 'c.saved': 'Tersimpan.', 'c.cancel': 'Batal', 'c.delete': 'Hapus',
  'c.rename': 'Ganti nama', 'c.create': 'Buat', 'c.close': 'Tutup', 'c.check': 'Periksa', 'c.next': 'Berikutnya', 'c.correct': 'Benar', 'c.wrong': 'Belum tepat',
  'c.answer': 'Jawaban', 'c.skip': 'Saya menyerah', 'c.start': 'Mulai', 'c.restart': 'Ulangi dari awal', 'c.retryWrong': 'Ulangi {n} yang salah', 'c.score': 'Benar {n}/{total}',
  'c.loginToSave': 'Masuk untuk menyimpan.', 'c.failed': 'Gagal menyimpan. Coba lagi.', 'c.words': '{n} kata', 'c.chars': '{n} huruf', 'c.kanjiLevel': 'Kanji N{n}',

  'auth.loginSub': 'Simpan kemajuan dan jadwal ulangan.', 'auth.registerTitle': 'Buat akun', 'auth.registerSub': 'Masuk untuk melihat semua konten dan menyimpan kemajuan.',
  'auth.email': 'Email', 'auth.password': 'Kata sandi', 'auth.confirm': 'Ulangi kata sandi', 'auth.name': 'Nama tampilan', 'auth.nameHint': 'Opsional. Ditampilkan di papan peringkat.',
  'auth.passwordHint': 'Minimal 8 karakter.', 'auth.noAccount': 'Belum punya akun?', 'auth.haveAccount': 'Sudah punya akun?',

  'acc.open': 'Buka menu akun', 'acc.account': 'Akun', 'acc.admin': 'Sunting konten', 'acc.streak': '{n} hari beruntun', 'acc.xpToday': '{n} XP hari ini',

  'disp.title': 'Tampilan', 'disp.theme': 'Tema', 'disp.light': 'Terang', 'disp.dark': 'Gelap', 'disp.system': 'Ikuti sistem', 'disp.language': 'Bahasa',
  'disp.furigana': 'Furigana', 'disp.on': 'Nyala', 'disp.off': 'Mati',

  'mode.list': 'Daftar', 'mode.flashcard': 'Kartu', 'mode.quiz': 'Kuis', 'mode.cram': 'Hafalan', 'mode.cloze': 'Isi kalimat', 'mode.listen': 'Menyimak', 'mode.game': 'Permainan',
  'cram.reading': 'Cara baca', 'cram.hanviet': 'Sino-Vietnam', 'cram.placeReading': 'Ketik romaji, otomatis jadi kana', 'cram.placeHanviet': 'Ketik bacaan Sino-Vietnam (tanpa aksen boleh)',
  'cram.hint': 'Petunjuk ({n}/{max})', 'cram.note': 'Kata yang salah akan muncul lagi di akhir sampai benar.', 'cram.left': 'Sisa {n} kata',
  'cloze.title': 'Pilih kata untuk mengisi bagian kosong', 'sent.none': 'Pelajaran ini belum punya contoh kalimat yang cocok.',
  'listen.title': 'Dengarkan dan susun kalimat', 'listen.arrange': 'Susun', 'listen.type': 'Ketik', 'listen.play': 'Putar', 'listen.speed': 'Kecepatan', 'listen.empty': 'Ketuk potongan di bawah sesuai urutan yang didengar',
  'listen.place': 'Ketik yang didengar (kana atau kanji)', 'listen.noVoice': 'Peramban ini tidak punya suara bahasa Jepang. Pasang di pengaturan sistem lalu muat ulang halaman.',

  'lb.title': 'Papan peringkat', 'lb.sub': 'XP dari ulangan, latihan, tes, dan belajar kanji. Minggu dimulai Senin (waktu Vietnam).', 'lb.week': 'Minggu ini', 'lb.month': 'Bulan ini', 'lb.all': 'Semua',
  'lb.empty': 'Belum ada yang mendapat poin pada periode ini.', 'lb.you': 'Anda',

  'set.profile': 'Profil', 'set.timezone': 'Zona waktu', 'set.timezoneHint': 'Dipakai untuk menghitung hari beruntun.', 'set.best': 'Beruntun terpanjang', 'set.total': 'Total XP', 'set.streak': 'Beruntun saat ini', 'set.today': 'XP hari ini',

  'home.lookup': 'Cari kanji', 'home.draw': 'Atau gambar kanji', 'home.title': 'Kanji menurut level JLPT', 'home.sub': 'Pilih satu huruf untuk melihat goresan, bacaan, dan menambahkannya ke ulangan.', 'home.radicals': 'Radikal', 'home.roadmap': 'Rencana 10 per hari',
  'tango.title': 'Kosakata JLPT', 'tango.alphabet': 'Tabel kana', 'bunpo.title': 'Tata bahasa JLPT', 'bunpo.conjugation': 'Konjugasi', 'bunpo.sentence': 'Analisis kalimat', 'bunpo.particles': 'Partikel',
  'jlpt.title': 'Latihan tes JLPT', 'road.title': 'Rencana belajar kanji', 'road.days': 'Hari selesai', 'road.kanji': 'Kanji dilihat', 'road.progress': 'Kemajuan', 'road.streak': 'Hari beruntun',
  'rev.due': 'Jatuh tempo', 'rev.new': 'Kartu baru', 'rev.total': 'Semua kartu', 'rev.show': 'Lihat jawaban', 'rev.words': 'Kosakata', 'rev.grammar': 'Tata bahasa',
};
