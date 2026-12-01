// Import patristic / saints' commentary from the HistoricalChristianFaith
// commentaries-database into per-chapter JSON files keyed by canonical verse.
//
// Output (generated, not committed – it is ~hundreds of MB):
//   dist/data/commentary/<BOOK>/<chapter>.json
//   data/authors.json           (committed: curated author list + counts)
//
//   node scripts/import-commentary.mjs [--no-fetch]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parse as parseToml } from 'smol-toml';
import { BOOKS } from '../src/lib/books.js';
import { classifyAuthor, EXTRA_AUTHORS } from '../config/authors.mjs';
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
    execFileSync('git', ['-C', REPO_DIR, 'pull', '--ff-only', '--depth', '1'], { stdio: 'inherit' });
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

// 3. walk upstream folders
const authors = {};
const chapters = new Map(); // "BOOK/ch" -> entries[]
let files = 0, entries = 0, skipped = 0;

const slug = (s) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

for (const folder of fs.readdirSync(REPO_DIR).sort()) {
  const dir = path.join(REPO_DIR, folder);
  if (folder.startsWith('.') || !fs.statSync(dir).isDirectory()) continue;
  const metaFile = path.join(dir, 'metadata.toml');
  const meta = fs.existsSync(metaFile) ? parseToml(fs.readFileSync(metaFile, 'utf8')) : {};
  const id = slug(folder);
  const author = { id, ...classifyAuthor(folder, meta), count: 0 };

  for (const f of fs.readdirSync(dir)) {
    if (f === 'metadata.toml' || !f.endsWith('.toml')) continue;
    const ref = parseFileName(f);
    if (!ref) { skipped++; continue; }
    let doc;
    try { doc = parseToml(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { skipped++; continue; }
    files++;
    for (const c of doc.commentary || []) {
      const quote = (c.quote || '').trim();
      if (!quote) continue;
      const e = { a: id, s: ref.start, e: ref.end, k: kindOf(c.source_title), q: quote };
      if (c.source_title) e.t = c.source_title.trim();
      if (c.source_url) e.u = c.source_url;
      for (let ch = ref.start[0]; ch <= ref.end[0]; ch++) {
        const key = `${ref.book}/${ch}`;
        if (!chapters.has(key)) chapters.set(key, []);
        chapters.get(key).push(e);
      }
      author.count++;
      entries++;
    }
  }
  if (author.count) authors[id] = author;
}

// 3b. Matins homilies from the Roman Breviary (scripts/import-breviary.mjs), filed under their Gospel
const BREV = path.join(DATA, 'breviary');
let brev = 0;
if (fs.existsSync(path.join(BREV, 'index.json'))) {
  for (const a of EXTRA_AUTHORS) authors[a.id] ||= { ...a, count: 0 };
  for (const h of readJSON(path.join(BREV, 'index.json')).homilies) {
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

// 4. write output
fs.rmSync(OUT, { recursive: true, force: true });
let bytes = 0;
const index = {};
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
writeJSON(path.join(DATA, 'authors.json'), {
  upstream: SRC.repo,
  sha: upstreamSha,
  authors: Object.values(authors).sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999) || a.name.localeCompare(b.name)),
}, { pretty: true });

const byTradition = {};
for (const a of Object.values(authors)) byTradition[a.tradition] = (byTradition[a.tradition] || 0) + a.count;
console.log(`files ${files}, entries ${entries} (${brev} Breviary homilies), skipped ${skipped}, chapter files ${chapters.size}, ${(bytes / 1e6).toFixed(1)} MB`);
console.log('entries by tradition', byTradition);
