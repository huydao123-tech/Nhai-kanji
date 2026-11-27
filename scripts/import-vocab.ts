// Nhập từ vựng JLPT N5–N1 từ OpenJLPT (CC BY-SA 4.0) thành bộ "Từ vựng Nx", chia bài LESSON_SIZE từ.
//   npm run data:fetch && npm run data:import && npm run data:vocab
// Thứ tự trong cấp: từ phổ biến trước (nhãn tần suất JMdict). Bài cập nhật theo số thứ tự (giữ id),
// nên chạy lại không làm mất tiến độ người học. Giữ nghĩa Việt đã soạn.
import './load-env';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { and, eq, inArray, notInArray, sql } from 'drizzle-orm';
import { fold } from '../src/lib/text';

const { ensureDatabase } = await import('./local-db');
const stopLocalDb = await ensureDatabase();
const { getConn } = await import('../src/db/client');
const conn = getConn();
const { kanji, words, wordExamples, vocabSets, vocabLessons, lessonWords } = await import('../src/db/schema');
const { db } = conn;

const LESSON_SIZE = 20;
const MAX_EXAMPLES = 3;
const HAN = /\p{Script=Han}/u;
const raw = (f: string) => join(process.cwd(), 'data/raw', f);

type Entry = {
  word: string; reading: string; romaji: string; meanings: string[]; level: string; pos: string[]; jmdict_id: number | null;
  examples?: { ja: string; furigana?: string; en?: string; tatoeba_id?: number }[];
};

// Âm Hán Việt của từng chữ (âm chính đã soạn ở admin nếu có).
const hv = new Map((await db.select({ char: kanji.char, hanViet: kanji.hanViet }).from(kanji)).map((k) => [k.char, k.hanViet[0] ?? '']));
const hanVietOf = (w: string) => {
  const chars = [...w].filter((c) => HAN.test(c) && c !== '々');
  const parts = chars.map((c) => hv.get(c) ?? '');
  return parts.length && parts.every(Boolean) ? parts.join(' ') : ''; // thiếu một chữ thì bỏ trống, tránh ghép nửa vời
};

// Độ phổ biến theo JMdict: điểm thấp = phổ biến hơn (cùng cách tính với data:words).
const jmdict = gunzipSync(readFileSync(raw('JMdict_e.gz'))).toString('utf8');
const commonness = new Map<number, number>();
for (const m of jmdict.matchAll(/<entry>\s*<ent_seq>(\d+)<\/ent_seq>([\s\S]*?)<\/entry>/g)) {
  const pri = [...m[2].matchAll(/<(?:ke|re)_pri>([^<]*)</g)].map((p) => p[1]);
  if (!pri.length) continue;
  const nf = pri.find((p) => p.startsWith('nf'));
  let s = nf ? Number(nf.slice(2)) : 49;
  if (pri.includes('ichi1')) s -= 14;
  if (pri.includes('spec1')) s -= 10;
  if (pri.includes('news1')) s -= 2;
  if (pri.includes('spec2') || pri.includes('ichi2')) s -= 2;
  commonness.set(Number(m[1]), s);
}

