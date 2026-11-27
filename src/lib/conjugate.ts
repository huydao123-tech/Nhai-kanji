// Chia động từ tiếng Nhật theo quy tắc. Thuần hàm, dùng ở client.

export type Group = 1 | 2 | 3;
export type Verb = { word: string; reading: string; group: Group; vi: string };

export const FORMS = [
  { id: 'dict', label: 'Từ điển', jp: '辞書形', use: 'dạng gốc, câu thân mật hiện tại / tương lai' },
  { id: 'te', label: 'Thể て', jp: 'て形', use: 'nối câu, nhờ vả, đang làm' },
  { id: 'nai', label: 'Phủ định', jp: 'ない形', use: 'không làm' },
  { id: 'ta', label: 'Quá khứ', jp: 'た形', use: 'đã làm' },
  { id: 'potential', label: 'Khả năng', jp: '可能形', use: 'có thể làm' },
  { id: 'volitional', label: 'Ý chí', jp: '意向形', use: 'cùng làm / định làm' },
  { id: 'imperative', label: 'Mệnh lệnh', jp: '命令形', use: 'ra lệnh' },
  { id: 'prohibitive', label: 'Cấm chỉ', jp: '禁止形', use: 'cấm làm' },
  { id: 'ba', label: 'Điều kiện', jp: 'ば形', use: 'nếu làm' },
  { id: 'passive', label: 'Bị động', jp: '受身形', use: 'bị / được làm' },
  { id: 'causative', label: 'Sai khiến', jp: '使役形', use: 'bắt / cho làm' },
  { id: 'causPassive', label: 'Sai khiến bị động', jp: '使役受身形', use: 'bị bắt làm' },
] as const;

export const ADVANCED = [
  { id: 'masu', label: 'Lịch sự', jp: 'ます', use: 'câu lịch sự' },
  { id: 'masenDeshita', label: 'Lịch sự quá khứ phủ định', jp: 'ませんでした', use: 'đã không làm (lịch sự)' },
  { id: 'nakatta', label: 'Quá khứ phủ định', jp: 'なかった', use: 'đã không làm' },
  { id: 'tara', label: 'Thể たら', jp: 'たら', use: 'nếu / sau khi làm' },
  { id: 'tai', label: 'Muốn', jp: 'たい', use: 'muốn làm' },
  { id: 'teiru', label: 'Đang', jp: 'ている', use: 'đang làm / trạng thái' },
  { id: 'nakereba', label: 'Phải', jp: 'なければならない', use: 'phải làm' },
  { id: 'sugiru', label: 'Quá mức', jp: 'すぎる', use: 'làm quá mức' },
] as const;

export type FormId = (typeof FORMS)[number]['id'] | (typeof ADVANCED)[number]['id'];

// Hàng của đuôi nhóm 1: [a, i, u, e, o]
const ROWS: Record<string, string> = {
  う: 'わいうえお', く: 'かきくけこ', ぐ: 'がぎぐげご', す: 'さしすせそ', つ: 'たちつてと', ぬ: 'なにぬねの', ぶ: 'ばびぶべぼ', む: 'まみむめも', る: 'らりるれろ',
};
const TE: Record<string, [string, string]> = {
  う: ['って', 'った'], つ: ['って', 'った'], る: ['って', 'った'], む: ['んで', 'んだ'], ぶ: ['んで', 'んだ'], ぬ: ['んで', 'んだ'],
  く: ['いて', 'いた'], ぐ: ['いで', 'いだ'], す: ['して', 'した'],
};

type Parts = { te: string; ta: string; a: string; i: string; u: string; e: string; o: string };

/** Thân các hàng của một dạng viết (chữ hoặc kana) nhóm 1. */
function godan(s: string): Parts | null {
  const end = s.slice(-1), stem = s.slice(0, -1), row = ROWS[end];
  if (!row) return null;
  let [te, ta] = TE[end];
  if (/(行く|いく)$/.test(s)) [te, ta] = ['って', 'った'];
  if (/(問う|とう|請う|こう)$/.test(s) && /^(問う|とう|請う|こう)$/.test(s)) [te, ta] = ['うて', 'うた'];
  const [a, i, u, e, o] = [...row].map((c) => stem + c);
  const honor = /(いらっしゃる|おっしゃる|くださる|下さる|なさる|ござる)$/.test(s);
  return { te: stem + te, ta: stem + ta, a, i: honor ? stem + 'い' : i, u, e: honor ? stem + 'い' : e, o };
}

