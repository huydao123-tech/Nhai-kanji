'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Layers, PencilLine, Plus, Printer } from 'lucide-react';
import { markKanjiSeen } from '@/app/actions/marks';
import { addKanjiCharsToSrs } from '@/app/actions/srs';
import { StrokeOrder } from '@/components/kanji/stroke-order';
import { WordList } from '@/components/kanji/word-list';
import { Badge, LevelBadge } from '@/components/ui/badge';
import { Button, buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import type { LessonKanji } from '@/lib/roadmap';

type Props = {
  day: number;
  level: number;
  items: LessonKanji[];
  initialSeen: string[];
  loggedIn: boolean;
  prevDay: number | null;
  nextDay: number | null;
};

export function LessonView({ day, level, items, initialSeen, loggedIn, prevDay, nextDay }: Props) {
  const [seen, setSeen] = useState(() => new Set(initialSeen));
  const [idx, setIdx] = useState(() => Math.max(0, items.findIndex((k) => !initialSeen.includes(k.char))));
  const [msg, setMsg] = useState<React.ReactNode>(null);
  const [saving, start] = useTransition();
  const k = items[idx];

  // Mở chữ nào thì tính là đã xem chữ đó.
  useEffect(() => {
    if (!k || seen.has(k.char)) return;
    setSeen((s) => new Set(s).add(k.char));
    if (loggedIn) void markKanjiSeen(k.char);
  }, [k, seen, loggedIn]);

  const left = items.length - seen.size;
  const addAll = () =>
    start(async () => {
      const r = await addKanjiCharsToSrs(items.map((x) => x.char));
      if (r.ok) setMsg(r.added ? `Đã thêm ${r.added} chữ vào ôn tập.` : 'Cả ngày này đã có trong ôn tập.');
      else if (r.error === 'login') setMsg(<><Link href={`/login?callbackUrl=/learn/${day}`} className="underline">Đăng nhập</Link> để lưu vào ôn tập.</>);
      else setMsg('Không lưu được, thử lại.');
    });

  if (!k) return null;

  return (
    <div className="flex flex-col gap-4 pb-20">
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/roadmap?level=${level}`} className={buttonClass('ghost', 'sm')}><ChevronLeft aria-hidden /> Lộ trình</Link>
          <LevelBadge level={level} />
          <h1 className="text-lg">Ngày {day}</h1>
          <div className="ml-auto flex flex-wrap gap-2">
            <Link href={`/flashcard?day=${day}`} className={buttonClass('outline', 'sm')}><Layers aria-hidden /> Học bằng Flashcard</Link>
            <Link href={`/write?day=${day}`} className={buttonClass('outline', 'sm')}><PencilLine aria-hidden /> Luyện viết</Link>
            <Link href={`/create-file/stroke-order?chars=${encodeURIComponent(items.map((x) => x.char).join(''))}`} className={buttonClass('outline', 'sm')}><Printer aria-hidden /> Tạo file</Link>
            <Button size="sm" variant="highlight" onClick={addAll} loading={saving}>{!saving && <Plus aria-hidden />} Thêm cả ngày vào ôn tập</Button>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-pill bg-surface-muted" role="progressbar" aria-label="Đã xem" aria-valuenow={seen.size} aria-valuemin={0} aria-valuemax={items.length}>
            <div className="h-full bg-success transition-[width]" style={{ width: `${(seen.size / items.length) * 100}%` }} />
          </div>
          <span className="text-sm text-text-muted">{seen.size}/{items.length}</span>
        </div>
        {msg && <p role="status" className="text-sm text-text-muted">{msg}</p>}
        {!loggedIn && <p className="text-xs text-text-subtle">Chưa đăng nhập: tiến độ không được lưu.</p>}

        <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Kanji trong ngày">
          {items.map((x, i) => (
            <li key={x.char}>
              <button
                type="button"
                onClick={() => setIdx(i)}
                aria-current={i === idx}
                aria-label={`${x.char}${seen.has(x.char) ? ', đã xem' : ''}`}
                className={cn(
                  'grid size-14 place-items-center rounded-md border font-jp text-3xl transition-colors',
                  seen.has(x.char) ? 'border-cell-n5-border bg-cell-n5' : 'border-border bg-surface hover:bg-surface-muted',
                  i === idx && 'ring-2 ring-accent ring-offset-2 ring-offset-surface',
                )}
              >
                {x.char}
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-[300px_1fr]">
        <div className="flex flex-col gap-3">
          <StrokeOrder key={k.char} char={k.char} paths={k.paths} />
          <Link href={`/${encodeURIComponent(k.char)}`} className={buttonClass('outline')}>Xem chi tiết chữ {k.char}</Link>
        </div>
        <Card className="flex flex-col gap-4">
          <div className="flex items-baseline gap-3">
            <span lang="ja" className="font-jp text-5xl leading-none">{k.char}</span>
            <span className="text-2xl font-bold">{k.hanViet[0] ?? ''}</span>
            {k.hanViet.length > 1 && <span className="text-sm text-text-muted">{k.hanViet.slice(1).join(', ')}</span>}
          </div>
          <section>
            <h2 className="text-xs font-semibold tracking-wide text-text-subtle uppercase">Ý nghĩa</h2>
            <p className="text-lg">
              {k.meaning.text}
              {k.meaning.lang === 'en' && <Badge className="ml-2 align-middle">EN</Badge>}
            </p>
          </section>
          <dl className="grid grid-cols-[64px_1fr] gap-y-1 text-sm">
            <dt className="text-text-muted">Âm On</dt><dd lang="ja" className="font-jp">{k.on.join('、') || '—'}</dd>
            <dt className="text-text-muted">Âm Kun</dt><dd lang="ja" className="font-jp">{k.kun.join('、') || '—'}</dd>
          </dl>
          {k.mnemonic && (
            <section className="rounded-md border border-warning-border bg-warning-bg p-3 text-sm text-warning-text">
              <h2 className="mb-1 font-semibold">Gợi ý cách nhớ</h2>
              {k.mnemonic}
            </section>
          )}
          {k.words.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold tracking-wide text-text-subtle uppercase">Từ vựng ({k.words.length} từ)</h2>
              <WordList char={k.char} items={k.words} />
            </section>
          )}
        </Card>
      </div>

      <div className="fixed inset-x-0 bottom-16 z-20 border-t border-border bg-surface/95 backdrop-blur md:bottom-0 md:left-(--sidebar-w)">
        <div className="mx-auto flex max-w-(--content-max) items-center gap-2 px-4 py-2.5 md:px-6">
          {prevDay && <Link href={`/learn/${prevDay}`} className={buttonClass('ghost', 'sm')}><ChevronLeft aria-hidden /> Ngày {prevDay}</Link>}
          <span className="text-sm text-text-muted">{left > 0 ? `Còn ${left} chữ chưa xem` : 'Đã xem hết chữ của ngày này'}</span>
          <div className="ml-auto flex gap-2">
            {idx < items.length - 1 ? (
              <Button size="sm" onClick={() => setIdx(idx + 1)}>Chữ tiếp <ChevronRight aria-hidden /></Button>
            ) : nextDay ? (
              <Link href={`/learn/${nextDay}`} className={buttonClass('cta', 'sm')}>Sang ngày {nextDay} <ChevronRight aria-hidden /></Link>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
