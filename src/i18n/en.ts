import type { Dict } from './vi';

export const en: Dict = {
  'nav.main': 'Main navigation', 'nav.kanji': 'Kanji', 'nav.tango': 'Tango', 'nav.bunpo': 'Bunpo', 'nav.jlpt': 'JLPT', 'nav.roadmap': 'Roadmap',
  'nav.review': 'Review', 'nav.write': 'Writing', 'nav.notebooks': 'Notebooks', 'nav.print': 'Printables', 'nav.leaderboard': 'Ranking', 'nav.settings': 'Settings', 'nav.more': 'More', 'nav.personal': 'Personal', 'nav.widget': 'Widget',

  'c.login': 'Log in', 'c.register': 'Sign up', 'c.logout': 'Log out', 'c.save': 'Save', 'c.saved': 'Saved.', 'c.cancel': 'Cancel', 'c.delete': 'Delete',
  'c.rename': 'Rename', 'c.create': 'Create', 'c.close': 'Close', 'c.check': 'Check', 'c.next': 'Next', 'c.correct': 'Correct', 'c.wrong': 'Not quite',
  'c.answer': 'Answer', 'c.skip': 'I give up', 'c.start': 'Start', 'c.restart': 'Start over', 'c.retryWrong': 'Retry {n} missed', 'c.score': '{n}/{total} correct',
  'c.loginToSave': 'Log in to save.', 'c.failed': 'Could not save. Try again.', 'c.words': '{n} words', 'c.chars': '{n} characters', 'c.kanjiLevel': 'N{n} kanji',

  'auth.loginSub': 'Keep your progress and review schedule.', 'auth.registerTitle': 'Create an account', 'auth.registerSub': 'Log in to see all content and save your progress.',
  'auth.email': 'Email', 'auth.password': 'Password', 'auth.confirm': 'Repeat password', 'auth.name': 'Display name', 'auth.nameHint': 'Optional. Shown on the leaderboard.',
  'auth.passwordHint': 'At least 8 characters.', 'auth.noAccount': 'No account yet?', 'auth.haveAccount': 'Already have an account?',

  'acc.open': 'Open account menu', 'acc.account': 'Account', 'acc.admin': 'Edit content', 'acc.streak': '{n}-day streak', 'acc.xpToday': '{n} XP today',

  'disp.title': 'Display', 'disp.theme': 'Theme', 'disp.light': 'Light', 'disp.dark': 'Dark', 'disp.system': 'System', 'disp.language': 'Language',
  'disp.furigana': 'Furigana', 'disp.on': 'On', 'disp.off': 'Off',

  'mode.list': 'List', 'mode.flashcard': 'Flashcards', 'mode.quiz': 'Quiz', 'mode.cram': 'Cram', 'mode.cloze': 'Fill in', 'mode.listen': 'Listening', 'mode.game': 'Game',
  'cram.reading': 'Reading', 'cram.hanviet': 'Sino-Vietnamese', 'cram.placeReading': 'Type romaji, converted to kana', 'cram.placeHanviet': 'Type the Sino-Vietnamese reading (accents optional)',
  'cram.hint': 'Hint ({n}/{max})', 'cram.note': 'Missed words come back at the end until you get them right. Turn off any Vietnamese input method while typing romaji.', 'cram.left': '{n} words left',
  'cloze.title': 'Choose the word that fills the blank', 'sent.none': 'This lesson has no suitable example sentences yet.',
  'listen.title': 'Listen and rebuild the sentence', 'listen.arrange': 'Arrange', 'listen.type': 'Type', 'listen.play': 'Play', 'listen.speed': 'Speed', 'listen.empty': 'Tap the chunks below in the order you hear them',
  'listen.place': 'Type what you hear (kana or kanji)', 'listen.noVoice': 'This browser has no Japanese voice. Install one in your system settings and reload the page.',

  'lb.title': 'Leaderboard', 'lb.sub': 'XP from reviews, practice, tests and kanji study. Weeks start on Monday (Vietnam time).', 'lb.week': 'This week', 'lb.month': 'This month', 'lb.all': 'All time',
  'lb.empty': 'Nobody has scored in this period yet.', 'lb.you': 'you',

  'set.profile': 'Profile', 'set.timezone': 'Time zone', 'set.timezoneHint': 'Used to count your daily streak.', 'set.best': 'Longest streak', 'set.total': 'Total XP', 'set.streak': 'Current streak', 'set.today': 'XP today',

  'home.lookup': 'Look up kanji', 'home.draw': 'Or draw it', 'home.title': 'Kanji by JLPT level', 'home.sub': 'Pick a character to see strokes and readings and add it to review.', 'home.radicals': 'Radicals', 'home.roadmap': 'Roadmap: 10 a day',
  'tango.title': 'JLPT vocabulary', 'tango.alphabet': 'Kana chart', 'bunpo.title': 'JLPT grammar', 'bunpo.conjugation': 'Conjugation', 'bunpo.sentence': 'Sentence analysis', 'bunpo.particles': 'Particles',
  'jlpt.title': 'JLPT practice tests', 'road.title': 'Kanji roadmap', 'road.days': 'Days done', 'road.kanji': 'Kanji seen', 'road.progress': 'Progress', 'road.streak': 'Day streak',
  'rev.due': 'Due', 'rev.new': 'New', 'rev.total': 'All cards', 'rev.show': 'Show answer', 'rev.words': 'Vocabulary', 'rev.grammar': 'Grammar',
};
