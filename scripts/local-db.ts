// Postgres cục bộ cho dev khi chưa có Supabase: PGlite (Postgres chạy WASM, lưu ở .data/pglite) mở qua cổng TCP.
// Chỉ MỘT tiến trình được mở thư mục PGlite, nên app, worker của Next và script đều kết nối qua cổng này
// bằng postgres-js như với Postgres thật.
import { mkdirSync } from 'node:fs';
import { connect } from 'node:net';
import { resolve } from 'node:path';

export const LOCAL_PORT = Number(process.env.LOCAL_DB_PORT ?? 54329);
export const LOCAL_URL = `postgres://postgres:postgres@127.0.0.1:${LOCAL_PORT}/postgres`;

const portOpen = (port: number) =>
  new Promise<boolean>((done) => {
    const s = connect({ port, host: '127.0.0.1' });
    s.once('connect', () => { s.destroy(); done(true); });
    s.once('error', () => done(false));
  });

export async function startLocalDb() {
  const { PGlite } = await import('@electric-sql/pglite');
  const { pg_trgm } = await import('@electric-sql/pglite/contrib/pg_trgm');
  const { PGLiteSocketServer } = await import('@electric-sql/pglite-socket');
  const dir = resolve(process.cwd(), process.env.PGLITE_DIR ?? '.data/pglite');
  mkdirSync(dir, { recursive: true });
  const pg = await PGlite.create(dir, { extensions: { pg_trgm } });
  const server = new PGLiteSocketServer({ db: pg, port: LOCAL_PORT, maxConnections: 32 });
  await server.start();
  return {
    url: LOCAL_URL,
    stop: async () => { await server.stop(); await pg.close(); },
  };
}

/**
 * Cho script: nếu chưa có DATABASE_URL thì dùng Postgres cục bộ, đang chạy (npm run dev) thì nối vào,
 * chưa chạy thì tự bật tạm và tắt khi xong.
 */
export async function ensureDatabase(): Promise<() => Promise<void>> {
  if (process.env.DATABASE_URL) return async () => {};
  process.env.DATABASE_URL = LOCAL_URL;
  process.env.DB_POOL_MAX = '1';
  if (await portOpen(LOCAL_PORT)) return async () => {};
  const db = await startLocalDb();
  return db.stop;
}
