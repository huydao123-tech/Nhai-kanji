// Tải dữ liệu mở về data/raw/ (không commit). Chạy lại sẽ bỏ qua file đã có.
//   npm run data:fetch
// Nguồn và giấy phép:
//   KANJIDIC2  © EDRDG, CC BY-SA 4.0  https://www.edrdg.org/wiki/index.php/KANJIDIC_Project
//   KanjiVG    © Ulrich Apel, CC BY-SA 3.0  https://kanjivg.tagaini.net
//   JMdict     © EDRDG, CC BY-SA 4.0  https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project
//   OpenJLPT   CC BY-SA 4.0  https://github.com/evanclan/OpenJLPT (từ vựng JLPT; dùng JMdict, Waller, Tatoeba CC BY 2.0 FR)
//   CVDICT     © Phong Phan, CC BY-SA 4.0  https://github.com/ph0ngp/CVDICT (chỉ dùng để xếp âm Hán Việt chính)
//   JLPT N5–N1 © Jonathan Waller (tanos.co.uk), CC BY; bản JSON từ github.com/ffe4/kanji-lists (MIT)
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const KANJIVG_TAG = 'r20260714';
const KANJI_LISTS_SHA = 'cac3dcd5ac8d10b595b20779079655917fcfd17b';
const OPENJLPT_SHA = 'bf4e1eecd5d11406aaecdee910464507aef7fcdc';
const files = [
  { name: 'kanjidic2.xml.gz', url: 'http://www.edrdg.org/kanjidic/kanjidic2.xml.gz' },
  { name: 'kanjivg.xml.gz', url: `https://github.com/KanjiVG/kanjivg/releases/download/${KANJIVG_TAG}/kanjivg-${KANJIVG_TAG.slice(1)}.xml.gz` },
  { name: 'kanji_lists.json', url: `https://raw.githubusercontent.com/ffe4/kanji-lists/${KANJI_LISTS_SHA}/codegen/kanji_lists.json` },
  { name: 'JMdict_e.gz', url: 'http://ftp.edrdg.org/pub/Nihongo/JMdict_e.gz' },
  { name: 'CVDICT.u8', url: 'https://raw.githubusercontent.com/ph0ngp/CVDICT/c379d909e308343a247e51619f7839a2060a271c/CVDICT.u8' },
  ...[5, 4, 3, 2, 1].flatMap((n) => ['vocab', 'grammar'].map((kind) => ({
    name: `openjlpt-${kind}-n${n}.json`,
    url: `https://raw.githubusercontent.com/evanclan/OpenJLPT/${OPENJLPT_SHA}/data/json/${kind}/n${n}.json`,
  }))),
];

const dir = join(process.cwd(), 'data/raw');
mkdirSync(dir, { recursive: true });

for (const f of files) {
  const out = join(dir, f.name);
  if (existsSync(out)) { console.log(`= ${f.name} (đã có)`); continue; }
  const res = await fetch(f.url, { headers: { 'user-agent': 'kanji-app-data-import' } });
  if (!res.ok) throw new Error(`${f.url}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(out, buf);
  console.log(`↓ ${f.name} ${(buf.length / 1e6).toFixed(1)} MB`);
}
