// Kết nối DB dùng chung cho app và script, luôn qua giao thức Postgres (postgres-js).
//   Có DATABASE_URL: Supabase/Postgres thật.
//   Dev chưa có Supabase: `npm run dev` tự bật PGlite qua TCP và đặt DATABASE_URL (xem scripts/local-db.ts).
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

export type DB = PostgresJsDatabase<typeof schema>;

type Conn = {
  db: DB;
  exec: (sql: string) => Promise<void>;
  query: <T>(sql: string) => Promise<T[]>;
  close: () => Promise<void>;
};

function connect(): Conn {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Thiếu DATABASE_URL. Chạy `npm run dev` (tự bật DB cục bộ) hoặc điền DATABASE_URL trong .env.local.');
  // prepare: false và max_pipeline: 1 để chạy được qua Transaction pooler (6543) của Supabase: gửi dồn nhiều truy vấn
  // trên một kết nối qua pooler đó bị treo. Session pooler (5432) chạy được cả hai kiểu.
  const sql = postgres(url, { prepare: false, max_pipeline: 1, max: Number(process.env.DB_POOL_MAX ?? 5), onnotice: () => {} });
  return {
    db: drizzle(sql, { schema }),
    exec: async (text) => { await sql.unsafe(text); },
    query: async <T,>(text: string) => (await sql.unsafe(text)) as unknown as T[],
    close: () => sql.end(),
  };
}

// Tạo client khi dùng lần đầu (import không ném lỗi lúc build), giữ một client qua các lần HMR.
const g = globalThis as unknown as { __conn?: Conn };
export const getConn = () => (g.__conn ??= connect());

export const db: DB = new Proxy({} as DB, {
  get(_, prop) {
    const real = getConn().db as unknown as Record<PropertyKey, unknown>;
    const v = real[prop];
    return typeof v === 'function' ? v.bind(real) : v;
  },
  getPrototypeOf: () => Object.getPrototypeOf(getConn().db),
});
