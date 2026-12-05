// Build a static full-text search index over the commentary.
//
// Input : dist/data/commentary/<BOOK>/<ch>.json  (from import-commentary.mjs)
// Output: dist/data/search/
//   docs.json        – per document: [authorIndex, kindIndex, book, chapter, wordCount] + author list
//   terms/<xx>.json  – inverted index shard: { term: "delta-encoded base36 doc ids" }
// and each commentary entry gains `i` (its document id) so results can be located.
// Also: dist/data/spans/<BOOK>/<ch>.json – compact verse spans for commentary counts.
//
// Identical quotes by the same author (filed under several verses) become one document.
import fs from 'node:fs';
import path from 'node:path';
import { BOOKS } from '../src/lib/books.js';
import { tokenize, shardOf } from '../src/lib/search-text.js';
import { ROOT, DATA, readJSON, writeJSON } from './lib/util.mjs';

const COMM = path.join(ROOT, 'dist', 'data', 'commentary');
const OUT = path.join(ROOT, 'dist', 'data', 'search');
const KINDS = ['commentary', 'homily', 'letter', 'writing', 'papal', 'summa'];
const MAX_DF = 0.4; // ignore terms in more than 40% of documents (too common to narrow a search)

const authorList = readJSON(path.join(DATA, 'authors.json')).authors;
const authors = authorList.map((a) => a.id);
const DEFAULT_TRADITION = new Set(authorList.filter((a) => ['catholic', 'scripture'].includes(a.tradition)).map((a) => a.id));
const SPANS = path.join(ROOT, 'dist', 'data', 'spans');
fs.rmSync(SPANS, { recursive: true, force: true });
const authorIdx = Object.fromEntries(authors.map((a, i) => [a, i]));
const index = readJSON(path.join(COMM, 'index.json')).chapters;

const docs = []; // [author, kind, book, chapter]
// The work each document comes from, with numbered series folded together ("Homily on Acts 19" ->
// "Homilies on Acts"), for filtering a writer's page by work: works.json { titles, doc: [title index | -1] }
const PLURAL = { Homily: 'Homilies', Sermon: 'Sermons', Letter: 'Letters', Epistle: 'Epistles', Tractate: 'Tractates', Exposition: 'Expositions', Lecture: 'Lectures', Oration: 'Orations', Discourse: 'Discourses', Catechesis: 'Catecheses', Question: 'Questions' };
export function workOf(t) {
  if (!t) return null;
  if (/^summa theologica/i.test(t)) return 'Summa Theologica';
  if (/^catena\b|catena aurea/i.test(t)) return 'Catena Aurea (gathered by St. Thomas Aquinas)';
  let w = t.replace(/\s*\((?:encyclical|apostolic|exhortation|letter|constitution|motu)[^)]*\).*$/i, '').replace(/,\s*§.*$/, '')
    .replace(/\s+[—–-]\s+read at Matins.*$/i, '').replace(/,?\s*\b(?:Book|Chapter|Part)\s+(?:\d+|[IVXLC]+)\b.*$/i, '');
  const ordinal = /^\d+(?:st|nd|rd|th)\s+/i.test(w);
  w = w.replace(/^\d+(?:st|nd|rd|th)\s+/i, '').replace(/^Tract\b/i, 'Tractate');
  const series = w.match(/^(Homily|Sermon|Letter|Epistle|Tractate|Exposition|Lecture|Oration|Discourse|Catechesis|Question)\b(.*)$/i);
  if (series && (ordinal || /\d|\b[IVXLC]+\b/.test(w))) {
    let rest = series[2].replace(/\b(?:\d+|[IVXLC]+)\b[a-z]?/g, '').replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim().replace(/^(?:no\.?|number)\s*/i, '');
    rest = rest.replace(/^on Psalms?$/i, 'on the Psalms').replace(/[,;:]$/, '');
    const head = series[1][0].toUpperCase() + series[1].slice(1).toLowerCase();
    w = `${PLURAL[head] || head} ${rest}`.trim();
  }
  // tidy: bracketed fragments, trailing numbers and punctuation, a ", Homily 17" tail, SHOUTED words
  w = w.replace(/\[[^\]]*\]?/g, ' ').replace(/,\s*vol(?:ume)?\.?\s*\w*$/i, '').replace(/\s+,/g, ',').replace(/,\s*(?:Homily|Sermon|Letter|Tractate|Lecture|Question|Discourse)\s+(?:\d+|[IVXLC]+)\b.*$/i, '');
  for (let i = 0; i < 3; i++) w = w.replace(/[\s.,:;–—-]+$/, '').replace(/\s+(?:\d+|[IVXLC]+)[a-z]?$/, '');
  w = w.replace(/\b[A-Z]{2,}\b/g, (x) => (/^[IVXLC]+$/.test(x) ? x : x[0] + x.slice(1).toLowerCase()))
    .replace(/(?<=\S )(To|The|Of|On|And|In|For)\b/g, (x) => x.toLowerCase());
  return w.replace(/\s+/g, ' ').trim() || null;
}
const workIdx = new Map();
const docWork = [];

