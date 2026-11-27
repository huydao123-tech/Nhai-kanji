'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Search } from 'lucide-react';
import { cn } from '@/lib/cn';

type Props<T> = {
  endpoint: string;
  label: string;
  placeholder: string;
  hrefOf: (item: T) => string;
  keyOf: (item: T) => string;
  renderItem: (item: T) => React.ReactNode;
  className?: string;
  large?: boolean;
};

/** Combobox tìm kiếm có gợi ý (ARIA combobox + listbox), gọi `${endpoint}q=…`. */
export function SearchBox<T>({ endpoint, label, placeholder, hrefOf, keyOf, renderItem, className, large }: Props<T>) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState('');
  const [items, setItems] = useState<T[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (!term) { setItems([]); setLoading(false); return; }
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`${endpoint}q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        const data = (await res.json()) as { items: T[] };
        setItems(data.items);
        setActive(data.items.length ? 0 : -1);
        setOpen(true);
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setItems([]);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 150);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, endpoint]);

  useEffect(() => {
    const close = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  const go = (it: T | undefined) => {
    if (!it) return;
    setOpen(false);
    setQ('');
    router.push(hrefOf(it));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); go(items[Math.max(active, 0)]); }
    else if (e.key === 'Escape') setOpen(false);
  };

  const showList = open && q.trim() !== '' && !loading;

  return (
    <div ref={wrap} className={cn('relative', className)}>
      <div className={cn('flex items-center gap-2 border bg-surface px-3 focus-within:outline-2 focus-within:outline-focus', large ? 'rounded-md border-gray-300 shadow-card dark:border-border-strong' : 'rounded-md border-border-input')}>
        {loading ? <Loader2 className="size-4 shrink-0 animate-spin text-text-subtle" aria-hidden /> : <Search className="size-4 shrink-0 text-text-subtle" aria-hidden />}
        <input
          role="combobox"
          aria-label={label}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => items.length && setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          className={cn(large ? 'h-[43px]' : 'h-10', 'w-full bg-transparent text-sm text-text outline-none placeholder:text-text-subtle')}
          autoComplete="off"
          spellCheck={false}
        />
      </div>

      {showList && (
        <ul id={listId} role="listbox" aria-label="Gợi ý" className="absolute inset-x-0 top-full z-30 mt-1 max-h-96 overflow-auto rounded-lg border border-border bg-surface p-1 shadow-pop">
          {items.length === 0 && <li className="px-3 py-2 text-sm text-text-muted">Không tìm thấy kết quả.</li>}
          {items.map((it, i) => (
            <li
              key={keyOf(it)}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onPointerEnter={() => setActive(i)}
              onPointerDown={(e) => { e.preventDefault(); go(it); }}
              className={cn('flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5', i === active && 'bg-accent-soft')}
            >
              {renderItem(it)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
