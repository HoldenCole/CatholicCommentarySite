// Cross-references per verse, from the Seventy-Three dataset:
//   OpenBible.info cross references (CC BY 4.0) with reader votes, and – for the deuterocanonical
//   books – the verses cited in Haydock's commentary and Challoner's notes (public domain).
//
// Output: dist/data/xref/<BOOK>/<ch>.json  { "<verse>": [[book, c1, v1, c2, v2, weight, src], …] }
// in canonical numbering, strongest first, at most 12 per verse.
//
//   node scripts/build-xrefs.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, writeJSON } from './lib/util.mjs';
import { ensureS73, s73, gToCanonical } from './lib/s73.mjs';

const OUT = path.join(ROOT, 'dist', 'data', 'xref');
const PER_VERSE = 12;
const MIN_VOTES = 3;

ensureS73({ fetch: false });
const { r } = s73('xrefs.json');
const chapters = new Map(); // "BOOK/ch" -> { v: [...] }
let kept = 0, total = 0;

for (let g = 0; g < r.length; g++) {
  if (!r[g]) continue;
  const from = gToCanonical(g);
  if (!from) continue;
  const list = [];
  for (const item of r[g].split(';')) {
    const p = item.split(',');
    total++;
    let t, span = 0, weight, src = 'o';
    if (p.length === 2) { t = +p[0]; weight = +p[1]; }
    else if (p.length === 3) { t = +p[0]; span = +p[1]; weight = +p[2]; }
    else { t = +p[0]; span = +p[1]; weight = +p[2] * 10; src = p[3]; } // commentators' citations: n notes
    if (src === 'o' && weight < MIN_VOTES) continue;
    const a = gToCanonical(t);
    const z = gToCanonical(t + span);
    if (!a || !z || a.book !== z.book) continue;
    list.push([a.book, a.c, a.v, z.c, z.v, weight, src]);
  }
  if (!list.length) continue;
  list.sort((x, y) => y[5] - x[5]);
  const key = `${from.book}/${from.c}`;
  if (!chapters.has(key)) chapters.set(key, {});
  const ch = chapters.get(key);
  ch[from.v] = (ch[from.v] || []).concat(list).slice(0, PER_VERSE);
  kept += Math.min(list.length, PER_VERSE);
}

fs.rmSync(OUT, { recursive: true, force: true });
let bytes = 0;
for (const [key, data] of chapters) {
  const p = path.join(OUT, `${key}.json`);
  writeJSON(p, data);
  bytes += fs.statSync(p).size;
}
console.log(`${total} cross-references read, ${kept} kept (≥${MIN_VOTES} votes or cited by Haydock/Challoner, max ${PER_VERSE}/verse), ${chapters.size} chapter files, ${(bytes / 1e6).toFixed(1)} MB`);
