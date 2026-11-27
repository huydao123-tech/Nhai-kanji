'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toKana } from 'wanakana';
import { PracticeBar, PracticeResult, practiceBox, practiceInput } from '@/components/practice/parts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { inputClass } from '@/components/ui/field';
import { useT } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { ADVANCED, FORMS, RULES, VERBS, conjugate, parseVerb, type FormId, type Verb } from '@/lib/conjugate';
import { hira } from '@/lib/ja-answer';
import { finishPractice, shuffle } from '@/lib/practice';

type Tab = 'basic' | 'advanced' | 'custom';
type FormInfo = { id: FormId; label: string; jp: string; use: string };
const COUNT = 10;
const TABS: { id: Tab; label: string }[] = [{ id: 'basic', label: 'Cơ bản' }, { id: 'advanced', label: 'Nâng cao' }, { id: 'custom', label: 'Tự nhập' }];
const masuOf = (v: Verb) => conjugate(v, 'masu')!;

function Drill({ verbs, form, onExit }: { verbs: Verb[]; form: FormInfo; onExit: () => void }) {
  const t = useT();
  const [list, setList] = useState<Verb[] | null>(null);
  const [i, setI] = useState(0);
  const [value, setValue] = useState('');
  const [ok, setOk] = useState<boolean | null>(null);
  const [wrong, setWrong] = useState<Verb[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const composing = useRef(false);

  const start = useCallback((l: Verb[]) => { setList(shuffle(l).slice(0, COUNT)); setI(0); setValue(''); setOk(null); setWrong([]); }, []);
  useEffect(() => { start(verbs); }, [start, verbs]);

  const v = list?.[i];
  const ans = v && conjugate(v, form.id);
  useEffect(() => { if (v && ok === null) input.current?.focus({ preventScroll: true }); }, [v, ok]);

  const check = useCallback((skip = false) => {
    if (!v || !ans || ok !== null || (!skip && !value.trim())) return;
    const typed = hira(toKana(value));
    const right = !skip && [...ans.word, ...ans.reading].some((a) => hira(a) === typed);
    setOk(right);
    if (!right) setWrong((w) => [...w, v]);
  }, [v, ans, ok, value]);
  const next = useCallback(() => {
    if (ok === null || !list) return;
    setValue(''); setOk(null); setI(i + 1);
    if (i + 1 >= list.length) finishPractice(list.length - wrong.length);
  }, [ok, list, i, wrong.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.isComposing || composing.current || e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      if (ok === null) check(); else next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ok, check, next]);

  if (!list) return <div className="h-72 animate-pulse rounded-xl bg-practice" aria-busy="true" />;
  if (!v || !ans) {
    return (
      <PracticeResult score={list.length - wrong.length} total={list.length} onRestart={() => start(verbs)} onRetry={() => start(wrong)}
        wrong={wrong.map((w) => ({ key: w.word, left: w.word, right: conjugate(w, form.id)!.word.join(' / ') }))}>
        <button type="button" onClick={onExit} className="text-sm text-on-practice-muted underline">Chọn thể khác</button>
      </PracticeResult>
    );
  }
  const masu = masuOf(v);
  return (
    <div className={practiceBox}>
      <div className="flex items-center justify-between gap-2 text-sm text-on-practice-muted">
        <button type="button" onClick={onExit} className="underline-offset-2 hover:underline">‹ Chọn thể khác</button>
        <span>{i + 1}/{list.length}</span>
      </div>
      <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg bg-practice-raised p-6 text-center">
        <span lang="ja" className="font-jp text-4xl">{masu.word[0]}</span>
        {masu.word[0] !== masu.reading[0] && <span lang="ja" className="font-jp text-on-practice-muted">{masu.reading[0]}</span>}
        <span className="text-sm text-on-practice-muted">{v.vi && `${v.vi} · `}nhóm {v.group}</span>
        <span className="mt-2 rounded-md bg-highlight px-2 py-1 text-sm font-bold text-on-highlight">{form.label} <span lang="ja" className="font-jp">({form.jp})</span></span>
      </div>
      <input ref={input} value={value} lang="ja" readOnly={ok !== null} placeholder="Gõ romaji hoặc tiếng Nhật" aria-label={`Thể ${form.label} của ${masu.word[0]}`}
        autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
        onCompositionStart={() => { composing.current = true; }}
        onCompositionEnd={(e) => { composing.current = false; setValue(e.currentTarget.value); }}
        onChange={(e) => setValue(composing.current ? e.target.value : toKana(e.target.value.toLowerCase(), { IMEMode: true }))}
        className={cn(practiceInput, 'font-jp', ok === true && 'border-success', ok === false && 'border-danger')} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => check(true)} disabled={ok !== null} className="text-sm text-on-practice-muted underline-offset-2 hover:underline disabled:opacity-40">{t('c.skip')}</button>
        <div className="flex flex-wrap items-center gap-3">
          <span role="status" className="text-sm font-semibold">
            {ok !== null && <>{t(ok ? 'c.correct' : 'c.wrong')}: <span lang="ja" className="font-jp">{ans.word.join(' / ')}{ans.word[0] !== ans.reading[0] && `（${ans.reading[0]}）`}</span></>}
          </span>
          {ok === null ? <Button variant="cta" onClick={() => check()} disabled={!value.trim()}>{t('c.check')} (Enter)</Button> : <Button variant="cta" autoFocus onClick={next}>{t('c.next')} (Enter)</Button>}
        </div>
      </div>
      <PracticeBar value={i} total={list.length} />
    </div>
  );
}

