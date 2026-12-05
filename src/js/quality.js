// How well a stretch of commentary serves someone praying over a passage.
// Two things make a poor first impression: a passage that only restates the verse being read
// (the reader has just read it), and controversy (against the Arians, the Jews, heretics) that
// made sense in its century but is not where a newcomer should begin. A passage that turns to
// "us", the soul, prayer and grace is usually what is wanted.

const words = (t) => t.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((x) => x.length > 2);

/** Word trigrams of a text */
export function trigrams(t) {
  const w = words(t);
  const g = [];
  for (let i = 0; i + 2 < w.length; i++) g.push(`${w[i]} ${w[i + 1]} ${w[i + 2]}`);
  return g;
}

/** The trigram set of the passage's verses (for scriptureShare) */
export const passageGrams = (verseTexts) => new Set(verseTexts.flatMap(trigrams));

/** 0..1: how much of s is the passage itself, quoted */
export function scriptureShare(s, grams) {
  if (!grams?.size) return 0;
  const g = trigrams(s);
  if (g.length < 3) return 0;
  return g.filter((x) => grams.has(x)).length / g.length;
}

const POLEMIC = /\b(heretic|heresy|heresies|heretical|arian|arius|manich|marcion|valentin|sabelli|photin|eunomi|novatian|pelagian|donatist|apollinar|nestori|paul of samosata|unbelieving jews|the jews|impious|impiety|blasphem|ungodly men|the madness|the folly|gentile philosophers)\w*/gi;
const APPLIED = /\b(we|us|our|ourselves|you|your|soul|souls|heart|hearts|love|grace|pray|prayer|faith|hope|mercy|humble|humility|charity|peace|sin|sins|repent|virtue)\b/gi;

export const polemic = (s) => (s.match(POLEMIC) || []).length;
export const applied = (s) => (s.match(APPLIED) || []).length;

/** A score for one sentence as an opening: turned to the reader, not quoting, not disputing */
export function sentenceScore(s, grams) {
  const share = scriptureShare(s, grams);
  // chapter-and-verse references and quotation marks: a chain of proof texts, not yet a thought
  const cites = (s.match(/\b\d+:\d+|["“”]|''/g) || []).length;
  // a sermon's closing formula ("To whom be glory for ever and ever. Amen.") says nothing about the passage
  const doxology = /\b(to whom|unto whom|with whom)\b[^.]{0,60}\b(glory|honou?r|praise)\b|\bworld without end\b|\bAmen\.?["”]?\s*$/i.test(s) ? 4 : 0;
  return Math.min(applied(s), 4) * 0.5 - (share > 0.5 ? 3 : share * 2) - polemic(s) * 2 - Math.min(cites, 6) * 0.5 - doxology;
}

/** A score for a whole entry (its opening ~1500 characters), roughly -6..+3 */
export function entryQuality(q, grams) {
  const head = q.replace(/\s+/g, ' ').slice(0, 1500);
  const n = Math.max(1, head.length / 300);
  return Math.min(applied(head) / n, 3) * 0.6 - scriptureShare(head, grams) * 4 - Math.min(polemic(head), 4) * 0.8;
}

const SENT = /[^.!?;]+[.!?;]+["'’”)\]]*\s*|[^.!?;]+$/g;

/**
 * A short taste of an entry, about `len` characters: the best run of whole sentences among the
 * first dozen, by sentenceScore. Returns the text, with "…" where it starts or ends mid-passage.
 */
export function taste(q, grams, len = 240) {
  const t = q.replace(/\s+/g, ' ').trim();
  if (t.length <= len) return t;
  const ss = (t.match(SENT) || [t]).slice(0, 14);
  let best = null;
  for (let a = 0; a < ss.length; a++) {
    let s = '', sc = 0, z = a;
    while (z < ss.length && (s + ss[z]).length <= len + 40) { s += ss[z]; sc += sentenceScore(ss[z], grams); z++; }
    if (!s) continue;
    // a little preference for the start, and for not opening on "And"/"Now"/"But", which need what came before
    sc += (a === 0 ? 0.8 : 0) - (/^(and|now|but|for|thus|so|therefore|wherefore|then)\b/i.test(s) ? 0.8 : 0) + Math.min(s.length / len, 1);
    if (!best || sc > best.sc) best = { s: s.trim(), sc, a, z };
  }
  if (!best) return `${t.slice(0, len).replace(/\s+\S*$/, '')}…`;
  // an ellipsis where the taste begins mid-passage, or breaks off mid-sentence; not after a full stop
  return `${best.a > 0 ? '… ' : ''}${best.s}${/[.!?]["'’”)]*$/.test(best.s) ? '' : ' …'}`;
}
