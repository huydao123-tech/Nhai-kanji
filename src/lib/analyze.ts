import 'server-only';
import { join } from 'node:path';
import kuromoji from 'kuromoji';
import { and, eq, inArray } from 'drizzle-orm';
import { toHiragana } from 'wanakana';
import { db } from '@/db/client';
import { kanji, words } from '@/db/schema';
import { displayMeaning } from '@/lib/kanji';

type Tokenizer = kuromoji.Tokenizer<kuromoji.IpadicFeatures>;

// Nạp từ điển IPADIC một lần cho cả tiến trình (lần đầu mất khoảng 1 giây).
let tokenizer: Promise<Tokenizer> | null = null;
const getTokenizer = () =>
  (tokenizer ??= new Promise<Tokenizer>((resolve, reject) => {
    kuromoji.builder({ dicPath: join(process.cwd(), 'node_modules', 'kuromoji', 'dict') }).build((err, t) => (err ? reject(err) : resolve(t)));
  }).catch((e) => { tokenizer = null; throw e; }));

const POS: Record<string, string> = {
  名詞: 'danh từ', 動詞: 'động từ', 形容詞: 'tính từ い', 副詞: 'phó từ', 助詞: 'trợ từ', 助動詞: 'trợ động từ', 連体詞: 'liên thể từ',
  接続詞: 'liên từ', 感動詞: 'thán từ', 接頭詞: 'tiền tố', 記号: 'dấu câu', フィラー: 'từ đệm', その他: 'khác',
};
const DETAIL: Record<string, string> = {
  形容動詞語幹: 'tính từ な', 代名詞: 'đại từ', 数: 'số', サ変接続: 'danh từ + する', 固有名詞: 'tên riêng', 接尾: 'hậu tố', 非自立: 'phụ thuộc',
  格助詞: 'trợ từ cách', 係助詞: 'trợ từ chủ đề', 終助詞: 'trợ từ cuối câu', 接続助詞: 'trợ từ nối', 副助詞: 'trợ từ nhấn mạnh', 並立助詞: 'trợ từ liệt kê', 連体化: 'nối danh từ',
};

export type AnalyzedToken = { surface: string; furigana: string; base: string; baseReading: string; kind: string; pos: string; detail: string; meaning: string; kanji: string[] };

const KANJI = /[一-鿿々]/;

/** "{食|た}べる" từ mặt chữ + cách đọc: tách phần kana đầu / cuối trùng nhau. */
function ruby(surface: string, reading: string) {
  if (!reading || !KANJI.test(surface)) return surface;
  let s = surface, r = reading, head = '', tail = '';
  while (s && r && !KANJI.test(s[0]) && toHiragana(s[0]) === r[0]) { head += s[0]; s = s.slice(1); r = r.slice(1); }
  while (s && r && !KANJI.test(s.at(-1)!) && toHiragana(s.at(-1)!) === r.at(-1)) { tail = s.at(-1) + tail; s = s.slice(0, -1); r = r.slice(0, -1); }
  return s && r ? `${head}{${s}|${r}}${tail}` : surface;
}

export async function analyze(sentence: string): Promise<AnalyzedToken[]> {
  const t = await getTokenizer();
  const raw = t.tokenize(sentence).filter((x) => x.surface_form.trim());
  const bases = [...new Set(raw.filter((x) => x.pos !== '記号').map((x) => (x.basic_form === '*' ? x.surface_form : x.basic_form)))];
  const chars = [...new Set([...sentence].filter((c) => KANJI.test(c)))];
  const [ws, ks] = await Promise.all([
    bases.length ? db.select({ headword: words.headword, reading: words.reading, meaningVi: words.meaningVi, meaningEn: words.meaningEn })
      .from(words).where(and(inArray(words.headword, bases), eq(words.published, true), eq(words.private, false))) : [],
    chars.length ? db.select({ char: kanji.char }).from(kanji).where(and(inArray(kanji.char, chars), eq(kanji.published, true))) : [],
  ]);
  const known = new Set(ks.map((k) => k.char));
  return raw.map((x) => {
    const base = x.basic_form === '*' ? x.surface_form : x.basic_form;
    const reading = x.reading && x.reading !== '*' ? toHiragana(x.reading) : '';
    const candidates = ws.filter((w) => w.headword === base);
    const w = candidates.find((c) => base === x.surface_form && c.reading === reading) ?? candidates[0];
    const grammar = x.pos === '助詞' || x.pos === '助動詞' || x.pos === '記号';
    return {
      surface: x.surface_form, furigana: ruby(x.surface_form, reading), base, baseReading: w && w.reading !== base ? w.reading : '',
      kind: x.pos, pos: POS[x.pos] ?? x.pos, detail: DETAIL[x.pos_detail_1] ?? '', meaning: w && !grammar ? displayMeaning(w).text : '',
      kanji: [...new Set([...x.surface_form])].filter((c) => known.has(c)),
    };
  });
}

/** Chuỗi furigana cho cả đoạn văn (giữ xuống dòng). */
export async function furiganaText(text: string): Promise<string> {
  const t = await getTokenizer();
  return text.split('\n').map((line) =>
    t.tokenize(line).map((x) => ruby(x.surface_form, x.reading && x.reading !== '*' ? toHiragana(x.reading) : '')).join('')).join('\n');
}
