// Access to the Seventy-Three dataset (https://github.com/faustogq/seventy-three).
// Its verses are identified by a global index `g` into the Douay-Rheims (1899, ebible.org) –
// the same edition as ours – so g converts exactly to our Douay (Vulgate) numbering.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { CACHE, SOURCES, readJSON } from './util.mjs';
import { toCanonical } from '../../src/lib/versification.js';

export const S73_DIR = path.join(CACHE, 's73');

/** Clone or update the dataset (shallow). */
export function ensureS73({ fetch = true } = {}) {
  const src = SOURCES.commentary.seventythree;
  if (!fs.existsSync(path.join(S73_DIR, 'data'))) {
    console.log('Cloning Seventy-Three dataset (≈95 MB)…');
    execFileSync('git', ['clone', '--depth', '1', '--branch', src.ref, src.repo, S73_DIR], { stdio: 'inherit' });
  } else if (fetch && fs.existsSync(path.join(S73_DIR, '.git'))) {
    try { execFileSync('git', ['-C', S73_DIR, 'pull', '--ff-only', '--depth', '1'], { stdio: 'inherit' }); } catch { /* keep cached copy */ }
  }
  return S73_DIR;
}

export const s73 = (file) => readJSON(path.join(S73_DIR, 'data', file));

let gIndex = null;
/** Global verse index -> { book, c, v } in Douay numbering. */
export function gToDouay(g) {
  if (!gIndex) {
    const bible = s73('bible.json');
    gIndex = bible.books.map((b) => ({ code: b.code, start: b.start, ch: b.ch }));
  }
  let lo = 0, hi = gIndex.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (gIndex[mid].start <= g) lo = mid; else hi = mid - 1; }
  const b = gIndex[lo];
  let rest = g - b.start;
  for (let c = 0; c < b.ch.length; c++) {
    if (rest < b.ch[c]) return { book: b.code, c: c + 1, v: rest + 1 };
    rest -= b.ch[c];
  }
  return null;
}

// Seventy-Three book codes that differ from ours
const CODE = { SOL: 'SNG', EZE: 'EZK', JOE: 'JOL', NAH: 'NAM', MAR: 'MRK', JOH: 'JHN', PHI: 'PHP', JAM: 'JAS', '1JO': '1JN', '2JO': '2JN', '3JO': '3JN' };
export const bookId = (code) => CODE[code] || code;

/** Global index -> canonical (English-numbered) { book, c, v }. */
export function gToCanonical(g) {
  const d = gToDouay(g);
  if (!d) return null;
  const book = bookId(d.book);
  const [c, v] = toCanonical('vulgate', book, d.c, d.v);
  return { book, c, v };
}
