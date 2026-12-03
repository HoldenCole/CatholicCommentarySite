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

// ---------------------------------------------------------------- cleaning
const HEAD = /^(\d{1,4} )?([A-Z][A-Z0-9 ,.'’"“”&()-]{6,}?)\.?( \d{1,4})?$/; // "22 FIRST SUNDAY OF ADVENT." / "FIRST SUNDAY OF ADVENT. 21"
const DAY_FIX = [[/\bIK\b/g, 'IN'], [/EASTBE/g, 'EASTER'], [/AFTEK/g, 'AFTER'], [/THIKTEENTH/g, 'THIRTEENTH'], [/SAIKTS/g, 'SAINTS'], [/VIRGIK/g, 'VIRGIN'], [/\bMART\b/g, 'MARY'], [/ 01 /g, ' OF '], [/[,"“”]+$/, '']];
const MARK = /^(EPISTLE|GOSPEL|LESSON|PROPHECY)[.,]\s+(.+)$/;
const isHead = (l) => HEAD.test(l) && (/^\d/.test(l) || /\d$/.test(l)) && !MARK.test(l);
const vocab = new Map();
for (const l of raw) for (const w of l.toLowerCase().match(/[a-z]+/g) || []) vocab.set(w, (vocab.get(w) || 0) + 1);

// running heads seen with a page number; the same heading without one is a head too
const norm = (l) => l.replace(/^\d+ /, '').replace(/ \d+$/, '').replace(/[.,]$/, '').trim();
const knownHeads = new Set(raw.filter(isHead).map(norm));
const isAnyHead = (l) => isHead(l) || (knownHeads.has(norm(l)) && !MARK.test(l));
// lines with the day each belongs to (from the running heads)
const lines = [];
let lastHead = null;
for (const l of raw) {
  if (/^\d{1,4}$/.test(l)) continue;
  if (isAnyHead(l)) { lastHead = l.replace(/^\d+ /, '').replace(/ \d+$/, '').replace(/\.$/, '').trim(); lines.push({ head: lastHead }); continue; }
  lines.push({ t: l });
}
// next running head after each line (a section's page heading names its day)
let next = null;
for (let i = lines.length - 1; i >= 0; i--) { if (lines[i].head) next = lines[i].head; lines[i].nextHead = next; }

/** paragraphs from a run of lines: blank lines separate; running heads are transparent */
function paragraphs(run) {
  const out = [];
  let cur = [];
  const flush = () => { if (cur.length) out.push(cur); cur = []; };
  for (const x of run) {
    if (x.head) continue;
    if (!x.t) { flush(); continue; }
    // a question line stands alone
    if (/\s(f|\?)$/.test(x.t) && x.t.length < 110 && /^["“]?[A-Z]/.test(x.t)) { flush(); out.push([x.t.replace(/\s+f$/, '?').replace(/\s+\?$/, '?')]); continue; }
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
  for (const p of joined) {
    const prev = merged[merged.length - 1];
    if (prev && !/[.!?:;"'”’)]$/.test(prev) && /^[a-z]/.test(p)) merged[merged.length - 1] = `${prev} ${p}`;
    else merged.push(p);
  }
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
  let t = s.toLowerCase().replace(/^in$|^m$|^hi$/, 'iii').replace(/h/g, 'ii').replace(/1/g, 'l').replace(/n/g, 'ii').replace(/[^ivxlc]/g, '');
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
  const cut = paras.findIndex((p, i) => i > 0 && isDayStart(p));
  if (cut > 0) {
    paras = paras.slice(0, cut);
    const last = paras[paras.length - 1];
    if (last && (last.length < 60 || /\*|\bjf\b/.test(last))) paras.pop();
    // the next day's collect ("Prayer." + text) sits just before its introduction
  }
  // drop the blackletter titles the OCR garbles ("Second Sunfca^ of SLent")
  paras = paras.filter((p) => !(p.length < 90 && (/[\^*]|\bjf\b|Sunfca|SLent|tbe\b/.test(p) || junk(p) > 0.4)));
  let q = paras.findIndex((p, i) => i > 0 && (/\?$/.test(p) || /^(Explanation|Meditation|Instruction|Note|NOTE|Prayer|Aspiration|Petition|Practice)[.—:-]/.test(p)));
  if (q < 0 && paras.length > 1) q = 1;
  const text = q < 0 ? paras : paras.slice(0, q);
  const instruction = q < 0 ? [] : paras.slice(q);
  const ref = reference(m.ref);
  // nothing but the day's collect is not an instruction
  const substance = instruction.filter((p, i) => !/^Prayer[.:]?$/.test(p) && !(i > 0 && /^Prayer[.:]?$/.test(instruction[i - 1]) && instruction.length <= 2));
  if (!ref.ranges.length || substance.join(' ').length < 160) continue;
  const day = (lines[m.i].nextHead || '').replace(/\s+/g, ' ');
  sections.push({ id: sections.length + 1, day: titleCase(day), kind: m.kind, ref: ref.text, ranges: ref.ranges, text: text.map(clean).filter(Boolean).join('\n\n'), instruction: instruction.map(clean).filter(Boolean).join('\n\n') });
}
/** share of words the book hardly uses elsewhere (OCR garbage) */
function junk(p) {
  const ws = p.toLowerCase().match(/[a-z]+/g) || [];
  return ws.length ? ws.filter((w) => (vocab.get(w) || 0) < 3).length / ws.length : 1;
}
function titleCase(s) {
  for (const [re, to] of DAY_FIX) s = s.replace(re, to);
  return s.toLowerCase().replace(/(^|[\s(-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Of|The|And|In|On|After|To|For|At)\b/g, (w, _x, i) => (i ? w.toLowerCase() : w));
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
