// St. Robert Bellarmine, A Commentary on the Book of Psalms, tr. John O'Sullivan (Dublin: James Duffy, 1866;
// public domain), from the Internet Archive scan commentaryonpsal0000bell.
//
// After each Psalm's Douay text comes the "Explanation of the Psalm": a run of comments, each opening with the
// verse number and the verse in quotation marks. Each comment is filed under its verse. The OCR often loses a
// Psalm's heading, so the Psalm and verse are found from the quoted words, matched against the Douay-Rheims
// (Vulgate numbering, as Bellarmine has it), near where the previous comment left off.
//
// Output (committed): data/bellarmine/psalms.json  [{ a, work, tr, section, url, text, refs: [[book, [c,v], [c,v]]] }]
//   node scripts/import-bellarmine.mjs
import fs from 'node:fs';
import path from 'node:path';
import { parseReference } from '../src/lib/reference.js';
import { CACHE, DATA, fetchRetry, writeJSON } from './lib/util.mjs';
import { englishCount } from './lib/latin-english.mjs';

const ID = 'commentaryonpsal0000bell';
const file = path.join(CACHE, 'bellarmine', 'psalms.txt');
if (!fs.existsSync(file)) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, await (await fetchRetry(`https://archive.org/download/${ID}/${ID}_djvu.txt`)).text());
}

