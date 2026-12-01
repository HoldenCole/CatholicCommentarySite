// The Tamil Catholic Lectionary (public domain, https://github.com/jayarathina/Tamil-Catholic-Lectionary):
// a complete Lectionary keyed by liturgical day ("OW07-1Mon", "OW09-0Sun A", "LW02-3Wed"…).
// Book names are in Tamil; each abbreviation is identified automatically as the English book whose
// references (from our verified reading lists) share the most chapter:verse signatures with it.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseReference } from '../../src/lib/reference.js';
import { BOOK_BY_ID } from '../../src/lib/books.js';
import { CACHE, DATA, readJSON } from './util.mjs';

export const TAMIL_REPO = 'https://github.com/jayarathina/Tamil-Catholic-Lectionary';

let cache = null;

// Abbreviations of the Tamil Catholic Bible that are too rare (or too ambiguous) to identify by voting
const KNOWN = {
  'உரோ': 'ROM', 'பிலி': 'PHP', 'பில': 'PHM', 'யாக்': 'JAS', 'யூதா': 'JUD', 'யூதி': 'JDT', 'யோனா': 'JON',
  '1பேது': '1PE', '2பேது': '2PE', '1யோவா': '1JN', '2யோவா': '2JN', '3யோவா': '3JN', '1குறி': '1CH', '2குறி': '2CH',
  'சாஞா': 'WIS', 'சீஞா': 'SIR', 'இபா': 'SNG', 'எஸ்ரா': 'EZR', 'நெகே': 'NEH', 'மலா': 'MAL', 'ஆகா': 'HAG',
  'எஸ்(கி)': 'EST', 'தானி(இ)': 'DAN',
};

export function tamilLectionary() {
  if (cache) return cache;
  const dir = path.join(CACHE, 'tamil-lectionary');
  if (!fs.existsSync(path.join(dir, 'MySQL'))) execFileSync('git', ['clone', '-q', '--depth', '1', TAMIL_REPO, dir], { stdio: 'inherit' });
  const sql = fs.readFileSync(path.join(dir, 'MySQL', 'liturgy_lectionary_table_readings__list.sql'), 'utf8');
  const rows = [...sql.matchAll(/\('([^']*)',\s*([\d.]+),\s*'([^']*)'\)/g)].map((m) => ({ day: m[1], type: +m[2], ref: m[3] }));

  const split = (ref) => { const m = ref.match(/^([^\d\s:]*[^\d\s.:]|[1-4][^\d\s:]+)\s*:?\s*(\d.*)$/u); return m ? { abbr: m[1].trim(), nums: m[2].trim() } : null; };
  const sig = (nums) => nums.replace(/[a-e]/gi, '').replace(/\s+/g, '').replace(/\./g, ',').replace(/[–—]/g, '-');

  // English signatures from our verified reading lists
  const english = new Map();
  for (const f of fs.readdirSync(path.join(DATA, 'liturgy', 'of')).filter((x) => /^\d{4}\.json$/.test(x))) {
    const y = readJSON(path.join(DATA, 'liturgy', 'of', f));
    if (y.readingsSource === 'lectionary-engine') continue;
    for (const d of Object.values(y.days)) {
      if (d.engine) continue;
      for (const c of Object.values(d.readings || {})) {
        const m = c.text.match(/^((?:[1-4]\s)?[A-Za-z][A-Za-z ]*?)\s+(\d.*)$/);
        const book = m && parseReference(c.text)[0]?.book;
        if (!book) continue;
        const s = sig(m[2]);
        if (!english.has(s)) english.set(s, new Map());
        english.get(s).set(book, (english.get(s).get(book) || 0) + 1);
      }
    }
  }
  const votes = new Map();
  for (const r of rows) {
    const t = split(r.ref);
    if (!t) continue;
    const e = english.get(sig(t.nums));
    if (!e) continue;
    if (!votes.has(t.abbr)) votes.set(t.abbr, new Map());
    for (const [b, n] of e) votes.get(t.abbr).set(b, (votes.get(t.abbr).get(b) || 0) + n);
  }
  const BOOK = {};
  for (const [abbr, m] of votes) {
    const [best, n] = [...m].sort((a, b) => b[1] - a[1])[0];
    const total = [...m.values()].reduce((a, b) => a + b, 0);
    if (n >= 2 && n / total >= 0.6) BOOK[abbr] = best;
  }
  Object.assign(BOOK, KNOWN);

  /** "1சாமு3:9;யோவா6:68b" -> "1 Samuel 3:9; John 6:68b" (null if a book is unknown) */
  const toEnglish = (ref) => {
    const cf = /காண்க/u.test(ref); // Tamil "see" = cf.
    const parts = [];
    for (const piece of ref.split(';')) {
      const t = split(piece.trim());
      if (t && !BOOK[t.abbr]) return null;
      // The Tamil Bible numbers Daniel's Greek parts apart: 1 = the Song of the Three (Dan 3:24-90),
      // 2 = Susanna (Dan 13), 3 = Bel and the Dragon (Dan 14)
      if (t?.abbr === 'தானி(இ)') {
        const [ch, vv] = t.nums.split(/:(.*)/s);
        t.nums = ch === '1' ? `3:${vv.replace(/\d+/g, (n) => +n + 23)}` : `${{ 2: 13, 3: 14 }[ch] || ch}:${vv}`;
      }
      const nums = (t ? t.nums : piece).replace(/[^\x20-\x7E]+/g, '').trim().replace(/\./g, ', ').replace(/,(?=\S)/g, ', ');
      if (!nums) continue;
      parts.push(t ? `${BOOK_BY_ID[BOOK[t.abbr]].name} ${nums}` : nums);
    }
    return parts.length ? `${cf ? 'Cf. ' : ''}${parts.join('; ')}` : null;
  };

  const byDay = new Map();
  for (const r of rows) {
    if (!byDay.has(r.day)) byDay.set(r.day, []);
    byDay.get(r.day).push(r);
  }
  cache = { rows, byDay, BOOK, toEnglish };
  return cache;
}