function forms(s: string, group: Group, kana: boolean): Record<FormId, string[]> | null {
  let te: string, ta: string, nai: string, i: string, potential: string[], vol: string, imp: string[], ba: string, pas: string, cau: string, cp: string[];
  if (group === 1) {
    const p = godan(s);
    if (!p) return null;
    const aru = s === 'ある' || s === '有る' || s === '在る';
    te = p.te; ta = p.ta; i = p.i; nai = aru ? '' : `${p.a}な`;
    // くださる…: mệnh lệnh くださ-い, nhưng điều kiện vẫn くだされば
    const eRow = s.slice(0, -1) + [...ROWS[s.slice(-1)]][3];
    potential = [`${eRow}る`]; vol = `${p.o}う`; imp = [p.e]; ba = `${eRow}ば`; pas = `${p.a}れる`; cau = `${p.a}せる`;
    // Dạng rút gọn 〜される, trừ động từ đuôi す.
    cp = s.endsWith('す') ? [`${p.a}せられる`] : [`${p.a}せられる`, `${p.a}される`];
    if (aru) return null;
  } else if (group === 2) {
    const st = s.slice(0, -1);
    if (!s.endsWith('る')) return null;
    te = `${st}て`; ta = `${st}た`; nai = `${st}な`; i = st; potential = [`${st}られる`]; vol = `${st}よう`;
    imp = [`${st}ろ`, `${st}よ`]; ba = `${st}れば`; pas = `${st}られる`; cau = `${st}させる`; cp = [`${st}させられる`];
    if (/^(くれる|呉れる)$/.test(s)) imp = [st];
  } else if (/(来る|くる)$/.test(s)) {
    const pre = s.endsWith('来る') ? s.slice(0, -1) : s.slice(0, -2);
    const k = s.endsWith('来る'); // 来 viết như nhau, chỉ cách đọc đổi
    const ki = k ? pre : `${pre}き`, ko = k ? pre : `${pre}こ`, ku = k ? pre : `${pre}く`;
    te = `${ki}て`; ta = `${ki}た`; nai = `${ko}な`; i = ki; potential = [`${ko}られる`]; vol = `${ko}よう`; imp = [`${ko}い`];
    ba = `${ku}れば`; pas = `${ko}られる`; cau = `${ko}させる`; cp = [`${ko}させられる`];
  } else if (s.endsWith('する')) {
    const pre = s.slice(0, -2);
    te = `${pre}して`; ta = `${pre}した`; nai = `${pre}しな`; i = `${pre}し`; potential = [`${pre}できる`]; vol = `${pre}しよう`;
    imp = [`${pre}しろ`, `${pre}せよ`]; ba = `${pre}すれば`; pas = `${pre}される`; cau = `${pre}させる`; cp = [`${pre}させられる`];
    if (!kana) potential.push(`${pre}出来る`);
  } else return null;

  return {
    dict: [s], te: [te], nai: [`${nai}い`], ta: [ta], potential, volitional: [vol], imperative: imp, prohibitive: [`${s}な`], ba: [ba], passive: [pas], causative: [cau], causPassive: cp,
    masu: [`${i}ます`], masenDeshita: [`${i}ませんでした`], nakatta: [`${nai}かった`], tara: [`${ta}ら`], tai: [`${i}たい`],
    teiru: [`${te}いる`], nakereba: [`${nai}ければならない`], sugiru: [`${i}すぎる`, ...(kana ? [] : [`${i}過ぎる`])],
  };
}

/** Mọi dạng của động từ: cách viết (đầu tiên là dạng chuẩn) và cách đọc kana. */
export function conjugate(v: Pick<Verb, 'word' | 'reading' | 'group'>, form: FormId): { word: string[]; reading: string[] } | null {
  const w = forms(v.word, v.group, v.word === v.reading), r = forms(v.reading, v.group, true);
  return w && r ? { word: w[form], reading: r[form] } : null;
}

// Đuôi いる / える nhưng là nhóm 1.
const GODAN_RU = new Set('帰る 返る 入る 切る 知る 走る 要る 減る 喋る 滑る 握る 限る 蹴る 参る 散る 焦る 茂る 湿る 練る 照る 遮る 裏切る 横切る かえる はいる きる しる はしる へる しゃべる すべる にぎる かぎる ける まいる ちる あせる'.split(' '));
// Thân ます kết thúc hàng い nhưng là nhóm 2.
const ICHIDAN_I = new Set('起き 見 着 借り 降り 下り 浴び 足り 過ぎ 信じ 閉じ 落ち 感じ 煮 似 生き 出来 でき い 居 案じ 報じ 命じ 通じ 演じ 尽き 飽き 懲り 老い 悔い 率い 用い 報い 試み 顧み 省み 延び 伸び 滅び 錆び 詫び 満ち 朽ち 恥じ 綴じ 生じ 論じ 禁じ 応じ おき み かり おり あび たり すぎ しんじ とじ おち かんじ いき に'.split(' '));
const I_TO_U: Record<string, string> = { い: 'う', き: 'く', ぎ: 'ぐ', し: 'す', ち: 'つ', に: 'ぬ', び: 'ぶ', み: 'む', り: 'る' };
const E_ROW = 'えけげせぜてでねへべぺめれ';
const I_ROW = 'いきぎしじちぢにひびぴみり';

