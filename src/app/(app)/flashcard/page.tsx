import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { FlashcardDeck } from '@/components/flashcard-deck';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { LEVELS, levelCounts } from '@/lib/kanji';
import { FLASHCARD_PART, cardsInRange, roadmapDays } from '@/lib/roadmap';

export const metadata: Metadata = { title: 'Flashcard kanji' };

type SP = Promise<{ level?: string; part?: string; day?: string }>;

export default async function FlashcardPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;

  // Theo ngày của lộ trình: /flashcard?day=12
  if (sp.day) {
    const days = await roadmapDays();
    const d = days.find((x) => x.day === Number(sp.day));
    if (!d) notFound();
    const cards = await cardsInRange(d.level, d.from, d.to);
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <div className="flex items-center gap-2">
          <Link href={`/learn/${d.day}`} className={buttonClass('ghost', 'sm')}><ChevronLeft aria-hidden /> Ngày {d.day}</Link>
          <h1 className="text-lg">Flashcard · Ngày {d.day} · N{d.level}</h1>
        </div>
        <FlashcardDeck srs="kanji" cards={cards} loginHref={`/login?callbackUrl=${encodeURIComponent(`/flashcard?day=${d.day}`)}`} />
      </div>
    );
  }

  // Theo cấp, chia phần 50 thẻ: /flashcard?level=4&part=2
  const level = LEVELS.includes(Number(sp.level) as (typeof LEVELS)[number]) ? Number(sp.level) : 5;
  const total = (await levelCounts())[level] ?? 0;
  const parts = Math.max(1, Math.ceil(total / FLASHCARD_PART));
  const part = Math.min(Math.max(1, Math.trunc(Number(sp.part)) || 1), parts);
  const from = (part - 1) * FLASHCARD_PART + 1;
  const to = Math.min(part * FLASHCARD_PART, total);
  const cards = await cardsInRange(level, from, to);
  const href = (l: number, p = 1) => `/flashcard?level=${l}${p > 1 ? `&part=${p}` : ''}`;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <Card className="flex flex-col gap-3 p-4">
        <h1 className="text-xl">Flashcard kanji N{level}</h1>
        <nav aria-label="Cấp" className="flex flex-wrap gap-2">
          {LEVELS.map((l) => (
            <Link key={l} href={href(l)} aria-current={l === level ? 'page' : undefined} className={buttonClass(l === level ? 'primary' : 'outline', 'sm')}>N{l}</Link>
          ))}
        </nav>
        {parts > 1 && (
          <nav aria-label="Phần" className="flex flex-wrap gap-1.5">
            {Array.from({ length: parts }, (_, i) => i + 1).map((p) => {
              const a = (p - 1) * FLASHCARD_PART + 1;
              return (
                <Link key={p} href={href(level, p)} aria-current={p === part ? 'page' : undefined}
                  className={cn('rounded-md border px-2 py-1 text-xs', p === part ? 'border-accent bg-accent-soft font-semibold text-accent' : 'border-border hover:bg-surface-muted')}>
                  {a}–{Math.min(p * FLASHCARD_PART, total)}
                </Link>
              );
            })}
          </nav>
        )}
      </Card>
      {cards.length ? (
        <FlashcardDeck key={`${level}-${part}`} srs="kanji" cards={cards} loginHref={`/login?callbackUrl=${encodeURIComponent(href(level, part))}`} />
      ) : (
        <p className="text-sm text-text-muted">Chưa có chữ nào ở cấp này.</p>
      )}
      <p className="text-xs text-text-subtle">Thẻ {from}–{to} / {total} chữ N{level}, theo thứ tự trên trang chủ.</p>
    </div>
  );
}
