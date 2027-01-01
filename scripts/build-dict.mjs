// 由 chinese-xinhua 字典数据（MIT）生成前端精简字库 data/dict.js
// 用法: node scripts/build-dict.mjs <path-to-word.json>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pinyin } from 'pinyin-pro';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const srcPath = process.argv[2];
if (!srcPath) {
  console.error('用法: node scripts/build-dict.mjs <word.json>');
  process.exit(1);
}

const rawList = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
const TONE_CHARS = 'a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüńňǹḿɡ';
const CIRCLED = '⒈⒉⒊⒋⒌⒍⒎⒏⒐⒑⒒⒓⒔⒕⒖⒗⒘⒙⒚⒛';
const CN_CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩';

const normalize = (s) =>
  (s || '')
    .replace(/\r/g, '')
    .replace(/ɡ/g, 'g')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n');

function cleanSenses(items, ch) {
  const out = [];
  const seen = new Set();
  for (let it of items) {
    it = it
      .replace(/～/g, ch)
      .replace(/〈引〉/g, '引申：')
      .replace(/〈表〉/g, '表示：')
      .replace(/〈方〉/g, '方言：')
      .replace(/〈[^〉]{1,6}〉/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/\[[^\]]*\]/g, '')
      .replace(/[“”〝〞『』♂∠◇◎※∪]/g, '')
      .replace(/[﹑]/g, '、')
      .replace(/,/g, '，')
      .replace(/;/g, '；')
      .replace(/\s+/g, ' ')
      .replace(/^[\d.、\s]+/, '')
      .trim();
    if (!it || it.length < 2) continue;
    if (seen.has(it)) continue;
    seen.add(it);
    if (it.length > 78) {
      const cut = it.slice(0, 78);
      const p = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('；'), cut.lastIndexOf('，'));
      it = (p > 40 ? cut.slice(0, p) : cut) + '…';
    }
    out.push(it);
    if (out.length >= 4) break;
  }
  return out;
}

// 从 explanation（新华字典体例）提取分读音的简明释义
function parseExplanation(ch, exp) {
  const lines = normalize(exp).split('\n');
  const headRe = new RegExp(
    '^(?:[' + CIRCLED + CN_CIRCLED + '])?\\s*' + ch + '\\s*(?:（[^）]*）|\\([^)]*\\))?\\s*([' + TONE_CHARS + ']+)\\s*(.*)$'
  );
  const numRe = new RegExp('^([' + CIRCLED + CN_CIRCLED + '])\\s*(.*)$');
  const blocks = [];
  let cur = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(headRe);
    if (m && /[a-zA-Z]/.test(m[1])) {
      cur = { py: m[1].toLowerCase(), parts: [] };
      if (m[2]) cur.parts.push(m[2].trim());
      blocks.push(cur);
      continue;
    }
    if (cur) cur.parts.push(line);
  }
  const defs = {};
  for (const b of blocks) {
    const items = [];
    let buf = '';
    for (const p of b.parts) {
      const m = p.match(numRe);
      if (m) {
        if (buf) items.push(buf);
        buf = m[2];
      } else if (buf) {
        buf += ' ' + p;
      } else {
        buf = p;
      }
    }
    if (buf) items.push(buf);
    // 跳过被截断的“汉典”长释义块，交给 parseMore 兜底
    const joined = items.join(' ');
    if (/--|《|又如|^\(/.test(joined)) continue;
    const senses = cleanSenses(items, ch);
    if (senses.length) defs[b.py] = senses;
  }
  return defs;
}

