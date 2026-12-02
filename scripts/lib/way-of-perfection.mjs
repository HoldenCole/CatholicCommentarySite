// St. Teresa, The Way of Perfection, tr. the Benedictines of Stanbrook, ed. Benedict Zimmerman, O.C.D. (London:
// Thomas Baker, 1911; public domain), from the archive.org scan. Its footnotes give the Scripture Teresa quotes
// ("St. Luke xxi. 36: 'Vigilate itaque omni tempore.'"); each is attached to the paragraph on the same page whose
// words agree best with the verse.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseReference } from '../../src/lib/reference.js';
import { fromCanonical, toCanonical } from '../../src/lib/versification.js';
import { words } from './quote-match.mjs';

const ID = 'wayofperfection00tere_0';
const ROMAN = (r) => { const v = { i: 1, v: 5, x: 10, l: 50, c: 100 }; let n = 0; const s = r.toLowerCase(); for (let i = 0; i < s.length; i++) { const a = v[s[i]], b = v[s[i + 1]] || 0; n += a < b ? -a : a; } return n; };
const BOOKS = { Matt: 'Matthew', Mark: 'Mark', Luke: 'Luke', John: 'John', Psalm: 'Psalm', Ps: 'Psalm', Cant: 'Song of Songs', Isa: 'Isaiah', Rom: 'Romans', Cor: 'Corinthians', Gal: 'Galatians', Eph: 'Ephesians', Phil: 'Philippians', Heb: 'Hebrews', Apoc: 'Revelation', Gen: 'Genesis', Exod: 'Exodus', Prov: 'Proverbs', Ecclus: 'Sirach', Wisd: 'Wisdom', Job: 'Job', Jer: 'Jeremiah', Lam: 'Lamentations', Tob: 'Tobit', Acts: 'Acts', Jas: 'James', Pet: 'Peter', Thess: 'Thessalonians', Tim: 'Timothy', Kings: 'Kings', Eccles: 'Ecclesiastes' };
const REF = /(?:St\.?\s*)?([1-4I]{0,3}\s*)?(Matt|Mark|Luke|John|Psalm|Ps|Cant|Isa|Rom|Cor|Gal|Eph|Phil|Heb|Apoc|Gen|Exod|Prov|Ecclus|Wisd|Job|Jer|Lam|Tob|Acts|Jas|Pet|Thess|Tim|Kings|Eccles)[a-z]*\.?\s+(?:ch\.\s*)?([ivxlcIVXLC]+)\.?\s*([\dil]{1,3})\b/g;

// the Latin of the Vulgate, to check each footnote's reference against the Latin it quotes
let VUL = {};
let ROOT = '.';
const latinWords = (t) => (t || '').toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w.length > 3);
const vulVerse = (book, c, v) => { VUL[book] ||= JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'bibles', 'vul', `${book}.json`))).chapters; return VUL[book][c]?.[v] || ''; };
/** Does the quoted Latin agree with the verse? If the scan misread the chapter, find the chapter where it does. */
function checkLatin(r, latin) {
  const lw = new Set(latinWords(latin));
  if (lw.size < 2) return r;
  const [dc, dv] = fromCanonical('vulgate', r.book, r.start[0], r.start[1]);
  const hit = (c, v) => latinWords(vulVerse(r.book, c, v)).filter((w) => lw.has(w)).length;
  if (hit(dc, dv) >= 2) return r;
  const chs = Object.keys(VUL[r.book] || {}).map(Number);
  let best = null, bs = 2;
  for (const c of chs) for (const v of [dv, dv - 1, dv + 1]) { const s = hit(c, v); if (s > bs) { bs = s; best = [c, v]; } }
  if (!best) return null;
  const [cc, cv] = best;
  return { book: r.book, start: canon(r.book, cc, cv), end: canon(r.book, cc, cv) };
}
const canon = (b, c, v) => toCanonical('vulgate', b, c, v);

