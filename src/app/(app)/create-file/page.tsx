import type { Metadata } from 'next';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { PRINT_GROUPS, PRINT_TEMPLATES } from '@/config/print-templates';
import { T } from '@/i18n/client';

export const metadata: Metadata = { title: 'Tạo file luyện viết', description: 'Mẫu in A4: luyện viết kanji, từ vựng, chép đoạn văn. In hoặc lưu PDF.' };

const SAMPLE: Record<string, string> = {
  'stroke-order': '永', 'big-char': '日', 'kanji-sheet': '学', vocab: '学校', 'vocab-check': '✓', 'reading-to-kanji': 'がく', passage: '文', furigana: 'ふり', genko: '田',
};

export default function CreateFilePage() {
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h1 className="text-xl"><T k="nav.print" /></h1>
        <p className="text-sm text-text-muted">Chọn mẫu, xem trước đúng trang A4, tuỳ chỉnh rồi in hoặc lưu PDF (hộp thoại in của trình duyệt → “Lưu dưới dạng PDF”).</p>
      </Card>
      {PRINT_GROUPS.map((g) => (
        <section key={g.kind} className="flex flex-col gap-3">
          <h2 className="rounded-md bg-band-1 px-3 py-2 text-base text-on-band">{g.label}</h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {PRINT_TEMPLATES.filter((t) => t.kind === g.kind).map((t) => (
              <li key={t.id}>
                <Link href={`/create-file/${t.id}`} className="flex h-full gap-4 rounded-lg border border-border bg-surface p-4 shadow-card hover:border-accent">
                  <span aria-hidden lang="ja" className="grid h-24 w-17 shrink-0 place-items-center rounded border border-border-strong bg-white font-jp text-2xl text-slate-400 shadow-card">{SAMPLE[t.id]}</span>
                  <span className="flex flex-col gap-1"><span className="font-semibold">{t.title}</span><span className="text-sm text-text-muted">{t.desc}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