// 从 more（汉典体例）提取分读音的简明义项，作为 explanation 截断时的兜底
function parseMore(ch, more) {
  const lines = normalize(more)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const blocks = [];
  let cur = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (new RegExp('^' + ch + '[0-9]?$').test(line)) {
      // 读音行可能前有 (1) 或繁体字形，向后最多找 3 行
      let found = -1;
      for (let j = i + 1; j <= Math.min(i + 3, lines.length - 1); j++) {
        if (new RegExp('^[' + TONE_CHARS + ']+$').test(lines[j]) && /[a-zA-Z]/.test(lines[j])) {
          found = j;
          break;
        }
      }
      if (found > 0) {
        cur = { py: lines[found].toLowerCase(), glosses: [] };
        blocks.push(cur);
        i = found;
        continue;
      }
    }
    if (!cur) continue;
    if (/^\(\d+\)$/.test(line)) {
      const cand = (lines[i + 1] || '').trim();
      if (!cand) continue;
      if (cand.startsWith('(')) continue;
      if (/--|《|又如|^见|^同上|^另见/.test(cand)) continue;
      if (!/[\u4e00-\u9fff]/.test(cand)) continue;
      const gloss = cand.replace(/\[[^\]]*\]/g, '').replace(/。.*$/, '').trim();
      if (gloss.length >= 2 && gloss.length <= 32) cur.glosses.push(gloss);
    }
  }
  const defs = {};
  for (const b of blocks) {
    if (!b.glosses.length) continue;
    defs[b.py] = (defs[b.py] || []).concat(b.glosses);
  }
  for (const k of Object.keys(defs)) {
    defs[k] = cleanSenses([...new Set(defs[k])], ch);
    if (!defs[k].length) delete defs[k];
  }
  return defs;
}

function extractEtym(exp) {
  const m = normalize(exp).match(/\((象形|会意|形声|指事|亦声)[^)]{0,120}\)/);
  if (!m) return '';
  let s = m[0]
    .slice(1, -1)
    .replace(/[“”〝〞『』∠]/g, '')
    .replace(/[∪﹑]/g, '、')
    .replace(/,/g, '，')
    .replace(/;/g, '；')
    .trim();
  const bookIdx = s.indexOf('《');
  if (bookIdx > 8) s = s.slice(0, bookIdx).trim();
  // 去掉未闭合的括号尾巴
  const open = (s.match(/[（(]/g) || []).length;
  const close = (s.match(/[）)]/g) || []).length;
  if (open > close) s = s.slice(0, s.lastIndexOf('(')).trim();
  if (s.length > 72) {
    const cut = s.slice(0, 72);
    const p = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('；'));
    s = p > 20 ? cut.slice(0, p + 1) : cut + '…';
  }
  return s;
}

const dict = {};
let withDefs = 0;
for (const e of rawList) {
  const ch = (e.word || '').trim();
  if (ch.length !== 1 || !/[\u3400-\u9fff]/.test(ch)) continue;
  const exp = normalize(e.explanation || '');
  const more = normalize(e.more || '');
  const fromExp = parseExplanation(ch, exp);
  const fromMore = parseMore(ch, more);

  const readings = [];
  try {
    for (const p of pinyin(ch, { multiple: true, toneType: 'symbol', type: 'array' })) {
      const py = normalize(p).toLowerCase().trim();
      if (py && !readings.includes(py)) readings.push(py);
    }
  } catch {
    /* ignore */
  }
  if (!readings.length && e.pinyin) readings.push(normalize(e.pinyin).toLowerCase());

  const defs = {};
  for (const py of readings) {
    const senses = fromExp[py] || fromMore[py] || [];
    if (senses.length) defs[py] = senses;
  }

  const etym = extractEtym(exp);
  const entry = {};
  if (readings.length) entry.p = readings;
  if (Object.keys(defs).length) entry.d = defs;
  if (etym) entry.e = etym;
  if (e.radicals) entry.r = e.radicals.trim();
  if (e.strokes) entry.s = Number(e.strokes);
  if (!entry.d && !entry.e) continue;
  dict[ch] = entry;
  if (entry.d) withDefs++;
}

const out = `// 由 scripts/build-dict.mjs 生成，数据来源：chinese-xinhua (MIT) https://github.com/pwxcoo/chinese-xinhua\nwindow.FLUX_DICT = ${JSON.stringify(dict)};\n`;
fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'data', 'dict.js'), out, 'utf8');
console.log(`entries=${Object.keys(dict).length} withDefs=${withDefs} size=${(out.length / 1024).toFixed(0)}KB`);
