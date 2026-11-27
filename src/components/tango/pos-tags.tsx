import { cn } from '@/lib/cn';

// Mã từ loại JMdict → nhãn tiếng Việt + màu token pos-*.
const LABEL: [RegExp, string, string][] = [
  [/^n$|^n-/, 'danh từ', 'text-pos-noun'],
  [/^v[15kzs]|^vs|^vk|^vz|^v-unspec/, 'động từ', 'text-pos-verb'],
  [/^adj-i/, 'tính từ い', 'text-pos-adj'],
  [/^adj-na/, 'tính từ な', 'text-pos-adj'],
  [/^adj-no/, 'danh từ + の', 'text-pos-noun'],
  [/^adj-pn/, 'liên thể từ', 'text-pos-adj'],
  [/^adv/, 'phó từ', 'text-pos-plain'],
  [/^exp/, 'cụm từ', 'text-pos-sentence'],
  [/^int/, 'thán từ', 'text-pos-sentence'],
  [/^pn/, 'đại từ', 'text-pos-noun'],
  [/^prt/, 'trợ từ', 'text-pos-plain'],
  [/^conj/, 'liên từ', 'text-pos-plain'],
  [/^ctr/, 'trợ số từ', 'text-pos-plain'],
  [/^aux/, 'trợ động từ', 'text-pos-verb'],
  [/^suf/, 'hậu tố', 'text-pos-plain'],
  [/^pref/, 'tiền tố', 'text-pos-plain'],
  [/^num/, 'số từ', 'text-pos-plain'],
];
const VERB_KIND: [RegExp, string][] = [[/^vt$/, 'tha động từ'], [/^vi$/, 'tự động từ']];

export function posLabels(pos: string[]) {
  const out: { label: string; color: string }[] = [];
  for (const p of pos) {
    const hit = LABEL.find(([re]) => re.test(p));
    if (hit && !out.some((o) => o.label === hit[1])) out.push({ label: hit[1], color: hit[2] });
    const vk = VERB_KIND.find(([re]) => re.test(p));
    if (vk && !out.some((o) => o.label === vk[1])) out.push({ label: vk[1], color: 'text-text-muted' });
  }
  return out.slice(0, 3);
}

export function PosTags({ pos, className }: { pos: string[]; className?: string }) {
  const tags = posLabels(pos);
  if (!tags.length) return null;
  return (
    <span className={cn('flex flex-wrap gap-1', className)}>
      {tags.map((t) => (
        <span key={t.label} className={cn('rounded-md bg-surface-muted px-1.5 py-0.5 text-2xs font-semibold', t.color)}>{t.label}</span>
      ))}
    </span>
  );
}
