// Gospel acclamations (Alleluia verses) for every Gospel of the Lectionary, from the
// Tamil Catholic Lectionary (public domain, https://github.com/jayarathina/Tamil-Catholic-Lectionary).
//
// The lectionary lists, per liturgical day, the acclamation (type 5) and the Gospel (type 6) with Tamil
// book abbreviations. Each Tamil abbreviation is identified automatically: it is the English book whose
// references (from our own reading lists) share the most chapter:verse signatures with it.
//
// Output: data/liturgy/acclamations.json  { "<canonical gospel key>": "<acclamation reference>" }
//   node scripts/import-acclamations.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseReference } from '../src/lib/reference.js';
import { BOOK_BY_ID } from '../src/lib/books.js';
import { CACHE, DATA, readJSON, writeJSON } from './lib/util.mjs';

const REPO = 'https://github.com/jayarathina/Tamil-Catholic-Lectionary';
const dir = path.join(CACHE, 'tamil-lectionary');
if (!fs.existsSync(path.join(dir, 'MySQL'))) execFileSync('git', ['clone', '-q', '--depth', '1', REPO, dir], { stdio: 'inherit' });
const sql = fs.readFileSync(path.join(dir, 'MySQL', 'liturgy_lectionary_table_readings__list.sql'), 'utf8');
const rows = [...sql.matchAll(/\('([^']*)',\s*([\d.]+),\s*'([^']*)'\)/g)].map((m) => ({ day: m[1], type: +m[2], ref: m[3] }));

// "மாற்1:15" -> { abbr: "மாற்", nums: "1:15" }
const split = (ref) => { const m = ref.match(/^([^\d\s]*[^\d\s.]|[1-4][^\d\s]+)\s*(\d.*)$/u); return m ? { abbr: m[1].trim(), nums: m[2].trim() } : null; };
const sig = (nums) => nums.replace(/[a-e]/gi, '').replace(/\s+/g, '').replace(/\./g, ',').replace(/[–—]/g, '-');

// English signatures from our own reading lists (all forms, all years)
const english = new Map(); // signature -> Map(bookId -> count)
for (const f of fs.readdirSync(path.join(DATA, 'liturgy', 'of')).filter((x) => /^\d{4}\.json$/.test(x))) {
  const y = readJSON(path.join(DATA, 'liturgy', 'of', f));
  for (const d of Object.values(y.days)) {
    for (const c of Object.values(d.readings || {})) {
      const m = c.text.match(/^((?:[1-4]\s)?[A-Za-z][A-Za-z ]*?)\s+(\d.*)$/);
      const book = m && parseReference(c.text)[0]?.book;
      if (!book) continue;
      const s = sig(m[2]);
      if (!english.has(s)) english.set(s, new Map());
      english.get(s).set(book, (english.get(s).get(book) || 0) + 1);
    }
  }
}

// Vote: Tamil abbreviation -> English book
const votes = new Map();
for (const r of rows) {
  const t = split(r.ref);
  if (!t) continue;
  const e = english.get(sig(t.nums));
  if (!e) continue;
  if (!votes.has(t.abbr)) votes.set(t.abbr, new Map());
  for (const [b, n] of e) votes.get(t.abbr).set(b, (votes.get(t.abbr).get(b) || 0) + n);
}
const BOOK = {};
for (const [abbr, m] of votes) {
  const [best, n] = [...m].sort((a, b) => b[1] - a[1])[0];
  const total = [...m.values()].reduce((a, b) => a + b, 0);
  if (n >= 2 && n / total >= 0.6) BOOK[abbr] = best;
}

// "1சாமு3:9;யோவா6:68b" -> "1 Samuel 3:9; John 6:68b" (each part may name its own book)
const toEnglish = (ref) => {
  const cf = /காண்க/u.test(ref); // Tamil "see" = cf.
  const parts = [];
  for (const piece of ref.split(';')) {
    const t = split(piece.trim());
    if (t && !BOOK[t.abbr]) return null;
    const nums = (t ? t.nums : piece).replace(/[^\x20-\x7E]+/g, '').trim().replace(/\./g, ', ').replace(/,(?=\S)/g, ', ');
    if (!nums) continue;
    parts.push(t ? `${BOOK_BY_ID[BOOK[t.abbr]].name} ${nums}` : nums);
  }
  return parts.length ? `${cf ? 'Cf. ' : ''}${parts.join('; ')}` : null;
};
const key = (ranges) => ranges.map((r) => `${r.book}${r.start.join(':')}-${r.end.join(':')}`).join(';');

// Pair each day's acclamation with its Gospel(s)
const byDay = new Map();
for (const r of rows) {
  if (!byDay.has(r.day)) byDay.set(r.day, { al: [], gos: [] });
  const t = Math.floor(r.type);
  if (t === 5) byDay.get(r.day).al.push(r.ref);
  if (t === 6) byDay.get(r.day).gos.push(r.ref);
}
const out = {};
let pairs = 0, unknown = 0;
for (const { al, gos } of byDay.values()) {
  if (!al.length || !gos.length) continue; // several acclamations = alternatives: use the first, as printed
  const acc = toEnglish(al[0]);
  if (!acc) { unknown++; continue; }
  for (const g of gos) {
    const ge = toEnglish(g);
    const ranges = ge && parseReference(ge, { scheme: 'hebrew' });
    if (!ranges?.length) { unknown++; continue; }
    out[key(ranges)] = acc;
    out[`@${ranges[0].book}${ranges[0].start.join(':')}`] ||= acc; // fallback: by where the Gospel begins
    pairs++;
  }
}
writeJSON(path.join(DATA, 'liturgy', 'acclamations.json'), { source: `Tamil Catholic Lectionary (public domain), ${REPO}`, books: BOOK, acclamations: out }, { pretty: false });
console.log(`${Object.keys(BOOK).length} Tamil book abbreviations identified; ${pairs} Gospel→acclamation pairs (${Object.keys(out).length} distinct Gospels); ${unknown} skipped`);
