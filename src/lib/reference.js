// Bible reference parsing, shared by the site and the import scripts.
//
// parseReference("Romans 8:3-6")                    -> [{book:'ROM', start:[8,3], end:[8,6]}]
// parseReference("Matthew 9:35-38;10:1, 5a, 6-8")  -> 3 ranges
// parseReference("Isaiah 52:13—53:12")             -> one cross-chapter range
// parseReference("Ps 22", {scheme:'vulgate'})      -> Psalm 23 (canonical numbering)
// parseReference("John 3")                         -> whole chapter (end verse = 999)
//
// Verse-part letters (5a, 16bc) are dropped. Alternatives separated by "|" or
// " or " are returned as separate groups by parseAlternatives().
import { findBook, BOOK_BY_ID, ONE_CHAPTER } from './books.js';
import { toCanonical } from './versification.js';

export const WHOLE = 999;

const BOOK_RE = /^\s*(?:cf\.?\s*)?((?:[1-4]|i{1,3}|iv)?\s*[a-z][a-z .,]*?)\s*(\d.*)?$/i;

/**
 * Parse a reference string. Options:
 *   scheme: 'english' (default) | 'hebrew' | 'vulgate' – numbering used by the input
 *   book:   default book id when the string starts with a chapter (continuations)
 *   psalmScheme: numbering used for Psalms only (e.g. 'vulgate' for Douay users), overrides scheme
 * Returns an array of ranges in canonical (english) numbering, or [] if unparseable.
 */
export function parseReference(input, { scheme = 'english', book = null, psalmScheme = null, douayNames = false } = {}) {
  const schemeFor = (b) => (b === 'PSA' && psalmScheme ? psalmScheme : scheme);
  const out = [];
  let curBook = book;
  let curCh = null;
  // normalise dashes and spacing
  const s = input
    .replace(/[‐-―−]/g, '-')
    .replace(/\s*-\s*/g, '-')
    .replace(/:\s+(?=\d)/g, ':') // "15: 21" -> "15:21"
    .replace(/(\d)\.\s+(?=\d)/g, '$1:') // "John 20. 19-31" -> "John 20:19-31"
    .replace(/(\d)\s+([a-e]+)(?=[-,;\s]|$)/gi, '$1$2') // "12 cd-20" -> "12cd-20"
    .replace(/\bEsth(?:er)?\.?\s+C:\s*([\d,\s\-a-e]+)/i, (_, list) => `Esther ${nabreEstherC(list)}`)
    .replace(/\s*\((?:Douay|Heb\.?|Hebrew|Vulgate)\s[^)]*\)/gi, '') // our own labels: "Psalm 23 (Douay 22)"
    // "Psalm 66 (67)" or "Psalm 67 (66)": the Hebrew number is never the smaller, whichever is written first
    .replace(/(\d+)\s*\((\d+)\)/g, (_, a, b) => String((psalmScheme || scheme) === 'vulgate' ? Math.min(+a, +b) : Math.max(+a, +b)))
    .replace(/(\d)\s*[.,]\s*(?=\d+:)/g, '$1;') // "5, 6:2" -> chapter switch
    .trim();

  for (let part of s.split(/\s*;\s*/)) {
    if (!part) continue;
    const bm = part.match(BOOK_RE);
    const found = bm && /[a-z]/i.test(bm[1]) && findBook(bm[1].replace(/[,\s]+$/, ''), { douay: douayNames || scheme === 'vulgate' });
    if (found) {
      curBook = found;
      curCh = ONE_CHAPTER.has(found) && !/^\s*\d+:/.test(bm[2] || '') ? 1 : null;
      part = bm[2] || '';
      if (!part) {
        out.push(range(schemeFor(curBook), curBook, 1, 1, WHOLE, WHOLE));
        continue;
      }
    } else if (bm && /[a-z]/i.test(bm[1])) {
      // A book we don't know: give up on this part.
      continue;
    }
    if (!curBook) continue;

    for (let piece of part.split(/\s*,\s*/)) {
      const p = piece.replace(/(\d)[a-e]+\b/gi, '$1').replace(/[a-e]+$/i, '');
      let m;
      // one-chapter book written as "Jude 17:20-25" (sic) -> verses 17, 20-25
      if (ONE_CHAPTER.has(curBook) && (m = p.match(/^(\d+):(\d+)(?:-(\d+))?$/)) && +m[1] > 1) {
        out.push(range(schemeFor(curBook), curBook, 1, +m[1], 1, +m[1]));
        out.push(range(schemeFor(curBook), curBook, 1, +m[2], 1, m[3] ? +m[3] : +m[2]));
        curCh = 1;
        continue;
      }
      // c:v-c:v-v  ("Jonah 1:1-2:1-2" = 1:1 through 2:2)
      if ((m = p.match(/^(\d+):(\d+)-(\d+):(\d+)-(\d+)$/))) {
        curCh = +m[3];
        out.push(range(schemeFor(curBook), curBook, +m[1], +m[2], +m[3], +m[5]));
      } else if (curCh != null && (m = p.match(/^(\d+)-(\d+):(\d+)$/))) {
        // v-c:v continuing the current chapter ("Numbers 13:1-2, 25-14:1")
        out.push(range(schemeFor(curBook), curBook, curCh, +m[1], +m[2], +m[3]));
        curCh = +m[2];
      } else if ((m = p.match(/^(\d+):(\d+)-(\d+):(\d+)$/))) {
        // c:v-c:v
        curCh = +m[3];
        out.push(range(schemeFor(curBook), curBook, +m[1], +m[2], +m[3], +m[4]));
      } else if ((m = p.match(/^(\d+):(\d+)(?:-(\d+))?$/))) {
        curCh = +m[1];
        out.push(range(schemeFor(curBook), curBook, curCh, +m[2], curCh, m[3] ? +m[3] : +m[2]));
      } else if ((m = p.match(/^(\d+)(?:-(\d+))?$/))) {
        if (curCh == null) {
          // chapter or chapter range: "John 3", "Psalms 1-2"
          const c2 = m[2] ? +m[2] : +m[1];
          out.push(range(schemeFor(curBook), curBook, +m[1], 1, c2, WHOLE));
        } else {
          out.push(range(schemeFor(curBook), curBook, curCh, +m[1], curCh, m[2] ? +m[2] : +m[1]));
        }
      }
    }
  }
  return out;
}

