import type { Metadata } from 'next';
import Link from 'next/link';
import { and, asc, count, eq, ilike, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { grammarBooks, grammarLessons, grammarPoints } from '@/db/schema';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { inputClass } from '@/components/ui/field';
import { fold } from '@/lib/text';
import { GrammarRow } from './grammar-row';

export const metadata: Metadata = { title: 'Ngữ pháp' };

type SP = Promise<{ level?: string; missing?: string; q?: string }>;

export default async function AdminGrammarPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const level = [1, 2, 3, 4, 5].includes(Number(sp.level)) ? Number(sp.level) : 5;
  const missing = sp.missing === '1';
  const q = (sp.q ?? '').trim().slice(0, 40);
  const jp = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(q);

  const base = eq(grammarBooks.jlptLevel, level);
  const where = and(
    base,
    missing ? eq(grammarPoints.meaningVi, '') : undefined,
    q ? (jp ? ilike(grammarPoints.pattern, `%${q}%`) : ilike(grammarPoints.searchText, `%${fold(q)}%`)) : undefined,
  );
  const from = () => db.select({
    id: grammarPoints.id, slug: grammarPoints.slug, pattern: grammarPoints.pattern, formation: grammarPoints.formation, meaningEn: grammarPoints.meaningEn,
    notesEn: grammarPoints.notesEn, meaningVi: grammarPoints.meaningVi, explanationVi: grammarPoints.explanationVi, lesson: grammarLessons.slug, book: grammarBooks.slug,
  }).from(grammarPoints)
    .innerJoin(grammarLessons, eq(grammarLessons.id, grammarPoints.lessonId))
    .innerJoin(grammarBooks, eq(grammarBooks.id, grammarLessons.bookId));
  const [rows, [stats]] = await Promise.all([
    from().where(where).orderBy(asc(grammarLessons.ord), asc(grammarPoints.ord)),
    db.select({ all: count(), done: sql<number>`count(*) filter (where ${grammarPoints.meaningVi} <> '')`.mapWith(Number) })
      .from(grammarPoints).innerJoin(grammarLessons, eq(grammarLessons.id, grammarPoints.lessonId)).innerJoin(grammarBooks, eq(grammarBooks.id, grammarLessons.bookId)).where(base),
  ]);
  const href = (patch: Record<string, string | number | null>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ level, missing: missing ? '1' : null, q: q || null, ...patch })) if (v !== null && v !== '') p.set(k, String(v));
    return `/admin/grammar?${p}`;
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl">Soạn ngữ pháp</h1>
        <p className="text-sm text-text-muted">N{level}: đã có nghĩa Việt {stats.done}/{stats.all} mẫu. Enter (ô nghĩa), Ctrl+Enter (ô giải thích) hoặc rời ô để lưu.</p>
      </div>
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {[5, 4, 3, 2, 1].map((l) => (
            <Link key={l} href={href({ level: l })} className={buttonClass(l === level ? 'primary' : 'outline', 'sm')}>N{l}</Link>
          ))}
          <span className="mx-1 h-5 w-px bg-border" aria-hidden />
          <Link href={href({ missing: missing ? null : '1' })} className={buttonClass(missing ? 'primary' : 'ghost', 'sm')}>Chỉ mẫu thiếu nghĩa Việt</Link>
          <form action="/admin/grammar" className="ml-auto flex gap-2">
            <input type="hidden" name="level" value={level} />
            {missing && <input type="hidden" name="missing" value="1" />}
            <input name="q" defaultValue={q} placeholder="Mẫu, romaji, nghĩa…" aria-label="Tìm mẫu" className={inputClass('h-8 w-52 py-1')} />
            <button className={buttonClass('outline', 'sm')}>Tìm</button>
          </form>
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-text-subtle">
                <th className="w-48 py-2 pr-3 font-semibold">Mẫu</th>
                <th className="w-1/3 py-2 pr-3 font-semibold">Tiếng Anh (OpenJLPT)</th>
                <th className="py-2 pr-3 font-semibold">Tiếng Việt</th>
                <th className="py-2"><span className="sr-only">Trạng thái</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => <GrammarRow key={r.id} {...r} href={`/bunpo/${r.book}/${r.lesson}/${r.slug}`} />)}
            </tbody>
          </table>
          {!rows.length && <p className="py-8 text-center text-sm text-text-muted">Không có mẫu nào khớp bộ lọc.</p>}
        </div>
      </Card>
    </div>
  );
}
