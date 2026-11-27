import type { Dict } from './vi';

export const ne: Dict = {
  'nav.main': 'मुख्य मेनु', 'nav.kanji': 'कान्जी', 'nav.tango': 'शब्द', 'nav.bunpo': 'व्याकरण', 'nav.jlpt': 'JLPT', 'nav.roadmap': 'योजना',
  'nav.review': 'पुनरावलोकन', 'nav.write': 'लेखन', 'nav.notebooks': 'नोटबुक', 'nav.print': 'छपाई', 'nav.leaderboard': 'श्रेणी', 'nav.settings': 'सेटिङ', 'nav.more': 'थप', 'nav.personal': 'व्यक्तिगत', 'nav.widget': 'विजेट',

  'c.login': 'लग इन', 'c.register': 'खाता खोल्नुहोस्', 'c.logout': 'लग आउट', 'c.save': 'सुरक्षित गर्नुहोस्', 'c.saved': 'सुरक्षित भयो।', 'c.cancel': 'रद्द', 'c.delete': 'मेटाउनुहोस्',
  'c.rename': 'नाम फेर्नुहोस्', 'c.create': 'बनाउनुहोस्', 'c.close': 'बन्द', 'c.check': 'जाँच्नुहोस्', 'c.next': 'अर्को', 'c.correct': 'सही', 'c.wrong': 'मिलेन',
  'c.answer': 'उत्तर', 'c.skip': 'थाहा छैन', 'c.start': 'सुरु', 'c.restart': 'सुरुदेखि फेरि', 'c.retryWrong': 'गलत {n} फेरि', 'c.score': '{total} मध्ये {n} सही',
  'c.loginToSave': 'सुरक्षित गर्न लग इन गर्नुहोस्।', 'c.failed': 'सुरक्षित भएन। फेरि प्रयास गर्नुहोस्।', 'c.words': '{n} शब्द', 'c.chars': '{n} अक्षर', 'c.kanjiLevel': 'N{n} कान्जी',

  'auth.loginSub': 'प्रगति र पुनरावलोकन तालिका सुरक्षित राख्नुहोस्।', 'auth.registerTitle': 'खाता बनाउनुहोस्', 'auth.registerSub': 'सबै सामग्री हेर्न र प्रगति सुरक्षित गर्न लग इन गर्नुहोस्।',
  'auth.email': 'इमेल', 'auth.password': 'पासवर्ड', 'auth.confirm': 'पासवर्ड फेरि', 'auth.name': 'देखिने नाम', 'auth.nameHint': 'ऐच्छिक। श्रेणी सूचीमा देखिन्छ।',
  'auth.passwordHint': 'कम्तीमा ८ अक्षर।', 'auth.noAccount': 'खाता छैन?', 'auth.haveAccount': 'खाता छ?',

  'acc.open': 'खाता मेनु खोल्नुहोस्', 'acc.account': 'खाता', 'acc.admin': 'सामग्री सम्पादन', 'acc.streak': 'लगातार {n} दिन', 'acc.xpToday': 'आज {n} XP',

  'disp.title': 'देखावट', 'disp.theme': 'थिम', 'disp.light': 'उज्यालो', 'disp.dark': 'अँध्यारो', 'disp.system': 'प्रणाली अनुसार', 'disp.language': 'भाषा',
  'disp.furigana': 'फुरिगाना', 'disp.on': 'खुला', 'disp.off': 'बन्द',

  'mode.list': 'सूची', 'mode.flashcard': 'फ्ल्यासकार्ड', 'mode.quiz': 'क्विज', 'mode.cram': 'कण्ठ', 'mode.cloze': 'खाली ठाउँ', 'mode.listen': 'सुनाइ', 'mode.game': 'खेल',
  'cram.reading': 'उच्चारण', 'cram.hanviet': 'हान-भियत', 'cram.placeReading': 'रोमाजी टाइप गर्नुहोस्, काना हुन्छ', 'cram.placeHanviet': 'हान-भियत उच्चारण टाइप गर्नुहोस्',
  'cram.hint': 'संकेत ({n}/{max})', 'cram.note': 'गलत शब्द सही नहुँदासम्म अन्त्यमा फेरि आउँछन्।', 'cram.left': '{n} शब्द बाँकी',
  'cloze.title': 'खाली ठाउँमा मिल्ने शब्द छान्नुहोस्', 'sent.none': 'यस पाठमा उपयुक्त उदाहरण वाक्य छैन।',
  'listen.title': 'सुनेर वाक्य मिलाउनुहोस्', 'listen.arrange': 'मिलाउने', 'listen.type': 'टाइप', 'listen.play': 'बजाउनुहोस्', 'listen.speed': 'गति', 'listen.empty': 'सुनेको क्रममा तलका टुक्रा थिच्नुहोस्',
  'listen.place': 'सुनेको वाक्य टाइप गर्नुहोस् (काना वा कान्जी)', 'listen.noVoice': 'यो ब्राउजरमा जापानी आवाज छैन। प्रणाली सेटिङमा राखेर पृष्ठ फेरि खोल्नुहोस्।',

  'lb.title': 'श्रेणी सूची', 'lb.sub': 'पुनरावलोकन, अभ्यास, परीक्षा र कान्जी अध्ययनबाट XP। हप्ता सोमबारबाट सुरु (भियतनाम समय)।', 'lb.week': 'यो हप्ता', 'lb.month': 'यो महिना', 'lb.all': 'सबै',
  'lb.empty': 'यस अवधिमा कसैको अंक छैन।', 'lb.you': 'तपाईं',

  'set.profile': 'प्रोफाइल', 'set.timezone': 'समय क्षेत्र', 'set.timezoneHint': 'लगातार दिन गन्न प्रयोग हुन्छ।', 'set.best': 'सबैभन्दा लामो', 'set.total': 'जम्मा XP', 'set.streak': 'हालको लगातार', 'set.today': 'आजको XP',

  'home.lookup': 'कान्जी खोज्नुहोस्', 'home.draw': 'वा कोर्नुहोस्', 'home.title': 'JLPT तह अनुसार कान्जी', 'home.sub': 'अक्षर छानेर लेख्ने तरिका र उच्चारण हेर्नुहोस्।', 'home.radicals': 'मूल अंश', 'home.roadmap': 'दिनमा १० अक्षर',
  'tango.title': 'JLPT शब्दावली', 'tango.alphabet': 'काना तालिका', 'bunpo.title': 'JLPT व्याकरण', 'bunpo.conjugation': 'क्रिया रूप', 'bunpo.sentence': 'वाक्य विश्लेषण', 'bunpo.particles': 'निपात',
  'jlpt.title': 'JLPT अभ्यास परीक्षा', 'road.title': 'कान्जी योजना', 'road.days': 'पढेका दिन', 'road.kanji': 'हेरेका कान्जी', 'road.progress': 'प्रगति', 'road.streak': 'लगातार दिन',
  'rev.due': 'समय भएको', 'rev.new': 'नयाँ', 'rev.total': 'जम्मा कार्ड', 'rev.show': 'उत्तर हेर्नुहोस्', 'rev.words': 'शब्द', 'rev.grammar': 'व्याकरण',
};
