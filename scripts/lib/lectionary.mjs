// Lectionary engine: the readings of the principal Mass for any day of any year (current calendar, USA).
//
// Every day has a "weekday key" – the seasonal day it would be without saints (OrdWeekday14Tuesday |
// YEAR II, AdventWeekdayDec17, LentWeekday3Friday …). The Liturgical Calendar API omits the weekday when
// a memorial replaces it, so the key is worked out from the other weekdays of the same week.
//
// 1. Learned from the verified years (USCCB-derived 2026-27, Seventy-Three 2028-30):
//    • feasts & solemnities ranking first: their own readings;
//    • memorials: their own readings only if identical every year they occurred on different weekdays;
//    • every other day: the readings of its weekday key.
// 2. Fallback for Sundays / weekdays never observed: the complete Tamil Catholic Lectionary.
import fs from 'node:fs';
import path from 'node:path';
import { parseReference } from '../../src/lib/reference.js';
import { DATA, readJSON } from './util.mjs';
import { tamilLectionary } from './tamil.mjs';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAY_RE = /^(Ord|Advent|Lent|Easter)Weekday(\d+)(\w+day)$/;
const isVigil = (c) => c.vigil || /_vigil$/.test(c.key);
const dateObj = (iso) => new Date(`${iso}T12:00:00Z`);
const iso = (d) => d.toISOString().slice(0, 10);
const shift = (date, n) => iso(new Date(dateObj(date).getTime() + n * 864e5));
const text = (c) => (typeof c === 'string' ? c : c?.text || '');

/** Comparable signature of a day's readings: where the first reading and the Gospel begin. */
export function readingsSig(r) {
  const at = (c) => {
    const x = parseReference(text(c).replace(/^Cf\.\s*/, '').split(/\s+or\s+|\|/)[0], { scheme: 'hebrew' })[0];
    return x ? `${x.book}${x.start.join(':')}` : text(c);
  };
  return `${at(r.first_reading)}|${at(r.gospel)}`;
}

/** Sunday cycle (A/B/C) of the liturgical year a date belongs to. */
export function sundayCycle(date) {
  const y = +date.slice(0, 4);
  const christmas = dateObj(`${y}-12-25`);
  const advent1 = shift(`${y}-12-25`, -(christmas.getUTCDay() || 7) - 21);
  const litYear = date >= advent1 ? y + 1 : y; // year in which the liturgical year mostly falls
  return 'ABC'[(((litYear - 2026) % 3) + 3) % 3];
}

// feasts whose Gospel follows the Sunday cycle although the calendar gives them none
const CYCLE_FEASTS = new Set(['EasterVigil', 'Transfiguration']);
// weekdays read differently in the year whose Sunday already uses their usual passage
const CYCLE_WEEKDAYS = { AdventWeekday1Monday: 'A', EasterWeekday4Monday: 'A', OrdWeekday18Monday: 'A', OrdWeekday18Tuesday: 'A', LentWeekday5Monday: 'C' };
// memorials with readings of their own in the Lectionary (sources sometimes print the weekday's instead)
const PROPER_MEMORIALS = {
  StsTimothyTitus: { first_reading: '2 Timothy 1:1-8', gospel: 'Luke 10:1-9' },
  StBarnabasAp: { first_reading: 'Acts 11:21b-26; 13:1-3', gospel: 'Matthew 10:7-13' },
  StMartha: { first_reading: '1 John 4:7-16', gospel: 'John 11:19-27' },
  BeheadingJohnBaptist: { first_reading: 'Jeremiah 1:17-19', gospel: 'Mark 6:17-29' },
  OurLadyOfSorrows: { first_reading: 'Hebrews 5:7-9', gospel: 'John 19:25-27' },
  GuardianAngels: { first_reading: 'Exodus 23:20-23a', gospel: 'Matthew 18:1-5, 10' },
  ImmaculateHeart: { first_reading: 'Isaiah 61:9-11', gospel: 'Luke 2:41-51' },
  MaryMotherChurch: { first_reading: 'Genesis 3:9-15, 20', gospel: 'John 19:25-34' },
};
const keyOf = (c, date) => `${c.key}|${c.cycle || (CYCLE_FEASTS.has(c.key) ? 'YEAR ' + sundayCycle(date) : '')}`;

