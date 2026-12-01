// Versification: mapping between the verse-numbering schemes used by our sources.
//
// CANONICAL scheme = "english": the KJV/RSV numbering used by the commentary
// database (HistoricalChristianFaith), the World English Bible and most
// English cross-references. All commentary is keyed by canonical references.
//
// Other schemes we must translate from/to:
//   "hebrew"  – numbering used by the NABRE / US Lectionary (LitCal API
//               citations): Psalm superscriptions are counted as verses and
//               a handful of chapter breaks differ (Joel 3–4, Malachi 3:19–24…).
//   "vulgate" – numbering used by the Douay-Rheims, CPDV and the 1962 Missal:
//               Greek/Latin Psalm numbering (Ps 22 = Hebrew Ps 23) with
//               superscriptions counted as verses.
//
// Known limitations (tracked in README → Roadmap): a few Vulgate psalms divide
// verses differently from the Hebrew (Ps 2, 4, 14, 43, 93 …) and are off by
// one verse at the end; other Vulgate/English differences outside the Psalms
// and Daniel are not yet mapped. The plan is to replace these tables with the
// STEPBible TVTMS dataset (CC BY 4.0).

/** Hebrew psalm number -> number of superscription verses (Hebrew v = English v + k). */
export const PSALM_TITLE_OFFSET = (() => {
  const k = {};
  for (const p of [3, 4, 5, 6, 7, 8, 9, 12, 13, 18, 19, 20, 21, 22, 30, 31, 34, 36, 38, 39, 40, 41, 42, 44, 45, 46, 47, 48, 49, 53, 55, 56, 57, 58, 59, 61, 62, 63, 64, 65, 67, 68, 69, 70, 75, 76, 77, 80, 81, 83, 84, 85, 88, 89, 92, 102, 108, 140, 142]) k[p] = 1;
  for (const p of [51, 52, 54, 60]) k[p] = 2;
  return k;
})();

/** Vulgate/Greek psalm (c,v) -> Hebrew psalm (c,v). */
export function vulgPsalmToHebrew(c, v) {
  if (c <= 8 || c >= 148) return [c, v];
  if (c === 9) return v <= 21 ? [9, v] : [10, v - 21];
  if (c <= 112) return [c + 1, v];
  if (c === 113) return v <= 8 ? [114, v] : [115, v - 8];
  if (c === 114) return [116, v];
  if (c === 115) return [116, v + 9];
  if (c <= 145) return [c + 1, v];
  if (c === 146) return [147, v];
  return [147, v + 11]; // c === 147
}

/** Hebrew psalm (c,v) -> Vulgate/Greek psalm (c,v). */
export function hebrewPsalmToVulg(c, v) {
  if (c <= 8 || c >= 148) return [c, v];
  if (c === 9) return [9, v];
  if (c === 10) return [9, v + 21];
  if (c <= 113) return [c - 1, v];
  if (c === 114) return [113, v];
  if (c === 115) return [113, v + 8];
  if (c === 116) return v <= 9 ? [114, v] : [115, v - 9];
  if (c <= 146) return [c - 1, v];
  return v <= 11 ? [146, v] : [147, v - 11]; // c === 147
}

/** Hebrew psalm number for a Vulgate psalm number (first verse), for labels like "Psalm 22 (23)". */
export function vulgPsalmLabel(c) {
  if (c === 9) return '9–10';
  if (c === 113) return '114–115';
  if (c === 114 || c === 115) return '116';
  if (c === 146 || c === 147) return '147';
  return String(vulgPsalmToHebrew(c, 1)[0]);
}

