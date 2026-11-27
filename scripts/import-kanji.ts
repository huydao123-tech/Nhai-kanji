// Nhập kanji N5–N1 (danh sách JLPT của Jonathan Waller) với dữ liệu KANJIDIC2 + nét và cây cấu tạo KanjiVG,
// cùng 214 bộ thủ Khang Hy kèm tên Việt.
//   npm run data:fetch && npm run data:import
// Chạy lại an toàn: giữ nghĩa Việt, gợi ý nhớ và chiết tự đã soạn ở /admin.
// Chưa có DATABASE_URL thì dùng DB cục bộ (scripts/local-db.ts), chạy được cả khi `npm run dev` đang mở.
import './load-env';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { XMLParser } from 'fast-xml-parser';
import { and, inArray, isNotNull, notInArray, sql } from 'drizzle-orm';
import { searchText } from '../src/lib/text';
import type { PartNode } from '../src/db/schema';
import { RADICALS_VI } from './data/radicals-vi';
import { countVotes, kanjidicHanViet, mergedVotes, rankReadings } from './lib/hanviet-rank';

const { ensureDatabase } = await import('./local-db');
const stopLocalDb = await ensureDatabase();
const { getConn } = await import('../src/db/client');
const conn = getConn();
const { kanji, kanjiComponents, radicals } = await import('../src/db/schema');
const { db } = conn;

const rawPath = (f: string) => join(process.cwd(), 'data/raw', f);
const gz = (f: string) => gunzipSync(readFileSync(rawPath(f))).toString('utf8');
const arr = <T>(x: T | T[] | undefined): T[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
const text = (x: unknown): string => (typeof x === 'object' && x !== null ? String((x as { '#text': unknown })['#text'] ?? '') : String(x ?? ''));

// ---------- Bộ thủ ----------
const RADICAL_STROKES: [number, number][] = [
  [6, 1], [29, 2], [60, 3], [94, 4], [117, 5], [146, 6], [166, 7], [175, 8], [186, 9],
  [194, 10], [200, 11], [204, 12], [208, 13], [210, 14], [211, 15], [213, 16], [214, 17],
];
const radicalStrokes = (n: number) => RADICAL_STROKES.find(([last]) => n <= last)![1];

const radicalRows = RADICALS_VI.map(([number, glyph, hanViet, meaningVi, variants]) => ({
  number, glyph, hanViet, meaningVi, variants, strokes: radicalStrokes(number),
}));
await db.insert(radicals).values(radicalRows).onConflictDoUpdate({
  target: radicals.number,
  set: {
    glyph: sql`excluded.glyph`, strokes: sql`excluded.strokes`, variants: sql`excluded.variants`,
    // Tên đã sửa tay trong DB thì giữ.
    hanViet: sql`coalesce(nullif(${radicals.hanViet}, ''), excluded.han_viet)`,
    meaningVi: sql`coalesce(nullif(${radicals.meaningVi}, ''), excluded.meaning_vi)`,
    updatedAt: sql`now()`,
  },
});
const radicalRowsDb = await db.select({ id: radicals.id, number: radicals.number, glyph: radicals.glyph, variants: radicals.variants }).from(radicals);
const radicalId = new Map(radicalRowsDb.map((r) => [r.number, r.id]));
const radicalByGlyph = new Map<string, string>();
for (const r of radicalRowsDb) for (const g of [r.glyph, ...r.variants]) if (!radicalByGlyph.has(g)) radicalByGlyph.set(g, r.id);
console.log(`✓ ${radicalRows.length} bộ thủ`);

// ---------- JLPT N5–N1 ----------
const lists = JSON.parse(readFileSync(rawPath('kanji_lists.json'), 'utf8')).JLPT.versions.TANOS.characters as Record<string, string>;
const levelOf = new Map<string, number>();
for (const [name, chars] of Object.entries(lists)) for (const c of chars) levelOf.set(c, Number(name.slice(1)));

// ---------- KanjiVG: nét + cây cấu tạo ----------
const kvg = gz('kanjivg.xml.gz');
const fragment = (ch: string) => {
  const id = `kvg:kanji_${ch.codePointAt(0)!.toString(16).padStart(5, '0')}`;
  const start = kvg.indexOf(`<kanji id="${id}">`);
  return start < 0 ? null : kvg.slice(start, kvg.indexOf('</kanji>', start));
};
const toSvg = (paths: string[]) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 109 109">${paths.map((d, i) => `<path id="s${i + 1}" d="${d}"/>`).join('')}</svg>`;

type RawNode = { e?: string; part?: boolean; r?: PartNode['r']; c: RawNode[] };
function partsTree(frag: string): PartNode | null {
  const root: RawNode = { c: [] };
  const stack = [root];
  for (const m of frag.matchAll(/<g\b([^>]*)>|<\/g>/g)) {
    if (m[0] === '</g>') { stack.pop(); continue; }
    const attr = (name: string) => m[1].match(new RegExp(`kvg:${name}="([^"]*)"`))?.[1];
    const node: RawNode = {
      e: attr('element'),
      part: attr('part') !== undefined,
      r: attr('phon') !== undefined ? 'sound' : attr('radical') !== undefined ? 'meaning' : undefined,
      c: [],
    };
    stack.at(-1)!.c.push(node);
    stack.push(node);
  }
  // Nhóm không có element: thay bằng các con; nhóm tách đôi (kvg:part) cùng element: gộp làm một.
  const clean = (nodes: RawNode[], depth: number): PartNode[] => {
    const out: PartNode[] = [];
    const seenParts = new Set<string>();
    for (const n of nodes) {
      if (!n.e) { out.push(...clean(n.c, depth)); continue; }
      if (n.part) { if (seenParts.has(n.e)) continue; seenParts.add(n.e); }
      const children = depth < 5 ? clean(n.c, depth + 1) : [];
      out.push({ e: n.e, ...(n.r && { r: n.r }), ...(children.length > 1 && { c: children }) });
    }
    return out;
  };
  const top = clean(root.c, 0)[0];
  return top ?? null;
}

// ---------- KANJIDIC2 ----------
type Reading = { '#text': string; r_type: string };
type Meaning = string | { '#text': string; m_lang?: string };
type Char = {
  literal: string;
  radical: { rad_value: { '#text': number; rad_type: string } | { '#text': number; rad_type: string }[] };
  misc: { stroke_count: number | number[]; freq?: number };
  reading_meaning?: { rmgroup?: { reading?: Reading | Reading[]; meaning?: Meaning | Meaning[] } };
};

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '', textNodeName: '#text', processEntities: false });
const kanjidicXml = gz('kanjidic2.xml.gz');
const doc = parser.parse(kanjidicXml.replace(/<!DOCTYPE[\s\S]*?\]>/, ''));

