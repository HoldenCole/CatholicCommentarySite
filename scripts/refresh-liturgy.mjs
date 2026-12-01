// Keep the liturgy data at least three years ahead (run monthly by .github/workflows/refresh-liturgy.yml).
//
// For the current civil year and the next AHEAD years, both forms:
//   • a year with no data file is imported (current calendar: published lists where they exist,
//     otherwise the lectionary engine; 1962 Missal: Missalemeum);
//   • a year whose current-calendar readings came from the lectionary engine is imported again once a
//     published list (USCCB-derived or Seventy-Three) covers it.
// Then the Matins homilies and saints are attached to any new 1962 years.
//
//   node scripts/refresh-liturgy.mjs [--ahead 3]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { CACHE, DATA, SOURCES, readJSON } from './lib/util.mjs';
import { ensureS73, s73 } from './lib/s73.mjs';

const i = process.argv.indexOf('--ahead');
const AHEAD = i > 0 ? +process.argv[i + 1] : 3;
const now = new Date().getUTCFullYear();
const wanted = Array.from({ length: AHEAD + 1 }, (_, k) => now + k);

const file = (form, y) => path.join(DATA, 'liturgy', form, `${y}.json`);
const run = (script, ...args) => execFileSync('node', [path.join('scripts', script), ...args.map(String)], { stdio: 'inherit' });

// Which years the published lists cover now
function publishedYears() {
  const years = new Set();
  const src = SOURCES.liturgy.ordinaryReadings;
  const dir = path.join(CACHE, 'catholic-readings-api');
  try {
    if (fs.existsSync(path.join(dir, '.git'))) execFileSync('git', ['-C', dir, 'pull', '-q', '--ff-only'], { stdio: 'inherit' });
    else execFileSync('git', ['clone', '-q', '--depth', '1', '--branch', src.ref, src.repo, dir], { stdio: 'inherit' });
    for (const f of fs.readdirSync(path.join(dir, 'readings'))) if (/^\d{4}$/.test(f)) years.add(+f);
  } catch { /* offline: keep what we have */ }
  try {
    ensureS73();
    for (const d of Object.keys(s73('calendar.json').days)) years.add(+d.slice(0, 4));
  } catch { /* idem */ }
  return years;
}

const published = publishedYears();
const of = [], ef = [];
for (const y of wanted) {
  if (!fs.existsSync(file('of', y))) of.push(y);
  else if (readJSON(file('of', y)).readingsSource === 'lectionary-engine' && published.has(y)) of.push(y);
  if (!fs.existsSync(file('ef', y))) ef.push(y);
}
console.log(`Years wanted ${wanted[0]}–${wanted[wanted.length - 1]}; current calendar to import: ${of.join(', ') || 'none'}; 1962 Missal to import: ${ef.join(', ') || 'none'}`);
// Published years first, so the engine learns from them before predicting later ones
for (const y of of.sort()) run('import-liturgy.mjs', y, '--of');
for (const y of ef) run('import-liturgy.mjs', y, '--ef');
if (ef.length) {
  run('import-breviary.mjs'); // all years: the homily files are shared between years
  run('import-saints.mjs');
}
for (const y of of) run('verify-data.mjs', y);
