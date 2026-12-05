// Thomas à Kempis, The Imitation of Christ: the English text, the Latin, and the Scripture in every chapter.
//
//   English: tr. Aloysius Croft and Harold Bolton (Milwaukee: Bruce, 1940), public domain, via CCEL (ThML).
//   Latin:   De Imitatione Christi, from The Latin Library.
// The book quotes and echoes Scripture constantly, mostly without saying so. Each Latin chapter is compared
// with the Clementine Vulgate: four-word phrases it shares with a verse (common phrases left aside) show
// where it uses Scripture. CCEL's own marked references are added.
//
// Output (committed): data/imitation/imitation.json
//   { books: [{ n, title, chapters: [{ n, title, paras: [english], latin: [latin], refs: [[book, [c,v], [c,v], phrase]] }] }] }
//   node scripts/import-imitation.mjs
import fs from 'node:fs';
import path from 'node:path';
import { toCanonical } from '../src/lib/versification.js';
import { parseReference } from '../src/lib/reference.js';
import { BOOKS, BOOK_BY_ID } from '../src/lib/books.js';
import { CACHE, DATA, fetchRetry, readJSON, writeJSON } from './lib/util.mjs';

const ccelFile = path.join(CACHE, 'ccel', 'k_kempis_imitation.xml');
const latDir = path.join(CACHE, 'kempis');
if (!fs.existsSync(ccelFile)) { fs.mkdirSync(path.dirname(ccelFile), { recursive: true }); fs.writeFileSync(ccelFile, await (await fetchRetry('https://ccel.org/ccel/k/kempis/imitation.xml')).text()); }
for (let i = 1; i <= 4; i++) {
  const f = path.join(latDir, `lat${i}.html`);
  if (!fs.existsSync(f)) { fs.mkdirSync(latDir, { recursive: true }); fs.writeFileSync(f, Buffer.from(await (await fetchRetry(`https://www.thelatinlibrary.com/kempis/kempis${i}.shtml`)).arrayBuffer())); }
}
const strip = (h) => h.replace(/<note\b[\s\S]*?<\/note>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16))).replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const OSIS = { Gen: 'GEN', Exod: 'EXO', Lev: 'LEV', Num: 'NUM', Deut: 'DEU', Josh: 'JOS', Judg: 'JDG', Ruth: 'RUT', '1Sam': '1SA', '2Sam': '2SA', '1Kgs': '1KI', '2Kgs': '2KI', '1Chr': '1CH', '2Chr': '2CH', Ezra: 'EZR', Neh: 'NEH', Tob: 'TOB', Jdt: 'JDT', Esth: 'EST', '1Macc': '1MA', '2Macc': '2MA', Job: 'JOB', Ps: 'PSA', Prov: 'PRO', Eccl: 'ECC', Song: 'SNG', Wis: 'WIS', Sir: 'SIR', Isa: 'ISA', Jer: 'JER', Lam: 'LAM', Bar: 'BAR', Ezek: 'EZK', Dan: 'DAN', Hos: 'HOS', Joel: 'JOL', Amos: 'AMO', Obad: 'OBA', Jonah: 'JON', Mic: 'MIC', Nah: 'NAM', Hab: 'HAB', Zeph: 'ZEP', Hag: 'HAG', Zech: 'ZEC', Mal: 'MAL', Matt: 'MAT', Mark: 'MRK', Luke: 'LUK', John: 'JHN', Acts: 'ACT', Rom: 'ROM', '1Cor': '1CO', '2Cor': '2CO', Gal: 'GAL', Eph: 'EPH', Phil: 'PHP', Col: 'COL', '1Thess': '1TH', '2Thess': '2TH', '1Tim': '1TI', '2Tim': '2TI', Titus: 'TIT', Phlm: 'PHM', Heb: 'HEB', Jas: 'JAS', '1Pet': '1PE', '2Pet': '2PE', '1John': '1JN', '2John': '2JN', '3John': '3JN', Jude: 'JUD', Rev: 'REV' };

