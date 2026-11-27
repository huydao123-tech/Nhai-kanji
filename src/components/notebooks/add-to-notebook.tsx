'use client';

import { useImperativeHandle, useRef, useState, useTransition, type Ref } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Check, NotebookText, Plus } from 'lucide-react';
import { createNotebook, notebooksFor, toggleNotebookItem, type PickList } from '@/app/actions/notebooks';
import { Button, buttonClass } from '@/components/ui/button';
import { inputClass } from '@/components/ui/field';
import { useT } from '@/i18n/client';
import { cn } from '@/lib/cn';

export type NotebookPickerHandle = { open: (itemId: string, label: string) => void };

/** Hộp thoại chọn sổ tay (hoặc tạo sổ mới). Mở bằng ref để một hộp dùng chung cho cả danh sách. */
export function NotebookPicker({ kind, ref }: { kind: 'vocab' | 'grammar'; ref: Ref<NotebookPickerHandle> }) {
  const t = useT();
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [item, setItem] = useState({ id: '', label: '' });
  const [list, setList] = useState<PickList | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  useImperativeHandle(ref, () => ({
    open: (id, label) => {
      setItem({ id, label }); setError(''); setList(null);
      dialog.current?.showModal();
      start(async () => { try { setList(await notebooksFor(kind, id)); } catch { setError(t('c.failed')); } });
    },
  }));
  const toggle = (id: string, on: boolean) => start(async () => {
    const r = await toggleNotebookItem(id, item.id, on).catch(() => ({ ok: false }));
    if (!r.ok) { setError(t('c.failed')); return; }
    setError('');
    setList((l) => l && { ...l, notebooks: l.notebooks.map((n) => (n.id === id ? { ...n, has: on } : n)) });
  });
  const create = () => start(async () => {
    const r = await createNotebook(kind, name).catch(() => ({ ok: false as const, id: undefined }));
    if (!r.ok || !r.id) { setError(t('c.failed')); return; }
    const added = await toggleNotebookItem(r.id, item.id, true).catch(() => ({ ok: false }));
    setName('');
    setList((l) => l && { ...l, notebooks: [{ id: r.id!, title: name.trim(), has: added.ok }, ...l.notebooks] });
  });

  return (
    <dialog ref={dialog} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      className="m-auto w-96 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-surface p-0 text-text shadow-pop backdrop:bg-black/40">
      <div className="flex flex-col gap-3 p-5">
        <h2 className="text-lg">{t('nav.notebooks')} <span lang="ja" className="font-jp text-accent">{item.label}</span></h2>
        {!list && !error && <div className="h-16 animate-pulse rounded-md bg-surface-muted" aria-busy="true" />}
        {list && !list.loggedIn && <Link href={`/login?callbackUrl=${encodeURIComponent(path)}`} className={buttonClass('primary')}>{t('c.login')}</Link>}
        {list?.loggedIn && (
          <>
            <ul className="flex max-h-60 flex-col gap-1 overflow-y-auto">
              {list.notebooks.map((n) => (
                <li key={n.id}>
                  <button type="button" aria-pressed={n.has} disabled={pending} onClick={() => toggle(n.id, !n.has)}
                    className={cn('flex w-full items-center gap-2 rounded-md border px-3 py-2 text-left text-sm', n.has ? 'border-accent bg-accent-soft' : 'border-border hover:bg-surface-muted')}>
                    <Check className={cn('size-4 shrink-0', n.has ? 'text-accent' : 'opacity-0')} aria-hidden /><span className="truncate">{n.title}</span>
                  </button>
                </li>
              ))}
            </ul>
            <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) create(); }} className="flex gap-2">
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Tên sổ tay mới" aria-label="Tên sổ tay mới" className={inputClass()} />
              <Button size="md" variant="outline" loading={pending} disabled={!name.trim()} aria-label={t('c.create')}>{!pending && <Plus aria-hidden />}</Button>
            </form>
          </>
        )}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button type="button" onClick={() => dialog.current?.close()} className={buttonClass('ghost', 'sm', 'self-end')}>{t('c.close')}</button>
      </div>
    </dialog>
  );
}

/** Nút thêm một mục vào sổ tay. */
export function AddToNotebook({ kind, itemId, label }: { kind: 'vocab' | 'grammar'; itemId: string; label: string }) {
  const t = useT();
  const picker = useRef<NotebookPickerHandle>(null);
  return (
    <>
      <button type="button" onClick={() => picker.current?.open(itemId, label)} aria-label={`${t('nav.notebooks')}: ${label}`} className={buttonClass('outline', 'sm')}>
        <NotebookText className="size-4" aria-hidden />{t('nav.notebooks')}
      </button>
      <NotebookPicker ref={picker} kind={kind} />
    </>
  );
}
