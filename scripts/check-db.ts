// Kiểm tra nhanh DB: số kanji, bộ thủ, thẻ ôn tập.
import './load-env';
const { ensureDatabase } = await import('./local-db');
const stop = await ensureDatabase();
const { getConn } = await import('../src/db/client');
const conn = getConn();
console.log(await conn.query(`select (select count(*) from kanji)::int kanji, (select count(*) from radicals)::int radicals, (select count(*) from users)::int users, (select count(*) from srs_cards)::int cards, (select count(*) from srs_reviews)::int reviews`));
await conn.close();
await stop();
