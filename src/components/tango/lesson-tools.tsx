'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Eye, EyeOff, LayoutGrid, MessageSquarePlus, Star } from 'lucide-react';
import { addToWidget } from '@/app/actions/widget';
import { addWordsToSrs } from '@/app/actions/srs';
import { FeedbackDialog, type FeedbackHandle } from '@/components/feedback-dialog';
import { cn } from '@/lib/cn';
import { furiganaOn, onFuriganaChange, setFurigana } from '@/lib/furigana-pref';

/** Nút bật / tắt furigana toàn trang. */
export function FuriganaToggle() {
  const [on, setOn] = useState(true);
  useEffect(() => { setOn(furiganaOn()); return onFuriganaChange(setOn); }, []);
  const Icon = on ? Eye : EyeOff;
  return (
    <button type="button" aria-pressed={on} onClick={() => setFurigana(!on)}
      className={cn('flex h-[29px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold', on ? 'border-[#a3b3ff] bg-[#eef2ff] text-[#432dd7] dark:bg-accent-soft dark:text-accent' : 'border-border bg-surface text-text-muted')}>
      <Icon className="size-3.5" aria-hidden />
      <span lang="ja" aria-hidden className="flex flex-col items-center font-jp leading-none"><span className={cn('text-[7px]', !on && 'hidden')}>かん</span><span className="text-[13px]">漢</span></span>
      Furigana
    </button>
  );
}

export function FeedbackLink({ lessonId, about }: { lessonId: string; about: string }) {
  const ref = useRef<FeedbackHandle>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.open(about, { type: 'lesson', id: lessonId })} className="flex items-center gap-1 text-sm text-text-muted hover:text-text">
        <MessageSquarePlus className="size-4" aria-hidden /> Góp ý sửa lỗi
      </button>
      <FeedbackDialog ref={ref} />
    </>
  );
}

/** Hai nút "Thêm cả bài vào widget / ôn tập". */
export function LessonAddButtons({ wordIds }: { wordIds: string[] }) {
  const path = usePathname();
  const [msg, setMsg] = useState<React.ReactNode>(null);
  const [pending, start] = useTransition();
  const run = (f: () => Promise<{ ok: true; added: number } | { ok: false; error: string }>, where: string) => start(async () => {
    const r = await f().catch(() => ({ ok: false as const, error: 'failed' }));
    if (r.ok) setMsg(r.added ? `Đã thêm ${r.added} từ vào ${where}.` : `Cả bài đã có trong ${where}.`);
    else if (r.error === 'login') setMsg(<><Link href={`/login?callbackUrl=${encodeURIComponent(path)}`} className="underline">Đăng nhập</Link> để lưu.</>);
    else setMsg('Không lưu được, thử lại.');
  });
  const btn = 'flex h-[34px] items-center gap-2 rounded-md border px-3 text-sm font-semibold hover:brightness-95 disabled:opacity-60';
  // Server nhận tối đa 100 từ mỗi lần gọi.
  const inBatches = async (f: (ids: string[]) => Promise<{ ok: true; added: number } | { ok: false; error: 'login' | 'invalid' }>) => {
    let added = 0;
    for (let i = 0; i < wordIds.length; i += 100) { const r = await f(wordIds.slice(i, i + 100)); if (!r.ok) return r; added += r.added; }
    return { ok: true as const, added };
  };
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" disabled={pending} onClick={() => run(() => inBatches(addToWidget), 'widget')} className={cn(btn, 'border-border bg-surface text-text')}><LayoutGrid className="size-4" aria-hidden /> Thêm cả bài vào widget</button>
        <button type="button" disabled={pending} onClick={() => run(() => inBatches(addWordsToSrs), 'ôn tập')} className={cn(btn, 'border-review-border bg-review text-on-review')}><Star className="size-4" aria-hidden /> Thêm cả bài vào ôn tập</button>
      </div>
      {msg && <p role="status" className="text-xs text-text-muted">{msg}</p>}
    </div>
  );
}
