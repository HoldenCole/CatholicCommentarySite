// Goffine's Devout Instructions on the Epistles and Gospels for the Sundays and Holydays
// (Leonard Goffine, O.Praem., d. 1719; English ed. New York: Benziger Brothers, 1896; public domain),
// from the Internet Archive scan (University of Toronto): archive.org/details/goffinesdevoutin00goffuoft
//
// The OCR text is cleaned (running heads and page numbers removed, words broken across lines rejoined,
// "?" read as " f" restored), then cut into one section per Epistle / Gospel / Lesson: the Scripture text and
// Goffine's instruction on it (his questions and answers and prayer), with the day it belongs to.
//
// Output (committed): data/goffine/sections.json  [{ id, day, kind, ref, ranges, text, instruction }]
//   node scripts/import-goffine.mjs
import fs from 'node:fs';
import path from 'node:path';
import { parseReference } from '../src/lib/reference.js';
import { CACHE, DATA, fetchRetry, writeJSON } from './lib/util.mjs';
import { englishCount } from './lib/latin-english.mjs';
import { words as contentWords } from './lib/quote-match.mjs';
import { fromCanonical } from '../src/lib/versification.js';

const ID = 'goffinesdevoutin00goffuoft';
const file = path.join(CACHE, 'goffine', 'goffine.txt');
if (!fs.existsSync(file)) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, await (await fetchRetry(`https://archive.org/download/${ID}/${ID}_djvu.txt`)).text());
}
// lines the scan garbled past repair (a page scribbled in the margin, a smudged opening): restored where the
// sense is certain (Scripture quoted, the obvious word), "…" where it is not
const RAW_FIX = new Map([
  ['f stubborn unbelief. J He TKaFls^oFlji^ thgj;', 'stubborn unbelief. …'],
  ["which is Godlike/ When, thereforepwe'l^Sly^", 'which is Godlike. When, therefore, we …'],
  ['•of God ajlJjOTv^tp^o^what we have heard, we testify that we', 'of God … what we have heard, we testify that we'],
  ['/ proud man answers with calumny and contempt. Our Saviour', 'proud man answers with calumny and contempt. Our Saviour'],
  ['V hid Himself from the Jews to teach us to forgive a\'mT^void"', 'hid Himself from the Jews to teach us to forgive and avoid'],
  ['/ our enemies ratheijlmi^^ on', 'our enemies rather than … on'],
  ['A them. .', 'them.'],
  ['/" O friend, what insult can be given to you which your', 'O friend, what insult can be given to you which your'],
  ['\\ Saviour has notjjwffpre (j ? He w#s called a glutton and a drunk', 'Saviour has not … ? He was called a glutton and a drunk-'],
  ["'s ard, a heretic and a rebel^a friend and associate of sinners, and", 'ard, a heretic and a rebel, a friend and associate of sinners, and'],
  ['1 one wEo^SHlSj^e^il^^He was even told thaFJe^Ja^Tou^ devils', 'one who … devil. He was even told that He cast out devils'],
  ['J by tn"e""prince of devils (Matt. ix. 34). He, therefore, com-', 'by the prince of devils (Matt. ix. 34). He, therefore, com-'],
  ['*/ ft\\ C f°rts His discigTes^mtir the words, " If they have called the', 'forts His disciples with the words, " If they have called the'],
  ['J goodman 6ithe jiou^Tl^eelzebub, how much more them of his', 'goodman of the house Beelzebub, how much more them of his'],
  ['/ *\\ household ? " (Matt. xTs 5 . ) There is no sorrow so bitter that He', 'household ? " (Matt. x. 25.) There is no sorrow so bitter that He'],
  ['\\ has noTTborne it, for what was more painful and grievous than', 'has not borne it, for what was more painful and grievous than'],
  ['/? the death of the cross? Christians, "think diligently upon', 'the death of the cross? Christians, "think diligently upon'],
  ['j Him that endured such opposition from sinners against Himself, ', 'Him that endured such opposition from sinners against Himself,'],
  ['j Him that endured such opposition from sinners against Himself,', 'Him that endured such opposition from sinners against Himself,'],
  ['"A that you be not wearied, fainting in your minds, at contempt', 'that you be not wearied, fainting in your minds, at contempt'],
  ["'and insult\" (Heb. xii. 3).", 'and insult" (Heb. xii. 3).'],
  ['«, , PaSS!°n 1S finislled> tlie pHest prays first: i, for', 'When the Passion is finished, the priest prays first: 1, for'],
  ['the Church; 2, for the pope; 8, for the bishops, priests, dea', 'the Church; 2, for the pope; 3, for the bishops, priests, dea'],
]);
const raw = fs.readFileSync(file, 'utf8').split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).map((l) => RAW_FIX.get(l) ?? l)
  .map((l) => l.replace(/\bbornej3art\b/, 'borne part').replace(/\btlie\b/g, 'the'));