// Âm Hán Việt chính: KANJIDIC2 xếp theo thứ tự cũ (校 giáo, 生 sanh); xếp lại theo cách dùng trong từ ghép CVDICT.
const hv = kanjidicHanViet(kanjidicXml);
const hvVotes = countVotes(readFileSync(rawPath('CVDICT.u8'), 'utf8'), hv.candidates);
const rankHanViet = (c: string, list: string[]) => rankReadings(list, mergedVotes(hvVotes, c, hv.variants.get(c)));
const chars: Char[] = doc.kanjidic2.character;
const kanjidicDate = text(doc.kanjidic2.header?.date_of_creation);

const picked = chars
  .filter((c) => levelOf.has(c.literal))
  .map((c) => {
    const rm = c.reading_meaning?.rmgroup;
    const readings = arr(rm?.reading);
    const byType = (t: string) => readings.filter((r) => r.r_type === t).map((r) => text(r));
    const meaningsEn = arr(rm?.meaning).filter((m) => typeof m !== 'object' || !m.m_lang).map(text);
    const classical = arr(c.radical.rad_value).find((r) => r.rad_type === 'classical');
    return {
      c,
      level: levelOf.get(c.literal)!,
      hanViet: rankHanViet(c.literal, [...new Set(byType('vietnam').map((v) => v.toLowerCase()))]),
      onReadings: byType('ja_on'),
      kunReadings: byType('ja_kun'),
      meaningEn: meaningsEn.join(', '),
      radical: classical ? Number(classical['#text']) : null,
      strokes: Number(arr(c.misc.stroke_count)[0]),
      freq: c.misc.freq ?? 99999,
    };
  });
const missingInKanjidic = [...levelOf.keys()].filter((c) => !picked.some((p) => p.c.literal === c));

// Thứ tự trong cấp: N5 trước; trong cấp theo tần suất (chữ hay gặp trước), rồi số nét.
picked.sort((a, b) => b.level - a.level || a.freq - b.freq || a.strokes - b.strokes);
const order = new Map<number, number>();

