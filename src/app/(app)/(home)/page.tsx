import Link from 'next/link';
import { Layers, PencilLine, Printer, Route } from 'lucide-react';
import { currentUserId } from '@/auth';
import { KanjiGrid } from '@/components/kanji/kanji-cell';
import { TodayCard } from '@/components/today-card';
import { todaySummary } from '@/lib/dashboard';
import { KanjiDraw } from '@/components/kanji/kanji-draw';
import { KanjiSearch } from '@/components/kanji/kanji-search';
import { buttonClass } from '@/components/ui/button';
import { Card, EmptyState } from '@/components/ui/card';
import { T } from '@/i18n/client';
import { LEVELS, kanjiByLevel, levelCounts } from '@/lib/kanji';
import { cn } from '@/lib/cn';

const ACTIVE_TAB: Record<number, string> = {
  1: 'border-cell-n1-border bg-cell-n1',
  2: 'border-cell-n2-border bg-cell-n2',
  3: 'border-cell-n3-border bg-cell-n3',
  4: 'border-cell-n4-border bg-cell-n4',
  5: 'border-cell-n5-border bg-cell-n5',
};

export default async function HomePage({ searchParams }: { searchParams: Promise<{ level?: string }> }) {
  const { level: raw } = await searchParams;
  const level = LEVELS.includes(Number(raw) as (typeof LEVELS)[number]) ? Number(raw) : 5;
  const userId = await currentUserId();
  const [items, counts, today] = await Promise.all([kanjiByLevel(level), levelCounts(), userId ? todaySummary(userId) : null]);

  return (
    <div className="flex flex-col gap-4">
    {today && <TodayCard t={today} />}
    <div className="grid items-start gap-4 lg:grid-cols-[300px_1fr]">
      <Card className="flex flex-col gap-3 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
        <h2 className="text-lg"><T k="home.lookup" /></h2>
        <KanjiSearch />
        <p className="text-xs font-semibold tracking-wide text-text-subtle uppercase"><T k="home.draw" /></p>
        <KanjiDraw />
      </Card>

      <div className="flex min-w-0 flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <div>
          <h1 className="text-xl"><T k="home.title" /></h1>
          <p className="text-sm text-text-muted"><T k="home.sub" /></p>
        </div>
        <nav aria-label="Cấp JLPT" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {LEVELS.map((l) => {
            const active = l === level;
            return (
              <Link
                key={l}
                href={l === 5 ? '/' : `/?level=${l}`}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center rounded-lg border px-3 py-2 transition-colors',
                  active ? ACTIVE_TAB[l] : 'border-border bg-surface hover:bg-surface-muted',
                )}
              >
                <span className="text-lg font-bold">N{l}</span>
                <span className="text-xs text-text-muted"><T k="c.chars" v={{ n: counts[l] ?? 0 }} /></span>
              </Link>
            );
          })}
          <Link href="/radicals" className="flex flex-col items-center rounded-lg border border-border bg-surface px-3 py-2 transition-colors hover:bg-surface-muted">
            <span className="text-lg font-bold">214</span>
            <span className="text-xs text-text-muted"><T k="home.radicals" /></span>
          </Link>
        </nav>
      </Card>

      {items.length ? (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg">
              <T k="c.kanjiLevel" v={{ n: level }} /> <span className="text-sm font-normal text-text-muted">· <T k="c.chars" v={{ n: items.length }} /></span>
            </h2>
            <div className="flex flex-wrap gap-2">
              <Link href={`/flashcard?level=${level}`} className={buttonClass('outline', 'sm')}>
                <Layers aria-hidden /> <T k="mode.flashcard" />
              </Link>
              <Link href={`/roadmap?level=${level}`} className={buttonClass('outline', 'sm')}>
                <Route aria-hidden /> <T k="home.roadmap" />
              </Link>
              <Link href={`/write?level=${level}`} className={buttonClass('outline', 'sm')}>
                <PencilLine aria-hidden /> <T k="nav.write" />
              </Link>
              <Link href={`/create-file/stroke-order?level=${level}`} className={buttonClass('outline', 'sm')}>
                <Printer aria-hidden /> <T k="nav.print" />
              </Link>
            </div>
          </div>
          <KanjiGrid items={items} />
        </Card>
      ) : (
        <EmptyState title={`Chưa có kanji N${level}`}>Danh sách cấp này đang được cập nhật.</EmptyState>
      )}
      </div>
    </div>
    </div>
  );
}
