import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookText, CheckCircle2, ChevronRight } from 'lucide-react';
import { auth } from '@/auth';
import { grammarBook, learnedPointIds, lessonCode, lessonName, lessonTopic } from '@/lib/grammar';

type Props = { params: Promise<{ book: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await grammarBook((await params).book);
  return b ? { title: b.title, description: b.description } : { title: 'Không tìm thấy' };
}

export default async function GrammarBookPage({ params }: Props) {
  const [{ book: slug }, session] = await Promise.all([params, auth()]);
  const b = await grammarBook(slug);
  if (!b) notFound();
  const userId = session?.user?.id;
  const learned = userId ? await learnedPointIds(userId) : new Set<string>();
  const all = b.lessons.flatMap((l) => l.points);
  const done = all.filter((p) => learned.has(p.id)).length;
  const pct = all.length ? Math.round((done / all.length) * 100) : 0;

  return (
    <div className="mx-auto flex w-full max-w-[1152px] flex-col pt-[13px]">
      <Link href="/bunpo" className="self-start text-sm text-accent hover:underline">← Ngữ pháp</Link>
      <span className="mt-3.5 inline-flex h-6 items-center self-start rounded-pill bg-[#dbeafe] px-2.5 text-xs font-semibold text-[#155dfc] dark:bg-accent-soft dark:text-accent">N{b.jlptLevel}</span>
      <h1 className="text-3xl leading-[42px] font-bold">{b.title}</h1>
      <p className="mt-[7px] text-sm text-text-muted">{b.lessons.length} bài học</p>

      <div className="mt-4 w-full max-w-[576px]">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">Tiến độ tổng</span>
          <span className="text-text-muted"><strong className="font-bold text-accent">{done}</strong>/{all.length} mẫu · {pct}%</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-pill bg-gray-200 dark:bg-surface-muted" role="progressbar" aria-label="Tiến độ tổng" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-pill bg-[#155dfc]" style={{ width: `${pct}%` }} />
        </div>
        {!userId && <p className="mt-1.5 text-xs text-text-muted"><Link href={`/login?callbackUrl=/bunpo/${b.slug}`} className="underline">Đăng nhập</Link> để lưu tiến độ.</p>}
      </div>

      <ul className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-2">
        {b.lessons.map((l) => {
          const n = l.points.filter((p) => learned.has(p.id)).length;
          return (
            <li key={l.id}>
              <Link href={`/bunpo/${b.slug}/${l.slug}`} className="flex h-[92px] items-center gap-3 rounded-md border border-gray-200 bg-surface px-5 hover:border-brand dark:border-border">
                <BookText className="mt-[18px] size-4 shrink-0 self-start text-[#51a2ff]" aria-hidden />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span lang="ja" className="text-xs font-medium text-text-muted">{lessonCode(l)}</span>
                  <span lang="ja" className="truncate text-base leading-6 font-bold">{lessonName(l)}</span>
                  <span className="mt-0.5 truncate text-xs font-normal text-text-muted">{lessonTopic(l.topic)}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5 text-xs font-normal text-text-subtle">
                  {n === l.points.length ? <CheckCircle2 className="size-4 text-success" aria-label="Đã thuộc cả bài" /> : n > 0 ? `${n}/` : ''}{l.points.length} mẫu câu
                </span>
                <ChevronRight className="size-4 shrink-0 text-gray-300" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
