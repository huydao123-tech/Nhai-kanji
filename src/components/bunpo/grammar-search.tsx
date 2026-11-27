'use client';

import { SearchBox } from '@/components/search-box';
import type { GrammarSearchItem } from '@/lib/search';

export function GrammarSearch({ className }: { className?: string }) {
  return (
    <SearchBox<GrammarSearchItem>
      endpoint="/api/search?type=grammar&"
      label="Tìm mẫu ngữ pháp"
      placeholder="Tìm mẫu: ながら, tara, điều kiện, because…"
      className={className}
      keyOf={(it) => it.id}
      hrefOf={(it) => it.href}
      renderItem={(it) => (
        <>
          <span className="flex min-w-0 flex-col">
            <span lang="ja" className="font-jp text-base font-semibold">{it.pattern}</span>
            <span className="truncate text-xs text-text-muted">{it.meaning}</span>
          </span>
          <span className="ml-auto shrink-0 text-xs font-bold text-text-subtle">N{it.level}</span>
        </>
      )}
    />
  );
}
