import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, Clock, ListChecks } from 'lucide-react';
import { Badge, LevelBadge } from '@/components/ui/badge';
import { buttonClass } from '@/components/ui/button';
import { Card, EmptyState } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { levelTests } from '@/lib/jlpt';
import { isLoggedIn } from '@/server/admin';

type Props = { params: Promise<{ level: string }> };
const parseLevel = (s: string) => { const m = s.match(/^n([1-5])$/); return m ? Number(m[1]) : null; };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = parseLevel((await params).level);
  return { title: l ? `Đề JLPT N${l}` : 'Không tìm thấy' };
}

export default async function JlptLevelPage({ params }: Props) {
  const level = parseLevel((await params).level);
  if (!level) notFound();
  const loggedIn = await isLoggedIn();
  const tests = await levelTests(level, loggedIn);
  // Khách: cho biết còn bao nhiêu đề dành cho người đã đăng nhập.
  const hidden = loggedIn ? 0 : (await levelTests(level, true)).length - tests.length;

  return (
    <div className="flex flex-col gap-4">
      <Link href="/jlpt-test" className={cn(buttonClass('ghost', 'sm'), 'self-start')}><ChevronLeft aria-hidden /> Luyện đề JLPT</Link>
      <div className="flex items-center gap-2">
        <LevelBadge level={level} />
        <h1 className="text-xl">Đề JLPT N{level}</h1>
      </div>
      {hidden > 0 && (
        <p className="rounded-md border border-border bg-surface px-4 py-3 text-sm">
          <Link href={`/login?callbackUrl=/jlpt-test/n${level}`} className="font-semibold text-accent underline">Đăng nhập</Link> để xem thêm {hidden} đề.
        </p>
      )}
      {tests.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {tests.map((t) => {
            const minutes = t.parts.reduce((n, p) => n + p.durationMin, 0);
            const questions = t.parts.reduce((n, p) => n + p.questions, 0);
            return (
              <li key={t.id}>
                <Link href={`/jlpt-test/n${level}/${t.slug}`} className="flex h-full flex-col gap-2 rounded-lg border border-border bg-surface p-5 shadow-card hover:border-accent">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg">N{level} · {t.title}</h2>
                    {!t.published && <Badge className="ml-auto">Thành viên</Badge>}
                  </div>
                  <div className="flex gap-4 text-sm text-text-muted">
                    <span className="flex items-center gap-1"><Clock className="size-4" aria-hidden /> {minutes} phút</span>
                    <span className="flex items-center gap-1"><ListChecks className="size-4" aria-hidden /> {questions} câu</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title={`Chưa có đề N${level}`}>Đề cho cấp này đang được soạn.</EmptyState>
      )}
    </div>
  );
}
