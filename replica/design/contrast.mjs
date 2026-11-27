#!/usr/bin/env node
// Port of replica-design/contrast.py (máy không có Python). WCAG 2.2 contrast cho các cặp trong tokens.json.
//   node replica/design/contrast.mjs replica/design/tokens.json
//   node replica/design/contrast.mjs "#6b7280" "#ffffff"
import { readFileSync } from 'node:fs';

const HEX = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const NEEDS = { normal: [4.5, 7], large: [3, 4.5], ui: [3, 3] };

const parseHex = (v) => {
  let h = v.trim().match(HEX)?.[1];
  if (!h) throw new Error(`not a hex colour: ${v}`);
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const lum = (rgb) => {
  const [r, g, b] = rgb.map((c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (fg, bg) => {
  const [a, b] = [lum(parseHex(fg)), lum(parseHex(bg))];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};
const flatten = (obj, prefix = '') => {
  const out = {};
  if (typeof obj === 'string') { if (HEX.test(obj.trim())) out[prefix] = obj.trim(); return out; }
  for (const [k, v] of Object.entries(obj ?? {})) {
    if (k.startsWith('$') || k.startsWith('_')) continue;
    Object.assign(out, flatten(v, prefix ? `${prefix}-${k}` : k));
  }
  return out;
};

const args = process.argv.slice(2);
let cols, pairs;
if (args.length === 2 && args.every((a) => HEX.test(a))) {
  cols = { fg: args[0], bg: args[1] };
  pairs = [['fg', 'bg']];
} else {
  const tokens = JSON.parse(readFileSync(args[0], 'utf8'));
  cols = flatten(tokens.color);
  pairs = tokens.pairs ?? [];
}

let fails = 0;
for (const [fg, bg, size = 'normal'] of pairs) {
  if (!(fg in cols) || !(bg in cols)) { fails++; console.log(`  ??    ${fg.padEnd(24)} on ${bg.padEnd(20)} unknown token`); continue; }
  const r = ratio(cols[fg], cols[bg]);
  const [aa, aaa] = NEEDS[size] ?? NEEDS.normal;
  const grade = size === 'ui' ? (r >= aa ? 'PASS' : 'FAIL') : r >= aaa ? 'AAA' : r >= aa ? 'AA' : 'FAIL';
  if (r < aa) fails++;
  console.log(`  ${grade.padEnd(5)} ${r.toFixed(2).padStart(5)}:1  ${fg.padEnd(24)} on ${bg.padEnd(20)} ${size === 'normal' ? '' : size}`);
}
console.log(`\n  ${pairs.length} pairs, ${fails} failing AA`);
process.exit(fails ? 1 : 0);
