import type { Metadata, Viewport } from 'next';
import { Zen_Maru_Gothic } from 'next/font/google';
import { site } from '@/config/site';
import { BootScript } from '@/components/shell/boot-script';
import { I18nProvider } from '@/i18n/client';
import './globals.css';

const zenMaru = Zen_Maru_Gothic({ subsets: ['latin'], weight: ['300', '400', '500', '700', '900'], variable: '--font-zen-maru', display: 'swap', preload: false });

export const metadata: Metadata = {
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.description,
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0b1120' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // BootScript thêm class / data-* vào <html> trước khi hydrate.
    <html lang="vi" className={zenMaru.variable} suppressHydrationWarning>
      <body>
        <BootScript />
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
