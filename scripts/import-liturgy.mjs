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
import { V11N } from '../src/lib/v11n-data.js';
import { execFileSync } from 'node:child_process';
import { CACHE, DATA, SOURCES, fetchRetry, writeJSON, sleep } from './lib/util.mjs';
import { ensureS73, s73, gToCanonical } from './lib/s73.mjs';
import { learnLectionary, predictReadings } from './lib/lectionary.mjs';
import { fixDay } from './fix-liturgy.mjs';
import { tamilLectionary } from './lib/tamil.mjs';
import { fillNames } from '../config/ef-names.mjs';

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
  if (!fs.existsSync(ydir)) {
    const s = dailyReadingsS73(year);
    return Object.defineProperty(s, 'source', { value: Object.keys(s).length ? 'seventy-three' : 'lectionary-engine' });
  }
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
  return Object.defineProperty(out, 'source', { value: 'usccb' });
}

const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];

/**
 * Daily readings from the Seventy-Three calendar (Oct 2026 – 2030), used for years the USCCB-derived
 * list does not cover. Its verse ranges are exact Douay-Rheims verses, converted to canonical numbering.
 * The US file lists only the days that differ from the General Roman Calendar.
 */
function dailyReadingsS73(year) {
  ensureS73({ fetch: false });
  const gen = s73('calendar.json').days;
  const us = s73('calendar_US.json').days;
  const out = {};
  for (const [date, day] of Object.entries({ ...gen, ...us })) {
    if (!date.startsWith(String(year))) continue;
    const d = us[date]?.rd ? us[date] : gen[date];
    if (!d?.rd?.length) continue;
    const r = {};
    let nReading = 0, nPsalm = 0;
    for (const x of d.rd) {
      let key;
      if (/gospel/i.test(x.l)) key = 'gospel';
      else if (/psalm/i.test(x.l)) key = nPsalm++ ? `responsorial_psalm_${nPsalm}` : 'responsorial_psalm';
      else if (/epistle/i.test(x.l)) key = 'epistle';
      else key = `${ORD[nReading++] || `reading_${nReading}`}_reading`;
      const ranges = [];
      for (const [a, z] of x.g || []) {
        const ca = gToCanonical(a), cz = gToCanonical(z);
        if (!ca || !cz || ca.book !== cz.book) continue;
        const last = ranges[ranges.length - 1];
        // merge contiguous pieces ("1-2, 3-4" -> 1-4)
        if (last && last.book === ca.book && last.end[0] === ca.c && last.end[1] + 1 >= ca.v) { last.end = [cz.c, Math.max(last.end[1], cz.v)]; continue; }
        ranges.push({ book: ca.book, start: [ca.c, ca.v], end: [cz.c, cz.v] });
      }
      if (ranges.length) r[key] = { text: x.ref, alternatives: [{ text: x.ref, ranges }] };
    }
    // Vigil-style lists: the last "reading" before the Gospel is the Epistle
    if (r.seventh_reading && r.eighth_reading && !r.epistle) { r.epistle = r.eighth_reading; delete r.eighth_reading; if (r.responsorial_psalm_8) { r.responsorial_psalm_epistle = r.responsorial_psalm_8; delete r.responsorial_psalm_8; } }
    const mmdd = date.slice(5).replace('-', '');
    out[date] = { readings: r, usccb: `https://bible.usccb.org/bible/readings/${mmdd}${date.slice(2, 4)}.cfm` };
  }
  return out;
}

// Gospel -> acclamation, learned from every cached year of the Liturgical Calendar API
const ACCLAMATIONS = new Map();