let totalWords = 0, totalLessons = 0, totalExamples = 0;
for (const n of [5, 4, 3, 2, 1]) {
  const entries = (JSON.parse(readFileSync(raw(`openjlpt-vocab-n${n}.json`), 'utf8')) as Entry[])
    .filter((e) => e.word && e.reading && e.meanings?.length);
  // Một cặp (chữ, cách đọc) chỉ một lần trong cấp.
  const seen = new Set<string>();
  const list = entries
    .filter((e) => !seen.has(`${e.word}|${e.reading}`) && seen.add(`${e.word}|${e.reading}`))
    .map((e, i) => ({ e, i, score: (e.jmdict_id && commonness.get(e.jmdict_id)) ?? 60 }))
    .sort((a, b) => a.score - b.score || a.i - b.i)
    .map((x) => x.e);

  const rows = list.map((e) => {
    const hanViet = hanVietOf(e.word);
    const meaningEn = e.meanings.slice(0, 4).join('; ');
    return {
      headword: e.word, reading: e.reading, pos: e.pos ?? [], hanViet, meaningEn, jmdictId: e.jmdict_id, jlptLevel: n,
      published: true, searchText: fold([e.word, e.reading, e.romaji, hanViet, meaningEn].join(' ')),
      source: { openjlpt: 'bf4e1ee', license: 'CC BY-SA 4.0' },
    };
  });

  await db.transaction(async (tx) => {
    for (let i = 0; i < rows.length; i += 500) {
      await tx.insert(words).values(rows.slice(i, i + 500)).onConflictDoUpdate({
        target: [words.headword, words.reading],
        set: {
          pos: sql`excluded.pos`, meaningEn: sql`excluded.meaning_en`, jmdictId: sql`excluded.jmdict_id`,
          // Từ có ở nhiều cấp: giữ cấp dễ nhất (N5 = 5). Import chạy N5 → N1.
          jlptLevel: sql`greatest(coalesce(${words.jlptLevel}, 0), excluded.jlpt_level)`, published: sql`true`, source: sql`excluded.source`,
          // Hán Việt / tìm kiếm: giữ bản đã soạn tay (có nghĩa Việt).
          hanViet: sql`case when ${words.meaningVi} = '' then excluded.han_viet else ${words.hanViet} end`,
          searchText: sql`case when ${words.meaningVi} = '' then excluded.search_text else ${words.searchText} end`,
          updatedAt: sql`now()`,
        },
      });
    }
    const ids = new Map<string, string>();
    for (let i = 0; i < rows.length; i += 1000) {
      const part = rows.slice(i, i + 1000);
      for (const r of await tx.select({ id: words.id, h: words.headword, r: words.reading }).from(words).where(inArray(words.headword, part.map((x) => x.headword)))) {
        ids.set(`${r.h}|${r.r}`, r.id);
      }
    }
    const idOf = (e: Entry) => ids.get(`${e.word}|${e.reading}`)!;

    // Câu ví dụ: thay toàn bộ câu từ OpenJLPT của các từ này (câu soạn tay không có source.openjlpt thì giữ).
    const wordIds = list.map(idOf);
    for (let i = 0; i < wordIds.length; i += 1000) {
      await tx.delete(wordExamples).where(and(inArray(wordExamples.wordId, wordIds.slice(i, i + 1000)), sql`${wordExamples.source} ? 'openjlpt'`));
    }
    const ex = list.flatMap((e) =>
      (e.examples ?? []).slice(0, MAX_EXAMPLES).map((x, ord) => ({
        wordId: idOf(e), jp: x.ja, en: x.en ?? '', furigana: x.furigana ?? '', tatoebaId: x.tatoeba_id ?? null, ord,
        source: { openjlpt: true, tatoeba: 'CC BY 2.0 FR' },
      })),
    );
    for (let i = 0; i < ex.length; i += 1000) await tx.insert(wordExamples).values(ex.slice(i, i + 1000));
    totalExamples += ex.length;

    // Bộ + bài.
    const [set] = await tx
      .insert(vocabSets)
      .values({ slug: `n${n}`, title: `Từ vựng N${n}`, jlptLevel: n, kind: 'course', ord: 6 - n, published: true,
        description: `${list.length} từ thường gặp ở trình độ N${n}, chia ${Math.ceil(list.length / LESSON_SIZE)} bài, từ phổ biến học trước.` })
      .onConflictDoUpdate({ target: vocabSets.slug, set: { description: sql`excluded.description`, updatedAt: sql`now()` } })
      .returning({ id: vocabSets.id });

    const lessonCount = Math.ceil(list.length / LESSON_SIZE);
    const lessonRows = Array.from({ length: lessonCount }, (_, i) => {
      const chunk = list.slice(i * LESSON_SIZE, (i + 1) * LESSON_SIZE);
      return { setId: set.id, slug: String(i + 1), title: `Bài ${i + 1}`, subtitle: chunk.slice(0, 4).map((e) => e.word).join('、'), ord: i + 1 };
    });
    const lessons = await tx.insert(vocabLessons).values(lessonRows)
      .onConflictDoUpdate({ target: [vocabLessons.setId, vocabLessons.ord], set: { slug: sql`excluded.slug`, title: sql`excluded.title`, subtitle: sql`excluded.subtitle`, updatedAt: sql`now()` } })
      .returning({ id: vocabLessons.id, ord: vocabLessons.ord });
    await tx.delete(vocabLessons).where(and(eq(vocabLessons.setId, set.id), notInArray(vocabLessons.ord, lessonRows.map((l) => l.ord))));
    const lessonIds = lessons.map((l) => l.id);
    await tx.delete(lessonWords).where(inArray(lessonWords.lessonId, lessonIds));
    const lw = lessons.flatMap((l) =>
      list.slice((l.ord - 1) * LESSON_SIZE, l.ord * LESSON_SIZE).map((e, i) => ({ lessonId: l.id, wordId: idOf(e), ord: i + 1 })),
    );
    for (let i = 0; i < lw.length; i += 1000) await tx.insert(lessonWords).values(lw.slice(i, i + 1000));
    totalLessons += lessonCount;
  });
  totalWords += list.length;
  console.log(`✓ N${n}: ${list.length} từ, ${Math.ceil(list.length / LESSON_SIZE)} bài`);
}

console.log(`✓ tổng ${totalWords} từ, ${totalLessons} bài, ${totalExamples} câu ví dụ`);
await conn.close();
await stopLocalDb();
