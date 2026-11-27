import type { Metadata } from 'next';
import Link from 'next/link';
import { Flame } from 'lucide-react';
import { auth } from '@/auth';
import { Card } from '@/components/ui/card';
import { T } from '@/i18n/client';
import { PERIODS, activitySummary, leaderboard, type Period } from '@/lib/activity';
import { cn } from '@/lib/cn';

export const metadata: Metadata = { title: 'Bảng xếp hạng' };

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const [{ period: raw }, session] = await Promise.all([searchParams, auth()]);
  const period: Period = PERIODS.find((p) => p === raw) ?? 'week';
  const userId = session?.user.id ?? null;
  const [rows, mine] = await Promise.all([leaderboard(period, userId), userId ? activitySummary(userId) : null]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <div>
          <h1 className="text-xl"><T k="lb.title" /></h1>
          <p className="text-sm text-text-muted"><T k="lb.sub" /></p>
        </div>
        {mine && (
          <p className="flex items-center gap-2 text-sm">
            <Flame className={cn('size-5', mine.today ? 'fill-highlight text-cta' : 'text-text-subtle')} aria-hidden />
            <T k="acc.streak" v={{ n: mine.streak }} /> · <T k="acc.xpToday" v={{ n: mine.today }} />
          </p>
        )}
        <nav className="flex gap-1 border-b border-border">
          {PERIODS.map((p) => (
            <Link key={p} href={p === 'week' ? '/leaderboard' : `/leaderboard?period=${p}`} aria-current={p === period ? 'page' : undefined}
              className={cn('-mb-px border-b-2 px-3 py-2 text-sm', p === period ? 'border-accent font-semibold text-accent' : 'border-transparent text-text-muted hover:text-text')}>
              <T k={`lb.${p}`} />
            </Link>
          ))}
        </nav>
        {rows.length ? (
          <ol className="flex flex-col">
            {rows.map((r, i) => (
              <li key={i} className={cn('flex items-center gap-3 border-b border-border px-2 py-2.5 last:border-0', r.me && 'rounded-md bg-accent-soft')}>
                <span className={cn('w-8 text-center font-bold', r.rank <= 3 ? 'text-cta' : 'text-text-subtle')}>{r.rank}</span>
                <span className="min-w-0 flex-1 truncate">{r.name}{r.me && <span className="ml-2 text-xs text-accent">(<T k="lb.you" />)</span>}</span>
                <span className="font-semibold">{r.xp} XP</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-text-muted"><T k="lb.empty" /></p>
        )}
      </Card>
    </div>
  );
}