let missingSvg = 0;
const trees = new Map<string, PartNode>();
const rows = picked.map((p) => {
  const n = (order.get(p.level) ?? 0) + 1;
  order.set(p.level, n);
  const frag = fragment(p.c.literal);
  const paths = frag ? [...frag.matchAll(/<path [^>]*\bd="([^"]+)"/g)].map((m) => m[1]) : null;
  if (!paths?.length) missingSvg++;
  const tree = frag ? partsTree(frag) : null;
  if (tree) trees.set(p.c.literal, tree);
  return {
    char: p.c.literal,
    hanViet: p.hanViet,
    meaningEn: p.meaningEn,
    onReadings: p.onReadings,
    kunReadings: p.kunReadings,
    strokes: p.strokes,
    jlptLevel: p.level,
    levelOrder: n,
    radicalId: p.radical ? radicalId.get(p.radical) ?? null : null,
    kanjivgSvg: paths?.length ? toSvg(paths) : null,
    partsTree: tree,
    published: true,
    searchText: searchText([p.c.literal, ...p.hanViet, p.meaningEn]),
    source: { kanjidic2: kanjidicDate, kanjivg: 'r20260714', jlpt: 'tanos (J. Waller, CC BY)' },
  };
});
const charsInLists = rows.map((r) => r.char);

await db.transaction(async (tx) => {
  // Gỡ thứ tự cũ trước để không đụng unique (jlpt_level, level_order) khi sắp xếp lại.
  await tx.update(kanji).set({ levelOrder: null }).where(isNotNull(kanji.levelOrder));
  // Chữ không còn trong danh sách JLPT: giữ bản ghi (và phần đã soạn), chỉ bỏ cấp.
  await tx.update(kanji).set({ jlptLevel: null }).where(notInArray(kanji.char, charsInLists));
  for (let i = 0; i < rows.length; i += 200) {
    await tx.insert(kanji).values(rows.slice(i, i + 200)).onConflictDoUpdate({
      target: kanji.char,
      set: {
        // Âm Hán Việt đã soạn tay (có nghĩa Việt) thì giữ thứ tự admin đặt.
        hanViet: sql`case when ${kanji.meaningVi} = '' then excluded.han_viet else ${kanji.hanViet} end`,
        meaningEn: sql`excluded.meaning_en`,
        onReadings: sql`excluded.on_readings`, kunReadings: sql`excluded.kun_readings`,
        strokes: sql`excluded.strokes`, jlptLevel: sql`excluded.jlpt_level`, levelOrder: sql`excluded.level_order`,
        radicalId: sql`excluded.radical_id`, kanjivgSvg: sql`excluded.kanjivg_svg`, partsTree: sql`excluded.parts_tree`,
        searchText: sql`case when ${kanji.meaningVi} = '' then excluded.search_text else ${kanji.searchText} end`,
        source: sql`excluded.source`, updatedAt: sql`now()`,
      },
    });
  }
});

// ---------- Chiết tự mặc định: tầng đầu của cây KanjiVG, chỉ cho chữ chưa có chiết tự ----------
const allKanji = await db.select({ id: kanji.id, char: kanji.char }).from(kanji);
const kanjiIdOf = new Map(allKanji.map((k) => [k.char, k.id]));
const authored = new Set(
  (await db.selectDistinct({ id: kanjiComponents.kanjiId }).from(kanjiComponents)).map((r) => r.id),
);
const componentRows = rows.flatMap((r) => {
  const id = kanjiIdOf.get(r.char)!;
  const parts = trees.get(r.char)?.c ?? [];
  if (authored.has(id) || parts.length < 2) return [];
  return parts.slice(0, 8).map((p, i) => ({
    kanjiId: id,
    partText: p.e,
    partKanjiId: p.e === r.char ? null : (kanjiIdOf.get(p.e) ?? null),
    partRadicalId: radicalByGlyph.get(p.e) ?? null,
    role: p.r ?? ('part' as const),
    ord: i + 1,
  }));
});
for (let i = 0; i < componentRows.length; i += 500) {
  await db.insert(kanjiComponents).values(componentRows.slice(i, i + 500)).onConflictDoNothing();
}

const byLevel = [...order].map(([l, n]) => `N${l}: ${n}`).join(', ');
console.log(`✓ ${rows.length} kanji (${byLevel}); thiếu nét KanjiVG: ${missingSvg}; cây cấu tạo: ${trees.size}`);
if (missingInKanjidic.length) console.log(`! Không có trong KANJIDIC2: ${missingInKanjidic.join(' ')}`);
console.log(`✓ chiết tự mặc định: ${new Set(componentRows.map((c) => c.kanjiId)).size} chữ (${componentRows.length} bộ phận)`);
await conn.close();
await stopLocalDb();