/** Đoán từ điển + nhóm từ dạng người học gõ (từ điển hoặc ます). null: không nhận ra. */
export function parseVerb(input: string): { word: string; group: Group } | null {
  const s = input.normalize('NFKC').replace(/[\s。、]/g, '');
  if (!s || !/^[ぁ-ゖー々一-鿿]+$/.test(s)) return null;
  const masu = s.match(/^(.+)(ます|ません|ました)$/);
  if (masu) {
    const st = masu[1];
    if (st === 'き' || st === '来') return { word: st === '来' ? '来る' : 'くる', group: 3 };
    if (st.endsWith('来') && st.length > 1 && st !== '出来') return { word: `${st}る`, group: 3 };
    if (st === 'し') return { word: 'する', group: 3 };
    if (ICHIDAN_I.has(st)) return { word: `${st}る`, group: 2 };
    const last = st.slice(-1);
    // Danh từ Hán + します: する. (話します, 貸します… là nhóm 1: chỉ một chữ Hán đứng trước し.)
    if (last === 'し' && /[一-鿿々]{2,}し$/.test(st)) return { word: `${st.slice(0, -1)}する`, group: 3 };
    if (/^(いらっしゃい|おっしゃい|ください|下さい|なさい|ござい)$/.test(st)) return { word: `${st.slice(0, -1)}る`, group: 1 };
    if (I_TO_U[last]) return { word: st.slice(0, -1) + I_TO_U[last], group: 1 };
    if (E_ROW.includes(last) || /[一-鿿]$/.test(st)) return { word: `${st}る`, group: 2 };
    return null;
  }
  if (/(^|[^ぁ-ゖ])来る$|^くる$/.test(s)) return { word: s, group: 3 };
  if (s.endsWith('する') && (s === 'する' || /[一-鿿々ー]する$/.test(s))) return { word: s, group: 3 };
  if (s.endsWith('る')) {
    if (GODAN_RU.has(s)) return { word: s, group: 1 };
    const prev = s.slice(-2, -1);
    if (E_ROW.includes(prev) || ICHIDAN_I.has(s.slice(0, -1))) return { word: s, group: 2 };
    if (I_ROW.includes(prev) && !/[一-鿿]/.test(s)) return { word: s, group: 2 };
    return { word: s, group: 1 };
  }
  return ROWS[s.slice(-1)] && s.length > 1 ? { word: s, group: 1 } : null;
}

const V = (group: Group, list: string): Verb[] =>
  list.trim().split('\n').map((l) => { const [word, reading, vi] = l.trim().split('|'); return { word, reading, group, vi }; });

