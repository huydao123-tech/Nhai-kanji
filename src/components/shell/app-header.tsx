import Link from 'next/link';
import { site } from '@/config/site';
import { AccountMenu } from './account-menu';
import { BackButton } from './back-button';

export function AppHeader({ back }: { back?: boolean }) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-(--header-h) items-center justify-between border-b-2 border-frame bg-surface px-4 print:hidden">
      <div className="flex items-center gap-2">
        {back && <BackButton />}
        <Link href="/" className="flex items-center gap-2 font-bold text-text">
          <span aria-hidden className="grid h-7 place-items-center rounded-md bg-brand px-1.5 font-jp text-base text-white">漢字</span>
          <span>{site.name}</span>
        </Link>
      </div>
      <AccountMenu />
    </header>
  );
}
