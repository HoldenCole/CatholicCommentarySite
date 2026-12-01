// Import the liturgical calendar and Mass readings for both forms of the Roman Rite.
//
//   data/liturgy/of/<year>.json   – Ordinary Form (current General Roman Calendar, USA),
//                                   lectionary citations from the Liturgical Calendar API.
//                                   Citation text is resolved against our own Bible at runtime.
//   data/liturgy/ef/<year>.json   – 1962 Missale Romanum (as used by the FSSP): full propers in
//                                   Latin and English from Missalemeum, plus parsed citations.
//
//   node scripts/import-liturgy.mjs                 # current + next civil year, both forms
//   node scripts/import-liturgy.mjs 2027 --of       # one year, one form
import fs from 'node:fs';
import path from 'node:path';
import { parseAlternatives } from '../src/lib/reference.js';
import { execFileSync } from 'node:child_process';
import { CACHE, DATA, SOURCES, fetchRetry, writeJSON, sleep } from './lib/util.mjs';

const args = process.argv.slice(2);
const years = args.filter((a) => /^\d{4}$/.test(a)).map(Number);
if (!years.length) {
  const y = new Date().getFullYear();
  years.push(y, y + 1);
}
const doOF = !args.includes('--ef');
const doEF = !args.includes('--of');

async function getJSON(url, cacheFile) {
  if (cacheFile && fs.existsSync(cacheFile)) return JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
  const res = await fetchRetry(url, { headers: { accept: 'application/json' } });
  const json = await res.json();
  if (cacheFile) writeJSON(cacheFile, json);
  return json;
}

const cite = (text, scheme) => {
  text = (text || '')
    .replace(/\s+and\s+/g, ', ')
    .replace(/(\d+[a-e]*)(?:-\d+[a-e]*)+-(\d+[a-e]*)/g, '$1-$2') // "9-10-11-12" -> "9-12"
    .replace(/[.\s]+$/, '')
    .trim();
  if (!/[a-z]/i.test(text)) return null;
  return { text, alternatives: parseAlternatives(text, { scheme }) };
};

// ---------------------------------------------------------------- Ordinary Form
const READING_KEYS = ['first_reading', 'responsorial_psalm', 'second_reading', 'gospel_acclamation', 'gospel'];
const MASS_LABELS = {
  night: 'Mass during the Night', dawn: 'Mass at Dawn', day: 'Mass during the Day', vigil: 'Vigil Mass',
  evening: 'Evening Mass', easter_vigil: 'Easter Vigil', palm_gospel: 'Procession with Palms',
  schema_one: 'Option I', schema_two: 'Option II', schema_three: 'Option III',
};

function normaliseMasses(readings) {
  if (!readings || typeof readings !== 'object') return [];
  const isFlat = READING_KEYS.some((k) => typeof readings[k] === 'string');
  const groups = isFlat ? { '': readings } : readings;
  const masses = [];
  for (const [key, r] of Object.entries(groups)) {
    if (!r || typeof r !== 'object') continue;
    const out = {};
    for (const [k, v] of Object.entries(r)) {
      if (typeof v !== 'string') continue;
      // NABRE/US-lectionary numbering ("hebrew" scheme for Psalms, Joel, Malachi…)
      const c = cite(v, 'hebrew');
      if (c) out[k] = c;
    }
    if (Object.keys(out).length) masses.push({ label: MASS_LABELS[key] ?? key, readings: out });
  }
  return masses;
}

// Daily lectionary citations (USCCB, one set per day). The LitCal source data is
// incomplete for Year B/C Sundays and Year I weekdays, so this is the primary list.
function dailyReadings(year) {
  const src = SOURCES.liturgy.ordinaryReadings;
  const dir = path.join(CACHE, 'catholic-readings-api');
  if (!fs.existsSync(path.join(dir, '.git'))) {
    execFileSync('git', ['clone', '-q', '--depth', '1', '--branch', src.ref, src.repo, dir], { stdio: 'inherit' });
  }
  const out = {};
  const ydir = path.join(dir, 'readings', String(year));
  if (!fs.existsSync(ydir)) return out;
  const KEYS = { firstReading: 'first_reading', psalm: 'responsorial_psalm', secondReading: 'second_reading', gospel: 'gospel' };
  for (const f of fs.readdirSync(ydir)) {
    const d = JSON.parse(fs.readFileSync(path.join(ydir, f), 'utf8'));
    const r = {};
    for (const [k, v] of Object.entries(d.readings || {})) {
      const c = KEYS[k] && cite(v, 'hebrew');
      if (c) r[KEYS[k]] = c;
    }
    out[d.date] = { readings: r, usccb: d.usccbLink };
  }
  return out;
}

