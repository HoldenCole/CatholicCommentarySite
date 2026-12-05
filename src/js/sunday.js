// Choosing the best few homilies and commentaries on a reading (homily preparation, the brief, the daily page).
// Sunday preparation itself is now part of homily preparation (#/workbench); #/sunday opens it on next Sunday.
import { passageGrams, entryQuality } from './quality.js';
import { commentaryFor, passageVerses, authors } from './data.js';
import { DEFAULT_TRADITIONS } from './commentary.js';
import { keywordMatcher } from './excerpt.js';
import { isoDate, addDays } from './util.js';

export function nextSunday(from = isoDate(new Date())) {
  const d = new Date(`${from}T12:00:00`);
  const add = (7 - d.getDay()) % 7;
  return addDays(from, add);
}

/** Pick the best few excerpts for a reading: homilies and Doctors first, focused passages over long ones. */
/** prefer: writers to bring forward (the saint of the day, when they wrote on this passage) */
export async function best(ranges, n = 3, { prefer = [] } = {}) {
  const [A, entries, verses] = await Promise.all([authors(), commentaryFor(ranges), Promise.all(ranges.map(passageVerses))]);
  const span = (e) => (e.e[0] - e.s[0]) * 200 + (e.e[1] - e.s[1]);
  const grams = passageGrams(verses.flat().map((v) => v.text));
  const score = (e) => {
    const a = A[e.a];
    let s = 0;
    if (e.b) s += 100; // read at Matins
    if (prefer.includes(e.a) && e.q.length >= 300) s += 50; // the saint of the day on the day's Gospel
    if (e.k === 'homily') s += 4;
    if (e.k === 'papal') s += 2;
    if (a.roles.includes('doctor')) s += 3;
    if (a.roles.includes('pope')) s += 2;
    if (a.roles.includes('saint')) s += 1;
    if (span(e) <= 6) s += 2;
    // written on a whole chapter or more, not on these verses: rarely a line to preach from
    if (span(e) >= 200) s -= 6;
    if (e.q.length < 300) s -= 3;
    if (e.q.length > 6000) s -= 2;
    return s + entryQuality(e.q, grams); // more than a restatement, less than a dispute
  };
  const pool = entries.filter((e) => A[e.a] && DEFAULT_TRADITIONS.has(A[e.a].tradition) && A[e.a].tradition !== 'scripture');
  pool.sort((x, y) => score(y) - score(x));
  const picked = [];
  const seen = new Set();
  for (const e of pool) {
    if (seen.has(e.a)) continue;
    seen.add(e.a);
    picked.push(e);
    if (picked.length >= n) break;
  }
  return { A, picked, total: pool.length, match: keywordMatcher(verses.flat().map((v) => v.text)) };
}