/** The weekday key of a date (null for Sundays): the seasonal day it would be without saints. */
export function weekdayKey(days, date) {
  const d = dateObj(date);
  const dow = d.getUTCDay();
  if (dow === 0) return null;
  const cel = (x) => (days[x]?.celebrations || []).filter((c) => !isVigil(c));
  const k = weekdayKeyRaw(cel, date, d, dow);
  const special = k && CYCLE_WEEKDAYS[k.split('|')[0]];
  return special ? k.replace('|', sundayCycle(date) === special ? `:${special}|` : ':other|') : k;
}

function weekdayKeyRaw(cel, date, d, dow) {
  const own = cel(date).find((c) => c.grade === 0);
  if (own) return `${own.key}|${own.cycle || ''}`;
  // the calendar omitted the weekday because a saint is kept: work it out
  for (let back = 1; back < dow; back++) if (cel(shift(date, -back)).some((c) => c.key === 'AshWednesday')) return `${DAY_NAMES[dow]}AfterAshWednesday|`;
  const m = d.getUTCMonth(), day = d.getUTCDate();
  if (m === 11 && day >= 17 && day <= 24) return `AdventWeekdayDec${day}|`;
  if (m === 11 && day >= 29) return `ChristmasWeekdayDec${day}|`;
  if (m === 0 && day <= 13) {
    for (let back = 1; back <= 6; back++) if (cel(shift(date, -back)).some((c) => c.key === 'Epiphany')) return `DayAfterEpiphany${DAY_NAMES[dow]}|`;
    return `ChristmasWeekday${MONTHS[m]}${day}|`;
  }
  // another weekday of the same week names the season and week number
  for (let off = -dow + 1; off <= 6 - dow; off++) {
    if (!off) continue;
    for (const c of cel(shift(date, off))) {
      const w = c.grade === 0 && c.key.match(WEEKDAY_RE);
      if (w) return `${w[1]}Weekday${w[2]}${DAY_NAMES[dow]}|${c.cycle || ''}`;
    }
  }
  return null;
}

const yearFiles = () => fs.readdirSync(path.join(DATA, 'liturgy', 'of')).filter((f) => /^\d{4}\.json$/.test(f)).sort();

/** The readings most samples agree on (ties: the most recent sample, i.e. the newest source). */
function consensus(list) {
  const count = new Map();
  for (const s of list) count.set(s.sig, (count.get(s.sig) || 0) + 1);
  let best = null;
  for (const s of list) if (!best || count.get(s.sig) >= count.get(best.sig)) best = s;
  return best && { readings: best.readings, sig: best.sig, n: count.get(best.sig) };
}

