// Xếp lại âm Hán Việt của một chữ theo cách dùng hiện đại: đếm âm nào xuất hiện trong các từ ghép của CVDICT
// (từ điển Trung–Việt, CC BY-SA 4.0). Nghĩa của từ ghép Hán Việt thường chính là phiên âm (校長 → "hiệu trưởng"),
// nên với từ n chữ, nghĩa nào đúng n âm tiết và từng âm khớp một âm ứng viên của chữ tương ứng thì tính một phiếu.

const TONES = /[̣̀́̃̉]/g;

/** Khoá so sánh không phụ thuộc vị trí dấu thanh (hoà = hòa, thuỵ = thụy). */
export function toneKey(s: string) {
  const d = s.normalize('NFD').toLowerCase();
  const tone = d.match(TONES)?.[0] ?? '';
  return d.replace(TONES, '').normalize('NFC') + tone;
}

/**
 * candidates: chữ → các âm Hán Việt ứng viên (KANJIDIC2). Trả về chữ → (khoá âm → số phiếu).
 * Mỗi dòng CVDICT: "繁 简 [pinyin] /nghĩa 1/nghĩa 2/".
 */
export function countVotes(cvdict: string, candidates: Map<string, string[]>) {
  const keys = new Map<string, Set<string>>();
  for (const [c, list] of candidates) keys.set(c, new Set(list.map(toneKey)));
  const votes = new Map<string, Map<string, number>>();

  for (const line of cvdict.split('\n')) {
    if (line.startsWith('#')) continue;
    const m = line.match(/^(\S+) (\S+) \[[^\]]*\] \/(.*)\/\s*$/);
    if (!m) continue;
    const trad = [...m[1]], simp = [...m[2]];
    const n = trad.length;
    if (n < 2 || simp.length !== n) continue;
    // Chữ Nhật ở mỗi vị trí: khớp dạng phồn thể hoặc giản thể.
    const pos = trad.map((t, i) => [t, simp[i]].find((c) => keys.has(c)));
    if (pos.some((c) => !c)) continue;
    for (const gloss of m[3].split('/')) {
      const syl = gloss.replace(/\([^)]*\)/g, ' ').trim().toLowerCase().split(/\s+/).filter(Boolean);
      if (syl.length !== n) continue;
      const k = syl.map(toneKey);
      if (!k.every((x, i) => keys.get(pos[i]!)!.has(x))) continue;
      k.forEach((x, i) => {
        const c = pos[i]!;
        const v = votes.get(c) ?? new Map<string, number>();
        v.set(x, (v.get(x) ?? 0) + 1);
        votes.set(c, v);
      });
      break; // một từ chỉ tính một lần
    }
  }
  return votes;
}

/**
 * Từ XML KANJIDIC2: âm Hán Việt ứng viên của mọi chữ, và dạng biến thể của mỗi chữ (発 → 發),
 * để chữ Nhật mới (shinjitai) nhận được phiếu từ từ ghép viết bằng dạng Trung.
 */
export function kanjidicHanViet(xml: string) {
  const candidates = new Map<string, string[]>();
  const byCode = new Map<string, string>();
  const variantCodes = new Map<string, string[]>();
  for (const m of xml.matchAll(/<literal>([^<]+)<\/literal>([\s\S]*?)<\/character>/g)) {
    const [c, body] = [m[1], m[2]];
    const hv = [...body.matchAll(/<reading r_type="vietnam">([^<]+)<\/reading>/g)].map((x) => x[1].toLowerCase());
    if (hv.length) candidates.set(c, [...new Set(hv)]);
    for (const cp of body.matchAll(/<cp_value cp_type="([^"]+)">([^<]+)</g)) byCode.set(`${cp[1]}:${cp[2]}`, c);
    const vs = [...body.matchAll(/<variant var_type="(jis208|jis212|jis213|ucs)">([^<]+)</g)].map((v) => `${v[1]}:${v[2]}`);
    if (vs.length) variantCodes.set(c, vs);
  }
  const variants = new Map<string, string[]>();
  for (const [c, codes] of variantCodes) {
    const list = codes.map((k) => byCode.get(k) ?? (k.startsWith('ucs:') ? String.fromCodePoint(parseInt(k.slice(4), 16)) : undefined)).filter((x): x is string => Boolean(x) && x !== c);
    if (list.length) variants.set(c, list);
  }
  return { candidates, variants };
}

/** Phiếu của một chữ cộng cả phiếu của các dạng biến thể. */
export function mergedVotes(votes: Map<string, Map<string, number>>, c: string, variants: string[] = []) {
  const out = new Map<string, number>();
  for (const x of [c, ...variants]) for (const [k, n] of votes.get(x) ?? []) out.set(k, (out.get(k) ?? 0) + n);
  return out;
}

/** Đưa âm nhiều phiếu nhất lên đầu khi rõ ràng (≥ 3 phiếu và ≥ 2 lần âm đang đứng đầu), giữ thứ tự cũ cho phần còn lại. */
export function rankReadings(list: string[], v: Map<string, number> | undefined) {
  if (!v || list.length < 2) return list;
  const score = (r: string) => v.get(toneKey(r)) ?? 0;
  const best = [...list].sort((a, b) => score(b) - score(a))[0];
  if (best === list[0] || score(best) < 3 || score(best) < 2 * score(list[0])) return list;
  return [best, ...list.filter((r) => r !== best)];
}
