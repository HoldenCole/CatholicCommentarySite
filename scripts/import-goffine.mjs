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

const ID = 'goffinesdevoutin00goffuoft';
const file = path.join(CACHE, 'goffine', 'goffine.txt');
if (!fs.existsSync(file)) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, await (await fetchRetry(`https://archive.org/download/${ID}/${ID}_djvu.txt`)).text());
}
const raw = fs.readFileSync(file, 'utf8').split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim());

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
  sections.push({ id: sections.length + 1, day: titleCase(day), kind: m.kind, ref: ref.text, ranges: ref.ranges, text: text.join('\n\n'), instruction: instruction.join('\n\n') });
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