// NABRE Esther addition C (prayers of Mordecai & Esther): C:1–11 = 13:8–18, C:12–30 = 14:1–19
function nabreEstherC(list) {
  const conv = (n) => (n <= 11 ? [13, n + 7] : [14, n - 11]);
  return list
    .split(/\s*,\s*/)
    .filter((x) => /\d/.test(x))
    .map((piece) => {
      const [a, z = a] = piece.replace(/[a-e]+/gi, '').split('-').map(Number);
      const [c1, v1] = conv(a);
      const [c2, v2] = conv(z);
      return c1 === c2 ? `${c1}:${v1}-${v2}` : `${c1}:${v1}-${c2}:${v2}`;
    })
    .join('; ');
}

/** Split "A | B" or "A or B" alternatives, parsing each. */
export function parseAlternatives(input, opts) {
  return input
    .split(/\s*\|\s*|\s+or\s+/i)
    .filter((alt) => /[a-z]/i.test(alt))
    .map((alt) => ({ text: alt.trim(), ranges: parseReference(alt, opts) }))
    .filter((a) => a.ranges.length);
}

function range(scheme, book, c1, v1, c2, v2) {
  const conv = (c, v) => (v === WHOLE ? [toCanonical(scheme, book, c, 1)[0], WHOLE] : toCanonical(scheme, book, c, v));
  const start = conv(c1, v1 === WHOLE ? 1 : v1);
  if (v1 === WHOLE) start[1] = 1;
  let end = v2 === WHOLE ? wholeEnd(scheme, book, c2) : conv(c2, v2);
  // a verse that doesn't exist in the source numbering maps to itself; never let a range run backwards
  if (end[0] * 10000 + end[1] < start[0] * 10000 + start[1]) end = [start[0], WHOLE];
  return { book, start, end };
}

/** The canonical end of a whole chapter in another numbering: Vulgate Psalm 9 runs through Hebrew 10, and
 *  Vulgate 146 is only the first eleven verses of Hebrew 147 (Vulgate 147 is the rest). */
function wholeEnd(scheme, book, c) {
  const first = toCanonical(scheme, book, c, 1);
  let last = null;
  for (let v = 1; v <= 180; v++) {
    const [cc, vv] = toCanonical(scheme, book, c, v);
    if ((cc !== c || vv !== v) && (!last || cc * 10000 + vv > last[0] * 10000 + last[1])) last = [cc, vv];
  }
  if (!last) return [first[0], WHOLE];
  // the next chapter starts inside the same canonical one: stop where this one ends
  const next = toCanonical(scheme, book, c + 1, 1);
  return next[0] === last[0] && next[1] > 1 ? last : [last[0], WHOLE];
}

/** Does range `r` include canonical verse book c:v ? */
export function rangeIncludes(r, book, c, v) {
  if (r.book !== book) return false;
  const a = r.start[0] * 10000 + r.start[1];
  const z = r.end[0] * 10000 + r.end[1];
  const x = c * 10000 + v;
  return x >= a && x <= z;
}

/** Do two ranges overlap? */
export function rangesOverlap(a, b) {
  if (a.book !== b.book) return false;
  const k = (p) => p[0] * 10000 + p[1];
  return k(a.start) <= k(b.end) && k(b.start) <= k(a.end);
}

/** Human-readable label for a canonical range. */
export function formatRange(r) {
  const b = BOOK_BY_ID[r.book];
  const name = b.id === 'PSA' ? 'Psalm' : b.name;
  const [c1, v1] = r.start;
  const [c2, v2] = r.end;
  if (v1 === 1 && v2 === WHOLE) return c1 === c2 ? `${name} ${c1}` : `${name} ${c1}–${c2}`;
  if (c1 === c2) return v1 === v2 ? `${name} ${c1}:${v1}` : `${name} ${c1}:${v1}–${v2 === WHOLE ? 'end' : v2}`;
  return `${name} ${c1}:${v1}–${c2}:${v2 === WHOLE ? 'end' : v2}`;
}
