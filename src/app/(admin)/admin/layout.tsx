import type { Metadata } from 'next';
import { AppHeader } from '@/components/shell/app-header';
import { requireAdminPage } from '@/server/admin';
import { AdminNav } from './admin-nav';

export const metadata: Metadata = { title: { default: 'Admin', template: '%s · Admin' }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  return (
    <>
      <AppHeader />
      <div className="pt-(--header-h)">
        <nav aria-label="Admin" className="border-b border-border bg-surface">
          <div className="mx-auto flex max-w-(--content-max) items-center gap-1 px-4 md:px-6">
            <span className="mr-3 py-2.5 text-xs font-bold tracking-wide text-text-subtle uppercase">Admin</span>
            <AdminNav />
          </div>
        </nav>
        <main className="mx-auto w-full max-w-(--content-max) px-4 py-6 md:px-6">{children}</main>
      </div>
    </>
  );
}
