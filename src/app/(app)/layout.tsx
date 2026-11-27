import { AppHeader } from '@/components/shell/app-header';
import { AppSidebar } from '@/components/shell/app-sidebar';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppHeader />
      <AppSidebar />
      <div className="pt-(--header-h) pb-16 md:pb-0 md:pl-(--sidebar-w) print:p-0">
        <main className="mx-auto w-full max-w-(--content-max) px-4 py-6 md:px-6">{children}</main>
        <footer className="print:hidden mx-auto max-w-(--content-max) px-4 pb-8 text-xs text-text-subtle md:px-6">
          Dữ liệu kanji:{' '}
          <a className="underline" href="https://www.edrdg.org/wiki/index.php/KANJIDIC_Project">KANJIDIC2</a> (EDRDG, CC BY-SA 4.0).
          Nét viết, cấu tạo chữ: <a className="underline" href="https://kanjivg.tagaini.net">KanjiVG</a> (Ulrich Apel, CC BY-SA 3.0).
          Từ vựng: <a className="underline" href="https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project">JMdict</a> (EDRDG, CC BY-SA 4.0),{' '}
          <a className="underline" href="https://github.com/evanclan/OpenJLPT">OpenJLPT</a> (CC BY-SA 4.0).
          Câu ví dụ: <a className="underline" href="https://tatoeba.org">Tatoeba</a> (CC BY 2.0 FR).
          Danh sách JLPT: Jonathan Waller (tanos.co.uk, CC BY).
        </footer>
      </div>
    </>
  );
}
