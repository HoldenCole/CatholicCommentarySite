// Assemble the static site into dist/ (ready for GitHub Pages or Cloudflare Pages).
//   dist/index.html, css/, js/, lib/      – the app (copied from src/)
//   dist/data/bibles/dra/                 – Douay-Rheims
//   dist/data/authors.json
//   dist/data/liturgy/{of,ef}/YYYY-MM.json – liturgy split by month (+ range.json)
//   dist/data/commentary/                 – produced by scripts/import-commentary.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, DATA, readJSON, writeJSON } from './lib/util.mjs';

const DIST = path.join(ROOT, 'dist');
const SRC = path.join(ROOT, 'src');

// clean everything except generated commentary
fs.mkdirSync(DIST, { recursive: true });
for (const f of fs.readdirSync(DIST)) {
  if (f === 'data') continue;
  fs.rmSync(path.join(DIST, f), { recursive: true, force: true });
}
fs.mkdirSync(path.join(DIST, 'data'), { recursive: true });
for (const f of fs.readdirSync(path.join(DIST, 'data'))) {
  if (!['commentary', 'search', 'spans', 'xref', 'story', 'words'].includes(f)) fs.rmSync(path.join(DIST, 'data', f), { recursive: true, force: true });
}

fs.cpSync(SRC, DIST, { recursive: true });
for (const t of ['dra', 'vul']) fs.cpSync(path.join(DATA, 'bibles', t), path.join(DIST, 'data', 'bibles', t), { recursive: true });
fs.copyFileSync(path.join(DATA, 'authors.json'), path.join(DIST, 'data', 'authors.json'));
fs.copyFileSync(path.join(DATA, 'catechism.json'), path.join(DIST, 'data', 'catechism.json'));
if (fs.existsSync(path.join(DATA, 'trent'))) fs.cpSync(path.join(DATA, 'trent'), path.join(DIST, 'data', 'trent'), { recursive: true });
if (fs.existsSync(path.join(DATA, 'saints'))) fs.cpSync(path.join(DATA, 'saints'), path.join(DIST, 'data', 'saints'), { recursive: true });
if (fs.existsSync(path.join(DATA, 'summa'))) fs.cpSync(path.join(DATA, 'summa'), path.join(DIST, 'data', 'summa'), { recursive: true, filter: (f) => !f.endsWith('citations.json') });
if (fs.existsSync(path.join(DATA, 'didache'))) fs.cpSync(path.join(DATA, 'didache'), path.join(DIST, 'data', 'didache'), { recursive: true });
if (fs.existsSync(path.join(DATA, 'breviary'))) fs.cpSync(path.join(DATA, 'breviary'), path.join(DIST, 'data', 'breviary'), { recursive: true });

