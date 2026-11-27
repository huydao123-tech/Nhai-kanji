'use client';

import { useImperativeHandle, useRef, useState, useTransition, type Ref } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { sendFeedback } from '@/app/actions/feedback';
import { Button, buttonClass } from '@/components/ui/button';
import { inputClass } from '@/components/ui/field';
import { useT } from '@/i18n/client';

export type FeedbackHandle = { open: (about?: string, item?: { type: 'word' | 'kanji' | 'lesson'; id: string }) => void };

/** Hộp thoại góp ý sửa lỗi. Mở bằng ref để một hộp dùng chung cho nhiều nút. */
export function FeedbackDialog({ ref }: { ref: Ref<FeedbackHandle> }) {
  const t = useT();
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [about, setAbout] = useState('');
  const [item, setItem] = useState<{ type: 'word' | 'kanji' | 'lesson'; id: string } | undefined>();
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'sent' | 'login' | 'limit' | 'error'>('idle');
  const [pending, start] = useTransition();

  useImperativeHandle(ref, () => ({
    open: (a = '', i) => { setAbout(a); setItem(i); setState('idle'); dialog.current?.showModal(); },
  }));

  const send = () => start(async () => {
    const r = await sendFeedback({ message: about ? `[${about}] ${text}` : text, page: path, itemType: item?.type, itemId: item?.id }).catch(() => ({ ok: false, error: undefined }));
    if (r.ok) { setText(''); setState('sent'); }
    else setState(r.error === 'login' || r.error === 'limit' ? r.error : 'error');
  });

  return (
    <dialog ref={dialog} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      className="m-auto w-[28rem] max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-surface p-0 text-text shadow-pop backdrop:bg-black/40">
      <div className="flex flex-col gap-3 p-5">
        <h2 className="text-lg">Góp ý sửa lỗi {about && <span lang="ja" className="font-jp text-accent">{about}</span>}</h2>
        {state === 'sent' ? <p role="status" className="text-sm text-success">Đã gửi. Cảm ơn bạn đã góp ý.</p> : (
          <>
            <textarea rows={4} maxLength={3800} value={text} onChange={(e) => setText(e.target.value)} aria-label="Nội dung góp ý" placeholder="Sai ở đâu, nên sửa thế nào?" className={inputClass()} />
            {state === 'login' && <p role="alert" className="text-sm"><Link href={`/login?callbackUrl=${encodeURIComponent(path)}`} className="text-accent underline">{t('c.login')}</Link> để gửi góp ý.</p>}
            {state === 'limit' && <p role="alert" className="text-sm text-danger">Bạn đã gửi nhiều góp ý trong giờ này, thử lại sau.</p>}
            {state === 'error' && <p role="alert" className="text-sm text-danger">Không gửi được, thử lại.</p>}
          </>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => dialog.current?.close()} className={buttonClass('ghost', 'sm')}>{t('c.close')}</button>
          {state !== 'sent' && <Button size="sm" loading={pending} disabled={!text.trim()} onClick={send}>Gửi</Button>}
        </div>
      </div>
    </dialog>
  );
}
