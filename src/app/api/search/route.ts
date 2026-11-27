import { auth } from '@/auth';
import { searchGrammar, searchKanji, searchWords } from '@/lib/search';
import { allow, clientIp, tooMany } from '@/lib/rate-limit';

export async function GET(req: Request) {
  if (!allow(`search:${clientIp(req)}`, 120, 60_000)) return tooMany();
  const params = new URL(req.url).searchParams;
  const q = params.get('q') ?? '';
  const type = params.get('type');
  if (type === 'word') {
    // Người đã đăng nhập tìm được cả bộ từ không công khai: kết quả đó không cache chung.
    const loggedIn = Boolean((await auth())?.user?.id);
    const items = await searchWords(q, loggedIn);
    return Response.json({ items }, { headers: { 'cache-control': loggedIn ? 'private, no-store' : 'public, max-age=60, s-maxage=300' } });
  }
  const items = type === 'grammar' ? await searchGrammar(q) : await searchKanji(q);
  return Response.json({ items }, { headers: { 'cache-control': 'public, max-age=60, s-maxage=300' } });
}
