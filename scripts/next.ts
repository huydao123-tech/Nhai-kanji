// npm run dev / npm run build: có DATABASE_URL (Supabase) thì chạy thẳng `next <lệnh>`;
// chưa có thì dùng Postgres cục bộ (PGlite) — bật mới, hoặc dùng lại nếu đang chạy (vd. build khi dev đang mở).
// Build cần DB vì các trang nội dung (bộ thủ…) được dựng tĩnh lúc build.
import './load-env';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const [command = 'dev', ...args] = process.argv.slice(2);
const hadUrl = Boolean(process.env.DATABASE_URL);
const { ensureDatabase } = await import('./local-db');
const stopDb = await ensureDatabase();
if (!hadUrl) console.log(`DB cục bộ (PGlite): ${process.env.DATABASE_URL}`);

const nextBin = resolve(process.cwd(), 'node_modules/next/dist/bin/next');
const next = spawn(process.execPath, [nextBin, command, ...args], { stdio: 'inherit', env: process.env });

const shutdown = async (code: number) => {
  await stopDb().catch(() => {});
  process.exit(code);
};
next.on('exit', (code) => shutdown(code ?? 0));
for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => { next.kill(sig); });
