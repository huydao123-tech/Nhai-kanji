import type { Metadata } from 'next';
import Link from 'next/link';
import { currentUserId } from '@/auth';
import { NotebookList } from '@/components/notebooks/notebook-list';
import { buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/card';
import { T } from '@/i18n/client';
import { userNotebooks } from '@/lib/notebooks';

export const metadata: Metadata = { title: 'Sổ tay' };

export default async function NotebooksPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const [{ kind: raw }, userId] = await Promise.all([searchParams, currentUserId()]);
  if (!userId) {
    return <EmptyState title="Đăng nhập để dùng sổ tay" action={<Link href="/login?callbackUrl=/notebooks" className={buttonClass('primary')}><T k="c.login" /></Link>}>Sổ tay được lưu theo tài khoản.</EmptyState>;
  }
  const kind = raw === 'grammar' ? 'grammar' : 'vocab';
  const list = await userNotebooks(userId, kind);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl"><T k="nav.notebooks" /></h1>
      <nav className="flex gap-2">
        <Link href="/notebooks" aria-current={kind === 'vocab' ? 'page' : undefined} className={buttonClass(kind === 'vocab' ? 'cta' : 'outline', 'sm')}><T k="rev.words" /></Link>
        <Link href="/notebooks?kind=grammar" aria-current={kind === 'grammar' ? 'page' : undefined} className={buttonClass(kind === 'grammar' ? 'cta' : 'outline', 'sm')}><T k="rev.grammar" /></Link>
      </nav>
      <NotebookList key={kind} kind={kind} list={list} />
    </div>
  );
}
