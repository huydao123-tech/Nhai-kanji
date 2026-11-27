import type { Metadata } from 'next';
import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { setFeedbackStatus } from '@/app/actions/feedback';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { db } from '@/db/client';
import { feedback, users } from '@/db/schema';
import { safeNext } from '@/lib/safe-next';
import { requireAdminPage } from '@/server/admin';

export const metadata: Metadata = { title: 'Góp ý' };

export default async function FeedbackPage() {
  await requireAdminPage();
  const rows = await db
    .select({ id: feedback.id, message: feedback.message, page: feedback.page, status: feedback.status, createdAt: feedback.createdAt, name: users.name, email: users.email })
    .from(feedback).leftJoin(users, eq(users.id, feedback.userId)).orderBy(desc(feedback.createdAt)).limit(200);
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-xl">Góp ý sửa lỗi</h1>
      {!rows.length && <Card><p className="text-sm text-text-muted">Chưa có góp ý nào.</p></Card>}
      {rows.map((r) => (
        <Card key={r.id} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
            <span className="font-semibold">{r.name || r.email || 'Đã xoá tài khoản'}</span>
            <span>{r.createdAt.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</span>
            {r.page && <Link href={safeNext(r.page)} className="text-accent hover:underline">{r.page}</Link>}
          </div>
          <p className="text-sm whitespace-pre-wrap">{r.message}</p>
          <form action={setFeedbackStatus} className="flex items-center gap-2">
            <input type="hidden" name="id" value={r.id} />
            <input type="hidden" name="status" value={r.status === 'open' ? 'done' : 'open'} />
            <Button size="sm" variant="outline">{r.status === 'open' ? 'Đánh dấu đã xử lý' : 'Mở lại'}</Button>
            {r.status !== 'open' && <span className="text-xs text-success">Đã xử lý</span>}
          </form>
        </Card>
      ))}
    </div>
  );
}
