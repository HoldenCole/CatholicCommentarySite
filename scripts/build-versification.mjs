// Generate src/lib/v11n-data.js from STEPBible's TVTMS dataset
// (Translators Versification Traditions with Methodology for Standardisation, CC BY 4.0,
//  https://github.com/STEPBible/STEPBible-Data).
//
// For two traditions we produce run-length-encoded segment tables relative to the
// canonical "English KJV" numbering:
//   latin  – Vulgate numbering, used by the Douay-Rheims and the 1962 Missal
//   hebrew – Hebrew/Masoretic numbering, used by the NABRE & US Lectionary
//
//   node scripts/build-versification.mjs
import fs from 'node:fs';
import path from 'node:path';
import { BOOK_BY_ID } from '../src/lib/books.js';
import { ROOT, CACHE, download } from './lib/util.mjs';

const URL = 'https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master/Versification/' +
  encodeURIComponent('TVTMS - Translators Versification Traditions with Methodology for Standardisation for Eng+Heb+Lat+Grk+Others - STEPBible.org CC BY.txt');
const file = await download(URL, path.join(CACHE, 'tvtms', 'tvtms.txt'));
const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
const start = lines.findIndex((l) => l.startsWith('#DataStart(Condensed)'));
const end = lines.findIndex((l) => l.startsWith('#DataEnd(Condensed)'));

// Books whose English-KJV column uses a separate apocryphal book; map into Daniel.
// Song of the Three Youths (S3Y 1:n) -> canonical DAN 3:(1000+n) (synthetic, see versification.js)
const EXTRA = { S3Y: (c, v) => ['DAN', 3, 1000 + v], SUS: (c, v) => ['DAN', 13, v], BEL: (c, v) => ['DAN', 14, v] };
const SKIP_SECTIONS = /^\$(Est|Esg)\./; // Esther additions: Douay (Vulgate placement) == KJV Apocrypha placement

