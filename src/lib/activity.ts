import 'server-only';
import { sql } from 'drizzle-orm';
import { db } from '@/db/client';

/** Điểm mỗi việc. Điểm luyện tập do trình duyệt báo nên có trần mỗi ngày. */
export const XP = { review: 2, seen: 1, examCorrect: 2 } as const;
const DAILY_CAP = 2000;

type Exec = Pick<typeof db, 'execute'>;

/** Cộng XP vào "hôm nay" theo múi giờ của người dùng (không dùng ngày UTC, nếu không streak đứt lúc 7 giờ sáng). */
export async function addXp(userId: string, amount: number, exec: Exec = db) {
  const n = Math.max(0, Math.floor(amount));
  if (!n) return;
  await exec.execute(sql`
    insert into daily_activity (user_id, day, xp)
    select id, (now() at time zone timezone)::date, least(${n}::int, ${DAILY_CAP}::int) from users where id = ${userId}::uuid
    on conflict (user_id, day) do update set xp = least(daily_activity.xp + excluded.xp, ${DAILY_CAP}::int)`);
}

export type Activity = { streak: number; best: number; total: number; today: number };

/** Streak: số ngày liên tiếp có XP, tính tới hôm nay (hoặc hôm qua nếu hôm nay chưa học). */
export async function activitySummary(userId: string): Promise<Activity> {
  const rows = (await db.execute(sql`
    with u as (select id, (now() at time zone timezone)::date as today from users where id = ${userId}::uuid),
    d as (
      select a.day, a.xp, a.day + (row_number() over (order by a.day desc))::int as grp
      from daily_activity a join u on u.id = a.user_id where a.xp > 0 and a.day <= u.today
    ),
    s as (select count(*)::int as n, max(day) as last from d group by grp)
    select
      coalesce((select s.n from s, u where s.last >= u.today - 1 order by s.last desc limit 1), 0)::int as streak,
      coalesce((select max(n) from s), 0)::int as best,
      coalesce((select sum(xp) from d), 0)::int as total,
      coalesce((select d.xp from d, u where d.day = u.today), 0)::int as today`)) as unknown as Activity[];
  return rows[0] ?? { streak: 0, best: 0, total: 0, today: 0 };
}

export const PERIODS = ['week', 'month', 'all'] as const;
export type Period = (typeof PERIODS)[number];
export type RankRow = { rank: number; name: string; xp: number; me: boolean };

/** Bảng xếp hạng: chỉ hiện tên hiển thị (không bao giờ hiện email). Top `limit`, kèm dòng của người xem nếu nằm ngoài. */
export async function leaderboard(period: Period, userId: string | null, limit = 50): Promise<RankRow[]> {
  const from = period === 'week' ? sql`date_trunc('week', now() at time zone 'Asia/Ho_Chi_Minh')::date`
    : period === 'month' ? sql`date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh')::date`
    : sql`'-infinity'::date`;
  return (await db.execute(sql`
    with t as (select user_id, sum(xp)::int as xp from daily_activity where day >= ${from} and xp > 0 group by user_id),
    r as (select user_id, xp, rank() over (order by xp desc)::int as rank, row_number() over (order by xp desc, user_id)::int as pos from t)
    select r.rank, r.xp, coalesce(nullif(trim(u.name), ''), 'Người học ' || upper(left(u.id::text, 4))) as name,
      coalesce(r.user_id = ${userId}::uuid, false) as me
    from r join users u on u.id = r.user_id
    where r.pos <= ${limit}::int or r.user_id = ${userId}::uuid
    order by r.pos`)) as unknown as RankRow[];
}