/** Động từ hay gặp N5–N4 (tự soạn). */
export const VERBS: Verb[] = [
  ...V(1, `書く|かく|viết
聞く|きく|nghe, hỏi
行く|いく|đi
歩く|あるく|đi bộ
働く|はたらく|làm việc
泳ぐ|およぐ|bơi
急ぐ|いそぐ|vội
脱ぐ|ぬぐ|cởi
話す|はなす|nói chuyện
貸す|かす|cho mượn
返す|かえす|trả lại
出す|だす|đưa ra, nộp
消す|けす|tắt, xoá
押す|おす|ấn, đẩy
探す|さがす|tìm
待つ|まつ|đợi
持つ|もつ|cầm, có
立つ|たつ|đứng
勝つ|かつ|thắng
打つ|うつ|đánh, gõ
死ぬ|しぬ|chết
遊ぶ|あそぶ|chơi
呼ぶ|よぶ|gọi
飛ぶ|とぶ|bay
選ぶ|えらぶ|chọn
並ぶ|ならぶ|xếp hàng
運ぶ|はこぶ|vận chuyển
飲む|のむ|uống
読む|よむ|đọc
休む|やすむ|nghỉ
住む|すむ|sống, ở
頼む|たのむ|nhờ
進む|すすむ|tiến lên
買う|かう|mua
会う|あう|gặp
言う|いう|nói
使う|つかう|dùng
習う|ならう|học
手伝う|てつだう|giúp
洗う|あらう|rửa
思う|おもう|nghĩ
歌う|うたう|hát
払う|はらう|trả tiền
笑う|わらう|cười
帰る|かえる|về
入る|はいる|vào
切る|きる|cắt
走る|はしる|chạy
知る|しる|biết
作る|つくる|làm, chế tạo
売る|うる|bán
乗る|のる|lên xe
座る|すわる|ngồi
取る|とる|lấy
送る|おくる|gửi
登る|のぼる|leo
終わる|おわる|kết thúc
始まる|はじまる|bắt đầu
頑張る|がんばる|cố gắng
触る|さわる|chạm
渡る|わたる|băng qua
守る|まもる|bảo vệ, giữ`),
  ...V(2, `食べる|たべる|ăn
見る|みる|nhìn, xem
寝る|ねる|ngủ
起きる|おきる|thức dậy
着る|きる|mặc
出る|でる|ra
教える|おしえる|dạy, chỉ
覚える|おぼえる|nhớ
忘れる|わすれる|quên
開ける|あける|mở
閉める|しめる|đóng
始める|はじめる|bắt đầu
借りる|かりる|mượn
降りる|おりる|xuống xe
浴びる|あびる|tắm (vòi)
見せる|みせる|cho xem
考える|かんがえる|suy nghĩ
答える|こたえる|trả lời
調べる|しらべる|tra cứu
続ける|つづける|tiếp tục
決める|きめる|quyết định
集める|あつめる|thu thập
助ける|たすける|giúp, cứu
逃げる|にげる|chạy trốn
投げる|なげる|ném
捨てる|すてる|vứt
育てる|そだてる|nuôi
伝える|つたえる|truyền đạt
信じる|しんじる|tin
辞める|やめる|nghỉ việc
止める|とめる|dừng lại
変える|かえる|thay đổi
入れる|いれる|cho vào
付ける|つける|gắn, bật
食べ過ぎる|たべすぎる|ăn quá nhiều`),
  ...V(3, `する|する|làm
来る|くる|đến
勉強する|べんきょうする|học
運動する|うんどうする|vận động
電話する|でんわする|gọi điện
料理する|りょうりする|nấu ăn
旅行する|りょこうする|du lịch
掃除する|そうじする|dọn dẹp
洗濯する|せんたくする|giặt
結婚する|けっこんする|kết hôn
散歩する|さんぽする|đi dạo
練習する|れんしゅうする|luyện tập
説明する|せつめいする|giải thích
準備する|じゅんびする|chuẩn bị
案内する|あんないする|hướng dẫn
連絡する|れんらくする|liên lạc
持って来る|もってくる|mang đến
連れて来る|つれてくる|dẫn đến`),
];

/** Quy tắc tóm tắt cho bảng "Cách chia". */
export const RULES: Record<(typeof FORMS)[number]['id'], [string, string, string]> = {
  dict: ['đuôi う・く・す…: 書きます → 書く', 'thân + る: 食べます → 食べる', 'する、来る（くる）'],
  te: ['う・つ・る → って; む・ぶ・ぬ → んで; く → いて; ぐ → いで; す → して (行く → 行って)', 'bỏ る + て', 'して、来て（きて）'],
  nai: ['đuôi → hàng あ + ない (う → わない)', 'bỏ る + ない', 'しない、来ない（こない）'],
  ta: ['như thể て, đổi て → た, で → だ', 'bỏ る + た', 'した、来た（きた）'],
  potential: ['đuôi → hàng え + る', 'bỏ る + られる', 'できる、来られる（こられる）'],
  volitional: ['đuôi → hàng お + う', 'bỏ る + よう', 'しよう、来よう（こよう）'],
  imperative: ['đuôi → hàng え', 'bỏ る + ろ (văn viết: よ)', 'しろ (せよ)、来い（こい）'],
  prohibitive: ['từ điển + な', 'từ điển + な', 'するな、来るな（くるな）'],
  ba: ['đuôi → hàng え + ば', 'bỏ る + れば', 'すれば、来れば（くれば）'],
  passive: ['đuôi → hàng あ + れる', 'bỏ る + られる', 'される、来られる（こられる）'],
  causative: ['đuôi → hàng あ + せる', 'bỏ る + させる', 'させる、来させる（こさせる）'],
  causPassive: ['hàng あ + せられる (rút gọn: される, trừ đuôi す)', 'bỏ る + させられる', 'させられる、来させられる（こさせられる）'],
};
