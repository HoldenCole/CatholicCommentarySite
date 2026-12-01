// Scripture citations as the English Dominican translation of the Summa writes them ("Ps. 52:1",
// "Ecclus. 24:14", "2 Paralip. 6:18"): Douay book names and Vulgate numbering.
import { parseReference } from './reference.js';

// Book names as this translation writes them, normalised for our reference parser (Douay names allowed)
export const BOOK_FIX = [
  [/\bMalach\./g, 'Malachi'], [/\b([12]) Paralip(?:\.|om\.?)?(?= \d)/g, '$1 Chronicles'], [/\b([12]) Para\.?(?= \d)/g, '$1 Chronicles'],
  [/\b1 Esdra(?:s)?\.?(?= \d)/g, 'Ezra'], [/\b2 Esdra(?:s)?\.?(?= \d)/g, 'Nehemiah'], [/\bSoph\./g, 'Zephaniah'], [/\bAgg\./g, 'Haggai'],
  [/\bMich\./g, 'Micah'], [/\bZach\./g, 'Zechariah'], [/\bJonas(?= \d)/g, 'Jonah'], [/\bAbdias(?= \d)/g, 'Obadiah'],
  [/\b([12]) Paral\.?(?= \d)/g, '$1 Chronicles'], [/\b1 Esdr\.(?= \d)/g, 'Ezra'], [/\b2 Esdr\.(?= \d)/g, 'Nehemiah'],
  [/\bLament\./g, 'Lamentations'], [/\bHabac\.?(?= \d)/g, 'Habakkuk'],
  [/\bMk\./g, 'Mark'], [/\bJam\./g, 'James'], [/\bCanticles(?= \d)/g, 'Song of Songs'],
];
const BOOK_TOKEN = '(?:[1-4] )?(?:Gen|Ex|Exod|Lev|Num|Deut|Jos|Josh|Joshua|Judges|Judg|Ruth|Kings|Paralip|Para|Chronicles|Esdra|Esdras|Ezra|Neh|Nehemiah|Tob|Tobias|Judith|Esther|Job|Lamentations|Habakkuk|Ps|Prov|Eccles|Eccl|Cant|Canticles|Wis|Ecclus|Isa|Jer|Lam|Bar|Baruch|Ezech|Dan|Osee|Joel|Amos|Abdias|Obadiah|Jonas|Jonah|Mic|Mich|Micah|Nahum|Hab|Soph|Zephaniah|Agg|Haggai|Zech|Zach|Zechariah|Malach|Malachi|Mal|Macc|Mac|Matt|Mk|Mark|Luke|John|Acts|Act|Rom|Cor|Gal|Eph|Phil|Col|Thess|Tim|Titus|Philem|Heb|James|Jam|Pet|Jude|Apoc|Rev)';
export const CITE_RE = new RegExp(`(${BOOK_TOKEN})\\.? (\\d+):(\\d+[a-d]?(?:\\s*[-–]\\s*\\d+[a-d]?)?(?:,\\s*\\d+[a-d]?(?:\\s*[-–]\\s*\\d+[a-d]?)?)*)`, 'g');

/** Replace each citation in plain text: fn(match, ranges) returns the replacement. */
export function mapCitations(text, fn) {
  let t = text;
  for (const [re, to] of BOOK_FIX) t = t.replace(re, to);
  return t.replace(CITE_RE, (m, book, ch, vv) => {
    if (/^[34] Esdra/.test(book)) return m;
    const ranges = parseReference(`${book} ${ch}:${vv}`, { scheme: 'vulgate' });
    return ranges.length ? fn(m, ranges) : m;
  });
}

/** All citations in a paragraph, as canonical ranges. */
export function citations(text) {
  const out = [];
  mapCitations(text, (m, ranges) => { out.push(...ranges); return m; });
  return out;
}
