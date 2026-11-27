// Nhập một bộ từ vựng từ file CSV thành bộ RIÊNG TƯ (phải đăng nhập mới xem). Dùng cho tài liệu của bạn.
//   npm run data:set -- <file.csv> --slug rieng-n4 --title "Từ vựng N4" --level 4 [--size 20]
// CSV (dòng đầu là tiêu đề): bai,tu,cach_doc,nghia,han_viet
//   - bai: số bài; để trống thì chia tự động mỗi --size từ một bài.
//   - han_viet: không bắt buộc; trống thì ghép từ âm chính của từng chữ.
// Chạy lại cùng --slug: thay toàn bộ nội dung bộ (bài giữ id theo số thứ tự).
import './load-env';
import { readFileSync } from 'node:fs';
import { and, eq, inArray, notInArray, sql } from 'drizzle-orm';
import { fold } from '../src/lib/text';

const args = process.argv.slice(2);
const opt = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const file = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const slug = opt('slug');
const title = opt('title');
const level = Number(opt('level'));
const size = Number(opt('size') ?? 20);
if (!file || !slug || !/^[a-z0-9-]+$/.test(slug) || !title || !(level >= 1 && level <= 5) || !(size >= 5 && size <= 100)) {
  console.error('Cách dùng: npm run data:set -- <file.csv> --slug <a-z0-9-> --title "<tên>" --level <1-5> [--size 20]');
  process.exit(1);
}

/** CSV theo RFC 4180 (ngoặc kép, dấu phẩy và xuống dòng trong ô). */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); if (row.some((c) => c.trim())) rows.push(row); }
  return rows;
}

const [head, ...body] = parseCsv(readFileSync(file, 'utf8').replace(/^﻿/, ''));
const col = (name: string) => head.findIndex((h) => fold(h).replace(/\s+/g, '_') === name);
const C = { bai: col('bai'), tu: col('tu'), doc: col('cach_doc'), nghia: col('nghia'), hv: col('han_viet') };
if (C.tu < 0 || C.doc < 0 || C.nghia < 0) { console.error('Thiếu cột tu / cach_doc / nghia.'); process.exit(1); }

const entries = body.map((r, i) => ({
  line: i + 2,
  lesson: C.bai >= 0 && r[C.bai]?.trim() ? Number(r[C.bai]) : null,
  word: r[C.tu]?.trim() ?? '', reading: r[C.doc]?.trim() ?? '',
  meaning: (r[C.nghia] ?? '').trim().replace(/\s+/g, ' '),
  hanViet: C.hv >= 0 ? (r[C.hv] ?? '').trim().replace(/\s+/g, ' ').toLowerCase() : '',
}));
const bad = entries.filter((e) => !e.word || !e.reading || !e.meaning || (e.lesson !== null && !Number.isInteger(e.lesson)));
if (bad.length) { console.error(`Dòng thiếu dữ liệu: ${bad.slice(0, 10).map((e) => e.line).join(', ')}${bad.length > 10 ? '…' : ''}`); process.exit(1); }

// Nhóm theo bài (giữ thứ tự xuất hiện); không có cột bài thì chia đều.
const groups: { n: number; items: typeof entries }[] = [];
if (entries.every((e) => e.lesson !== null)) {
  for (const e of entries) {
    const g = groups.at(-1);
    if (g && g.n === e.lesson) g.items.push(e); else groups.push({ n: e.lesson!, items: [e] });
  }
} else {
  for (let i = 0; i < entries.length; i += size) groups.push({ n: groups.length + 1, items: entries.slice(i, i + size) });
}

const { ensureDatabase } = await import('./local-db');
const stopLocalDb = await ensureDatabase();
const { getConn } = await import('../src/db/client');
const conn = getConn();
const { kanji, words, vocabSets, vocabLessons, lessonWords } = await import('../src/db/schema');
const { db } = conn;

const HAN = /\p{Script=Han}/u;
const hvOf = new Map((await db.select({ char: kanji.char, hanViet: kanji.hanViet }).from(kanji)).map((k) => [k.char, k.hanViet[0] ?? '']));
const composeHv = (w: string) => {
  const parts = [...w.replace(/［.*?］|\[.*?\]/g, '').split(/[／/]/)[0]].filter((c) => HAN.test(c) && c !== '々').map((c) => hvOf.get(c) ?? '');
  return parts.length && parts.every(Boolean) ? parts.join(' ') : '';
};

