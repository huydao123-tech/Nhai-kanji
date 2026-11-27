'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Printer } from 'lucide-react';
import { Furigana } from '@/components/tango/furigana';
import { Button, buttonClass } from '@/components/ui/button';
import { Field, inputClass } from '@/components/ui/field';
import { PRINT_TEMPLATES } from '@/config/print-templates';
import { cn } from '@/lib/cn';
import type { KanjiInfo } from '@/lib/kanji-info';

export type PrintWord = { word: string; reading: string; meaning: string };

const STORE = 'nk_print';
const COLORS = [{ id: '#111827', label: 'Đen' }, { id: '#1d4ed8', label: 'Xanh' }, { id: '#b91c1c', label: 'Đỏ' }, { id: '#15803d', label: 'Lục' }];
const DEFAULT_TEXT = '私は毎朝六時に起きます。\nそれから、公園を散歩します。';

function chunk<T>(a: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n));
  return out;
}

/** Mỗi dòng một từ: "từ, cách đọc, nghĩa" (ngăn bằng tab, dấu phẩy, chấm phẩy hoặc |). Nghĩa được phép chứa dấu phẩy. */
export function parseWords(raw: string): PrintWord[] {
  return raw.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 300).map((l) => {
    const sep = ['\t', '|', '；', ';', '，', ','].find((s) => l.includes(s));
    const [word, reading = '', ...rest] = sep ? l.split(sep).map((x) => x.trim()) : [l];
    return { word, reading, meaning: rest.join(sep === '\t' ? ' ' : `${sep ?? ''} `) };
  });
}
const formatWords = (w: PrintWord[]) => w.map((x) => [x.word, x.reading, x.meaning].join(' | ')).join('\n');

function Glyph({ info, upTo, color, opacity = 1 }: { info: Pick<KanjiInfo, 'char' | 'paths'>; upTo?: number; color: string; opacity?: number }) {
  if (!info.paths.length) {
    return <svg viewBox="0 0 109 109" className="block size-full"><text x="54.5" y="88" textAnchor="middle" fontSize="92" fill={color} opacity={opacity} className="font-jp">{info.char}</text></svg>;
  }
  return (
    <svg viewBox="0 0 109 109" className="block size-full">
      <g fill="none" stroke={color} opacity={opacity} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        {info.paths.slice(0, upTo ?? info.paths.length).map((d, i) => <path key={i} d={d} stroke={upTo && i === upTo - 1 ? '#dc2626' : color} />)}
      </g>
    </svg>
  );
}

function Cell({ size, children, guide = true }: { size: number; children?: React.ReactNode; guide?: boolean }) {
  return (
    <span className="relative block shrink-0 border border-slate-400" style={{ width: `${size}mm`, height: `${size}mm`, margin: '0 -1px -1px 0' }}>
      {guide && (
        <svg viewBox="0 0 10 10" className="absolute inset-0 size-full" aria-hidden>
          <path d="M5 0V10M0 5H10" stroke="#cbd5e1" strokeWidth="0.12" strokeDasharray="0.4 0.4" />
        </svg>
      )}
      <span className="absolute inset-0">{children}</span>
    </span>
  );
}

const Page = ({ children, n, total, title }: { children: React.ReactNode; n: number; total: number; title: string }) => (
  <section className="print-sheet relative bg-white text-slate-900 shadow-raised" aria-label={`Trang ${n}`}>
    <div className="flex h-full flex-col">{children}</div>
    <div className="absolute inset-x-[12mm] bottom-[5mm] flex justify-between text-[8pt] text-slate-400"><span>{title}</span><span>{n}/{total}</span></div>
  </section>
);

type Opts = { color: string; trace: number; rows: number; meaning: boolean; cell: number };