export function learnLectionary({ years = null } = {}) {
  const samples = new Map(); // key|cycle -> [{date, readings, sig, weekdayKey, grade}]
  const weekdaySamples = new Map(); // weekday key -> [{date, readings, sig, top, grade}]
  const push = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
  for (const f of yearFiles()) {
    const y = readJSON(path.join(DATA, 'liturgy', 'of', f));
    if (y.readingsSource === 'lectionary-engine') continue; // never learn from our own predictions
    if (years && !years.includes(+f.slice(0, 4))) continue;
    for (const [date, d] of Object.entries(y.days)) {
      if (!d.readings?.gospel || !d.readings?.first_reading || d.engine) continue;
      const list = d.celebrations.filter((c) => !isVigil(c)).sort((a, b) => b.grade - a.grade);
      const top = list[0];
      if (!top) continue;
      const wk = weekdayKey(y.days, date);
      const s = { date, readings: d.readings, sig: readingsSig(d.readings), weekdayKey: wk, grade: top.grade, top: keyOf(top, date) };
      push(samples, s.top, s);
      if (wk) push(weekdaySamples, wk, s);
    }
  }
  const proper = new Map();
  for (const [k, list] of samples) {
    const grade = list[0].grade;
    if (grade === 1 || grade === 0) continue;
    const c = consensus(list);
    if (grade >= 4 || !list[0].weekdayKey) proper.set(k, c.readings); // feasts, Sundays, fixed days
    else {
      // a memorial has its own readings when two years on different weekdays agree
      const agree = list.filter((s) => s.sig === c.sig);
      if (new Set(agree.map((s) => s.weekdayKey)).size >= 2) proper.set(k, c.readings);
    }
  }
  // weekdays: from days that were nothing but the weekday (or a commemoration); a memorial without proper
  // readings is a weaker witness (sources differ on what they print), used only when the Tamil Lectionary is silent
  const weekday = new Map();
  for (const [wk, list] of weekdaySamples) {
    const pure = consensus(list.filter((s) => s.grade <= 1));
    if (pure) { weekday.set(wk, pure.readings); continue; }
    if (tamilReadings(wk)) continue;
    const plain = consensus(list.filter((s) => !proper.has(s.top) || readingsSig(proper.get(s.top)) !== s.sig));
    if (plain) weekday.set(wk, plain.readings);
  }
  for (const [key, own] of Object.entries(PROPER_MEMORIALS)) {
    const g = readingsSig(own).split('|')[1];
    const c = consensus((samples.get(`${key}|`) || []).filter((s) => s.sig.split('|')[1] === g));
    proper.set(`${key}|`, c ? c.readings : own);
  }
  // a memorial seen once has its own readings if its Gospel is no weekday's Gospel
  const gospelOf = (sig) => sig.split('|')[1];
  const weekdayGospels = new Set([...weekday.values()].map((r) => gospelOf(readingsSig(r))));
  for (const [, list] of weekdaySamples) for (const s of list) if (s.grade <= 1) weekdayGospels.add(gospelOf(s.sig));
  for (const t of tamilWeekdayReadings()) weekdayGospels.add(gospelOf(readingsSig(t)));
  for (const [k, list] of samples) {
    if (proper.has(k) || list[0].grade < 2 || list[0].grade >= 4 || !list[0].weekdayKey) continue;
    const own = list.filter((s) => !weekdayGospels.has(gospelOf(s.sig)));
    const c = consensus(own);
    if (c) proper.set(k, c.readings);
  }
  return { proper, weekday };
}

// ---------------------------------------------------------------- Tamil Lectionary fallback
const DAYS = { Monday: '1Mon', Tuesday: '2Tue', Wednesday: '3Wed', Thursday: '4Thu', Friday: '5Fri', Saturday: '6Sat' };
const SEASON = { Ord: 'OW', Advent: 'AW', Lent: 'LW', Easter: 'EW' };
const pad = (n) => String(n).padStart(2, '0');

const TAMIL_FEASTS = {
  BaptismLord: 'CW04-Baptism', HolyFamily: 'CW01-HolyFamily', Epiphany: 'CW03-Epiphany', PalmSun: 'LW06-0Sun',
  MonHolyWeek: 'LW06-1Mon', TueHolyWeek: 'LW06-2Tue', WedHolyWeek: 'LW06-3Wed', EasterVigil: 'LW06-6Sat', Easter: 'EW01-0Sun',
  MonOctaveEaster: 'EW01-1Mon', TueOctaveEaster: 'EW01-2Tue', WedOctaveEaster: 'EW01-3Wed', ThuOctaveEaster: 'EW01-4Thu',
  FriOctaveEaster: 'EW01-5Fri', SatOctaveEaster: 'EW01-6Sat', Ascension: 'EW07-Ascension', Pentecost: 'EW08-Pentecost',
  Trinity: 'OW00-Trinity', CorpusChristi: 'OW00-CorpusChristi', SacredHeart: 'OW00-SacredHeart', ChristKing: 'OW34-0Sun',
  Transfiguration: 'Transfiguration of the Lord',
};

