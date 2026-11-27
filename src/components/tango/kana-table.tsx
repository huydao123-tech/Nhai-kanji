'use client';

import { useCallback, useEffect, useState } from 'react';
import { toKatakana, toRomaji } from 'wanakana';
import { PracticeBar, PracticeResult, isTyping, practiceBox } from '@/components/practice/parts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useT } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { finishPractice, shuffle } from '@/lib/practice';
import { speak } from '@/lib/speak';

// Mỗi hàng 5 ô (âm ghép 3 ô); "." là ô trống.
const BASIC = ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'や.ゆ.よ', 'らりるれろ', 'わ...を', 'ん....'];
const VOICED = ['がぎぐげご', 'ざじずぜぞ', 'だぢづでど', 'ばびぶべぼ', 'ぱぴぷぺぽ'];
const COMBO = ['き', 'し', 'ち', 'に', 'ひ', 'み', 'り', 'ぎ', 'じ', 'び', 'ぴ'].map((c) => ['ゃ', 'ゅ', 'ょ'].map((y) => c + y));
const GROUPS = [
  { id: 'basic', label: 'Âm cơ bản', rows: BASIC.map((r) => [...r]), cols: 'grid-cols-5' },
  { id: 'voiced', label: 'Âm đục, bán đục', rows: VOICED.map((r) => [...r]), cols: 'grid-cols-5' },
  { id: 'combo', label: 'Âm ghép', rows: COMBO, cols: 'grid-cols-3' },
] as const;
const ROMAJI: Record<string, string> = { を: 'o', ぢ: 'ji', づ: 'zu' };
const romaji = (k: string) => ROMAJI[k] ?? toRomaji(k);

type Script = 'hira' | 'kata';
type Question = { kana: string; options: string[]; answer: string };

function KanaQuiz({ kana, script, onExit }: { kana: string[]; script: Script; onExit: () => void }) {
  const t = useT();
  const [qs, setQs] = useState<Question[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const start = useCallback((list: string[]) => {
    const all = [...new Set(kana.map(romaji))];
    setQs(shuffle(list).slice(0, 20).map((k) => ({ kana: k, answer: romaji(k), options: shuffle([romaji(k), ...shuffle(all.filter((r) => r !== romaji(k))).slice(0, 3)]) })));
    setI(0); setPicked(null); setWrong([]);
  }, [kana]);
  useEffect(() => { start(kana); }, [start, kana]);
  const q = qs?.[i];
  const choose = useCallback((o: string) => { if (!q || picked !== null) return; setPicked(o); if (o !== q.answer) setWrong((w) => [...w, q.kana]); speak(q.kana); }, [q, picked]);
  const next = useCallback(() => {
    if (picked === null || !qs) return;
    setPicked(null); setI(i + 1);
    if (i + 1 >= qs.length) finishPractice(qs.length - wrong.length);
  }, [picked, qs, i, wrong.length]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!q || isTyping(e)) return;
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) { e.preventDefault(); choose(q.options[n - 1]); }
      else if (e.key === 'Enter' && picked !== null && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, choose, next, picked]);
  const show = (k: string) => (script === 'kata' ? toKatakana(k) : k);
  if (!qs) return null;
  if (!q) {
    return <PracticeResult score={qs.length - wrong.length} total={qs.length} onRestart={() => start(kana)} onRetry={() => start(wrong)} wrong={wrong.map((k) => ({ key: k, left: show(k), right: romaji(k) }))}>
      <button type="button" onClick={onExit} className="text-sm text-on-practice-muted underline">{t('c.close')}</button>
    </PracticeResult>;
  }
  return (
    <div className={practiceBox}>
      <div className="flex justify-between text-sm text-on-practice-muted"><button type="button" onClick={onExit} className="underline">{t('c.close')}</button><span>{i + 1}/{qs.length}</span></div>
      <div lang="ja" className="grid min-h-36 place-items-center rounded-lg bg-practice-raised font-jp text-7xl">{show(q.kana)}</div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {q.options.map((o, k) => (
          <button key={o} type="button" disabled={picked !== null} onClick={() => choose(o)}
            className={cn('rounded-lg border-2 px-4 py-3 text-lg', picked !== null && o === q.answer ? 'border-success bg-success text-on-success' : picked === o ? 'border-danger bg-danger text-on-danger' : 'border-practice-raised bg-practice-bar')}>
            <span className="mr-2 text-xs opacity-70">{k + 1}</span>{o}
          </button>
        ))}
      </div>
      <Button variant="cta" className="self-end" onClick={next} disabled={picked === null}>{t('c.next')} (Enter)</Button>
      <PracticeBar value={i} total={qs.length} />
    </div>
  );
}

export function KanaTable() {
  const t = useT();
  const [script, setScript] = useState<Script>('hira');
  const [quiz, setQuiz] = useState<string[] | null>(null);
  const show = (k: string) => (script === 'kata' ? toKatakana(k) : k);
  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl">{t('tango.alphabet')}</h1>
          <p className="text-sm text-text-muted">Bấm vào chữ để nghe.</p>
        </div>
        <div className="flex gap-1 rounded-lg border border-border p-1">
          {(['hira', 'kata'] as const).map((s) => (
            <button key={s} type="button" aria-pressed={script === s} onClick={() => setScript(s)} className={cn('rounded-md px-3 py-1.5 text-sm', script === s ? 'bg-accent font-semibold text-on-accent' : 'hover:bg-surface-muted')}>{s === 'hira' ? 'Hiragana' : 'Katakana'}</button>
          ))}
        </div>
      </Card>
      {quiz ? <KanaQuiz kana={quiz} script={script} onExit={() => setQuiz(null)} /> : (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {GROUPS.map((g) => (
            <Card key={g.id} className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg">{g.label}</h2>
                <Button size="sm" variant="outline" onClick={() => setQuiz(g.rows.flat().filter((k) => k !== '.'))}>{t('mode.quiz')}</Button>
              </div>
              <div className={cn('grid gap-1.5', g.cols)}>
                {g.rows.flat().map((k, i) => k === '.' ? <span key={i} /> : (
                  <button key={i} type="button" onClick={() => speak(k)} className="flex flex-col items-center rounded-md border border-border py-2 hover:border-accent hover:bg-accent-soft">
                    <span lang="ja" className="font-jp text-2xl">{show(k)}</span>
                    <span className="text-xs text-text-muted">{romaji(k)}</span>
                  </button>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
