// Versification: mapping between the verse-numbering schemes used by our sources.
//
// CANONICAL scheme = "english": KJV numbering (with Psalm titles counted as part
// of verse 1). The commentary database is keyed by it, and every reference the
// site stores internally is canonical.
//
// Other schemes:
//   "vulgate" – Latin Vulgate numbering: Douay-Rheims and the 1962 Missal.
//               Greek/Latin Psalm numbering (Ps 22 = Hebrew 23), titles counted as verses,
//               different verse divisions in many books (Tobit, Judith, Sirach …).
//   "hebrew"  – Masoretic numbering: NABRE & the US Lectionary (Psalm titles counted,
//               Joel 3–4, Malachi 3:19–24, …).
//
// The tables come from STEPBible's TVTMS (CC BY 4.0); see scripts/build-versification.mjs.
// Song of the Three Youths (Vulgate Daniel 3:24–90) has no place in the English canon and
// is given synthetic canonical verses DAN 3:1001–1068 (= Prayer of Azariah 1–68).
import { V11N } from './v11n-data.js';

const TRADITION = { vulgate: 'latin', hebrew: 'hebrew' };
export const SONG_OF_THREE_OFFSET = 1000;

function lookup(table, book, c, v) {
  const segs = table?.[book];
  if (!segs) return null;
  for (const [fc, fv, tc, tv, n] of segs) {
    if (fc === c && v >= fv && v < fv + n) return [tc, tv + (v - fv)];
  }
  return null;
}

/** Convert a verse from `scheme` numbering to canonical (english) numbering. Returns [chapter, verse]. */
export function toCanonical(scheme, book, c, v) {
  const t = TRADITION[scheme];
  if (!t) return [c, v];
  return lookup(V11N[t].toEnglish, book, c, v) || [c, v];
}

/** Convert a canonical (english) verse to `scheme` numbering. Returns [chapter, verse]. */
export function fromCanonical(scheme, book, c, v) {
  const t = TRADITION[scheme];
  if (!t) return [c, v];
  return lookup(V11N[t].fromEnglish, book, c, v) || [c, v];
}

/** Hebrew psalm number for a Vulgate psalm, for labels like "Psalm 22 (23)". */
export function vulgPsalmLabel(c) {
  if (c === 9) return '9–10';
  if (c === 113) return '114–115';
  if (c === 114 || c === 115) return '116';
  if (c === 146 || c === 147) return '147';
  if (c <= 8 || c >= 148) return String(c);
  return String(c + 1);
}