async function importOF(year) {
  const src = SOURCES.liturgy.ordinary;
  const daily = dailyReadings(year);
  const us = await getJSON(src.api.replace('{year}', year), path.join(CACHE, 'litcal', `US-${year}.json`));
  // The national calendar sometimes leaves readings blank for universal feasts – fall back to
  // the General Roman Calendar for the same event key.
  const gen = await getJSON(src.fallbackApi.replace('{year}', year), path.join(CACHE, 'litcal', `GRC-${year}.json`));
  const genByKey = new Map(gen.litcal.map((e) => [e.event_key, e]));
  const days = {};
  let missing = 0;
  for (const e of us.litcal) {
    const date = e.date.slice(0, 10);
    if (!date.startsWith(String(year))) continue;
    let masses = normaliseMasses(e.readings);
    if (!masses.length && genByKey.has(e.event_key)) masses = normaliseMasses(genByKey.get(e.event_key).readings);
    if (!masses.length) missing++;
    (days[date] ||= []).push({
      key: e.event_key,
      name: e.name,
      grade: e.grade,
      gradeLabel: e.grade_lcl || undefined,
      color: e.color,
      season: e.liturgical_season || undefined,
      cycle: e.liturgical_year || undefined,
      psalterWeek: e.psalter_week || undefined,
      vigil: e.is_vigil_mass || undefined,
      common: e.common_lcl || undefined,
      masses,
    });
  }
  const out = {};
  let noDaily = 0, vigil = 0, acclamations = 0;
  const normCite = (c) => (c?.text || '').replace(/[^0-9a-z:,-]/gi, '').toLowerCase();
  for (const [date, list] of Object.entries(days)) {
    list.sort((a, b) => b.grade - a.grade);
    if (!daily[date]) noDaily++;
    let readings = daily[date]?.readings ?? null;
    // The daily list carries only four readings; when the day's principal celebration has a single
    // Mass with a fuller set in the calendar data (the Easter Vigil), use that instead.
    const main = list[0];
    if (main && !main.vigil && main.masses.length === 1 && main.masses[0].label === '' && Object.keys(main.masses[0].readings).length > Object.keys(readings || {}).length + 2) {
      readings = main.masses[0].readings;
      main.masses = [];
      vigil++;
      if (process.env.DEBUG) console.log("  using calendar Mass for", date, main.key);
    }
    // Borrow the Gospel acclamation from the calendar data when it describes the same Mass.
    if (readings && !readings.gospel_acclamation) {
      for (const c of list) for (const m of c.masses) {
        if (m.readings.gospel_acclamation && normCite(m.readings.gospel) === normCite(readings.gospel)) {
          readings = { ...readings, gospel_acclamation: m.readings.gospel_acclamation };
        }
      }
      if (readings.gospel_acclamation) acclamations++;
    }
    out[date] = { readings, usccb: daily[date]?.usccb, celebrations: list };
  }
  writeJSON(path.join(DATA, 'liturgy', 'of', `${year}.json`), {
    form: 'ordinary', calendar: 'USA', year,
    sources: [src.name, SOURCES.liturgy.ordinaryReadings.name],
    note: 'readings = the day\'s principal Mass (USCCB); celebrations[].masses = proper/alternative Masses where known',
    generated: new Date().toISOString().slice(0, 10), days: out,
  });
  console.log(`OF ${year}: ${Object.keys(out).length} days, ${noDaily} days without daily readings, ${vigil} full-vigil days, ${acclamations} with Gospel acclamation`);
}

// ---------------------------------------------------------------- 1962 Missal
// Known typos in upstream citations: { wrong: right }
const EF_CITATION_FIXES = { 'Lev 21:41, 43': 'Lev 23:41, 43' };
const CITE_RE = /^\s*\*([^*\n]+)\*\s*$/gm;
function efSection(s) {
  const [en, la] = s.body?.[0] || [];
  const out = { id: s.id, label: s.label, en: en || '', la: la || '' };
  if (['Lectio', 'Evangelium', 'Graduale', 'Introitus', 'Offertorium', 'Communio', 'Tractus', 'Sequentia'].some((k) => s.id.startsWith(k))) {
    for (const m of (en || '').matchAll(CITE_RE)) {
      const c = cite(EF_CITATION_FIXES[m[1].trim()] ?? m[1], 'vulgate');
      if (c && c.alternatives.length) { out.citation = c; break; }
    }
  }
  return out;
}

async function importEF(year) {
  const src = SOURCES.liturgy.extraordinary;
  const days = {};
  const d = new Date(Date.UTC(year, 0, 1));
  let calls = 0;
  while (d.getUTCFullYear() === year) {
    const date = d.toISOString().slice(0, 10);
    const cacheFile = path.join(CACHE, 'missalemeum', `${date}.json`);
    const fresh = !fs.existsSync(cacheFile);
    const propers = await getJSON(src.api.replace('{date}', date), cacheFile);
    if (fresh) { calls++; await sleep(250); }
    days[date] = propers.map((p) => ({
      id: p.info.id,
      title: p.info.title,
      rank: p.info.rank,
      colors: p.info.colors,
      description: p.info.description || undefined,
      commemorations: (p.info.commemorations || []).map((c) => c.title),
      sections: p.sections.map(efSection),
    }));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  writeJSON(path.join(DATA, 'liturgy', 'ef', `${year}.json`), {
    form: 'extraordinary', missal: '1962', year, source: src.name, license: src.license, generated: new Date().toISOString().slice(0, 10), days,
  });
  console.log(`EF ${year}: ${Object.keys(days).length} days (${calls} API calls)`);
}

for (const y of years) {
  if (doOF) await importOF(y);
  if (doEF) await importEF(y);
}