export function Conjugation() {
  const t = useT();
  const [tab, setTab] = useState<Tab>('basic');
  const [form, setForm] = useState<FormInfo>(FORMS[1]);
  const [running, setRunning] = useState<Verb[] | null>(null);
  const [raw, setRaw] = useState('');

  const parsed = useMemo(() => {
    const seen = new Set<string>();
    return raw.split(/[\n,、;]+/).map((s) => s.trim()).filter(Boolean).slice(0, 100).map((s) => {
      const p = parseVerb(s);
      const known = p && VERBS.find((v) => v.word === p.word || v.reading === p.word);
      const verb: Verb | null = known ? (known.word === p!.word ? known : { ...known, word: p!.word, reading: p!.word }) : p ? { word: p.word, reading: p.word, group: p.group, vi: '' } : null;
      // Chữ Hán lạ của 来る ghép không có cách đọc: vẫn chia theo mặt chữ.
      const valid = verb && conjugate(verb, 'te') && !seen.has(verb.word);
      if (valid) seen.add(verb.word);
      return { input: s, verb: valid ? verb : null };
    });
  }, [raw]);
  const custom = useMemo(() => parsed.flatMap((p) => (p.verb ? [p.verb] : [])), [parsed]);

  // "Từ điển" là chính dạng gốc; đề bài đưa dạng ます nên vẫn luyện được.
  const forms: readonly FormInfo[] = tab === 'basic' ? FORMS : tab === 'advanced' ? ADVANCED : [...FORMS, ...ADVANCED];
  const rule = RULES[form.id as keyof typeof RULES] as (typeof RULES)[keyof typeof RULES] | undefined;
  const examples = (['書く', '食べる', '来る'] as const).map((w) => VERBS.find((v) => v.word === w)!);

  if (running) return <div className="mx-auto w-full max-w-2xl"><Drill verbs={running} form={form} onExit={() => setRunning(null)} /></div>;
  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <div>
          <h1 className="text-xl">{t('bunpo.conjugation')}</h1>
          <p className="text-sm text-text-muted">Đề bài cho dạng ます, bạn gõ dạng được yêu cầu bằng romaji hoặc tiếng Nhật.</p>
        </div>
        <div role="tablist" className="flex gap-1 self-start rounded-lg border border-border p-1">
          {TABS.map((x) => (
            <button key={x.id} role="tab" type="button" aria-selected={tab === x.id} onClick={() => { setTab(x.id); setForm(x.id === 'advanced' ? ADVANCED[0] : FORMS[1]); }}
              className={cn('rounded-md px-3 py-1.5 text-sm', tab === x.id ? 'bg-accent font-semibold text-on-accent' : 'hover:bg-surface-muted')}>{x.label}</button>
          ))}
        </div>
        {tab === 'custom' && (
          <div className="flex flex-col gap-2">
            <label htmlFor="verbs" className="text-sm font-semibold">Động từ (mỗi dòng một từ, thể ます hoặc từ điển)</label>
            <textarea id="verbs" lang="ja" rows={4} value={raw} onChange={(e) => setRaw(e.target.value)} placeholder={'食べます\n書きます\n勉強します'} className={inputClass('font-jp text-base')} />
            {parsed.length > 0 && (
              <ul className="flex flex-wrap gap-1.5 text-sm">
                {parsed.map((p, i) => (
                  <li key={i} className={cn('rounded-md border px-2 py-0.5', p.verb ? 'border-border' : 'border-danger text-danger line-through')} title={p.verb ? undefined : 'Không nhận ra hoặc trùng'}>
                    <span lang="ja" className="font-jp">{p.verb ? p.verb.word : p.input}</span>{p.verb && <span className="text-text-subtle"> · nhóm {p.verb.group}</span>}
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-text-subtle">Nhóm được đoán theo quy tắc; kiểm tra lại nếu động từ ít gặp.</p>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {forms.map((f) => (
            <button key={f.id} type="button" aria-pressed={form.id === f.id} onClick={() => setForm(f)}
              className={cn('flex flex-col items-start rounded-lg border px-3 py-2 text-left', form.id === f.id ? 'border-accent bg-accent-soft' : 'border-border hover:bg-surface-muted')}>
              <span className="text-sm font-semibold">{f.label}</span>
              <span lang="ja" className="font-jp text-xs text-text-muted">{f.jp}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card variant="practice" className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-lg font-bold">Luyện: {form.label}</div>
          <div className="text-sm text-on-practice-muted">{form.use} · {tab === 'custom' ? Math.min(COUNT, custom.length) : COUNT} câu mỗi lượt</div>
        </div>
        <Button variant="cta" size="lg" disabled={tab === 'custom' && !custom.length} onClick={() => setRunning(tab === 'custom' ? custom : VERBS)}>{t('c.start')}</Button>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg">Cách chia: {form.label}</h2>
        {rule && (
          <dl className="grid gap-2 text-sm sm:grid-cols-[6rem_1fr]">
            {rule.map((r, i) => <div key={i} className="contents"><dt className="font-semibold">Nhóm {i + 1}</dt><dd lang="ja" className="font-jp">{r}</dd></div>)}
          </dl>
        )}
        <ul className="flex flex-wrap gap-3 text-sm">
          {examples.map((v) => {
            const a = conjugate(v, form.id)!;
            return <li key={v.word} lang="ja" className="rounded-md bg-surface-muted px-3 py-2 font-jp text-base">{v.word} → <strong>{a.word[0]}</strong>{a.word[0] !== a.reading[0] && <span className="text-text-muted">（{a.reading[0]}）</span>}</li>;
          })}
        </ul>
      </Card>
    </div>
  );
}
