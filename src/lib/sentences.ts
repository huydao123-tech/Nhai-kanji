import 'server-only';
import { chunks } from '@/lib/ja-chunks';
import type { VocabWord } from '@/lib/vocab';

const seg = new Intl.Segmenter('ja', { granularity: 'word' });

/** Vị trí của từ trong câu, chỉ khi trùng ranh giới từ (日 không khớp trong 日本). */
function wordAt(jp: string, word: string): number {
  if (!word) return -1;
  const bounds = new Set<number>([0, jp.length]);
  for (const s of seg.segment(jp)) { bounds.add(s.index); bounds.add(s.index + s.segment.length); }
  for (let i = jp.indexOf(word); i >= 0; i = jp.indexOf(word, i + 1)) if (bounds.has(i) && bounds.has(i + word.length)) return i;
  return -1;
}

export type ClozeItem = { id: string; before: string; after: string; answer: string; jp: string; furigana: string; translation: string; pos: string; meaning: string };

const posGroup = (pos: string[]) => (pos.some((p) => /^v[15k]|^vs-/.test(p)) ? 'v' : pos.some((p) => /^adj-i/.test(p)) ? 'a' : pos.some((p) => /^adv/.test(p)) ? 'd' : 'n');

/** Mỗi từ một câu có chứa nguyên dạng từ đó để khoét chỗ trống. */
export function clozeItems(words: VocabWord[]): ClozeItem[] {
  const out: ClozeItem[] = [];
  for (const w of words) {
    for (const e of w.examples) {
      if (e.jp.length > 60 || !(e.vi || e.en)) continue;
      const i = wordAt(e.jp, w.headword);
      if (i < 0) continue;
      out.push({
        id: w.id, before: e.jp.slice(0, i), after: e.jp.slice(i + w.headword.length), answer: w.headword, jp: e.jp, furigana: e.furigana,
        translation: e.vi || e.en, pos: posGroup(w.pos), meaning: w.meaning.text,
      });
      break;
    }
  }
  return out;
}

export type ListenItem = { id: string; jp: string; kana: string; furigana: string; tokens: string[]; translation: string };

const toKana = (furigana: string) => furigana.replace(/\{[^|}]+\|([^}]+)\}/g, '$1');

/** Câu ngắn để nghe và dựng lại: mỗi từ tối đa một câu, không trùng câu. */
export function listenItems(words: VocabWord[]): ListenItem[] {
  const out: ListenItem[] = [];
  const used = new Set<string>();
  for (const w of words) {
    for (const e of w.examples) {
      if (used.has(e.jp) || e.jp.length < 6 || e.jp.length > 36) continue;
      const tokens = chunks(e.jp);
      if (!tokens) continue;
      used.add(e.jp);
      out.push({ id: w.id, jp: e.jp, kana: e.furigana ? toKana(e.furigana) : '', furigana: e.furigana, tokens, translation: e.vi || e.en });
      break;
    }
  }
  return out;
}
