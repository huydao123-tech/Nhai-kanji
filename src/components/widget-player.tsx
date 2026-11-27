'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Pause, Play, Trash2, Volume2 } from 'lucide-react';
import { removeFromWidget } from '@/app/actions/widget';
import { PitchReading } from '@/components/pitch-reading';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, EmptyState } from '@/components/ui/card';
import { speak } from '@/lib/speak';

type Item = { id: string; headword: string; reading: string; hanViet: string; pitch: number[]; meaning: string };
const SECONDS = [3, 5, 10, 20];

/** Widget: chạy lần lượt các từ đã thêm, để mở ở góc màn hình. */
export function WidgetPlayer({ items }: { items: Item[] }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [on, setOn] = useState(true);
  const [sec, setSec] = useState(5);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!on || items.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), sec * 1000);
    return () => clearInterval(t);
  }, [on, sec, items.length]);

  if (!items.length) {
    return <EmptyState title="Widget chưa có từ nào" action={<Link href="/tango" className={buttonClass('primary')}>Chọn bài từ vựng</Link>}>Mở một bài từ vựng và bấm “Thêm cả bài vào widget”.</EmptyState>;
  }
  const w = items[i % items.length];
  const remove = (id?: string) => start(async () => { await removeFromWidget(id); setConfirm(false); router.refresh(); });

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4">
      <div className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-lg bg-flash p-6 text-center text-white">
        <span lang="ja" className="font-jp text-5xl leading-tight">{w.headword}</span>
        {w.reading !== w.headword && <PitchReading reading={w.reading} pitch={w.pitch} className="text-lg text-indigo-200" />}
        {w.hanViet && <span className="text-gray-400 uppercase">{w.hanViet}</span>}
        <span>{w.meaning}</span>
        <button type="button" onClick={() => speak(w.reading)} aria-label={`Nghe ${w.headword}`} className="mt-2 text-gray-400 hover:text-white"><Volume2 className="size-6" aria-hidden /></button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setOn((v) => !v)}>{on ? <Pause aria-hidden /> : <Play aria-hidden />} {on ? 'Dừng' : 'Chạy'}</Button>
        <label className="flex items-center gap-2 text-sm">Đổi từ sau
          <select value={sec} onChange={(e) => setSec(Number(e.target.value))} className="rounded-md border border-border-input bg-surface px-2 py-1">{SECONDS.map((s) => <option key={s} value={s}>{s} giây</option>)}</select>
        </label>
        <span className="ml-auto text-sm text-text-muted">{(i % items.length) + 1}/{items.length}</span>
      </div>
      <Card className="flex flex-col gap-1">
        <ul>
          {items.map((x) => (
            <li key={x.id} className="flex items-center gap-2 border-b border-border py-1.5 last:border-0">
              <span lang="ja" className="font-jp">{x.headword}</span>
              <span className="min-w-0 flex-1 truncate text-sm text-text-muted">{x.meaning}</span>
              <button type="button" disabled={pending} onClick={() => remove(x.id)} aria-label={`Bỏ ${x.headword} khỏi widget`} className="grid size-8 place-items-center rounded-md text-text-subtle hover:bg-danger-soft hover:text-danger"><Trash2 className="size-4" aria-hidden /></button>
            </li>
          ))}
        </ul>
        {confirm ? (
          <div className="flex items-center gap-2 pt-2 text-sm">Bỏ tất cả {items.length} từ? <Button size="sm" variant="danger" loading={pending} onClick={() => remove()}>Bỏ tất cả</Button><Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>Huỷ</Button></div>
        ) : <Button size="sm" variant="ghost" className="self-start text-danger" onClick={() => setConfirm(true)}>Bỏ tất cả</Button>}
      </Card>
    </div>
  );
}
