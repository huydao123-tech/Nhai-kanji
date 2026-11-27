import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, ChevronLeft } from 'lucide-react';
import { auth } from '@/auth';
import { LevelBadge } from '@/components/ui/badge';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { learnedLessonIds, vocabSet } from '@/lib/vocab';
import { isLoggedIn } from '@/server/admin';

type Props = { params: Promise<{ set: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await vocabSet((await params).set, await isLoggedIn());
  return s ? { title: s.title, description: s.description } : { title: 'Không tìm thấy' };
}

export default async function VocabSetPage({ params }: Props) {
  const [{ set: slug }, session] = await Promise.all([params, auth()]);
  const s = await vocabSet(slug, Boolean(session?.user?.id));
  if (!s) notFound();
  const userId = session?.user?.id;
  const learned = userId ? await learnedLessonIds(userId, s.lessons.map((l) => l.id)) : new Set<string>();
  const pct = s.lessons.length ? Math.round((learned.size / s.lessons.length) * 100) : 0;
  const next = s.lessons.find((l) => !learned.has(l.id)) ?? s.lessons[0];

  return (
    <div className="flex flex-col gap-4">
      <Link href="/tango" className={cn(buttonClass('ghost', 'sm'), 'self-start')}><ChevronLeft aria-hidden /> Từ vựng</Link>
      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <LevelBadge level={s.jlptLevel} />
          <h1 className="text-xl">{s.title}</h1>
          {!s.published && <span className="rounded-md bg-surface-muted px-1.5 py-0.5 text-2xs font-semibold text-text-muted">Thành viên</span>}
          {next && (
            <Link href={`/tango/${s.slug}/${next.slug}`} className={cn(buttonClass('cta'), 'ml-auto')}>
              {learned.size ? 'Học tiếp' : 'Bắt đầu'}: {next.title}
            </Link>
          )}
        </div>
        <p className="text-sm text-text-muted">{s.description}</p>
        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-pill bg-surface-muted" role="progressbar" aria-label="Tiến độ bộ" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-success" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-sm text-text-muted">{learned.size}/{s.lessons.length} bài</span>
        </div>
        {!userId && <p className="text-xs text-text-subtle"><Link href={`/login?callbackUrl=/tango/${s.slug}`} className="underline">Đăng nhập</Link> để lưu tiến độ.</p>}
      </Card>

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {s.lessons.map((l) => {
          const done = learned.has(l.id);
          return (
            <li key={l.id}>
              <Link href={`/tango/${s.slug}/${l.slug}`} className={cn('flex h-full flex-col gap-1 rounded-lg border bg-surface p-4 shadow-card transition-[border-color] hover:border-accent', done ? 'border-success' : 'border-border')}>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{l.title}</span>
                  <span className="text-xs text-text-subtle">{l.words} từ</span>
                  {done && <CheckCircle2 className="ml-auto size-4 text-success" aria-label="Đã học" />}
                </div>
                <span lang="ja" className="truncate font-jp text-text-muted">{l.subtitle}…</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