/** Parse a cell like "Psa.3:2-8", "Gen.2:24--3:1", "Psa.3:Title", "Absent [=Psa.3:1]", "Gen.5:31.1". */
function parseCell(cell) {
  if (!cell) return null;
  let s = cell.trim();
  if (!s || /^NoVerse/i.test(s)) return null;
  const absent = s.match(/^Absent\s*\[=\s*([^\]]+)\]/);
  if (absent) s = absent[1];
  s = s.replace(/\s*\[.*$/, '').replace(/\s*\(.*$/, '').trim();
  const m = s.match(/^([1-4]?[A-Za-z0-9]{2,3})\.(\d+|Title):?(\w+)?(?:\.\d+)?(?:-{1,2}(?:(\d+):)?(\d+|Title)(?:\.\d+)?)?$/);
  if (!m) return null;
  let [, bk, c1, v1, c2, v2] = m;
  if (c1 === 'Title') return null;
  const book = bk.toUpperCase();
  if (v1 === undefined) return null;
  const vnum = (v) => (v === 'Title' ? 0 : +v);
  const a = [+c1, vnum(v1)];
  const z = v2 === undefined ? a : [c2 ? +c2 : +c1, vnum(v2)];
  if (Number.isNaN(a[1]) || Number.isNaN(z[1])) return null;
  return { book, a, z, absent: !!absent };
}

/** Expand a parsed cell into individual [c, v] verses (within one chapter or across chapters). */
function expand(r) {
  const out = [];
  if (r.a[0] === r.z[0]) for (let v = r.a[1]; v <= r.z[1]; v++) out.push([r.a[0], v]);
  else {
    out.push([r.a[0], r.a[1]]); // cross-chapter ranges are rare in data rows; keep endpoints
    out.push([r.z[0], r.z[1]]);
  }
  return out;
}

function canon(book, c, v) {
  if (EXTRA[book]) return EXTRA[book](c, v);
  if (!BOOK_BY_ID[book]) return null;
  return [book, c, Math.max(1, v)]; // Psalm "Title" (v0) is part of v1 in our canonical text
}

const traditions = { latin: ['Latin', 'Latin*'], hebrew: ['Hebrew', 'Hebrew*'] };
const pairs = { latin: [], hebrew: [] }; // [book, schemeC, schemeV, engC, engV]

let header = null;
let skip = false;
for (let i = start + 1; i < end; i++) {
  const cols = lines[i].split('\t');
  const first = (cols[0] || '').trim();
  if (first.startsWith('$')) {
    skip = SKIP_SECTIONS.test(first);
    header = cols.map((c) => c.trim());
    continue;
  }
  if (first === 'BIBLES') { header = cols.map((c) => c.trim()); continue; }
  if (skip || !header || !first || first.startsWith('#') || first.startsWith('TEST') || first === ',') continue;
  if (!/^[A-Z][A-Za-z/]+$/.test(first)) continue; // tradition-test rows such as "Latin + Greek"
  const engIdx = header.findIndex((h) => h === 'English KJV');
  if (engIdx < 0) continue;
  const eng = parseCell(cols[engIdx]);
  if (!eng) continue;
  for (const [t, names] of Object.entries(traditions)) {
    const idx = header.findIndex((h) => names.includes(h));
    if (idx < 0) continue; // tradition follows English in this section
    const sch = parseCell(cols[idx]);
    if (!sch) continue;
    const E = expand(eng), S = expand(sch);
    const n = Math.max(E.length, S.length);
    for (let k = 0; k < n; k++) {
      const e = E[Math.min(k, E.length - 1)];
      const s = S[Math.min(k, S.length - 1)];
      const ce = canon(eng.book, e[0], e[1]);
      if (!ce || !BOOK_BY_ID[sch.book] || ce[0] !== sch.book) continue;
      // a Latin/Hebrew verse that is "Absent" (merged into another) only maps scheme->eng one way
      // - Psalm titles (English "Title" = v0) fold into English v1: scheme -> English only.
      // - "Absent [=X]": the English verse's text sits inside scheme verse X: English -> scheme only.
      pairs[t].push({ book: ce[0], sc: s[0], sv: s[1], ec: ce[1], ev: ce[2], toEngOnly: e[1] === 0, fromEngOnly: sch.absent });
    }
  }
}

// Clementine Vulgate (Douay-Rheims) divisions that differ from TVTMS's Latin column, found by
// scripts/check-versification.mjs and verified by reading the texts side by side.
// [book, latinC, latinV, engC, engV, count, direction] direction: both | toEng | fromEng
const LATIN_OVERRIDES = [
  ['1TH', 4, 12, 4, 13, 6, 'both'], ['1TH', 4, 11, 4, 12, 1, 'fromEng'],
  ['2TH', 2, 12, 2, 13, 5, 'both'], ['2TH', 2, 11, 2, 12, 1, 'fromEng'],
  ['2CO', 13, 12, 13, 13, 1, 'fromEng'], ['2CO', 13, 13, 13, 14, 1, 'both'],
  ['ISA', 46, 11, 46, 12, 1, 'fromEng'], ['ISA', 46, 12, 46, 13, 1, 'both'],
  ['PSA', 19, 9, 20, 9, 1, 'fromEng'],
  // Douay gives these psalm titles their own verse; English v1 is inside Douay v2
  ['PSA', 71, 2, 72, 1, 1, 'fromEng'], ['PSA', 99, 2, 100, 1, 1, 'fromEng'],
  ['PSA', 108, 2, 109, 1, 1, 'fromEng'], ['PSA', 145, 2, 146, 1, 1, 'fromEng'],
  ['WIS', 19, 20, 19, 22, 1, 'fromEng'],
  ['REV', 12, 18, 13, 1, 1, 'toEng'],
  ['2MA', 2, 19, 2, 18, 1, 'toEng'], ['2MA', 2, 20, 2, 19, 14, 'both'],
];
// Daniel 3: the Song of the Three Youths. TVTMS maps only Vulgate 3:24-51; verses 52-90 follow on (Azariah 29-67).
LATIN_OVERRIDES.push(['DAN', 3, 52, 3, 1029, 39, 'both']);
for (const [book, sc, sv, ec, ev, n, dir] of LATIN_OVERRIDES) {
  for (let k = 0; k < n; k++) {
    pairs.latin.push({ book, sc, sv: sv + k, ec, ev: ev + k, override: true, toEngOnly: dir === 'toEng', fromEngOnly: dir === 'fromEng' });
  }
}

// NABRE (and so the US Lectionary) numbers Daniel 3 as the Vulgate does, the Song included: "Daniel 3:25, 34-43"
// is the Prayer of Azariah, 3:91-97 is the English 3:24-30 and 3:98-100 the English 4:1-3.
for (const [sc, sv, ec, ev, n] of [[3, 24, 3, 1001, 67], [3, 91, 3, 24, 7], [3, 98, 4, 1, 3]]) {
  for (let k = 0; k < n; k++) pairs.hebrew.push({ book: 'DAN', sc, sv: sv + k, ec, ev: ev + k, override: true, toEngOnly: false, fromEngOnly: false });
}

// Build two lookup directions, first assignment wins, then RLE-encode non-identity runs.
function rle(entries) {
  // entries: [book, fromC, fromV, toC, toV] sorted
  entries.sort((x, y) => x[0].localeCompare(y[0]) || x[1] - y[1] || x[2] - y[2]);
  const segs = [];
  for (const [b, fc, fv, tc, tv] of entries) {
    const last = segs[segs.length - 1];
    if (last && last[0] === b && last[1] === fc && last[3] === tc && fv === last[2] + last[5] && tv === last[4] + last[5]) last[5]++;
    else segs.push([b, fc, fv, tc, tv, 1]);
  }
  const byBook = {};
  for (const [b, ...rest] of segs) (byBook[b] ||= []).push(rest);
  return byBook;
}

const out = {};
for (const [t, list] of Object.entries(pairs)) {
  const toEng = new Map(), fromEng = new Map();
  // overrides first so that they win
  for (const p of [...list.filter((x) => x.override), ...list.filter((x) => !x.override)]) {
    const sk = `${p.book} ${p.sc}:${p.sv}`, ek = `${p.book} ${p.ec}:${p.ev}`;
    if (!p.fromEngOnly && !toEng.has(sk)) toEng.set(sk, [p.book, p.sc, p.sv, p.ec, p.ev]);
    if (!p.toEngOnly && !fromEng.has(ek)) fromEng.set(ek, [p.book, p.ec, p.ev, p.sc, p.sv]);
  }
  const diff = (m) => [...m.values()].filter(([, a, b, c, d]) => a !== c || b !== d);
  out[t] = { toEnglish: rle(diff(toEng)), fromEnglish: rle(diff(fromEng)) };
  console.log(`${t}: ${toEng.size} mapped verses, ${diff(toEng).length} differ from English`);
}

const js = `// GENERATED by scripts/build-versification.mjs from STEPBible TVTMS (CC BY 4.0,
// https://github.com/STEPBible/STEPBible-Data). Do not edit by hand.
// Format: { tradition: { toEnglish|fromEnglish: { BOOK: [[fromC, fromV, toC, toV, count], ...] } } }
export const V11N = ${JSON.stringify(out)};
`;
fs.writeFileSync(path.join(ROOT, 'src', 'lib', 'v11n-data.js'), js);
console.log(`wrote src/lib/v11n-data.js (${(js.length / 1024).toFixed(0)} KB)`);
