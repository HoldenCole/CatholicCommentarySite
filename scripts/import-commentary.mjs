// Import patristic / saints' commentary from the HistoricalChristianFaith
// commentaries-database into per-chapter JSON files keyed by canonical verse.
//
// Output (generated, not committed – it is ~hundreds of MB):
//   dist/data/commentary/<BOOK>/<chapter>.json
//   data/authors.json           (committed: curated author list + counts)
//
//   node scripts/import-commentary.mjs [--no-fetch]
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parse as parseToml } from 'smol-toml';
import { BOOKS } from '../src/lib/books.js';
import { classifyAuthor, refineAuthor, regionOf, orderOf, MYSTICS, EXTRA_AUTHORS, DR_COMMENTATORS, COPYRIGHTED, reassign, PONTIFICATE, isModernTranslation } from '../config/authors.mjs';
import { ensureS73, s73, gToCanonical } from './lib/s73.mjs';
import { ROOT, CACHE, DATA, SOURCES, readJSON, writeJSON } from './lib/util.mjs';

const SRC = SOURCES.commentary.hcf;
const REPO_DIR = path.join(CACHE, 'hcf');
const OUT = path.join(ROOT, 'dist', 'data', 'commentary');

// 1. fetch / update upstream
if (!process.argv.includes('--no-fetch')) {
  if (!fs.existsSync(path.join(REPO_DIR, '.git'))) {
    console.log('Cloning commentaries database (≈450 MB)…');
    execFileSync('git', ['clone', '--depth', '1', '--branch', SRC.ref, SRC.repo, REPO_DIR], { stdio: 'inherit' });
  } else {
    console.log('Updating commentaries database…');
    // a shallow copy cannot always fast-forward (the upstream history may be rewritten): take the latest snapshot
    execFileSync('git', ['-C', REPO_DIR, 'fetch', '--depth', '1', 'origin', SRC.ref], { stdio: 'inherit' });
    execFileSync('git', ['-C', REPO_DIR, 'reset', '--hard', 'FETCH_HEAD'], { stdio: 'inherit' });
  }
}
const upstreamSha = execFileSync('git', ['-C', REPO_DIR, 'rev-parse', 'HEAD']).toString().trim();

// 2. book name map (HCF uses KJV/English names & numbering == our canonical scheme)
const HCF_BOOK = Object.fromEntries(BOOKS.map((b) => [b.hcf, b.id]));
HCF_BOOK['Prayer of Azariah'] = 'DAN'; // Song of the Three Children -> Daniel 3 (synthetic verses 1001+)

// "Romans 8_3", "Romans 8_3-6", "1 Kings 19_10-20_3"
const FILE_RE = /^(.+) (\d+)_(\d+)(?:-(\d+)(?:_(\d+))?)?\.toml$/;
function parseFileName(name) {
  const m = name.match(FILE_RE);
  if (!m) return null;
  let book = HCF_BOOK[m[1]];
  if (!book) return null;
  let c1 = +m[2], v1 = +m[3], c2 = c1, v2 = v1;
  if (m[5]) { c2 = +m[4]; v2 = +m[5]; } else if (m[4]) { v2 = +m[4]; }
  if (m[1] === 'Prayer of Azariah') { // Prayer of Azariah v = canonical DAN 3:(1000+v)
    v1 += 1000; v2 += 1000; c1 = c2 = 3;
  }
  return { book, start: [c1, v1], end: [c2, v2] };
}

function kindOf(title = '') {
  const t = title.toLowerCase();
  if (/homil|sermon|tractate|oration|discourse|collation|catechetical lecture|catechesis|instruction|lecture/.test(t)) return 'homily';
  if (/^(letter|epistle)\b|\bletters?\b|\bepistle \d|\bepistles\b(?! of| to)/.test(t) && !/commentary|exposition/.test(t)) return 'letter';
  if (/commentar|exposition|catena|gloss|on the gospel|on the psalms?|explanation|notes on|questions on|harmony/.test(t)) return 'commentary';
  return 'writing';
}

