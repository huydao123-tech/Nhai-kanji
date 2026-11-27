'use client';

import { useRef } from 'react';
import { ChevronsUpDown } from 'lucide-react';
import { useCloseOutside } from '@/components/shell/display-menu';
import { KanjiDraw } from './kanji-draw';
import { KanjiSearch } from './kanji-search';

/** Cột tra chữ của trang kanji: ô tìm kiếm mở dạng hộp chọn và khung vẽ. */
export function KanjiFinder() {
  const ref = useRef<HTMLDetailsElement>(null);
  useCloseOutside(ref);
  return (
    <div className="mx-auto flex max-w-80 flex-col gap-2 px-4 pt-3 pb-4 md:max-w-none">
      <details ref={ref} className="relative" onToggle={(e) => { if (e.currentTarget.open) e.currentTarget.querySelector('input')?.focus(); }}>
        <summary className="flex h-10 cursor-pointer list-none items-center justify-between rounded-md border border-gray-200 bg-surface px-4 text-sm font-semibold hover:bg-surface-muted dark:border-border [&::-webkit-details-marker]:hidden">
          Tìm kiếm... <ChevronsUpDown className="size-4 text-text-subtle" aria-hidden />
        </summary>
        <div className="absolute inset-x-0 top-full z-30 mt-1 min-w-72 rounded-lg border border-border bg-surface p-2 shadow-pop"><KanjiSearch /></div>
      </details>
      <KanjiDraw compact />
    </div>
  );
}
