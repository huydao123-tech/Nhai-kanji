import type { Metadata } from 'next';
import Link from 'next/link';
import { and, desc, eq, sql } from 'drizzle-orm';
import { currentUserId } from '@/auth';
import { buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/card';
import { WidgetPlayer } from '@/components/widget-player';
import { db } from '@/db/client';
import { userMarks, words } from '@/db/schema';
import { T } from '@/i18n/client';
import { displayMeaning } from '@/lib/kanji';

export const metadata: Metadata = { title: 'Widget' };

export default async function WidgetPage() {
  const userId = await currentUserId();
  if (!userId) {
    return <EmptyState title="Đăng nhập để dùng widget" action={<Link href="/login?callbackUrl=/widget" className={buttonClass('primary')}><T k="c.login" /></Link>}>Danh sách từ của widget lưu theo tài khoản.</EmptyState>;
  }
  // Nghĩa riêng của bài (bộ riêng) dùng khi từ chưa có nghĩa Việt.
  const rows = await db
    .select({
      id: words.id, headword: words.headword, reading: words.reading, hanViet: words.hanViet, pitch: words.pitchAccent, meaningEn: words.meaningEn,
      meaningVi: sql<string>`coalesce(nullif(${words.meaningVi}, ''), (select lw.meaning_vi from lesson_words lw where lw.word_id = "words"."id" and lw.meaning_vi <> '' limit 1), '')`,
    })
    .from(userMarks).innerJoin(words, eq(words.id, userMarks.itemId))
    .where(and(eq(userMarks.userId, userId), eq(userMarks.kind, 'widget'), eq(userMarks.itemType, 'word')))
    .orderBy(desc(userMarks.createdAt)).limit(500);
  return <WidgetPlayer items={rows.map((r) => ({ id: r.id, headword: r.headword, reading: r.reading, hanViet: r.hanViet, pitch: r.pitch, meaning: displayMeaning(r).text }))} />;
}
