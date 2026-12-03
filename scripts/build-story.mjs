// The Fathers and saints who make the connections in the story of salvation (src/lib/story.js) themselves: for each
// pair of steps in a thread (the Passover lamb and the Lamb of God…), the passages filed under one step that quote or
// cite the other. Output: dist/data/story/links.json
//   { threads: { <id>: [[i, j, [{ a, b, c, v, t, x }]], …] } }   (i: the step the passage is on, j: the step it reaches to;
//   x: the sentences that make the link)
// Run after import-commentary: node scripts/build-story.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { THREADS } from '../src/lib/story.js';
import { parseReference, rangesOverlap } from '../src/lib/reference.js';
import { BOOK_BY_ID } from '../src/lib/books.js';
import { fromCanonical } from '../src/lib/versification.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist', 'data');
const authors = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'authors.json'))).authors.map((a) => [a.id, a]));
const chapterCache = new Map();
const chapter = (b, c) => {
  const k = `${b}/${c}`;
  if (!chapterCache.has(k)) { const f = path.join(DIST, 'commentary', b, `${c}.json`); chapterCache.set(k, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)).entries : []); }
  return chapterCache.get(k);
};
const bibles = {};
const bible = (b) => (bibles[b] ||= JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'bibles', 'dra', `${b}.json`))).chapters);

/** Douay text of a range (canonical numbering in, Douay verses out) */
function textOf(r) {
  const out = [];
  const lastC = Math.min(r.end[0], r.start[0] + 3);
  for (let c = r.start[0]; c <= lastC; c++) {
    const v0 = c === r.start[0] ? r.start[1] : 1;
    const v1 = c === r.end[0] ? Math.min(r.end[1], 200) : 200;
    for (let v = v0; v <= v1; v++) { const [dc, dv] = fromCanonical('vulgate', r.book, c, v); const t = bible(r.book)[dc]?.[dv]; if (t) out.push(t); }
  }
  return out.join(' ');
}

