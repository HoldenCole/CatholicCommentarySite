// Pairs each chapter of The Imitation of Christ with the Gospel passages it echoes, and each Gospel passage with
// the chapter that echoes it best, for meditating the two together.
//  - Echoes: the chapter's vocabulary against every passage of six verses in the four Gospels (TF-IDF on content
//    words, archaic endings folded: "loveth" = "love"), keeping the strongest few from different places.
//  - Quotations: the Gospel references the 1940 translation prints in the text ("(John 8:12)").
// Output: data/imitation/gospel.json { chapters: { "b-c": [[book, [c, v], [c, v], score, how]] }, gospels: { BOOK: [[[c,v],[c,v], "b-c", score]] } }
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toCanonical } from '../src/lib/versification.js';
import { parseReference } from '../src/lib/reference.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const IM = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'imitation', 'imitation.json')));
const GOSPELS = ['MAT', 'MRK', 'LUK', 'JHN'];

const STOP = new Set(`a about above after again against all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just me more most my myself no nor not now of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself yourselves thee thou thy thine ye unto hath hast doth dost shall shalt said saith say says one may might must let us upon things thing many much every even yet therefore thus whatever whoever also behold come came go went made make done day like well great man men lord jesus christ god`.split(/\s+/));
const stem = (w) => {
  if (w.length <= 4) return w;
  return w.replace(/(eth|est)$/, '').replace(/(ies)$/, 'y').replace(/(ness|ment|ful|ly)$/, '').replace(/(ing|ed|es|s)$/, '').replace(/e$/, '');
};
const toks = (t) => t.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)).map(stem).filter((w) => w.length > 2 && !STOP.has(w));

// documents: Gospel passages of six verses (every three), and the chapters of the Imitation
const docs = [];
for (const b of GOSPELS) {
  const chs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'bibles', 'dra', `${b}.json`))).chapters;
  for (const [c, vs] of Object.entries(chs)) {
    const nums = Object.keys(vs).map(Number).sort((x, y) => x - y);
    for (let i = 0; i < nums.length; i += 3) {
      const span = nums.slice(i, i + 6);
      if (span.length < 3 && i > 0) break;
      const s = toCanonical('vulgate', b, +c, span[0]), e = toCanonical('vulgate', b, +c, span[span.length - 1]);
      docs.push({ kind: 'g', book: b, s, e, words: toks(span.map((v) => vs[v]).join(' ')) });
    }
  }
}
const chapters = IM.books.flatMap((bk) => bk.chapters.map((c) => ({ id: `${bk.n}-${c.n}`, text: `${c.title}. ${c.paras.join(' ')}` })));
for (const c of chapters) docs.push({ kind: 'i', id: c.id, words: toks(c.text), text: c.text });

const df = new Map();
for (const d of docs) for (const w of new Set(d.words)) df.set(w, (df.get(w) || 0) + 1);
const N = docs.length;
for (const d of docs) {
  const tf = new Map();
  for (const w of d.words) tf.set(w, (tf.get(w) || 0) + 1);
  const v = new Map();
  let norm = 0;
  for (const [w, n] of tf) { const dfw = df.get(w); if (dfw < 2 || dfw > N * 0.15) continue; const x = (1 + Math.log(n)) * Math.log(N / dfw); v.set(w, x); norm += x * x; }
  d.v = v; d.norm = Math.sqrt(norm) || 1;
}
const cos = (a, b) => { let s = 0; const [x, y] = a.v.size < b.v.size ? [a, b] : [b, a]; for (const [w, val] of x.v) { const o = y.v.get(w); if (o) s += val * o; } return s / (a.norm * b.norm); };

const gdocs = docs.filter((d) => d.kind === 'g');
const idocs = docs.filter((d) => d.kind === 'i');
const out = { chapters: {}, gospels: Object.fromEntries(GOSPELS.map((b) => [b, []])) };
const near = (a, b) => a.book === b.book && Math.abs(a.s[0] - b.s[0]) <= 0 && Math.abs(a.s[1] - b.s[1]) < 12;
for (const c of idocs) {
  const scored = gdocs.map((g) => [g, cos(c, g)]).sort((x, y) => y[1] - x[1]);
  const picked = [];
  for (const [g, s] of scored) {
    if (s < 0.08 || picked.length >= 4) break;
    if (picked.some(([p]) => near(p, g))) continue;
    picked.push([g, s]);
  }
  // the Gospel verses the translation names in the text
  const named = [...c.text.matchAll(/\(((?:Matt|Mark|Luke|John)[a-z]*\.?\s+\d+:\d+(?:[-–]\d+)?)\)/g)].flatMap((m) => parseReference(m[1].replace('–', '-')));
  out.chapters[c.id] = [
    ...named.map((r) => [r.book, r.start, r.end, 1, 'q']),
    ...picked.filter(([g]) => !named.some((r) => r.book === g.book && r.start[0] === g.s[0] && Math.abs(r.start[1] - g.s[1]) < 6)).map(([g, s]) => [g.book, g.s, g.e, +s.toFixed(3), 'e']),
  ];
}
// each Gospel passage: the chapter that echoes it best
for (const g of gdocs) {
  let best = null, bs = 0;
  for (const c of idocs) { const s = cos(c, g); if (s > bs) { bs = s; best = c; } }
  if (best && bs >= 0.08) out.gospels[g.book].push([g.s, g.e, best.id, +bs.toFixed(3)]);
}
fs.writeFileSync(path.join(ROOT, 'data', 'imitation', 'gospel.json'), JSON.stringify(out));
const n = Object.values(out.chapters).reduce((a, l) => a + l.length, 0);
console.log(`imitation ↔ gospel: ${n} pairings for ${idocs.length} chapters (${Object.values(out.chapters).filter((l) => l.length).length} with at least one); ${Object.values(out.gospels).reduce((a, l) => a + l.length, 0)} Gospel passages matched to a chapter`);
