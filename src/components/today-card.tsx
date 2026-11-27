import Link from 'next/link';
import { Flame, Layers, Route, Timer } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Today } from '@/lib/dashboard';

const tile = 'flex min-w-0 items-center gap-3 rounded-md border border-border bg-surface px-4 py-3 transition-colors hover:border-accent';

/** Ô "Hôm nay" trên trang chủ cho người đã đăng nhập. */
export function TodayCard({ t }: { t: Today }) {
  const dueTab = t.due.kanji ? '/anki' : t.due.word ? '/anki?type=word' : t.due.grammar ? '/anki?type=grammar' : '/anki';
  const parts = ([['kanji', t.due.kanji], ['từ', t.due.word], ['ngữ pháp', t.due.grammar]] as const).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`);
  return (
    <section aria-label="Hôm nay" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Link href="/leaderboard" className={tile}>
        <Flame className={cn('size-7 shrink-0', t.xp ? 'fill-highlight text-cta' : 'text-text-subtle')} aria-hidden />
        <span className="flex min-w-0 flex-col">
          <span className="text-lg leading-6 font-bold">{t.streak} ngày liên tiếp</span>
          <span className="truncate text-xs font-normal text-text-muted">{t.xp ? `${t.xp} XP hôm nay` : t.streak ? 'Học một chút hôm nay để giữ chuỗi' : 'Học hôm nay để bắt đầu chuỗi'}</span>
        </span>
      </Link>
      <Link href={dueTab} className={cn(tile, t.due.total > 0 && 'border-highlight bg-warning-bg')}>
        <Layers className="size-7 shrink-0 text-accent" aria-hidden />
        <span className="flex min-w-0 flex-col">
          <span className="text-lg leading-6 font-bold">{t.due.total ? `${t.due.total} thẻ đến hạn` : 'Hết thẻ đến hạn'}</span>
          <span className="truncate text-xs font-normal text-text-muted">{t.due.total ? parts.join(' · ') : t.cards ? `${t.cards} thẻ trong ôn tập` : 'Thêm chữ hoặc bài vào ôn tập'}</span>
        </span>
      </Link>
      <Link href={t.nextDay ? `/learn/${t.nextDay.day}` : '/roadmap'} className={tile}>
        <Route className="size-7 shrink-0 text-success" aria-hidden />
        <span className="flex min-w-0 flex-col">
          <span className="text-lg leading-6 font-bold">{t.nextDay ? `Lộ trình: ngày ${t.nextDay.day}` : 'Lộ trình kanji'}</span>
          <span className="truncate text-xs font-normal text-text-muted">{t.nextDay ? `N${t.nextDay.level} · đã xem ${t.nextDay.seen}/${t.nextDay.size} chữ` : '10 chữ mỗi ngày, N5 → N1'}</span>
        </span>
      </Link>
      {t.openTest ? (
        <Link href={`/thi/${t.openTest.id}`} className={cn(tile, 'border-cta')}>
          <Timer className="size-7 shrink-0 text-cta" aria-hidden />
          <span className="flex min-w-0 flex-col">
            <span className="text-lg leading-6 font-bold">Làm tiếp đề</span>
            <span className="truncate text-xs font-normal text-text-muted">N{t.openTest.level} · {t.openTest.title} · còn {t.openTest.minutesLeft} phút</span>
          </span>
        </Link>
      ) : (
        <Link href="/jlpt-test" className={tile}>
          <Timer className="size-7 shrink-0 text-text-subtle" aria-hidden />
          <span className="flex min-w-0 flex-col">
            <span className="text-lg leading-6 font-bold">Luyện đề JLPT</span>
            <span className="truncate text-xs font-normal text-text-muted">Đề có đếm giờ và giải thích</span>
          </span>
        </Link>
      )}
    </section>
  );
}
