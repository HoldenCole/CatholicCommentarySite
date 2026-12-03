// Sanity checks across the imported data:
//   * every liturgical citation resolves to Douay-Rheims text
//   * how many readings have commentary available
//   node scripts/verify-data.mjs [year]
import fs from 'node:fs';
import path from 'node:path';
import { fromCanonical } from '../src/lib/versification.js';
import { rangesOverlap, formatRange, WHOLE } from '../src/lib/reference.js';
import { ROOT, DATA, readJSON } from './lib/util.mjs';

const year = process.argv[2] || String(new Date().getFullYear());
const bibleCache = {};
const bible = (book) => (bibleCache[book] ||= readJSON(path.join(DATA, 'bibles', 'dra', `${book}.json`)));
const COMM = path.join(ROOT, 'dist', 'data', 'commentary');
const haveCommentary = fs.existsSync(COMM);
const commCache = {};
const commentary = (book, ch) => {
  const k = `${book}/${ch}`;
  if (!(k in commCache)) {
    const p = path.join(COMM, book, `${ch}.json`);
    commCache[k] = fs.existsSync(p) ? readJSON(p).entries : [];
  }
  return commCache[k];
};

/** Resolve a canonical range to DRA verse texts. */
function draVerses(r) {
  const b = bible(r.book);
  const out = [];
  for (let c = r.start[0]; c <= r.end[0]; c++) {
    const v1 = c === r.start[0] ? r.start[1] : 1;
    const v2 = c === r.end[0] ? r.end[1] : WHOLE;
    for (let v = v1; v <= (v2 === WHOLE ? 200 : v2); v++) {
      const [nc, nv] = fromCanonical('vulgate', r.book, c, v);
      const t = b.chapters[nc]?.[nv];
      if (t) out.push(t);
      else if (v2 !== WHOLE) out.push(null);
    }
  }
  return out;
}

let refs = 0, missingText = 0, withComm = 0;
const problems = [];
function check(date, label, citation) {
  for (const alt of citation.alternatives) {
    for (const r of alt.ranges) {
      refs++;
      const vs = draVerses(r);
      const miss = vs.filter((v) => v == null).length;
      if (!vs.length || miss) { missingText++; problems.push(`${date} ${label}: ${formatRange(r)} (${miss}/${vs.length} verses missing)`); }
      if (haveCommentary) {
        const n = [];
        for (let c = r.start[0]; c <= r.end[0]; c++) n.push(...commentary(r.book, c).filter((e) => rangesOverlap({ book: r.book, start: e.s, end: e.e }, r)));
        if (n.length) withComm++;
      }
    }
  }
}

const of = readJSON(path.join(DATA, 'liturgy', 'of', `${year}.json`));
for (const [date, d] of Object.entries(of.days)) {
  for (const [k, c] of Object.entries(d.readings || {})) check(date, `OF ${k}`, c);
  for (const cel of d.celebrations) for (const m of cel.masses) for (const [k, c] of Object.entries(m.readings)) check(date, `OF ${cel.key} ${k}`, c);
}
const ef = readJSON(path.join(DATA, 'liturgy', 'ef', `${year}.json`));
for (const [date, ps] of Object.entries(ef.days)) for (const p of ps) for (const s of p.sections) if (s.citation) check(date, `EF ${s.id}`, s.citation);

console.log(`${year}: ${refs} citation ranges, ${missingText} with missing DRA text, ${haveCommentary ? `${withComm} with commentary (${((100 * withComm) / refs).toFixed(1)}%)` : 'commentary not built'}`);
const uniq = [...new Set(problems.map((p) => p.replace(/^\S+ /, '')))];
if (uniq.length) console.log(`distinct problems (${uniq.length}):\n  ` + uniq.slice(0, 40).join('\n  '));

// Writers: each person needs a date (for the ages on the Writers page and the order of the commentary).
// A new writer from the upstream database without one is classified in config/authors.mjs (OVERRIDES,
// TRADITION) before it is published: this stops the build until that is done.
const undated = readJSON(path.join(DATA, 'authors.json')).authors.filter((a) => a.kind === 'person' && a.year == null);
if (undated.length) {
  console.error(`Writers without a date (add them to config/authors.mjs, with their tradition): ${undated.map((a) => a.folder || a.name).join(', ')}`);
  process.exitCode = 1;
}

// Copyright: only public-domain or openly licensed text is published (the Copyright page, #/legal).
// The popes' own words (© Libreria Editrice Vaticana) are never kept in the data: each citation has only
// a key to a summary written for Glossa. Modern translations in the upstream commentary database
// (config/authors.mjs isModernTranslation) are left out of the built commentary.
{
  const { isModernTranslation } = await import('../config/authors.mjs');
  const papal = readJSON(path.join(DATA, 'papal', 'citations.json')).citations;
  const withText = papal.filter((c) => 'excerpt' in c || 'text' in c);
  if (withText.length) { console.error(`${withText.length} papal citations carry the popes' text: run scripts/import-papal.mjs`); process.exitCode = 1; }
  const sumFile = path.join(DATA, 'papal', 'summaries.json');
  const sums = fs.existsSync(sumFile) ? readJSON(sumFile) : {};
  const unsummarised = papal.filter((c) => !sums[c.key]).length;
  if (unsummarised) console.log(`${unsummarised} papal citations without a summary (shown as a link only)`);
  const comm = path.join(ROOT, 'dist', 'data', 'commentary');
  if (fs.existsSync(comm)) {
    let modern = 0;
    for (const b of fs.readdirSync(comm)) {
      if (!fs.statSync(path.join(comm, b)).isDirectory()) continue;
      for (const f of fs.readdirSync(path.join(comm, b))) {
        for (const e of readJSON(path.join(comm, b, f)).entries || []) if (e.k !== 'papal' && e.t && isModernTranslation(e.t, e.u || '')) modern++;
      }
    }
    if (modern) { console.error(`${modern} passages in modern copyrighted translations are in the built commentary`); process.exitCode = 1; }
  }
}
