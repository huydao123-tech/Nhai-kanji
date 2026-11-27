// So đáp án tiếng Nhật người học gõ. Không phụ thuộc DOM.
import { toHiragana } from 'wanakana';

const ROW: Record<string, string> = {};
for (const [v, s] of Object.entries({
  あ: 'あかさたなはまやらわがざだばぱぁゃ', い: 'いきしちにひみりぎじぢびぴぃ', う: 'うくすつぬふむゆるぐずづぶぷぅゅ',
  え: 'えけせてねへめれげぜでべぺぇ', お: 'おこそとのほもよろをごぞどぼぽぉょ',
})) for (const c of s) ROW[c] = v;

/** Katakana → hiragana, giữ ー, bỏ dấu câu và khoảng trắng. */
export const hira = (s: string) =>
  toHiragana(s.normalize('NFKC'), { passRomaji: true, convertLongVowelMark: false }).replace(/[\s、。，．,.!?！？「」『』（）()・〜~…'"’“”:：;；-]/g, '');

/** Các cách viết trường âm chấp nhận được: コーヒー = こーひー = こおひい = こうひい. */
function longVowels(s: string, alt: boolean) {
  let out = '';
  for (const c of s) {
    if (c !== 'ー') { out += c; continue; }
    const v = ROW[out.at(-1) ?? ''] ?? '';
    out += alt ? (v === 'お' ? 'う' : v === 'え' ? 'い' : v) : v;
  }
  return out;
}

export function sameReading(input: string, reading: string): boolean {
  const a = hira(input);
  if (!a) return false;
  return reading.split(/[;；/／]/).some((r) => {
    const b = hira(r);
    return a === b || longVowels(a, false) === longVowels(b, false) || longVowels(a, true) === longVowels(b, true);
  });
}

/** Câu nghe được: khớp bản kanji hoặc bản kana, bỏ qua dấu câu và hiragana/katakana. */
export const sameSentence = (input: string, jp: string, kana: string) => {
  const a = hira(input);
  return a !== '' && (a === hira(jp) || (kana !== '' && sameReading(input, kana)));
};
