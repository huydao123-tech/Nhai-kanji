'use client';

import { SearchBox } from '@/components/search-box';
import type { WordSearchItem } from '@/lib/search';

/** Tìm từ vựng: chữ, kana, romaji, Hán Việt, nghĩa. Chọn một từ để mở bài chứa từ đó. */
export function WordSearch({ className, large }: { className?: string; large?: boolean }) {
  return (
    <SearchBox<WordSearchItem>
      endpoint="/api/search?type=word&"
      label="Tìm từ vựng"
      placeholder="Tìm từ vựng (vd: 学校, がっこう, gakkou, học hiệu...)"
      large={large}
      className={className}
      keyOf={(it) => it.id}
      hrefOf={(it) => it.href}
      renderItem={(it) => (
        <>
          <span className="flex min-w-0 flex-col">
            <span className="flex items-baseline gap-2">
              <span lang="ja" className="font-jp text-lg">{it.headword}</span>
              {it.reading !== it.headword && <span lang="ja" className="font-jp text-sm text-text-muted">{it.reading}</span>}
              {it.hanViet && <span className="text-xs font-bold text-text-subtle uppercase">{it.hanViet}</span>}
            </span>
            <span className="truncate text-xs text-text-muted">{it.meaning}</span>
          </span>
          {it.level && <span className="ml-auto shrink-0 text-xs font-bold text-text-subtle">N{it.level}</span>}
        </>
      )}
    />
  );
}
