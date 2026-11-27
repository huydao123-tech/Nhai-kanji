'use client';

import { useActionState, useState, useTransition } from 'react';
import { changePassword, deleteAccount, signOutEverywhere } from '@/app/actions/account';
import { Button } from '@/components/ui/button';
import { Field, inputClass } from '@/components/ui/field';

const Msg = ({ state }: { state: { ok?: string; error?: string } | undefined }) =>
  state?.ok ? <p role="status" className="text-sm text-success">{state.ok}</p>
    : state?.error ? <p role="alert" className="text-sm text-danger">{state.error}</p> : null;

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <Field label="Mật khẩu hiện tại" htmlFor="pw-current">
        <input id="pw-current" name="current" type="password" autoComplete="current-password" required className={inputClass()} />
      </Field>
      <Field label="Mật khẩu mới" htmlFor="pw-new" hint="Ít nhất 8 ký tự. Các thiết bị khác sẽ bị đăng xuất.">
        <input id="pw-new" name="password" type="password" autoComplete="new-password" minLength={8} required className={inputClass()} />
      </Field>
      <Field label="Nhập lại mật khẩu mới" htmlFor="pw-confirm">
        <input id="pw-confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required className={inputClass()} />
      </Field>
      <div className="flex flex-wrap items-center gap-3"><Button loading={pending}>Đổi mật khẩu</Button><Msg state={state} /></div>
    </form>
  );
}

export function SignOutEverywhere({ sessions }: { sessions: number }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-text-muted">Đang đăng nhập trên {sessions} thiết bị / trình duyệt.</p>
      <Button variant="outline" size="sm" loading={pending} onClick={() => start(() => signOutEverywhere())}>Đăng xuất mọi thiết bị</Button>
    </div>
  );
}

export function DeleteAccountForm() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(deleteAccount, undefined);
  if (!open) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-text-muted">Xoá tài khoản cùng thẻ ôn tập, sổ tay, bài làm và điểm XP.</p>
        <Button variant="ghost" size="sm" className="text-danger" onClick={() => setOpen(true)}>Xoá tài khoản…</Button>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-3 rounded-md border border-danger/40 bg-danger-soft/40 p-3">
      <p className="text-sm font-semibold text-danger">Không hoàn tác được: mọi dữ liệu học của tài khoản này bị xoá vĩnh viễn.</p>
      <Field label="Mật khẩu" htmlFor="del-pw">
        <input id="del-pw" name="current" type="password" autoComplete="current-password" required className={inputClass()} />
      </Field>
      <Field label="Gõ XOÁ để xác nhận" htmlFor="del-confirm">
        <input id="del-confirm" name="confirmText" autoComplete="off" required className={inputClass()} />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="danger" loading={pending}>Xoá vĩnh viễn</Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Huỷ</Button>
        <Msg state={state} />
      </div>
    </form>
  );
}
