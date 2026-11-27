// Tách đề luyện JLPT từ PDF 'bộ 45 đề' (các đề có lớp chữ) thành JSON đề riêng tư cho npm run data:tests.
//   npm run data:pdf-tests -- <file.pdf> <cấp 3|4|5> <từ đề> <đến đề> [thư mục ra = data/private/tests]
// Dựa vào mục lục (bookmark) của PDF: mỗi đề có các mục Từ vựng / Ngữ pháp / Đọc hiểu / Nghe hiểu / Đáp án.
// Gạch chân / ô trống là hình chữ nhật mảnh (~0.75pt) dưới dòng chữ: dựng lại thành [[chữ]], ＿＿, ★.
// Phần nghe bỏ qua (chỉ có script). Đề chỉ có ảnh scan (không có lớp chữ) không tách được.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';

const [file, levelArg, fromArg, toArg, outDir = 'data/private/tests'] = process.argv.slice(2);
const level = Number(levelArg);
const DURATION = { 5: [20, 40], 4: [25, 55], 3: [30, 70] }[level];
const doc = await getDocument({ data: new Uint8Array(readFileSync(file)), verbosity: 0 }).promise;

// Chỉ đổi bộ thủ Khang Hy / chữ tương thích về chữ thường (⾔ → 言); giữ nguyên số toàn góc ０-９.
// Một số bộ thủ bổ sung (U+2E80–2EFF) không có ánh xạ NFKC: đổi tay.
const RADICAL_SUPP = { '⺠': '民', '⻑': '長', '⻄': '西', '⻘': '青', '⻝': '食', '⻤': '鬼', '⻫': '斉', '⻭': '歯', '⻯': '竜', '⻲': '亀', '⺣': '灬', '⺩': '王', '⺮': '竹', '⻌': '辶', '⺁': '厂', '⻆': '角', '⻖': '阝', '⻊': '足', '⻨': '麦', '⻩': '黄', '⻬': '斉', '⻰': '竜' };
const fixChar = (s) => s.replace(/[⺀-⿟豈-﫿]/g, (c) => RADICAL_SUPP[c] ?? c.normalize('NFKC'));
const VI = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹàáãèéìíòóõùúýĐ]/i;

// ---------- Mục lục ----------
const pageOf = async (dest) => {
  const d = typeof dest === 'string' ? await doc.getDestination(dest) : dest;
  if (!d) return null;
  if (typeof d[0] === 'number') return d[0] + 1;
  return (await doc.getPageIndex(d[0])) + 1;
};
const outline = await doc.getOutline();
const tests = [];
for (const top of outline) {
  const m = top.title.match(/Đề số (\d+)/);
  if (!m) continue;
  tests.push({ n: Number(m[1]), title: top.title, start: await pageOf(top.dest), kids: await Promise.all((top.items ?? []).map(async (k) => ({ title: k.title, page: await pageOf(k.dest) }))) });
}
tests.forEach((t, i) => { t.end = (tests[i + 1]?.start ?? doc.numPages + 1) - 1; });

// ---------- Dựng dòng từ chữ + hình gạch ----------
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
async function thinRects(page) {
  const ops = await page.getOperatorList();
  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [], out = [];
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i], args = ops.argsArray[i];
    if (fn === OPS.save) stack.push(ctm);
    else if (fn === OPS.restore) ctm = stack.pop() ?? ctm;
    else if (fn === OPS.transform) ctm = mul(ctm, args);
    else if (fn === OPS.constructPath) {
      const [pops, coords] = args;
      let k = 0;
      for (const op of pops) {
        if (op === OPS.rectangle) {
          const [x, y, w, h] = coords.slice(k, k + 4); k += 4;
          const X1 = ctm[0] * x + ctm[2] * y + ctm[4], Y1 = ctm[1] * x + ctm[3] * y + ctm[5];
          const X2 = ctm[0] * (x + w) + ctm[2] * (y + h) + ctm[4], Y2 = ctm[1] * (x + w) + ctm[3] * (y + h) + ctm[5];
          const r = { x: Math.min(X1, X2), y: Math.min(Y1, Y2), w: Math.abs(X2 - X1), h: Math.abs(Y2 - Y1) };
          if (r.h < 2 && r.w > 5 && r.w < 300) out.push(r);
        } else if (op === OPS.moveTo || op === OPS.lineTo) k += 2;
        else if (op === OPS.curveTo) k += 6;
        else if (op === OPS.curveTo2 || op === OPS.curveTo3) k += 4;
      }
    }
  }
  // Viền bảng: các hình gạch cùng x, cùng độ rộng xếp chồng cách nhau < 30pt. Gạch chân thì không.
  return out.filter((r) => !out.some((o) => o !== r && Math.abs(o.x - r.x) < 1 && Math.abs(o.w - r.w) < 1 && Math.abs(o.y - r.y) > 4 && Math.abs(o.y - r.y) < 30));
}