function KanjiBlock({ k, template, o }: { k: KanjiInfo; template: string; o: Opts }) {
  const label = o.meaning && <div className="mb-[1mm] flex items-baseline gap-[3mm] text-[9pt]"><strong>{k.hanViet}</strong><span className="truncate text-slate-600">{k.meaning}</span></div>;
  if (template === 'big-char') {
    const perRow = Math.max(1, Math.floor(186 / o.cell));
    return (
      <div className="mb-[4mm] break-inside-avoid">
        {label}
        {Array.from({ length: o.rows }, (_, r) => (
          <div key={r} className="flex">
            {Array.from({ length: perRow }, (_, i) => {
              const n = r * perRow + i;
              return <Cell key={i} size={o.cell}>{n === 0 ? <Glyph info={k} color={o.color} /> : n <= o.trace ? <Glyph info={k} color={o.color} opacity={0.2} /> : null}</Cell>;
            })}
          </div>
        ))}
      </div>
    );
  }
  const perRow = Math.max(4, Math.floor(186 / o.cell));
  if (template === 'kanji-sheet') {
    return (
      <div className="mb-[3mm] flex break-inside-avoid gap-[3mm]">
        <Cell size={26} guide={false}><Glyph info={k} color={o.color} /></Cell>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-[2mm] text-[10pt]"><strong>{k.hanViet}</strong>{o.meaning && <span className="truncate text-slate-600">{k.meaning}</span>}</div>
          <div lang="ja" className="truncate font-jp text-[9pt] text-slate-700">On {k.on.join('、') || '—'}　Kun {k.kun.join('、') || '—'}　{k.paths.length} nét</div>
          <div className="mt-[1mm] flex">
            {Array.from({ length: Math.floor(157 / 14) }, (_, i) => <Cell key={i} size={14}>{i < o.trace ? <Glyph info={k} color={o.color} opacity={0.2} /> : null}</Cell>)}
          </div>
        </div>
      </div>
    );
  }
  // stroke-order: hàng đầu là các bước viết, sau đó là ô tô mờ và ô trống.
  return (
    <div className="mb-[4mm] break-inside-avoid">
      {label}
      <div className="flex items-end gap-[1mm]">
        <Cell size={o.cell} guide={false}><Glyph info={k} color={o.color} /></Cell>
        <div className="flex flex-1 flex-wrap">
          {k.paths.map((_, i) => <span key={i} className="block border border-slate-200" style={{ width: '9mm', height: '9mm' }}><Glyph info={k} upTo={i + 1} color="#64748b" /></span>)}
        </div>
      </div>
      {Array.from({ length: o.rows }, (_, r) => (
        <div key={r} className="mt-[1mm] flex">
          {Array.from({ length: perRow }, (_, i) => <Cell key={i} size={o.cell}>{r * perRow + i < o.trace ? <Glyph info={k} color={o.color} opacity={0.2} /> : null}</Cell>)}
        </div>
      ))}
    </div>
  );
}

/** Chiều cao ước tính của một khối (mm) để chia trang; nội dung mỗi trang cao 271 mm. */
function kanjiBlockHeight(k: KanjiInfo, template: string, o: Opts) {
  const label = o.meaning ? 6 : 0;
  if (template === 'kanji-sheet') return 31;
  if (template === 'big-char') return label + o.rows * o.cell + 5;
  const perLine = Math.max(1, Math.floor((185 - o.cell) / 9));
  return label + Math.max(o.cell, Math.ceil(k.paths.length / perLine) * 9) + o.rows * (o.cell + 1) + 5;
}
const BODY_MM = 265;
function paginate<T>(items: T[], height: (x: T) => number): T[][] {
  const pages: T[][] = [];
  let used = Infinity;
  for (const x of items) {
    const h = height(x);
    if (used + h > BODY_MM) { pages.push([]); used = 0; }
    pages.at(-1)!.push(x); used += h;
  }
  return pages;
}

