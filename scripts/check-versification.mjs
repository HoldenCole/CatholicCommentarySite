// Compare the Douay-Rheims, mapped to canonical numbering, against an English-numbered
// Bible (World English Bible, ebible.org) chapter by chapter, to find remaining gaps.
import fs from 'node:fs';
import path from 'node:path';
import { BOOKS } from '../src/lib/books.js';
import { toCanonical, fromCanonical } from '../src/lib/versification.js';
import { CACHE, DATA, download, unzip, readJSON } from './lib/util.mjs';

const zip = await download('https://ebible.org/Scriptures/eng-web-c_vpl.zip', path.join(CACHE, 'bibles', 'webc.zip'));
unzip(zip, path.join(CACHE, 'bibles', 'webc'));
const eng = {};
for (const l of fs.readFileSync(path.join(CACHE, 'bibles', 'webc', 'eng-web-c_vpl.txt'), 'utf8').split(/\r?\n/)) {
  const m = l.match(/^(\S+) (\d+):(\d+) /);
  if (m) ((eng[m[1]] ||= {})[m[2]] ||= new Set()).add(+m[3]);
}
const SKIP = new Set(['EST', 'DAN', 'TOB', 'JDT', 'SIR']); // different source texts (Vulgate vs Greek)
let bad = 0;
const report = [];
for (const b of BOOKS) {
  if (SKIP.has(b.id)) continue;
  const dra = readJSON(path.join(DATA, 'bibles', 'dra', `${b.id}.json`)).chapters;
  const got = {};
  for (const [c, vs] of Object.entries(dra)) for (const v of Object.keys(vs)) {
    const [cc, cv] = toCanonical('vulgate', b.id, +c, +v);
    (got[cc] ||= new Set()).add(cv);
  }
  const e = eng[b.ebible] || {};
  for (const c of new Set([...Object.keys(got), ...Object.keys(e)])) {
    const g = got[c] || new Set(), w = e[c] || new Set();
    // an English verse is "missing" only if it can't be resolved to any DRA verse
    const missing = [...w].filter((v) => !g.has(v) && !(() => { const [nc, nv] = fromCanonical('vulgate', b.id, +c, v); return dra[nc]?.[nv]; })()), extra = [...g].filter((v) => !w.has(v));
    if (missing.length || extra.length) { bad++; report.push(`${b.id} ${c}: DRA lacks [${missing}] extra [${extra}]`); }
  }
}
console.log(`${bad} chapters still differ`);
console.log(report.join('\n'));
