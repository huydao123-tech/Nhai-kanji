import type { Metadata } from 'next';
import Link from 'next/link';
import { LevelBadge } from '@/components/ui/badge';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { inputClass } from '@/components/ui/field';
import { WritingPractice } from '@/components/writing/writing-practice';
import { T } from '@/i18n/client';
import { LEVELS, levelCounts } from '@/lib/kanji';
import { kanjiInfo, kanjiInfoRange } from '@/lib/kanji-info';
import { roadmapDays } from '@/lib/roadmap';

export const metadata: Metadata = { title: 'Luyện viết kanji', description: 'Luyện viết kanji theo thứ tự nét: tô theo mẫu hoặc viết nhớ.' };

const PART = 20;
type Search = { level?: string; part?: string; chars?: string; day?: string };

export default async function WritePage({ searchParams }: { searchParams: Promise<Search> }) {
  const q = await searchParams;
  const level = LEVELS.find((l) => String(l) === q.level);
  const chars = [...new Set([...(q.chars ?? '')].filter((c) => /\p{Script=Han}/u.test(c)))];

  if (chars.length) {
    return <WritingPractice key={chars.join('')} items={await kanjiInfo(chars)} title={`${chars.length} chữ đã chọn`} pickerHref="/write" />;
  }
  if (q.day) {
    const days = await roadmapDays();
    const d = days.find((x) => String(x.day) === q.day);
    if (d) {
      const hasNext = days.some((x) => x.day === d.day + 1);
      return <WritingPractice key={`d${d.day}`} items={await kanjiInfoRange(d.level, d.from, d.to)} title={`Ngày ${d.day} · N${d.level}`} pickerHref={`/learn/${d.day}`} nextHref={hasNext ? `/write?day=${d.day + 1}` : undefined} />;
    }
  }
  const counts = await levelCounts();
  if (level) {
    const parts = Math.max(1, Math.ceil((counts[level] ?? 0) / PART));
    const part = Math.min(parts, Math.max(1, Math.floor(Number(q.part)) || 1));
    return (
      <WritingPractice key={`${level}-${part}`} items={await kanjiInfoRange(level, (part - 1) * PART + 1, part * PART)} title={`N${level} · nhóm ${part}/${parts}`}
        pickerHref="/write" nextHref={part < parts ? `/write?level=${level}&part=${part + 1}` : undefined} />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3">
        <h1 className="text-xl"><T k="nav.write" /></h1>
        <p className="text-sm text-text-muted">Viết từng nét bằng chuột, bút hoặc ngón tay. App so nét với mẫu KanjiVG theo đúng thứ tự.</p>
        <form action="/write" className="flex max-w-lg gap-2">
          <input name="chars" lang="ja" required maxLength={100} placeholder="Nhập chữ muốn luyện, ví dụ 日本語" aria-label="Chữ muốn luyện" className={inputClass('font-jp text-base')} />
          <button className={buttonClass('primary')}><T k="c.start" /></button>
        </form>
      </Card>
      {LEVELS.map((l) => {
        const parts = Math.ceil((counts[l] ?? 0) / PART);
        return (
          <Card key={l} className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-lg"><LevelBadge level={l} /> <T k="c.chars" v={{ n: counts[l] ?? 0 }} /></h2>
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: parts }, (_, i) => (
                <Link key={i} href={`/write?level=${l}&part=${i + 1}`} className="rounded-md border border-border px-2.5 py-1 text-sm hover:border-accent hover:bg-accent-soft">{i * PART + 1}–{Math.min((i + 1) * PART, counts[l] ?? 0)}</Link>
              ))}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
