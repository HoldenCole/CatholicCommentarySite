// Fill in the saints' names where the 1962 propers in data/liturgy/ef/ still read "N."
// (import-liturgy does this on import; this patches data already imported).
// node scripts/fix-ef-names.mjs
import fs from 'node:fs';
import path from 'node:path';
import { DATA, writeJSON } from './lib/util.mjs';
import { fillNames, hasPlaceholder } from '../config/ef-names.mjs';

const dir = path.join(DATA, 'liturgy', 'ef');
let fixed = 0;
const left = new Set();
for (const f of fs.readdirSync(dir).filter((x) => /^\d{4}\.json$/.test(x))) {
  const p = path.join(dir, f);
  const data = JSON.parse(fs.readFileSync(p, 'utf8'));
  for (const masses of Object.values(data.days)) {
    for (const m of masses) {
      fixed += fillNames(m);
      for (const s of m.sections) if (hasPlaceholder(s.en + '\n' + s.la)) left.add(`${m.title} [${(m.commemorations || []).join('; ')}] ${s.id}`);
    }
  }
  writeJSON(p, data);
}
console.log(`${fixed} sections given their saint's name; ${left.size} still with "N."`);
for (const x of left) console.log('  ', x);
