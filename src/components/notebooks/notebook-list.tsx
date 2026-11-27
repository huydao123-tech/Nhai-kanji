'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { NotebookText, Plus } from 'lucide-react';
import { createNotebook, deleteNotebook, renameNotebook } from '@/app/actions/notebooks';
import { Button, buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { inputClass } from '@/components/ui/field';
import { useT } from '@/i18n/client';

type Nb = { id: string; title: string; items: number };

function Row({ nb }: { nb: Nb }) {
  const t = useT();
  const router = useRouter();
  const [mode, setMode] = useState<'view' | 'rename' | 'delete'>('view');
  const [name, setName] = useState(nb.title);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const run = (f: () => Promise<{ ok: boolean }>) => start(async () => {
    const r = await f().catch(() => ({ ok: false }));
    if (!r.ok) { setError(t('c.failed')); return; }
    setError(''); setMode('view'); router.refresh();
  });
  return (
    <Card className="flex flex-col gap-3">
      {mode === 'rename' ? (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) run(() => renameNotebook(nb.id, name)); }}>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={120} aria-label={t('c.rename')} className={inputClass()} />
          <Button size="md" loading={pending} disabled={!name.trim()}>{t('c.save')}</Button>
        </form>
      ) : (
        <Link href={`/notebooks/${nb.id}`} className="flex items-center gap-3 hover:text-accent">
          <NotebookText className="size-6 shrink-0 text-accent" aria-hidden />
          <span className="min-w-0 flex-1 truncate font-semibold">{nb.title}</span>
          <span className="text-sm text-text-muted">{nb.items}</span>
        </Link>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {mode === 'delete' ? (
          <>
            <span className="text-sm">Xoá sổ này cùng {nb.items} mục?</span>
            <Button size="sm" variant="danger" loading={pending} onClick={() => run(() => deleteNotebook(nb.id))}>{t('c.delete')}</Button>
            <Button size="sm" variant="ghost" onClick={() => setMode('view')}>{t('c.cancel')}</Button>
          </>
        ) : mode === 'rename' ? (
          <Button size="sm" variant="ghost" onClick={() => { setName(nb.title); setMode('view'); }}>{t('c.cancel')}</Button>
        ) : (
          <>
            <Button size="sm" variant="outline" onClick={() => setMode('rename')}>{t('c.rename')}</Button>
            <Button size="sm" variant="ghost" className="text-danger" onClick={() => setMode('delete')}>{t('c.delete')}</Button>
          </>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </Card>
  );
}

export function NotebookList({ kind, list }: { kind: 'vocab' | 'grammar'; list: Nb[] }) {
  const t = useT();
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const create = () => start(async () => {
    const r = await createNotebook(kind, name).catch(() => ({ ok: false as const, error: undefined }));
    if (!r.ok) { setError('error' in r && r.error === 'limit' ? 'Đã đủ 100 sổ tay.' : t('c.failed')); return; }
    setError(''); setName(''); router.refresh();
  });
  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) create(); }} className="flex max-w-md gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Tên sổ tay mới" aria-label="Tên sổ tay mới" className={inputClass()} />
        <Button loading={pending} disabled={!name.trim()}>{!pending && <Plus aria-hidden />} {t('c.create')}</Button>
      </form>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {list.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{list.map((n) => <li key={n.id}><Row nb={n} /></li>)}</ul>
      ) : (
        <Card className="flex flex-col items-start gap-2">
          <p className="text-sm text-text-muted">Chưa có sổ tay nào. Tạo sổ ở trên, rồi bấm biểu tượng sổ tay ở {kind === 'vocab' ? 'danh sách từ của bài' : 'trang mẫu ngữ pháp'} để thêm.</p>
          <Link href={kind === 'vocab' ? '/tango' : '/bunpo'} className={buttonClass('outline', 'sm')}>{t(kind === 'vocab' ? 'nav.tango' : 'nav.bunpo')}</Link>
        </Card>
      )}
    </div>
  );
}
