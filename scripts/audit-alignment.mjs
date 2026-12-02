// Checks that commentary is filed under the right verse.
//  1. Numbering: where the Douay/Vulgate and modern numbering differ (Psalms, Song of Songs, Malachi…), does each
//     writer's quotation match the verse it is filed under, or the verse with the same number in the Douay?
//     A writer whose passages mostly match the Douay number would mean their references were read in the wrong system.
//  2. Neighbours: single-verse passages that clearly quote the verse before or after instead of their own.
// Run after the build: node scripts/audit-alignment.mjs   (reads dist/data)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromCanonical } from '../src/lib/versification.js';

const D = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'data');
const STOP = new Set('that with have this from they them their there which will shall unto upon your thou thee thine also when what were been into than then shalt hath said come made even every like more such things those these would should could only very hast doth before after over under because'.split(' '));
const words = (t) => new Set(t.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 4 && !STOP.has(w)));
const bible = {};
const B = (b) => (bible[b] ||= JSON.parse(fs.readFileSync(path.join(D, 'bibles', 'dra', `${b}.json`))).chapters);
const at = (b, c, v) => { const [dc, dv] = fromCanonical('vulgate', b, c, v); return B(b)[dc]?.[dv]; };
const score = (qw, t) => { if (!t) return null; const w = [...words(t)]; return w.length < 3 ? null : w.filter((x) => qw.has(x)).length / w.length; };

const byWriter = {};
let checked = 0, matched = 0, neighbour = 0;
for (const b of fs.readdirSync(path.join(D, 'commentary'))) {
  if (b.includes('.')) continue;
  for (const f of fs.readdirSync(path.join(D, 'commentary', b))) {
    const d = JSON.parse(fs.readFileSync(path.join(D, 'commentary', b, f)));
    for (const e of d.entries) {
      if (e.s[0] !== d.chapter || e.e[0] !== e.s[0] || e.e[1] !== e.s[1]) continue;
      const [c, v] = e.s;
      const qw = words(e.q);
      const ours = score(qw, at(b, c, v));
      if (ours == null) continue;
      checked++;
      if (ours >= 0.5) matched++;
      const [dc, dv] = fromCanonical('vulgate', b, c, v);
      if (dc !== c || dv !== v) {
        const dou = score(qw, B(b)[c]?.[v]);
        if (dou != null) {
          const w = (byWriter[e.a] ||= { ours: 0, douay: 0 });
          if (ours >= 0.5 && ours > dou + 0.2) w.ours++; else if (dou >= 0.5 && dou > ours + 0.2) w.douay++;
        }
      }
      if (ours < 0.2 && [at(b, c, v - 1), at(b, c, v + 1)].some((t) => (score(qw, t) ?? 0) >= 0.6)) neighbour++;
    }
  }
}
console.log(`${checked} single-verse passages checked; ${matched} quote their verse plainly; ${neighbour} (${(100 * neighbour / checked).toFixed(1)}%) quote a neighbouring verse instead`);
const suspect = Object.entries(byWriter).filter(([, w]) => w.douay >= 5 && w.douay > w.ours);
console.log(suspect.length ? `Writers whose references look like Douay numbering read as modern: ${suspect.map(([a, w]) => `${a} (${w.douay} vs ${w.ours})`).join(', ')}` : 'No writer’s references follow the wrong numbering system.');
process.exitCode = suspect.length ? 1 : 0;
