'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Ellipsis } from 'lucide-react';
import { useT } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { useCloseOutside } from './display-menu';
import { ALL_NAV, NAV, NAV_BOTTOM, NAV_END, PERSONAL, isActive, type NavItem } from './nav';

const cell = (compact?: boolean) =>
  cn('flex flex-col items-center justify-center gap-1 rounded-md text-center text-2xs font-medium text-text-muted hover:bg-surface-muted', compact ? 'h-14 flex-1' : 'min-h-16 w-full px-1 py-2');

function Item({ item, path, compact }: { item: NavItem; path: string; compact?: boolean }) {
  const t = useT();
  const Icon = item.icon;
  const active = isActive(item.href, path);
  return (
    <Link href={item.href} aria-current={active ? 'page' : undefined} className={cn(cell(compact), active && 'bg-sidebar-active font-semibold text-text')}>
      <Icon className="size-5 shrink-0" aria-hidden />
      {t(item.label)}
    </Link>
  );
}

/** Nhóm "Cá nhân hoá": bấm để mở bảng con bên phải sidebar. */
function Personal({ path }: { path: string }) {
  const t = useT();
  const ref = useRef<HTMLDetailsElement>(null);
  useCloseOutside(ref);
  useEffect(() => { if (ref.current) ref.current.open = false; }, [path]);
  const Icon = PERSONAL.icon;
  return (
    <details ref={ref}>
      <summary className={cn(cell(), 'cursor-pointer list-none [&::-webkit-details-marker]:hidden', PERSONAL.items.some((i) => isActive(i.href, path)) && 'bg-sidebar-active font-semibold text-text')}>
        <Icon className="size-5 shrink-0" aria-hidden />
        {t(PERSONAL.label)}
      </summary>
      <div className="fixed top-[calc(var(--header-h)+240px)] left-[calc(var(--sidebar-w)+4px)] flex w-52 flex-col rounded-lg border border-border bg-surface p-1 shadow-pop">
        {PERSONAL.items.map((i) => {
          const Sub = i.icon;
          return (
            <Link key={i.href} href={i.href} aria-current={isActive(i.href, path) ? 'page' : undefined} className={cn('flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-surface-muted', isActive(i.href, path) && 'bg-sidebar-active font-semibold')}>
              <Sub className="size-4 shrink-0 text-text-muted" aria-hidden /> {t(i.label)}
            </Link>
          );
        })}
      </div>
    </details>
  );
}

export function AppSidebar() {
  const path = usePathname();
  const t = useT();
  const more = useRef<HTMLDetailsElement>(null);
  useCloseOutside(more);
  useEffect(() => { if (more.current) more.current.open = false; }, [path]);
  const rest = ALL_NAV.filter((i) => !i.mobile);
  return (
    <>
      <nav
        aria-label={t('nav.main')}
        className="fixed inset-y-0 left-0 z-30 hidden w-(--sidebar-w) flex-col gap-2 overflow-y-auto border-r-2 border-frame bg-sidebar px-2 pt-[calc(var(--header-h)+18px)] pb-4 [scrollbar-width:none] md:flex print:hidden"
      >
        {NAV.map((item) => <Item key={item.href} item={item} path={path} />)}
        <Personal path={path} />
        {NAV_END.map((item) => <Item key={item.href} item={item} path={path} />)}
        <div className="mt-auto">{NAV_BOTTOM.map((item) => <Item key={item.href} item={item} path={path} />)}</div>
      </nav>
      <nav
        aria-label={t('nav.main')}
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-sidebar px-1 pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
      >
        {ALL_NAV.filter((i) => i.mobile).map((item) => <Item key={item.href} item={item} path={path} compact />)}
        <details ref={more} className="relative flex flex-1">
          <summary className={cn(cell(true), 'w-full cursor-pointer list-none [&::-webkit-details-marker]:hidden', rest.some((i) => isActive(i.href, path)) && 'bg-sidebar-active text-text')}>
            <Ellipsis className="size-5" aria-hidden />
            {t('nav.more')}
          </summary>
          <div className="absolute right-0 bottom-full mb-2 grid w-64 max-w-[calc(100vw-1rem)] grid-cols-3 gap-1 rounded-lg border border-border bg-surface p-2 shadow-pop">
            {rest.map((item) => <Item key={item.href} item={item} path={path} />)}
          </div>
        </details>
      </nav>
    </>
  );
}
