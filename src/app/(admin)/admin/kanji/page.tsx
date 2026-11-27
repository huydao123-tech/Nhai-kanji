import type { Metadata } from 'next';
import Link from 'next/link';
import { and, asc, count, eq, ilike, ne, sql, type SQL } from 'drizzle-orm';
import { db } from '@/db/client';
import { kanji } from '@/db/schema';
import { Badge, LevelBadge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { inputClass } from '@/components/ui/field';
import { buttonClass } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { fold } from '@/lib/text';

export const metadata: Metadata = { title: 'Kanji' };

const PAGE = 60;
const STATUSES = {
  all: 'Tất cả',
  missing: 'Thiếu nghĩa Việt',
  done: 'Đã soạn',
} as const;
type Status = keyof typeof STATUSES;

const statusWhere: Record<Status, SQL | undefined> = {
  all: undefined,
  missing: eq(kanji.meaningVi, ''),
  done: and(ne(kanji.meaningVi, ''), ne(kanji.mnemonicVi, '')),
};

type SP = Promise<{ level?: string; status?: string; q?: string; page?: string }>;

export default async function AdminKanjiPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const level = sp.level === '5' || sp.level === '4' ? Number(sp.level) : null;
  const status: Status = sp.status && sp.status in STATUSES ? (sp.status as Status) : 'all';
  const q = (sp.q ?? '').trim().slice(0, 40);
  const page = Math.max(1, Math.trunc(Number(sp.page)) || 1);

  const levelWhere = level ? eq(kanji.jlptLevel, level) : undefined;
  const qWhere = !q ? undefined : [...q].length === 1 ? eq(kanji.char, q) : ilike(kanji.searchText, `%${fold(q).replace(/[%_\\]/g, '\\$&')}%`);
  const where = and(levelWhere, statusWhere[status], qWhere);

  const [rows, [{ n: total }], counts] = await Promise.all([
    db
      .select({
        char: kanji.char, level: kanji.jlptLevel, hanViet: kanji.hanViet, meaningVi: kanji.meaningVi, meaningEn: kanji.meaningEn,
        hasMnemonic: sql<boolean>`${kanji.mnemonicVi} <> ''`, published: kanji.published,
        // Ghi rõ "kanji"."id": Drizzle in cột không kèm tên bảng, trong subquery sẽ thành c.id.
        parts: sql<number>`(select count(*) from kanji_components c where c.kanji_id = "kanji"."id")`.mapWith(Number),
      })
      .from(kanji)
      .where(where)
      .orderBy(sql`${kanji.jlptLevel} desc nulls last`, asc(kanji.levelOrder))
      .limit(PAGE)
      .offset((page - 1) * PAGE),
    db.select({ n: count() }).from(kanji).where(where),
    db
      .select({
        all: count(),
        missing: sql<number>`count(*) filter (where ${kanji.meaningVi} = '')`.mapWith(Number),
        done: sql<number>`count(*) filter (where ${kanji.meaningVi} <> '' and ${kanji.mnemonicVi} <> '')`.mapWith(Number),
      })
      .from(kanji)
      .where(levelWhere)
      .then((r) => r[0]),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (patch: Record<string, string | number | null>) => {
    const p = new URLSearchParams();
    const merged = { level: level ? String(level) : null, status: status === 'all' ? null : status, q: q || null, page: null, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v !== null && v !== '') p.set(k, String(v));
    const s = p.toString();
    return `/admin/kanji${s ? `?${s}` : ''}`;
  };
  const donePct = counts.all ? Math.round((counts.done / counts.all) * 100) : 0;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl">Soạn nội dung kanji</h1>
        <p className="text-sm text-text-muted">
          Đã soạn {counts.done}/{counts.all} chữ{level ? ` N${level}` : ''} ({donePct}%). “Đã soạn” = có nghĩa Việt và gợi ý nhớ.
        </p>
      </div>

      <div className="h-2 overflow-hidden rounded-pill bg-surface-muted" role="progressbar" aria-valuenow={donePct} aria-valuemin={0} aria-valuemax={100} aria-label="Tiến độ soạn">
        <div className="h-full bg-success" style={{ width: `${donePct}%` }} />
      </div>

      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {([null, 5, 4] as const).map((l) => (
            <Link key={l ?? 'all'} href={href({ level: l, status: status === 'all' ? null : status })} className={buttonClass(level === l ? 'primary' : 'outline', 'sm')}>
              {l ? `N${l}` : 'Mọi cấp'}
            </Link>
          ))}
          <span className="mx-1 h-5 w-px bg-border" aria-hidden />
          {(Object.keys(STATUSES) as Status[]).map((s) => (
            <Link key={s} href={href({ status: s === 'all' ? null : s })} className={buttonClass(status === s ? 'primary' : 'ghost', 'sm')}>
              {STATUSES[s]} <span className="font-normal opacity-75">{counts[s]}</span>
            </Link>
          ))}
          <form action="/admin/kanji" className="ml-auto flex gap-2">
            {level && <input type="hidden" name="level" value={level} />}
            {status !== 'all' && <input type="hidden" name="status" value={status} />}
            <input name="q" defaultValue={q} placeholder="Chữ, Hán Việt, nghĩa…" aria-label="Tìm kanji" className={inputClass('h-8 w-52 py-1')} />
            <button className={buttonClass('outline', 'sm')}>Tìm</button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-text-subtle">
                <th className="py-2 pr-3 font-semibold">Chữ</th>
                <th className="py-2 pr-3 font-semibold">Cấp</th>
                <th className="py-2 pr-3 font-semibold">Hán Việt</th>
                <th className="py-2 pr-3 font-semibold">Nghĩa</th>
                <th className="py-2 pr-3 font-semibold">Gợi ý nhớ</th>
                <th className="py-2 pr-3 font-semibold">Chiết tự</th>
                <th className="py-2 font-semibold">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.char} className="border-b border-border last:border-0 hover:bg-surface-muted">
                  <td className="py-1.5 pr-3">
                    <Link href={`/admin/kanji/${encodeURIComponent(r.char)}`} className="font-jp text-2xl text-accent hover:underline">{r.char}</Link>
                  </td>
                  <td className="py-1.5 pr-3">{r.level && <LevelBadge level={r.level} />}</td>
                  <td className="py-1.5 pr-3 uppercase">{r.hanViet.slice(0, 3).join(', ') || '—'}</td>
                  <td className="max-w-64 truncate py-1.5 pr-3">
                    {r.meaningVi || <span className="text-text-subtle">{r.meaningEn} <Badge>EN</Badge></span>}
                  </td>
                  <td className="py-1.5 pr-3">{r.hasMnemonic ? 'Có' : <span className="text-text-subtle">—</span>}</td>
                  <td className="py-1.5 pr-3">{r.parts || <span className="text-text-subtle">—</span>}</td>
                  <td className="py-1.5">
                    <div className="flex flex-wrap gap-1">
                      {!r.published && <Badge>Ẩn</Badge>}
                      {r.meaningVi && r.hasMnemonic && <Badge className="border-success/40 bg-success-soft text-success">Đã soạn</Badge>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <p className="py-8 text-center text-sm text-text-muted">Không có chữ nào khớp bộ lọc.</p>}
        </div>

        {pages > 1 && (
          <nav aria-label="Phân trang" className="flex items-center justify-between text-sm text-text-muted">
            <span>Trang {page}/{pages} · {total} chữ</span>
            <div className="flex gap-2">
              <Link aria-disabled={page <= 1} href={href({ page: page - 1 })} className={cn(buttonClass('outline', 'sm'), page <= 1 && 'pointer-events-none opacity-50')}>Trước</Link>
              <Link aria-disabled={page >= pages} href={href({ page: page + 1 })} className={cn(buttonClass('outline', 'sm'), page >= pages && 'pointer-events-none opacity-50')}>Sau</Link>
            </div>
          </nav>
        )}
      </Card>
    </div>
  );
}
