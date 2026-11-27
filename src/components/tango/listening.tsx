'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { PracticeBar, PracticeResult, PracticeTabs, isTyping, practiceBox, practiceInput } from '@/components/practice/parts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useT } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { sameSentence } from '@/lib/ja-answer';
import { finishPractice, seeded } from '@/lib/practice';
import type { ListenItem } from '@/lib/sentences';
import { speak, stopSpeaking, useJapaneseVoice } from '@/lib/speak';
import { Furigana } from './furigana';

type Mode = 'arrange' | 'type';
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

/** Nghe câu (giọng của trình duyệt) rồi sắp xếp các cụm hoặc gõ lại. */
export function Listening({ items }: { items: ListenItem[] }) {
  const t = useT();
  const voice = useJapaneseVoice();
  const [mode, setMode] = useState<Mode>('arrange');
  const [list, setList] = useState(items);
  const [i, setI] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [picked, setPicked] = useState<number[]>([]);
  const [value, setValue] = useState('');
  const [checked, setChecked] = useState<null | boolean>(null);
  const [wrong, setWrong] = useState<ListenItem[]>([]);
  const composing = useRef(false);

  const it = list[i];
  const order = useMemo(() => {
    if (!it) return [];
    const o = seeded(it.tokens.map((_, k) => k), it.id);
    return o.every((v, k) => v === k) ? [...o.slice(1), o[0]] : o; // không để đúng sẵn
  }, [it]);

  const start = useCallback((m: Mode, l: ListenItem[]) => { setMode(m); setList(l); setI(0); setPicked([]); setValue(''); setChecked(null); setWrong([]); }, []);
  useEffect(() => stopSpeaking, [i]);

  const ready = it && (mode === 'arrange' ? picked.length === it.tokens.length : value.trim() !== '');
  const finish = useCallback((ok: boolean) => {
    if (!it || checked !== null) return;
    setChecked(ok);
    if (!ok) setWrong((w) => [...w, it]);
  }, [it, checked]);
  const check = useCallback(() => {
    if (!it || !ready) return;
    // So chuỗi ghép lại: hai cụm giống nhau đổi chỗ vẫn đúng.
    finish(mode === 'arrange' ? picked.map((k) => it.tokens[k]).join('') === it.jp : sameSentence(value, it.jp, it.kana));
  }, [it, ready, mode, picked, value, finish]);
  const next = useCallback(() => {
    if (checked === null) return;
    setPicked([]); setValue(''); setChecked(null); setI(i + 1);
    if (i + 1 >= list.length) finishPractice(list.length - wrong.length);
  }, [checked, i, list.length, wrong.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!it) return;
      if (e.key === 'Enter' && !e.isComposing && !composing.current) {
        if (e.target instanceof HTMLButtonElement) return;
        e.preventDefault();
        if (checked === null) check(); else next();
        return;
      }
      if (isTyping(e)) return;
      if (e.key === ' ' || e.key.toLowerCase() === 'r') { e.preventDefault(); speak(it.jp, speed); return; }
      if (mode !== 'arrange' || checked !== null) return;
      if (e.key === 'Backspace') { e.preventDefault(); setPicked((p) => p.slice(0, -1)); return; }
      const k = order[Number(e.key) - 1];
      if (k !== undefined && !picked.includes(k)) setPicked((p) => [...p, k]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [it, checked, check, next, mode, order, picked, speed]);

  if (!items.length) return <Card><p className="text-sm text-text-muted">{t('sent.none')}</p></Card>;
  const tabs = <PracticeTabs<Mode> label={t('mode.listen')} value={mode} onChange={(m) => start(m, items)} tabs={[{ id: 'arrange', label: t('listen.arrange') }, { id: 'type', label: t('listen.type') }]} />;
  if (!it) {
    return (
      <PracticeResult score={list.length - wrong.length} total={list.length} onRestart={() => start(mode, items)} onRetry={() => start(mode, wrong)}
        wrong={wrong.map((x) => ({ key: x.id, left: x.jp, right: x.translation }))}>
        {tabs}
      </PracticeResult>
    );
  }

  return (
    <div className={practiceBox}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {tabs}
        <span className="text-sm text-on-practice-muted">{i + 1}/{list.length}</span>
      </div>
      {voice === false && <p role="alert" className="rounded-md bg-warning-bg p-2 text-sm text-warning-text">{t('listen.noVoice')}</p>}
      <div className="flex flex-col items-center gap-3 rounded-lg bg-practice-raised p-5">
        <p className="text-sm text-on-practice-muted">{t('listen.title')}</p>
        <button type="button" onClick={() => speak(it.jp, speed)} className="grid size-16 place-items-center rounded-full bg-cta text-on-cta hover:bg-cta-hover" aria-label={t('listen.play')}>
          <Volume2 className="size-7" aria-hidden />
        </button>
        <div className="flex flex-wrap justify-center gap-1" role="group" aria-label={t('listen.speed')}>
          {SPEEDS.map((s) => (
            <button key={s} type="button" aria-pressed={speed === s} onClick={() => { setSpeed(s); speak(it.jp, s); }}
              className={cn('rounded-md px-2 py-1 text-xs', speed === s ? 'bg-highlight font-bold text-on-highlight' : 'bg-practice-bar text-on-practice-muted hover:text-on-practice')}>
              {s}x
            </button>
          ))}
        </div>
        {checked !== null && (
          <div className="flex flex-col items-center gap-1 text-center">
            <Furigana text={it.furigana || it.jp} className="font-jp text-xl leading-loose" />
            <p className="text-sm text-on-practice-muted">{it.translation}</p>
          </div>
        )}
      </div>

      {mode === 'arrange' ? (
        <>
          <div className={cn('flex min-h-14 flex-wrap items-center gap-1.5 rounded-lg border-2 border-dashed p-2', checked === null ? 'border-on-practice-muted' : checked ? 'border-success' : 'border-danger')}>
            {!picked.length && <span className="text-sm text-on-practice-muted">{t('listen.empty')}</span>}
            {picked.map((k, pos) => (
              <button key={k} type="button" lang="ja" disabled={checked !== null} onClick={() => setPicked((p) => p.filter((_, x) => x !== pos))} className="rounded-md bg-highlight px-2 py-1 font-jp text-lg text-on-highlight">{it.tokens[k]}</button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {order.map((k, n) => (
              <button key={k} type="button" lang="ja" disabled={checked !== null || picked.includes(k)} onClick={() => setPicked((p) => [...p, k])}
                className="flex items-center gap-1.5 rounded-md bg-practice-bar px-2 py-1.5 font-jp text-lg disabled:opacity-30">
                <span className="text-xs text-on-practice-muted">{n + 1}</span>{it.tokens[k]}
              </button>
            ))}
          </div>
        </>
      ) : (
        <input value={value} lang="ja" readOnly={checked !== null} onChange={(e) => setValue(e.target.value)} placeholder={t('listen.place')} aria-label={t('listen.place')}
          onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { setTimeout(() => { composing.current = false; }, 0); }}
          autoComplete="off" autoCapitalize="off" spellCheck={false} className={cn(practiceInput, 'font-jp', checked === true && 'border-success', checked === false && 'border-danger')} />
      )}

      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => finish(false)} disabled={checked !== null} className="text-sm text-on-practice-muted underline-offset-2 hover:underline disabled:opacity-40">{t('c.skip')}</button>
        <div className="flex items-center gap-3">
          <span role="status" className="text-sm font-semibold">{checked !== null && t(checked ? 'c.correct' : 'c.wrong')}</span>
          {checked === null ? <Button variant="cta" onClick={check} disabled={!ready}>{t('c.check')} (Enter)</Button> : <Button variant="cta" onClick={next}>{t('c.next')} (Enter)</Button>}
        </div>
      </div>
      <PracticeBar value={i} total={list.length} />
    </div>
  );
}
