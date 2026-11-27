// Chạy các file src/db/migrations/*.sql chưa chạy, theo thứ tự tên. Mỗi file một transaction.
//   npm run db:migrate
import './load-env';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const { ensureDatabase } = await import('./local-db');
const stopLocalDb = await ensureDatabase();
const { getConn } = await import('../src/db/client');
const conn = getConn();
const dir = join(process.cwd(), 'src/db/migrations');

await conn.exec(
  'create table if not exists _migrations (name text primary key, applied_at timestamptz not null default now());' +
    'alter table _migrations enable row level security;',
);
const done = new Set((await conn.query<{ name: string }>('select name from _migrations')).map((r) => r.name));

let n = 0;
for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
  if (done.has(file)) continue;
  if (!/^[\w.-]+$/.test(file)) throw new Error(`Tên file migration không hợp lệ: ${file}`);
  const body = readFileSync(join(dir, file), 'utf8');
  await conn.exec(`begin;\n${body}\ninsert into _migrations(name) values ('${file}');\ncommit;`);
  console.log(`✓ ${file}`);
  n++;
}
console.log(n ? `Đã chạy ${n} migration.` : "Không có migration mới.");
await conn.close();
await stopLocalDb();