const range = {};
for (const form of ['of', 'ef']) {
  const dir = path.join(DATA, 'liturgy', form);
  for (const f of fs.readdirSync(dir).filter((x) => /^\d{4}\.json$/.test(x)).sort()) {
    const y = readJSON(path.join(dir, f));
    const months = {};
    for (const [date, d] of Object.entries(y.days)) (months[date.slice(0, 7)] ||= {})[date] = d;
    for (const [ym, days] of Object.entries(months)) writeJSON(path.join(DIST, 'data', 'liturgy', form, `${ym}.json`), { form, days });
    const dates = Object.keys(y.days).sort();
    range[form] ||= { min: dates[0], max: dates[dates.length - 1] };
    range[form].min = dates[0] < range[form].min ? dates[0] : range[form].min;
    range[form].max = dates[dates.length - 1] > range[form].max ? dates[dates.length - 1] : range[form].max;
  }
}
writeJSON(path.join(DIST, 'data', 'liturgy', 'range.json'), range);
for (const f of ['ccc-sundays.json']) if (fs.existsSync(path.join(DATA, 'liturgy', f))) fs.copyFileSync(path.join(DATA, 'liturgy', f), path.join(DIST, 'data', 'liturgy', f));
// Goffine: an index of sections (day, kind, reference, ranges) and one file per section
if (fs.existsSync(path.join(DATA, 'goffine', 'sections.json'))) {
  const { source, sections } = readJSON(path.join(DATA, 'goffine', 'sections.json'));
  writeJSON(path.join(DIST, 'data', 'goffine', 'index.json'), { source, sections: sections.map(({ id, day, kind, ref, ranges }) => ({ id, day, kind, ref, ranges })) });
  for (const x of sections) writeJSON(path.join(DIST, 'data', 'goffine', `${x.id}.json`), x);
}
// Guéranger: an index of chapters and one file per chapter
if (fs.existsSync(path.join(DATA, 'gueranger', 'chapters.json'))) {
  const { source, chapters } = readJSON(path.join(DATA, 'gueranger', 'chapters.json'));
  writeJSON(path.join(DIST, 'data', 'gueranger', 'index.json'), { source, chapters: chapters.map((c) => [c.id, c.key, c.title, c.vol, c.volTitle]) });
  for (const c of chapters) writeJSON(path.join(DIST, 'data', 'gueranger', `${c.id}.json`), c);
}
// The Imitation of Christ: contents and one file per chapter
if (fs.existsSync(path.join(DATA, 'imitation', 'imitation.json'))) {
  const { source, books } = readJSON(path.join(DATA, 'imitation', 'imitation.json'));
  writeJSON(path.join(DIST, 'data', 'imitation', 'index.json'), { source, books: books.map((b) => ({ n: b.n, title: b.title, chapters: b.chapters.map((c) => [c.n, c.title, c.refs.length]) })) });
  // the Gospel passages each chapter echoes (scripts/build-imitation-gospel.mjs), and the reverse
  const gf = path.join(DATA, 'imitation', 'gospel.json');
  const G = fs.existsSync(gf) ? readJSON(gf) : { chapters: {}, gospels: {} };
  for (const b of books) for (const c of b.chapters) writeJSON(path.join(DIST, 'data', 'imitation', `${b.n}-${c.n}.json`), { book: b.n, bookTitle: b.title, ...c, gospel: G.chapters[`${b.n}-${c.n}`] || [] });
  writeJSON(path.join(DIST, 'data', 'imitation', 'gospels.json'), G.gospels);
}
fs.writeFileSync(path.join(DIST, '.nojekyll'), '');

let commit = 'local';
try { commit = execFileSync('git', ['-C', ROOT, 'rev-parse', '--short', 'HEAD']).toString().trim(); } catch { /* no git */ }
writeJSON(path.join(DIST, 'build.json'), { built: new Date().toISOString(), commit });

// Service worker: the app shell to store for offline use, versioned by build
{
  const shell = ['./'];
  const walk = (dir) => {
    for (const f of fs.readdirSync(path.join(SRC, dir))) {
      const rel = dir ? `${dir}/${f}` : f;
      if (fs.statSync(path.join(SRC, rel)).isDirectory()) walk(rel);
      else if (rel !== 'sw.js') shell.push(rel);
    }
  };
  walk('');
  const version = `${commit}-${Date.now().toString(36)}`;
  const sw = fs.readFileSync(path.join(SRC, 'sw.js'), 'utf8').replace('__VERSION__', version).replace('__SHELL__', JSON.stringify(shell));
  fs.writeFileSync(path.join(DIST, 'sw.js'), sw);
}

if (!fs.existsSync(path.join(DIST, 'data', 'commentary', 'index.json'))) {
  console.warn('⚠ dist/data/commentary is missing – run `npm run import:commentary` first.');
}
if (!fs.existsSync(path.join(DIST, 'data', 'search', 'docs.json'))) {
  console.warn('⚠ dist/data/search is missing – run `node scripts/build-search.mjs` first.');
}
console.log('Site built in dist/', range);
