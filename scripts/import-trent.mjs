// The Catechism of the Council of Trent, as set for each Sunday and holyday by Callan & McHugh, O.P.,
// "A Parochial Course of Doctrinal Instructions … based on the teachings of the Catechism of the Council of Trent
// and harmonized with the Gospels and Epistles of the Sundays and feasts" (New York: Wagner, 1921–22; public domain).
// Volumes I and III cover Advent to Eastertide (two cycles), IV the time after Pentecost. For each day we keep the
// subject, the text, the analysis (an outline for the instruction) and the passage of the Catechism; the sermons by
// other preachers that follow are left out.
// Output: data/trent/index.json  { source, days: [[id, key, day, subject, vol]] }  and data/trent/<id>.json
// Usage: node scripts/import-trent.mjs   (downloads the OCR text from archive.org into .cache/src)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { tKey } from '../src/lib/trent-keys.js';
import { parseReference } from '../src/lib/reference.js';

const ROMAN = (r) => { const v = { i: 1, v: 5, x: 10, l: 50, c: 100 }; let n = 0; const s = r.toLowerCase(); for (let i = 0; i < s.length; i++) { const a = v[s[i]], b = v[s[i + 1]] || 0; n += a < b ? -a : a; } return n; };
/** "—MATT. xvii. 4." → ranges (Douay names and Roman chapter numbers, as printed) */
function textRef(t) {
  const fixes = { MATRZ: 'MATT', PHILIP: 'PHIL' };
  const m = t.match(/[—-]\s*((?:[1-4]|I{1,3}V?)?\s*[A-Z][A-Za-z]+)[.,]?\s+([ivxlcIVXLC]+)[.,]?\s*([\dIil|][\d\s,\-–Iil|]*)/);
  if (!m) return [];
  let book = m[1].replace(/^III?\s*|^I\s+/, (x) => `${x.trim().length} `);
  book = book.replace(/[A-Za-z]+$/, (w) => fixes[w.toUpperCase()] || w);
  const vs = m[3].replace(/[Iil|]/g, '1').replace(/\s+/g, '').replace(/[,–-]+$/, '');
  try { return parseReference(`${book} ${ROMAN(m[2].replace(/L(?=I*$)/, 'I'))}:${vs}`, { scheme: 'vulgate', douayNames: true }); } catch { return []; }
}

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(ROOT, '.cache', 'src');
const OUT = path.join(ROOT, 'data', 'trent');
const VOLS = [
  { vol: 1, id: 'parochialcourseo01calliala', file: 'parochialcourseo01calliala_djvu.txt' },
  { vol: 3, id: 'parochialcourseo0003call', file: 'parochialcourseo0003call_djvu.txt' },
  { vol: 4, id: 'parochial-course-of-doctrinal-instructions-vol.-iv', file: 'Parochial Course of Doctrinal Instructions Vol. IV_djvu.txt' },
];

function text(v) {
  const f = path.join(CACHE, `trent-${v.vol}.txt`);
  if (!fs.existsSync(f)) {
    fs.mkdirSync(CACHE, { recursive: true });
    execFileSync('curl', ['-sL', '--retry', '4', '-o', f, `https://archive.org/download/${v.id}/${encodeURIComponent(v.file)}`]);
  }
  return fs.readFileSync(f, 'utf8');
}

