'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeftRight, Check, ChevronLeft, ChevronRight, Maximize2, Minimize2, Pause, Play, RefreshCw, RotateCcw, Settings, Shuffle, Star, Volume2, X } from 'lucide-react';
import { markLessonLearned } from '@/app/actions/marks';
import { addKanjiCharsToSrs, addKanjiToSrs, addWordsToSrs, removeWordFromSrs, srsKeys } from '@/app/actions/srs';
import { PitchReading } from '@/components/pitch-reading';
import { useCloseOutside } from '@/components/shell/display-menu';
import { Furigana } from '@/components/tango/furigana';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { finishPractice, shuffle } from '@/lib/practice';
import { speak, stopSpeaking } from '@/lib/speak';

/** key: chữ kanji (srs="kanji") hoặc id từ (srs="word"); srs="none" thì không có nút thêm vào ôn tập. */
export type FlashCard = {
  key: string; jp: string; reading: string; hanViet: string; meaning: string;
  pitch?: number[]; example?: { jp: string; furigana: string; translation: string };
};

const PASS = 0.8;
const DELAYS = [2, 3, 5, 8];

/** Flashcard: lật thẻ, đánh dấu biết / chưa biết, tự chạy, xem theo từ hoặc câu ví dụ. Trạng thái chỉ trong phiên. */
export function FlashcardDeck({ cards, loginHref, srs, lessonId }: { cards: FlashCard[]; loginHref: string; srs: 'kanji' | 'word' | 'none'; lessonId?: string }) {
  const path = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const gear = useRef<HTMLDetailsElement>(null);
  const [deck, setDeck] = useState(cards);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [jpFirst, setJpFirst] = useState(true);
  const [byExample, setByExample] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [delay, setDelay] = useState(3);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [full, setFull] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [unknown, setUnknown] = useState<Set<string>>(new Set());
  const [starred, setStarred] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<React.ReactNode>(null);
  const [saving, start] = useTransition();
  useCloseOutside(gear);

  const hasExamples = cards.some((c) => c.example);
  const list = useMemo(() => (byExample ? deck.filter((c) => c.example) : deck), [deck, byExample]);
  const done = pos >= list.length;
  const card = list[Math.min(pos, list.length - 1)] as FlashCard | undefined;
  const spoken = !card ? '' : byExample && card.example ? card.example.jp : srs === 'kanji' ? card.jp : card.reading || card.jp;

  // Thẻ nào đã có trong ôn tập (sao vàng).
  useEffect(() => {
    if (srs === 'none') return;
    let live = true;
    const keys = cards.map((c) => c.key).slice(0, 200);
    srsKeys(srs, keys).then((r) => { if (live) setStarred(new Set(r.keys)); }).catch(() => {});
    return () => { live = false; };
  }, [cards, srs]);

  const restart = useCallback((next: FlashCard[]) => {
    setDeck(next); setPos(0); setFlipped(false); setKnown(new Set()); setUnknown(new Set()); setMsg(null); setPlaying(false);
  }, []);
  const go = useCallback((to: number) => { setFlipped(false); setMsg(null); setPos(Math.max(0, Math.min(to, list.length))); }, [list.length]);

  const mark = useCallback((ok: boolean) => {
    if (done || !card) return;
    const add = (s: Set<string>) => new Set(s).add(card.key);
    const del = (s: Set<string>) => { const n = new Set(s); n.delete(card.key); return n; };
    if (ok) { setKnown(add); setUnknown(del); } else { setUnknown(add); setKnown(del); }
    go(pos + 1);
    if (pos + 1 >= list.length) finishPractice(new Set([...known, ...(ok ? [card.key] : [])]).size - (!ok && known.has(card.key) ? 1 : 0));
  }, [card, done, pos, list.length, known, go]);

  // Thuộc ≥ 80% cả bài ở lượt đầy đủ thì tính là đã học bài.
  useEffect(() => {
    if (done && lessonId && !byExample && deck.length === cards.length && known.size >= PASS * cards.length) void markLessonLearned(lessonId);
  }, [done, lessonId, byExample, deck.length, cards.length, known.size]);

  const toggleStar = useCallback(() => {
    if (!card || srs === 'none' || saving) return;
    const key = card.key, on = starred.has(key);
    start(async () => {
      if (on && srs === 'kanji') { setMsg('Bỏ chữ khỏi ôn tập ở trang chi tiết kanji.'); return; }
      const r = await (srs === 'kanji' ? addKanjiCharsToSrs([key]) : on ? removeWordFromSrs(key) : addWordsToSrs([key])).catch(() => ({ ok: false as const, error: 'invalid' as const }));
      if (r.ok) {
        setStarred((s) => { const n = new Set(s); if (on) n.delete(key); else n.add(key); return n; });
        setMsg(on ? 'Đã bỏ khỏi ôn tập.' : 'Đã thêm vào ôn tập.');
      } else setMsg(r.error === 'login' ? <><Link href={loginHref || `/login?callbackUrl=${encodeURIComponent(path)}`} className="underline">Đăng nhập</Link> để lưu vào ôn tập.</> : 'Không lưu được, thử lại.');
    });
  }, [card, srs, saving, starred, loginHref, path]);

  // Tự đọc khi sang thẻ mới (mặt tiếng Nhật đang hiện) hoặc khi lật ra mặt tiếng Nhật.
  const jpShown = jpFirst === !flipped;
  useEffect(() => {
    if (autoSpeak && !done && jpShown && spoken) speak(spoken);
  }, [autoSpeak, done, jpShown, spoken, pos]);
  useEffect(() => stopSpeaking, []);

  // Tự chạy: lật thẻ, rồi sang thẻ kế.
  useEffect(() => {
    if (!playing) return;
    if (done) { setPlaying(false); return; }
    const t = setTimeout(() => { if (!flipped) setFlipped(true); else go(pos + 1); }, delay * 1000);
    return () => clearTimeout(t);
  }, [playing, done, flipped, pos, delay, go]);

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === root.current);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const toggleFull = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void root.current?.requestFullscreen?.().catch(() => {}); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      if (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable],summary')) return;
      const k = e.key.toLowerCase();
      if (k === ' ') { e.preventDefault(); if (!done) setFlipped((f) => !f); }
      else if (k === 'z') mark(true);
      else if (k === 'x') mark(false);
      else if (k === 'c') toggleStar();
      else if (k === 'r') { if (spoken) speak(spoken); }
      else if (e.key === 'ArrowRight') { if (!done) go(pos + 1); }
      else if (e.key === 'ArrowLeft') go(pos - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mark, toggleStar, go, done, pos, spoken]);

  const unknownCards = useMemo(() => deck.filter((c) => unknown.has(c.key)), [deck, unknown]);
  const addUnknown = () => start(async () => {
    const keys = unknownCards.map((c) => c.key);
    let added = 0;
    for (let i = 0; i < keys.length; i += 100) {
      const r = await (srs === 'kanji' ? addKanjiCharsToSrs : addWordsToSrs)(keys.slice(i, i + 100)).catch(() => ({ ok: false as const, error: 'invalid' as const }));
      if (!r.ok) { setMsg(r.error === 'login' ? <><Link href={loginHref} className="underline">Đăng nhập</Link> để lưu vào ôn tập.</> : 'Không lưu được, thử lại.'); return; }
      added += r.added;
    }
    setStarred((s) => new Set([...s, ...keys]));
    setMsg(added ? `Đã thêm ${added} thẻ vào ôn tập.` : 'Các thẻ này đã có trong ôn tập.');
  });

  if (!cards.length) return null;

  const jp = card && (byExample && card.example ? (
    <span className="max-w-3xl text-2xl leading-loose sm:text-3xl">{flipped ? <Furigana text={card.example.furigana || card.example.jp} className="font-jp" /> : <span lang="ja" className="font-jp">{card.example.jp}</span>}</span>
  ) : (
    <span lang="ja" className={cn('font-jp leading-tight [overflow-wrap:anywhere]', [...card.jp].length <= 1 ? 'text-8xl' : [...card.jp].length <= 8 ? 'text-5xl' : 'text-4xl')}>{card.jp}</span>
  ));
  const vi = card && (byExample && card.example ? <span className="max-w-3xl text-xl">{card.example.translation}</span> : (
    <span className="flex flex-col items-center gap-2">
      {card.hanViet && <span className="text-2xl font-bold uppercase">{card.hanViet}</span>}
      <span className="max-w-2xl text-lg">{card.meaning}</span>
    </span>
  ));
  const reading = card && card.reading && card.reading !== card.jp && !byExample && (
    srs === 'kanji' ? <span lang="ja" className="font-jp text-lg text-indigo-200">{card.reading}</span> : <PitchReading reading={card.reading} pitch={card.pitch} className="text-xl text-indigo-200" />
  );
  const tool = 'grid size-9 place-items-center rounded-md text-gray-100 hover:bg-white/10 disabled:opacity-40';
  const side = 'absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-[#424c67] text-white hover:brightness-125 disabled:bg-[#353f5c] disabled:text-gray-500';

  return (
    <div ref={root} className={cn('flex flex-col overflow-hidden bg-flash text-white', full ? 'h-full' : 'rounded-md border border-gray-200 dark:border-border')}>
      <div className="relative min-h-80 flex-1 sm:min-h-[406px]">
        {done ? (
          <div className="flex size-full min-h-80 flex-col items-center justify-center gap-4 p-6 text-center sm:min-h-[406px]">
            <h2 className="text-xl">Xong lượt này</h2>
            <p className="text-gray-300">Biết <strong className="text-white">{known.size}</strong> · Chưa biết <strong className="text-white">{unknown.size}</strong> / {list.length} thẻ</p>
            {unknownCards.length > 0 && <p lang="ja" className="max-h-28 overflow-y-auto font-jp text-xl tracking-wider">{unknownCards.map((c) => c.jp).join('　')}</p>}
            <div className="flex flex-wrap justify-center gap-2">
              {unknownCards.length > 0 && <Button variant="cta" onClick={() => restart(unknownCards)}><RotateCcw aria-hidden /> Ôn lại {unknownCards.length} thẻ chưa biết</Button>}
              {unknownCards.length > 0 && srs !== 'none' && <Button variant="outline" onClick={addUnknown} loading={saving}>Thêm thẻ chưa biết vào ôn tập</Button>}
              <Button variant={unknownCards.length ? 'ghost' : 'cta'} className={unknownCards.length ? 'text-white hover:bg-white/10' : undefined} onClick={() => restart(cards)}>Học lại từ đầu</Button>
            </div>
          </div>
        ) : (
          <>
            <button type="button" onClick={() => setFlipped((f) => !f)} aria-label={flipped ? 'Mặt trước' : 'Lật thẻ'} className="absolute inset-0 grid cursor-pointer place-items-center px-16 py-10 text-center">
              <span key={`${card!.key}-${flipped}-${byExample}`} className="flip-in flex flex-col items-center gap-3">
                {jpShown ? jp : vi}
                {flipped && reading}
                {flipped && byExample && <span className="text-sm text-gray-300"><span lang="ja" className="font-jp">{card!.jp}</span> · {card!.meaning}</span>}
                <span className="h-10" />
              </span>
            </button>
            <button type="button" onClick={() => speak(spoken)} aria-label="Nghe" className="absolute inset-x-0 bottom-14 mx-auto grid size-10 place-items-center rounded-full text-gray-400 hover:text-white"><Volume2 className="size-6" aria-hidden /></button>
            <button type="button" onClick={() => go(pos - 1)} disabled={pos === 0} aria-label="Thẻ trước" className={cn(side, 'left-2')}><ChevronLeft className="size-5" aria-hidden /></button>
            <button type="button" onClick={() => go(pos + 1)} aria-label="Thẻ sau" className={cn(side, 'right-2')}><ChevronRight className="size-5" aria-hidden /></button>
          </>
        )}
        <div className="absolute top-4 right-4 z-10 flex items-center gap-1">
          {srs !== 'none' && !done && (
            <button type="button" onClick={toggleStar} disabled={saving} aria-pressed={starred.has(card!.key)} aria-label={starred.has(card!.key) ? 'Đã có trong ôn tập' : 'Thêm vào ôn tập'} title="Thêm vào ôn tập (C)" className="grid size-8 place-items-center rounded-md text-gray-400 hover:text-white">
              <Star className={cn('size-5', starred.has(card!.key) && 'fill-review text-review')} aria-hidden />
            </button>
          )}
          <details ref={gear} className="relative">
            <summary aria-label="Cài đặt flashcard" className="grid size-8 cursor-pointer list-none place-items-center rounded-md text-gray-400 hover:text-white [&::-webkit-details-marker]:hidden"><Settings className="size-4" aria-hidden /></summary>
            <div className="absolute right-0 mt-1 flex w-60 flex-col gap-3 rounded-lg border border-border bg-surface p-3 text-left text-sm text-text shadow-pop">
              <label className="flex items-center justify-between gap-2">Tự đọc tiếng Nhật <input type="checkbox" checked={autoSpeak} onChange={(e) => setAutoSpeak(e.target.checked)} /></label>
              <label className="flex items-center justify-between gap-2">Tự chạy mỗi mặt
                <select value={delay} onChange={(e) => setDelay(Number(e.target.value))} className="rounded-md border border-border-input bg-surface px-2 py-1">{DELAYS.map((d) => <option key={d} value={d}>{d} giây</option>)}</select>
              </label>
            </div>
          </details>
        </div>
        {msg && <p role="status" className="absolute inset-x-0 bottom-2 text-center text-sm text-gray-200">{msg}</p>}
      </div>

      <p className="hidden h-9 items-center justify-center gap-2 bg-flash-hint text-sm text-gray-400 sm:flex">
        Phím tắt:
        {([['Space', 'lật'], ['Z', 'biết'], ['X', 'chưa biết'], ...(srs === 'none' ? [] : [['C', 'thêm deck']]), ['R', 'nghe audio']] as [string, string][]).map(([k, label]) => (
          <span key={k} className="flex items-center gap-2"><kbd className="rounded bg-[#4a5565] px-1.5 font-mono text-xs leading-5">{k}</kbd>{label}</span>
        ))}
      </p>

      <div className="grid grid-cols-2 items-center gap-y-2 bg-flash-bar px-4 py-3 sm:flex sm:h-[72px] sm:justify-between sm:py-0">
        <div className="flex">
          {hasExamples && (
            <div role="group" aria-label="Nội dung thẻ" className="flex rounded-lg border border-[#2f3348] bg-[#30354a] p-px">
              {([[false, 'Từ đơn'], [true, 'Ví dụ']] as const).map(([v, label]) => (
                <button key={label} type="button" aria-pressed={byExample === v} onClick={() => { setByExample(v); setPos(0); setFlipped(false); }}
                  className={cn('h-7 rounded-md px-3 text-sm', byExample === v ? 'bg-[#155dfc] text-white' : 'text-gray-400 hover:text-white')}>{label}</button>
              ))}
            </div>
          )}
        </div>
        <div className="col-span-2 row-start-1 flex items-center justify-center gap-6">
          <button type="button" onClick={() => mark(false)} disabled={done} aria-label="Chưa biết" className="grid size-12 place-items-center rounded-lg bg-[#472236] text-[#fb2c36] hover:brightness-125 disabled:opacity-40"><X className="size-5" aria-hidden /></button>
          <span aria-live="polite" className="min-w-16 text-center text-base whitespace-nowrap">{Math.min(pos + 1, list.length)} / {list.length}</span>
          <button type="button" onClick={() => mark(true)} disabled={done} aria-label="Biết" className="grid size-12 place-items-center rounded-lg bg-[#15413b] text-[#00c950] hover:brightness-125 disabled:opacity-40"><Check className="size-6" aria-hidden /></button>
        </div>
        <div className="flex justify-center">
          <button type="button" onClick={() => { setJpFirst((v) => !v); setFlipped(false); }} aria-pressed={!jpFirst} className="flex items-center gap-1 rounded-md px-2 py-1 text-sm hover:bg-white/10">
            <ArrowLeftRight className="size-3.5" aria-hidden /> {jpFirst ? 'JP→VI' : 'VI→JP'}
          </button>
        </div>
        <div className="col-span-2 flex justify-center gap-1 sm:gap-2">
          <button type="button" onClick={() => restart(cards)} aria-label="Học lại từ đầu" title="Học lại từ đầu" className={tool}><RefreshCw className="size-4.5" aria-hidden /></button>
          <button type="button" onClick={() => setPlaying((v) => !v)} disabled={done} aria-pressed={playing} aria-label={playing ? 'Dừng tự chạy' : 'Tự chạy'} title="Tự chạy" className={tool}>{playing ? <Pause className="size-4.5" aria-hidden /> : <Play className="size-4.5" aria-hidden />}</button>
          <button type="button" onClick={() => restart(shuffle(cards))} aria-label="Trộn thẻ" title="Trộn thẻ" className={tool}><Shuffle className="size-4.5" aria-hidden /></button>
          <button type="button" onClick={toggleFull} aria-label={full ? 'Thoát toàn màn hình' : 'Toàn màn hình'} title="Toàn màn hình" className={tool}>{full ? <Minimize2 className="size-4.5" aria-hidden /> : <Maximize2 className="size-4.5" aria-hidden />}</button>
        </div>
      </div>
      <div className="h-1 bg-flash-line" aria-hidden><div className="h-full bg-[#00c950] transition-[width]" style={{ width: `${list.length ? (pos / list.length) * 100 : 0}%` }} /></div>
    </div>
  );
}
