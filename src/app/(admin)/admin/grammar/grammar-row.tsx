'use client';

import { useState, useTransition } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { inputClass } from '@/components/ui/field';

type Props = { id: string; pattern: string; formation: string; meaningEn: string; notesEn: string; meaningVi: string; explanationVi: string; href: string };

/** Một mẫu: sửa nghĩa + giải thích tiếng Việt. Lưu khi rời ô hoặc Ctrl+Enter. */
export function GrammarRow(p: Props) {
  const [vi, setVi] = useState(p.meaningVi);
  const [ex, setEx] = useState(p.explanationVi);
  const [saved, setSaved] = useState({ vi: p.meaningVi, ex: p.explanationVi });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const dirty = vi !== saved.vi || ex !== saved.ex;

  const save = () =>
    start(async () => {
      if (!dirty) return;
      setError(null);
      try {
        const res = await fetch('/api/admin/grammar', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id: p.id, meaningVi: vi, explanationVi: ex }),
        });
        const r = (await res.json()) as { ok?: boolean; error?: string };
        if (r.ok) setSaved({ vi, ex }); else setError(r.error ?? 'Không lưu được.');
      } catch {
        setError('Không lưu được, thử lại.');
      }
    });
  const onKey = (e: React.KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); save(); } };

  return (
    <tr className="border-b border-border align-top last:border-0">
      <td className="py-2 pr-3">
        <a href={p.href} target="_blank" lang="ja" className="font-jp text-base font-semibold text-accent hover:underline">{p.pattern}</a>
        <div className="text-xs text-text-subtle">{p.formation}</div>
      </td>
      <td className="py-2 pr-3 text-xs text-text-muted">
        <div className="font-semibold text-text">{p.meaningEn}</div>
        {p.notesEn && <div className="mt-1 line-clamp-3">{p.notesEn}</div>}
      </td>
      <td className="py-2 pr-3">
        <div className="flex flex-col gap-1.5">
          <input aria-label={`Nghĩa tiếng Việt của ${p.pattern}`} value={vi} onChange={(e) => setVi(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } }}
            placeholder="Nghĩa tiếng Việt" className={inputClass(`h-8 py-1 ${vi !== saved.vi ? 'border-warning-border bg-warning-bg' : ''}`)} />
          <textarea aria-label={`Giải thích tiếng Việt của ${p.pattern}`} value={ex} onChange={(e) => setEx(e.target.value)} onBlur={save} onKeyDown={onKey} rows={2}
            placeholder="Lưu ý / cách dùng (không bắt buộc)" className={inputClass(`resize-y py-1 ${ex !== saved.ex ? 'border-warning-border bg-warning-bg' : ''}`)} />
          {error && <p role="alert" className="text-xs text-danger">{error}</p>}
        </div>
      </td>
      <td className="w-6 py-3">
        {pending ? <Loader2 className="size-4 animate-spin text-text-subtle" aria-label="Đang lưu" /> : saved.vi && !dirty ? <Check className="size-4 text-success" aria-label="Đã lưu" /> : null}
      </td>
    </tr>
  );
}
