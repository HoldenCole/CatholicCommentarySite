// Tell Latin words from English ones, and split a line printed in two columns (Latin | English, or
// the other way about) into its two halves. Word frequencies come from the Vulgate and the
// Douay-Rheims; unknown words lean on their endings.
import fs from 'node:fs';
import path from 'node:path';
import { DATA } from './util.mjs';

const norm = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/j/g, 'i').replace(/v/g, 'u');
function counts(tr) {
  const m = new Map();
  let n = 0;
  const dir = path.join(DATA, 'bibles', tr);
  for (const f of fs.readdirSync(dir).filter((x) => /^[0-9A-Z]{3}\.json$/.test(x))) {
    const b = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const ch of Object.values(b.chapters || {})) for (const t of Object.values(ch)) for (const w of String(t).match(/\p{L}+/gu) || []) { const k = norm(w); m.set(k, (m.get(k) || 0) + 1); n++; }
  }
  return { m, n };
}
let LA, EN;
const LATIN_END = /(orum|arum|ibus|amus|emus|imus|atis|etis|itis|ntur|mini|tur|unt|ent|ant|ae|um|us|is|em|am|os|as|ui|que)$/;
/** > 0 for an English word, < 0 for a Latin one, about 0 when it could be either */
export function lang(word) {
  if (!LA) { LA = counts('vul'); EN = counts('dra'); }
  const w = norm(word.replace(/[^\p{L}]/gu, ''));
  if (!w) return 0;
  const l = LA.m.get(w) || 0, e = EN.m.get(w) || 0;
  if (l + e >= 3) return Math.max(-3, Math.min(3, Math.log(((e + 0.5) / EN.n) / ((l + 0.5) / LA.n))));
  if (w.length < 3) return 0;
  if (/(ing|tion|ness|ed|ly|ful|th|ward|ght|est|eth)$/.test(w)) return 1;
  if (LATIN_END.test(w)) return -1;
  return 0.2;
}

/** The best cut of a line's words into two runs of opposite languages: { k, latinFirst, score } */
export function split(words) {
  const s = words.map(lang);
  const total = s.reduce((a, b) => a + b, 0);
  let best = { k: 0, latinFirst: true, score: -Infinity };
  let left = 0;
  for (let k = 1; k < words.length; k++) {
    left += s[k - 1];
    const right = total - left;
    // Latin then English: the left sum negative, the right positive
    const a = -left + right, b = left - right;
    if (a > best.score) best = { k, latinFirst: true, score: a, la: -left, en: right };
    if (b > best.score) best = { k, latinFirst: false, score: b, la: -right, en: left };
  }
  return best;
}

/** Where to cut a two-column line when the order is known: a word broken by a hyphen inside the line
 * ends the first column; otherwise the cut that best separates the languages (it may fall at either
 * end when one column has run out). Returns the index of the first word of the second column. */
export function cutAs(words, latinFirst) {
  const mid = words.findIndex((w, i) => i < words.length - 1 && /[a-z]-$/.test(w));
  if (mid >= 0) return mid + 1;
  const s = words.map(lang);
  const total = s.reduce((a, b) => a + b, 0);
  let best = 0, bestScore = -Infinity, left = 0;
  for (let k = 0; k <= words.length; k++) {
    if (k) left += s[k - 1];
    const score = latinFirst ? -left + (total - left) : left - (total - left);
    if (score > bestScore) { bestScore = score; best = k; }
  }
  return best;
}

/** Lines printed in two columns, Latin beside English, reduced to the English column. A line counts
 * when it splits cleanly into a Latin run and an English run and a neighbouring line does too; the
 * column order is taken per page (it alternates between left and right pages). Leftover lines of
 * Latin alone next to such a block are dropped. `isBreak(line)` marks page breaks (running heads,
 * page numbers); blank lines are kept. */
export function englishColumns(lines, isBreak) {
  const info = lines.map((l) => {
    if (!l || isBreak(l)) return null;
    const w = l.split(' ');
    const s = w.length >= 3 ? split(w) : null;
    const s1 = w.length >= 2 ? split(w) : null;
    return { w, s: s ?? s1, col: !!s && s.la >= 2.5 && s.en >= 2.5, weak: !!s1 && s1.la >= 0.9 && s1.en >= 1.5, net: w.reduce((a, x) => a + lang(x), 0) };
  });
  const content = info.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
  const block = new Set();
  content.forEach((i, j) => {
    if (!info[i].col) return;
    const near = [content[j - 1], content[j + 1], content[j - 2], content[j + 2]].filter((k) => k !== undefined && Math.abs(k - i) <= 6);
    if (near.some((k) => info[k].col)) block.add(i);
  });
  // weaker splits beside a block ("tur. wait on thee shall be con-")
  content.forEach((i, j) => {
    if (block.has(i) || !info[i].weak) return;
    if ([content[j - 1], content[j + 1]].some((k) => k !== undefined && block.has(k) && Math.abs(k - i) <= 6)) block.add(i);
  });
  if (!block.size) return lines;
  // the order on each page
  const order = new Map();
  let seg = [];
  const close = () => { const b = seg.filter((i) => block.has(i) && info[i].col); const lf = b.filter((i) => info[i].s.latinFirst).length * 2 >= b.length; for (const i of seg) order.set(i, lf); seg = []; };
  lines.forEach((l, i) => { if (l && isBreak(l)) close(); else seg.push(i); });
  close();
  const near = (i) => [...block].some((k) => Math.abs(k - i) <= 3);
  const pos = new Map(content.map((i, j) => [i, j]));
  const inBlock = (j) => content[j] !== undefined && block.has(content[j]);
  return lines.map((l, i) => {
    const x = info[i];
    if (!x) {
      // a blank line inside a block (the OCR sometimes leaves one after every printed line)
      // (a block line within three lines on either side: the blank lines inside a two-column passage are not
      // paragraph breaks, and a paragraph cut there loses its English half to the short-fragment filter)
      if (!l && [...block].some((k) => k < i && i - k <= 3) && [...block].some((k) => k > i && k - i <= 3)) return null;
      return l;
    }
    const lf = order.get(i);
    if (block.has(i)) { const k = cutAs(x.w, lf); return (lf ? x.w.slice(k) : x.w.slice(0, k)).join(' ') || null; }
    // the end of the Latin column ("mus. Per Dominum."), unless the line holds English too
    if (near(i) && x.net < -2 && !(x.s && x.s.en >= 1.5)) return null;
    const j = pos.get(i);
    if (inBlock(j - 1) || inBlock(j + 1)) {
      // a line beside a block whose Latin half is too short to score: cut it if what goes is Latin
      const k = cutAs(x.w, lf);
      const gone = lf ? x.w.slice(0, k) : x.w.slice(k);
      if (gone.length && gone.length < x.w.length && gone.reduce((a, w) => a + lang(w), 0) < -0.5) return (lf ? x.w.slice(k) : x.w.slice(0, k)).join(' ');
    }
    return l;
  }).filter((l) => l !== null);
}

/** How often the Douay-Rheims uses a word (a dictionary for rejoining words the OCR split) */
export function englishCount(word) {
  if (!LA) { LA = counts('vul'); EN = counts('dra'); }
  return EN.m.get(norm(word)) || 0;
}
