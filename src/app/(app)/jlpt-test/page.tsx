import type { Metadata } from 'next';
import Link from 'next/link';
import { LevelBadge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { T } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { levelTestCounts } from '@/lib/jlpt';
import { isLoggedIn } from '@/server/admin';

export const metadata: Metadata = {
  title: 'Luyện đề JLPT',
  description: 'Đề luyện thi JLPT N5–N1 tự soạn theo đúng format: đếm giờ, chấm điểm, giải thích từng câu.',
};

export default async function JlptPage() {
  const loggedIn = await isLoggedIn();
  // Khách vẫn thấy cấp có đề dành cho thành viên (mở được trang cấp để đăng nhập).
  const [counts, all] = await Promise.all([levelTestCounts(loggedIn), levelTestCounts(true)]);
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h1 className="text-xl"><T k="jlpt.title" /></h1>
        <p className="text-sm text-text-muted">
          Đề tự soạn theo format JLPT hiện hành: đúng số phần, dạng câu hỏi và thời gian. Làm bài có đếm giờ, nộp xong xem điểm và giải thích từng câu.
        </p>
      </Card>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[5, 4, 3, 2, 1].map((l) => {
          const n = counts[l] ?? 0;
          const members = (all[l] ?? 0) - n;
          return (
            <li key={l}>
              <Link href={`/jlpt-test/n${l}`} aria-disabled={!n && !members}
                className={cn('flex h-full flex-col gap-2 rounded-lg border border-border bg-surface p-5 shadow-card transition-[border-color]', n || members ? 'hover:border-accent' : 'pointer-events-none opacity-55')}>
                <LevelBadge level={l} className="self-start text-sm" />
                <span className="text-lg font-semibold">JLPT N{l}</span>
                <span className="text-sm text-text-muted">{n ? `${n} đề` : members ? '' : 'Đang soạn'}</span>
                {members > 0 && <span className="text-xs text-accent">+{members} đề khi đăng nhập</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
