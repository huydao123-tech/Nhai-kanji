import type { Metadata } from 'next';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { auth } from '@/auth';
import { ProfileForm } from '@/components/settings/profile-form';
import { ChangePasswordForm, DeleteAccountForm, SignOutEverywhere } from '@/components/settings/security-forms';
import { sessionCount } from '@/app/actions/account';
import { DisplayOptions } from '@/components/shell/display-menu';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { db } from '@/db/client';
import { users } from '@/db/schema';
import { T } from '@/i18n/client';
import { activitySummary } from '@/lib/activity';

export const metadata: Metadata = { title: 'Cài đặt' };

export default async function SettingsPage() {
  const session = await auth();
  const userId = session?.user.id;
  const [[profile], activity, devices] = userId
    ? await Promise.all([db.select({ name: users.name, timezone: users.timezone }).from(users).where(eq(users.id, userId)).limit(1), activitySummary(userId), sessionCount()])
    : [[undefined], null, 0];

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <h1 className="text-xl"><T k="nav.settings" /></h1>
      <Card className="flex flex-col gap-3">
        <h2 className="text-lg"><T k="disp.title" /></h2>
        <DisplayOptions />
      </Card>
      {profile && activity ? (
        <>
          <Card className="flex flex-col gap-3">
            <h2 className="text-lg"><T k="set.profile" /></h2>
            <ProfileForm name={profile.name ?? ''} timezone={profile.timezone} />
          </Card>
          <Card className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {([['set.streak', activity.streak], ['set.best', activity.best], ['set.today', activity.today], ['set.total', activity.total]] as const).map(([k, n]) => (
              <div key={k}>
                <div className="text-xs text-text-muted"><T k={k} /></div>
                <div className="text-xl">{n}</div>
              </div>
            ))}
          </Card>
          <Card className="flex flex-col gap-4">
            <h2 className="text-lg">Bảo mật</h2>
            <ChangePasswordForm />
            <div className="border-t border-border pt-4"><SignOutEverywhere sessions={devices} /></div>
            <div className="border-t border-border pt-4"><DeleteAccountForm /></div>
          </Card>
        </>
      ) : (
        <Card className="flex flex-col items-start gap-3">
          <p className="text-sm text-text-muted"><T k="auth.loginSub" /></p>
          <Link href="/login?callbackUrl=/settings" className={buttonClass('primary')}><T k="c.login" /></Link>
        </Card>
      )}
    </div>
  );
}
