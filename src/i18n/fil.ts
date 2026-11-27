import type { Dict } from './vi';

export const fil: Dict = {
  'nav.main': 'Pangunahing menu', 'nav.kanji': 'Kanji', 'nav.tango': 'Bokabularyo', 'nav.bunpo': 'Gramatika', 'nav.jlpt': 'JLPT', 'nav.roadmap': 'Plano',
  'nav.review': 'Balik-aral', 'nav.write': 'Pagsulat', 'nav.notebooks': 'Kuwaderno', 'nav.print': 'I-print', 'nav.leaderboard': 'Ranggo', 'nav.settings': 'Settings', 'nav.more': 'Iba pa', 'nav.personal': 'Personal', 'nav.widget': 'Widget',

  'c.login': 'Mag-log in', 'c.register': 'Mag-sign up', 'c.logout': 'Mag-log out', 'c.save': 'I-save', 'c.saved': 'Na-save na.', 'c.cancel': 'Kanselahin', 'c.delete': 'Burahin',
  'c.rename': 'Palitan ang pangalan', 'c.create': 'Gumawa', 'c.close': 'Isara', 'c.check': 'Suriin', 'c.next': 'Susunod', 'c.correct': 'Tama', 'c.wrong': 'Hindi pa tama',
  'c.answer': 'Sagot', 'c.skip': 'Suko na ako', 'c.start': 'Simulan', 'c.restart': 'Ulitin mula simula', 'c.retryWrong': 'Ulitin ang {n} mali', 'c.score': '{n}/{total} ang tama',
  'c.loginToSave': 'Mag-log in para ma-save.', 'c.failed': 'Hindi na-save. Subukan ulit.', 'c.words': '{n} salita', 'c.chars': '{n} titik', 'c.kanjiLevel': 'Kanji N{n}',

  'auth.loginSub': 'I-save ang progreso at iskedyul ng balik-aral.', 'auth.registerTitle': 'Gumawa ng account', 'auth.registerSub': 'Mag-log in para makita ang lahat at ma-save ang progreso.',
  'auth.email': 'Email', 'auth.password': 'Password', 'auth.confirm': 'Ulitin ang password', 'auth.name': 'Pangalang ipapakita', 'auth.nameHint': 'Opsyonal. Makikita sa leaderboard.',
  'auth.passwordHint': 'Hindi bababa sa 8 karakter.', 'auth.noAccount': 'Wala pang account?', 'auth.haveAccount': 'May account na?',

  'acc.open': 'Buksan ang menu ng account', 'acc.account': 'Account', 'acc.admin': 'I-edit ang nilalaman', 'acc.streak': '{n} araw na sunod-sunod', 'acc.xpToday': '{n} XP ngayon',

  'disp.title': 'Itsura', 'disp.theme': 'Tema', 'disp.light': 'Maliwanag', 'disp.dark': 'Madilim', 'disp.system': 'Ayon sa system', 'disp.language': 'Wika',
  'disp.furigana': 'Furigana', 'disp.on': 'Bukas', 'disp.off': 'Sarado',

  'mode.list': 'Listahan', 'mode.flashcard': 'Flashcard', 'mode.quiz': 'Pagsusulit', 'mode.cram': 'Kabisado', 'mode.cloze': 'Punan', 'mode.listen': 'Pakikinig', 'mode.game': 'Laro',
  'cram.reading': 'Basa', 'cram.hanviet': 'Sino-Vietnamese', 'cram.placeReading': 'Mag-type ng romaji, magiging kana', 'cram.placeHanviet': 'I-type ang Sino-Vietnamese (kahit walang tuldik)',
  'cram.hint': 'Pahiwatig ({n}/{max})', 'cram.note': 'Babalik sa dulo ang mga maling salita hanggang maging tama.', 'cram.left': '{n} salita pa',
  'cloze.title': 'Piliin ang salitang pupuno sa patlang', 'sent.none': 'Wala pang angkop na halimbawang pangungusap dito.',
  'listen.title': 'Makinig at buuin ang pangungusap', 'listen.arrange': 'Ayusin', 'listen.type': 'I-type', 'listen.play': 'I-play', 'listen.speed': 'Bilis', 'listen.empty': 'Pindutin ang mga bahagi ayon sa narinig',
  'listen.place': 'I-type ang narinig (kana o kanji)', 'listen.noVoice': 'Walang boses na Hapones ang browser na ito. Mag-install sa system settings at i-reload ang page.',

  'lb.title': 'Leaderboard', 'lb.sub': 'XP mula sa balik-aral, ensayo, pagsusulit at kanji. Nagsisimula ang linggo sa Lunes (oras ng Vietnam).', 'lb.week': 'Ngayong linggo', 'lb.month': 'Ngayong buwan', 'lb.all': 'Lahat',
  'lb.empty': 'Wala pang nakapuntos sa panahong ito.', 'lb.you': 'ikaw',

  'set.profile': 'Profile', 'set.timezone': 'Time zone', 'set.timezoneHint': 'Ginagamit sa pagbilang ng sunod-sunod na araw.', 'set.best': 'Pinakamahaba', 'set.total': 'Kabuuang XP', 'set.streak': 'Kasalukuyan', 'set.today': 'XP ngayon',

  'home.lookup': 'Maghanap ng kanji', 'home.draw': 'O iguhit ang kanji', 'home.title': 'Kanji ayon sa antas ng JLPT', 'home.sub': 'Pumili ng titik para makita ang guhit at basa, at idagdag sa balik-aral.', 'home.radicals': 'Radikal', 'home.roadmap': 'Plano: 10 bawat araw',
  'tango.title': 'Bokabularyo ng JLPT', 'tango.alphabet': 'Talaan ng kana', 'bunpo.title': 'Gramatika ng JLPT', 'bunpo.conjugation': 'Konjugasyon', 'bunpo.sentence': 'Suri ng pangungusap', 'bunpo.particles': 'Partikula',
  'jlpt.title': 'Ensayong pagsusulit JLPT', 'road.title': 'Plano sa kanji', 'road.days': 'Araw na tapos', 'road.kanji': 'Kanji na nakita', 'road.progress': 'Progreso', 'road.streak': 'Sunod na araw',
  'rev.due': 'Dapat balikan', 'rev.new': 'Bago', 'rev.total': 'Lahat ng card', 'rev.show': 'Ipakita ang sagot', 'rev.words': 'Bokabularyo', 'rev.grammar': 'Gramatika',
};
