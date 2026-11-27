import 'server-only';
import { sql } from 'drizzle-orm';
import { db } from '@/db/client';

import { FORECAST_DAYS, HEAT_WEEKS } from '@/lib/srs-constants';

export type SrsStats = {
  /** Số thẻ đến hạn mỗi ngày, bắt đầu từ hôm nay (thẻ quá hạn tính vào hôm nay). */
  forecast: { day: string; n: number }[];
  /** XP mỗi ngày trong HEAT_WEEKS tuần gần nhất, ngày cũ trước. Bắt đầu từ thứ Hai. */
  heat: { day: string; xp: number }[];
  reviews30: number;
};

/** Ngày tính theo múi giờ của người dùng. */
export async function srsStats(userId: string): Promise<SrsStats> {
  const [forecast, heat, [r]] = await Promise.all([
    db.execute(sql`
      with u as (select timezone tz, (now() at time zone timezone)::date today from users where id = ${userId}::uuid),
      d as (select generate_series(u.today, u.today + ${FORECAST_DAYS - 1}::int, interval '1 day')::date as day from u)
      select to_char(d.day, 'YYYY-MM-DD') as day, count(c.id)::int as n
      from d cross join u
      left join srs_cards c on c.user_id = ${userId}::uuid and greatest((c.due at time zone u.tz)::date, u.today) = d.day
      group by d.day order by d.day`),
    db.execute(sql`
      with u as (select (now() at time zone timezone)::date today from users where id = ${userId}::uuid),
      d as (select generate_series(date_trunc('week', u.today)::date - ${(HEAT_WEEKS - 1) * 7}::int, u.today, interval '1 day')::date as day from u)
      select to_char(d.day, 'YYYY-MM-DD') as day, coalesce(a.xp, 0)::int as xp
      from d left join daily_activity a on a.user_id = ${userId}::uuid and a.day = d.day order by d.day`),
    db.execute(sql`select count(*)::int as n from srs_reviews where user_id = ${userId}::uuid and reviewed_at > now() - interval '30 days'`),
  ]) as unknown as [{ day: string; n: number }[], { day: string; xp: number }[], { n: number }[]];
  return { forecast, heat, reviews30: r?.n ?? 0 };
}
