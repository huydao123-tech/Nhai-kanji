import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { auth } from '@/auth';
import { LevelBadge } from '@/components/ui/badge';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { T } from '@/i18n/client';
import type { Key } from '@/i18n/vi';
import { activitySummary } from '@/lib/activity';
import { cn } from '@/lib/cn';
import { LEVELS } from '@/lib/kanji';
import { PER_DAY, dayKanji, levelOrderIndex, roadmapDays, seenKanjiIds } from '@/lib/roadmap';

export const metadata: Metadata = { title: 'Lộ trình kanji', description: `Học kanji N5 → N1, ${PER_DAY} chữ mỗi ngày.` };

export default async function RoadmapPage({ searchParams }: { searchParams: Promise<{ level?: string }> }) {
  const [{ level: raw }, session] = await Promise.all([searchParams, auth()]);
  const userId = session?.user?.id;
  const [days, index, seen, activity] = await Promise.all([
    roadmapDays(), levelOrderIndex(), userId ? seenKanjiIds(userId) : Promise.resolve(new Set<string>()), userId ? activitySummary(userId) : null,
  ]);

  const withProgress = days.map((d) => {
    const ks = dayKanji(d, index);
    return { ...d, chars: ks.map((k) => k.char), seen: ks.filter((k) => seen.has(k.id)).length, size: ks.length };
  });
  const total = withProgress.reduce((n, d) => n + d.size, 0);
  const seenTotal = withProgress.reduce((n, d) => n + d.seen, 0);
  const daysDone = withProgress.filter((d) => d.size && d.seen === d.size).length;
  const nextDay = withProgress.find((d) => d.seen < d.size) ?? withProgress[0];
  const level = LEVELS.includes(Number(raw) as (typeof LEVELS)[number]) ? Number(raw) : (nextDay?.level ?? 5);
  const levelDays = withProgress.filter((d) => d.level === level);

  const stats: [Key, string][] = [
    ['road.days', `${daysDone}/${withProgress.length}`],
    ['road.kanji', `${seenTotal}`],
    ['road.streak', `${activity?.streak ?? 0}`],
    ['road.progress', `${total ? Math.round((seenTotal / total) * 100) : 0}%`],
  ];

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl"><T k="road.title" /></h1>
            <p className="text-sm text-text-muted">{PER_DAY} chữ mỗi ngày · N5 → N1 · tổng cộng {withProgress.length} ngày</p>
          </div>
          {nextDay && (
            <Link href={`/learn/${nextDay.day}`} className={buttonClass('cta')}>
              {seenTotal ? 'Học tiếp' : 'Bắt đầu'}: Ngày {nextDay.day}
            </Link>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-surface-muted p-3">
              <div className="text-xs text-text-muted"><T k={label} /></div>
              <div className="text-xl">{value}</div>
            </div>
          ))}
        </div>
        {!userId && (
          <p className="text-sm text-text-muted">
            <Link href="/login?callbackUrl=/roadmap" className="font-semibold text-accent underline">Đăng nhập</Link> để lưu tiến độ.
          </p>
        )}
        <nav aria-label="Cấp" className="grid grid-cols-5 gap-2">
          {LEVELS.map((l) => {
            const ds = withProgress.filter((d) => d.level === l);
            return (
              <Link key={l} href={`/roadmap?level=${l}`} aria-current={l === level ? 'page' : undefined}
                className={cn('flex flex-col items-center rounded-lg border px-2 py-2', l === level ? 'border-accent bg-accent-soft' : 'border-border hover:bg-surface-muted')}>
                <span className="font-bold">N{l}</span>
                <span className="text-2xs text-text-muted">{ds.reduce((n, d) => n + d.size, 0)} chữ · {ds.length} ngày</span>
              </Link>
            );
          })}
        </nav>
      </Card>

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {levelDays.map((d) => {
          const complete = d.size > 0 && d.seen === d.size;
          return (
            <li key={d.day}>
              <Link href={`/learn/${d.day}`} className={cn('flex h-full flex-col gap-2 rounded-lg border bg-surface p-4 shadow-card transition-[border-color] hover:border-accent', complete ? 'border-success' : 'border-border')}>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">Ngày {d.day}</span>
                  <LevelBadge level={d.level} />
                  <span className="ml-auto flex items-center gap-1 text-xs text-text-muted">
                    {complete && <CheckCircle2 className="size-4 text-success" aria-hidden />}
                    {d.seen}/{d.size}
                  </span>
                </div>
                <span lang="ja" className="font-jp text-2xl tracking-wider">{d.chars.join('')}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
