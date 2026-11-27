import 'server-only';
import { and, eq, isNotNull } from 'drizzle-orm';
import { db } from '@/db/client';
import { kanji } from '@/db/schema';
import { strokePaths } from '@/lib/kanji';
import { pathPoints, resample, type Pt } from '@/lib/strokes';

// Nhận dạng chữ vẽ tay bằng so khớp với nét KanjiVG: mỗi nét tóm tắt thành K điểm cách đều theo chiều dài,
// sau khi đưa cả chữ về khung vuông đơn vị. Không cần mô hình hay dịch vụ ngoài.
type Ref = { char: string; strokes: Pt[][] };
const K = 5;

/** Đưa cả chữ về khung đơn vị: giữ tỉ lệ, căn giữa. */
function normalize(strokes: Pt[][]): Pt[][] {
  const all = strokes.flat();
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const w = Math.max(...xs) - minX, h = Math.max(...ys) - minY;
  const s = Math.max(w, h) || 1;
  const offX = (s - w) / 2, offY = (s - h) / 2;
  return strokes.map((st) => resample(st, K).map(([x, y]) => [(x - minX + offX) / s, (y - minY + offY) / s] as Pt));
}

const strokeDist = (a: Pt[], b: Pt[]) => a.reduce((sum, p, k) => sum + Math.hypot(p[0] - b[k][0], p[1] - b[k][1]), 0) / K;

let refs: Promise<Ref[]> | null = null;
const loadRefs = () =>
  (refs ??= db
    .select({ char: kanji.char, svg: kanji.kanjivgSvg })
    .from(kanji)
    .where(and(eq(kanji.published, true), isNotNull(kanji.jlptLevel)))
    .then((rows) =>
      rows
        .map((r) => ({ char: r.char, paths: strokePaths(r.svg) }))
        .filter((r) => r.paths.length)
        .map((r) => ({ char: r.char, strokes: normalize(r.paths.map(pathPoints)) })),
    )
    .catch((e) => { refs = null; throw e; }));

const MISSING = 0.14;

function score(user: Pt[][], ref: Pt[][]) {
  const n = Math.min(user.length, ref.length);
  let ordered = 0;
  for (let i = 0; i < n; i++) ordered += strokeDist(user[i], ref[i]);
  // Không theo thứ tự: mỗi nét vẽ ghép với nét mẫu gần nhất chưa dùng.
  const used = new Set<number>();
  let free = 0;
  for (const u of user) {
    let best = Infinity, bi = -1;
    ref.forEach((r, j) => { if (!used.has(j)) { const d = strokeDist(u, r); if (d < best) { best = d; bi = j; } } });
    if (bi >= 0) { used.add(bi); free += best; }
  }
  const base = Math.min(ordered, free * 1.15) / Math.max(n, 1);
  return base + MISSING * Math.abs(user.length - ref.length);
}

/** Tối đa `limit` chữ giống nhất. Nét vẽ: mảng các nét, mỗi nét là mảng điểm [x, y]. */
export async function recognize(raw: Pt[][], limit = 10): Promise<string[]> {
  const strokes = raw.filter((s) => s.length > 0);
  if (!strokes.length) return [];
  const user = normalize(strokes);
  const all = await loadRefs();
  return all
    .filter((r) => Math.abs(r.strokes.length - user.length) <= 2)
    .map((r) => ({ char: r.char, s: score(user, r.strokes) }))
    .sort((a, b) => a.s - b.s)
    .slice(0, limit)
    .map((r) => r.char);
}