// In Holy Week the Passion is read "instead of the gospel", under a heading of its own ("THE PASSION OF OUR LORD
// JESUS CHRIST, / According to St. Mark xiv. and xv."): it is that day's Gospel, not part of the Epistle before it
{
  const R = { i: 1, v: 5, x: 10, l: 50 };
  const num = (r) => [...r].reduce((n, ch, k) => n + (R[ch] < (R[r[k + 1]] || 0) ? -R[ch] : R[ch]), 0);
  raw.forEach((l, i) => {
    if (!/^THE PASSION OF OUR LORD JESUS CHRIST,?$/.test(l)) return;
    const j = raw.findIndex((x, k) => k > i && x);
    const m = raw[j]?.match(/^According to (?:St\. )?(Matt|Mark|Luke|John)\.? ([ivxl]+)\. and ([ivxl]+)\.$/);
    if (!m) return;
    raw[i] = `GOSPEL. ${m[1]}${m[1] === 'Matt' ? '.' : ''} ${num(m[2])}-${num(m[3])}`;
    raw[j] = '';
  });
}

// ---------------------------------------------------------------- cleaning
// Running heads: the day's name in capitals, with the page number before or after it as the scan read it
// ("22 FIRST SUNDAY OF ADVENT." / "FIRST SUNDAY OF ADVENT. 21" / "164: SATURDAY IN PASSION WEEK." / "... LENT. Ill")
const PAGE_L = /^[\d£]{1,3}[\d:]?:? (?=\S)/, PAGE_R = / (\d{1,3}|[\dIl?]{3}|\d \d{2}|\d{2}\?)$/;
// the running heads as the scan misreads them ("SATbKDAY Itf THE THIRD WEEK OF I ENT", "CALLED f% INVOCABIT. \"")
const DAY_FIX = [[/\bI[KtX]f?\b/g, 'IN'], [/EASTBE/g, 'EASTER'], [/EASTEK/g, 'EASTER'], [/AFTEK|AFTELl/g, 'AFTER'], [/THIKTEENTH/g, 'THIRTEENTH'], [/THIKD/g, 'THIRD'],
  [/SAIKTS/g, 'SAINTS'], [/VIRGIK|VLRG7N/g, 'VIRGIN'], [/\bMART\b/g, 'MARY'], [/ 01 | OP /g, ' OF '], [/\bI ENT\b/g, 'LENT'], [/SATbKDAY/g, 'SATURDAY'], [/FKIDAY|FEIDAT/g, 'FRIDAY'],
  [/CIRCUMCISIOK/g, 'CIRCUMCISION'], [/SEPTUAGESTMA/g, 'SEPTUAGESIMA'], [/QU1NQUAGESIMA/g, 'QUINQUAGESIMA'], [/SACKED|SACEED/g, 'SACRED'], [/CHKISTI/g, 'CHRISTI'],
  [/GKEATKli,?/g, 'GREATER,'], [/PETBK/g, 'PETER'], [/HOL1\b/g, 'HOLY'], [/KOSARY/g, 'ROSARY'], [/\bJUDH\b/g, 'JUDE'], [/\bDAT\b/g, 'DAY'], [/ASSIST$/, 'ASSISI'],
  [/^HOLY WEEK— /, ''], [/\s*—\s*/g, ' — '], [/"(?=\s*OF)/g, ''],
  // the Sundays of Lent named from their Introits
  [/CALLED\W*(?:f%)?\W*(INVOCABIT|REMINISCERE|KEMLNTSCERE|OCULI|LJETARE|L\^ETARE)?\W*$/i, (m, w) => `CALLED "${({ KEMLNTSCERE: 'REMINISCERE', LJETARE: 'LÆTARE', 'L^ETARE': 'LÆTARE' })[w?.toUpperCase()] || w?.toUpperCase() || 'OCULI'}"`],
  [/,,/g, ','], [/[,“”]+$/, ''], [/(?<!"[A-ZÆ]+)"$/, '']];
const MARK = /^(EPISTLE|GOSPEL|LESSON|PROPHECY)[.,]\s+(.+)$/;
const headText = (l) => l.replace(PAGE_L, '').replace(PAGE_R, '').replace(/[.,]$/, '').trim();
const capitals = (s) => { const letters = s.replace(/[^A-Za-z]/g, ''); return letters.length >= 6 && /^[A-Z(]/.test(s) && (letters.match(/[a-z]/g) || []).length / letters.length <= 0.12; };
const pageNo = (l) => /^\d{1,3}$/.test(l || '');
/** a running head: a line in capitals with its page number, on the same line or on a line of its own beside it */
function isHead(l, i) {
  if (MARK.test(l)) return false;
  const body = l.replace(PAGE_L, '').replace(PAGE_R, '');
  if (body !== l) return capitals(body);
  return capitals(l) && (pageNo(raw[i + 1]) || (!raw[i + 1] && pageNo(raw[i + 2])) || pageNo(raw[i - 1]) || (!raw[i - 1] && pageNo(raw[i - 2])));
}
const vocab = new Map();
for (const l of raw) for (const w of l.toLowerCase().match(/[a-z]+/g) || []) vocab.set(w, (vocab.get(w) || 0) + 1);

// running heads seen with a page number; the same heading without one is a head too
const headKey = (l) => titleCase(headText(l)).toLowerCase().replace(/[^a-z]/g, '');
const knownHeads = new Set(raw.filter(isHead).map(headKey));
const isAnyHead = (l, i) => isHead(l, i) || (capitals(l) && knownHeads.has(headKey(l)) && !MARK.test(l));
const lines = [];
raw.forEach((l, i) => {
  if (/^\d{1,4}$/.test(l)) return;
  if (isAnyHead(l, i)) { lines.push({ head: headText(l) }); return; }
  lines.push({ t: l });
});
// The day a line belongs to. A running head names the day in course at the foot of its page (the last one begun
// on it), so a section takes its own page's head, unless that day's title comes after it on the page (the Gospel
// of the Immaculate Conception ends the page on which St. Thomas begins): then it belongs to the day before.
const headAt = [];
lines.forEach((x, i) => { if (x.head) headAt.push(i); });
const letters = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
const bigrams = (s) => { const k = letters(s), m = new Map(); for (let i = 0; i + 1 < k.length; i++) m.set(k.slice(i, i + 2), (m.get(k.slice(i, i + 2)) || 0) + 1); return m; };
function likeness(a, b) {
  const x = bigrams(a), y = bigrams(b);
  let n = 0, t = 0;
  for (const [g, v] of x) { n += Math.min(v, y.get(g) || 0); t += v; }
  for (const v of y.values()) t += v;
  return t ? (2 * n) / t : 0;
}
const DATE_LINE = /^(\(.*\)|(JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER) \d+( OR \d+)?\.?)$/;
const BLACKLETTER = /\btbe\b|\bot\b|\bfn\b|Sun[ft&]|Sunda|Wee[fk]|Mee[fk]|^[jJ]?f+ ?east|^If east|[£^*\\]|[HB]postle|Ember|after|atter/;
const startsDay = (t) => DATE_LINE.test(t) || MARK.test(t) || /^Prayer\.?$/.test(t) || /^[^a-z\s]*[A-Z]{2,}\S*[,;:]? [a-z]/.test(t);
/** a day's title in the text between lines a and b: its (garbled blackletter) name in a paragraph of its own, before
 *  the day's date, its first reading or the drop capital of its introduction; or the date itself */
function titleBetween(a, b, day) {
  for (let i = a + 1; i < b; i++) {
    const t = lines[i].t;
    if (!t || t.length > 60 || lines[i - 1]?.t || lines[i + 1]?.t || MARK.test(t) || /^(Epistle|Gospel)\b/i.test(t)) continue;
    if (DATE_LINE.test(t) || likeness(t, day) >= 0.5) return true;
    const next = lines.slice(i + 1, b).find((x) => x.t)?.t || '';
    if (BLACKLETTER.test(t) && startsDay(next)) return true;
  }
  return false;
}
function dayOf(i) {
  let k = -1;
  for (let j = 0; j < headAt.length && headAt[j] < i; j++) k = j;
  if (k < 0) return lines[headAt[0]]?.head || '';
  const here = lines[headAt[k]].head, before = k > 0 ? lines[headAt[k - 1]].head : here;
  if (titleCase(here) === titleCase(before)) return here;
  if (titleBetween(headAt[k], i, here)) return here;
  if (titleBetween(i, headAt[k + 1] ?? lines.length, here)) return before;
  return here;
}

/** paragraphs from a run of lines: blank lines separate; running heads are transparent */
function paragraphs(run) {
  const out = [];
  let cur = [], brk = false;
  const flush = () => { if (cur.length) out.push(cur); cur = []; };
  for (const x of run) {
    if (x.head) { brk = true; continue; }
    if (!x.t) { flush(); continue; }
    // a question line stands alone
    if (/\s(f|\?)$/.test(x.t) && x.t.length < 110 && /^["“]?[A-Z]/.test(x.t)) { flush(); out.push(Object.assign([x.t.replace(/\s+f$/, '?').replace(/\s+\?$/, '?')], { brk })); brk = false; continue; }
    if (!cur.length) cur.brk = brk;
    brk = false;
    cur.push(x.t);
  }
  flush();
  // join lines, rejoining words broken at line ends ("conten" + "tion")
  const joined = out.map((ls) => ls.reduce((acc, l) => {
    if (!acc) return l;
    const a = acc.match(/([A-Za-z]+)-?$/)?.[1] || '', b = l.match(/^([a-z]+)/)?.[1] || '';
    if (a && b && vocab.has((a + b).toLowerCase()) && (!vocab.has(a.toLowerCase()) || !vocab.has(b) || (vocab.get((a + b).toLowerCase()) > 2 && acc.endsWith('-')))) {
      return acc.replace(/-?$/, '') + l;
    }
    return `${acc.replace(/-$/, '')} ${l}`;
  }, ''));
  // a paragraph cut by a page break continues in the next one
  const merged = [];
  joined.forEach((p, i) => {
    const prev = merged[merged.length - 1];
    // (across the page break itself, any paragraph whose last sentence is unfinished: "Whither" / "1 go, you cannot come")
    const brk = out[i].brk && prev?.length > 60 && !/^(Prayer|Explanation|Instruction|Salutation)\b/.test(p);
    if (prev && ((!/[.!?:;"'”’)]$/.test(prev) && (/^([a-z]|1 [a-z])/.test(p) || brk)) || (brk && /:$/.test(prev)))) merged[merged.length - 1] = `${prev.replace(/-$/, '')}${prev.endsWith('-') ? '' : ' '}${p}`;
    else merged.push(p);
  });
  return merged.map((p) => p.replace(/\s+([,;:.!?])/g, '$1').replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/** OCR debris: specks read as letters and symbols, words split in two, hyphens left mid-line */
const hyphened = new Set(raw.flatMap((l) => (l.match(/[A-Za-z]+-[a-z]+/g) || []).map((w) => w.toLowerCase())));
const known = (w) => (vocab.get(w.toLowerCase()) || 0) + englishCount(w);
const junkToken = (t) => /[\^£«°\\#|~•]/.test(t) || /[a-z][A-Z].*[A-Z]|[a-z]{2}[A-Z]/.test(t) || /[a-z][;'’"][a-z]{2,}[^a-z]*[a-z]/i.test(t) || /^[b-hj-np-zB-HJ-NP-Z]$/.test(t) || /^[\/\\]+$/.test(t);
// a token with a speck in it may still be a word: "JesuB" (Jesus), "w^oman", "be«;an" (began), "liOLY" (HOLY)
function salvage(t) {
  const m = t.match(/^([("“'‘]*)(.*?)([.,;:!?)"”'’]*)$/);
  const [, pre, core, post] = m;
  const bare = core.replace(/[\^£«°\\#|~•;'’"]/g, '');
  const cands = [bare, bare.replace(/B$/, 's'), bare.replace(/^li/, 'H'), bare.toLowerCase(), bare.replace(/^li/, 'h').toLowerCase()];
  for (const c of cands) if (/^[A-Za-z]{2,}$/.test(c) && known(c) >= 3) return pre + (/^[A-Z]{2,}$/.test(core.replace(/[^A-Za-z]/g, '').slice(1)) ? c.toUpperCase() : /^[A-Z]/.test(core) ? c[0].toUpperCase() + c.slice(1) : c) + post;
  // "the^Lord": two words run together
  const two = core.split(/[\^£«°\\#|~•]+/).filter(Boolean);
  if (two.length === 2 && two.every((w) => known(w) >= 3)) return pre + two.join(' ') + post;
  return null;
}
function clean(p) {
  // drop capitals the scan doubles or misreads: "TTHY" (WHY), "TTHAT"/"HAT" (WHAT), '"AY' (MAY), "TN" (IN)
  p = p.replace(/(?<!^["“]?)\bT{2,}(?=H)/g, 'T').replace(/^C\\ (?=[A-Z])/, 'O ').replace(/^[^A-Za-z0-9"“(]+(?=[A-Za-z"“(])/, '');
  p = p.replace(/^(["“]?)T{2,}H(Y|AT)\b/m, '$1WH$2').replace(/^(["“]?)HAT\b/m, '$1WHAT').replace(/^(["“])AY\b/m, '$1MAY').replace(/^(["“]?)TN\b/m, '$1IN').replace(/^(["“]?)TH (?=confidence)/m, '$1WITH ');
  p = p.split(' ').map((t) => (junkToken(t) ? salvage(t) : t)).filter(Boolean).join(' ');
  p = p.replace(/\b([A-Za-z]+)- ([a-z]+)\b/g, (m, a, b) => (hyphened.has(`${a}-${b}`.toLowerCase()) ? `${a}-${b}` : known(a + b) >= 2 ? a + b : known(a) >= 5 && known(b) >= 5 ? `${a} ${b}` : m));
  // a word split in two ("drunk ard", "disci ples"), every pair tried in turn
  const toks = p.split(' ');
  for (let k = 0; k + 1 < toks.length; k++) {
    const a = toks[k].match(/^[("“'‘]*([A-Za-z]+)$/)?.[1], b = toks[k + 1].match(/^([a-z]+)[.,;:!?)"”'’]*$/)?.[1];
    if (a && b && known(a + b) >= 3 && (known(a) < 2 || known(b) < 2)) { toks.splice(k, 2, toks[k] + toks[k + 1]); k--; }
  }
  p = toks.join(' ');
  return p.replace(/\s+([,;:.!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
}

// ---------------------------------------------------------------- references
const ROMAN = { i: 1, v: 5, x: 10, l: 50, c: 100 };
function roman(s) {
  // chapters are printed in small letters, so a capital I before them is a misread l ("Is. Ix." is Isaias lx)
  let t = s.replace(/^I(?=[ivxlc]+$)/, 'l').toLowerCase().replace(/^in$|^m$|^hi$/, 'iii').replace(/h/g, 'ii').replace(/1/g, 'l').replace(/n/g, 'ii').replace(/[^ivxlc]/g, '');
  let n = 0;
  for (let i = 0; i < t.length; i++) { const v = ROMAN[t[i]], w = ROMAN[t[i + 1]] || 0; n += v < w ? -v : v; }
  return n;
}
const BOOK_FIX = [[/Tkess/g, 'Thess'], [/Epliesians/g, 'Ephesians'], [/Colons,?|Cotes,?/g, 'Coloss.'], [/Jsaias/g, 'Isaias'], [/Car\.|COT\.|GOT\./g, 'Cor.'],
  [/Tttus/g, 'Titus'], [/Matt,/g, 'Matt.'], [/Jerem\./g, 'Jeremias'], [/fiomans/g, 'Romans'], [/EpJies\.|EpJi\.|JSph\./g, 'Eph.'], [/\bMai\b/g, 'Mal.'],
  [/Ecdus\.|Ecdm\./g, 'Ecclus.'], [/^u\.|^n\./, 'ii.'], [/&-/g, '3-'], [/(\d)\^(\d)/g, '$1-$2'], [/\bx (\d)/g, 'x. $1'], [/(\w)\.(\d)/g, '$1. $2'], [/Ezech,/g, 'Ezech.']];
function reference(s) {
  let t = s.replace(/\s+/g, ' ').trim();
  for (const [re, to] of BOOK_FIX) t = t.replace(re, to);
  // book number in Roman ("i. Cor.", "in. Kings")
  t = t.replace(/^(i{1,3}|iv|in|m)\.?\s+(?=[A-Z])/i, (m, r) => `${roman(r)} `);
  // chapter in Roman, verses in Arabic: "xiii. 11-14" -> "13:11-14"; "iv. Kings v. 1 15" -> "5:1-15"
  t = t.replace(/\b([ivxlcmnHI1]+)\.\s+(\d+(?:[\s,;–-]+\d+)*)/g, (m, r, vv) => `${roman(r)}:${vv.replace(/(\d+) (\d+)/, '$1-$2').replace(/;\s*/g, ', ')}`);
  t = t.replace(/;\s*([ivxlcHI1]+)\.\s+(\d)/g, (m, r, d) => `; ${roman(r)}:${d}`).replace(/\.$/, '');
  const ranges = parseReference(t, { scheme: 'vulgate', douayNames: true });
  return { text: t, ranges };
}

// ---------------------------------------------------------------- sections
const marks = [];
lines.forEach((x, i) => { const m = x.t && x.t.match(MARK); if (m) marks.push({ i, kind: m[1][0] + m[1].slice(1).toLowerCase(), ref: m[2] }); });
const isDayStart = (p) => /^[A-Z]{2,}[,;]? [a-z]/.test(p) && !/^(I|A|O)\b/.test(p);
const sections = [];
for (let k = 0; k < marks.length; k++) {
  const m = marks[k];
  const end = k + 1 < marks.length ? marks[k + 1].i : Math.min(lines.length, m.i + 400);
  let paras = paragraphs(lines.slice(m.i + 1, end));
  // stop where the next day's introduction begins (and drop that day's blackletter title just before it)
  const title = (p, i) => p.length < 70 && (DATE_LINE.test(p) || (/\btbe\b|Sunfca|^[jJ]?f+ ?east\b|\bot\b|Wee[fk]|Mee[fk]/.test(p) && i + 1 < paras.length));
  const cut = paras.findIndex((p, i) => i > 0 && (isDayStart(p) || title(p, i)));
  if (cut > 0) {
    paras = paras.slice(0, cut);
    const last = paras[paras.length - 1];
    if (last && (last.length < 60 || /\*|\bjf\b/.test(last))) paras.pop();
    // the next day's collect ("Prayer." + text) sits just before its introduction
  }
  // drop the blackletter titles the OCR garbles ("Second Sunfca^ of SLent")
  paras = paras.filter((p) => !(p.length < 90 && (/[\^*]|\bjf\b|Sunfca|SLent|tbe\b/.test(p) || junk(p) > 0.4)));
  const ref = reference(m.ref);
  // Where the reading begins: Goffine's instruction starts at his first question or heading ("Explanation.").
  // But the reading itself is often cut into paragraphs (a page break, a verse ending in a question: "Why seek
  // you to kill / Me?"), and some weekdays give the reading with no instruction at all. So when the first
  // paragraph is recognisably the Scripture of the reference (matched against the Douay-Rheims), the reading
  // runs on to the first paragraph that is not; only where the reference cannot be matched (a misprinted
  // chapter) are the markers relied on alone.
  const reading = readingTest(ref.ranges);
  const MARKER = /^(Explanation|Meditation|Instruction|Note|NOTE|Aspiration|Petition|Practice|Remark|Brief Lessons?)[.—:-]|^Prayer\b|^Salutation\b|^(ON|OF) [A-Z]{3,}/;
  const asked = (p) => /\?["”]?$/.test(p) || /^["“]?(How|Why|What|Who|Whom|Which|When|Where|Wherein|Whence|Wherefore|Is|Are|Was|Were|Do|Does|Did|Can|Could|May|Must|Should|Will|Would|Has|Have|Had)\b[^.!]{0,250}\?/.test(p);
  let q;
  if (paras.length && reading.score(paras[0]) >= 0.3) {
    // a short paragraph (an OCR speck, a stray line) neither continues nor ends the reading; a
    // heading always ends it, and so does a question the reading does not go on after (Goffine's, though it
    // quote the reading: "How can we present our bodies a living sacrifice …?")
    const goesOn = (i) => i + 1 < paras.length && reading.score(paras[i + 1]) >= 0.4;
    q = paras.findIndex((p, i) => i > 0 && (MARKER.test(p) || (asked(p) && !goesOn(i) && (p.length < 300 || reading.question(p))) || (contentWords(p).length >= 6 && reading.score(p) < 0.4)));
  } else {
    q = paras.findIndex((p, i) => i > 0 && (asked(p) || MARKER.test(p)));
    if (q < 0 && paras.length > 1) q = 1;
  }
  const text = q < 0 ? paras : paras.slice(0, q);
  const instruction = q < 0 ? [] : paras.slice(q);
  // nothing but the day's collect is not an instruction
  const substance = instruction.filter((p, i) => !/^Prayer[.:]?$/.test(p) && !(i > 0 && /^Prayer[.:]?$/.test(instruction[i - 1]) && instruction.length <= 2));
  if (!ref.ranges.length || substance.join(' ').length < 160) continue;
  const day = dayOf(m.i).replace(/\s+/g, " ");
  sections.push({ id: sections.length + 1, day: titleCase(day), kind: m.kind, ref: ref.text, ranges: ref.ranges, text: text.map(clean).filter(Boolean).join('\n\n'), instruction: instruction.map(clean).filter(Boolean).join('\n\n') });
}
/** how much of a paragraph is the text of the reading: the share of its runs of three content words found in
 *  the Douay-Rheims of the chapters the reading is taken from */
function readingTest(ranges) {
  const grams = new Set();
  for (const r of ranges) {
    let chs = null;
    try { chs = JSON.parse(fs.readFileSync(path.join(DATA, 'bibles', 'dra', `${r.book}.json`), 'utf8')).chapters; } catch { continue; }
    const c1 = fromCanonical('vulgate', r.book, r.start[0], Math.max(1, r.start[1]))[0], c2 = fromCanonical('vulgate', r.book, r.end[0], Math.max(1, Math.min(r.end[1], 999)))[0];
    for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) for (const v of Object.values(chs[c] || {})) {
      const ws = contentWords(v);
      for (let i = 0; i + 3 <= ws.length; i++) grams.add(`${ws[i]} ${ws[i + 1]} ${ws[i + 2]}`);
    }
  }
  return {
    score(p) {
      const ws = contentWords(p);
      let n = 0, t = 0;
      for (let i = 0; i + 3 <= ws.length; i++, t++) if (grams.has(`${ws[i]} ${ws[i + 1]} ${ws[i + 2]}`)) n++;
      return t ? n / t : 0;
    },
    // Goffine's questions quote the reading ("Why did the leper say, Lord, if Thou wilt …?") but are his own;
    // a question the reading itself asks ("Why seek you to kill Me?") is not one of them
    question(p) {
      const m = p.match(/^["“]?(How|Why|What|Who|Whom|Which|When|Where|Wherein|Whence|Wherefore|Is|Are|Was|Were|Do|Does|Did|Can|Could|May|Must|Should|Will|Would|Has|Have|Had|In what|For what|By what|To what|Of what)\b[^.!?]{0,250}\?/);
      return !!m && this.score(m[0]) < 0.6;
    },
  };
}
/** share of words the book hardly uses elsewhere (OCR garbage) */
function junk(p) {
  const ws = p.toLowerCase().match(/[a-z]+/g) || [];
  return ws.length ? ws.filter((w) => (vocab.get(w) || 0) < 3).length / ws.length : 1;
}
function titleCase(s) {
  for (const [re, to] of DAY_FIX) s = s.replace(re, to);
  return s.toLowerCase().replace(/(^|[\s("-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Of|The|And|In|On|After|To|For|At|Or|A)\b/g, (w, _x, i) => (i ? w.toLowerCase() : w));
}
// the drop capital misread at the head of a paragraph ("TN the Introit")
for (const sec of sections) for (const k of Object.keys(sec)) if (typeof sec[k] === 'string') sec[k] = sec[k].replace(/^(["“]?)TN\b/gm, '$1IN').replace(/^(["“]?)T{2,}H(Y|AT)\b/gm, '$1WH$2');
writeJSON(path.join(DATA, 'goffine', 'sections.json'), { source: `Goffine's Devout Instructions on the Epistles and Gospels (New York: Benziger Brothers, 1896), public domain; https://archive.org/details/${ID}`, sections }, { pretty: false });
const failed = marks.length - sections.length;
console.log(`${marks.length} Epistle/Gospel headings, ${sections.length} sections kept (${failed} without a parsable reference or instruction)`);
if (process.env.DEBUG) {
  for (const m of marks) {
    const r = reference(m.ref);
    if (!r.ranges.length) { console.log('REF ', m.ref, '→', r.text); continue; }
    if (!sections.some((s) => s.ref === r.text && s.kind === m.kind)) {
      const end = marks[marks.indexOf(m) + 1]?.i ?? m.i + 50;
      const ps = paragraphs(lines.slice(m.i + 1, end));
      console.log('NOQ ', m.kind, r.text, '|', ps.length, 'paras |', ps.slice(1, 3).map((p) => p.slice(0, 90)).join(' // '));
    }
  }
}
