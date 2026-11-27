import type { Metadata } from 'next';
import Link from 'next/link';
import { auth } from '@/auth';
import { GrammarSearch } from '@/components/bunpo/grammar-search';
import { SymbolLegend } from '@/components/bunpo/formation';
import { LevelBadge } from '@/components/ui/badge';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { T } from '@/i18n/client';
import { grammarBookList, learnedPointIds } from '@/lib/grammar';

export const metadata: Metadata = {
  title: 'Ngữ pháp tiếng Nhật N5–N1',
  description: 'Mẫu ngữ pháp JLPT N5–N1: cấu trúc, ví dụ có furigana và bài tập có kiểm tra.',
};

export default async function BunpoPage() {
  const [books, session] = await Promise.all([grammarBookList(), auth()]);
  const userId = session?.user?.id;
  const learned = userId ? (await learnedPointIds(userId)).size : 0;
  const total = books.reduce((n, b) => n + b.points, 0);
  const pct = total ? Math.round((learned / total) * 100) : 0;

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <div>
          <h1 className="text-xl"><T k="bunpo.title" /></h1>
          <p className="text-sm text-text-muted">Mỗi mẫu có cấu trúc, câu ví dụ và bài tập: chọn mẫu điền chỗ trống, sắp xếp câu. Làm đúng từ 80% thì mẫu được tính là đã thuộc.</p>
        </div>
        <GrammarSearch className="max-w-xl" />
        <nav className="flex flex-wrap gap-2">
          <Link href="/bunpo/conjugation" className={buttonClass('outline', 'sm')}><T k="bunpo.conjugation" /></Link>
          <Link href="/bunpo/sentence" className={buttonClass('outline', 'sm')}><T k="bunpo.sentence" /></Link>
          <Link href="/bunpo/particles" className={buttonClass('outline', 'sm')}><T k="bunpo.particles" /></Link>
        </nav>
        <div className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold tracking-wide text-text-subtle uppercase">Ký hiệu trong cấu trúc</h2>
          <SymbolLegend />
        </div>
        {userId && (
          <div className="flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-pill bg-surface-muted" role="progressbar" aria-label="Tiến độ tổng" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full bg-success" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-sm text-text-muted">Tiến độ tổng {learned}/{total} mẫu · {pct}%</span>
          </div>
        )}
      </Card>

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {books.map((b) => (
          <li key={b.slug}>
            <Link href={`/bunpo/${b.slug}`} className="flex h-full flex-col gap-2 rounded-lg border border-border bg-surface p-5 shadow-card transition-[border-color,box-shadow] hover:border-accent hover:shadow-raised">
              <div className="flex items-center gap-2">
                <LevelBadge level={b.level} />
                <h2 className="text-lg">{b.title}</h2>
              </div>
              <p className="text-sm text-text-muted">{b.description}</p>
              <p className="mt-auto text-xs text-text-subtle">{b.points} mẫu · {b.lessons} bài</p>
            </Link>
          </li>
        ))}
      </ul>

      <p className="text-xs text-text-subtle">
        Mẫu ngữ pháp và câu ví dụ: <a className="underline" href="https://github.com/evanclan/OpenJLPT">OpenJLPT</a> (CC BY-SA 4.0).
      </p>
    </div>
  );
}