const toks = (s) => s.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
const STOP = new Set('the and of to in that he his him it is a for be was with as not but they them which shall unto i my me thou thee thy you your all this by from on or so are we us our at an have had hath were there their then when what will who whom'.split(' '));
/** 4-word shingles with at least two content words, the fingerprints of a quotation */
function shingles(text) {
  const w = toks(text);
  const s = new Set();
  for (let i = 0; i + 4 <= w.length; i++) { const g = w.slice(i, i + 4); if (g.filter((x) => !STOP.has(x)).length >= 2) s.add(g.join(' ')); }
  return s;
}
const ROMAN = (n) => { const m = [[100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]; let s = ''; for (const [v, r] of m) while (n >= v) { s += r; n -= v; } return s; };
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A pattern for a reference to this range's book and chapter ("Gen. 22", "Genesis xxii.", "Exod. 12:3", "Ps. 22" for our 23) */
function citePattern(r) {
  const b = BOOK_BY_ID[r.book];
  const names = new Set([b.name, b.drName, ...(b.alt || [])].filter(Boolean).filter((n) => n.length >= 3));
  const nameRe = [...names].sort((x, y) => y.length - x.length).map((n) => esc(n).replace(/\s+/g, '\\.?\\s*')).join('|');
  // the chapters and verses of the step, in both numberings, with the chapter in figures or Roman numerals
  const ok = new Map();
  for (let c = r.start[0]; c <= Math.min(r.end[0], r.start[0] + 3); c++) {
    const v0 = c === r.start[0] ? r.start[1] : 1, v1 = c === r.end[0] ? Math.min(r.end[1], 200) : 200;
    for (let v = v0; v <= v1; v++) for (const [cc, vv] of [[c, v], fromCanonical('vulgate', r.book, c, v)]) {
      for (const k of [String(cc), ROMAN(cc)]) (ok.get(k) || ok.set(k, new Set()).get(k)).add(vv);
    }
  }
  const re = new RegExp(`(?:^|[^a-z])(?:${nameRe})\\.?\\s*(${[...ok.keys()].join('|')})(?:\\s*[:.,]\\s*(\\d+))?(?=[^0-9a-z]|$)`, 'gi');
  // a match counts when it names a verse of the step, or the chapter alone of a step that is most of its chapter
  return { test: (s) => [...s.matchAll(re)].some((m) => { const vs = ok.get(m[1].toLowerCase()) || ok.get(m[1]); return m[2] ? vs?.has(+m[2]) : vs?.size >= 12; }) };
}
// what each thread is about: a linking passage must speak of it
const TERMS = {
  lamb: /lamb|passover|pasch|sacrific|victim|ram\b/i, bread: /bread|manna|food|eat|melchi/i, water: /water|baptis|flood|deluge|sea\b|jordan|wash/i,
  adam: /adam/i, eve: /\beve\b|woman|virgin|mary|mother/i, ark: /\bark\b/i, temple: /temple|tabernacle|dwel|tent\b/i,
  covenant: /covenant|testament/i, king: /david|king|throne|kingdom|jesse/i, keys: /\bkeys?\b|peter|rock|steward/i,
  cross: /cross|serpent|wood|tree|lifted/i, 'three-days': /jona|third day|three days/i, spirit: /spirit|tongue|pentecost|fire/i,
  shepherd: /shepherd|sheep|flock|pastor/i, servant: /wound|stripes|forsaken|suffer|pierc|garments|servant|lamb/i, priest: /melchi|priest/i,
};
const sentences = (q) => q.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+["”’)]*|[^.!?]+$/g) || [q];

const out = { threads: {} };
let total = 0;
for (const t of THREADS) {
  const steps = t.steps.map(([ref]) => {
    const ranges = parseReference(ref);
    const text = ranges.map(textOf).join(' ');
    return { ranges, sh: shingles(text), cite: ranges.map(citePattern) };
  });
  const links = [];
  for (let i = 0; i < steps.length; i++) {
    // passages on step i (Catholic tradition; a whole section's commentary is too broad to count)
    const pool = [];
    for (const r of steps[i].ranges) {
      for (let c = r.start[0]; c <= Math.min(r.end[0], r.start[0] + 3); c++) {
        for (const e of chapter(r.book, c)) {
          const a = authors[e.a];
          if (!a || a.tradition !== 'catholic' || pool.includes(e)) continue;
          if (!rangesOverlap({ book: r.book, start: e.s, end: e.e }, r)) continue;
          if ((e.e[0] - e.s[0]) * 30 + (e.e[1] - e.s[1]) > 25) continue;
          pool.push({ ...e, book: r.book });
        }
      }
    }
    for (let j = 0; j < steps.length; j++) {
      if (j === i) continue;
      // a different passage of the same chapter is not a connection across Scripture
      if (steps[j].ranges.some((rj) => steps[i].ranges.some((ri) => ri.book === rj.book && Math.abs(ri.start[0] - rj.start[0]) <= 1))) continue;
      const found = [];
      for (const e of pool) {
        const ss = sentences(e.q);
        const hit = ss.findIndex((s) => steps[j].cite.some((re) => re.test(s)) || [...shingles(s)].filter((g) => steps[j].sh.has(g)).length >= 3);
        if (hit < 0) continue;
        const x = ss.slice(Math.max(0, hit - 1), hit + 2).join(' ').trim();
        if (!TERMS[t.id].test(x)) continue;
        found.push({ a: e.a, b: e.book, c: e.s[0], v: e.s[1], t: e.t || '', x: x.length > 700 ? `${x.slice(0, 700).replace(/\s+\S*$/, '')}…` : x, y: authors[e.a].year ?? 9999 });
      }
      if (!found.length) continue;
      // the oldest writers first, one passage per writer
      const seen = new Set();
      const list = found.sort((x, y) => x.y - y.y).filter((f) => !seen.has(f.a) && seen.add(f.a)).slice(0, 8).map(({ y, ...f }) => f);
      links.push([i, j, list]);
      total += list.length;
    }
  }
  out.threads[t.id] = links;
}
fs.mkdirSync(path.join(DIST, 'story'), { recursive: true });
fs.writeFileSync(path.join(DIST, 'story', 'links.json'), JSON.stringify(out));
const summary = THREADS.map((t) => `${t.id} ${out.threads[t.id].length}`).join(', ');
console.log(`story: ${total} passages where a writer connects two steps (${summary})`);

// Per book: how much Catholic commentary each chapter has (in the Douay's chapter numbering, as the reader shows it),
// and the writers who wrote most on the book. Output: dist/data/story/books.json  { <BOOK>: { ch: {c: n}, top: [[a, n]] } }
{
  const books = {};
  const idx = JSON.parse(fs.readFileSync(path.join(DIST, 'commentary', 'index.json'))).chapters;
  for (const [b, chs] of Object.entries(idx)) {
    const ch = {}, by = {};
    for (const c of chs) {
      for (const e of chapter(b, c)) {
        if (e.s[0] !== c) continue; // count each passage once, in the chapter it starts
        const a = authors[e.a];
        if (!a || a.tradition !== 'catholic') continue;
        const dc = fromCanonical('vulgate', b, c, Math.max(1, e.s[1]))[0];
        ch[dc] = (ch[dc] || 0) + 1;
        by[e.a] = (by[e.a] || 0) + 1;
      }
    }
    books[b] = { ch, top: Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 8) };
  }
  fs.writeFileSync(path.join(DIST, 'story', 'books.json'), JSON.stringify(books));
  console.log(`book stats for ${Object.keys(books).length} books`);
}
