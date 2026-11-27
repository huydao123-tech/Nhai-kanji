import 'server-only';

// Giới hạn số lần gọi theo IP trong một cửa sổ thời gian. Đếm trong bộ nhớ của tiến trình:
// đủ chặn gọi dồn từ một máy; chạy nhiều tiến trình (serverless) thì mỗi tiến trình đếm riêng.
type Bucket = { n: number; reset: number };
const g = globalThis as unknown as { __rate?: Map<string, Bucket> };
const buckets = (g.__rate ??= new Map());

export function clientIp(req: Request) {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'local';
}

/** true nếu còn được gọi. */
export function allow(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 10_000) for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || b.reset < now) { buckets.set(key, { n: 1, reset: now + windowMs }); return true; }
  b.n++;
  return b.n <= limit;
}

/** Phản hồi 429 kèm thời gian chờ. */
export function tooMany() {
  return Response.json({ error: 'Gọi quá nhiều, thử lại sau ít phút.' }, { status: 429, headers: { 'retry-after': '60' } });
}
