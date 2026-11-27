'use client';

import { SearchBox } from '@/components/search-box';
import type { SearchItem } from '@/lib/search';

/** Tìm kanji: chữ, Hán Việt (có/không dấu), nghĩa, kana hoặc romaji. */
export function KanjiSearch({ className }: { className?: string }) {
  return (
    <SearchBox<SearchItem>
      endpoint="/api/search?"
      label="Tìm kanji"
      placeholder="Tìm: 日, nhat, nhật, nichi, にち…"
      className={className}
      keyOf={(it) => it.char}
      hrefOf={(it) => `/${encodeURIComponent(it.char)}`}
      renderItem={(it) => (
        <>
          <span className="w-9 text-center font-jp text-2xl leading-none">{it.char}</span>
          <span className="flex min-w-0 flex-col">
            <span className="text-sm">
              <span className="font-jp text-text-muted">{it.reading}</span>
              {it.hanViet[0] && <span className="ml-2 font-bold">{it.hanViet[0].toUpperCase()}</span>}
            </span>
            <span className="truncate text-xs text-text-muted">{it.meaning}</span>
          </span>
          {it.level && <span className="ml-auto text-xs font-bold text-text-subtle">N{it.level}</span>}
        </>
      )}
    />
  );
}
