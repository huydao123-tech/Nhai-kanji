'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Check, Eye, EyeOff, Languages, Lightbulb, ListChecks, Sparkles, X, type LucideIcon } from 'lucide-react';
import { Furigana } from '@/components/tango/furigana';
import { cn } from '@/lib/cn';
import type { Exercise, TranslateItem } from '@/lib/grammar';
import { sameSentence } from '@/lib/ja-answer';
import { finishPractice, seeded } from '@/lib/practice';
import { fold } from '@/lib/text';
import { Practice } from './practice';

type Dir = 'toJa' | 'fromJa';
type Tab = Dir | 'arrange' | 'cloze';

/** Độ giống nhau của hai câu dịch theo số từ chung (không dấu). Chỉ để gợi ý, không phải chấm điểm. */
function similar(a: string, b: string) {
  const words = (s: string) => fold(s).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  const x = words(a), y = words(b);
  if (!x.length || !y.length) return 0;
  const rest = [...y];
  let hit = 0;
  for (const w of x) { const i = rest.indexOf(w); if (i >= 0) { rest.splice(i, 1); hit++; } }
  return (2 * hit) / (x.length + y.length);
}

function Question({ n, item, dir, onAnswered }: { n: number; item: TranslateItem; dir: Dir; onAnswered: (id: string, ok: boolean) => void }) {
  const [value, setValue] = useState('');
  const [hint, setHint] = useState(false);
  const [answer, setAnswer] = useState(false);
  const [result, setResult] = useState<null | 'right' | 'near' | 'off'>(null);
  const [done, setDone] = useState(false);
  const lang = item.lang === 'vi' ? 'Tiếng Việt' : 'Tiếng Anh';
  const toJa = dir === 'toJa';
  const words = useMemo(() => seeded(item.words, item.id), [item]);

  const check = () => {
    const ok = toJa ? sameSentence(value, item.jp, item.kana) : fold(value).replace(/[^\p{L}\p{N}]/gu, '') === fold(item.text).replace(/[^\p{L}\p{N}]/gu, '');
    const near = !ok && !toJa && similar(value, item.text) >= 0.6;
    setResult(ok ? 'right' : near ? 'near' : 'off');
    setDone(true);
    onAnswered(item.id, ok || near);
  };
  const label = 'text-xs font-bold tracking-wide text-text-muted uppercase';
  return (
    <li className="flex flex-col rounded-md border border-gray-200 bg-surface p-4 shadow-card dark:border-border">
      <div className="flex items-center gap-3">
        <span className="grid size-7 place-items-center rounded-md bg-[#101828] text-xs font-bold text-white dark:bg-surface-muted dark:text-text">{n}</span>
        {done && <span className="flex h-[22px] items-center gap-1 rounded-pill border border-[#7bf1a8] bg-[#f0fdf4] px-2 text-xs font-medium text-[#008236] dark:border-success dark:bg-success-soft dark:text-success"><Check className="size-3" aria-hidden /> Đã làm</span>}
      </div>
      <span className={cn(label, 'mt-3')}>{toJa ? lang : '日本語'}</span>
      {toJa ? <p className="mt-1.5 text-base">{item.text}</p> : <Furigana text={hint ? item.furigana || item.jp : item.jp} className="mt-1 font-jp text-lg leading-loose" />}
      {(toJa ? words.length > 0 : Boolean(item.furigana)) && (
        <button type="button" aria-expanded={hint} onClick={() => setHint((v) => !v)} className="mt-2.5 flex items-center gap-1 self-start text-xs font-normal text-text-muted hover:text-text"><Lightbulb className="size-3.5" aria-hidden /> {hint ? 'Ẩn gợi ý' : 'Hiện gợi ý'}</button>
      )}
      {toJa && hint && <p lang="ja" className="mt-1.5 flex flex-wrap gap-1.5 font-jp">{words.map((w, i) => <span key={i} className="rounded-md bg-surface-muted px-2 py-0.5">{w.replace(/[。、！？]/g, '')}</span>)}</p>}
      <label className={cn(label, 'mt-4 flex flex-col gap-1.5')}>
        Bản dịch của bạn ({toJa ? '日本語' : lang})
        <textarea rows={2} lang={toJa ? 'ja' : item.lang} value={value} onChange={(e) => { setValue(e.target.value); setResult(null); }} placeholder={toJa ? 'Gõ bản dịch tiếng Nhật ở đây...' : 'Gõ bản dịch ở đây...'}
          className={cn('min-h-[58px] w-full rounded-md border bg-surface px-3 py-2 text-sm font-normal tracking-normal text-text normal-case placeholder:font-sans placeholder:text-sm placeholder:text-text-subtle', toJa && 'font-jp text-base', 'border-gray-300 dark:border-border-strong')} />
      </label>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" onClick={check} disabled={!value.trim()} className="flex h-10 items-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"><Check className="size-4" aria-hidden /> Kiểm tra</button>
        {!result && <button type="button" aria-expanded={answer} onClick={() => setAnswer((v) => !v)} className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text">{answer ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />} {answer ? 'Ẩn đáp án' : 'Xem đáp án'}</button>}
      </div>
      <div role="status">
        {(result || answer) && (
          <div className={cn('mt-3 rounded-md border px-3 py-2.5', !result ? 'border-border bg-surface-muted' : result === 'right'
            ? 'border-[#7bf1a8] bg-[#f0fdf4] dark:border-success dark:bg-success-soft' : 'border-[#ffd230] bg-[#fffbeb] dark:border-warning-border dark:bg-warning-bg')}>
            {result && (
              <p className={cn('flex items-start gap-1.5 text-sm font-semibold', result === 'right' ? 'text-[#008236] dark:text-success' : 'text-[#bb4d00] dark:text-warning-text')}>
                {result === 'right' ? <Check className="mt-0.5 size-4 shrink-0" aria-hidden /> : <X className="mt-0.5 size-4 shrink-0" aria-hidden />}
                {result === 'right' ? 'Giống đáp án mẫu' : `${result === 'near' ? 'Gần giống' : 'Khác'} đáp án mẫu — xem so sánh bên dưới (vẫn có thể đúng nghĩa)`}
              </p>
            )}
            <p className={cn('text-xs font-normal text-text-muted', result && 'mt-1')}>Đáp án mẫu:</p>
            {toJa ? <Furigana text={item.furigana || item.jp} className="font-jp text-base leading-loose" /> : <p className="text-base">{item.text}</p>}
          </div>
        )}
      </div>
    </li>
  );
}

/** Trang bài tập của một mẫu: dịch hai chiều, sắp xếp câu, chọn mẫu. */
export function ExerciseView({ items, exercises }: { items: TranslateItem[]; exercises: Exercise[] }) {
  const arrange = useMemo(() => exercises.filter((e) => e.kind === 'arrange'), [exercises]);
  const cloze = useMemo(() => exercises.filter((e) => e.kind === 'cloze'), [exercises]);
  const src = items.length && items.every((i) => i.lang === 'vi') ? 'Việt' : 'Anh';
  const tabs = ([
    { id: 'toJa', label: `${src} → Nhật`, icon: ArrowLeftRight, n: items.length },
    { id: 'fromJa', label: `Nhật → ${src}`, icon: Languages, n: items.length },
    { id: 'arrange', label: 'Sắp xếp', icon: Sparkles, n: arrange.length },
    { id: 'cloze', label: 'Chọn mẫu', icon: ListChecks, n: cloze.length },
  ] satisfies { id: Tab; label: string; icon: LucideIcon; n: number }[]).filter((t) => t.n > 0);
  const [tab, setTab] = useState<Tab>(tabs[0]?.id ?? 'toJa');
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const scored = useRef(false);
  const total = items.length * 2;
  const count = Object.keys(answers).length;

  // Trả lời hết các câu dịch thì cộng điểm một lần.
  useEffect(() => {
    if (!total || count < total || scored.current) return;
    scored.current = true;
    finishPractice(Object.values(answers).filter(Boolean).length);
  }, [total, count, answers]);

  if (!tabs.length) return <p className="mt-4 text-sm text-text-muted">Mẫu này chưa có bài tập.</p>;
  const info = {
    toJa: `Đọc câu tiếng ${src}, gõ bản dịch tiếng Nhật vào ô bên dưới. Nhấn "Kiểm tra" để so với đáp án mẫu.`,
    fromJa: `Đọc câu tiếng Nhật, gõ bản dịch tiếng ${src}. Nhấn "Kiểm tra" để so với đáp án mẫu.`,
    arrange: 'Bấm các cụm theo đúng thứ tự để thành câu hoàn chỉnh.',
    cloze: 'Chọn mẫu ngữ pháp đúng điền vào chỗ trống.',
  }[tab];

  return (
    <>
      <p className="text-sm text-text-muted">Bài tập gồm {tabs.map((t) => `${t.n} câu ${t.label}`).join(', ')} tập trung vào mẫu này.</p>
      {total > 0 && <p aria-live="polite" className="mt-3 inline-flex h-[25px] items-center self-start rounded-pill bg-gray-100 px-3 text-xs font-semibold dark:bg-surface-muted">Đã trả lời {count}/{total} câu dịch</p>}
      <div role="tablist" className="mt-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-gray-200 dark:border-border">
        {tabs.map((t) => {
          const on = tab === t.id, Icon = t.icon;
          return (
            <button key={t.id} role="tab" type="button" aria-selected={on} onClick={() => setTab(t.id)}
              className={cn('-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap', on ? 'border-[#155dfc] text-[#155dfc] dark:text-accent' : 'border-transparent text-text-muted hover:text-text')}>
              <Icon className="size-3.5" aria-hidden /> {t.label}
              <span className={cn('rounded-pill px-1.5 text-xs', on ? 'bg-[#dbeafe] dark:bg-accent-soft' : 'bg-gray-100 text-text dark:bg-surface-muted')}>{t.n}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-6 rounded-md bg-[#eff6ff] px-4 py-3 text-sm text-[#1447e6] dark:bg-accent-soft dark:text-accent">{info}</p>

      {/* Giữ cả hai danh sách dịch trong DOM để không mất phần đã gõ khi đổi tab. */}
      {(['toJa', 'fromJa'] as const).map((dir) => (
        <ol key={dir} hidden={tab !== dir} className={cn('mt-4 flex-col gap-4', tab === dir ? 'flex' : 'hidden')}>
          {items.map((it, i) => <Question key={it.id} n={i + 1} item={it} dir={dir} onAnswered={(id, ok) => setAnswers((a) => ({ ...a, [`${dir}:${id}`]: ok }))} />)}
        </ol>
      ))}
      {(tab === 'arrange' || tab === 'cloze') && (
        <div className="mt-4 rounded-md border border-gray-200 bg-surface p-5 shadow-card dark:border-border"><Practice key={tab} exercises={tab === 'arrange' ? arrange : cloze} /></div>
      )}
    </>
  );
}