// The acclamation belongs to a Mass, not to a Gospel: the same Gospel (or one starting at the same verse)
// is read on other days with other acclamations. So it is taken from the Lectionary entry for the same
// liturgical day (Saturday of Advent week 1 = "AW01-6Sat", the 14th Sunday of Ordinary Time in Year B =
// "OW14-0Sun B", a saint by name), and only when that entry's Gospel is ours. With no such entry, a
// Lectionary Gospel identical to ours whose acclamation is the same wherever it is read; otherwise none.
const chapterLens = new Map();
function chapterLen(book, c) {
  if (!chapterLens.has(book)) {
    const f = path.join(DATA, 'bibles', 'dra', `${book}.json`);
    const ch = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).chapters : {};
    chapterLens.set(book, Object.fromEntries(Object.entries(ch).map(([n, vv]) => [n, Math.max(...Object.keys(vv).map(Number))])));
  }
  return chapterLens.get(book)[c] || 60;
}
function verseSet(ranges) {
  const s = new Set();
  for (const r of ranges || []) {
    for (let c = r.start[0]; c <= r.end[0]; c++) {
      const a = c === r.start[0] ? r.start[1] : 1, z = c === r.end[0] ? r.end[1] : chapterLen(r.book, c);
      for (let v = a; v <= z && v < 400; v++) s.add(`${r.book}${c}:${v}`);
    }
  }
  return s;
}
const jaccard = (x, y) => { let i = 0; for (const v of x) if (y.has(v)) i++; return i ? i / (x.size + y.size - i) : 0; };
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pad = (n) => String(n).padStart(2, '0');
/** The Tamil Lectionary's code for one of our calendar's celebrations on a date (null for saints and the like) */
function lectCode(key, date) {
  const dt = new Date(`${date}T12:00:00Z`), d = dt.getUTCDay(), wd = `${d}${DOW[d]}`, m = dt.getUTCMonth() + 1, day = dt.getUTCDate();
  let x;
  if (m === 12 && day >= 17 && day <= 24 && d !== 0 && /^Advent/.test(key)) return `AW05-Dec${day}`;
  if ((x = key.match(/^AdventWeekday(\d)/))) return `AW0${x[1]}-${wd}`;
  if ((x = key.match(/^Advent(\d)$/))) return `AW0${x[1]}-0Sun`;
  if ((x = key.match(/^OrdWeekday(\d+)/))) return `OW${pad(x[1])}-${wd}`;
  if ((x = key.match(/^OrdSunday(\d+)$/))) return `OW${pad(x[1])}-0Sun`;
  if (key === 'ChristKing') return 'OW34-0Sun';
  if (/^(AshWednesday|\w+AfterAshWednesday)$/.test(key)) return `LW00-${wd}`;
  if ((x = key.match(/^LentWeekday(\d)/))) return `LW0${x[1]}-${wd}`;
  if ((x = key.match(/^Lent(\d)$/))) return `LW0${x[1]}-0Sun`;
  if (key === 'PalmSun') return 'LW06-0Sun';
  if (/HolyWeek$|^HolyThurs$|^GoodFri$/.test(key)) return `LW06-${wd}`;
  if (key === 'HolyThursChrism') return 'LW06-4Thu~Chrism';
  if (key === 'EasterVigil') return 'LW06-6Sat';
  if (key === 'Easter') return 'EW01-0Sun';
  if (/OctaveEaster$/.test(key)) return `EW01-${wd}`;
  if ((x = key.match(/^EasterWeekday(\d)/))) return `EW0${x[1]}-${wd}`;
  if ((x = key.match(/^Easter(\d)$/))) return `EW0${x[1]}-0Sun`;
  if (key === 'Ascension') return 'EW07-Ascension';
  if (key === 'Pentecost') return 'EW08-Pentecost';
  if (/^(Trinity|CorpusChristi|SacredHeart|ImmaculateHeart)$/.test(key)) return `OW00-${key}`;
  if (key === 'MaryMotherChurch') return 'OW00-MaryMotherofChurch';
  if (key === 'HolyFamily') return 'CW01-HolyFamily';
  if (m === 12 && day >= 29) return `CW01-Dec${day}`;
  if ((x = key.match(/^DayAfterEpiphany(\w+)/))) return `CW03-Day${DOW.indexOf(x[1].slice(0, 3))}`;
  if (key === 'Christmas2') return 'CW02-0Sun';
  if (m === 1 && day >= 2 && day <= 7 && /^ChristmasWeekday|^Christmas/.test(key)) return `CW02-Jan${day}`;
  if (key === 'Epiphany') return 'CW03-Epiphany';
  if (key === 'BaptismLord') return 'CW04-Baptism';
  return null;
}
const nameWords = (t) => new Set((t || '').toLowerCase().normalize('NFD').replace(/[^a-z ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !/^(the|and|of|saint|saints|sts|bishop|bishops|martyr|martyrs|virgin|priest|doctor|church|religious|abbot|pope|deacon|companions|apostle|apostles|his|her)$/.test(w)));
// The Tamil Bible numbers psalm verses without the title (as English Bibles do); the Lectionary (NAB) counts it
const PSA_SHIFT = V11N.hebrew.fromEnglish.PSA;
function hebrewPsalm(text) {
  const m = text.match(/^Psalms?\s+(\d+):(.*)$/);
  if (!m) return text;
  const c = +m[1];
  const verses = m[2].replace(/\d+/g, (v) => {
    const sh = PSA_SHIFT.find(([ec, ev, hc, hv, n]) => ec === c && +v >= ev && +v < ev + n && hc === c);
    return sh ? String(+v - sh[1] + sh[3]) : v;
  });
  return `Psalm ${c}:${verses}`;
}
let LECT = null;
function lectionary() {
  if (LECT) return LECT;
  const { byDay, toEnglish } = tamilLectionary();
  const raw = new Map(); // code -> { al, gos }
  for (const [code, rows] of byDay) {
    const al = rows.filter((r) => Math.floor(r.type) === 5).map((r) => toEnglish(r.ref.replace(/~.*$/, ''))).filter((a) => a && /\d/.test(a)).map(hebrewPsalm);
    const gos = rows.filter((r) => Math.floor(r.type) === 6).map((r) => toEnglish(r.ref.replace(/~.*$/, ''))).map((g) => g && parseAlternatives(g, { scheme: 'hebrew' })?.[0]?.ranges).filter((g) => g?.length);
    raw.set(code, { al, gos });
  }
  // A Sunday's cycle ("OW14-0Sun B") may give only its Gospel, the acclamation standing on the base day, or the reverse
  const days = new Map(); // code -> { acc, gospels: [verse set…], words }
  const byGospel = new Map(); // exact gospel key -> Set of acclamations
  for (const [code, r] of raw) {
    const base = raw.get(code.replace(/ [A-C12]$/, '')) || r;
    const al = r.al.length ? r.al : base.al, gos = r.gos.length ? r.gos : base.gos;
    if (!al.length || !gos.length) continue;
    days.set(code, { acc: al[0], gospels: gos.map(verseSet), words: /^[A-Z]W\d/.test(code) ? null : nameWords(code) });
    for (const g of gos) {
      const k = g.map((x) => `${x.book}${x.start.join(':')}-${x.end.join(':')}`).join(';');
      if (!byGospel.has(k)) byGospel.set(k, new Set());
      byGospel.get(k).add(al[0]);
    }
  }
  return (LECT = { days, byGospel });
}
/** The seasonal weekday a saint's day falls on, when the calendar lists only the saint ("OrdWeekday3Wednesday") */
const WEEKDAY = /^(OrdWeekday|LentWeekday|EasterWeekday|AdventWeekday)(\d+)/;
const SUNDAY = { OrdSunday: 'OrdWeekday', Lent: 'LentWeekday', Easter: 'EasterWeekday', Advent: 'AdventWeekday' };
function weekdayKey(date, days) {
  const dt = new Date(`${date}T12:00:00Z`), d = dt.getUTCDay();
  const name = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d];
  if (!d) return null;
  for (let back = -d; back <= 6 - d; back++) {
    if (!back) continue;
    const o = new Date(dt.getTime() + back * 864e5).toISOString().slice(0, 10);
    for (const c of days[o] || []) {
      let x = c.key.match(WEEKDAY);
      if (x) return `${x[1]}${x[2]}${name}`;
      x = c.key.match(/^(OrdSunday|Lent|Easter|Advent)(\d+)$/);
      if (x) return `${SUNDAY[x[1]]}${x[2]}${name}`;
    }
  }
  return null;
}
function acclamationFor(ranges, date, list, calendar) {
  if (!ranges?.length) return null;
  if (!list.some((c) => WEEKDAY.test(c.key))) {
    const wk = weekdayKey(date, calendar);
    if (wk) list = [...list, { key: wk, name: '', cycle: list[0]?.cycle }];
  }
  const { days, byGospel } = lectionary();
  const ours = verseSet(ranges);
  const fits = (e) => e && e.gospels.some((g) => jaccard(g, ours) >= 0.5);
  for (const c of list) {
    if (c.vigil || /_vigil$/.test(c.key)) continue;
    const code = lectCode(c.key, date);
    const cyc = (c.cycle || '').slice(-1);
    if (code) {
      for (const k of [`${code} ${cyc}`, code]) if (fits(days.get(k))) return days.get(k).acc;
      continue;
    }
    const w = nameWords(c.name);
    if (!w.size) continue;
    for (const [k, e] of days) {
      if (!e.words || !fits(e)) continue;
      let n = 0; for (const x of w) if (e.words.has(x)) n++;
      if (n / w.size >= 0.6) return e.acc;
    }
  }
  const same = byGospel.get(ranges.map((r) => `${r.book}${r.start.join(':')}-${r.end.join(':')}`).join(';'));
  return same?.size === 1 ? [...same][0] : null;
}