const DAY_RE = /SUNDAY|ADVENT|CHRISTMAS|CIRCUMCISION|EPIPHANY|ASCENSION|PENTECOST|TRINITY|CORPUS|ASSUMPTION|ALL SAINTS|IMMACULATE|CONCEPTION|NATIVITY|PURIFICATION|ANNUNCIATION|PETER AND PAUL|SACRED HEART|FEAST/;
const norm = (l) => l.replace(/\s+/g, ' ').trim();
const upper = (l) => norm(l).toUpperCase().replace(/[^A-Z0-9 ,.'-]/g, '').replace(/\bOE\b|\bOP\b|\bOK\b/g, 'OF');
const isHead = (l) => { const t = norm(l); return t.length > 3 && t === t.toUpperCase() && /[A-Z]{3}/.test(t) && !/[a-z]/.test(t); };
// running heads: "2 PAROCHIAL COURSE OF INSTRUCTIONS", "THE SECOND COMING OF CHRIST 3"
const isRunning = (l) => { const t = norm(l); return /PAROCHIAL COURSE/i.test(t) || (/^[A-Z0-9 ,.;:'’"&—-]+$/.test(t) && /^\d+\s|\s\d+$/.test(t)); };

/** Lines → paragraphs: a short line that ends a sentence ends its paragraph; capital headings stand alone */
// footnotes at the foot of a page: "1 C. Trent, sess. 13, c. 3; Iren. lib. 4, c. 14; …", and their continuation lines
const isNote = (l) => { const t = norm(l); return /^[\d*†]{1,2}\s+\S/.test(t) && /\b(?:sess|lib|can|cap|hom|horn|serm|epist|ep|q|a|c|art|tr|ps|in|cf)\.\s*[\dIVXivx]|[ivxl]+\.\s*\d|\bibid\b|\b(?:Matt|Luke|John|Rom|Cor|Heb|Gen|Exod|Ps|Isa|Apoc|Eph|Gal|Col|Tim|Acts)\.\s/.test(t) && !/^\d+\.\s/.test(t); };
const isNoteTail = (l) => { const t = norm(l); return t.length < 90 && /;/.test(t) && /\b(?:sess|lib|c|q|hom|horn|serm|ep|cap|art)\.\s*\d/.test(t) && !/[a-z]{4,}\s[a-z]{4,}\s[a-z]{4,}\s[a-z]{4,}/.test(t); };
function paragraphs(lines) {
  const body = lines.filter((l, i) => !isRunning(l) && !isNote(l) && !(isNoteTail(l) && isNote(lines[i - 1] || '')));
  const lens = body.map((l) => norm(l).length).filter((n) => n > 30).sort((a, b) => a - b);
  const full = lens[Math.floor(lens.length * 0.6)] || 60;
  const out = [];
  let cur = '';
  const push = () => { if (cur.trim()) out.push(tidy(cur)); cur = ''; };
  for (const raw of body) {
    const l = norm(raw);
    if (!l) continue;
    if (isHead(l) && l.length < 70) {
      push();
      const h = tidyHead(l);
      if (!h) continue;
      // a heading wrapped onto a second line ("WATER CONSECRATED TO THE USE OF BAPTISM WHEN CHRIST" / "WAS BAPTIZED")
      const last = out[out.length - 1];
      if (last?.startsWith('## ') && (last.length >= 47 || /\b(OF|THE|AND|OR|TO|BY|FOR|WITH|IN|A|AN)$|-$/.test(last)) && !/[.:;?!]$/.test(last)) out[out.length - 1] = last.endsWith('-') ? last.slice(0, -1) + h : `${last} ${h}`;
      else out.push(`## ${h}`);
      continue;
    }
    cur = cur ? (/[a-z]-$/.test(cur) ? cur.slice(0, -1) + l : `${cur} ${l}`) : l;
    if (/[.?!:”"’)]$/.test(l) && l.length < full * 0.8) push();
  }
  push();
  return out.filter((p) => p.length > 1 && !footnote(p));
}

// ---------------------------------------------------------------- headings, subjects and the scan's debris
// The scan reads the footnote marks and the specks of the page as "®", "©", "°", "™", "¢", "*"; misreads page numbers
// ("PRIDE AND HUMILITY I9L", a running head); "i." and "l." for "1."; and turns the footnotes into lines of their own
// ("» Rom. ii. 10.", "*Gen. ix. 5.") or into gibberish ("pS ORE Fae te Gy ee Owe SE meee a?").
const WORDS = new Map();
const known = (w) => WORDS.get(w.toLowerCase()) || 0;
/** share of a passage's words the books hardly ever use */
const strange = (p) => { const ws = (p.match(/[A-Za-z]{2,}/g) || []); return ws.length ? ws.filter((w) => known(w) < 4).length / ws.length : 1; };
const CITATION = /\b(?:[1-4]\s?)?[A-Z][a-z]{1,7}\.?,?\s+[ivxlcIVXL]+[.,]\s*[\dIl]/;
/** a footnote, or the scan's gibberish, standing as a paragraph */
function footnote(p) {
  if (p.startsWith('## ') || p.length > 110) return false;
  if (/^[*†•«»=%]|^\d?[*%]|^\d[A-Z][a-z]/.test(p)) return true;
  if (CITATION.test(p) && (p.match(/\b[a-z]{4,}\b/g) || []).length < 5) return true;
  return p.length < 80 && strange(p) > 0.45;
}
function tidyHead(l) {
  let h = l.replace(/[°®©™¢*†|]+/g, ' ').replace(/\bTI"\s*/g, 'THE ').replace(/\s+/g, ' ').trim();
  // a running head: its page number, however misread ("GRACE 37%", "PRIDE AND HUMILITY 189:", "AMEN 523,")
  if (/\s(?=\S*\d)["'0-9SIlJGOoQTBZ?%]{1,4}[.,:;]?$/.test(h)) return '';
  h = h.replace(/^(\s*)[il]\.\s/, '$11. ').replace(/(\s)[il]\.\s/g, '$11. ').replace(/[\s"“”'’,;]+$/, '').replace(/\s+([,.;:!?])/g, '$1').trim();
  // the quotation marks: the scan loses the closing one at the end of the line ('WHY CALLED " OUR LORD')
  h = h.replace(/[“"]\s*‘/g, '"').replace(/’’(?:”(?=\s))?|[“”]/g, '"').replace(/"\.(?=[A-Z])/g, '" ');
  if ((h.match(/"/g) || []).length % 2) h += '"';
  h = h.replace(/"\s*([^"]*?)\s*"/g, '“$1”');
  // gibberish, or a Scripture reference read as a heading ("XXXVIL. 33, 34).")
  if (!/[A-Z]{3}/.test(h) || /\d.*\)|^[XVIL]+\.?\s*\d/.test(h) || strange(h) > 0.5 || !(h.match(/[A-Za-z]{4,}/g) || []).some((w) => known(w) >= 4)) return '';
  return h;
}
/** a day's subject without the scan's debris: "… Neighbor © Pesse", "The Sixth Commandment Tex E", "Sin . St", "Pride and Humility.,," */
function tidySubject(s) {
  return s.replace(/\s*[°®©™¢*†|].*$/, '').replace(/\s+(?:TEX[A-Z]*|TEXT)\b.*$/i, '').replace(/\s+\.\s+.*$/, '').replace(/[\s.,;:]+$/, '')
    .split(' ').filter((w, i, a) => !(i === a.length - 1 && a.length > 2 && w.length <= 3 && !known(w))).join(' ').trim();
}

function tidy(p) {
  let s = p.replace(/\s+/g, ' ')
    .replace(/(\w)- (\w)/g, (m, a, b) => (/[a-z]/.test(b) ? a + b : m)) // a word broken at the end of a line
    .replace(/([”"’.,;:!?])\s?[*†]+/g, '$1').replace(/\s[*†]+(?=\s|$)/g, '') // footnote marks
    .replace(/\??\d?[°®©™¢]+/g, '').replace(/(^|[.;:]\s)[il]\.\s(?=[“"A-Z(])/g, '$11. ') // the scanner's footnote marks; "i." for "1."
    .replace(/([”"’])\s?\d{1,2}(?=\s|$)/g, '$1').replace(/\.\s?\d{1,2}(?=\s[A-Z])/g, '.')
    .replace(/\s+([,.;:!?])/g, '$1').replace(/—\s+/g, '—').replace(/\s+—/g, '—');
  // straight quotes → curly, without the scanner's spaces inside them
  let open = true;
  s = s.replace(/\s*"\s*/g, (m) => { const r = open ? ' “' : '” '; open = !open; return r; }).replace(/^\s+|\s+$/g, '').replace(/\s+([,.;:!?])/g, '$1').replace(/“\s+/g, '“').replace(/\s+”/g, '”');
  return s.replace(/\s{2,}/g, ' ');
}

function parseVolume(v) {
  const lines = text(v).split('\n');
  // a day: its name in capitals, and "SUBJECT" a few lines below
  const SUBJ = /^S[UO][BE]?[JI][EC][CEG]{0,2}[TE]?$/;
  const starts = [];
  const heads = [];
  for (let i = 0; i < lines.length; i++) {
    const u = upper(lines[i]);
    if (!DAY_RE.test(u) || u.length > 70 || SUBJ.test(u.replace(/\s/g, '')) || !isHead(lines[i])) continue;
    const next = lines.slice(i + 1, i + 8).map((x) => upper(x).replace(/\s/g, ''));
    if (!next.some((x) => SUBJ.test(x) || x === 'TEXT')) continue;
    // a heading broken over two lines ("FOURTH SUNDAY AFTER" / "PENTECOST")
    let name = norm(lines[i]);
    let prev = '';
    for (let j = i - 1; j >= i - 3 && j >= 0; j--) { const t = norm(lines[j]); if (t) { prev = t; break; } }
    if (SUBJ.test(upper(prev).replace(/\s/g, ''))) continue; // a subject that happens to name a feast ("THE NATIVITY OF CHRIST")
    if (!/SUNDAY|FEAST|DAY\b|^EPIPHANY|^CHRISTMAS|^PENTECOST$|^ASCENSION/.test(upper(name)) || /^(PENTECOST|EPIPHANY|EASTER|ADVENT|LENT)$/.test(upper(name))) {
      if (isHead(prev) && /SUNDAY|FEAST|OF THE$|AFTER$/.test(upper(prev)) && !/DOCTRINAL|COURSE|INSTRUCTIONS/.test(upper(prev))) name = `${prev} ${name}`;
    }
    starts.push(i);
    heads.push(name);
  }
  // the volume's contents give each day's subject ("THIRD SUNDAY OF ADVENT: Christ the Son of God 47")
  const toc = new Map();
  for (const l of lines.slice(0, 1200)) {
    const m = norm(l).match(/^(.{6,60}?)\s*:\s*(.+?)[\s.\d]*$/);
    if (m && DAY_RE.test(upper(m[1]))) toc.set(tKey(fixDay(m[1])), m[2]);
  }
  const days = [];
  for (let k = 0; k < starts.length; k++) {
    const block = lines.slice(starts[k] + 1, starts[k + 1] ?? lines.length);
    const day = fixDay(heads[k]);
    const at = (re, from = 0) => { for (let i = from; i < block.length; i++) if (typeof re === 'function' ? re(norm(block[i])) : re.test(norm(block[i]))) return i; return -1; };
    const iSub = at((l) => SUBJ.test(l.toUpperCase().replace(/\s/g, '')));
    const iText = at(/^[TPF]EXT\.?$/i, Math.max(0, iSub + 1));
    const iAn = at(/^Analysis$/i, iText + 1);
    const iCat = at(/^Catechism\s+of\s+the\s+Council\s+of\s+Trent/i, iAn + 1);
    const iEnd = at(/^Sermons?\.?$|^SERMONS?$|^References$/i, iCat + 1);
    if (iCat < 0) continue;
    const key = tKey(day);
    // (where the scan has lost the word "SUBJECT" itself, "SWE", the subject is the line in capitals just before "TEXT")
    const subjLines = iSub >= 0 ? block.slice(iSub + 1, iText > 0 ? iText : iSub + 8).map(norm).filter(Boolean)
      : iText > 0 && iText < 10 ? block.slice(0, iText).map(norm).filter(Boolean).slice(-1).filter(isHead) : [];
    const subject = (iText > 0 ? subjLines : subjLines.filter((l, n) => isHead(l) && n < 3)).join(' ') || toc.get(key) || '';
    const textLines = iText > 0 && iAn > 0 ? block.slice(iText + 1, iAn) : [];
    const head = norm(block[iCat]);
    const cat = paragraphs(block.slice(iCat + 1, iEnd > 0 ? iEnd : block.length));
    const analysis = iAn > 0 ? paragraphs(block.slice(iAn + 1, iCat)) : [];
    const txt = tidy(textLines.map(norm).filter(Boolean).join(' '));
    days.push({ vol: v.vol, day: titleCase(day), key, subject: titleCase(tidySubject(subject)), text: txt, ref: textRef(txt), part: head.replace(/^Catechism\s+of\s+the\s+Council\s+of\s+Trent,?\s*/i, ''), analysis, catechism: cat });
  }
  return days;
}

/** OCR slips in the day names */
function fixDay(d) {
  return norm(d).replace(/^[^A-Za-z]+/, '').replace(/\s+[^\sA-Za-z]+$/, '').replace(/\s+[A-Z]$/, '')
    .replace(/QUIN[O0]?QUAGESIMA/i, 'Quinquagesima').replace(/SEXAGESIMA|SEXAGES1MA/i, 'Sexagesima').replace(/\bOE\b|\bOP\b|\boF\b/g, 'OF')
    .replace(/APYENT|APVENT|ApyENT|ApvENT|ADVBNT/gi, 'ADVENT').replace(/Pest\b|Begacien|Beaiencai|Soh tacts/gi, 'PENTECOST').replace(/\bRIGHTH\b|\bEIGIITH\b/gi, 'EIGHTH')
    .replace(/^.*(?:INSTRUCTIONS|COURSE)\s+/i, '');
}

const SMALL = new Set(['of', 'the', 'and', 'in', 'on', 'to', 'a', 'an', 'its', 'by', 'for', 'after', 'within', 'with']);
function titleCase(s) {
  return s.toLowerCase().replace(/[a-z][a-z'’]*/g, (w, i) => (i > 0 && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1)))
    .replace(/\bOf\b/g, 'of').replace(/^of\b/, 'Of').replace(/([:.]\s+)([a-z])/g, (m, a, c) => a + c.toUpperCase()).replace(/\s+/g, ' ').trim();
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const v of VOLS) for (const w of text(v).toLowerCase().match(/[a-z]+/g) || []) WORDS.set(w, (WORDS.get(w) || 0) + 1);
const all = VOLS.flatMap(parseVolume);
const index = [];
all.forEach((d, i) => {
  const id = i + 1;
  fs.writeFileSync(path.join(OUT, `${id}.json`), JSON.stringify({ id, ...d }));
  index.push([id, d.key, d.day, d.subject, d.vol, d.ref]);
});
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ source: 'Catechism of the Council of Trent, in C. J. Callan and J. A. McHugh, O.P., A Parochial Course of Doctrinal Instructions for All Sundays and Holydays of the Year (New York: Joseph F. Wagner, 1921–22), vols. I, III and IV; public domain. https://archive.org/details/parochialcourseo01calliala', days: index }));
const unkeyed = all.filter((d) => !d.key).map((d) => d.day);
console.log(`texts with a reference: ${all.filter((d) => d.ref.length).length}/${all.length}`);
console.log(`trent: ${all.length} days (${VOLS.map((v) => `vol. ${v.vol}: ${all.filter((d) => d.vol === v.vol).length}`).join(', ')}); ${new Set(all.map((d) => d.key).filter(Boolean)).size} distinct days; unmatched: ${unkeyed.join('; ') || 'none'}`);
