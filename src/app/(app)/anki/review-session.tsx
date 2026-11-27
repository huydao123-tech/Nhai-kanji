'use client';

import { useCallback, useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { reviewCard } from '@/app/actions/srs';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { GRADES, formatInterval, previewScheduler, toFsrs, type CardFields, type Grade } from '@/lib/srs';
import { cn } from '@/lib/cn';
import { Furigana } from '@/components/tango/furigana';
import { useT } from '@/i18n/client';
import { XP_EVENT } from '@/lib/practice';

export type ReviewItem = {
  id: string;
  kind: 'kanji' | 'word' | 'grammar';
  jp: string;
  /** Cách đọc kana của từ (rỗng với kanji hoặc từ viết bằng kana). */
  reading: string;
  hanViet: string[];
  meaning: string;
  onReadings: string[];
  kunReadings: string[];
  /** Chỉ thẻ ngữ pháp. */
  formation?: string;
  example?: string;
  card: CardFields;
};

export function ReviewSession({ items }: { items: ReviewItem[] }) {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  const item = items[index];
  const done = index >= items.length;

  const preview = useMemo(() => {
    if (!item) return null;
    const now = new Date();
    const p = previewScheduler.repeat(toFsrs(item.card), now);
    return Object.fromEntries(GRADES.map(({ grade }) => [grade, formatInterval(now, p[grade].card.due)])) as Record<Grade, string>;
  }, [item]);

  const rate = useCallback(
    (grade: Grade) => {
      if (!item || !shown || pending) return;
      const clientReviewId = crypto.randomUUID();
      start(async () => {
        setError(null);
        const res = await reviewCard({ cardId: item.id, rating: grade, clientReviewId });
        if (!res.ok) {
          setError('Không lưu được lượt ôn. Thử lại.');
          return;
        }
        window.dispatchEvent(new Event(XP_EVENT));
        setShown(false);
        setIndex((i) => i + 1);
      });
    },
    [item, shown, pending],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input,textarea,[contenteditable]')) return;
      if (e.code === 'Space' || e.key === 'Enter') {
        if (!shown) { e.preventDefault(); setShown(true); }
        return;
      }
      const g = GRADES.find((x) => x.key === e.key);
      if (g && shown) { e.preventDefault(); rate(g.grade); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shown, rate]);

  if (done) {
    return (
      <Card className="flex flex-col items-start gap-3">
        <h2 className="text-lg">Xong {items.length} thẻ</h2>
        <p className="text-sm text-text-muted">Làm tốt lắm. Tải lại để xem còn thẻ đến hạn không.</p>
        <Button onClick={() => router.refresh()}>Tải lại</Button>
      </Card>
    );
  }

  return (
    <Card variant="practice" className="flex flex-col items-center gap-6 px-4 py-8 sm:px-8">
      <div className="flex w-full items-center justify-between text-xs text-on-practice-muted">
        <span>{t(item.kind === 'kanji' ? 'nav.kanji' : item.kind === 'word' ? 'rev.words' : 'rev.grammar')}</span>
        <span aria-live="polite">{index + 1} / {items.length}</span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-pill bg-practice-bar" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={index}>
        <div className="h-full bg-success transition-[width]" style={{ width: `${(index / items.length) * 100}%` }} />
      </div>

      <div className={cn('font-jp leading-none', [...item.jp].length > 8 ? 'text-center text-4xl leading-tight' : [...item.jp].length > 1 ? 'text-center text-5xl sm:text-6xl' : 'text-[96px]')} lang="ja">{item.jp}</div>

      {shown ? (
        <div key={item.id} className="flip-in flex flex-col items-center gap-2 text-center">
          {item.reading && <div className="font-jp text-xl" lang="ja">{item.reading}</div>}
          {item.hanViet.length > 0 && <div className="text-xl">{item.hanViet.join(', ')}</div>}
          <div className="text-on-practice-muted">{item.meaning}</div>
          {item.formation && <div className="text-sm text-on-practice-muted">{item.formation}</div>}
          {item.example && <Furigana text={item.example} className="font-jp mt-1 text-lg leading-loose" />}
          {item.kind === 'kanji' && (
            <div className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-left text-sm">
              <span className="text-on-practice-muted">On</span><span className="font-jp" lang="ja">{item.onReadings.join('、') || '—'}</span>
              <span className="text-on-practice-muted">Kun</span><span className="font-jp" lang="ja">{item.kunReadings.join('、') || '—'}</span>
            </div>
          )}
        </div>
      ) : (
        <Button variant="highlight" size="lg" onClick={() => setShown(true)}>{t('rev.show')}</Button>
      )}

      {shown && (
        <div className="grid w-full max-w-lg grid-cols-2 gap-2 sm:grid-cols-4">
          {GRADES.map((g) => (
            <Button key={g.grade} variant={g.variant} onClick={() => rate(g.grade)} disabled={pending} className={cn('h-auto flex-col py-2', g.variant === 'outline' && 'border-transparent')}>
              <span>{g.label}</span>
              <span className="text-xs font-normal opacity-80">{preview?.[g.grade]}</span>
            </Button>
          ))}
        </div>
      )}

      {error && <p role="alert" className="text-sm text-highlight">{error}</p>}

      <p className="text-xs text-on-practice-muted">
        <kbd className="rounded bg-practice-raised px-1.5 py-0.5">Space</kbd> hiện đáp án ·{' '}
        <kbd className="rounded bg-practice-raised px-1.5 py-0.5">1</kbd>–<kbd className="rounded bg-practice-raised px-1.5 py-0.5">4</kbd> chấm
      </p>
    </Card>
  );
}
