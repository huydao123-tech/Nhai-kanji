'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Volume2 } from 'lucide-react';
import { addCustomItem, removeEntry } from '@/app/actions/notebooks';
import { FlashcardDeck } from '@/components/flashcard-deck';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { inputClass } from '@/components/ui/field';
import { useT } from '@/i18n/client';
import type { NotebookEntry } from '@/lib/notebooks';
import { speak } from '@/lib/speak';

const EMPTY = { headword: '', reading: '', meaning: '' };

export function NotebookView({ id, kind, entries }: { id: string; kind: 'vocab' | 'grammar'; entries: NotebookEntry[] }) {
  const t = useT();
  const router = useRouter();
  const [cards, setCards] = useState(false);
  const [draft, setDraft] = useState(EMPTY);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const run = (f: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => start(async () => {
    const r = await f().catch(() => ({ ok: false, error: undefined }));
    if (!r.ok) { setError(r.error === 'limit' ? 'Sổ tay đã đủ 2000 mục.' : t('c.failed')); return; }
    setError(''); after?.(); router.refresh();
  });

  if (cards && entries.length) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setCards(false)}>‹ {t('mode.list')}</Button>
        {/* Thẻ ngữ pháp và mục tự nhập không thêm được vào ôn tập từ vựng. */}
        <FlashcardDeck srs={kind === 'vocab' && entries.every((e) => e.itemId) ? 'word' : 'none'} loginHref="/login?callbackUrl=/notebooks"
          cards={entries.map((e) => ({ key: e.itemId ?? e.id, jp: e.headword, reading: e.reading, hanViet: e.hanViet, meaning: e.meaning }))} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3">
        <form className="grid gap-2 sm:grid-cols-[1fr_1fr_2fr_auto]" onSubmit={(e) => { e.preventDefault(); if (draft.headword.trim()) run(() => addCustomItem(id, draft), () => setDraft(EMPTY)); }}>
          <input lang="ja" value={draft.headword} maxLength={100} onChange={(e) => setDraft({ ...draft, headword: e.target.value })} placeholder={kind === 'vocab' ? 'Từ' : 'Mẫu'} aria-label={kind === 'vocab' ? 'Từ' : 'Mẫu'} className={inputClass('font-jp')} />
          <input lang="ja" value={draft.reading} maxLength={100} onChange={(e) => setDraft({ ...draft, reading: e.target.value })} placeholder="Cách đọc" aria-label="Cách đọc" className={inputClass('font-jp')} />
          <input value={draft.meaning} maxLength={500} onChange={(e) => setDraft({ ...draft, meaning: e.target.value })} placeholder="Nghĩa" aria-label="Nghĩa" className={inputClass()} />
          <Button loading={pending} disabled={!draft.headword.trim()}>{!pending && <Plus aria-hidden />} Thêm mục</Button>
        </form>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      </Card>
      <Card className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg">{entries.length} mục</h2>
          <Button size="sm" variant="cta" disabled={!entries.length} onClick={() => setCards(true)}>{t('mode.flashcard')}</Button>
        </div>
        {entries.length === 0 && <p className="text-sm text-text-muted">Sổ tay trống.</p>}
        <ul>
          {entries.map((e) => (
            <li key={e.id} className="flex items-center gap-3 border-b border-border py-2.5 last:border-0">
              <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[minmax(10rem,1fr)_2fr] sm:items-center sm:gap-3">
                <div className="min-w-0">
                  {e.href ? <Link href={e.href} lang="ja" className="font-jp text-xl [overflow-wrap:anywhere] hover:text-accent">{e.headword}</Link> : <span lang="ja" className="font-jp text-xl [overflow-wrap:anywhere]">{e.headword}</span>}
                  {e.reading && <span lang="ja" className="ml-2 font-jp text-sm text-text-muted">{e.reading}</span>}
                  {e.hanViet && <span className="ml-2 text-xs font-bold text-text-subtle uppercase">{e.hanViet}</span>}
                </div>
                <div className="text-sm">{e.meaning}</div>
              </div>
              <button type="button" onClick={() => speak(e.reading || e.headword.replace(/[〜～]/g, ''))} aria-label={`Nghe ${e.headword}`} className="grid size-8 shrink-0 place-items-center rounded-md text-text-subtle hover:bg-surface-muted"><Volume2 className="size-4" aria-hidden /></button>
              <button type="button" disabled={pending} onClick={() => run(() => removeEntry(id, e.id))} aria-label={`Bỏ ${e.headword} khỏi sổ`} className="grid size-8 shrink-0 place-items-center rounded-md text-text-subtle hover:bg-danger-soft hover:text-danger"><Trash2 className="size-4" aria-hidden /></button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
