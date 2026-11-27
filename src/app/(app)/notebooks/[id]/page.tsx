import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ChevronLeft, Printer } from 'lucide-react';
import { currentUserId } from '@/auth';
import { NotebookView } from '@/components/notebooks/notebook-view';
import { buttonClass } from '@/components/ui/button';
import { T } from '@/i18n/client';
import { notebookDetail } from '@/lib/notebooks';

export const metadata: Metadata = { title: 'Sổ tay', robots: { index: false } };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function NotebookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const userId = await currentUserId();
  if (!userId) redirect(`/login?callbackUrl=${encodeURIComponent(`/notebooks/${id}`)}`);
  const nb = await notebookDetail(userId, id);
  if (!nb) notFound();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={nb.kind === 'grammar' ? '/notebooks?kind=grammar' : '/notebooks'} className={buttonClass('ghost', 'sm')}><ChevronLeft aria-hidden /> <T k="nav.notebooks" /></Link>
        <h1 className="min-w-0 truncate text-xl">{nb.title}</h1>
        {nb.kind === 'vocab' && nb.entries.length > 0 && (
          <Link href={`/create-file/vocab?notebook=${nb.id}`} className={buttonClass('outline', 'sm', 'ml-auto')}><Printer aria-hidden /> <T k="nav.print" /></Link>
        )}
      </div>
      <NotebookView id={nb.id} kind={nb.kind} entries={nb.entries} />
    </div>
  );
}