let reused = 0, created = 0;
await db.transaction(async (tx) => {
  const [set] = await tx
    .insert(vocabSets)
    .values({ slug, title, jlptLevel: level, kind: 'extra', ord: 100, published: false, description: `${entries.length} từ, ${groups.length} bài. Bộ riêng tư: đăng nhập mới xem được.` })
    .onConflictDoUpdate({ target: vocabSets.slug, set: { title: sql`excluded.title`, jlptLevel: sql`excluded.jlpt_level`, description: sql`excluded.description`, published: sql`false`, updatedAt: sql`now()` } })
    .returning({ id: vocabSets.id });

  // Từ: dùng lại dòng có sẵn khi khớp đúng chữ + cách đọc; nếu không, tạo dòng riêng tư.
  const existing = new Map<string, { id: string; private: boolean }>();
  const heads = [...new Set(entries.map((e) => e.word))];
  for (let i = 0; i < heads.length; i += 1000) {
    for (const w of await tx.select({ id: words.id, h: words.headword, r: words.reading, p: words.private }).from(words).where(inArray(words.headword, heads.slice(i, i + 1000)))) {
      existing.set(`${w.h}|${w.r}`, { id: w.id, private: w.p });
    }
  }
  const ids = new Map<string, string>();
  const fresh = entries.filter((e) => !existing.has(`${e.word}|${e.reading}`));
  const freshRows = [...new Map(fresh.map((e) => [`${e.word}|${e.reading}`, e])).values()].map((e) => {
    const hanViet = e.hanViet || composeHv(e.word);
    return {
      headword: e.word, reading: e.reading, hanViet, meaningVi: e.meaning, jlptLevel: null, published: true, private: true,
      searchText: fold([e.word, e.reading, hanViet, e.meaning].join(' ')), source: { privateSet: slug },
    };
  });
  for (let i = 0; i < freshRows.length; i += 500) {
    for (const w of await tx.insert(words).values(freshRows.slice(i, i + 500)).returning({ id: words.id, h: words.headword, r: words.reading })) ids.set(`${w.h}|${w.r}`, w.id);
  }
  for (const [k, v] of existing) {
    ids.set(k, v.id);
    // Dòng riêng tư tạo ở lần nhập trước: cập nhật theo file.
    if (v.private) {
      const e = entries.find((x) => `${x.word}|${x.reading}` === k)!;
      const hanViet = e.hanViet || composeHv(e.word);
      await tx.update(words).set({ meaningVi: e.meaning, hanViet, searchText: fold([e.word, e.reading, hanViet, e.meaning].join(' ')), updatedAt: new Date() }).where(eq(words.id, v.id));
    }
  }
  created = freshRows.length;
  reused = [...existing.values()].filter((v) => !v.private).length;

  // Bài: cập nhật theo số thứ tự, xoá bài thừa; thay toàn bộ lesson_words.
  const lessonRows = groups.map((g, i) => ({
    setId: set.id, slug: String(g.n), title: `Bài ${g.n}`, ord: i + 1,
    subtitle: g.items.slice(0, 4).map((e) => e.word.replace(/［.*?］/g, '')).join('、'),
  }));
  const lessons = await tx.insert(vocabLessons).values(lessonRows)
    .onConflictDoUpdate({ target: [vocabLessons.setId, vocabLessons.ord], set: { slug: sql`excluded.slug`, title: sql`excluded.title`, subtitle: sql`excluded.subtitle`, updatedAt: sql`now()` } })
    .returning({ id: vocabLessons.id, ord: vocabLessons.ord });
  await tx.delete(vocabLessons).where(and(eq(vocabLessons.setId, set.id), notInArray(vocabLessons.ord, lessonRows.map((l) => l.ord))));
  await tx.delete(lessonWords).where(inArray(lessonWords.lessonId, lessons.map((l) => l.id)));
  const lw = lessons.flatMap((l) => {
    const seen = new Set<string>();
    return groups[l.ord - 1].items
      .filter((e) => !seen.has(ids.get(`${e.word}|${e.reading}`)!) && seen.add(ids.get(`${e.word}|${e.reading}`)!))
      .map((e, i) => ({ lessonId: l.id, wordId: ids.get(`${e.word}|${e.reading}`)!, ord: i + 1, meaningVi: e.meaning, hanViet: e.hanViet || composeHv(e.word) }));
  });
  for (let i = 0; i < lw.length; i += 1000) await tx.insert(lessonWords).values(lw.slice(i, i + 1000));
});

console.log(`✓ ${title} (${slug}, riêng tư): ${entries.length} từ, ${groups.length} bài; dùng lại ${reused} từ có sẵn, tạo ${created} từ riêng`);
await conn.close();
await stopLocalDb();