// Linear segments: [book, schemeChapter, fromVerse, toVerse, englishChapter, englishFromVerse]
// "schemeChapter fromVerse..toVerse" maps onto "englishChapter englishFromVerse + (v - fromVerse)".
const HEBREW_SEGMENTS = [
  ['GEN', 32, 1, 1, 31, 55], ['GEN', 32, 2, 33, 32, 1],
  ['EXO', 7, 26, 29, 8, 1], ['EXO', 8, 1, 28, 8, 5], ['EXO', 21, 37, 37, 22, 1], ['EXO', 22, 1, 30, 22, 2],
  ['LEV', 5, 20, 26, 6, 1], ['LEV', 6, 1, 23, 6, 8],
  ['NUM', 17, 1, 15, 16, 36], ['NUM', 17, 16, 28, 17, 1], ['NUM', 30, 1, 1, 29, 40], ['NUM', 30, 2, 17, 30, 1],
  ['DEU', 13, 1, 1, 12, 32], ['DEU', 13, 2, 19, 13, 1], ['DEU', 23, 1, 1, 22, 30], ['DEU', 23, 2, 26, 23, 1],
  ['1SA', 24, 1, 1, 23, 29], ['1SA', 24, 2, 23, 24, 1],
  ['2SA', 19, 1, 1, 18, 33], ['2SA', 19, 2, 44, 19, 1],
  ['1KI', 5, 1, 14, 4, 21], ['1KI', 5, 15, 32, 5, 1],
  ['2KI', 12, 1, 1, 11, 21], ['2KI', 12, 2, 22, 12, 1],
  ['NEH', 3, 33, 38, 4, 1], ['NEH', 4, 1, 17, 4, 7], ['NEH', 10, 1, 1, 9, 38], ['NEH', 10, 2, 40, 10, 1],
  ['JOB', 40, 25, 32, 41, 1], ['JOB', 41, 1, 26, 41, 9],
  ['ECC', 4, 17, 17, 5, 1], ['ECC', 5, 1, 19, 5, 2],
  ['SNG', 7, 1, 1, 6, 13], ['SNG', 7, 2, 14, 7, 1],
  ['ISA', 8, 23, 23, 9, 1], ['ISA', 9, 1, 20, 9, 2], ['ISA', 63, 19, 19, 64, 1], ['ISA', 64, 1, 11, 64, 2],
  ['JER', 8, 23, 23, 9, 1], ['JER', 9, 1, 25, 9, 2],
  ['EZK', 21, 1, 5, 20, 45], ['EZK', 21, 6, 37, 21, 1],
  ['HOS', 2, 1, 2, 1, 10], ['HOS', 2, 3, 25, 2, 1], ['HOS', 12, 1, 1, 11, 12], ['HOS', 12, 2, 15, 12, 1], ['HOS', 14, 1, 1, 13, 16], ['HOS', 14, 2, 10, 14, 1],
  ['JOL', 3, 1, 5, 2, 28], ['JOL', 4, 1, 21, 3, 1],
  ['JON', 2, 1, 1, 1, 17], ['JON', 2, 2, 11, 2, 1],
  ['MIC', 4, 14, 14, 5, 1], ['MIC', 5, 1, 14, 5, 2],
  ['NAM', 2, 1, 1, 1, 15], ['NAM', 2, 2, 14, 2, 1],
  ['ZEC', 2, 1, 4, 1, 18], ['ZEC', 2, 5, 17, 2, 1],
  ['MAL', 3, 19, 24, 4, 1],
];

// Douay-Rheims / Vulgate Daniel includes the Song of the Three Children (3:24–90).
// Canonical (english) keeps Daniel 3 at 30 verses and files the Prayer of Azariah
// under Daniel 3 as well, so: Vulg 3:91–97 -> Eng 3:24–30, Vulg 3:98–100 -> Eng 4:1–3,
// Vulg 4:1–34 -> Eng 4:4–37. Vulg 3:24–90 has no English-canon equivalent and is
// kept under a synthetic chapter-3 range starting at 1000 ("3:1024" = Vulg 3:24).
const VULGATE_SEGMENTS = [
  ['DAN', 3, 24, 90, 3, 1024], ['DAN', 3, 91, 97, 3, 24], ['DAN', 3, 98, 100, 4, 1], ['DAN', 4, 1, 34, 4, 4],
];

function segMap(segments, book, c, v, forward) {
  for (const [b, sc, sv1, sv2, ec, ev1] of segments) {
    if (b !== book) continue;
    if (forward) {
      if (c === sc && v >= sv1 && v <= sv2) return [ec, ev1 + (v - sv1)];
    } else {
      const ev2 = ev1 + (sv2 - sv1);
      if (c === ec && v >= ev1 && v <= ev2) return [sc, sv1 + (v - ev1)];
    }
  }
  return null;
}

/** Convert a verse from `scheme` numbering to canonical (english) numbering. Returns [chapter, verse]. */
export function toCanonical(scheme, book, c, v) {
  if (scheme === 'english' || !scheme) return [c, v];
  if (book === 'PSA') {
    const [hc, hv] = scheme === 'vulgate' ? vulgPsalmToHebrew(c, v) : [c, v];
    const k = PSALM_TITLE_OFFSET[hc] || 0;
    return [hc, Math.max(1, hv - k)];
  }
  const segs = scheme === 'vulgate' ? VULGATE_SEGMENTS : HEBREW_SEGMENTS;
  return segMap(segs, book, c, v, true) || [c, v];
}

/** Convert a canonical (english) verse to `scheme` numbering. Returns [chapter, verse]. */
export function fromCanonical(scheme, book, c, v) {
  if (scheme === 'english' || !scheme) return [c, v];
  if (book === 'PSA') {
    const hv = v + (PSALM_TITLE_OFFSET[c] || 0);
    return scheme === 'vulgate' ? hebrewPsalmToVulg(c, hv) : [c, hv];
  }
  const segs = scheme === 'vulgate' ? VULGATE_SEGMENTS : HEBREW_SEGMENTS;
  return segMap(segs, book, c, v, false) || [c, v];
}
