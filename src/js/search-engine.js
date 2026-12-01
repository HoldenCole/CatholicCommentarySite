// Client-side full-text search over the static index built by scripts/build-search.mjs.
import { getJSON, commentaryChapter } from './data.js';
import { normTerm, shardOf } from '../lib/search-text.js';

export const STRIDE = 5; // fields per document in docs.json
let docsP;
export function docsMeta() {
  docsP ||= getJSON('search/docs.json').then((d) => {
    const n = d.docs.length / STRIDE;
    let total = 0;
    for (let i = 0; i < n; i++) total += d.docs[i * STRIDE + 4];
    return { ...d, n, avgLen: total / n, common: new Set(d.common) };
  });
  return docsP;
}

const decoded = new Map();
function decode(enc) {
  const out = new Array(enc.split(',').length);
  let prev = 0, i = 0;
  for (const part of enc.split(',')) { prev += parseInt(part, 36); out[i++] = prev; }
  return out;
}

/** Document ids containing a term ("word" exact, "word*" prefix). Returns Set or null if term is unusable. */
async function idsFor(raw) {
  const prefix = raw.endsWith('*');
  const t = normTerm(raw.replace(/\*$/, '')) ?? (prefix ? raw.replace(/\*$/, '').toLowerCase() : null);
  if (!t || t.length < 2) return null;
  const meta = await docsMeta();
  if (meta.common.has(t)) return null; // too common to narrow anything
  const key = `${t}${prefix ? '*' : ''}`;
  if (decoded.has(key)) return decoded.get(key);
  let shard;
  try { shard = await getJSON(`search/terms/${shardOf(t)}.json`); } catch { shard = {}; }
  const set = new Set();
  for (const [term, enc] of Object.entries(shard)) {
    if (term === t || (prefix && term.startsWith(t))) for (const id of decode(enc)) set.add(id);
  }
  decoded.set(key, set);
  return set;
}

/**
 * Score documents against groups of terms. A document matches a group if it contains every
 * (usable) term of the group; its score is the sum of matched groups' weights.
 * Returns Map(id -> score).
 */
export async function searchGroups(groups) {
  const meta = await docsMeta();
  const raw = new Map();
  for (const g of groups) {
    const sets = (await Promise.all(g.map(idsFor))).filter(Boolean);
    if (!sets.length) continue;
    sets.sort((a, b) => a.size - b.size);
    // rarer words say more about a passage than common ones (inverse document frequency)
    const weight = sets.reduce((w, s) => w + Math.log(1 + meta.n / (s.size + 1)), 0);
    for (const id of sets[0]) {
      if (sets.every((s) => s.has(id))) raw.set(id, (raw.get(id) || 0) + weight);
    }
  }
  // favour focused passages over very long texts that mention the words in passing
  const scores = new Map();
  for (const [id, sc] of raw) {
    const len = meta.docs[id * STRIDE + 4] || meta.avgLen;
    const norm = Math.min(3, Math.max(0.6, Math.sqrt(len / meta.avgLen)));
    scores.set(id, sc / norm);
  }
  return scores;
}

/** Free-text query -> { scores, terms, partial } (AND first, then OR fallback). */
export async function searchText(q) {
  const words = q.toLowerCase().split(/[^a-zÀ-ɏ*']+/i).filter(Boolean);
  const terms = [...new Set(words.map((w) => {
    if (w.endsWith('*')) return w;
    const t = normTerm(w);
    return t && t.length >= 6 ? `${t}*` : t;
  }).filter(Boolean))];
  if (!terms.length) return { scores: new Map(), terms, partial: false };
  let scores = await searchGroups([terms]);
  let partial = false;
  if (!scores.size && terms.length > 1) {
    scores = await searchGroups(terms.map((t) => [t]));
    partial = true;
  }
  return { scores, terms, partial };
}

/** Fetch full entries for document ids (grouped by chapter file). */
export async function loadDocs(ids) {
  const meta = await docsMeta();
  const byChapter = new Map();
  for (const id of ids) {
    const book = meta.books[meta.docs[id * STRIDE + 2]];
    const ch = meta.docs[id * STRIDE + 3];
    const k = `${book}/${ch}`;
    if (!byChapter.has(k)) byChapter.set(k, []);
    byChapter.get(k).push(id);
  }
  const found = new Map();
  await Promise.all([...byChapter].map(async ([k, list]) => {
    const [book, ch] = k.split('/');
    const entries = await commentaryChapter(book, +ch);
    const want = new Set(list);
    for (const e of entries) if (want.has(e.i) && !found.has(e.i)) found.set(e.i, { ...e, book });
  }));
  return ids.map((id) => found.get(id)).filter(Boolean);
}
