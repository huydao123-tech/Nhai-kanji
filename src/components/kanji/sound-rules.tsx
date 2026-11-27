'use client';

import { useRef } from 'react';
import { FINAL_RULES, INITIAL_RULES, type SoundRule } from '@/config/sound-rules';
import { buttonClass } from '@/components/ui/button';

const Table = ({ title, rules }: { title: string; rules: SoundRule[] }) => (
  <section className="flex flex-col gap-1">
    <h3 className="text-sm font-bold">{title}</h3>
    <table className="w-full text-sm">
      <tbody>
        {rules.map((r) => (
          <tr key={r.from} className="border-b border-border align-top last:border-0">
            <td className="w-32 py-1.5 pr-2 font-semibold">{r.from}</td>
            <td className="w-32 py-1.5 pr-2">{r.to}</td>
            <td lang="ja" className="py-1.5 font-jp text-text-muted">{r.ex.join('　')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </section>
);

/** Liên kết "Quy tắc chuyển âm": mở bảng Hán Việt → âm On, kèm ghi chú riêng của chữ nếu đã soạn. */
export function SoundRules({ note }: { note: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="text-sm font-bold text-orange-mark hover:underline"><span className="font-normal">→</span> Quy tắc chuyển âm</button>
      <dialog ref={dialog} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        className="m-auto max-h-[85dvh] w-[44rem] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-border bg-surface p-0 text-text shadow-pop backdrop:bg-black/40">
        <div className="flex flex-col gap-4 p-5">
          <h2 className="text-lg">Quy tắc chuyển âm Hán Việt → âm On</h2>
          {note && <p className="rounded-md border border-warning-border bg-warning-bg p-3 text-sm text-warning-text">{note}</p>}
          <p className="text-sm text-text-muted">Xu hướng thường gặp giúp đoán âm On từ âm Hán Việt; có nhiều ngoại lệ.</p>
          <Table title="Âm cuối" rules={FINAL_RULES} />
          <Table title="Âm đầu" rules={INITIAL_RULES} />
          <button type="button" onClick={() => dialog.current?.close()} className={buttonClass('outline', 'sm', 'self-end')}>Đóng</button>
        </div>
      </dialog>
    </>
  );
}
