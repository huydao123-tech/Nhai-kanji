import { NextResponse } from 'next/server';
import { analyze, furiganaText } from '@/lib/analyze';
import { allow, clientIp, tooMany } from '@/lib/rate-limit';

const MAX = { tokens: 200, furigana: 4000 } as const;

// Phân tích câu (tách từ, từ loại) hoặc thêm furigana cho đoạn văn. Chạy cục bộ bằng kuromoji + IPADIC.
export async function POST(req: Request) {
  if (!allow(`sentence:${clientIp(req)}`, 30, 60_000)) return tooMany();
  const body = (await req.json().catch(() => null)) as { text?: unknown; mode?: unknown } | null;
  const mode = body?.mode === 'furigana' ? 'furigana' : 'tokens';
  const text = typeof body?.text === 'string' ? body.text.normalize('NFC') : '';
  if (!text.trim() || text.length > MAX[mode]) return NextResponse.json({ error: 'invalid' }, { status: 400 });
  return NextResponse.json(mode === 'furigana' ? { text: await furiganaText(text) } : { tokens: await analyze(text.trim()) });
}
