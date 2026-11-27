import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { RegisterForm } from '@/components/auth/auth-forms';
import { Card } from '@/components/ui/card';
import { T } from '@/i18n/client';
import { safeNext } from '@/lib/safe-next';

export const metadata: Metadata = { title: 'Đăng ký' };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const next = safeNext((await searchParams).callbackUrl);
  if (await auth()) redirect(next);

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-4 pt-8">
      <Card className="flex flex-col gap-4 p-6">
        <div>
          <h1 className="text-xl"><T k="auth.registerTitle" /></h1>
          <p className="text-sm text-text-muted"><T k="auth.registerSub" /></p>
        </div>
        <RegisterForm next={next} />
        <p className="border-t border-border pt-4 text-center text-sm text-text-muted">
          <T k="auth.haveAccount" />{' '}
          <Link href={`/login?callbackUrl=${encodeURIComponent(next)}`} className="font-semibold text-accent hover:underline"><T k="c.login" /></Link>
        </p>
      </Card>
    </div>
  );
}