async function pageLines(p) {
  const page = await doc.getPage(p);
  const items = (await page.getTextContent()).items
    .filter((i) => i.str.trim())
    .map((i) => ({ s: fixChar(i.str), x: i.transform[4], y: i.transform[5], w: i.width }));
  const rects = await thinRects(page);
  const rows = [];
  for (const it of items) {
    const row = rows.find((r) => Math.abs(r.y - it.y) <= 2);
    if (row) row.items.push(it); else rows.push({ y: it.y, items: [it] });
  }
  return rows.sort((a, b) => b.y - a.y).map((row) => {
    const its = row.items.sort((a, b) => a.x - b.x);
    const mine = rects.filter((r) => r.y <= row.y + 1 && r.y >= row.y - 7);
    const tokens = its.map((it) => ({ x: it.x, s: it.s, rect: mine.findIndex((r) => it.x + Math.max(it.w, 1) / 2 >= r.x - 1 && it.x + Math.max(it.w, 1) / 2 <= r.x + r.w + 1) }));
    mine.forEach((r, ri) => { if (!tokens.some((t) => t.rect === ri)) tokens.push({ x: r.x, s: '＿＿', rect: -2 }); });
    tokens.sort((a, b) => a.x - b.x);
    let text = '';
    const LATIN = /[A-Za-zÀ-ỹ0-9.,:;!?)"]$/;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      // PDF không có ký tự khoảng trắng: chèn lại khi hai đoạn chữ Latin/tiếng Việt cách nhau.
      const prev = i > 0 ? its.find((it) => it.x === tokens[i - 1].x && it.s === tokens[i - 1].s) : null;
      if (prev && t.x - (prev.x + prev.w) > 1.2 && (LATIN.test(prev.s) || /^[A-Za-zÀ-ỹ0-9("「]/.test(t.s))) text += ' ';
      if (t.rect === -2) { text += ' ＿＿ '; continue; }
      if (t.rect >= 0 && t.s === '★') { text += ' ★ '; continue; }
      if (t.rect >= 0 && (i === 0 || tokens[i - 1].rect !== t.rect)) text += '[[';
      text += t.s;
      if (t.rect >= 0 && (i === tokens.length - 1 || tokens[i + 1].rect !== t.rect)) text += ']]';
    }
    const right = its.at(-1).x + (its.at(-1).w || 0);
    return { x: its[0].x, right, text: text.replace(/\s+/g, ' ').replace(/ ?(＿＿|★) ?/g, ' $1 ').replace(/\s+/g, ' ').trim() };
  });
}

const isNoise = (t) => /^@@.*@@$/.test(t) || VI.test(t) || /^\d+\s*\/\s*\d+$/.test(t);

async function sectionLines(from, to) {
  const out = [];
  for (let p = from; p <= to; p++) for (const l of await pageLines(p)) if (!isNoise(l.text)) out.push(l);
  return out;
}

// ---------- Câu hỏi ----------
const OPTION_X = 66;
function parseOptions(text) {
  const t = text.replace(/\s+/g, '');
  for (const re of [/^1(.+?)2(.+?)3(.+?)4(.+)$/, /^1(.+)2(.+)3(.+)4(.+)$/]) {
    const m = t.match(re);
    if (m && m.slice(1).every((x) => x.trim())) return m.slice(1).map((x) => x.trim());
  }
  return null;
}

function parseSection(lines, firstQ, problems) {
  const mondai = [];
  let cur = null, group = null, q = null, optBuf = '', expected = firstQ, state = 'none';
  const newGroup = () => { group = { passage: [], questions: [] }; cur.groups.push(group); };
  for (let li = 0; li < lines.length; li++) {
    const l = lines[li];
    const t = l.text;
    const head = t.match(/^問題\s*(\d+)$/);
    if (head) { cur = { label: `問題${head[1]}`, instruction: [], groups: [] }; mondai.push(cur); newGroup(); state = 'instr'; q = null; continue; }
    if (!cur) continue;
    if (state === 'instr') {
      cur.instruction.push(t);
      if (/(ください|なさい)。?$/.test(cur.instruction.join(''))) state = 'body'; // có thể bị ngắt giữa chừng
      continue;
    }
    if (q && l.x >= OPTION_X) {
      optBuf += t;
      const opts = parseOptions(optBuf);
      if (opts && (/4/.test(optBuf))) { q.choices = opts; q = null; optBuf = ''; }
      continue;
    }
    // Dòng câu hỏi: bắt đầu bằng đúng số câu đang chờ (nội dung có thể bắt đầu bằng số: "4" + "1時間…"),
    // và trong vài dòng sau có dòng lựa chọn (thụt vào, bắt đầu bằng 1).
    const prefix = String(expected);
    const optionSoon = lines.slice(li + 1, li + 4).some((n) => n.x >= OPTION_X && /^1/.test(n.text));
    if (t.startsWith(prefix) && l.x < OPTION_X && optionSoon) {
      if (group.questions.length && group.passage.length && group.passageAfter) newGroup();
      q = { number: expected++, stem: t.slice(prefix.length).trim(), choices: null };
      group.questions.push(q);
      group.passageAfter = false;
      optBuf = '';
      continue;
    }
    if (q && !optBuf && !q.choices) { q.stem += t; continue; } // câu hỏi dài hai dòng
    // Đoạn văn: sau khi nhóm đã có câu hỏi thì là đoạn mới.
    if (group.questions.length) { newGroup(); }
    group.passage.push({ text: t, right: l.right, x: l.x });
    group.passageAfter = true;
  }
  for (const m of mondai) for (const g of m.groups) for (const qq of g.questions) if (!qq.choices) problems.push(`câu ${qq.number}: không tách được lựa chọn`);
  return { mondai, next: expected };
}

// ---------- Đáp án + giải thích ----------
function parseAnswers(lines) {
  const sections = {};
  let sec = null, mode = 'key', expl = null, last = null;
  const secOf = (t) => (/文字/.test(t) ? 'vocab' : /文法/.test(t) ? 'grammar' : /読解/.test(t) ? 'dokkai' : /聴解/.test(t) ? 'listening' : null);
  let pendingNums = null;
  for (const raw of lines) {
    // Dãy số đáp án: bỏ khoảng trắng (các ô bảng cách nhau); giải thích giữ nguyên.
    const t = mode === 'key' ? raw.replace(/\s+/g, '') : raw;
    if (/Giải\s*thích/.test(raw)) { mode = 'expl'; continue; }
    const s = secOf(t);
    if (s && t.length < 30 && !/^\d/.test(t)) { sec = s; sections[sec] ??= { key: {}, expl: {} }; pendingNums = null; continue; }
    if (!sec) continue;
    if (mode === 'key') {
      if (/^\d+$/.test(t) && !pendingNums) {
        // Dãy số câu viết liền: tách theo số kế tiếp.
        const known = Object.keys(sections[sec].key).map(Number);
        const seq = (start) => {
          const nums = [];
          let rest = t, n = start;
          while (rest.length) { const s2 = String(n); if (!rest.startsWith(s2)) return null; nums.push(n); rest = rest.slice(s2.length); n++; }
          return nums;
        };
        // Số đầu chưa biết (vd. đọc hiểu bắt đầu từ 22): thử 1–3 chữ số đầu, lấy cách đọc hết cả dãy.
        const starts = known.length ? [Math.max(...known) + 1] : [1, 2, 3].map((k) => Number(t.slice(0, k)));
        const nums = starts.map(seq).find(Boolean);
        if (nums) { pendingNums = nums; continue; }
      }
      if (pendingNums && /^[1-4]+$/.test(t) && t.length === pendingNums.length) {
        pendingNums.forEach((n, i) => { sections[sec].key[n] = Number(t[i]); });
        pendingNums = null;
      }
    } else {
      const m = t.match(/^(\d+)\.\s*(.*)$/);
      if (m) { last = { sec, n: Number(m[1]) }; sections[sec].expl[last.n] = m[2]; }
      else if (last) sections[last.sec].expl[last.n] += ' ' + t;
    }
  }
  return sections;
}

// Giải thích có tiếng Việt: đọc trang đáp án không lọc dòng tiếng Việt.
async function rawLines(from, to) {
  const out = [];
  for (let p = from; p <= to; p++) for (const l of await pageLines(p)) if (!/^@@.*@@$/.test(l.text)) out.push(l.text.replace(/\[\[|\]\]/g, ''));
  return out;
}

// Nối dòng bị ngắt do khổ giấy; xuống dòng khi hết đoạn (dòng trước ngắn hẳn) hoặc dòng mới là mục (（１）, ・, ［…).
function joinPassage(lines) {
  if (!lines.length) return '';
  const maxRight = Math.max(...lines.map((l) => l.right));
  let out = lines[0].text;
  for (let i = 1; i < lines.length; i++) {
    const prev = lines[i - 1], cur = lines[i];
    const paragraphEnd = prev.right < maxRight - 25 || /^[（(［【・●○◆「『]|^[0-9０-９]+[.．)）]|^[Ａ-ＺA-Z][^a-z]/.test(cur.text) || cur.x > prev.x + 6;
    out += (paragraphEnd ? '\n' : '') + cur.text;
  }
  return out;
}

// Tên dạng bài theo vị trí 問題 trong từng phần.
const KINDS = {
  vocab: ['Đọc kanji', 'Viết kanji', 'Chọn từ hợp ngữ cảnh', 'Câu đồng nghĩa', 'Cách dùng từ'],
  grammar: ['Chọn ngữ pháp', 'Sắp xếp câu ★', 'Ngữ pháp trong đoạn văn'],
  dokkai: level >= 4 ? ['Đọc hiểu đoạn ngắn', 'Đọc hiểu đoạn vừa', 'Tìm thông tin'] : ['Đọc hiểu đoạn ngắn', 'Đọc hiểu đoạn vừa', 'Đọc hiểu đoạn dài', 'Tìm thông tin'],
};

const toMondai = (sec, answers, expl, problems, kind) => sec.mondai.flatMap((m, mi) => m.groups.filter((g) => g.questions.length).map((g) => ({
  label: m.label.replace('問題', 'もんだい'),
  kindLabel: KINDS[kind][mi] ?? '',
  instruction: m.instruction.join(''),
  ...(g.passage.length && { passage: joinPassage(g.passage) }),
  questions: g.questions.map((q) => {
    const correct = answers[q.number];
    if (!correct) problems.push(`câu ${q.number}: thiếu đáp án`);
    return { stem: q.stem || `（${q.number}）`, choices: q.choices ?? [], correct: correct ?? 1, explanation: (expl[q.number] ?? '').trim() };
  }),
})));

mkdirSync(outDir, { recursive: true });
const report = [];
for (const t of tests.filter((x) => x.n >= Number(fromArg) && x.n <= Number(toArg))) {
  const [vocab, grammar, dokkai, listening] = t.kids;
  const answersKid = t.kids.find((k) => /Đáp án/.test(k.title));
  const problems = [];
  const v = parseSection(await sectionLines(vocab.page, grammar.page - 1), 1, problems);
  const g = parseSection(await sectionLines(grammar.page, dokkai.page - 1), 1, problems);
  const r = parseSection(await sectionLines(dokkai.page, listening.page - 1), g.next, problems);
  const ans = parseAnswers(await rawLines(answersKid.page, t.end));
  const source = /RIKEE/.test(t.title) ? 'RIKEE (rikee.jp) – chỉ dùng tự học cá nhân' : 'Đề do AI soạn (bộ 45 đề) – có thể có lỗi';
  const test = {
    level, slug: `bo45-${String(t.n).padStart(2, '0')}`, title: `Đề số ${t.n}${/RIKEE/.test(t.title) ? ' (RIKEE)' : ' (AI soạn)'}`,
    private: true, isFree: true, source,
    parts: [
      { kind: 'vocab', durationMin: DURATION[0], mondai: toMondai(v, ans.vocab?.key ?? {}, ans.vocab?.expl ?? {}, problems, 'vocab') },
      { kind: 'grammar_reading', durationMin: DURATION[1], mondai: [...toMondai(g, ans.grammar?.key ?? {}, ans.grammar?.expl ?? {}, problems, 'grammar'), ...toMondai(r, ans.dokkai?.key ?? {}, ans.dokkai?.expl ?? {}, problems, 'dokkai')] },
    ],
  };
  const qCount = test.parts.map((p) => p.mondai.reduce((n, m) => n + m.questions.length, 0));
  writeFileSync(join(outDir, `n${level}-${test.slug}.json`), JSON.stringify(test, null, 1));
  report.push(`Đề ${t.n}: ${qCount.join(' + ')} câu${problems.length ? ` · ${problems.length} lỗi: ${problems.slice(0, 4).join('; ')}` : ''}`);
}
console.log(report.join('\n'));