// ---------------------------------------------------------------- English (CCEL)
const xml = fs.readFileSync(ccelFile, 'utf8');
const books = [];
for (const b of xml.matchAll(/<div1 type="Book"[^>]*\bn="(\w+)"[^>]*\btitle="([^"]*)"[^>]*>([\s\S]*?)(?=<div1 |<\/ThML\.body>)/g)) {
  const book = { n: books.length + 1, title: strip(b[2]), chapters: [] };
  for (const c of b[3].matchAll(/<div2 type="Chapter"[^>]*>([\s\S]*?)(?=<div2 |$)/g)) {
    const head = c[0].slice(0, c[0].indexOf('>') + 1);
    const n = +(head.match(/\bn="(\d+)"/)?.[1] || book.chapters.length + 1);
    const title = strip(head.match(/\btitle="([^"]*)"/)?.[1] || '');
    const paras = [...c[1].matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => strip(m[1])).filter((p) => p && p !== title);
    const refs = [];
    for (const r of c[1].matchAll(/<scripRef\b[^>]*\bparsed="([^"]+)"/g)) {
      for (const part of r[1].split(';')) {
        const [, bk, c1, v1] = part.split('|');
        const id = OSIS[bk];
        if (!id || !+c1) continue;
        const rr = parseReference(`${BOOK_BY_ID[id].name} ${c1}${+v1 ? `:${v1}` : ''}`, { scheme: id === 'PSA' ? 'vulgate' : 'english' })[0];
        if (rr) refs.push([rr.book, rr.start, rr.end, '']);
      }
    }
    book.chapters.push({ n, title, paras, latin: [], refs });
  }
  books.push(book);
}