// character references left in upstream texts ("&#8213;", "&mdash;", Windows-1252 "&#156;" for œ)
const decodeRefs = (q) => q
  .replace(/&#(\d+);/g, (m, n) => (n >= 128 && n <= 159 ? (CP1252[n - 128] || m) : String.fromCodePoint(+n)))
  .replace(/&(mdash|ndash|hellip|rsquo|lsquo|rdquo|ldquo|nbsp);/g, (_, e) => ({ mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', nbsp: ' ' })[e]);
const CP1252 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008DŽ\u008F\u0090‘’“”•–—˜™š›œ\u009Džÿ';

// 3. walk upstream folders
const authors = {};
// every writer met, kept even when none of their passages could be published, so a public-domain
// Matins homily or quotation by them (below) still has its writer
const known = {};
const chapters = new Map(); // "BOOK/ch" -> entries[]
let files = 0, entries = 0, skipped = 0, modern = 0, unverifiedLeft = 0;
const UNVERIFIED = new Set(fs.existsSync(path.join(DATA, 'hcf-unverified.json')) ? readJSON(path.join(DATA, 'hcf-unverified.json')).keys : []);

const slug = (s) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// files the database put under the wrong passage: the same words copied from a homily on a parallel Gospel
// (Gregory's Homily 20 is on Luke 3, filed there too)
const MISFILED = new Set(['Gregory the Dialogist/Mark 1_3.toml', 'Gregory the Dialogist/Mark 1_4.toml']);
for (const folder of fs.readdirSync(REPO_DIR).sort()) {
  const dir = path.join(REPO_DIR, folder);
  if (folder.startsWith('.') || !fs.statSync(dir).isDirectory()) continue;
  const metaFile = path.join(dir, 'metadata.toml');
  const meta = fs.existsSync(metaFile) ? parseToml(fs.readFileSync(metaFile, 'utf8')) : {};
  if (COPYRIGHTED.includes(folder)) continue; // config/authors.mjs
  const id = slug(folder);
  const author = { id, ...refineAuthor(classifyAuthor(folder, meta)), count: 0 };

  for (const f of fs.readdirSync(dir)) {
    if (f === 'metadata.toml' || !f.endsWith('.toml') || MISFILED.has(`${folder}/${f}`)) continue;
    const ref = parseFileName(f);
    if (!ref) { skipped++; continue; }
    let doc;
    try { doc = parseToml(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { skipped++; continue; }
    files++;
    for (const c of doc.commentary || []) {
      const quote = (c.quote || '').trim();
      if (!quote) continue;
      // modern (copyrighted) translations are not published: config/authors.mjs
      if (isModernTranslation(c.source_title, c.source_url)) { modern++; continue; }
      // and passages not found in their public-domain source (scripts/verify-sources.mjs)
      if (UNVERIFIED.has(crypto.createHash('sha1').update(quote).digest('hex').slice(0, 12))) { unverifiedLeft++; continue; }
      // the Catena's source note at the head of a passage ("(18 Moral. c. 20. super Job 27:21.) By the term…"):
      // the source is given with the passage, so the note is left off
      const q = /catena/i.test(c.source_title || '') ? quote.replace(/^\((?:[^()]|\([^()]*\)){1,80}\)\s*(?=[A-Z“"‘'])/, '') : quote;
      const e = { a: id, s: ref.start, e: ref.end, k: kindOf(c.source_title), q };
      if (c.source_title) e.t = c.source_title.trim();
      if (c.source_url) e.u = c.source_url.replace(/%25/g, '%').replace(/%2F/gi, '/'); // the database encodes its links twice
      for (let ch = ref.start[0]; ch <= ref.end[0]; ch++) {
        const key = `${ref.book}/${ch}`;
        if (!chapters.has(key)) chapters.set(key, []);
        chapters.get(key).push(e);
      }
      author.count++;
      entries++;
    }
  }
  known[id] = author;
  if (author.count) authors[id] = author;
}

// 3b. Matins homilies from the Roman Breviary (scripts/import-breviary.mjs), filed under their Gospel
const BREV = path.join(DATA, 'breviary');
let brev = 0;
if (fs.existsSync(path.join(BREV, 'index.json'))) {
  for (const a of EXTRA_AUTHORS) authors[a.id] ||= { ...refineAuthor(a), kind: 'person', count: 0 };
  for (const h of readJSON(path.join(BREV, 'index.json')).homilies) {
    if (h.author && !authors[h.author] && known[h.author]) authors[h.author] = known[h.author];
    if (!h.author || !authors[h.author] || !h.ranges.length) continue;
    const full = readJSON(path.join(BREV, `${h.id}.json`));
    const r = h.ranges[0];
    const e = { a: h.author, s: r.start, e: r.end, k: 'homily', q: full.text, t: `${h.work ? `${h.work} — ` : ''}read at Matins in the Roman Breviary`, b: 1 };
    for (let ch = r.start[0]; ch <= Math.min(r.end[0], r.start[0] + 3); ch++) {
      const key = `${r.book}/${ch}`;
      if (!chapters.has(key)) chapters.set(key, []);
      chapters.get(key).push(e);
    }
    authors[h.author].count++;
    entries++;
    brev++;
  }
}

// 3c. Haydock's commentary, Challoner's notes, and saints' own words linked to verses (Seventy-Three)
ensureS73({ fetch: !process.argv.includes('--no-fetch') });
let drNotes = 0, quotes = 0;
{
  for (const a of DR_COMMENTATORS) authors[a.id] = { ...refineAuthor(a), count: 0 };
  const add = (e, book, sc, ec) => {
    for (let ch = sc; ch <= Math.min(ec, sc + 3); ch++) {
      const key = `${book}/${ch}`;
      if (!chapters.has(key)) chapters.set(key, []);
      chapters.get(key).push(e);
    }
    authors[e.a].count++;
    entries++;
  };
  const dir = path.join(ensureS73({ fetch: false }), 'data', 'fathers');
  for (const f of fs.readdirSync(dir)) {
    if (f.startsWith('_')) continue;
    for (const [g, list] of Object.entries(readJSON(path.join(dir, f)).v)) {
      for (const [src, , text, cite, , end] of list) {
        if (src !== 'haydock' && src !== 'challoner') continue;
        const a = gToCanonical(+g);
        const z = end ? gToCanonical(end) : a;
        if (!a || !z || z.book !== a.book) continue;
        const e = { a: src, s: [a.c, a.v], e: z.c * 10000 + z.v >= a.c * 10000 + a.v ? [z.c, z.v] : [a.c, a.v], k: 'commentary', q: text, t: src === 'haydock' ? "Haydock's Catholic Bible Commentary (1859)" : "Challoner's notes to the Douay-Rheims" };
        add(e, a.book, a.c, e.e[0]);
        drNotes++;
      }
    }
  }
  // saints' own words (public-domain translations only – the AI-assisted translations are left out)
  const saintsData = s73('saints.json');
  const saintById = Object.fromEntries([...saintsData.saints, ...saintsData.extra].map((x) => [x.id, x]));
  const ourBySlug = new Map(Object.values(authors).map((x) => [x.id, x.id]));
  for (const q of s73('quotes.json').q) {
    if (q.xl || q.g < 0) continue;
    const at = gToCanonical(q.g);
    const saint = saintById[q.s];
    if (!at || !saint) continue;
    const id = authorForSaint(saint, ourBySlug);
    if (!authors[id]) authors[id] = { ...refineAuthor(saintAuthor(saint, id)), count: 0 };
    add({ a: id, s: [at.c, at.v], e: [at.c, at.v], k: 'writing', q: q.t, t: [q.w, q.l].filter(Boolean).join(', ') + (q.tr ? ` (tr. ${q.tr}${q.y ? `, ${q.y}` : ''})` : '') }, at.book, at.c, at.c);
    quotes++;
  }
}

// 3c'. Goffine's Devout Instructions on the Epistles and Gospels (scripts/import-goffine.mjs)
let goffine = 0;
{
  const file = path.join(DATA, 'goffine', 'sections.json');
  if (fs.existsSync(file) && authors.goffine) {
    for (const x of readJSON(file).sections) {
      for (const r of x.ranges) {
        const e = { a: 'goffine', s: r.start, e: r.end, k: 'commentary', q: x.instruction, t: `Devout Instructions: ${x.day} (${x.kind})`, u: `https://archive.org/details/goffinesdevoutin00goffuoft` };
        for (let ch = r.start[0]; ch <= Math.min(r.end[0], r.start[0] + 3); ch++) {
          const key = `${r.book}/${ch}`;
          if (!chapters.has(key)) chapters.set(key, []);
          chapters.get(key).push(e);
        }
        authors.goffine.count++;
        entries++;
        goffine++;
        break; // one entry per section, on its first range
      }
    }
  }
}

// 3c''. The mystics in their own words (scripts/import-mystics.mjs)
let mystics = 0;
{
  // the mystics (CCEL), and Bellarmine on the Psalms (scripts/import-bellarmine.mjs), in the same form
  for (const file of [path.join(DATA, 'mystics', 'citations.json'), path.join(DATA, 'bellarmine', 'psalms.json')]) {
    if (!fs.existsSync(file)) continue;
    for (const c of readJSON(file).citations) {
      if (!authors[c.a] && known[c.a]) authors[c.a] = known[c.a];
      if (!authors[c.a]) continue;
      const [book, start, end] = c.refs[0];
      // Bellarmine's is a commentary, verse by verse; the rest are writings that cite the verse
      const e = { a: c.a, s: start, e: end, k: /bellarmine/.test(file) ? 'commentary' : 'writing', q: c.text, t: `${c.work}${c.section ? `, ${c.section}` : ''}`, u: c.url };
      // one entry per passage, filed under each verse it cites
      for (const [b, s0, e0] of c.refs) {
        const ent = b === book && s0 === start ? e : { ...e, s: s0, e: e0 };
        for (let ch = s0[0]; ch <= Math.min(e0[0], s0[0] + 3); ch++) {
          const key = `${b}/${ch}`;
          if (!chapters.has(key)) chapters.set(key, []);
          chapters.get(key).push(ent);
        }
      }
      authors[c.a].count++;
      entries++;
      mystics++;
    }
  }
}

// 3c'''. The Imitation of Christ: each chapter under the verses it uses (scripts/import-imitation.mjs)
let imitation = 0;
{
  const file = path.join(DATA, 'imitation', 'imitation.json');
  if (fs.existsSync(file) && authors['thomas-a-kempis']) {
    for (const b of readJSON(file).books) for (const c of b.chapters) {
      if (!c.refs.length) continue;
      const base = { a: 'thomas-a-kempis', k: 'writing', q: c.paras.join('\n\n'), t: `The Imitation of Christ, Book ${b.n}, Chapter ${c.n}: ${c.title}`, u: `#/imitation/${b.n}/${c.n}` };
      for (const [bk, s0, e0] of c.refs) {
        const e = { ...base, s: s0, e: e0 };
        const key = `${bk}/${s0[0]}`;
        if (!chapters.has(key)) chapters.set(key, []);
        chapters.get(key).push(e);
      }
      authors['thomas-a-kempis'].count++;
      entries++;
      imitation++;
    }
  }
}

// 3d. Papal teaching: Scripture citations in encyclicals and apostolic exhortations (scripts/import-papal.mjs)
let papal = 0;
{
  const file = path.join(DATA, 'papal', 'citations.json');
  if (fs.existsSync(file)) {
    const data = readJSON(file);
    // the popes' own words are © Libreria Editrice Vaticana: each citation shows a one-sentence summary
    // written for Glossa (m: 1) and links to the paragraph on vatican.va (scripts/import-papal.mjs)
    const sumFile = path.join(DATA, 'papal', 'summaries.json');
    const SUM = fs.existsSync(sumFile) ? readJSON(sumFile) : {};
    for (const p of data.popes) authors[p.id] = { ...(PONTIFICATE[p.id] || {}), id: p.id, name: p.name, folder: p.name.replace(/^(Ven\. )?Pope (St\. )?/, 'Pope '), year: p.year, era: 'Popes', wiki: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.name.replace(/^(Ven\. )?Pope (St\. )?/, 'Pope_').replace(/ /g, '_'))}`, tradition: 'catholic', roles: p.roles, kind: 'person', count: 0 };
    for (const c of data.citations) {
      for (const r of c.ranges) {
        const e = { a: c.pope, s: r.start, e: r.end[1] === 999 ? [r.end[0], 199] : r.end, k: 'papal', m: 1, q: SUM[c.key] || '', t: `${c.doc} (${c.kind}${c.year ? `, ${c.year}` : ''})${c.section ? `, §${c.section}` : ''}`, u: c.url };
        for (let ch = r.start[0]; ch <= Math.min(r.end[0], r.start[0] + 3); ch++) {
          const key = `${r.book}/${ch}`;
          if (!chapters.has(key)) chapters.set(key, []);
          chapters.get(key).push(e);
        }
        authors[c.pope].count++;
        entries++;
        papal++;
      }
    }
    for (const p of data.popes) if (!authors[p.id].count) delete authors[p.id];
  }
}

// 3e. St. Thomas Aquinas, Summa Theologica: every article citing the verse (scripts/import-summa.mjs).
//     A verse cited in an objection comes with St. Thomas's reply to that objection, and vice versa.
let summa = 0;
{
  const file = path.join(DATA, 'summa', 'citations.json');
  const AQ = 'thomas-aquinas';
  if (fs.existsSync(file) && authors[AQ]) {
    const qcache = new Map();
    const question = (part, q) => {
      const k = `${part}/${q}`;
      if (!qcache.has(k)) qcache.set(k, readJSON(path.join(DATA, 'summa', part, `${q}.json`)));
      return qcache.get(k);
    };
    const LABEL = { sc: 'On the contrary', r: 'I answer that' };
    const seen = new Set();
    for (const [[book, start, end], part, qn, an, kind, pi] of readJSON(file).citations) {
      const Q = question(part, qn);
      const art = Q.articles.find((x) => x.a === an);
      if (!art) continue;
      const n = kind.slice(1);
      const pair = kind[0] === 'o' || kind[0] === 'a';
      const key = `${book}${start}${end}|${part}.${qn}.${an}|${pair ? 'p' + n : kind}`;
      if (seen.has(key)) continue;
      seen.add(key);
      let q;
      if (pair) {
        const obj = art.paras.find((p) => p.k === 'o' + n);
        const rep = art.paras.find((p) => p.k === 'a' + n);
        q = [obj?.t, rep?.t].filter(Boolean).join('\n\n') || art.paras[pi].t;
      } else q = art.paras[pi].t;
      const e = {
        a: AQ, s: start, e: end, k: 'summa', q,
        t: `Summa Theologica ${part}, q. ${qn}, a. ${an}: ${art.title}${pair ? ` (objection ${n} and reply)` : kind === 'sc' ? ` (${LABEL.sc})` : ''}`,
        u: `#/summa/${part}/${qn}?a=${an}`,
      };
      for (let ch = start[0]; ch <= Math.min(end[0], start[0] + 3); ch++) {
        const k = `${book}/${ch}`;
        if (!chapters.has(k)) chapters.set(k, []);
        chapters.get(k).push(e);
      }
      authors[AQ].count++;
      entries++;
      summa++;
    }
  }
}

// 3z. Writings the source itself marks as not the writer's own ("Epistle of Pseudo-Ignatius to the Tarsians",
// "Pseudo-Cyprian On the Glory of Martyrdom", "Dubious Hippolytus Fragments", "The Pseudo-Oecumenian Catena")
// go to the Pseudo- writer, so nothing spurious is shown under a saint's name.
let reattributed = 0;
{
  const moved = new Set();
  const touched = new Set();
  for (const list of chapters.values()) {
    for (const e of list) {
      if (moved.has(e) || e.a.startsWith('pseudo-') || !e.t || e.k === 'summa') continue;
      const base = authors[e.a];
      if (!base) continue;
      const m = e.t.match(/\bPseudo-([A-Z][a-z]+)/) || (/\b(Dubious|Spurious|Doubtful)\b/.test(e.t) ? [null, base.name.replace(/^(St\.|Pope|Bl\.)\s+/, '').split(/\s+/)[0]] : null);
      if (!m) continue;
      const who = m[1].replace(/^Oecumenian$/, 'Oecumenius');
      const pid = `pseudo-${slug(who)}`;
      if (!authors[pid]) {
        const name = `Pseudo-${who}`;
        authors[pid] = { ...refineAuthor({ ...base, id: pid, name, folder: name, roles: [], year: base.year, era: 'Pseudonymous Works' }), count: 0, note: `Writings once attributed to ${base.name}, now known to be by another author.` };
        delete authors[pid].saint; delete authors[pid].wiki;
      }
      base.count--; authors[pid].count++;
      touched.add(e.a);
      e.a = pid;
      moved.add(e);
      reattributed++;
    }
  }
  for (const id of touched) if (authors[id].count <= 0) delete authors[id];
}
console.log(`reattributed ${reattributed} passages the source marks as spurious or doubtful`);

// 4. write output
fs.rmSync(OUT, { recursive: true, force: true });
let bytes = 0;
const index = {};
// the same passage reached by more than one road (a Matins homily of a Common read on many feasts, a text
// gathered twice upstream): keep one, the fullest
let dups = 0;
const norm = (q) => q.toLowerCase().replace(/[^a-z]+/g, '').slice(0, 300);
// known misattributions upstream: a sermon of St. Maximus of Turin on the Nativity filed under Maximus the
// Confessor, its heading "MAXIMUS;" cut to "US;" (the Catena Aurea cites the same words as Turin's, Serm. Nativ. 4)
const fixAuthor = (e, book) => {
  if (e.q.includes('&')) e.q = decodeRefs(e.q);
  const to = reassign(e, book);
  if (to && authors[to]) { authors[e.a].count--; authors[to].count++; e.a = to; }
  if (e.a === 'maximus-the-confessor' && /^US;\s*/.test(e.q)) { e.a = 'maximus-of-turin'; e.q = e.q.replace(/^US;\s*/, ''); e.t ||= 'Sermon on the Nativity'; }
};
for (const [key, list] of chapters) {
  const best = new Map();
  for (const e of list) {
    fixAuthor(e, key.split('/')[0]);
    // the same writer's same words on the same verses, whatever the source calls the work (the Summa's articles
    // can share a sentence, so there the article counts)
    const k = `${e.a}|${e.s}|${e.e}|${e.k === 'summa' ? e.t : ''}|${norm(e.q)}`;
    const had = best.get(k);
    if (!had) best.set(k, e);
    else { dups++; if (e.q.length > had.q.length) best.set(k, e.b || !had.b ? e : { ...e, b: 1 }); }
  }
  chapters.set(key, [...best.values()]);
}
console.log(`dropped ${dups} duplicate entries`);
// writers left with nothing once their entries moved
for (const [id, a] of Object.entries(authors)) if (a.count <= 0) delete authors[id];
for (const [key, list] of chapters) {
  list.sort((x, y) => x.s[1] - y.s[1] || (authors[x.a].year ?? 9999) - (authors[y.a].year ?? 9999));
  const [book, ch] = key.split('/');
  const p = path.join(OUT, book, `${ch}.json`);
  writeJSON(p, { book, chapter: +ch, entries: list });
  bytes += fs.statSync(p).size;
  (index[book] ||= []).push(+ch);
}
for (const b of Object.values(index)) b.sort((x, y) => x - y);
writeJSON(path.join(OUT, 'index.json'), { upstream: SRC.repo, sha: upstreamSha, chapters: index });
// Region (East & West), and the saint's profile (data/saints/s) where Seventy-Three links one to this writer
{
  const SAINTS = path.join(DATA, 'saints', 's');
  const profile = {};
  if (fs.existsSync(SAINTS)) for (const f of fs.readdirSync(SAINTS)) {
    const s = readJSON(path.join(SAINTS, f));
    if (s.author && !profile[s.author]) profile[s.author] = s.id;
  }
  for (const a of Object.values(authors)) {
    const r = regionOf(a);
    if (r) a.region = r;
    if (profile[a.id]) a.saint = profile[a.id];
    const o = orderOf(a.folder);
    if (o) { a.order = o.order; if (o.founder) a.founder = true; }
    if (MYSTICS.includes(a.folder)) a.mystic = true;
  }
}
writeJSON(path.join(DATA, 'authors.json'), {
  upstream: SRC.repo,
  sha: upstreamSha,
  authors: Object.values(authors).sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999) || a.name.localeCompare(b.name)),
}, { pretty: true });

const byTradition = {};
for (const a of Object.values(authors)) byTradition[a.tradition] = (byTradition[a.tradition] || 0) + a.count;
console.log(`left out ${modern} passages in modern translations and ${unverifiedLeft} not found in their public-domain source`);
console.log(`files ${files}, entries ${entries} (${brev} Breviary homilies, ${drNotes} Haydock/Challoner notes, ${quotes} saints' quotations, ${papal} papal citations, ${summa} Summa articles, ${goffine} Goffine instructions, ${mystics} mystics' passages, ${imitation} Imitation chapters), skipped ${skipped}, chapter files ${chapters.size}, ${(bytes / 1e6).toFixed(1)} MB`);
console.log('entries by tradition', byTradition);

/** Map a Seventy-Three saint account to one of our author ids (or a new one). */
function authorForSaint(saint, ourIds) {
  const base = saint.id.replace(/^a:/, '').replace(/_(bishop|priest|pope|virgin|abbot|abbess|deacon|religious|martyr|martyrs|hermit|monk|nun|doctor|king|queen|layman|laywoman)$/, '').replace(/_/g, '-');
  const aliases = { 'basil-the-great': 'basil-of-caesarea', 'gregory-nazianzen': 'gregory-of-nazianzus', 'cyprian-of-carthage': 'cyprian', 'jerome-of-stridon': 'jerome', 'bede-the-venerable': 'bede', 'gregory-the-great': 'gregory-the-dialogist', 'leo-the-great': 'leo-the-great', 'clement-i': 'clement-of-rome', 'irenaeus-of-lyon': 'irenaeus', 'john-of-damascus': 'john-damascene', 'peter-chrysologus': 'peter-chrysologus',
    justin: 'justin-martyr', adomnan: 'adamnan-of-iona', 'gregory-thaumaturgus': 'gregory-of-neocaesarea', methodius: 'methodius-of-olympus', 'leo-i-the-great': 'leo-the-great',
    'gregory-i-the-great': 'gregory-the-dialogist', 'bonaventure-of-bagnoregio': 'bonaventure', 'ambrose-of-milan': 'ambrose-of-milan', 'augustine-of-hippo': 'augustine-of-hippo' };
  const id = aliases[base] || base;
  return ourIds.has(id) ? id : id;
}

function saintAuthor(saint, id) {
  const year = +(String(saint.d || saint.y || '').match(/\d{3,4}/g) || []).pop() || null;
  const roles = [];
  if (saint.t === 'doctor') roles.push('doctor');
  if (saint.t === 'pope') roles.push('pope');
  if (saint.lv === 'Blessed') roles.push('blessed'); else if (saint.lv === 'Saint' || /^St\.? /.test(saint.n)) roles.push('saint');
  return { id, name: saint.n.replace(/^St /, 'St. '), folder: saint.n.replace(/^(St\.?|Bl\.?) /, ''), year, era: null, wiki: saint.w || null, tradition: 'catholic', roles, kind: 'person', count: 0 };
}
