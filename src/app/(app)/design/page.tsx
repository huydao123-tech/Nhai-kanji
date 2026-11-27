// Bảng primitives để soát token và component. Không index.
import type { Metadata } from 'next';
import tokens from '../../../../replica/design/tokens.json';
import { KanjiCell } from '@/components/kanji/kanji-cell';
import { Badge, LevelBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, EmptyState } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Design', robots: { index: false } };

const VARIANTS = ['primary', 'cta', 'highlight', 'outline', 'ghost', 'danger'] as const;
// Liệt kê class đầy đủ để Tailwind quét được.
const TYPE_CLASS = {
  '2xs': 'text-2xs', xs: 'text-xs', sm: 'text-sm', base: 'text-base', lg: 'text-lg',
  xl: 'text-xl', '2xl': 'text-2xl', display: 'text-display', glyph: 'text-glyph',
};
const SAMPLE = [
  { char: '日', hanViet: ['nhật'], meaning: 'ngày', level: 5 },
  { char: '会', hanViet: ['hội'], meaning: 'gặp', level: 4 },
  { char: '術', hanViet: ['thuật'], meaning: 'kỹ thuật', level: 3 },
  { char: '総', hanViet: ['tổng'], meaning: 'tổng', level: 2 },
  { char: '鬱', hanViet: ['uất'], meaning: 'u uất', level: 1 },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col gap-4">
      <h2 className="text-lg">{title}</h2>
      {children}
    </Card>
  );
}

export default function DesignPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl">Design system</h1>

      <Section title="Màu">
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2">
          {Object.keys(tokens.color).map((name) => (
            <li key={name} className="flex items-center gap-2 text-xs">
              <span className="size-8 shrink-0 rounded-md border border-border" style={{ background: `var(--${name})` }} />
              <span className="truncate">{name}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Chữ">
        {Object.entries(TYPE_CLASS).map(([k, cls]) => (
          <div key={k} className={cls}>
            <span className="text-xs text-text-subtle">{k} · </span>Kanji 漢字 Tiếng Việt
          </div>
        ))}
      </Section>

      <Section title="Button">
        {(['sm', 'md', 'lg'] as const).map((size) => (
          <div key={size} className="flex flex-wrap gap-2">
            {VARIANTS.map((v) => <Button key={v} variant={v} size={size}>{v}</Button>)}
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button loading>Đang lưu</Button>
          <Button disabled>Disabled</Button>
        </div>
      </Section>

      <Section title="Badge">
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((l) => <LevelBadge key={l} level={l} />)}
          <Badge>Beta</Badge>
          <Badge>EN</Badge>
        </div>
      </Section>

      <Section title="KanjiCell">
        <div className="grid w-80 grid-cols-5 gap-2">
          {SAMPLE.map((k) => <KanjiCell key={k.char} k={k} />)}
        </div>
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        <Card variant="practice" className="flex flex-col items-center gap-3">
          <span className="font-jp text-glyph">学</span>
          <span className="text-on-practice-muted">Card practice</span>
        </Card>
        <EmptyState title="EmptyState" action={<Button>Hành động</Button>}>Mô tả ngắn.</EmptyState>
      </div>
    </div>
  );
}
