// Hold-out test of the lectionary engine: learn from some verified years, predict others, compare.
//   node scripts/validate-lectionary.mjs [trainYears…] -- [testYears…]
import path from 'node:path';
import { parseReference } from '../src/lib/reference.js';
import { learnLectionary, predictReadings, readingsSig } from './lib/lectionary.mjs';
import { DATA, readJSON } from './lib/util.mjs';

const args = process.argv.slice(2);
const sep = args.indexOf('--');
const train = (sep < 0 ? ['2026', '2027', '2028'] : args.slice(0, sep)).map(Number);
const test = (sep < 0 ? ['2029', '2030'] : args.slice(sep + 1)).map(Number);

const model = learnLectionary({ years: train });
const ranges = (c) => (typeof c === 'string' ? parseReference(c, { scheme: 'hebrew' }) : c?.alternatives?.[0]?.ranges || []);
const sig = (c) => ranges(c).map((r) => `${r.book}${r.start}`).join(';');

let days = 0, ok = 0, partial = 0, miss = 0;
const how = {};
const wrong = [];
for (const y of test) {
  const data = readJSON(path.join(DATA, 'liturgy', 'of', `${y}.json`));
  for (const [date, d] of Object.entries(data.days)) {
    if (!d.readings?.gospel) continue;
    days++;
    const p = predictReadings(model, data.days, date);
    const src = p.how.split(':')[0];
    how[src] = (how[src] || 0) + 1;
    if (!p.readings) { miss++; wrong.push(`${date} NONE (${d.celebrations[0].key})`); continue; }
    const [pr1, pg] = readingsSig(p.readings).split('|'), [ar1, ag] = readingsSig(d.readings).split('|');
    const g = pg === ag, r1 = pr1 === ar1;
    if (g && r1) ok++;
    else { partial++; const t = (x) => (typeof x === "string" ? x : x?.text); wrong.push(`${date} ${p.how} [${g ? "" : "G"}${r1 ? "" : "R1"}]: ${t(p.readings.first_reading)} | ${t(p.readings.gospel)}  //  ${t(d.readings.first_reading)} | ${t(d.readings.gospel)}`); }
  }
}
console.log(`train ${train.join(',')} -> test ${test.join(',')}: ${days} days, ${ok} exact (${((100 * ok) / days).toFixed(1)}%), ${partial} differ, ${miss} unpredicted; by source`, how);
console.log(wrong.slice(0, +process.env.N || 25).join('\n'));
