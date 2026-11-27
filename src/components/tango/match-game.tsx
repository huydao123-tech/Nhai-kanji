'use client';

import { useCallback, useEffect, useState } from 'react';
import { PracticeBar, practiceBox } from '@/components/practice/parts';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { finishPractice, shuffle } from '@/lib/practice';
import { speak } from '@/lib/speak';
import type { QuizWord } from './quiz';

const PAIRS = 6;
type Tile = { id: string; side: 'jp' | 'vi'; text: string };
type Round = { tiles: Tile[]; total: number };

function makeRounds(words: QuizWord[]): Round[] {
  // Bỏ từ trùng mặt chữ hoặc trùng nghĩa để mỗi ô chỉ có một cặp đúng.
  const seen = new Set<string>();
  const list = shuffle(words).filter((w) => { const k = [w.headword, w.meaning]; if (k.some((x) => seen.has(x))) return false; k.forEach((x) => seen.add(x)); return true; });
  const rounds: Round[] = [];
  for (let i = 0; i < list.length; i += PAIRS) {
    const part = list.slice(i, i + PAIRS);
    rounds.push({ total: part.length, tiles: shuffle(part.flatMap<Tile>((w) => [{ id: w.id, side: 'jp', text: w.headword }, { id: w.id, side: 'vi', text: w.meaning }])) });
  }
  return rounds;
}

/** Trò chơi ghép cặp từ – nghĩa theo từng lượt 6 cặp, tính giờ và số lần sai. */
export function MatchGame({ words }: { words: QuizWord[] }) {
  const t = useT();
  const [rounds, setRounds] = useState<Round[] | null>(null);
  const [r, setR] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [bad, setBad] = useState<[number, number] | null>(null);
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [misses, setMisses] = useState<Set<string>>(new Set());
  const [count, setCount] = useState(0);
  const [began, setBegan] = useState(0);
  const [sec, setSec] = useState(0);

  const start = useCallback(() => {
    setRounds(makeRounds(words)); setR(0); setPicked(null); setBad(null); setSolved(new Set()); setMisses(new Set()); setCount(0); setBegan(Date.now()); setSec(0);
  }, [words]);
  useEffect(() => { start(); }, [start]); // trộn sau khi mount để không lệch hydrate

  const round = rounds?.[r];
  const total = rounds?.reduce((n, x) => n + x.total, 0) ?? 0;
  const over = Boolean(rounds && r >= rounds.length);
  useEffect(() => {
    if (!began || over) return;
    const i = setInterval(() => setSec(Math.floor((Date.now() - began) / 1000)), 500);
    return () => clearInterval(i);
  }, [began, over]);
  useEffect(() => { if (over && total) finishPractice(total - misses.size); }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (i: number) => {
    if (!round || bad) return;
    const tile = round.tiles[i];
    if (solved.has(tile.id)) return;
    if (tile.side === 'jp') { const w = words.find((x) => x.id === tile.id); if (w) speak(w.reading); }
    if (picked === null || picked === i) { setPicked(picked === i ? null : i); return; }
    const other = round.tiles[picked];
    if (other.side === tile.side) { setPicked(i); return; }
    if (other.id === tile.id) {
      const next = new Set(solved).add(tile.id);
      setSolved(next); setPicked(null);
      if (next.size >= round.total) setTimeout(() => { setR((x) => x + 1); setSolved(new Set()); }, 500);
    } else {
      setCount((c) => c + 1);
      setMisses((m) => new Set(m).add(other.side === 'jp' ? other.id : tile.id));
      setBad([picked, i]); setPicked(null);
      setTimeout(() => setBad(null), 600);
    }
  };
  const clock = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

  if (!rounds) return <div className="h-96 animate-pulse rounded-xl bg-practice" aria-busy="true" />;
  if (over || !round) {
    return (
      <div className={cn(practiceBox, 'items-center py-10 text-center')}>
        <h2 className="text-xl">Xong {total} cặp trong {clock}</h2>
        <p className="text-on-practice-muted">Ghép sai {count} lần · đúng ngay {total - misses.size}/{total} từ</p>
        <Button variant="cta" onClick={start}>{t('c.restart')}</Button>
      </div>
    );
  }
  const doneBefore = rounds.slice(0, r).reduce((n, x) => n + x.total, 0);
  return (
    <div className={practiceBox}>
      <div className="flex items-center justify-between text-sm text-on-practice-muted"><span>Ghép từ với nghĩa · lượt {r + 1}/{rounds.length}</span><span>{clock} · sai {count}</span></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {round.tiles.map((x, i) => {
          const gone = solved.has(x.id), wrong = bad?.includes(i);
          return (
            <button key={`${x.id}${x.side}`} type="button" onClick={() => pick(i)} disabled={gone} aria-pressed={picked === i}
              className={cn('flex min-h-20 items-center justify-center rounded-lg border-2 p-2 text-center transition-colors', x.side === 'jp' ? 'font-jp text-2xl' : 'text-sm',
                gone ? 'border-success bg-success/40 opacity-40' : wrong ? 'border-danger bg-danger' : picked === i ? 'border-highlight bg-practice-raised' : 'border-practice-raised bg-practice-bar hover:border-on-practice-muted')}>
              <span lang={x.side === 'jp' ? 'ja' : undefined} className="line-clamp-3">{x.text}</span>
            </button>
          );
        })}
      </div>
      <PracticeBar value={doneBefore + solved.size} total={total} />
    </div>
  );
}
