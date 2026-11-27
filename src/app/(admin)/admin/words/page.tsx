import type { Metadata } from 'next';
import Link from 'next/link';
import { and, asc, count, desc, eq, ilike, isNotNull, ne, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { words } from '@/db/schema';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { inputClass } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import { fold } from '@/lib/text';
import { WordRow } from './word-row';

export const metadata: Metadata = { title: 'Từ vựng' };

const PAGE = 50;
type SP = Promise<{ level?: string; missing?: string; q?: string; page?: string }>;

export default async function AdminWordsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const level = [1, 2, 3, 4, 5].includes(Number(sp.level)) ? Number(sp.level) : 5;
  const missing = sp.missing === '1';
  const q = (sp.q ?? '').trim().slice(0, 40);
  const page = Math.max(1, Math.trunc(Number(sp.page)) || 1);

  const where = and(
    isNotNull(words.jlptLevel),
    eq(words.jlptLevel, level),
    missing ? eq(words.meaningVi, '') : undefined,
    q ? (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(q) ? ilike(words.headword, `%${q}%`) : ilike(words.searchText, `%${fold(q)}%`)) : undefined,
  );
  const [rows, [{ n: total }], [stats]] = await Promise.all([
    db.select({ id: words.id, headword: words.headword, reading: words.reading, meaningEn: words.meaningEn, meaningVi: words.meaningVi, hanViet: words.hanViet, level: words.jlptLevel })
      .from(words).where(where).orderBy(desc(sql`${words.meaningVi} = ''`), asc(words.reading)).limit(PAGE).offset((page - 1) * PAGE),
    db.select({ n: count() }).from(words).where(where),
    db.select({ all: count(), done: sql<number>`count(*) filter (where ${words.meaningVi} <> '')`.mapWith(Number) })
      .from(words).where(and(eq(words.jlptLevel, level), ne(words.headword, ''))),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (patch: Record<string, string | number | null>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ level, missing: missing ? '1' : null, q: q || null, page: null, ...patch })) if (v !== null && v !== '') p.set(k, String(v));
    return `/admin/words?${p}`;
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl">Soạn nghĩa từ vựng</h1>
        <p className="text-sm text-text-muted">
          N{level}: đã có nghĩa Việt {stats.done}/{stats.all} từ. Sửa trực tiếp trong bảng; Enter hoặc rời ô để lưu.
        </p>
      </div>
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {[5, 4, 3, 2, 1].map((l) => (
            <Link key={l} href={href({ level: l })} className={buttonClass(l === level ? 'primary' : 'outline', 'sm')}>N{l}</Link>
          ))}
          <span className="mx-1 h-5 w-px bg-border" aria-hidden />
          <Link href={href({ missing: missing ? null : '1' })} className={buttonClass(missing ? 'primary' : 'ghost', 'sm')}>Chỉ từ thiếu nghĩa Việt</Link>
          <form action="/admin/words" className="ml-auto flex gap-2">
            <input type="hidden" name="level" value={level} />
            {missing && <input type="hidden" name="missing" value="1" />}
            <input name="q" defaultValue={q} placeholder="Từ, cách đọc, nghĩa…" aria-label="Tìm từ" className={inputClass('h-8 w-52 py-1')} />
            <button className={buttonClass('outline', 'sm')}>Tìm</button>
          </form>
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-text-subtle">
                <th className="py-2 pr-3 font-semibold">Từ</th>
                <th className="w-1/4 py-2 pr-3 font-semibold">Nghĩa EN (JMdict)</th>
                <th className="w-40 py-2 pr-3 font-semibold">Hán Việt</th>
                <th className="py-2 pr-3 font-semibold">Nghĩa tiếng Việt</th>
                <th className="py-2"><span className="sr-only">Trạng thái</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((w) => <WordRow key={w.id} {...w} />)}
            </tbody>
          </table>
          {!rows.length && <p className="py-8 text-center text-sm text-text-muted">Không có từ nào khớp bộ lọc.</p>}
        </div>
        {pages > 1 && (
          <nav aria-label="Phân trang" className="flex items-center justify-between text-sm text-text-muted">
            <span>Trang {page}/{pages} · {total} từ</span>
            <div className="flex gap-2">
              <Link href={href({ page: page - 1 })} className={cn(buttonClass('outline', 'sm'), page <= 1 && 'pointer-events-none opacity-50')}>Trước</Link>
              <Link href={href({ page: page + 1 })} className={cn(buttonClass('outline', 'sm'), page >= pages && 'pointer-events-none opacity-50')}>Sau</Link>
            </div>
          </nav>
        )}
      </Card>
    </div>
  );
}
