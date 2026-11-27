import { recognize } from '@/lib/recognize';
import { allow, clientIp, tooMany } from '@/lib/rate-limit';

const MAX_STROKES = 40;
const MAX_POINTS = 400;

const isPoint = (p: unknown): p is [number, number] =>
  Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e5);

export async function POST(req: Request) {
  if (!allow(`recognize:${clientIp(req)}`, 120, 60_000)) return tooMany();
  const body = (await req.json().catch(() => null)) as { strokes?: unknown } | null;
  const strokes = body?.strokes;
  if (
    !Array.isArray(strokes) || strokes.length === 0 || strokes.length > MAX_STROKES ||
    !strokes.every((s) => Array.isArray(s) && s.length > 0 && s.length <= MAX_POINTS && s.every(isPoint))
  ) {
    return Response.json({ error: 'Nét vẽ không hợp lệ.' }, { status: 400 });
  }
  return Response.json({ chars: await recognize(strokes as [number, number][][]) });
}
