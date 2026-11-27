#!/usr/bin/env node
// Sinh tokens.css (biến CSS + Tailwind v4 @theme) từ tokens.json và tokens.dark.json.
//   node replica/design/build-css.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const light = JSON.parse(readFileSync(join(dir, 'tokens.json'), 'utf8'));
const dark = JSON.parse(readFileSync(join(dir, 'tokens.dark.json'), 'utf8'));

const vars = (obj) => Object.entries(obj).map(([k, v]) => `  --${k}: ${v};`).join('\n');
const px = (n) => `${n / 16}rem`;

const type = Object.entries(light.type).flatMap(([k, t]) => [
  `  --text-${k}: ${px(t.size)};`,
  `  --text-${k}--line-height: ${px(t.line)};`,
  `  --text-${k}--font-weight: ${t.weight};`,
]);

const css = `/* Sinh tự động bởi build-css.mjs. Đừng sửa tay: sửa tokens*.json rồi chạy lại. */

:root {
${vars(light.color)}
  --app-font-sans: ${light.font.sans};
  --app-font-jp: ${light.font.jp};
  --app-font-jp-serif: ${light.font['jp-serif']};
  --header-h: ${light.layout['header-h']}px;
  --sidebar-w: ${light.layout['sidebar-w']}px;
  --content-max: ${light.layout['content-max']}px;
}

.dark {
${vars(dark.color)}
}

@theme inline {
${Object.keys(light.color).map((k) => `  --color-${k}: var(--${k});`).join('\n')}

  --font-sans: var(--app-font-sans);
  --font-jp: var(--app-font-jp);
  --font-jp-serif: var(--app-font-jp-serif);

${type.join('\n')}

${Object.entries(light.radius).map(([k, v]) => `  --radius-${k}: ${v === 999 ? '9999px' : px(v)};`).join('\n')}

${Object.entries(light.shadow).map(([k, v]) => `  --shadow-${k}: ${v};`).join('\n')}

  --ease-app: ${light.motion.ease};
  --spacing: 0.25rem;
}

body {
  background-color: var(--bg);
  background-image:
    linear-gradient(var(--bg-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--bg-grid) 1px, transparent 1px);
  background-size: 20px 20px;
  color: var(--text);
  font-family: var(--app-font-sans);
}

:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
`;

writeFileSync(join(dir, 'tokens.css'), css);
console.log(`tokens.css: ${Object.keys(light.color).length} màu, ${Object.keys(light.type).length} cỡ chữ`);
