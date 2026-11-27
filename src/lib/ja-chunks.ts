// Tách câu thành cụm để sắp xếp: từ (Intl.Segmenter) + gộp trợ từ / trợ động từ / dấu câu vào từ trước.
const seg = new Intl.Segmenter('ja', { granularity: 'word' });
const PARTICLE = /^(は|が|を|に|へ|で|と|も|の|や|から|まで|より|ね|よ|か|な|ば|て|た|だ|です|ます|ました|ません|でした|ている|ています|たい|ない|なかった|そう|よう|られ|れる|られる|させ|せる|って|けど|ので|のに|し|ても|でも|だけ|しか|ほど|くらい|ぐらい|など|なら|たら|だろう|でしょう|ください)$/;
const PUNCT = /^[、。？！?!」』）…]+$/;
export function chunks(s: string): string[] | null {
  const words = [...seg.segment(s)].map((x) => x.segment).filter((x) => x.trim());
  const merge = (loose: boolean) => {
    const out: string[] = [];
    for (const w of words) {
      const attach = out.length && (PARTICLE.test(w) || PUNCT.test(w) || (loose && /^[ぁ-ゖ]{1,2}$/.test(w)));
      if (attach) out[out.length - 1] += w; else out.push(w);
    }
    return out;
  };
  let out = merge(true);
  if (out.length < 3) out = merge(false);
  while (out.length > 8) { // gộp cặp ngắn nhất cho đủ gọn
    let k = 0;
    for (let i = 1; i < out.length - 1; i++) if (out[i].length + out[i + 1].length < out[k].length + out[k + 1].length) k = i;
    out.splice(k, 2, out[k] + out[k + 1]);
  }
  return out.length >= 3 && out.join('') === s ? out : null;
}
