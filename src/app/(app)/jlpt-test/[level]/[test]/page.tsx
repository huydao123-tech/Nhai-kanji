import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, Clock, Headphones, ListChecks } from 'lucide-react';
import { auth } from '@/auth';
import { startAttempt } from '@/app/actions/jlpt';
import { Badge, LevelBadge } from '@/components/ui/badge';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { PART_LABEL, testDetail, userPartAttempts } from '@/lib/jlpt';
import { isLoggedIn } from '@/server/admin';

type Props = { params: Promise<{ level: string; test: string }> };
const parseLevel = (s: string) => { const m = s.match(/^n([1-5])$/); return m ? Number(m[1]) : null; };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { level, test } = await params;
  const l = parseLevel(level);
  const t = l ? await testDetail(l, test, await isLoggedIn()) : null;
  return { title: t ? `JLPT N${l} · ${t.title}` : 'Không tìm thấy' };
}

export default async function JlptTestPage({ params }: Props) {
  const [{ level: rawLevel, test }, session] = await Promise.all([params, auth()]);
  const level = parseLevel(rawLevel);
  const t = level ? await testDetail(level, test, Boolean(session?.user?.id)) : null;
  if (!level || !t) notFound();
  const userId = session?.user?.id;
  const stats = userId ? await userPartAttempts(userId, t.parts.map((p) => p.id)) : null;
  const done = stats ? [...stats.values()].filter((s) => s.count > 0).length : 0;
  const back = `/jlpt-test/n${level}/${t.slug}`;
  const minutes = t.parts.reduce((n, p) => n + p.durationMin, 0);
  const questions = t.parts.reduce((n, p) => n + p.questions, 0);

  return (
    <div className="flex flex-col gap-4">
      <Link href={`/jlpt-test/n${level}`} className={cn(buttonClass('ghost', 'sm'), 'self-start')}><ChevronLeft aria-hidden /> Đề N{level}</Link>
      <Card className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <LevelBadge level={level} />
          <h1 className="text-xl">JLPT N{level} · {t.title}</h1>
          {!t.published && <Badge>Thành viên</Badge>}
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <Badge><Clock className="size-3.5" aria-hidden /> {minutes} phút</Badge>
          <Badge><ListChecks className="size-3.5" aria-hidden /> {questions} câu</Badge>
          {userId && <Badge>Đã làm {done}/{t.parts.length} phần</Badge>}
        </div>
        <p className="text-sm text-text-muted">{t.note || 'Đề tự soạn theo format JLPT, không phải đề thi thật.'} Phần nghe hiểu sẽ bổ sung khi có audio.</p>
      </Card>

      <div className="grid gap-3 md:grid-cols-3">
        {t.parts.map((p) => {
          const s = stats?.get(p.id);
          const label = PART_LABEL[p.kind];
          const minutesLeft = s?.open ? Math.max(0, Math.ceil((s.open.deadlineAt.getTime() - Date.now()) / 60_000)) : 0;
          return (
            <Card key={p.id} className="flex flex-col gap-3">
              <div>
                <h2 className="text-lg">{label.vi}</h2>
                <p lang="ja" className="font-jp text-xs text-text-subtle">{label.jp}</p>
              </div>
              <div className="flex gap-4 text-sm text-text-muted">
                <span className="flex items-center gap-1"><Clock className="size-4" aria-hidden /> {p.durationMin} phút</span>
                <span className="flex items-center gap-1"><ListChecks className="size-4" aria-hidden /> {p.questions} câu</span>
              </div>
              {s?.best != null && <p className="text-sm">Cao nhất: <strong>{s.best}%</strong> · {s.count} lần</p>}
              <div className="mt-auto flex flex-wrap gap-2">
                <form action={startAttempt}>
                  <input type="hidden" name="partId" value={p.id} />
                  <input type="hidden" name="back" value={back} />
                  <button className={buttonClass('cta')}>{s?.open && minutesLeft > 0 ? `Tiếp tục (còn ${minutesLeft} phút)` : s?.count ? 'Làm lại' : 'Bắt đầu'}</button>
                </form>
                {s?.last && <Link href={`/thi/${s.last.id}`} className={buttonClass('outline')}>Kết quả {s.last.score}/{s.last.total}</Link>}
              </div>
            </Card>
          );
        })}
        <Card className="flex flex-col gap-3 opacity-60">
          <div>
            <h2 className="flex items-center gap-2 text-lg"><Headphones className="size-5" aria-hidden /> {PART_LABEL.listening.vi}</h2>
            <p lang="ja" className="font-jp text-xs text-text-subtle">{PART_LABEL.listening.jp}</p>
          </div>
          <p className="text-sm text-text-muted">Chưa có: cần thu âm / tạo audio cho phần nghe.</p>
        </Card>
      </div>
      {!userId && <p className="text-sm text-text-muted"><Link href={`/login?callbackUrl=${encodeURIComponent(back)}`} className="font-semibold text-accent underline">Đăng nhập</Link> để làm bài và lưu kết quả.</p>}
    </div>
  );
}
