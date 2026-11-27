import { NextResponse } from 'next/server';
import { MAX_CHARS, kanjiInfo, kanjiInfoRange } from '@/lib/kanji-info';

// Nét + nghĩa của các chữ, cho trang tạo file luyện viết. ?chars=日月  hoặc  ?level=5&from=1&to=20
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const level = Number(q.get('level'));
  const headers = { 'cache-control': 'public, max-age=3600' };
  if ([1, 2, 3, 4, 5].includes(level)) {
    const from = Math.max(1, Math.floor(Number(q.get('from')) || 1));
    const to = Math.min(from + MAX_CHARS - 1, Math.floor(Number(q.get('to')) || from + 19));
    return NextResponse.json({ kanji: await kanjiInfoRange(level, from, to) }, { headers });
  }
  const chars = [...(q.get('chars') ?? '')].filter((c) => /\p{Script=Han}/u.test(c)).slice(0, MAX_CHARS);
  return NextResponse.json({ kanji: await kanjiInfo(chars) }, { headers });
}
