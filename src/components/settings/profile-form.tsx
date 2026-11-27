'use client';

import { useActionState } from 'react';
import { updateProfile } from '@/app/actions/settings';
import { Button } from '@/components/ui/button';
import { Field, inputClass } from '@/components/ui/field';
import { TIMEZONES } from '@/config/timezones';
import { useT } from '@/i18n/client';

export function ProfileForm({ name, timezone }: { name: string; timezone: string }) {
  const t = useT();
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label={t('auth.name')} htmlFor="name" hint={t('auth.nameHint')}>
        <input id="name" name="name" maxLength={60} defaultValue={name} autoComplete="nickname" className={inputClass()} />
      </Field>
      <Field label={t('set.timezone')} htmlFor="timezone" hint={t('set.timezoneHint')}>
        {/* key: sau khi lưu, React đặt lại form về mặc định; khoá theo giá trị mới để ô chọn không quay về giá trị cũ. */}
        <select key={timezone} id="timezone" name="timezone" defaultValue={timezone} className={inputClass()}>
          {TIMEZONES.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}
        </select>
      </Field>
      <div className="flex items-center gap-3">
        <Button loading={pending}>{t('c.save')}</Button>
        {state?.ok && <span role="status" className="text-sm text-success">{t('c.saved')}</span>}
        {state?.error && <span role="alert" className="text-sm text-danger">{state.error}</span>}
      </div>
    </form>
  );
}
