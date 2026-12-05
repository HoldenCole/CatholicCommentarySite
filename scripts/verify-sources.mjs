// Check every passage in the commentaries database against the public-domain text it comes from.
//
// The database (HistoricalChristianFaith/commentaries-database) dedicates to the public domain what it
// took from public-domain sources, but also holds excerpts of modern translations "under fair use". The
// site publishes public-domain text only, so a passage is kept only when its words are found in the
// public-domain texts of the companion Writings-Database (ANF/NPNF, Roger Pearse's translations, and
// English translations of Migne made for that project): first in the file the passage links to, then
// anywhere in that writer's works. What cannot be found there is listed in data/hcf-unverified.json
// and left out by scripts/import-commentary.mjs.
//
//   node scripts/verify-sources.mjs          (clones the Writings-Database into .cache/writings if missing)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { parse as parseToml } from 'smol-toml';
import { CACHE, DATA, writeJSON } from './lib/util.mjs';
import { COPYRIGHTED, isModernTranslation } from '../config/authors.mjs';

const HCF = path.join(CACHE, 'hcf');
const WR = path.join(CACHE, 'writings');
if (!fs.existsSync(WR)) execSync(`git clone -q --depth 1 https://github.com/HistoricalChristianFaith/Writings-Database.git "${WR}"`, { stdio: 'inherit' });

// writers whose passages are checked another way: Chesterton's quotations all come from his books of
// 1905-1926, checked by hand (public domain); the folders named for books of the Bible hold Scripture
const TRUSTED = new Set(['GK Chesterton']);
const BOOKS = new Set(JSON.parse(fs.readFileSync(path.join(HCF, 'book_names.json'), 'utf8')).canonical_names);
const isBookFolder = (f) => BOOKS.has(f);

const norm = (t) => t.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').toLowerCase().replace(/[^a-z]+/g, ' ').trim();
// the source texts as sets of hashed 6-word sequences
const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };
const grams = (words, into = new Set()) => { for (let i = 0; i + 6 <= words.length; i++) into.add(hash(words.slice(i, i + 6).join(' '))); return into; };
const fileGrams = new Map();
const ofFile = (f) => {
  if (!fileGrams.has(f)) { let g = null; try { g = grams(norm(fs.readFileSync(f, 'utf8')).split(' ')); } catch { /* none */ } fileGrams.set(f, g); }
  return fileGrams.get(f);
};
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? walk(path.join(d, x.name)) : [path.join(d, x.name)]));
const folderGrams = new Map();
const ofFolder = (name) => {
  if (!folderGrams.has(name)) {
    const d = path.join(WR, name);
    const g = new Set();
    if (name && fs.existsSync(d)) for (const f of walk(d)) { try { grams(norm(fs.readFileSync(f, 'utf8')).split(' '), g); } catch { /* skip */ } }
    if (folderGrams.size > 6) folderGrams.delete(folderGrams.keys().next().value); // keep memory bounded
    folderGrams.set(name, g);
  }
  return folderGrams.get(name);
};

// found: at least half of the passage's 6-word sequences are in the source. The database lightly edits
// what it quotes (it modernises Bible wording and adds references), so a copy of the old translation keeps
// most of them; another translation of the same passage shares almost none.
function found(quote, g) {
  if (!g || !g.size) return false;
  const w = norm(quote).split(' ');
  if (w.length < 6) return false;
  let n = 0, hit = 0;
  for (let i = 0; i + 6 <= w.length; i++) { n++; if (g.has(hash(w.slice(i, i + 6).join(' ')))) hit++; }
  return hit / n >= 0.5;
}

const key = (q) => crypto.createHash('sha1').update(q.trim()).digest('hex').slice(0, 12);
const unverified = new Set();
let total = 0, ok = 0;
const byWork = new Map();
for (const folder of fs.readdirSync(HCF).sort()) {
  const dir = path.join(HCF, folder);
  if (folder.startsWith('.') || !fs.statSync(dir).isDirectory() || COPYRIGHTED.includes(folder)) continue;
  if (TRUSTED.has(folder) || isBookFolder(folder)) continue;
  const real = folder.replace(/^Pseudo-/, '');
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.toml') || f === 'metadata.toml') continue;
    let doc;
    try { doc = parseToml(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { continue; }
    for (const c of doc.commentary || []) {
      const quote = (c.quote || '').trim();
      if (!quote) continue;
      const title = c.source_title || '', url = c.source_url || '';
      if (isModernTranslation(title, url)) continue; // left out already
      total++;
      let linked = null;
      try { const p = new URL(url).searchParams.get('file'); if (p) linked = path.join(WR, decodeURIComponent(decodeURIComponent(p))); } catch { /* no link */ }
      const yes = (linked && found(quote, ofFile(linked)))
        || found(quote, ofFolder(folder)) || (real !== folder && found(quote, ofFolder(real)))
        || (linked && found(quote, ofFolder(path.relative(WR, linked).split(path.sep)[0])));
      const w = `${folder} | ${title.replace(/[,:]?\s*(Book|Chapter|Homily|Sermon|Letter|Section|Tractate|Question)\b.*$/i, '').trim()}`;
      const r = byWork.get(w) || [0, 0]; r[0]++;
      if (yes) ok++; else { unverified.add(key(quote)); r[1]++; }
      byWork.set(w, r);
    }
  }
}
writeJSON(path.join(DATA, 'hcf-unverified.json'), {
  note: 'Passages of the commentaries database not found in the public-domain Writings-Database (likely modern translations included there under fair use): left out of the site. Made by scripts/verify-sources.mjs.',
  keys: [...unverified].sort(),
});
console.log(`${ok} of ${total} passages found in their public-domain source; ${unverified.size} left out`);
console.log('most left out:', [...byWork].filter(([, r]) => r[1]).sort((a, b) => b[1][1] - a[1][1]).slice(0, 25).map(([w, r]) => `${w} (${r[1]}/${r[0]})`).join('\n  '));