function tamilIds(key, cycle) {
  let m;
  key = key.replace(/:\w+$/, '');
  const feast = TAMIL_FEASTS[key];
  if (feast) return cycle ? [`${feast} ${cycle.slice(-1)}`, feast] : [feast];
  if ((m = key.match(/^AdventWeekdayDec(\d+)$/))) return [`AW05-Dec${m[1]}`];
  if ((m = key.match(/^ChristmasWeekdayDec(\d+)$/))) return [`CW01-Dec${m[1]}`];
  if ((m = key.match(/^ChristmasWeekdayJan(\d+)$/))) return [`CW02-Jan${m[1]}`];
  if ((m = key.match(/^DayAfterEpiphany(\w+day)$/))) return [`CW03-Day${DAY_NAMES.indexOf(m[1])}`];
  if ((m = key.match(/^(\w+day)AfterAshWednesday$/))) return [`LW00-${DAYS[m[1]]}`];
  if ((m = key.match(WEEKDAY_RE)) && DAYS[m[3]]) {
    const base = `${SEASON[m[1]]}${pad(m[2])}-${DAYS[m[3]]}`;
    const yr = cycle === 'YEAR I' ? ' 1' : cycle === 'YEAR II' ? ' 2' : '';
    return yr ? [base, base + yr] : [base];
  }
  if ((m = key.match(/^(OrdSunday|Advent|Lent|Easter)(\d+)$/)) && cycle) {
    const season = { OrdSunday: 'OW', Advent: 'AW', Lent: 'LW', Easter: 'EW' }[m[1]];
    return [`${season}${pad(m[2])}-0Sun ${cycle.slice(-1)}`, `${season}${pad(m[2])}-0Sun`];
  }
  return null;
}

const TYPE = { 1: 'first_reading', 2: 'responsorial_psalm', 3: 'second_reading', 5: 'gospel_acclamation', 6: 'gospel' };

/** Readings from the Tamil Lectionary for a key|cycle, as English citation strings. */
export function tamilReadings(kc) {
  const [key, cycle] = kc.split('|');
  const ids = tamilIds(key, cycle);
  if (!ids) return null;
  const { byDay, toEnglish } = tamilLectionary();
  const out = {};
  for (const id of ids) {
    for (const r of byDay.get(id) || []) {
      const k = TYPE[Math.floor(r.type)];
      if (!k || out[k]) continue; // first variant wins (6.1 long form before 6.11 short form)
      const en = toEnglish(r.ref);
      if (en) out[k] = en;
    }
  }
  return out.gospel && out.first_reading ? out : null;
}

/** Every weekday of the Tamil Lectionary (for telling a memorial's own Gospel from a weekday's). */
function tamilWeekdayReadings() {
  const { byDay, toEnglish } = tamilLectionary();
  const out = [];
  for (const [id, rows] of byDay) {
    if (!/^(OW|AW|LW|EW|CW)\d\d-(\d[A-Z]|Dec|Jan|Day)/.test(id) || /0Sun/.test(id)) continue;
    const g = rows.find((r) => Math.floor(r.type) === 6);
    const en = g && toEnglish(g.ref);
    if (en) out.push({ first_reading: '', gospel: en });
  }
  return out;
}

/**
 * Predict the principal Mass readings for one date of a year (days = that year's celebrations by date).
 * Returns { readings, how }; reading values are learned citation objects or plain strings (Tamil fallback).
 */
export function predictReadings(model, days, date) {
  const list = (days[date]?.celebrations || []).filter((c) => !isVigil(c)).sort((a, b) => b.grade - a.grade);
  const wk = weekdayKey(days, date);
  for (const c of list) {
    if (c.grade <= 1 && wk) break; // weekday or commemoration: the weekday's readings
    if (model.proper.has(keyOf(c, date))) return { readings: model.proper.get(keyOf(c, date)), how: `learned:${c.key}` };
    if (c.grade >= 4) {
      const t = tamilReadings(`${c.key}|${c.cycle || 'YEAR ' + sundayCycle(date)}`);
      if (t) return { readings: t, how: `tamil:${c.key}` };
    }
  }
  if (wk && model.weekday.has(wk)) return { readings: model.weekday.get(wk), how: `learned:${wk}` };
  const t = wk && tamilReadings(wk);
  if (t) return { readings: t, how: `tamil:${wk}` };
  return { readings: null, how: `none:${list[0]?.key}` };
}
