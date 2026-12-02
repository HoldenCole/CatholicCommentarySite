// Finds quotations of Scripture in a text whose translator did not mark them, by matching runs of three content
// words against the Douay-Rheims. Wording differs between translations ("I am the Way, the Truth, and the Life"
// against "I am the way, and the truth, and the life"), so only the content words are compared, archaic endings
// folded; a verse is accepted only when at least two of its word-runs occur in the same sentence, and runs that
// occur in many verses ("the son of man") are ignored.
import fs from 'node:fs';
import path from 'node:path';
import { toCanonical } from '../../src/lib/versification.js';

const STOP = new Set(`a an the and or but if then so of to in into on upon at by for from with without within as is are was were be been being am do does did done have has had having not no nor this that these those it its he him his she her they them their we us our you your ye thee thou thy thine i me my mine who whom whose which what when where why how all any some every each there here also unto hath hast doth dost shall shalt will would should may might must can could let said saith say says one even yet very more most much many such than too only own same other again`.split(/\s+/));
const fold = (w) => (w.length > 4 ? w.replace(/(eth|est)$/, '').replace(/(ies)$/, 'y').replace(/(ing|ed|es|s)$/, '').replace(/e$/, '') : w);
export const words = (t) => t.toLowerCase().replace(/[’']s\b/g, '').replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)).map(fold).filter((w) => w.length > 1);
const tri = (ws) => { const out = []; for (let i = 0; i + 3 <= ws.length; i++) out.push(`${ws[i]} ${ws[i + 1]} ${ws[i + 2]}`); return out; };

let INDEX = null;
/** trigram -> verse ids; verse id -> [book, c, v] (canonical) */
export function loadIndex(root) {
  if (INDEX) return INDEX;
  const dir = path.join(root, 'data', 'bibles', 'dra');
  const grams = new Map();
  const verses = [];
  for (const f of fs.readdirSync(dir)) {
    if (f === 'index.json') continue;
    const book = f.replace('.json', '');
    const chs = JSON.parse(fs.readFileSync(path.join(dir, f))).chapters;
    for (const [c, vs] of Object.entries(chs)) for (const [v, text] of Object.entries(vs)) {
      const id = verses.length;
      const [cc, cv] = toCanonical('vulgate', book, +c, +v);
      verses.push([book, cc, cv]);
      for (const g of new Set(tri(words(text)))) { const l = grams.get(g); if (l) { if (l.length < 12) l.push(id); else l.common = true; } else grams.set(g, [id]); }
    }
  }
  INDEX = { grams, verses };
  return INDEX;
}

/** Quotations in a text: [[book, [c, v], [c, v]]] (adjacent verses merged) */
export function findQuotes(text, root) {
  const { grams, verses } = loadIndex(root);
  const found = new Map();
  for (const sentence of text.split(/(?<=[.?!;:])\s+/)) {
    // which words of the sentence each verse accounts for: a quotation covers at least five of them
    const ws = words(sentence);
    const cover = new Map();
    for (let i = 0; i + 3 <= ws.length; i++) {
      const l = grams.get(`${ws[i]} ${ws[i + 1]} ${ws[i + 2]}`);
      if (!l || l.common || l.length > 6) continue;
      for (const id of l) { const c = cover.get(id) || new Set(); c.add(i); c.add(i + 1); c.add(i + 2); cover.set(id, c); }
    }
    // and one unbroken stretch of at least four (a phrase said twice is not a quotation)
    const run = (c) => { const p = [...c].sort((x, y) => x - y); let best = 1, cur = 1; for (let i = 1; i < p.length; i++) { cur = p[i] === p[i - 1] + 1 ? cur + 1 : 1; best = Math.max(best, cur); } return best; };
    for (const [id, c] of cover) if (c.size >= 5 && run(c) >= 4) found.set(id, Math.max(found.get(id) || 0, c.size));
  }
  const ids = [...found.keys()].sort((x, y) => x - y);
  const out = [];
  for (const id of ids) {
    const [b, c, v] = verses[id];
    const last = out[out.length - 1];
    if (last && last[0] === b && last[2][0] === c && last[2][1] === v - 1) last[2] = [c, v];
    else out.push([b, [c, v], [c, v]]);
  }
  return out;
}