function VocabRow({ w, i, template, o }: { w: PrintWord; i: number; template: string; o: Opts }) {
  if (template === 'vocab-check') {
    return (
      <tr className="border-b border-slate-300 text-[10pt]">
        <td className="w-[8mm] py-[1.6mm] text-slate-400">{i}</td>
        <td lang="ja" className="w-[45mm] font-jp text-[13pt]">{w.word}</td>
        <td lang="ja" className="w-[45mm] font-jp">{w.reading}</td>
        <td className="pr-[2mm]">{o.meaning && w.meaning}</td>
        {[0, 1, 2].map((n) => <td key={n} className="w-[8mm]"><span className="mx-auto block size-[4.5mm] border border-slate-400" /></td>)}
      </tr>
    );
  }
  const len = Math.max(1, Math.min(8, [...w.word].length));
  const cell = 12;
  const repeat = template === 'vocab' ? Math.max(1, Math.floor(118 / (len * cell + 3))) : 1;
  return (
    <div className="flex items-center gap-[3mm] border-b border-slate-200 py-[1.5mm]">
      <div className="w-[62mm] min-w-0">
        {template === 'vocab' && <div lang="ja" className="truncate font-jp text-[14pt] leading-tight">{w.word}</div>}
        <div lang="ja" className={cn('truncate font-jp', template === 'vocab' ? 'text-[9pt] text-slate-600' : 'text-[13pt]')}>{w.reading || (template === 'vocab' ? '' : w.word)}</div>
        {o.meaning && <div className="truncate text-[9pt] text-slate-600">{w.meaning}</div>}
      </div>
      <div className="flex flex-1 gap-[3mm]">
        {Array.from({ length: repeat }, (_, r) => (
          <div key={r} className="flex">
            {[...w.word].slice(0, len).map((c, n) => (
              <Cell key={n} size={cell}>{template === 'vocab' && r < o.trace ? <Glyph info={{ char: c, paths: [] }} color={o.color} opacity={0.2} /> : null}</Cell>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Genko({ text, o }: { text: string; o: Opts }) {
  const COLS = 20, ROWS = 20;
  // Viết dọc, cột phải sang trái; xuống dòng là sang cột mới.
  const cols = text ? text.split('\n').flatMap((l) => (l ? chunk([...l], ROWS) : [[]])) : [];
  const pages = cols.length ? chunk(cols, COLS) : [[] as string[][]];
  return pages.map((p, n) => (
    <Page key={n} n={n + 1} total={pages.length} title="Giấy ô vuông 20 × 20">
      <div className="mx-auto flex flex-row-reverse gap-[1.1mm] pt-[6mm]">
        {Array.from({ length: COLS }, (_, c) => (
          <div key={c}>
            {Array.from({ length: ROWS }, (_, r) => (
              <span key={r} className="grid place-items-center border border-emerald-700/50 font-jp text-[13pt]" style={{ width: '8.2mm', height: '8.2mm', marginBottom: '-1px', color: o.color }}>
                {p[c]?.[r] && <span lang="ja" className="inline-block leading-none opacity-50" style={/[ー〜（）「」『』…]/.test(p[c][r]) ? { writingMode: 'vertical-rl' } : /[、。]/.test(p[c][r]) ? { transform: 'translate(0.6em,-0.55em)' } : undefined}>{p[c][r]}</span>}
              </span>
            ))}
          </div>
        ))}
      </div>
    </Page>
  ));
}

export function PrintEditor({ template, initialChars, initialWords }: { template: string; initialChars: string; initialWords: PrintWord[] }) {
  const router = useRouter();
  const meta = PRINT_TEMPLATES.find((t) => t.id === template)!;
  const [chars, setChars] = useState(initialChars || '日月火水木金土');
  const [wordsRaw, setWordsRaw] = useState(() => formatWords(initialWords.length ? initialWords : [{ word: '学校', reading: 'がっこう', meaning: 'trường học' }, { word: '先生', reading: 'せんせい', meaning: 'giáo viên' }]));
  const [text, setText] = useState(DEFAULT_TEXT);
  const [infos, setInfos] = useState<KanjiInfo[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [o, setO] = useState<Opts>({ color: COLORS[0].id, trace: template === 'vocab' ? 1 : 4, rows: template === 'big-char' ? 2 : 1, meaning: true, cell: template === 'big-char' ? 46 : 18 });
  const opt = <K extends keyof Opts>(k: K, v: Opts[K]) => setO((x) => ({ ...x, [k]: v }));

  // Đổi mẫu cùng loại giữ nguyên nội dung: cất tạm trong sessionStorage.
  useEffect(() => {
    if (initialChars || initialWords.length) return;
    try {
      const s = JSON.parse(sessionStorage.getItem(STORE) ?? 'null') as { chars?: string; wordsRaw?: string; text?: string } | null;
      if (s?.chars) setChars(s.chars);
      if (s?.wordsRaw) setWordsRaw(s.wordsRaw);
      if (s?.text) setText(s.text);
    } catch { /* không đọc được thì dùng mặc định */ }
  }, [initialChars, initialWords.length]);
  const switchTo = (id: string) => {
    try { sessionStorage.setItem(STORE, JSON.stringify({ chars, wordsRaw, text })); } catch { /* bỏ qua */ }
    router.push(`/create-file/${id}`);
  };

  const list = useMemo(() => [...new Set([...chars].filter((c) => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(c)))].slice(0, 100), [chars]);
  useEffect(() => {
    if (meta.kind !== 'kanji') return;
    const han = list.filter((c) => /\p{Script=Han}/u.test(c)).join('');
    const blank = (c: string): KanjiInfo => ({ char: c, hanViet: '', meaning: '', on: [], kun: [], paths: [] });
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = han ? await fetch(`/api/kanji-info?chars=${encodeURIComponent(han)}`, { signal: ctrl.signal }) : null;
        if (res && !res.ok) throw new Error();
        const map = new Map(res ? ((await res.json()) as { kanji: KanjiInfo[] }).kanji.map((k) => [k.char, k]) : []);
        setInfos(list.map((c) => map.get(c) ?? blank(c))); setError('');
      } catch (e) { if ((e as Error).name !== 'AbortError') setError('Không tải được dữ liệu nét.'); }
    }, 250);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [list, meta.kind]);

  const pickLevel = async (level: number) => {
    setBusy(true);
    try {
      const r = (await (await fetch(`/api/kanji-info?level=${level}&from=1&to=20`)).json()) as { kanji: KanjiInfo[] };
      setChars(r.kanji.map((k) => k.char).join('')); setError('');
    } catch { setError('Không tải được danh sách chữ.'); }
    setBusy(false);
  };
  const addFurigana = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/sentence', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'furigana', text: text.replace(/\{([^|}]+)\|[^}]+\}/g, '$1') }) });
      if (!res.ok) throw new Error();
      setText(((await res.json()) as { text: string }).text); setError('');
    } catch { setError('Không thêm được furigana (tối đa 4000 ký tự).'); }
    setBusy(false);
  };

  // Thu nhỏ tờ A4 cho vừa khung xem trước (bản in luôn đúng cỡ thật).
  const stack = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stack.current;
    if (!el) return;
    const fit = () => el.style.setProperty('--sheet-zoom', String(Math.min(1, el.clientWidth / 794).toFixed(3)));
    const ro = new ResizeObserver(fit);
    ro.observe(el); fit();
    return () => ro.disconnect();
  }, []);

  const words = useMemo(() => parseWords(wordsRaw), [wordsRaw]);
  const plain = text.replace(/\{([^|}]+)\|[^}]+\}/g, '$1');

  let sheets: React.ReactNode;
  let count = 1;
  if (meta.kind === 'kanji') {
    const pages = paginate(infos, (k) => kanjiBlockHeight(k, template, o));
    count = Math.max(1, pages.length);
    sheets = pages.map((p, n) => <Page key={n} n={n + 1} total={pages.length} title={meta.title}>{p.map((k) => <KanjiBlock key={k.char} k={k} template={template} o={o} />)}</Page>);
  } else if (meta.kind === 'vocab') {
    const per = template === 'vocab-check' ? 26 : 14;
    const pages = chunk(words, per);
    count = Math.max(1, pages.length);
    sheets = pages.map((p, n) => (
      <Page key={n} n={n + 1} total={pages.length} title={meta.title}>
        {template === 'vocab-check' ? (
          <table className="w-full border-collapse"><thead><tr className="border-b-2 border-slate-500 text-left text-[9pt] text-slate-500"><th className="py-[1.5mm]">#</th><th>Từ</th><th>Cách đọc</th><th>Nghĩa</th><th className="text-center">1</th><th className="text-center">2</th><th className="text-center">3</th></tr></thead>
            <tbody>{p.map((w, i) => <VocabRow key={i} w={w} i={n * per + i + 1} template={template} o={o} />)}</tbody></table>
        ) : p.map((w, i) => <VocabRow key={i} w={w} i={n * per + i + 1} template={template} o={o} />)}
      </Page>
    ));
  } else if (template === 'genko') {
    const cols = plain ? plain.split('\n').reduce((s, l) => s + Math.max(1, Math.ceil([...l].length / 20)), 0) : 0;
    count = Math.max(1, Math.ceil(cols / 20));
    sheets = <Genko text={plain} o={o} />;
  } else if (template === 'passage') {
    const per = Math.floor(184 / o.cell);
    const lines = plain.split('\n').flatMap((l) => (l ? chunk([...l], per) : [[]]));
    // Mỗi dòng chữ mẫu kèm `rows` dòng trống.
    const pages = chunk(lines, Math.max(1, Math.floor(BODY_MM / ((o.cell + 1.5) * (1 + o.rows)))));
    count = Math.max(1, pages.length);
    sheets = pages.map((p, n) => (
      <Page key={n} n={n + 1} total={pages.length} title={meta.title}>
        {p.map((l, i) => (
          <div key={i} className="mb-[1.5mm]">
            <div className="flex">{Array.from({ length: per }, (_, c) => <Cell key={c} size={o.cell}>{l[c] ? <Glyph info={{ char: l[c], paths: [] }} color={o.color} opacity={0.35} /> : null}</Cell>)}</div>
            {Array.from({ length: o.rows }, (_, r) => <div key={r} className="mt-[1.5mm] flex">{Array.from({ length: per }, (_, c) => <Cell key={c} size={o.cell} />)}</div>)}
          </div>
        ))}
      </Page>
    ));
  } else {
    // Furigana: cỡ chữ cố định nên chia trang theo số ký tự ước tính.
    const CPL = 34, LPP = 21;
    const pages: string[][] = [[]];
    let used = 0;
    for (const l of text.split('\n')) {
      const need = Math.max(1, Math.ceil([...l.replace(/\{([^|}]+)\|[^}]+\}/g, '$1')].length / CPL));
      if (used + need > LPP && pages.at(-1)!.length) { pages.push([]); used = 0; }
      pages.at(-1)!.push(l); used += need;
    }
    count = pages.length;
    sheets = pages.map((p, n) => (
      <Page key={n} n={n + 1} total={pages.length} title={meta.title}>
        <div className="print-furigana text-[15pt] leading-[2.2]" style={{ color: o.color }}>{p.map((l, i) => <p key={i}>{l ? <Furigana text={l} className="font-jp" /> : ' '}</p>)}</div>
      </Page>
    ));
  }

  const range = (k: 'trace' | 'rows' | 'cell', label: string, min: number, max: number) => (
    <label className="flex flex-col gap-1 text-sm">
      <span className="flex justify-between"><span className="font-semibold">{label}</span><span className="text-text-muted">{o[k]}</span></span>
      <input type="range" min={min} max={max} value={o[k]} onChange={(e) => opt(k, Number(e.target.value))} />
    </label>
  );

  return (
    <div className="min-h-dvh print:min-h-0">
      <header className="sticky top-0 z-20 flex flex-wrap items-center gap-2 border-b border-border bg-surface px-4 py-2.5 print:hidden">
        <Link href="/create-file" className={buttonClass('ghost', 'sm')}><ChevronLeft aria-hidden /> Thư viện mẫu</Link>
        <h1 className="text-lg">{meta.title}</h1>
        <span className="text-sm text-text-muted">{count} trang A4</span>
        <Button className="ml-auto" variant="cta" onClick={() => window.print()}><Printer aria-hidden /> In / Lưu PDF</Button>
      </header>
      <div className="grid items-start gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_340px] print:block print:p-0">
        <aside className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 lg:order-2 lg:sticky lg:top-18 print:hidden">
          <Field label="Mẫu cùng loại" htmlFor="tpl">
            <select id="tpl" value={template} onChange={(e) => switchTo(e.target.value)} className={inputClass()}>
              {PRINT_TEMPLATES.filter((t) => t.kind === meta.kind).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </Field>
          {meta.kind === 'kanji' && (
            <Field label="Chữ cần luyện" htmlFor="chars" hint={`${list.length}/100 chữ`}>
              <textarea id="chars" lang="ja" rows={3} value={chars} onChange={(e) => setChars(e.target.value)} className={inputClass('font-jp text-lg')} />
              <div className="flex flex-wrap gap-1.5">
                {[5, 4, 3, 2, 1].map((l) => <Button key={l} size="sm" variant="outline" disabled={busy} onClick={() => void pickLevel(l)}>N{l}</Button>)}
                <Button size="sm" variant="ghost" onClick={() => setChars('')}>Xoá hết</Button>
              </div>
            </Field>
          )}
          {meta.kind === 'vocab' && (
            <Field label="Danh sách từ" htmlFor="words" hint={`${words.length} từ. Mỗi dòng: từ | cách đọc | nghĩa (hoặc ngăn bằng dấu phẩy / tab).`}>
              <textarea id="words" rows={10} value={wordsRaw} onChange={(e) => setWordsRaw(e.target.value)} className={inputClass('font-jp')} />
            </Field>
          )}
          {meta.kind === 'text' && (
            <Field label="Đoạn văn" htmlFor="text" hint={template === 'furigana' ? 'Furigana viết dạng {漢字|かんじ}.' : undefined}>
              <textarea id="text" lang="ja" rows={8} maxLength={6000} value={text} onChange={(e) => setText(e.target.value)} className={inputClass('font-jp text-base')} />
              {template === 'furigana' && <Button size="sm" variant="outline" loading={busy} disabled={!text.trim()} onClick={() => void addFurigana()}>Tự thêm furigana</Button>}
            </Field>
          )}
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <fieldset className="flex flex-col gap-3 border-t border-border pt-3">
            {['stroke-order', 'big-char', 'kanji-sheet', 'vocab'].includes(template) && range('trace', 'Ô tô mờ', 0, 12)}
            {['stroke-order', 'big-char'].includes(template) && range('rows', 'Số hàng mỗi chữ', 1, 4)}
            {template === 'passage' && range('rows', 'Dòng trống dưới mỗi dòng', 0, 3)}
            {['stroke-order', 'passage'].includes(template) && range('cell', 'Cỡ ô (mm)', 10, 24)}
            {template === 'big-char' && range('cell', 'Cỡ ô (mm)', 30, 60)}
            {meta.kind !== 'text' && (
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={o.meaning} onChange={(e) => opt('meaning', e.target.checked)} /> Hiện nghĩa</label>
            )}
            <div className="flex flex-col gap-1 text-sm">
              <span className="font-semibold">Màu chữ</span>
              <div className="flex gap-2">
                {COLORS.map((c) => <button key={c.id} type="button" aria-label={c.label} aria-pressed={o.color === c.id} onClick={() => opt('color', c.id)} className={cn('size-8 rounded-full border-2', o.color === c.id ? 'border-highlight ring-2 ring-accent' : 'border-border')} style={{ background: c.id }} />)}
              </div>
            </div>
          </fieldset>
        </aside>
        <div ref={stack} className="flex min-w-0 flex-col items-center gap-4 lg:order-1 print:block">{sheets}</div>
      </div>
    </div>
  );
}
