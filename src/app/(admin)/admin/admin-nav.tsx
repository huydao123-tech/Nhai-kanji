'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

const NAV = [
  { href: '/admin/kanji', label: 'Kanji' },
  { href: '/admin/words', label: 'Từ vựng' },
  { href: '/admin/grammar', label: 'Ngữ pháp' },
  { href: '/admin/feedback', label: 'Góp ý' },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <>
      {NAV.map((n) => {
        const active = path.startsWith(n.href);
        return (
          <Link key={n.href} href={n.href} aria-current={active ? 'page' : undefined}
            className={cn('border-b-2 px-3 py-2.5 text-sm', active ? 'border-accent font-semibold text-accent' : 'border-transparent text-text-muted hover:text-text')}>
            {n.label}
          </Link>
        );
      })}
    </>
  );
}
