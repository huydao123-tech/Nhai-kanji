import Link from 'next/link';
import { buttonClass } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-surface p-8 text-center shadow-card">
        <div className="font-jp text-display text-text-subtle">？</div>
        <h1 className="text-lg">Không tìm thấy trang</h1>
        <Link href="/" className={buttonClass('primary')}>Về trang chủ</Link>
      </div>
    </main>
  );
}
