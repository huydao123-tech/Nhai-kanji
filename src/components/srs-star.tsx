'use client';

import { useEffect, useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Star } from 'lucide-react';
import { addKanjiToSrs, kanjiSrsStatus, removeKanjiFromSrs } from '@/app/actions/srs';
import { cn } from '@/lib/cn';

/** Nút sao cạnh tiêu đề: thêm / bỏ chữ trong ôn tập. Trang dựng tĩnh nên trạng thái hỏi sau khi tải. */
export function KanjiStar({ kanjiId, char }: { kanjiId: string; char: string }) {
  const router = useRouter();
  const path = usePathname();
  const [state, setState] = useState<{ loggedIn: boolean; inSrs: boolean } | null>(null);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  useEffect(() => {
    let live = true;
    kanjiSrsStatus(kanjiId).then((s) => live && setState(s)).catch(() => live && setState({ loggedIn: false, inSrs: false }));
    return () => { live = false; };
  }, [kanjiId]);

  const on = Boolean(state?.inSrs);
  const toggle = () => {
    if (!state) return;
    if (!state.loggedIn) { router.push(`/login?callbackUrl=${encodeURIComponent(path)}`); return; }
    start(async () => {
      const r = on ? await removeKanjiFromSrs(kanjiId) : await addKanjiToSrs(kanjiId);
      setError(!r.ok);
      if (r.ok) setState({ ...state, inSrs: !on });
    });
  };
  const label = on ? `Bỏ chữ ${char} khỏi ôn tập` : `Thêm chữ ${char} vào ôn tập`;
  return (
    <span className="flex items-center gap-2">
      <button type="button" onClick={toggle} disabled={pending || !state} aria-pressed={on} aria-label={label} title={label}
        className="grid h-9 w-[42px] place-items-center rounded-md border border-gray-200 bg-surface hover:bg-surface-muted disabled:opacity-60 dark:border-border">
        <Star className={cn('size-4', on ? 'fill-review text-review-border' : 'text-text')} aria-hidden />
      </button>
      {error && <span role="alert" className="text-xs text-danger">Không lưu được</span>}
    </span>
  );
}
