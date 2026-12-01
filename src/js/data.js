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

let authorsPromise;
export function authors() {
  authorsPromise ||= getJSON('authors.json').then((d) => Object.fromEntries(d.authors.map((a) => [a.id, a])));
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

export const liturgyMonth = (form, ym) => getJSON(`liturgy/${form}/${ym}.json`);
export const liturgyRange = () => getJSON('liturgy/range.json');
