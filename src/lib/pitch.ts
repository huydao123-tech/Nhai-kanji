// Trọng âm (pitch accent) kiểu Tokyo. Thuần hàm.

const SMALL = /[ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ]/;

/** Tách cách đọc thành phách (mora): きょう → きょ, う. Giữ vị trí bắt đầu của từng phách. */
export function morae(reading: string): { text: string; at: number }[] {
  const out: { text: string; at: number }[] = [];
  let at = 0;
  for (const c of reading) {
    if (out.length && SMALL.test(c)) out[out.length - 1].text += c;
    else out.push({ text: c, at });
    at += c.length;
  }
  return out;
}

/** Phách nào đọc cao. n = vị trí rớt giọng: 0 bằng (heiban), 1 đầu cao, n rớt sau phách thứ n. */
export function pitchHigh(count: number, n: number): boolean[] {
  return Array.from({ length: count }, (_, i) => (n === 1 ? i === 0 : i > 0 && (n === 0 || i < n)));
}

/**
 * Phần cách đọc ứng với chữ `char` trong từ, ví dụ 入力 / にゅうりょく / 力 → "りょく". null nếu không xác định được.
 * Dựng biểu thức: kana khớp nguyên văn, chữ đang xem khớp một âm đã biết (kể cả biến âm), chữ khác khớp tự do.
 */
export function readingRange(headword: string, reading: string, char: string, on: string[], kun: string[]): [number, number] | null {
  const alts = readingVariants(on, kun);
  if (!alts.length || !headword.includes(char)) return null;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const target = hira(reading);
  const build = (group: string) => {
    let first = true;
    return [...headword].map((c) => {
      if (c === char && first) { first = false; return `(?<hit>${group})`; }
      if (/[ぁ-ゖァ-ヺー]/.test(c)) return esc(hira(c));
      return c === char ? `(?:${group})` : '.{1,6}?';
    }).join('');
  };
  const m = new RegExp(`^${build(alts.map(esc).join('|'))}$`, 'd').exec(target);
  const hit = m?.indices?.groups?.hit;
  return hit ? [hit[0], hit[1]] : null;
}

const hira = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const VOICED: Record<string, string[]> = {
  か: ['が'], き: ['ぎ'], く: ['ぐ'], け: ['げ'], こ: ['ご'], さ: ['ざ'], し: ['じ'], す: ['ず'], せ: ['ぜ'], そ: ['ぞ'],
  た: ['だ'], ち: ['ぢ', 'じ'], つ: ['づ', 'ず'], て: ['で'], と: ['ど'], は: ['ば', 'ぱ'], ひ: ['び', 'ぴ'], ふ: ['ぶ', 'ぷ'], へ: ['べ', 'ぺ'], ほ: ['ぼ', 'ぽ'],
};

function readingVariants(on: string[], kun: string[]): string[] {
  // Âm Kun "かた.る" chỉ lấy phần trước dấu chấm (phần thuộc chữ Hán); cũng nhận cả âm đầy đủ khi đứng một mình.
  const base = [...on.map(hira), ...kun.flatMap((k) => { const s = hira(k.replace(/-/g, '')); return [s.split('.')[0], s.replace('.', '')]; })].filter(Boolean);
  const out = new Set<string>();
  for (const b of base) {
    const heads = [b, ...(VOICED[b[0]] ?? []).map((v) => v + b.slice(1))];
    for (const h of heads) {
      out.add(h);
      if (h.length > 1 && /[くつちきう]$/.test(h)) out.add(`${h.slice(0, -1)}っ`);
    }
  }
  return [...out].sort((a, b) => b.length - a.length);
}
