// Gospel acclamations (Alleluia verses) for every Gospel of the Lectionary, from the
// Tamil Catholic Lectionary (public domain, https://github.com/jayarathina/Tamil-Catholic-Lectionary).
//
// The lectionary lists, per liturgical day, the acclamation (type 5) and the Gospel (type 6) with Tamil
// book abbreviations. Each Tamil abbreviation is identified automatically: it is the English book whose
// references (from our own reading lists) share the most chapter:verse signatures with it.
//
// Output: data/liturgy/acclamations.json  { "<canonical gospel key>": "<acclamation reference>" }
//   node scripts/import-acclamations.mjs
import path from 'node:path';
import { parseReference } from '../src/lib/reference.js';
import { DATA, writeJSON } from './lib/util.mjs';
import { TAMIL_REPO as REPO, tamilLectionary } from './lib/tamil.mjs';

const { rows, BOOK, toEnglish } = tamilLectionary();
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
