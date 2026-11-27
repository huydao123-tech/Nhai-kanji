'use client';

import { useEffect, useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { CalendarCheck, CalendarPlus } from 'lucide-react';
import { grammarSrsStatus, setGrammarSrs } from '@/app/actions/srs';
import { cn } from '@/lib/cn';

/** Thêm / bỏ mẫu ngữ pháp trong ôn tập; trạng thái hỏi sau khi tải vì trang mẫu dựng chung. */
export function GrammarSrs({ pointId }: { pointId: string }) {
  const router = useRouter();
  const path = usePathname();
  const [state, setState] = useState<{ loggedIn: boolean; inSrs: boolean } | null>(null);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  useEffect(() => {
    let live = true;
    grammarSrsStatus(pointId).then((s) => live && setState(s)).catch(() => live && setState({ loggedIn: false, inSrs: false }));
    return () => { live = false; };
  }, [pointId]);

  const on = Boolean(state?.inSrs);
  const Icon = on ? CalendarCheck : CalendarPlus;
  const toggle = () => {
    if (!state) return;
    if (!state.loggedIn) { router.push(`/login?callbackUrl=${encodeURIComponent(path)}`); return; }
    start(async () => {
      const r = await setGrammarSrs(pointId, !on).catch(() => ({ ok: false }));
      setError(!r.ok);
      if (r.ok) setState({ ...state, inSrs: !on });
    });
  };
  return (
    <button type="button" onClick={toggle} disabled={pending || !state} aria-pressed={on} className={cn('flex items-center gap-1.5 px-2 text-sm disabled:opacity-60', on ? 'text-success' : 'text-text-muted hover:text-text')}>
      <Icon className="size-4" aria-hidden />
      {error ? 'Không lưu được, thử lại' : on ? 'Đã thêm vào ghi nhớ' : 'Thêm vào ghi nhớ | lặp lại ngắt quãng'}
    </button>
  );
}
