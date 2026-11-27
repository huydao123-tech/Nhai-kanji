// Nhập từ ví dụ cho trang kanji từ JMdict (EDRDG, CC BY-SA 4.0): mỗi chữ tối đa PER_KANJI từ thông dụng.
//   npm run data:fetch && npm run data:import && npm run data:words
// JMdict chỉ có nghĩa tiếng Anh; nghĩa Việt soạn sau ở admin. Chạy lại an toàn: giữ meaning_vi đã soạn.
import './load-env';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { inArray, sql } from 'drizzle-orm';

const { ensureDatabase } = await import('./local-db');
const stopLocalDb = await ensureDatabase();
const { getConn } = await import('../src/db/client');
const conn = getConn();
const { kanji, kanjiWords, words } = await import('../src/db/schema');
const { db } = conn;

const PER_KANJI = 8;
const HAN = /\p{Script=Han}/u;
const KANA = /^[\p{Script=Hiragana}\p{Script=Katakana}ー々]$/u;

const kanjiRows = await db.select({ id: kanji.id, char: kanji.char, hanViet: kanji.hanViet, level: kanji.jlptLevel }).from(kanji).where(sql`${kanji.jlptLevel} is not null`);
const known = new Map(kanjiRows.map((k) => [k.char, k]));

type Cand = { seq: number; headword: string; reading: string; pos: string[]; meaningEn: string; score: number };
const xml = gunzipSync(readFileSync(join(process.cwd(), 'data/raw/JMdict_e.gz'))).toString('utf8');
const all = (s: string, tag: string) => [...s.matchAll(new RegExp(`<${tag}>([^<]*)</${tag}>`, 'g'))].map((m) => m[1]);

// Điểm phổ biến (thấp = phổ biến hơn), từ các nhãn ke_pri của JMdict. nf đếm theo báo chí nên
// ichi1/spec1 (danh sách từ thông dụng) được trọng số cao hơn để ví dụ sát người học.
function score(pri: string[], chars: string[]) {
  const len = chars.length;
  const nf = pri.find((p) => p.startsWith('nf'));
  let s = nf ? Number(nf.slice(2)) : 49;
  if (pri.includes('ichi1')) s -= 14;
  if (pri.includes('spec1')) s -= 10;
  if (pri.includes('news1')) s -= 2;
  if (pri.includes('spec2') || pri.includes('ichi2')) s -= 2;
  if (len === 1) s += 3; // ưu tiên từ ghép làm ví dụ
  if (len >= 4) s += 4;
  // nf01 gộp 500 từ đầu nên hay hoà điểm: từ có kanji khó nhất ở cấp dễ hơn đứng trước (N5 = 0, N1 = 4).
  const hardest = Math.min(...chars.map((c) => known.get(c)?.level ?? 5));
  return s + (5 - hardest) * 1.5;
}

const cands: Cand[] = [];
for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
  const e = m[1];
  if (!e.includes('<ke_pri>')) continue;
  const seq = Number(all(e, 'ent_seq')[0]);
  const rEls = [...e.matchAll(/<r_ele>([\s\S]*?)<\/r_ele>/g)].map((r) => ({
    reb: all(r[1], 'reb')[0], restr: all(r[1], 're_restr'), nokanji: r[1].includes('<re_nokanji'),
  }));
  const sense = e.match(/<sense>([\s\S]*?)<\/sense>/)?.[1] ?? '';
  const glosses = all(sense, 'gloss').slice(0, 3);
  if (!glosses.length) continue;
  const pos = all(sense, 'pos').map((p) => p.replace(/^&|;$/g, ''));
  for (const k of e.matchAll(/<k_ele>([\s\S]*?)<\/k_ele>/g)) {
    const keb = all(k[1], 'keb')[0];
    const pri = all(k[1], 'ke_pri');
    if (!pri.length || k[1].includes('<ke_inf>')) continue; // bỏ cách viết hiếm / ateji / bất quy tắc
    const chars = [...keb];
    if (!chars.some((c) => HAN.test(c)) || !chars.every((c) => known.has(c) || KANA.test(c))) continue;
    const reading = rEls.find((r) => !r.nokanji && (!r.restr.length || r.restr.includes(keb)))?.reb;
    if (!reading) continue;
    cands.push({ seq, headword: keb, reading, pos, meaningEn: glosses.join('; '), score: score(pri, chars) });
  }
}

// Mỗi kanji: các từ chứa nó, phổ biến nhất trước; một mục JMdict chỉ lấy một cách viết.
const byKanji = new Map<string, Cand[]>();
for (const c of cands.sort((a, b) => a.score - b.score || a.headword.length - b.headword.length)) {
  for (const ch of new Set([...c.headword].filter((x) => known.has(x)))) {
    const list = byKanji.get(ch) ?? [];
    // Hai mục JMdict cùng cách viết + cách đọc là cùng một dòng words.
    if (list.length < PER_KANJI && !list.some((w) => w.seq === c.seq || (w.headword === c.headword && w.reading === c.reading))) list.push(c);
    byKanji.set(ch, list);
  }
}

const picked = new Map<string, Cand>();
for (const list of byKanji.values()) for (const c of list) picked.set(`${c.headword}|${c.reading}`, c);
const hanVietOf = (hw: string) => [...hw].map((c) => known.get(c)?.hanViet[0]).filter(Boolean).join(' ');

const rows = [...picked.values()].map((c) => ({
  headword: c.headword, reading: c.reading, pos: c.pos, hanViet: hanVietOf(c.headword), meaningEn: c.meaningEn,
  jmdictId: c.seq, published: true, source: { jmdict: 'JMdict_e (EDRDG, CC BY-SA 4.0)' },
}));

await db.transaction(async (tx) => {
  for (let i = 0; i < rows.length; i += 500) {
    await tx.insert(words).values(rows.slice(i, i + 500)).onConflictDoUpdate({
      target: [words.headword, words.reading],
      set: {
        pos: sql`excluded.pos`, hanViet: sql`excluded.han_viet`, meaningEn: sql`excluded.meaning_en`,
        jmdictId: sql`excluded.jmdict_id`, source: sql`excluded.source`, updatedAt: sql`now()`,
      },
    });
  }
  const ids = new Map<string, string>();
  for (let i = 0; i < rows.length; i += 1000) {
    const part = rows.slice(i, i + 1000);
    const got = await tx.select({ id: words.id, headword: words.headword, reading: words.reading }).from(words)
      .where(inArray(words.headword, part.map((r) => r.headword)));
    for (const g of got) ids.set(`${g.headword}|${g.reading}`, g.id);
  }
  const links = [...byKanji].flatMap(([ch, list]) =>
    list.map((c, i) => ({ kanjiId: known.get(ch)!.id, wordId: ids.get(`${c.headword}|${c.reading}`)!, ord: i + 1 })),
  );
  await tx.delete(kanjiWords);
  for (let i = 0; i < links.length; i += 1000) await tx.insert(kanjiWords).values(links.slice(i, i + 1000));
});

const covered = [...byKanji.values()].filter((l) => l.length).length;
console.log(`✓ ${rows.length} từ; ${covered}/${kanjiRows.length} kanji có từ ví dụ`);
await conn.close();
await stopLocalDb();
