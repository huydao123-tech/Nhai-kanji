import type { Dict } from './vi';

export const ko: Dict = {
  'nav.main': '주 메뉴', 'nav.kanji': '한자', 'nav.tango': '단어', 'nav.bunpo': '문법', 'nav.jlpt': 'JLPT', 'nav.roadmap': '학습 계획',
  'nav.review': '복습', 'nav.write': '쓰기', 'nav.notebooks': '노트', 'nav.print': '인쇄물', 'nav.leaderboard': '순위', 'nav.settings': '설정', 'nav.more': '더보기', 'nav.personal': '개인 학습', 'nav.widget': '위젯',

  'c.login': '로그인', 'c.register': '회원가입', 'c.logout': '로그아웃', 'c.save': '저장', 'c.saved': '저장했습니다.', 'c.cancel': '취소', 'c.delete': '삭제',
  'c.rename': '이름 변경', 'c.create': '만들기', 'c.close': '닫기', 'c.check': '확인', 'c.next': '다음', 'c.correct': '정답', 'c.wrong': '틀렸어요',
  'c.answer': '정답', 'c.skip': '모르겠어요', 'c.start': '시작', 'c.restart': '처음부터 다시', 'c.retryWrong': '틀린 {n}문제 다시', 'c.score': '{total}문제 중 {n}문제 정답',
  'c.loginToSave': '저장하려면 로그인하세요.', 'c.failed': '저장하지 못했습니다. 다시 시도하세요.', 'c.words': '{n}단어', 'c.chars': '{n}자', 'c.kanjiLevel': 'N{n} 한자',

  'auth.loginSub': '학습 진도와 복습 일정을 저장합니다.', 'auth.registerTitle': '계정 만들기', 'auth.registerSub': '로그인하면 모든 내용을 보고 진도를 저장할 수 있습니다.',
  'auth.email': '이메일', 'auth.password': '비밀번호', 'auth.confirm': '비밀번호 확인', 'auth.name': '표시 이름', 'auth.nameHint': '선택 사항. 순위표에 표시됩니다.',
  'auth.passwordHint': '8자 이상.', 'auth.noAccount': '계정이 없으신가요?', 'auth.haveAccount': '이미 계정이 있으신가요?',

  'acc.open': '계정 메뉴 열기', 'acc.account': '계정', 'acc.admin': '콘텐츠 편집', 'acc.streak': '{n}일 연속', 'acc.xpToday': '오늘 {n} XP',

  'disp.title': '화면 설정', 'disp.theme': '테마', 'disp.light': '밝게', 'disp.dark': '어둡게', 'disp.system': '시스템', 'disp.language': '언어',
  'disp.furigana': '후리가나', 'disp.on': '켜기', 'disp.off': '끄기',

  'mode.list': '목록', 'mode.flashcard': '플래시카드', 'mode.quiz': '퀴즈', 'mode.cram': '집중 암기', 'mode.cloze': '빈칸 채우기', 'mode.listen': '듣기', 'mode.game': '게임',
  'cram.reading': '읽기', 'cram.hanviet': '한월음', 'cram.placeReading': '로마자로 입력하면 가나로 바뀝니다', 'cram.placeHanviet': '한월음 입력 (성조 생략 가능)',
  'cram.hint': '힌트 ({n}/{max})', 'cram.note': '틀린 단어는 맞힐 때까지 마지막에 다시 나옵니다.', 'cram.left': '{n}단어 남음',
  'cloze.title': '빈칸에 들어갈 단어를 고르세요', 'sent.none': '이 과에는 알맞은 예문이 아직 없습니다.',
  'listen.title': '듣고 문장 만들기', 'listen.arrange': '배열', 'listen.type': '받아쓰기', 'listen.play': '재생', 'listen.speed': '속도', 'listen.empty': '들리는 순서대로 아래 조각을 누르세요',
  'listen.place': '들은 문장 입력 (가나 또는 한자)', 'listen.noVoice': '이 브라우저에는 일본어 음성이 없습니다. 시스템 설정에서 설치한 뒤 새로고침하세요.',

  'lb.title': '순위표', 'lb.sub': '복습, 연습, 시험, 한자 학습으로 얻은 XP입니다. 한 주는 월요일에 시작합니다(베트남 시간).', 'lb.week': '이번 주', 'lb.month': '이번 달', 'lb.all': '전체',
  'lb.empty': '이 기간에는 아직 점수가 없습니다.', 'lb.you': '나',

  'set.profile': '프로필', 'set.timezone': '시간대', 'set.timezoneHint': '연속 학습일 계산에 사용합니다.', 'set.best': '최장 연속', 'set.total': '총 XP', 'set.streak': '현재 연속', 'set.today': '오늘 XP',

  'home.lookup': '한자 찾기', 'home.draw': '또는 그려서 찾기', 'home.title': 'JLPT 급수별 한자', 'home.sub': '글자를 골라 획순과 읽기를 보고 복습에 추가하세요.', 'home.radicals': '부수', 'home.roadmap': '하루 10자 계획',
  'tango.title': 'JLPT 단어', 'tango.alphabet': '가나 표', 'bunpo.title': 'JLPT 문법', 'bunpo.conjugation': '활용', 'bunpo.sentence': '문장 분석', 'bunpo.particles': '조사',
  'jlpt.title': 'JLPT 모의시험', 'road.title': '한자 학습 계획', 'road.days': '학습한 날', 'road.kanji': '본 한자', 'road.progress': '진도', 'road.streak': '연속 일수',
  'rev.due': '복습할 카드', 'rev.new': '새 카드', 'rev.total': '전체 카드', 'rev.show': '정답 보기', 'rev.words': '단어', 'rev.grammar': '문법',
};
