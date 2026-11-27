import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { activitySummary } from '@/lib/activity';

// Menu tài khoản (client) đọc phiên ở đây, để các trang nội dung vẫn dựng tĩnh được.
export async function GET() {
  const session = await auth();
  const user = session && {
    name: session.user.name, email: session.user.email, image: session.user.image, role: session.user.role, locale: session.user.locale,
    ...(await activitySummary(session.user.id)),
  };
  return NextResponse.json(user ? { user } : null, { headers: { 'cache-control': 'private, no-store' } });
}