// ---------------------------------------------------------------- Latin (The Latin Library)
for (let i = 1; i <= 4; i++) {
  const html = fs.readFileSync(path.join(latDir, `lat${i}.html`), 'latin1');
  const text = html.replace(/<br\s*\/?>|<\/p>|<p[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&aelig;/g, 'æ').replace(/&oelig;/g, 'œ').replace(/&[a-z]+;/g, ' ');
  // chapters headed "Cap. 24." (once, in Book III, "Chap. 24.": missing it ran De evitatione curiosae inquisitionis
  // into chapter 23 and set every later Latin chapter against the English one before it); matched by number
  const parts = text.split(/\n\s*C(?:h)?ap\.\s*([IVXLC]+|\d+)\.?/).slice(1);
  const ROM = { I: 1, V: 5, X: 10, L: 50, C: 100 };
  const num = (r) => (/^\d+$/.test(r) ? +r : [...r].reduce((n, ch, k) => n + (ROM[ch] < (ROM[r[k + 1]] || 0) ? -ROM[ch] : ROM[ch]), 0));
  for (let k = 0; k < parts.length; k += 2) {
    const ch = books[i - 1]?.chapters.find((c) => c.n === num(parts[k])) || books[i - 1]?.chapters[k / 2];
    if (!ch) continue;
    if (ch.latin.length) throw new Error(`Imitation: two Latin chapters for ${i}.${ch.n}`);
    const body = parts[k + 1].split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
    ch.latinTitle = body.shift();
    // paragraphs are numbered "1. … 2. …"; lines between belong to the paragraph before
    const paras = [];
    for (const l of body) {
      if (/^The Latin Library|^Thomas à Kempis|^Christian Latin/i.test(l)) continue;
      if (/^\d+\.\s/.test(l) || !paras.length) paras.push(l.replace(/^(\d+\.)(?=[A-Z])/, '$1 ')); else paras[paras.length - 1] += ` ${l}`;
    }
    ch.latin = paras;
  }
}
// The Latin Library's typing slips in the chapter titles ("sui ipsius abnegatine", "homo defolatus", "in solo Deo et
// figenda"): a word the four books never use again that is a word they do use with a letter dropped
// ("abnegati(o)ne", "consolati(o)ne") or with the long s read as f ("de(f)olatus"), is that word. (Other near
// misses are Latin's own endings: "silentii" / "silentio", "poenis" / "ponis".)
{
  const freq = new Map();
  for (const b of books) for (const c of b.chapters) for (const w of [c.latinTitle || '', ...c.latin].join(' ').toLowerCase().match(/[a-zæœ]+/g) || []) freq.set(w, (freq.get(w) || 0) + 1);
  const near = (a, b) => {
    if (a.length === b.length) return [...a].every((ch, i) => ch === b[i] || (ch === 'f' && b[i] === 's'));
    if (b.length !== a.length + 1 || a.length < 8) return false;
    for (let i = 1; i < a.length; i++) if (b.slice(0, i) + b.slice(i + 1) === a) return true; // (not an ending: "mirabili" / "mirabilia")
    return false;
  };
  const words = [...freq].filter(([w]) => w.length >= 5);
  const PHRASE_FIX = [[/\bDeo et figenda\b/, 'Deo est figenda'], [/\bde interna conversationes\b/, 'de interna conversatione']];
  for (const b of books) for (const c of b.chapters) {
    if (!c.latinTitle) continue;
    c.latinTitle = c.latinTitle.replace(/[a-zæœ]{6,}/gi, (w) => {
      if ((freq.get(w.toLowerCase()) || 0) > 1) return w;
      const best = words.filter(([x]) => near(w.toLowerCase(), x)).sort((x, y) => y[1] - x[1])[0];
      return best ? (w[0] === w[0].toUpperCase() ? best[0][0].toUpperCase() + best[0].slice(1) : best[0]) : w;
    });
    for (const [re, to] of PHRASE_FIX) c.latinTitle = c.latinTitle.replace(re, to);
  }
}

// ---------------------------------------------------------------- Scripture in the Latin
const norm = (s) => s.toLowerCase().replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/j/g, 'i').replace(/v/g, 'u').replace(/[áàâ]/g, 'a').replace(/[éèëê]/g, 'e').replace(/[íì]/g, 'i').replace(/[óò]/g, 'o').replace(/[úù]/g, 'u').replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
const shingles = (ws, n = 4) => { const out = []; for (let i = 0; i + n <= ws.length; i++) out.push(ws.slice(i, i + n).join(' ')); return out; };
const index = new Map(); // 4-gram -> Set(verse key)
const verseText = new Map();
for (const b of BOOKS) {
  const f = path.join(DATA, 'bibles', 'vul', `${b.id}.json`);
  if (!fs.existsSync(f)) continue;
  for (const [c, vs] of Object.entries(readJSON(f).chapters)) {
    for (const [v, t] of Object.entries(vs)) {
      const key = `${b.id}|${c}|${v}`;
      verseText.set(key, t);
      for (const s of new Set(shingles(norm(t)))) { if (!index.has(s)) index.set(s, new Set()); index.get(s).add(key); }
    }
  }
}
// three-word phrases found in very few verses: two of them in one verse also show a use of Scripture
const index3 = new Map();
for (const [k, t] of verseText) for (const s of new Set(shingles(norm(t), 3))) { if (!index3.has(s)) index3.set(s, new Set()); index3.get(s).add(k); }
const STOPW = new Set('et in non est ad qui quod cum de a ab ut sed si me te se tu ego nos uos eius eorum enim autem quia sicut per ex sum es sunt erit esse mihi tibi sibi deus domine dominus dei domini'.split(' '));
let found = 0;
for (const book of books) {
  for (const ch of book.chapters) {
    const ws = norm(ch.latin.join(' '));
    const hits = new Map(); // verse -> [shingles]
    for (const s of new Set(shingles(ws))) {
      const vs = index.get(s);
      if (!vs || vs.size > 6) continue; // a phrase found in many verses proves nothing
      for (const k of vs) { if (!hits.has(k)) hits.set(k, []); hits.get(k).push(s); }
    }
    for (const s of new Set(shingles(ws, 3))) {
      const vs = index3.get(s);
      if (!vs || vs.size > 2 || s.split(' ').filter((w) => !STOPW.has(w)).length < 2) continue;
      for (const k of vs) { if (!hits.has(k)) hits.set(k, []); hits.get(k).push(s); }
    }
    for (const [k, list] of hits) {
      // two overlapping 4-grams (a five-word run) or more, or one rare phrase that is the verse itself
      const rare = list.some((s) => (index.get(s) || index3.get(s)).size <= 2);
      const distinct = new Set(list.flatMap((s) => s.split(' '))).size;
      const four = list.filter((s) => s.split(' ').length === 4).length;
      if (!(four >= 2 || (list.length >= 2 && distinct >= 5)) && !(rare && norm(verseText.get(k)).length <= 6)) continue;
      const [bk, c, v] = k.split('|');
      const [cc, cv] = toCanonical('vulgate', bk, +c, +v);
      if (ch.refs.some((r) => r[0] === bk && r[1][0] === cc && r[1][1] === cv)) continue;
      const phrase = list.sort((a, b) => b.length - a.length)[0];
      ch.refs.push([bk, [cc, cv], [cc, cv], phrase]);
      found++;
    }
    ch.refs.sort((x, y) => BOOKS.findIndex((b) => b.id === x[0]) - BOOKS.findIndex((b) => b.id === y[0]) || x[1][0] - y[1][0] || x[1][1] - y[1][1]);
  }
}
writeJSON(path.join(DATA, 'imitation', 'imitation.json'), {
  source: 'Thomas à Kempis, The Imitation of Christ, tr. Aloysius Croft and Harold Bolton (Milwaukee: Bruce, 1940), public domain, via CCEL; Latin from The Latin Library',
  books,
}, { pretty: false });
const chapters = books.reduce((n, b) => n + b.chapters.length, 0);
const withLatin = books.reduce((n, b) => n + b.chapters.filter((c) => c.latin.length).length, 0);
console.log(`${books.length} books, ${chapters} chapters (${withLatin} with Latin), ${found} Scripture uses found in the Latin, ${books.reduce((n, b) => n + b.chapters.reduce((m, c) => m + c.refs.length, 0), 0)} in all`);
