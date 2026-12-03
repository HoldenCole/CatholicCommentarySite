// The words of Scripture (src/lib/words.js): where each is marked in the Douay and the Vulgate, and what the Fathers,
// Doctors and saints wrote about the word itself, found in the commentary by its pattern.
// Output: dist/data/words/index.json  { "<BOOK> <c>:<v>": [[id, douayPhrase, latinPhrase]] }  (Douay numbering)
//         dist/data/words/<id>.json     { voices: [{ a, t, u, ref, x }] }
// Run after import-commentary: node scripts/build-words.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORDS } from '../src/lib/words.js';
import { parseReference } from '../src/lib/reference.js';
import { fromCanonical } from '../src/lib/versification.js';
import { formatRange } from '../src/lib/reference.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist', 'data');
const OUT = path.join(DIST, 'words');
const authors = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'authors.json'))).authors.map((a) => [a.id, a]));
const read = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : null);
const bibles = {};
const bible = (tr, b) => (bibles[`${tr}/${b}`] ||= read(path.join(ROOT, 'data', 'bibles', tr, `${b}.json`))?.chapters || {});
const chapter = (b, c) => read(path.join(DIST, 'commentary', b, `${c}.json`))?.entries || [];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const index = {};
const problems = [];
const norm = (s) => s.toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();

/** how plainly a passage talks about the word itself (its language, meaning or translation) */
const TALK = /\b(Greek|Hebrew|Hebrews call|Latin|Syriac|Syrian|Chaldee|Aramaic|Punic|word|words|term|signif\w*|mean\w*|interpret\w*|translat\w*|render\w*|etymolog\w*|literally|properly|Septuagint|Seventy|Aquila|Symmachus|Theodotion|called|name|expression|read)\b/gi;
const talk = (x) => Math.min(4, (x.match(TALK) || []).length);

/** a sentence-bounded window of the passage around the match */
function excerpt(q, m) {
  const t = q.replace(/\s+/g, ' ');
  let s = Math.max(0, m.index - 320);
  let e = Math.min(t.length, m.index + m[0].length + 420);
  const before = t.slice(0, m.index).search(/[.?!;]\s+[^.?!;]*$/);
  if (before >= 0 && before >= s) s = before + 2;
  else if (s > 0) s = t.indexOf(' ', s) + 1;
  const after = t.slice(m.index + m[0].length + 200).search(/[.?!]\s/);
  if (after >= 0 && m.index + m[0].length + 200 + after + 1 < e) e = m.index + m[0].length + 200 + after + 1;
  return `${s > 0 ? '…' : ''}${t.slice(s, e).trim()}${e < t.length ? '…' : ''}`;
}

for (const w of WORDS) {
  const re = new RegExp(w.match, 'i');
  const voices = [];
  const seen = new Set();
  for (const [ref, douay, latin] of w.refs) {
    const ranges = parseReference(ref);
    if (!ranges.length) { problems.push(`${w.id}: cannot read ${ref}`); continue; }
    for (const r of ranges) {
      // mark the phrase in the verse of the range that holds it
      let marked = false;
      for (let c = r.start[0]; c <= r.end[0]; c++) {
        for (let v = c === r.start[0] ? r.start[1] : 1; v <= (c === r.end[0] ? r.end[1] : 200); v++) {
          const [dc, dv] = fromCanonical('vulgate', r.book, c, v);
          const dt = bible('dra', r.book)[dc]?.[dv];
          if (!dt) continue;
          const lt = bible('vul', r.book)[dc]?.[dv] || '';
          const hasD = douay && norm(dt).includes(norm(douay));
          const hasL = latin && norm(lt).includes(norm(latin));
          if (hasD || hasL) { (index[`${r.book} ${dc}:${dv}`] ||= []).push([w.id, hasD ? douay : '', hasL ? latin : '']); marked = true; }
        }
      }
      if (!marked) problems.push(`${w.id}: "${douay}" / "${latin}" not found in ${ref}`);
      // the writers on the word, in the commentary on these verses
      for (let c = r.start[0]; c <= r.end[0]; c++) {
        for (const e of chapter(r.book, c)) {
          if (e.e[0] < r.start[0] || e.s[0] > r.end[0] || (e.s[0] === r.end[0] && e.s[1] > r.end[1]) || (e.e[0] === r.start[0] && e.e[1] < r.start[1])) continue;
          const m = re.exec(e.q.replace(/\s+/g, ' '));
          const a = authors[e.a];
          if (!m || !a || a.kind === 'scripture' || seen.has(e.i)) continue;
          seen.add(e.i);
          const x = excerpt(e.q, m);
          voices.push({ a: e.a, t: e.t || '', u: e.u || '', ref: formatRange(r), x, y: a.year ?? 9999, z: talk(x) });
        }
      }
    }
  }
  // those who talk about the word itself first, two at most from one writer, a dozen in all; then oldest first.
  // A passage that only quotes the verse is dropped when enough writers discuss the word.
  const per = {};
  const talking = voices.filter((v) => v.z > 0).length;
  const kept = voices.filter((v) => v.z > 0 || talking < 3)
    .sort((x, y) => y.z - x.z || x.y - y.y)
    .filter((v) => (per[v.a] = (per[v.a] || 0) + 1) <= 2).slice(0, 12)
    .sort((x, y) => x.y - y.y).map(({ y, z, ...v }) => v);
  if (!kept.length) problems.push(`${w.id}: no writer found discussing it`);
  fs.writeFileSync(path.join(OUT, `${w.id}.json`), JSON.stringify({ voices: kept }));
  console.log(`${w.id.padEnd(16)} ${kept.length} voices: ${[...new Set(kept.map((v) => v.a))].join(', ')}`);
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));
console.log(`${WORDS.length} words, ${Object.keys(index).length} verses marked`);
if (problems.length) console.log(`problems:\n  ${problems.join('\n  ')}`);
