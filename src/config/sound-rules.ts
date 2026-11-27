// Quy tắc thường gặp khi chuyển âm Hán Việt sang âm On (tự soạn; chỉ là xu hướng, có ngoại lệ).
export type SoundRule = { from: string; to: string; ex: string[] };

export const FINAL_RULES: SoundRule[] = [
  { from: '-c, -ch', to: 'ク hoặc キ', ex: ['学 HỌC → ガク', '力 LỰC → リョク', '客 KHÁCH → キャク'] },
  { from: '-t', to: 'ツ (đôi khi チ)', ex: ['発 PHÁT → ハツ', '一 NHẤT → イチ', '出 XUẤT → シュツ'] },
  { from: '-p', to: 'trường âm ウ', ex: ['入 NHẬP → ニュウ', '合 HỢP → ゴウ', '急 CẤP → キュウ'] },
  { from: '-n, -m', to: 'ン', ex: ['山 SƠN → サン', '心 TÂM → シン', '三 TAM → サン'] },
  { from: '-ng, -nh', to: 'trường âm ウ hoặc イ', ex: ['東 ĐÔNG → トウ', '明 MINH → メイ', '生 SINH → セイ'] },
  { from: '-ao, -âu, -iêu, -ưu', to: 'trường âm ウ', ex: ['高 CAO → コウ', '口 KHẨU → コウ', '小 TIỂU → ショウ'] },
];

export const INITIAL_RULES: SoundRule[] = [
  { from: 'h, kh, k, c, gi, qu', to: 'hàng カ', ex: ['海 HẢI → カイ', '国 QUỐC → コク', '家 GIA → カ'] },
  { from: 'ng, ngh', to: 'hàng ガ', ex: ['語 NGỮ → ゴ', '外 NGOẠI → ガイ', '月 NGUYỆT → ゲツ'] },
  { from: 't, th, s, x', to: 'hàng サ', ex: ['水 THỦY → スイ', '先 TIÊN → セン', '車 XA → シャ'] },
  { from: 'đ, tr', to: 'hàng タ (ダ)', ex: ['大 ĐẠI → ダイ', '中 TRUNG → チュウ', '電 ĐIỆN → デン'] },
  { from: 'n, nh', to: 'hàng ナ hoặc ザ, ダ', ex: ['南 NAM → ナン', '日 NHẬT → ニチ', '人 NHÂN → ジン'] },
  { from: 'b, ph', to: 'hàng ハ (バ)', ex: ['法 PHÁP → ホウ', '半 BÁN → ハン', '病 BỆNH → ビョウ'] },
  { from: 'm, v', to: 'hàng マ hoặc バ', ex: ['木 MỘC → モク', '文 VĂN → ブン', '万 VẠN → マン'] },
  { from: 'l', to: 'hàng ラ', ex: ['来 LAI → ライ', '旅 LỮ → リョ', '林 LÂM → リン'] },
  { from: 'd, v (bán nguyên âm), y', to: 'hàng ヤ hoặc nguyên âm', ex: ['用 DỤNG → ヨウ', '夜 DẠ → ヤ', '医 Y → イ'] },
];
