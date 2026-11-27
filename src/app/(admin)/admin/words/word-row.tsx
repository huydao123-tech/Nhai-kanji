'use client';

import { useState, useTransition } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { inputClass } from '@/components/ui/field';

type Props = { id: string; headword: string; reading: string; meaningEn: string; meaningVi: string; hanViet: string; level: number | null };

/** Một dòng sửa nhanh: Enter để lưu, ô đổi màu khi có thay đổi chưa lưu. */
export function WordRow(w: Props) {
  const [vi, setVi] = useState(w.meaningVi);
  const [hv, setHv] = useState(w.hanViet);
  const [saved, setSaved] = useState({ vi: w.meaningVi, hv: w.hanViet });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const dirty = vi !== saved.vi || hv !== saved.hv;

  const save = () =>
    start(async () => {
      if (!dirty) return;
      setError(null);
      try {
        const res = await fetch('/api/admin/word', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id: w.id, meaningVi: vi, hanViet: hv }),
        });
        const r = (await res.json()) as { ok?: boolean; error?: string };
        if (r.ok) setSaved({ vi, hv });
        else setError(r.error ?? 'Không lưu được.');
      } catch {
        setError('Không lưu được, thử lại.');
      }
    });
  const onKey = (e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); save(); } };

  return (
    <tr className="border-b border-border align-top last:border-0">
      <td className="py-2 pr-3">
        <div lang="ja" className="font-jp text-lg leading-tight">{w.headword}</div>
        {w.reading !== w.headword && <div lang="ja" className="font-jp text-xs text-text-muted">{w.reading}</div>}
      </td>
      <td className="py-2 pr-3 text-xs text-text-muted">{w.meaningEn}</td>
      <td className="py-2 pr-3">
        <input aria-label={`Hán Việt của ${w.headword}`} value={hv} onChange={(e) => setHv(e.target.value)} onKeyDown={onKey} onBlur={save}
          className={inputClass(`h-8 py-1 uppercase ${hv !== saved.hv ? 'border-warning-border bg-warning-bg' : ''}`)} />
      </td>
      <td className="py-2 pr-3">
        <input aria-label={`Nghĩa tiếng Việt của ${w.headword}`} value={vi} onChange={(e) => setVi(e.target.value)} onKeyDown={onKey} onBlur={save}
          placeholder="Nghĩa tiếng Việt" className={inputClass(`h-8 py-1 ${vi !== saved.vi ? 'border-warning-border bg-warning-bg' : ''}`)} />
        {error && <p role="alert" className="mt-1 text-xs text-danger">{error}</p>}
      </td>
      <td className="w-6 py-3">
        {pending ? <Loader2 className="size-4 animate-spin text-text-subtle" aria-label="Đang lưu" /> : saved.vi && !dirty ? <Check className="size-4 text-success" aria-label="Đã lưu" /> : null}
      </td>
    </tr>
  );
}
