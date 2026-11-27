'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { saveKanji, type SaveKanjiInput } from '@/app/actions/admin-kanji';
import type { ComponentRole } from '@/db/schema';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, inputClass } from '@/components/ui/field';

const ROLE_LABEL: Record<ComponentRole, string> = { meaning: 'Gợi nghĩa', sound: 'Gợi âm', part: 'Hình' };
const splitHv = (s: string) => s.split(/[,、]/).map((x) => x.trim()).filter(Boolean);

export function KanjiEditor({ initial, nextChar }: { initial: SaveKanjiInput; nextChar: string | null }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [hvText, setHvText] = useState(initial.hanViet.join(', '));
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [saving, startSave] = useTransition();

  const set = <K extends keyof SaveKanjiInput>(key: K, value: SaveKanjiInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setPart = (i: number, patch: Partial<SaveKanjiInput['components'][number]>) =>
    set('components', form.components.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  const save = (goNext: boolean) =>
    startSave(async () => {
      setMsg(null);
      const r = await saveKanji({ ...form, hanViet: splitHv(hvText) });
      if (!r.ok) return setMsg({ tone: 'err', text: r.error });
      if (goNext && nextChar) router.push(`/admin/kanji/${encodeURIComponent(nextChar)}`);
      else setMsg({ tone: 'ok', text: 'Đã lưu.' });
    });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        save(false);
      }}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
          e.preventDefault();
          save(false);
        }
      }}
    >
      <Card className="flex flex-col gap-4">
        <h2 className="text-lg">Nội dung</h2>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Âm Hán Việt" htmlFor="hv" hint="Ngăn bằng dấu phẩy. Âm đầu tiên là âm chính, hiện ở tiêu đề.">
            <input id="hv" value={hvText} onChange={(e) => setHvText(e.target.value)} className={inputClass()} />
          </Field>
          <Field label="Nghĩa tiếng Việt" htmlFor="meaning" hint="Ngắn gọn, ngăn bằng dấu phẩy.">
            <input id="meaning" value={form.meaningVi} onChange={(e) => set('meaningVi', e.target.value)} maxLength={200} className={inputClass()} />
          </Field>
        </div>

        <Field label="Gợi ý cách nhớ" htmlFor="mnemonic">
          <textarea id="mnemonic" rows={3} value={form.mnemonicVi} onChange={(e) => set('mnemonicVi', e.target.value)} maxLength={1000} className={inputClass('resize-y')} />
        </Field>

        <Field label="Ghi chú cách đọc" htmlFor="rule" hint="Không bắt buộc. Ví dụ: phần gợi âm, quy luật On.">
          <textarea id="rule" rows={2} value={form.readingRuleVi} onChange={(e) => set('readingRuleVi', e.target.value)} maxLength={600} className={inputClass('resize-y')} />
        </Field>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-semibold">Chiết tự</legend>
          {form.components.length === 0 && <p className="text-sm text-text-subtle">Chưa có bộ phận. Chữ tượng hình đơn có thể để trống.</p>}
          {form.components.map((c, i) => (
            <div key={i} className="grid grid-cols-[56px_110px_1fr_auto] items-center gap-2">
              <input aria-label={`Bộ phận ${i + 1}`} value={c.part} onChange={(e) => setPart(i, { part: e.target.value })} className={inputClass('px-0 text-center font-jp text-lg')} />
              <select aria-label={`Vai trò bộ phận ${i + 1}`} value={c.role} onChange={(e) => setPart(i, { role: e.target.value as ComponentRole })} className={inputClass('px-2')}>
                {(Object.keys(ROLE_LABEL) as ComponentRole[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>
              <input aria-label={`Ghi chú bộ phận ${i + 1}`} value={c.noteVi} onChange={(e) => setPart(i, { noteVi: e.target.value })} placeholder="vd: bộ Nhân đứng, người" className={inputClass()} />
              <Button type="button" size="sm" variant="ghost" onClick={() => set('components', form.components.filter((_, j) => j !== i))} aria-label={`Xoá bộ phận ${i + 1}`}>
                <Trash2 aria-hidden />
              </Button>
            </div>
          ))}
          {form.components.length < 8 && (
            <Button type="button" size="sm" variant="outline" className="self-start" onClick={() => set('components', [...form.components, { part: '', role: 'part', noteVi: '' }])}>
              <Plus aria-hidden /> Thêm bộ phận
            </Button>
          )}
        </fieldset>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.published} onChange={(e) => set('published', e.target.checked)} className="size-4 accent-(--accent)" />
          Hiện trên trang công khai
        </label>
      </Card>

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface/95 p-3 shadow-raised backdrop-blur">
        <p role="status" className={msg?.tone === 'err' ? 'text-sm text-danger' : 'text-sm text-text-muted'}>
          {msg?.text ?? 'Ctrl+S để lưu.'}
        </p>
        <div className="ml-auto flex gap-2">
          {nextChar && (
            <Button type="button" variant="outline" onClick={() => save(true)} disabled={saving}>
              Lưu và sang <span className="font-jp">{nextChar}</span>
            </Button>
          )}
          <Button type="submit" loading={saving}>Lưu</Button>
        </div>
      </div>
    </form>
  );
}
