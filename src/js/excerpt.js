// Focused excerpts: long writings open on the sentences most relevant to the verse or search.
import { esc } from './util.js';
import { normTerm, tokenize } from '../lib/search-text.js';
import { passageGrams, scriptureShare, sentenceScore } from './quality.js';

const LIMIT = 2000;   // show whole text below this many characters
const WINDOW = 1300;  // target length of a focused excerpt
const LONG_LIMIT = 5200; // homilies are read whole up to this length

/** Homilies (and the homilies read at Matins) are shown whole unless very long */
export const isLong = (e) => e.k === 'homily' || !!e.b;

// words too common in Scripture to tell passages apart
const COMMON = new Set(['lord', 'god', 'said', 'saith', 'shall', 'come', 'came', 'thing', 'man', 'men', 'unto', 'say', 'day', 'also', 'one', 'made', 'make', 'son', 'people', 'hath', 'thee', 'thou', 'thy', 'among', 'went', 'like', 'every', 'great', 'know']);

export function keywordMatcher(texts) {
  const keys = new Set();
  for (const t of texts) for (const w of tokenize(t)) if (!COMMON.has(w) && w.length >= 4) keys.add(w);
  const fn = (word) => { const n = normTerm(word); return !!n && keys.has(n); };
  fn.grams = passageGrams(texts); // the passage itself, to tell quoting it from commenting on it
  return fn;
}

const splitSentences = (p) => p.match(/[^.!?;]+[.!?;]+["'’”)\]]*\s*|[^.!?;]+$/g) || [p];

/**
 * Returns { html, focused, full } – html is the excerpt (paragraph markup), focused says whether it
 * was shortened. match(word) scores relevance; highlight(word) marks words (optional).
 * refs: strings like "8:28" that indicate the passage is discussed.
 */
/**
 * The text to show for a commentary entry. A pope's words are © Libreria Editrice Vaticana and are not
 * reproduced: such an entry (e.m) carries a one-sentence summary written for Glossa, shown as a summary
 * with a link to the paragraph itself. Every other entry goes to excerpt().
 */
export function excerptOf(e, opts = {}) {
  if (!e.m) return excerpt(e.q, opts);
  const sec = (e.t || '').match(/§\s*(.+)$/)?.[1];
  const link = e.u ? ` <a class="sum-link" href="${esc(e.u)}" target="_blank" rel="noopener">Read ${sec ? `§${esc(sec)}` : 'it'} on vatican.va ↗</a>` : '';
  const html = e.q
    ? `<p class="sum"><span class="sum-tag">In summary</span> ${esc(e.q)}${link}</p>`
    : `<p class="sum">This paragraph cites the verse.${link}</p>`;
  return { html, focused: false, summary: true };
}

export function excerpt(text, { match = () => false, highlight = null, refs = [], long = false, skipQuoted = false } = {}) {
  let paras = String(text).split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean);
  // where the passage was just read above, an opening paragraph that only quotes it again is left out
  if (skipQuoted && match.grams) {
    let i = 0;
    while (i < paras.length - 1 && scriptureShare(paras[i], match.grams) > 0.6) i++;
    if (i) { paras = paras.slice(i); text = paras.join('\n'); }
  }
  // the sentence that cites the verse being read is marked, so it is clear why the passage is here
  // "8:10", and the verse inside a list or span ("1:14, 16", "12:8-10" is left to the first verse)
  const refRe = refs.length ? new RegExp(`(^|[^\\d:])(${refs.map((r) => { const [c, v] = r.split(':'); return `${c}:(?:\\d+, ?)*${v}`; }).join('|')})(?![\\d])`) : null;
  const markCite = (html, raw) => {
    if (!refRe || !refRe.test(raw)) return html;
    return splitSentences(raw).map((s) => (refRe.test(s) ? `<span class="cites">${markWords(s, highlight)}</span>` : markWords(s, highlight))).join('');
  };
  const render = (ps) => ps.map((p) => `<p>${markCite(markWords(p, highlight), p)}</p>`).join('');
  if (text.length <= (long ? LONG_LIMIT : LIMIT)) return { html: render(paras), focused: false };

  // sentences with paragraph boundaries
  const units = [];
  paras.forEach((p, pi) => splitSentences(p).forEach((s) => units.push({ s, pi })));
  const score = units.map(({ s }) => {
    let n = 0;
    // words of the verse count for relevance, but a sentence that is the verse itself teaches nothing new
    const quoting = scriptureShare(s, match.grams) > 0.5;
    if (!quoting) for (const w of s.split(/[^A-Za-zÀ-ɏ']+/)) if (w && match(w)) n++;
    for (const r of refs) if (s.includes(r)) n += 4;
    return n + Math.min(0, sentenceScore(s, match.grams)) * 0.5;
  });
  let best = { score: -1, a: 0, z: 0 };
  for (let a = 0; a < units.length; a++) {
    let len = 0, sc = 0, z = a;
    for (; z < units.length && len < (long ? WINDOW * 2 : WINDOW); z++) { len += units[z].s.length; sc += score[z]; }
    if (sc > best.score) best = { score: sc, a, z };
  }
  if (best.score <= 0) best = { a: 0, z: units.findIndex((_, i) => units.slice(0, i + 1).reduce((l, u) => l + u.s.length, 0) >= WINDOW) + 1 || units.length };
  const chosen = units.slice(best.a, best.z);
  const out = [];
  let cur = null;
  for (const u of chosen) {
    if (!cur || cur.pi !== u.pi) { cur = { pi: u.pi, t: '' }; out.push(cur); }
    cur.t += u.s;
  }
  const html = out.map((p, i) => `<p>${i === 0 && best.a > 0 ? '… ' : ''}${markCite(markWords(p.t.trim(), highlight), p.t.trim())}${i === out.length - 1 && best.z < units.length ? ' …' : ''}</p>`).join('');
  return { html, focused: true, full: () => render(paras) };
}

function markWords(p, highlight) {
  if (!highlight) return esc(p);
  return p.split(/(\b[\w'’]+\b)/).map((tok, i) => (i % 2 && highlight(tok) ? `<mark>${esc(tok)}</mark>` : esc(tok))).join('');
}

/** "via" / "preserved by" notes for excerpts that reach us through another writer's work. */
export function viaNote(e) {
  const t = e.t || '';
  if (/catena aurea/i.test(t) && e.a !== 'thomas-aquinas') return 'via the Catena Aurea of St. Thomas Aquinas';
  if (/pseudo-oecumenian catena|catena on/i.test(t)) return 'via a Greek catena';
  if (/against heresies/i.test(t) && e.a !== 'irenaeus') return 'preserved by St. Irenaeus';
  if (/(church|ecclesiastical) history/i.test(t) && ['papias-of-hierapolis', 'hegesippus', 'polycrates-of-ephesus', 'dionysius-of-corinth', 'caius-presbyter-of-rome', 'melito-of-sardis', 'abercius', 'apollinaris-of-laodicea', 'dionysius-of-alexandria', 'alexander-of-jerusalem'].includes(e.a)) return 'preserved by Eusebius, Church History';
  return '';
}
