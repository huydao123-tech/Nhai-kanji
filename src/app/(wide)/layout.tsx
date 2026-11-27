import { AppHeader } from '@/components/shell/app-header';

/** Trang rộng hết màn hình, không sidebar (chi tiết kanji). */
export default function WideLayout({ children }: { children: React.ReactNode }) {
  return (
    // Header trang này thấp hơn 2px so với khung chung.
    <div style={{ ['--header-h' as string]: '46px' }}>
      <AppHeader back />
      <main className="min-h-dvh bg-surface pt-(--header-h)">{children}</main>
    </div>
  );
}