function learnAcclamations() {
  const dir = path.join(CACHE, 'litcal');
  if (!fs.existsSync(dir)) return;
  const norm = (t) => (t || '').replace(/[^0-9a-z:,-]/gi, '').toLowerCase();
  for (const f of fs.readdirSync(dir)) {
    let data;
    try { data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { continue; }
    for (const e of data.litcal || []) {
      const groups = typeof e.readings?.gospel === 'string' ? [e.readings] : Object.values(e.readings || {});
      for (const g of groups) if (g && typeof g.gospel === 'string' && g.gospel && g.gospel_acclamation) ACCLAMATIONS.set(norm(g.gospel), g.gospel_acclamation);
    }
  }
}

let model = null;
const engine = () => (model ||= learnLectionary());

async function importOF(year) {
  if (!ACCLAMATIONS.size) learnAcclamations();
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
  const cal = Object.fromEntries(Object.entries(days).map(([d, l]) => [d, { celebrations: l }]));
  let noDaily = 0, vigil = 0, acclamations = 0, predicted = 0;
  const normCite = (c) => (c?.text || '').replace(/[^0-9a-z:,-]/gi, '').toLowerCase();
  for (const [date, list] of Object.entries(days)) {
    list.sort((a, b) => b.grade - a.grade);
    if (!daily[date]) noDaily++;
    let readings = daily[date]?.readings ?? null;
    // The daily list carries only four readings; when the day's principal celebration has a single
    // Mass with a fuller set in the calendar data (the Easter Vigil), use that instead.
    const main = list[0];
    if (readings && main && !main.vigil && main.masses.length === 1 && main.masses[0].label === '' && Object.keys(main.masses[0].readings).length > Object.keys(readings || {}).length + 2) {
      readings = main.masses[0].readings;
      main.masses = [];
      vigil++;
      if (process.env.DEBUG) console.log("  using calendar Mass for", date, main.key);
    }
    // No verified list for this day (a year beyond the published sources, or a gap): the lectionary engine
    if (!readings?.gospel || !readings?.first_reading) {
      const p = predictReadings(engine(), cal, date);
      if (p.readings) {
        const r = {};
        for (const [k, v] of Object.entries(p.readings)) {
          const c = typeof v === 'string' ? cite(v, 'hebrew') : v;
          if (c) r[k] = c;
        }
        readings = { ...r, ...(readings || {}) };
        predicted++;
        list.engine = p.how;
      }
    }
    // Borrow the Gospel acclamation from the calendar data when it describes the same Mass;
    // otherwise from any year where the same Gospel has one (an acclamation belongs to its Gospel).
    if (readings && !readings.gospel_acclamation) {
      for (const c of list) for (const m of c.masses) {
        if (m.readings.gospel_acclamation && normCite(m.readings.gospel) === normCite(readings.gospel)) {
          readings = { ...readings, gospel_acclamation: m.readings.gospel_acclamation };
        }
      }
      const g = readings.gospel?.alternatives?.[0]?.ranges || [];
      const known = !readings.gospel_acclamation && (acclamationFor(g, date, list, days) || ACCLAMATIONS.get(normCite(readings.gospel)));
      const kc = known && cite(known, 'hebrew');
      if (kc && kc.alternatives?.length) readings = { ...readings, gospel_acclamation: kc };
    }
    if (readings?.gospel_acclamation) acclamations++;
    // Palm Sunday: the Gospel read at the procession with palms, by Sunday cycle
    if (readings && main?.key === 'PalmSun' && !readings.palm_gospel) {
      const cyc = (main.cycle || '').slice(-1);
      const palm = { A: 'Matthew 21:1-11', B: 'Mark 11:1-10 | John 12:12-16', C: 'Luke 19:28-40' }[cyc];
      if (palm) readings = { palm_gospel: cite(palm, 'hebrew'), ...readings };
    }
    const mmdd = date.slice(5).replace('-', '');
    out[date] = { readings, usccb: daily[date]?.usccb || `https://bible.usccb.org/bible/readings/${mmdd}${date.slice(2, 4)}.cfm`, celebrations: list };
    if (list.engine) out[date].engine = list.engine;
    fixDay(date, out[date]); // config/liturgy-fixes.mjs
  }
  writeJSON(path.join(DATA, 'liturgy', 'of', `${year}.json`), {
    form: 'ordinary', calendar: 'USA', year,
    readingsSource: daily.source,
    sources: [src.name, { usccb: SOURCES.liturgy.ordinaryReadings.name, 'seventy-three': 'Seventy-Three calendar', 'lectionary-engine': 'Lectionary engine (scripts/lib/lectionary.mjs)' }[daily.source]],
    note: 'readings = the day\'s principal Mass (USCCB); celebrations[].masses = proper/alternative Masses where known',
    generated: new Date().toISOString().slice(0, 10), days: out,
  });
  console.log(`OF ${year} (${daily.source}): ${Object.keys(out).length} days, ${noDaily} without a verified list, ${predicted} filled by the lectionary engine, ${vigil} full-vigil days, ${acclamations} with Gospel acclamation`);
}

// ---------------------------------------------------------------- 1962 Missal
// Known typos in upstream citations: { wrong: right }
const EF_CITATION_FIXES = { 'Lev 21:41, 43': 'Lev 23:41, 43' };
const CITE_RE = /^\s*\*([^*\n]+)\*\s*$/gm;
function efSection(s) {
  // a few upstream texts carry HTML entities ("qu&#509;sumus")
  const decode = (t) => (t || '').replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
  const [en, la] = (s.body?.[0] || []).map(decode);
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
    days[date].forEach(fillNames);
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
