'use client';

import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/client';
import { cn } from '@/lib/cn';

/** Tab trên nền tối của các màn luyện tập. */
export function PracticeTabs<M extends string>({ tabs, value, onChange, label }: { tabs: { id: M; label: string }[]; value: M; onChange: (m: M) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 rounded-lg bg-practice-bar p-1">
      {tabs.map((m) => (
        <button key={m.id} role="tab" aria-selected={value === m.id} type="button" onClick={() => onChange(m.id)}
          className={cn('rounded-md px-3 py-1.5 text-sm', value === m.id ? 'bg-practice-raised font-semibold text-on-practice' : 'text-on-practice-muted hover:text-on-practice')}>
          {m.label}
        </button>
      ))}
    </div>
  );
}

export function PracticeBar({ value, total }: { value: number; total: number }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-pill bg-practice-bar" aria-hidden>
      <div className="h-full bg-success transition-[width]" style={{ width: `${total ? (value / total) * 100 : 0}%` }} />
    </div>
  );
}

/** Màn kết quả: điểm, danh sách sai, làm lại. */
export function PracticeResult({ score, total, wrong, onRetry, onRestart, children }: {
  score: number; total: number; wrong: { key: string; left: string; right: string }[];
  onRetry?: () => void; onRestart: () => void; children?: React.ReactNode;
}) {
  const t = useT();
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl bg-practice p-6 text-center text-on-practice sm:p-8">
      {children}
      <h2 className="text-xl">{t('c.score', { n: score, total })}</h2>
      {wrong.length > 0 && (
        <ul className="w-full max-w-lg text-left text-sm">
          {wrong.map((w) => (
            <li key={w.key} className="flex justify-between gap-3 border-b border-practice-raised py-1.5">
              <span lang="ja" className="font-jp">{w.left}</span>
              <span className="text-right text-on-practice-muted">{w.right}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        {wrong.length > 0 && onRetry && <Button variant="cta" onClick={onRetry}><RotateCcw aria-hidden /> {t('c.retryWrong', { n: wrong.length })}</Button>}
        <Button variant={wrong.length && onRetry ? 'ghost' : 'cta'} className={wrong.length && onRetry ? 'text-on-practice hover:bg-practice-raised' : undefined} onClick={onRestart}>{t('c.restart')}</Button>
      </div>
    </div>
  );
}

export const practiceBox = 'flex flex-col gap-4 rounded-xl bg-practice p-4 text-on-practice sm:p-6';
export const practiceInput =
  'w-full rounded-lg border-2 border-practice-raised bg-practice-bar px-4 py-3 text-center text-2xl text-on-practice placeholder:text-base placeholder:text-on-practice-muted focus-visible:outline-2 focus-visible:outline-highlight';
export const isTyping = (e: KeyboardEvent) => e.target instanceof HTMLElement && /input|textarea|select/i.test(e.target.tagName);