function refsIn(line) {
  const out = [];
  const latin = (line.match(/[“"]([^”"]+)[”"]?/) || [])[1] || '';
  for (const m of line.matchAll(REF)) {
    const book = BOOKS[m[2]];
    if (!book) continue;
    const n = (m[1] || '').replace(/I/g, '1').trim();
    const ch = ROMAN(m[3]);
    const v = +m[4].replace(/[il]/g, '1');
    if (!ch || !v) continue;
    // the Psalms and the books of Kings as the Vulgate numbers them
    const name = book === 'Kings' ? `${n ? +n : 1} Kings` : `${n && /Cor|Pet|Thess|Tim/.test(m[2]) ? `${+n} ` : ''}${book}`;
    let rs = [];
    try { rs = parseReference(`${name} ${ch}:${v}`, { scheme: 'vulgate', douayNames: true }); } catch {}
    for (const r of rs) { const ok = checkLatin(r, latin); if (ok) out.push(ok); }
  }
  return out;
}

const norm = (l) => l.replace(/\s+/g, ' ').trim();
const isNote = (l) => /^[\^®’'*"“\d]{1,3}\s/.test(norm(l)) && /(ch\.|St\.|Psalm|Cant|Life|Rel\.|Found|Castle|Concept|Excl|[ivxl]+\.\s*\d|“)/.test(l);
const isJunk = (l) => { const t = norm(l); return !t || /^\d{1,3}$/.test(t) || /^[A-Z .,'’]{3,40}$/.test(t) && !/[a-z]/.test(t) && t.length < 45; };

export function wayOfPerfection(cacheDir, root) {
  ROOT = root;
  const f = path.join(cacheDir, `${ID}.txt`);
  if (!fs.existsSync(f)) execFileSync('curl', ['-sL', '--retry', '4', '-o', f, `https://archive.org/download/${ID}/${ID}_djvu.txt`]);
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  const heads = lines.map((l, i) => [i, norm(l).match(/^CHAPTER\s+([IVXLC]+)\.?\^?$/)]).filter(([, m]) => m);
  // the chapters begin after the contents: the second "CHAPTER I."
  const firstI = heads.filter(([, m]) => m[1] === 'I')[1]?.[0] ?? heads[0][0];
  const chs = heads.filter(([i]) => i >= firstI);
  const out = [];
  const bible = {};
  const verseWords = (r) => { const [dc, dv] = fromCanonical('vulgate', r.book, r.start[0], r.start[1]); bible[r.book] ||= JSON.parse(fs.readFileSync(path.join(root, 'data', 'bibles', 'dra', `${r.book}.json`))).chapters; return new Set(words(bible[r.book][dc]?.[dv] || '')); };
  for (let k = 0; k < chs.length; k++) {
    const [start, m] = chs[k];
    const end = chs[k + 1]?.[0] ?? lines.length;
    const block = lines.slice(start + 1, end);
    const paras = []; // { text, page }
    let cur = null, page = 0, notes = [];
    const flushNotes = () => {
      // footnotes at the foot of a page: give each reference to the best-matching paragraph of that page
      for (const r of notes) {
        const cands = paras.filter((p) => p.page === page);
        if (!cands.length) continue;
        const vw = verseWords(r);
        let best = cands[cands.length - 1], bs = 0;
        for (const p of cands) { const pw = words(p.text); const s = pw.filter((w) => vw.has(w)).length; if (s > bs) { bs = s; best = p; } }
        best.refs.push(r);
      }
      notes = [];
    };
    for (const raw of block) {
      const t = norm(raw);
      if (isNote(raw)) { notes.push(...refsIn(t)); continue; }
      if (/^\d{1,3}$/.test(t)) { flushNotes(); page++; continue; } // a page number: the page ends
      if (isJunk(raw)) continue;
      if (notes.length && /^[“"(]?[A-Z]?[a-z]/.test(t) && refsIn(t).length === 0 && /[“”"]/.test(t) && t.length < 80) continue; // the Latin of a footnote
      const numbered = t.match(/^(\d{1,2})\.\s+(.*)$/);
      if (numbered) { cur = { n: +numbered[1], text: numbered[2], page, refs: [] }; paras.push(cur); continue; }
      if (cur) cur.text = /[a-z]-$/.test(cur.text) ? cur.text.slice(0, -1) + t : `${cur.text} ${t}`;
    }
    flushNotes();
    for (const p of paras) {
      if (!p.refs.length || p.text.length < 160) continue;
      const seen = new Set();
      const refs = p.refs.filter((r) => { const key = `${r.book}${r.start}`; if (seen.has(key)) return false; seen.add(key); return true; }).map((r) => [r.book, r.start, r.end]);
      const text = p.text.replace(/\s*\[?CHAP\.?\s*[IVXLC]+\.?\]?\s*[I\d][I\dO]{1,2}\b|\s*[I\d][I\dO]{1,2}\s+THE WAY OF PERFECTION\.?\s*\[?CHAP\.?\s*[IVXLC]+\.?\]?|\s*THE WAY OF PERFECTION\.?\s*\[?CHAP\.?\s*[IVXLC]+\.?\]?|\s*\[?CHAP\.\s*[IVXLC]+\.?\]/g, ' ').replace(/[\^®’*]+(?=\s|$)/g, '').replace(/\s[\^®]\s/g, ' ').replace(/\s+/g, ' ').trim();
      out.push({ a: 'teresa-of-avila', work: 'The Way of Perfection', tr: 'tr. the Benedictines of Stanbrook, ed. Benedict Zimmerman (London: Thomas Baker, 1911)', section: `Chapter ${m[1]}, ${p.n}`, url: `https://archive.org/details/${ID}`, text, refs });
    }
  }
  return out;
}