const DRA = JSON.parse(fs.readFileSync(path.join(DATA, 'bibles', 'dra', 'PSA.json'), 'utf8')).chapters;
const words = (s) => (s.toLowerCase().replace(/[’']/g, '').match(/[a-z]+/g) || []).filter((w) => w.length > 2);

// lines without page numbers, running heads and the specks the scan reads in the margins
const raw = fs.readFileSync(file, 'utf8').split(/\r?\n/);
const lines = [];
for (let l of raw) {
  l = l.replace(/\s+/g, ' ').trim();
  if (!l) { lines.push(''); continue; }
  if (/^\d{1,4}$/.test(l) || /^(COMMENTARY ON THE PSALMS|THE BOOK OF PSALMS|THE PSALMS)\b/.test(l)) continue;
  // margin debris before the text: "ns _ 1 Blessed…", "| that the…", "~ 6 For…"
  l = l.replace(/^(?:[^A-Za-z0-9“"‘'(]{1,3}\s+|[a-z]{1,2}[,.]?\s+[_~|#*'-]\s+)+/, '');
  if (!l || (l.length < 6 && !/[a-z]{3}/.test(l))) continue;
  lines.push(l);
}

const START = /^(?:[‘'_~]?(\d{1,3})[.,:]?\s*(?:[“"‘']+|\*\*)|[“"‘']+\s*(\d{1,3})[.,:]?\s+)\s*(\S.*)$/;
const num = (m) => +(m[1] || m[2]);
const STOPS = /^(PSALM\s+[A-Z1]{1,9}\b|EXPLANATION OF|ANOTHER EXPLANATION)/;

/** join a comment's lines, rejoining words broken at line ends */
function join(ls) {
  return ls.reduce((acc, l) => {
    if (!acc) return l;
    const a = acc.match(/([A-Za-z]+)-$/)?.[1], b = l.match(/^([a-z]+)/)?.[1];
    if (a && b) return englishCount(a + b) || !englishCount(a) || !englishCount(b) ? acc.slice(0, -1) + l : `${acc}${l}`;
    return `${acc} ${l}`;
  }, '')
    // quotation marks the scan doubles or smudges ("‘“briers", "“* My soul"), "J am" for "I am"
    .replace(/[‘'"*]*“[‘'"*]*\s*/g, '“').replace(/\s*[’'"]*”[’'"*]*/g, '”').replace(/(^|\s)\* /g, '$1')
    .replace(/\bJ (?=[a-z])/g, 'I ').replace(/\bJn\b/g, 'In').replace(/\bZhou\b/g, 'Thou')
    .replace(/\s+([,;:.!?])/g, '$1').replace(/“\s+/g, '“').replace(/\s+”/g, '”').replace(/\s{2,}/g, ' ').trim();
}

// The scan reads v as y and n as u ("haying", "heayen", "aud", "mau"), c as e ("whieh") and h as b ("bis"). A word
// the Douay never uses becomes the one it does, when a single kind of slip explains it.
const SLIPS = [[/y/g, 'v'], [/u/g, 'n'], [/e/g, 'c'], [/^b/, 'h'], [/rn/g, 'm'], [/li/g, 'h'], [/ii/g, 'n'], [/c/g, 'e']];
// real words the Douay happens not to use
const KEEP = new Set(['dye', 'laud', 'lauds', 'sear', 'car', 'cat', 'bor', 'bem', 'ali', 'sclmon', 'eord']);
const FIXED = { ap: 'up', OLord: 'O Lord', Thow: 'Thou', Ihave: 'I have', Iam: 'I am', Twill: 'I will', Tam: 'I am', Jrom: 'from', ts: 'is' };
function ocr(text) {
  return text
    .replace(/\s*['‘]?COMMENTARY\s+ON\.?\s+T[HI]E\s+PSALMS[.,]?\s*\d*/g, ' ')
    .replace(/\b([A-Za-z]+)- ([a-z]+)\b/g, (all, a, b) => (englishCount(a + b) ? a + b : englishCount(a) && englishCount(b) ? `${a} ${b}` : all))
    .replace(/\bT (?=[a-z])/g, 'I ')
    .replace(/[A-Za-z]+/g, (w) => {
      if (FIXED[w]) return FIXED[w];
      if (w.length < 3 || englishCount(w)) return w;
      const lower = w.toLowerCase();
      if (KEEP.has(lower)) return w;
      for (const [re, to] of SLIPS) {
        // (the dictionary does not tell u from v or i from j: "becayse" is "because", not "becavse")
        const c = lower.replace(re, to).replace(/v(?![aeiouy])/g, 'u').replace(/^j(?![aeiou])/, 'i');
        if (c !== lower && englishCount(c) >= 3) return w[0] === w[0].toUpperCase() ? c[0].toUpperCase() + c.slice(1) : c;
      }
      return w;
    })
    .replace(/\s{2,}/g, ' ').trim();
}

/** the Psalm and verse a quotation comes from: the best word overlap near (psalm, verse) */
function locate(quote, verse, psalm) {
  const q = new Set(words(quote).slice(0, 14));
  if (q.size < 2) return null;
  let best = null;
  for (let p = Math.max(1, psalm); p <= Math.min(150, psalm + 3); p++) {
    for (let v = Math.max(1, verse - 2); v <= verse + 2; v++) {
      const t = DRA[p]?.[v];
      if (!t) continue;
      const tw = new Set(words(t));
      const hit = [...q].filter((w) => tw.has(w)).length / q.size;
      // prefer the nearer Psalm and the verse number printed, on a tie
      const score = hit - (p - psalm) * 0.02 - Math.abs(v - verse) * 0.01;
      if (!best || score > best.score) best = { p, v, hit, score };
    }
  }
  return best && best.hit >= 0.6 ? best : null;
}

// word trigrams of each Psalm's Douay text: the scan prints the Psalm before its explanation, and that text is not
// Bellarmine's
const tri = (s) => { const w = words(s); const out = []; for (let k = 0; k + 2 < w.length; k++) out.push(`${w[k]} ${w[k + 1]} ${w[k + 2]}`); return out; };
const PSALM_TRI = {};
const douayShare = (text, p) => {
  PSALM_TRI[p] ??= new Set(Object.values(DRA[p] || {}).flatMap(tri));
  const t = tri(text);
  return t.length ? t.filter((x) => PSALM_TRI[p].has(x)).length / t.length : 0;
};

const comments = [];
let psalm = 1;
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  // (a Psalm whose "Explanation" heading the scan lost still has its comments: they open with a quotation)
  let m = l.match(START);
  // a comment whose opening quotation mark the scan lost: the next verse or two of the same Psalm, word for word
  const last0 = comments[comments.length - 1];
  if (!m && last0) {
    const n = l.match(/^[‘'_~]?(\d{1,3})[.,:]?\s+([A-Z].*)$/);
    if (n && +n[1] > last0.pv && +n[1] <= last0.pv + 3) {
      const ahead = join([l, ...lines.slice(i + 1, i + 4).filter(Boolean)]).replace(/^\S+\s+/, '');
      const at = locate(ahead, +n[1], last0.p);
      if (at && at.p === last0.p && at.v > last0.v && at.hit >= 0.75) m = [l, n[1], undefined, n[2]];
    }
  }
  if (!m) continue;
  // the comment runs to the next comment, Psalm or explanation
  const body = [l];
  let j = i + 1;
  for (; j < lines.length; j++) {
    const x = lines[j];
    // the next Psalm's Douay text, when its heading was lost, starts "1 The Lord…"
    if (STOPS.test(x) || START.test(x) || /^1 [A-Z][a-z]/.test(x)) break;
    const n = x.match(/^[‘'_~]?(\d{1,3})[.,:]?\s+([A-Z].*)$/);
    if (n && comments.length) {
      const ahead = join([x, ...lines.slice(j + 1, j + 3).filter(Boolean)]).replace(/^\S+\s+/, '');
      // the next comment without its quotation mark, or the Douay text of the Psalm running on
      if (+n[1] > num(m) && +n[1] <= num(m) + 3) {
        const at = locate(ahead, +n[1], psalm);
        if (at && at.hit >= 0.75 && Math.abs(at.v - +n[1]) <= 1) break;
      }
      if (douayShare(ahead, psalm) >= 0.85 || douayShare(ahead, psalm + 1) >= 0.85) break;
    }
    if (x) body.push(x);
  }
  const text = join(body).replace(START, (all, n1, n2, rest) => `“${rest}`).replace(/^[‘'_~]?\d{1,3}[.,:]?\s+(?=[A-Z])/, '');
  const quote = text.match(/^“([^”"]{8,400})[”"]/)?.[1] || text.slice(1, 160);
  const at = locate(quote, num(m), psalm);
  if (!at) continue;
  psalm = at.p;
  const last = comments[comments.length - 1];
  // a second comment on the same verse continues the first
  if (last && last.p === at.p && last.v === at.v) { last.text += `\n\n${text}`; i = j - 1; continue; }
  comments.push({ p: at.p, v: at.v, pv: num(m), text });
  i = j - 1;
}

// Bellarmine's comments quote their verse and then explain it; a piece with no closing quotation that is mostly the
// Psalm's own words is the Douay text printed before the explanation
const isDouay = (c) => douayShare(c.text, c.p) > 0.8 || (douayShare(c.text, c.p) > 0.3 && !/[”"]/.test(c.text.slice(0, 500)));
for (const c of comments) c.text = ocr(c.text).replace(/\s*(COMMENTARY ON THE PSALMS|EXPLANATION:? OF THE PSALM)\.?[^a-z]*$/g, '').trim();
const dropped = comments.filter(isDouay).length;
if (dropped) console.log(`${dropped} pieces of the Douay text (not commentary) left out`);
const citations = comments.filter((c) => c.text.length >= 120 && !isDouay(c)).map((c) => {
  const ranges = parseReference(`Psalms ${c.p}:${c.v}`, { scheme: 'vulgate' });
  return {
    a: 'robert-bellarmine',
    work: 'A Commentary on the Book of Psalms',
    tr: "tr. John O'Sullivan (Dublin: James Duffy, 1866)",
    section: `Psalm ${c.p}, verse ${c.v}`,
    url: `https://archive.org/details/${ID}`,
    text: c.text.replace(/\n\n/g, ' '),
    refs: ranges.map((r) => [r.book, r.start, r.end]),
  };
}).filter((c) => c.refs.length);

writeJSON(path.join(DATA, 'bellarmine', 'psalms.json'), { source: `St. Robert Bellarmine, A Commentary on the Book of Psalms, tr. John O'Sullivan (Dublin, 1866), public domain; https://archive.org/details/${ID}`, citations }, { pretty: false });
const psalms = new Set(citations.map((c) => c.section.match(/Psalm (\d+)/)[1]));
console.log(`${citations.length} comments on ${psalms.size} Psalms`);
const missing = Array.from({ length: 150 }, (_, i) => i + 1).filter((p) => !psalms.has(String(p)));
if (missing.length) console.log('Psalms without a comment:', missing.join(' '));
