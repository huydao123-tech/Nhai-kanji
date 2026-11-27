import type { Metadata } from 'next';
import Link from 'next/link';
import { Headphones } from 'lucide-react';
import { WordSearch } from '@/components/tango/word-search';
import { T } from '@/i18n/client';
import { vocabSetList } from '@/lib/vocab';
import { isLoggedIn } from '@/server/admin';

export const metadata: Metadata = {
  title: 'Từ vựng tiếng Nhật N5–N1',
  description: 'Từ vựng JLPT N5–N1 chia theo bài: cách đọc, Hán Việt, nghĩa, câu ví dụ, flashcard và trắc nghiệm.',
};

const LEVELS = [5, 4, 3, 2, 1] as const;
const LEVEL_LABEL: Record<number, string> = { 5: 'Trình độ sơ cấp', 4: 'Trình độ sơ cấp', 3: 'Trình độ trung cấp', 2: 'Trình độ cao cấp', 1: 'Trình độ siêu cấp' };
const COURSE_DESC: Record<number, string> = { 5: 'Tiếng Nhật sơ cấp 1', 4: 'Tiếng Nhật sơ cấp 2', 3: 'Tiếng Nhật trung cấp', 2: 'Tiếng Nhật cao cấp', 1: 'Tiếng Nhật siêu cấp' };
// Nền thẻ giáo trình: màu N5 pha nhạt, cấp khó hơn thì đậm hơn.
const TINT: Record<number, number> = { 5: 12, 4: 20, 3: 28, 2: 36, 1: 44 };
const band = (l: number) => `var(--set-n${l})`;

export default async function TangoPage() {
  const sets = await vocabSetList(await isLoggedIn());
  return (
    <div className="mx-auto flex w-full max-w-[1152px] flex-col">
      <header className="relative flex flex-col gap-1.5 pt-1.5">
        <Link href="/alphabet" className="self-start text-sm text-accent hover:underline sm:absolute sm:top-5 sm:right-0"><T k="tango.alphabet" /></Link>
        <h1 className="text-3xl leading-tight font-bold sm:text-4xl sm:leading-[1.3]">Hiểu Tận Gốc – Nhớ Thật Lâu</h1>
        <p className="text-base leading-7">
          <span className="border-b-2 border-review pb-px">Học từ kèm câu ví dụ</span> để biết <span className="border-b-2 border-review pb-px">dùng đúng chỗ</span>, không chỉ thuộc nghĩa.
          <br />
          Mỗi từ có kanji, âm Hán Việt, trọng âm và flashcard lặp lại ngắt quãng để nhớ lâu.
        </p>
      </header>
      <WordSearch large className="mt-7" />

      {LEVELS.map((l) => {
        const mine = sets.filter((s) => s.level === l).sort((a, b) => Number(a.kind === 'extra') - Number(b.kind === 'extra'));
        if (!mine.length) return null;
        return (
          <section key={l} aria-labelledby={`n${l}`} className="mt-[38px] [section+&]:mt-[46px]">
            <div className="flex items-stretch gap-3">
              <span aria-hidden className="w-1.5 rounded-full" style={{ background: band(l) }} />
              <div>
                <h2 id={`n${l}`} className="text-[24px] leading-6 font-bold">N{l}</h2>
                <p className="mt-1.5 text-sm leading-4 text-text-muted">{LEVEL_LABEL[l]}</p>
              </div>
            </div>
            <ul className="mt-[22px] grid gap-4 md:grid-cols-2">
              {mine.map((s) => (
                <li key={s.slug}>
                  {s.kind === 'extra' ? (
                    <Link href={`/tango/${s.slug}`} className="flex h-[210px] rounded-md border p-6 transition-[filter,box-shadow] hover:shadow-raised hover:brightness-105" style={{ background: band(l), borderColor: 'color-mix(in srgb, var(--set-n5) 40%, var(--surface))' }}>
                      <span className="flex min-w-0 flex-1 flex-col items-center justify-center rounded-xl px-4 text-center" style={{ background: `color-mix(in srgb, ${band(l)} 10%, var(--surface))` }}>
                        <span className="max-w-full truncate text-sm">{s.title}</span>
                        <span className="text-5xl leading-[1.25] font-bold">N{l}</span>
                        <span className="mt-1 text-[18px] leading-7 font-normal"><strong className="font-semibold">{s.words}</strong> từ vựng</span>
                        <span className="max-w-full truncate text-sm">{s.published ? s.description : 'bộ dành cho thành viên'}</span>
                      </span>
                    </Link>
                  ) : (
                    <Link href={`/tango/${s.slug}`} className="relative flex h-[210px] flex-col items-center overflow-hidden rounded-md border pt-7 text-center transition-[filter,box-shadow] hover:shadow-raised hover:brightness-[1.02]"
                      style={{ background: `color-mix(in srgb, var(--set-n5) ${TINT[l]}%, var(--surface))`, borderColor: 'color-mix(in srgb, var(--set-n5) 40%, var(--surface))' }}>
                      {s.hasAudioFocus && <Headphones className="absolute top-4 left-4 size-13 text-brand/50" strokeWidth={1.5} aria-hidden />}
                      <span className="text-sm">{s.title}</span>
                      <span className="text-5xl leading-[1.3] font-bold">N{l}</span>
                      <span className="absolute inset-x-0 top-[115px] flex h-[67px] flex-col items-center justify-center gap-1 text-white" style={{ background: band(l) }}>
                        <span className="text-[18px] leading-7 font-normal"><strong className="font-semibold">{s.words}</strong> từ vựng</span>
                        <span className="text-sm">{COURSE_DESC[l]}</span>
                      </span>
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
