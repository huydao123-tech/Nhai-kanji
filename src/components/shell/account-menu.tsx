'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Flame, LogOut, PenLine, Settings } from 'lucide-react';
import { signOutAction } from '@/app/actions/auth';
import { buttonClass } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { XP_EVENT } from '@/lib/practice';
import { useI18n } from '@/i18n/client';
import { LOCALES, type Locale } from '@/i18n/locales';
import { useCloseOutside } from './display-menu';

type User = {
  name?: string | null; email?: string | null; image?: string | null; role?: 'user' | 'admin';
  locale?: string; streak?: number; today?: number;
};

/** Menu tài khoản đọc phiên phía client, để các trang nội dung dựng tĩnh được (không gọi auth() khi render). */
export function AccountMenu() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const path = usePathname();
  const { t, chosen, setLocale } = useI18n();
  const ref = useRef<HTMLDetailsElement>(null);
  useCloseOutside(ref);

  const load = useCallback((live: () => boolean) => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((s: { user?: User } | null) => { if (live()) setUser(s?.user ?? null); })
      .catch(() => { if (live()) setUser((u) => u ?? null); });
  }, []);

  // Đọc lại khi đổi trang (đăng nhập xong là chuyển trang nhưng header không dựng lại) và khi vừa được cộng XP.
  useEffect(() => {
    let live = true;
    const run = () => load(() => live);
    run();
    window.addEventListener(XP_EVENT, run);
    return () => { live = false; window.removeEventListener(XP_EVENT, run); };
  }, [path, load]);

  useEffect(() => { if (ref.current) ref.current.open = false; }, [path]);

  // Chưa chọn ngôn ngữ trên máy này thì dùng ngôn ngữ đã lưu theo tài khoản.
  const saved = user?.locale;
  useEffect(() => {
    if (!chosen && saved && saved !== 'vi' && LOCALES.some((l) => l.id === saved)) setLocale(saved as Locale);
  }, [chosen, saved, setLocale]);

  if (user === undefined) return <span aria-hidden className="size-9 animate-pulse rounded-full bg-surface-muted" />;

  if (!user) {
    return (
      <Link href={`/login?callbackUrl=${encodeURIComponent(path)}`} className={buttonClass('primary', 'sm')}>
        {t('c.login')}
      </Link>
    );
  }

  const streak = user.streak ?? 0;
  const streakLabel = `${t('acc.streak', { n: streak })} · ${t('acc.xpToday', { n: user.today ?? 0 })}`;
  return (
    <div className="flex items-center gap-3">
      <Link href="/leaderboard" title={streakLabel} aria-label={streakLabel} className="flex items-center gap-1.5 rounded-pill px-2 py-1 text-base text-text-subtle hover:bg-surface-muted">
        <Flame className={cn('size-4.5', user.today ? 'fill-highlight text-cta' : 'text-text-subtle')} aria-hidden />
        {streak}
      </Link>
      <details ref={ref} className="relative">
        <summary className="flex cursor-pointer list-none items-center gap-2 rounded-pill p-0.5 [&::-webkit-details-marker]:hidden">
          <span className="sr-only">{t('acc.open')}</span>
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.image} alt="" referrerPolicy="no-referrer" className="size-10 rounded-full border-2 border-review" />
          ) : (
            <span className="grid size-10 place-items-center rounded-full border-2 border-review bg-[#f4511e] text-lg text-white ring-1 ring-surface ring-inset">
              {(user.name || user.email || '?').slice(0, 1).toUpperCase()}
            </span>
          )}
        </summary>
        <div className="absolute right-0 mt-2 w-60 rounded-lg border border-border bg-surface p-2 shadow-pop">
          <div className="px-2 py-1.5">
            <div className="truncate text-sm font-semibold">{user.name || t('acc.account')}</div>
            {user.email && <div className="truncate text-xs text-text-subtle">{user.email}</div>}
            <div className="mt-1 text-xs text-text-muted">{streakLabel}</div>
          </div>
          {user.role === 'admin' && (
            <Link href="/admin/kanji" className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-surface-muted">
              <PenLine className="size-4" aria-hidden /> {t('acc.admin')}
            </Link>
          )}
          <Link href="/settings" className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-surface-muted">
            <Settings className="size-4" aria-hidden /> {t('nav.settings')}
          </Link>
          <form action={async () => { setUser(null); await signOutAction(); }}>
            <button className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-surface-muted">
              <LogOut className="size-4" aria-hidden /> {t('c.logout')}
            </button>
          </form>
        </div>
      </details>
    </div>
  );
}
