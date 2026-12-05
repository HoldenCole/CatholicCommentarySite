// Data access: everything is static JSON under ./data, fetched lazily and cached.
import { fromCanonical } from '../lib/versification.js';
import { rangesOverlap, WHOLE } from '../lib/reference.js';

const cache = new Map();
export function getJSON(path) {
  if (!cache.has(path)) {
    const p = fetch(`data/${path}`).then((r) => {
      if (!r.ok) throw new Error(`${r.status} loading ${path}`);
      return r.json();
    });
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return cache.get(path);
}

export const BIBLE = 'dra';
export const BIBLE_SCHEME = 'vulgate';

export const bibleIndex = () => getJSON(`bibles/${BIBLE}/index.json`);
export const bibleBook = (id) => getJSON(`bibles/${BIBLE}/${id}.json`);
/** Clementine Vulgate, same (Vulgate) numbering as the Douay-Rheims. */
export const latinBook = (id) => getJSON(`bibles/vul/${id}.json`);

let authorsPromise;
export function authors() {
  if (!authorsPromise) {
    authorsPromise = getJSON('authors.json').then((d) => Object.fromEntries(d.authors.map((a) => [a.id, a])));
    // a failed load (offline, a dropped connection) is tried again next time, not kept
    authorsPromise.catch(() => { authorsPromise = null; });
  }
  return authorsPromise;
}

export async function commentaryChapter(book, ch) {
  try {
    return (await getJSON(`commentary/${book}/${ch}.json`)).entries;
  } catch {
    return [];
  }
}

/** All commentary entries overlapping any of the canonical ranges (deduplicated). */
export async function commentaryFor(ranges) {
  const out = [];
  const seen = new Set();
  for (const r of ranges) {
    const last = Math.min(r.end[0], r.start[0] + 30);
    const chapters = await Promise.all(
      Array.from({ length: last - r.start[0] + 1 }, (_, i) => commentaryChapter(r.book, r.start[0] + i)),
    );
    for (const list of chapters) {
      for (const e of list) {
        if (seen.has(e)) continue;
        if (rangesOverlap({ book: r.book, start: e.s, end: e.e }, r)) {
          seen.add(e);
          out.push(e);
        }
      }
    }
  }
  return out;
}

/** Douay-Rheims verses for a canonical range: [{c, v, text}] in Douay numbering. */
/** The verses of several ranges, in order, each verse once: a split verse
 *  (Ps 23:1-3a, 3b-4) falls in both ranges but is read once. */
export async function versesFor(ranges) {
  const seen = new Set();
  return (await Promise.all(ranges.map(passageVerses))).flat().filter((v) => {
    const k = `${v.c}:${v.v}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export async function passageVerses(r) {
  const book = await bibleBook(r.book);
  const [sc, sv] = fromCanonical(BIBLE_SCHEME, r.book, r.start[0], r.start[1]);
  let ec, ev;
  if (r.end[1] === WHOLE) {
    [ec] = fromCanonical(BIBLE_SCHEME, r.book, r.end[0], 1);
    ev = Infinity;
  } else {
    [ec, ev] = fromCanonical(BIBLE_SCHEME, r.book, r.end[0], r.end[1]);
  }
  const key = (c, v) => c * 100000 + v;
  const a = key(sc, sv);
  const z = ev === Infinity ? key(ec, 99999) : key(ec, ev);
  const out = [];
  for (const c of Object.keys(book.chapters).map(Number).sort((x, y) => x - y)) {
    if (c < sc || c > ec) continue;
    const vs = book.chapters[c];
    for (const v of Object.keys(vs).map(Number).sort((x, y) => x - y)) {
      const k = key(c, v);
      if (k >= a && k <= z && vs[v]) out.push({ c, v, text: vs[v] });
    }
  }
  return out;
}

// An evening Vigil Mass (of a Sunday or feast, celebrated the day before) is listed first in the current
// calendar's data, but the day's own celebration and readings are the weekday's: put the vigil last and mark it.
const isVigil = (c) => /_vigil$/i.test(c.key || '');
function ordered(month) {
  for (const d of Object.values(month.days || {})) {
    const cs = d.celebrations;
    if (!cs || cs.length < 2 || !cs.some(isVigil) || cs.every(isVigil)) continue;
    for (const c of cs) if (isVigil(c)) c.vigil = true;
    d.celebrations = [...cs.filter((c) => !c.vigil), ...cs.filter((c) => c.vigil)];
  }
  return month;
}
export const liturgyMonth = (form, ym) => getJSON(`liturgy/${form}/${ym}.json`).then((m) => (form === 'of' ? ordered(m) : m));
export const liturgyRange = () => getJSON('liturgy/range.json');

/** Compact spans of Catholic-tradition commentary for a chapter: [[id, sC, sV, eC, eV], …] */
export async function spans(book, ch) {
  try {
    const flat = await getJSON(`spans/${book}/${ch}.json`);
    const out = [];
    for (let i = 0; i < flat.length; i += 5) out.push(flat.slice(i, i + 5));
    return out;
  } catch {
    return [];
  }
}

/** Number of distinct Catholic-tradition commentary entries overlapping the canonical ranges. */
export async function countFor(ranges) {
  const ids = new Set();
  for (const r of ranges) {
    const last = Math.min(r.end[0], r.start[0] + 30);
    const lists = await Promise.all(Array.from({ length: last - r.start[0] + 1 }, (_, i) => spans(r.book, r.start[0] + i)));
    const a = r.start[0] * 10000 + r.start[1], z = r.end[0] * 10000 + r.end[1];
    for (const list of lists) for (const [id, sc, sv, ec, ev] of list) {
      if (sc * 10000 + sv <= z && a <= ec * 10000 + ev) ids.add(id);
    }
  }
  return ids.size;
}

/** Cross-references for canonical ranges, merged and ranked: [{ range, weight, src }] */
export async function crossRefs(ranges, limit = 12) {
  const merged = new Map();
  for (const r of ranges) {
    const last = Math.min(r.end[0], r.start[0] + 5);
    for (let c = r.start[0]; c <= last; c++) {
      let data;
      try { data = await getJSON(`xref/${r.book}/${c}.json`); } catch { continue; }
      for (const [v, list] of Object.entries(data)) {
        const k = c * 10000 + +v;
        if (k < r.start[0] * 10000 + r.start[1] || k > r.end[0] * 10000 + r.end[1]) continue;
        for (const [book, c1, v1, c2, v2, w, src] of list) {
          // skip references back into the passage itself
          if (book === r.book && c1 * 10000 + v1 >= r.start[0] * 10000 + r.start[1] && c1 * 10000 + v1 <= r.end[0] * 10000 + r.end[1]) continue;
          const key = `${book}${c1}:${v1}-${c2}:${v2}`;
          const prev = merged.get(key);
          if (prev) prev.weight += w;
          else merged.set(key, { range: { book, start: [c1, v1], end: [c2, v2] }, weight: w, src });
        }
      }
    }
  }
  return [...merged.values()].sort((a, b) => b.weight - a.weight).slice(0, limit);
}
