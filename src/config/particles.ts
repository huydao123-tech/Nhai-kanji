// Trợ từ cơ bản N5–N4 (tự soạn). Câu ví dụ có furigana dạng {漢字|かな}; ＿ trong `quiz` là chỗ trống.
export type ParticleUse = { use: string; jp: string; vi: string };
export type Particle = { p: string; name: string; uses: ParticleUse[]; quiz: { jp: string; vi: string }[] };

export const PARTICLES: Particle[] = [
  { p: 'は', name: 'chủ đề (đọc là わ)', uses: [
    { use: 'nêu chủ đề của câu', jp: '{私|わたし}は{学生|がくせい}です。', vi: 'Tôi là học sinh.' },
    { use: 'so sánh, đối chiếu', jp: '{肉|にく}は{食|た}べますが、{魚|さかな}は{食|た}べません。', vi: 'Thịt thì tôi ăn, nhưng cá thì không.' },
  ], quiz: [{ jp: 'これ＿{何|なん}ですか。', vi: 'Cái này là cái gì?' }] },
  { p: 'が', name: 'chủ ngữ', uses: [
    { use: 'chủ ngữ được nói tới lần đầu hoặc được nhấn mạnh', jp: '{雨|あめ}が{降|ふ}っています。', vi: 'Trời đang mưa.' },
    { use: 'đối tượng của thích, giỏi, hiểu, muốn', jp: '{日本語|にほんご}が{分|わ}かります。', vi: 'Tôi hiểu tiếng Nhật.' },
    { use: 'nối hai vế đối lập: nhưng', jp: '{高|たか}いですが、おいしいです。', vi: 'Đắt nhưng ngon.' },
  ], quiz: [{ jp: '{私|わたし}は{猫|ねこ}＿{好|す}きです。', vi: 'Tôi thích mèo.' }] },
  { p: 'を', name: 'tân ngữ', uses: [
    { use: 'đối tượng của hành động', jp: '{水|みず}を{飲|の}みます。', vi: 'Uống nước.' },
    { use: 'nơi đi qua, rời khỏi', jp: '{公園|こうえん}を{散歩|さんぽ}します。', vi: 'Đi dạo trong công viên.' },
  ], quiz: [{ jp: '{毎朝|まいあさ}パン＿{食|た}べます。', vi: 'Sáng nào tôi cũng ăn bánh mì.' }] },
  { p: 'に', name: 'thời điểm, đích đến, nơi tồn tại', uses: [
    { use: 'thời điểm cụ thể', jp: '{七時|しちじ}に{起|お}きます。', vi: 'Dậy lúc 7 giờ.' },
    { use: 'nơi có người / vật', jp: '{机|つくえ}の{上|うえ}に{本|ほん}があります。', vi: 'Trên bàn có quyển sách.' },
    { use: 'người nhận, đối tượng hướng tới', jp: '{母|はは}に{電話|でんわ}します。', vi: 'Gọi điện cho mẹ.' },
    { use: 'mục đích di chuyển', jp: '{映画|えいが}を{見|み}に{行|い}きます。', vi: 'Đi xem phim.' },
  ], quiz: [{ jp: '{庭|にわ}＿{犬|いぬ}がいます。', vi: 'Trong vườn có con chó.' }] },
  { p: 'へ', name: 'hướng đi (đọc là え)', uses: [
    { use: 'hướng di chuyển, hướng gửi tới', jp: '{来年|らいねん}、{日本|にほん}へ{行|い}きます。', vi: 'Sang năm tôi sẽ đi Nhật.' },
  ], quiz: [] },
  { p: 'で', name: 'nơi diễn ra, phương tiện', uses: [
    { use: 'nơi diễn ra hành động', jp: '{図書館|としょかん}で{勉強|べんきょう}します。', vi: 'Học ở thư viện.' },
    { use: 'phương tiện, công cụ', jp: 'バスで{行|い}きます。', vi: 'Đi bằng xe buýt.' },
    { use: 'nguyên nhân', jp: '{風邪|かぜ}で{休|やす}みました。', vi: 'Tôi nghỉ vì bị cảm.' },
  ], quiz: [{ jp: '{箸|はし}＿ご{飯|はん}を{食|た}べます。', vi: 'Ăn cơm bằng đũa.' }] },
  { p: 'と', name: 'và, cùng với, trích dẫn', uses: [
    { use: 'liệt kê đầy đủ danh từ', jp: 'りんごとバナナを{買|か}いました。', vi: 'Tôi đã mua táo và chuối.' },
    { use: 'cùng với ai', jp: '{友達|ともだち}と{遊|あそ}びます。', vi: 'Chơi với bạn.' },
    { use: 'nội dung nói, nghĩ', jp: '{明日|あした}は{晴|は}れると{思|おも}います。', vi: 'Tôi nghĩ ngày mai trời nắng.' },
  ], quiz: [{ jp: '「ありがとう」＿{言|い}いました。', vi: 'Đã nói "cảm ơn".' }] },
  { p: 'も', name: 'cũng', uses: [
    { use: 'cũng', jp: '{妹|いもうと}も{学生|がくせい}です。', vi: 'Em gái tôi cũng là học sinh.' },
    { use: 'nhấn mạnh số lượng', jp: '{三時間|さんじかん}も{待|ま}ちました。', vi: 'Tôi đã đợi tận ba tiếng.' },
  ], quiz: [{ jp: '{田中|たなか}さんは{医者|いしゃ}です。{山田|やまだ}さん＿{医者|いしゃ}です。', vi: 'Anh Tanaka là bác sĩ. Anh Yamada cũng là bác sĩ.' }] },
  { p: 'の', name: 'sở hữu, nối danh từ', uses: [
    { use: 'của', jp: 'これは{父|ちち}の{車|くるま}です。', vi: 'Đây là xe của bố tôi.' },
    { use: 'biến động từ thành danh từ', jp: '{泳|およ}ぐのが{好|す}きです。', vi: 'Tôi thích bơi.' },
  ], quiz: [{ jp: '{日本語|にほんご}＿{先生|せんせい}', vi: 'giáo viên tiếng Nhật' }] },
  { p: 'から', name: 'từ, vì', uses: [
    { use: 'điểm bắt đầu', jp: '{九時|くじ}から{働|はたら}きます。', vi: 'Làm việc từ 9 giờ.' },
    { use: 'lý do', jp: '{暑|あつ}いから、{窓|まど}を{開|あ}けます。', vi: 'Vì nóng nên tôi mở cửa sổ.' },
  ], quiz: [{ jp: '{銀行|ぎんこう}は{九時|くじ}＿{三時|さんじ}までです。', vi: 'Ngân hàng mở từ 9 giờ đến 3 giờ.' }] },
  { p: 'まで', name: 'đến', uses: [
    { use: 'điểm kết thúc', jp: '{駅|えき}まで{歩|ある}きます。', vi: 'Đi bộ đến ga.' },
  ], quiz: [{ jp: '{月曜日|げつようび}から{金曜日|きんようび}＿{働|はたら}きます。', vi: 'Làm việc từ thứ Hai đến thứ Sáu.' }] },
  { p: 'や', name: 'và… (liệt kê không hết)', uses: [
    { use: 'nêu vài ví dụ', jp: '{机|つくえ}の{上|うえ}に{本|ほん}やペンなどがあります。', vi: 'Trên bàn có sách, bút, v.v.' },
  ], quiz: [{ jp: '{肉|にく}＿{野菜|やさい}などを{買|か}いました。', vi: 'Tôi đã mua thịt, rau, v.v.' }] },
  { p: 'より', name: 'hơn', uses: [
    { use: 'mốc so sánh', jp: '{日本|にほん}はベトナムより{寒|さむ}いです。', vi: 'Nhật Bản lạnh hơn Việt Nam.' },
  ], quiz: [{ jp: 'バスは{電車|でんしゃ}＿{遅|おそ}いです。', vi: 'Xe buýt chậm hơn tàu điện.' }] },
  { p: 'だけ', name: 'chỉ', uses: [
    { use: 'chỉ (trung tính, dùng với khẳng định)', jp: '{一|ひと}つだけ{買|か}いました。', vi: 'Tôi chỉ mua một cái.' },
  ], quiz: [] },
  { p: 'しか', name: 'chỉ (+ phủ định)', uses: [
    { use: 'chỉ, kèm cảm giác ít; động từ ở phủ định', jp: '{百円|ひゃくえん}しかありません。', vi: 'Tôi chỉ có 100 yên.' },
  ], quiz: [{ jp: '{時間|じかん}が{五分|ごふん}＿ありません。', vi: 'Chỉ còn 5 phút.' }] },
  { p: 'か', name: 'câu hỏi, hoặc', uses: [
    { use: 'cuối câu hỏi', jp: 'お{元気|げんき}ですか。', vi: 'Bạn có khoẻ không?' },
    { use: 'hoặc', jp: 'コーヒーか{紅茶|こうちゃ}を{飲|の}みます。', vi: 'Uống cà phê hoặc hồng trà.' },
  ], quiz: [] },
  { p: 'ね', name: 'cuối câu: nhỉ', uses: [
    { use: 'tìm sự đồng tình', jp: 'いい{天気|てんき}ですね。', vi: 'Trời đẹp nhỉ.' },
  ], quiz: [] },
  { p: 'よ', name: 'cuối câu: đấy', uses: [
    { use: 'báo cho người nghe điều họ chưa biết', jp: 'この{店|みせ}はおいしいですよ。', vi: 'Quán này ngon đấy.' },
  ], quiz: [] },
  { p: 'ので', name: 'vì (lịch sự)', uses: [
    { use: 'lý do khách quan, nhẹ hơn から', jp: '{熱|ねつ}があるので、{帰|かえ}ります。', vi: 'Vì bị sốt nên tôi xin về.' },
  ], quiz: [] },
  { p: 'のに', name: 'mặc dù', uses: [
    { use: 'kết quả trái mong đợi', jp: '{勉強|べんきょう}したのに、{合格|ごうかく}できませんでした。', vi: 'Dù đã học nhưng tôi không đỗ.' },
  ], quiz: [{ jp: '{薬|くすり}を{飲|の}んだ＿、まだ{頭|あたま}が{痛|いた}いです。', vi: 'Dù đã uống thuốc, đầu tôi vẫn đau.' }] },
];
