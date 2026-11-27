'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toKana } from 'wanakana';
import { PracticeBar, PracticeResult, PracticeTabs, practiceBox, practiceInput } from '@/components/practice/parts';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { hira, sameReading } from '@/lib/ja-answer';
import { finishPractice, shuffle } from '@/lib/practice';
import { fold } from '@/lib/text';
import type { QuizWord } from './quiz';

type Mode = 'reading' | 'hanviet';
const MAX_HINT = 5;

/** Gõ lại cách đọc / âm Hán Việt. Từ sai quay lại cuối hàng cho tới khi đúng; điểm tính theo lần đầu. */
export function Cram({ words }: { words: QuizWord[] }) {
  const t = useT();
  const [mode, setMode] = useState<Mode>('reading');
  const [queue, setQueue] = useState<QuizWord[] | null>(null);
  const [total, setTotal] = useState(0);
  const [missed, setMissed] = useState<Map<string, QuizWord>>(new Map());
  const [value, setValue] = useState('');
  const [hints, setHints] = useState(0);
  const [state, setState] = useState<'typing' | 'right' | 'wrong'>('typing');
  const input = useRef<HTMLInputElement>(null);
  const composing = useRef(false);

  const usable = useCallback((m: Mode, list: QuizWord[]) => (m === 'hanviet' ? list.filter((w) => w.hanViet) : list), []);
  const start = useCallback((m: Mode, list?: QuizWord[]) => {
    const q = shuffle(usable(m, list ?? words));
    setMode(m); setQueue(q); setTotal(q.length); setMissed(new Map()); setValue(''); setHints(0); setState('typing');
  }, [words, usable]);
  // Trộn sau khi mount để HTML server và client giống nhau.
  useEffect(() => { start('reading'); }, [start]);

  const w = queue?.[0];
  const answer = w ? (mode === 'reading' ? w.reading : w.hanViet) : '';
  const plain = mode === 'reading' ? hira(answer) : answer;
  const units = mode === 'reading' ? [...plain] : plain.split(' ');
  const maxHint = Math.min(MAX_HINT, units.length);

  useEffect(() => { if (w && state === 'typing') input.current?.focus({ preventScroll: true }); }, [w, state]);

  const check = useCallback((giveUp = false) => {
    if (!w || state !== 'typing' || (!giveUp && !value.trim())) return;
    const typed = mode === 'reading' ? toKana(value) : value;
    const ok = !giveUp && (mode === 'reading' ? sameReading(typed, w.reading) : fold(typed) === fold(w.hanViet));
    // Mở hết gợi ý thì coi như chưa nhớ.
    const remembered = ok && hints < units.length;
    setState(ok ? 'right' : 'wrong');
    if (!remembered) setMissed((m) => new Map(m).set(w.id, w));
  }, [w, state, value, mode, hints, units.length]);

  const next = useCallback(() => {
    if (!w || !queue || state === 'typing') return;
    const rest = queue.slice(1);
    const nextQueue = state === 'wrong' ? [...rest, w] : rest;
    setQueue(nextQueue); setValue(''); setHints(0); setState('typing');
    if (!nextQueue.length) finishPractice(total - missed.size);
  }, [w, queue, state, total, missed.size]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.isComposing || composing.current) return;
      if (e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      if (state === 'typing') check(); else next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state, check, next]);

  const tabs = (
    <PracticeTabs<Mode> label={t('mode.cram')} value={mode} onChange={(m) => start(m)} tabs={[
      { id: 'reading', label: t('cram.reading') },
      ...(words.some((x) => x.hanViet) ? [{ id: 'hanviet' as const, label: t('cram.hanviet') }] : []),
    ]} />
  );

  if (!queue) return <div className="h-96 animate-pulse rounded-xl bg-practice" aria-busy="true" />;
  if (!w) {
    const wrong = [...missed.values()];
    return (
      <PracticeResult score={total - wrong.length} total={total} onRestart={() => start(mode)} onRetry={() => start(mode, wrong)}
        wrong={wrong.map((x) => ({ key: x.id, left: `${x.headword}（${x.reading}）`, right: mode === 'reading' ? x.meaning : x.hanViet }))}>
        {tabs}
      </PracticeResult>
    );
  }

  return (
    <div className={practiceBox}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {tabs}
        <span className="text-sm text-on-practice-muted">{t('cram.left', { n: queue.length })}</span>
      </div>
      <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg bg-practice-raised p-6 text-center">
        <span className="text-xl sm:text-2xl">{w.meaning}</span>
        {(mode === 'hanviet' || state !== 'typing' || w.headword !== w.reading) && <span lang="ja" className="font-jp text-4xl">{w.headword}</span>}
        <span aria-hidden className="flex flex-wrap justify-center gap-1.5">
          {units.map((u, i) => (
            <span key={i} lang={mode === 'reading' ? 'ja' : undefined}
              className={cn('grid h-9 min-w-9 place-items-center rounded-md border-b-2 px-1 font-jp', i < hints || state !== 'typing' ? 'border-highlight text-highlight' : 'border-on-practice-muted text-transparent')}>
              {i < hints || state !== 'typing' ? u : '　'}
            </span>
          ))}
        </span>
      </div>
      <input
        ref={input}
        value={value}
        lang={mode === 'reading' ? 'ja' : 'vi'}
        readOnly={state !== 'typing'}
        aria-label={t(mode === 'reading' ? 'cram.placeReading' : 'cram.placeHanviet')}
        placeholder={t(mode === 'reading' ? 'cram.placeReading' : 'cram.placeHanviet')}
        autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
        onCompositionStart={() => { composing.current = true; }}
        onCompositionEnd={(e) => { composing.current = false; setValue(e.currentTarget.value); }}
        onChange={(e) => {
          const raw = e.target.value;
          setValue(mode === 'reading' && !composing.current ? toKana(raw.toLowerCase(), { IMEMode: true }) : raw);
        }}
        className={cn(practiceInput, mode === 'reading' && 'font-jp', state === 'right' && 'border-success', state === 'wrong' && 'border-danger')}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => { setHints((h) => Math.min(h + 1, maxHint)); input.current?.focus(); }} disabled={state !== 'typing' || hints >= maxHint}>
            {t('cram.hint', { n: hints, max: maxHint })}
          </Button>
          <button type="button" onClick={() => check(true)} disabled={state !== 'typing'} className="text-sm text-on-practice-muted underline-offset-2 hover:underline disabled:opacity-40">{t('c.skip')}</button>
        </div>
        <div className="flex items-center gap-3">
          <span role="status" className={cn('text-sm font-semibold', state === 'right' ? 'text-highlight' : 'text-on-practice')}>
            {state === 'right' && t('c.correct')}
            {state === 'wrong' && `${t('c.answer')}: ${answer}`}
          </span>
          {state === 'typing'
            ? <Button variant="cta" onClick={() => check()} disabled={!value.trim()}>{t('c.check')} (Enter)</Button>
            : <Button variant="cta" onClick={next} autoFocus>{t('c.next')} (Enter)</Button>}
        </div>
      </div>
      <PracticeBar value={total - queue.length} total={total} />
      <p className="text-center text-xs text-on-practice-muted">{t('cram.note')}</p>
    </div>
  );
}
