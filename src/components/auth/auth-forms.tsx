'use client';

import { useActionState } from 'react';
import { loginAction, registerAction, type AuthFormState } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { Field, inputClass } from '@/components/ui/field';
import { useT } from '@/i18n/client';

function ErrorBox({ state }: { state: AuthFormState }) {
  if (!state?.error) return null;
  return <p role="alert" className="rounded-md bg-danger-soft p-2 text-sm text-danger">{state.error}</p>;
}

export function LoginForm({ next }: { next: string }) {
  const t = useT();
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <ErrorBox state={state} />
      <input type="hidden" name="next" value={next} />
      <Field label={t('auth.email')} htmlFor="email">
        <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state?.email} className={inputClass()} />
      </Field>
      <Field label={t('auth.password')} htmlFor="password">
        <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass()} />
      </Field>
      <Button size="lg" loading={pending} className="w-full">{t('c.login')}</Button>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const t = useT();
  const [state, action, pending] = useActionState(registerAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <ErrorBox state={state} />
      <input type="hidden" name="next" value={next} />
      <Field label={t('auth.name')} htmlFor="name" hint={t('auth.nameHint')}>
        <input id="name" name="name" autoComplete="nickname" maxLength={60} defaultValue={state?.name} className={inputClass()} />
      </Field>
      <Field label={t('auth.email')} htmlFor="email">
        <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state?.email} className={inputClass()} />
      </Field>
      <Field label={t('auth.password')} htmlFor="password" hint={t('auth.passwordHint')}>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className={inputClass()} />
      </Field>
      <Field label={t('auth.confirm')} htmlFor="confirm">
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required className={inputClass()} />
      </Field>
      <Button size="lg" loading={pending} className="w-full">{t('auth.registerTitle')}</Button>
    </form>
  );
}
