'use client';

import { useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Ellipsis, Volume2 } from 'lucide-react';
import { addToWidget } from '@/app/actions/widget';
import { addWordsToSrs } from '@/app/actions/srs';
import { FeedbackDialog, type FeedbackHandle } from '@/components/feedback-dialog';
import { NotebookPicker, type NotebookPickerHandle } from '@/components/notebooks/add-to-notebook';
import { PitchReading } from '@/components/pitch-reading';
import { useCloseOutside } from '@/components/shell/display-menu';
import type { VocabWord } from '@/lib/vocab';
import { cn } from '@/lib/cn';
import { speak } from '@/lib/speak';
import { Furigana } from './furigana';
import { posLabels } from './pos-tags';

// Nhãn từ loại trên nền tối.
const TAG: Record<string, string> = {
  'text-pos-verb': 'border-[#128e74] bg-[#244855] text-[#a4f4cf]',
  'text-pos-noun': 'border-[#0084d1] bg-[#1c4468] text-[#b8e6fe]',
  'text-pos-adj': 'border-[#c2703a] bg-[#4a3a44] text-[#ffd6a7]',
};
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type Shared = { feedback: React.RefObject<FeedbackHandle | null>; notebook: React.RefObject<NotebookPickerHandle | null> };

function Menu({ w, feedback, notebook }: { w: VocabWord } & Shared) {
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  const [msg, setMsg] = useState<React.ReactNode>(null);
  const [pending, start] = useTransition();
  useCloseOutside(ref);
  const close = () => { if (ref.current) ref.current.open = false; };
  const add = (f: (ids: string[]) => Promise<{ ok: true; added: number } | { ok: false; error: string }>, where: string) => start(async () => {
    const r = await f([w.id]).catch(() => ({ ok: false as const, error: 'failed' }));
    if (r.ok) setMsg(r.added ? `Đã thêm vào ${where}.` : `Đã có trong ${where}.`);
    else if (r.error === 'login') setMsg(<><Link href={`/login?callbackUrl=${encodeURIComponent(path)}`} className="underline">Đăng nhập</Link> để lưu.</>);
    else setMsg('Không lưu được.');
  });
  const item = 'w-full rounded-md px-3 py-2 text-left text-sm hover:bg-surface-muted disabled:opacity-60';
  return (
    <details ref={ref} className="relative">
      <summary aria-label={`Thêm lựa chọn cho ${w.headword}`} className="grid size-8 cursor-pointer list-none place-items-center rounded-md text-gray-400 hover:text-white [&::-webkit-details-marker]:hidden"><Ellipsis className="size-5" aria-hidden /></summary>
      <div className="absolute right-0 z-20 mt-1 w-52 rounded-lg border border-border bg-surface p-1 text-text shadow-pop">
        <button type="button" disabled={pending} className={item} onClick={() => add(addWordsToSrs, 'ôn tập')}>Thêm vào ôn tập</button>
        <button type="button" disabled={pending} className={item} onClick={() => add(addToWidget, 'widget')}>Thêm vào widget</button>
        <button type="button" className={item} onClick={() => { close(); notebook.current?.open(w.id, w.headword); }}>Thêm vào sổ tay</button>
        <button type="button" className={item} onClick={() => { close(); feedback.current?.open(w.headword, { type: 'word', id: w.id }); }}>Góp ý sửa lỗi</button>
        {msg && <p role="status" className="px-3 py-1.5 text-xs text-text-muted">{msg}</p>}
      </div>
    </details>
  );
}

/** Thuật ngữ trong bài: mỗi từ một thẻ tối, dưới là câu ví dụ. */
export function TermList({ words, offset = 0 }: { words: VocabWord[]; offset?: number }) {
  const feedback = useRef<FeedbackHandle>(null);
  const notebook = useRef<NotebookPickerHandle>(null);
  return (
    <>
      <ol className="flex flex-col gap-3">
        {words.map((w, i) => {
          const e = w.examples[0];
          return (
            <li key={w.id} id={`w-${w.id}`} className="relative scroll-mt-20 rounded-md bg-term px-4 pt-5 pb-5 text-white target:ring-3 target:ring-review sm:px-5">
              <div className="flex items-center gap-4 sm:gap-5">
                <div className="flex min-w-20 flex-col items-center sm:min-w-30 sm:px-3">
                  <span className="text-xs text-gray-400">{offset + i + 1}.</span>
                  <span lang="ja" className="mt-1 text-center font-jp text-[23px] leading-tight">{w.headword}</span>
                  <span className="mt-1.5 flex flex-wrap justify-center gap-1">
                    {posLabels(w.pos).slice(0, 2).map((t) => <span key={t.label} className={cn('rounded-md border px-1.5 text-[11px] leading-4 font-bold whitespace-nowrap', TAG[t.color] ?? 'border-[#8b90a8] bg-[#3f435c] text-gray-200')}>{capital(t.label)}</span>)}
                  </span>
                </div>
                <span aria-hidden className="w-px self-stretch bg-flash-line" />
                <div className="flex min-w-0 flex-1 flex-col gap-1 pr-16">
                  <span><PitchReading reading={w.reading} pitch={w.pitch} className="text-base text-indigo-300" /></span>
                  {w.hanViet && <span className="text-base leading-6 text-gray-400 uppercase">{w.hanViet}</span>}
                  <span className="text-base leading-6 text-gray-50">{w.meaning.text}</span>
                </div>
              </div>
              <div className="absolute top-3 right-3 flex items-center gap-0.5">
                <button type="button" onClick={() => speak(w.reading)} aria-label={`Nghe ${w.headword}`} className="grid size-8 place-items-center rounded-md text-gray-400 hover:text-white"><Volume2 className="size-4.5" aria-hidden /></button>
                <Menu w={w} feedback={feedback} notebook={notebook} />
              </div>
              {e && (
                <div className="relative mt-3.5 border-t border-term-line pt-2.5 pr-12">
                  <Furigana text={e.furigana || e.jp} className="font-jp text-base leading-[2.1] text-gray-100" />
                  <p className="mt-1 text-sm text-gray-400">{e.vi || e.en}</p>
                  <button type="button" onClick={() => speak(e.jp)} aria-label="Nghe câu ví dụ" className="absolute top-4 right-0 grid size-8 place-items-center rounded-md text-gray-400 hover:text-white"><Volume2 className="size-4.5" aria-hidden /></button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <FeedbackDialog ref={feedback} />
      <NotebookPicker ref={notebook} kind="vocab" />
    </>
  );
}