const seen = new Map(); // author|quote -> id
const postings = new Map(); // term -> Set(id)

for (const b of BOOKS) {
  for (const ch of index[b.id] || []) {
    const file = path.join(COMM, b.id, `${ch}.json`);
    const data = readJSON(file);
    for (const e of data.entries) {
      const key = `${e.a}|${e.q}`;
      let id = seen.get(key);
      if (id === undefined) {
        id = docs.length;
        seen.set(key, id);
        const toks = tokenize(`${e.q} ${e.t || ''}`);
        docs.push([authorIdx[e.a], KINDS.indexOf(e.k), BOOKS.indexOf(b), ch, toks.length]);
        const w = /ccel\.org/.test(e.u || '') ? (e.t || '').split(', ')[0] : workOf(e.t); // the mystics: the book, not its chapter
        if (w && !workIdx.has(w)) workIdx.set(w, workIdx.size);
        docWork.push(w ? workIdx.get(w) : -1);
        for (const t of new Set(toks)) {
          if (!postings.has(t)) postings.set(t, new Set());
          postings.get(t).add(id);
        }
      }
      e.i = id;
    }
    writeJSON(file, data);
    // Lightweight verse spans of Catholic-tradition entries ([id, sC, sV, eC, eV] …) so pages can
    // show commentary counts without downloading the full chapter of commentary.
    const spans = [];
    for (const e of data.entries) if (DEFAULT_TRADITION.has(e.a)) spans.push(e.i, e.s[0], e.s[1], e.e[0], e.e[1]);
    writeJSON(path.join(SPANS, b.id, `${ch}.json`), spans);
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
const shards = {};
let kept = 0, dropped = 0;
const common = [];
for (const [t, set] of postings) {
  if (set.size > docs.length * MAX_DF) { dropped++; common.push(t); continue; }
  const ids = [...set].sort((x, y) => x - y);
  let prev = 0;
  const enc = ids.map((id) => { const d = id - prev; prev = id; return d.toString(36); }).join(',');
  (shards[shardOf(t)] ||= {})[t] = enc;
  kept++;
}
let bytes = 0;
for (const [s, obj] of Object.entries(shards)) {
  const p = path.join(OUT, 'terms', `${s}.json`);
  writeJSON(p, obj);
  bytes += fs.statSync(p).size;
}
writeJSON(path.join(OUT, 'works.json'), { titles: [...workIdx.keys()], doc: docWork });
writeJSON(path.join(OUT, 'docs.json'), { authors, kinds: KINDS, common: common.sort(), books: BOOKS.map((b) => b.id), docs: docs.flat() });
console.log(`${docs.length} documents, ${kept} terms (${dropped} too common), ${Object.keys(shards).length} shards, ${(bytes / 1e6).toFixed(1)} MB postings, docs.json ${(fs.statSync(path.join(OUT, 'docs.json')).size / 1e6).toFixed(1)} MB`);
