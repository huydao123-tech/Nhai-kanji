// Hình học nét KanjiVG, không phụ thuộc DOM: dùng ở server (nhận dạng) và client (luyện viết).
export type Pt = [number, number];

/** Lấy các điểm trên path SVG (M/L/H/V/C/S/Q/T/Z, tuyệt đối và tương đối), lấy mẫu đường cong. */
export function pathPoints(d: string): Pt[] {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  const pts: Pt[] = [];
  let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, cx = 0, cy = 0;
  const num = () => Number(tokens[i++]);
  const cubic = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
    for (const t of [0.25, 0.5, 0.75, 1]) {
      const u = 1 - t;
      pts.push([u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]);
    }
    cx = x2; cy = y2; x = x3; y = y3;
  };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase();
    const ox = rel ? x : 0, oy = rel ? y : 0;
    switch (cmd.toUpperCase()) {
      case 'M': x = num() + ox; y = num() + oy; sx = x; sy = y; pts.push([x, y]); cmd = rel ? 'l' : 'L'; break;
      case 'L': x = num() + ox; y = num() + oy; pts.push([x, y]); break;
      case 'H': x = num() + ox; pts.push([x, y]); break;
      case 'V': y = num() + oy; pts.push([x, y]); break;
      case 'C': { const a = [num() + ox, num() + oy, num() + ox, num() + oy, num() + ox, num() + oy] as const; cubic(...a); break; }
      case 'S': { const x1 = 2 * x - cx, y1 = 2 * y - cy; const a = [num() + ox, num() + oy, num() + ox, num() + oy] as const; cubic(x1, y1, ...a); break; }
      case 'Q': case 'T': { // Không có trong KanjiVG; xử lý gần đúng thành đoạn thẳng.
        if (cmd.toUpperCase() === 'Q') { num(); num(); }
        x = num() + ox; y = num() + oy; pts.push([x, y]); break;
      }
      case 'Z': x = sx; y = sy; pts.push([x, y]); break;
      default: i++;
    }
  }
  return pts;
}

/** k điểm cách đều theo chiều dài nét. */
export function resample(pts: Pt[], k: number): Pt[] {
  if (pts.length === 1) return Array.from({ length: k }, () => pts[0]);
  const seg = pts.slice(1).map((p, j) => Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1]));
  const total = seg.reduce((a, b) => a + b, 0) || 1;
  const out: Pt[] = [];
  for (let n = 0; n < k; n++) {
    let target = (total * n) / (k - 1), j = 0;
    while (j < seg.length - 1 && target > seg[j]) target -= seg[j++];
    const t = seg[j] ? Math.min(target / seg[j], 1) : 0;
    out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t]);
  }
  return out;
}
