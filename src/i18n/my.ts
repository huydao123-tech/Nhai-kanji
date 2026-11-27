import type { Dict } from './vi';

export const my: Dict = {
  'nav.main': 'ပင်မမီနူး', 'nav.kanji': 'ခန်းဂျီး', 'nav.tango': 'ဝေါဟာရ', 'nav.bunpo': 'သဒ္ဒါ', 'nav.jlpt': 'JLPT', 'nav.roadmap': 'အစီအစဉ်',
  'nav.review': 'ပြန်လည်လေ့လာ', 'nav.write': 'ရေးကျင့်', 'nav.notebooks': 'မှတ်စု', 'nav.print': 'ပုံနှိပ်', 'nav.leaderboard': 'အဆင့်', 'nav.settings': 'ဆက်တင်', 'nav.more': 'ပိုမို', 'nav.personal': 'ကိုယ်ပိုင်', 'nav.widget': 'ဝစ်ဂျက်',

  'c.login': 'ဝင်ရန်', 'c.register': 'စာရင်းသွင်းရန်', 'c.logout': 'ထွက်ရန်', 'c.save': 'သိမ်းရန်', 'c.saved': 'သိမ်းပြီးပါပြီ။', 'c.cancel': 'မလုပ်တော့ပါ', 'c.delete': 'ဖျက်ရန်',
  'c.rename': 'အမည်ပြောင်းရန်', 'c.create': 'ဖန်တီးရန်', 'c.close': 'ပိတ်ရန်', 'c.check': 'စစ်ဆေးရန်', 'c.next': 'နောက်တစ်ခု', 'c.correct': 'မှန်ပါသည်', 'c.wrong': 'မမှန်သေးပါ',
  'c.answer': 'အဖြေ', 'c.skip': 'မသိပါ', 'c.start': 'စတင်ရန်', 'c.restart': 'အစမှပြန်လုပ်ရန်', 'c.retryWrong': 'မှားသော {n} ခု ပြန်လုပ်ရန်', 'c.score': '{total} ခုတွင် {n} ခုမှန်',
  'c.loginToSave': 'သိမ်းရန် ဝင်ပါ။', 'c.failed': 'မသိမ်းနိုင်ပါ။ ထပ်စမ်းပါ။', 'c.words': 'စကားလုံး {n} လုံး', 'c.chars': 'စာလုံး {n} လုံး', 'c.kanjiLevel': 'N{n} ခန်းဂျီး',

  'auth.loginSub': 'တိုးတက်မှုနှင့် ပြန်လည်လေ့လာချိန်ကို သိမ်းပါ။', 'auth.registerTitle': 'အကောင့်ဖွင့်ရန်', 'auth.registerSub': 'အားလုံးကြည့်ရန်နှင့် တိုးတက်မှုသိမ်းရန် ဝင်ပါ။',
  'auth.email': 'အီးမေးလ်', 'auth.password': 'စကားဝှက်', 'auth.confirm': 'စကားဝှက် ထပ်ရိုက်ပါ', 'auth.name': 'ပြသမည့်အမည်', 'auth.nameHint': 'မဖြည့်လည်းရသည်။ အဆင့်ဇယားတွင် ပေါ်မည်။',
  'auth.passwordHint': 'အနည်းဆုံး ၈ လုံး။', 'auth.noAccount': 'အကောင့်မရှိသေးဘူးလား။', 'auth.haveAccount': 'အကောင့်ရှိပြီးပြီလား။',

  'acc.open': 'အကောင့်မီနူးဖွင့်ရန်', 'acc.account': 'အကောင့်', 'acc.admin': 'အကြောင်းအရာပြင်ရန်', 'acc.streak': '{n} ရက်ဆက်တိုက်', 'acc.xpToday': 'ယနေ့ {n} XP',

  'disp.title': 'ပြသမှု', 'disp.theme': 'အပြင်အဆင်', 'disp.light': 'အလင်း', 'disp.dark': 'အမှောင်', 'disp.system': 'စနစ်အတိုင်း', 'disp.language': 'ဘာသာစကား',
  'disp.furigana': 'ဖူရိဂန', 'disp.on': 'ဖွင့်', 'disp.off': 'ပိတ်',

  'mode.list': 'စာရင်း', 'mode.flashcard': 'ဖလက်ရှ်ကတ်', 'mode.quiz': 'ဉာဏ်စမ်း', 'mode.cram': 'အလွတ်ကျက်', 'mode.cloze': 'ကွက်လပ်ဖြည့်', 'mode.listen': 'နားထောင်', 'mode.game': 'ဂိမ်း',
  'cram.reading': 'အသံထွက်', 'cram.hanviet': 'ဟန်-ဗီယက်', 'cram.placeReading': 'ရိုမာဂျီရိုက်ပါ၊ ခနဖြစ်သွားမည်', 'cram.placeHanviet': 'ဟန်-ဗီယက်အသံ ရိုက်ပါ',
  'cram.hint': 'အရိပ်အမြွက် ({n}/{max})', 'cram.note': 'မှားသောစကားလုံးများ မှန်သည်အထိ နောက်ဆုံးတွင် ပြန်ပေါ်မည်။', 'cram.left': 'စကားလုံး {n} လုံးကျန်',
  'cloze.title': 'ကွက်လပ်အတွက် စကားလုံးရွေးပါ', 'sent.none': 'ဤသင်ခန်းစာတွင် သင့်တော်သော ဥပမာဝါကျ မရှိသေးပါ။',
  'listen.title': 'နားထောင်ပြီး ဝါကျပြန်စီပါ', 'listen.arrange': 'စီရန်', 'listen.type': 'ရိုက်ရန်', 'listen.play': 'ဖွင့်ရန်', 'listen.speed': 'အမြန်နှုန်း', 'listen.empty': 'ကြားရသည့်အစဉ်အတိုင်း အောက်ပါအပိုင်းများကို နှိပ်ပါ',
  'listen.place': 'ကြားရသည်ကို ရိုက်ပါ (ခန သို့မဟုတ် ခန်းဂျီး)', 'listen.noVoice': 'ဤဘရောက်ဇာတွင် ဂျပန်အသံမရှိပါ။ စနစ်ဆက်တင်တွင် ထည့်ပြီး စာမျက်နှာပြန်ဖွင့်ပါ။',

  'lb.title': 'အဆင့်ဇယား', 'lb.sub': 'ပြန်လည်လေ့လာခြင်း၊ လေ့ကျင့်ခြင်း၊ စာမေးပွဲနှင့် ခန်းဂျီးမှ XP။ ရက်သတ္တပတ်ကို တနင်္လာနေ့တွင် စသည် (ဗီယက်နမ်အချိန်)။', 'lb.week': 'ဤအပတ်', 'lb.month': 'ဤလ', 'lb.all': 'အားလုံး',
  'lb.empty': 'ဤကာလတွင် အမှတ်ရသူ မရှိသေးပါ။', 'lb.you': 'သင်',

  'set.profile': 'ပရိုဖိုင်', 'set.timezone': 'အချိန်ဇုန်', 'set.timezoneHint': 'ဆက်တိုက်ရက် ရေတွက်ရန် သုံးသည်။', 'set.best': 'အရှည်ဆုံး', 'set.total': 'စုစုပေါင်း XP', 'set.streak': 'လက်ရှိဆက်တိုက်', 'set.today': 'ယနေ့ XP',

  'home.lookup': 'ခန်းဂျီးရှာရန်', 'home.draw': 'သို့မဟုတ် ဆွဲပါ', 'home.title': 'JLPT အဆင့်အလိုက် ခန်းဂျီး', 'home.sub': 'စာလုံးရွေးပြီး ရေးနည်းနှင့် အသံထွက်ကို ကြည့်ပါ။', 'home.radicals': 'အခြေခံစာလုံး', 'home.roadmap': 'တစ်ရက် ၁၀ လုံး',
  'tango.title': 'JLPT ဝေါဟာရ', 'tango.alphabet': 'ခနဇယား', 'bunpo.title': 'JLPT သဒ္ဒါ', 'bunpo.conjugation': 'ကြိယာပုံစံ', 'bunpo.sentence': 'ဝါကျခွဲခြမ်း', 'bunpo.particles': 'ဝိဘတ်',
  'jlpt.title': 'JLPT လေ့ကျင့်စာမေးပွဲ', 'road.title': 'ခန်းဂျီးအစီအစဉ်', 'road.days': 'လေ့လာပြီးရက်', 'road.kanji': 'ကြည့်ပြီးခန်းဂျီး', 'road.progress': 'တိုးတက်မှု', 'road.streak': 'ဆက်တိုက်ရက်',
  'rev.due': 'ပြန်ကြည့်ရန်', 'rev.new': 'အသစ်', 'rev.total': 'ကတ်အားလုံး', 'rev.show': 'အဖြေပြရန်', 'rev.words': 'ဝေါဟာရ', 'rev.grammar': 'သဒ္ဒါ',
};
