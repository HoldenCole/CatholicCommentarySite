// Import public-domain Catholic Bibles into data/bibles/<translation>/<BOOK>.json
//
// Each book file is stored in the translation's NATIVE versification
// (e.g. the Douay-Rheims numbers the Psalms after the Vulgate). The shared
// module src/lib/versification.js maps native <-> canonical references.
//
//   node scripts/import-bibles.mjs            # all translations
//   node scripts/import-bibles.mjs dra cpdv   # selected
import fs from 'node:fs';
import path from 'node:path';
import { BOOKS } from '../src/lib/books.js';
import { CACHE, DATA, SOURCES, download, unzip, writeJSON, fetchRetry, sleep } from './lib/util.mjs';
import { fixVulgate } from './fix-vulgate-verses.mjs';
import { fixDouay } from './fix-douay.mjs';

const only = process.argv.slice(2);

function cleanText(s) {
  return s
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:?!])/g, '$1')
    .trim();
}

/** Parse ebible.org "verse per line" text: `GEN 1:1 In the beginning...` */
function parseVPL(file) {
  const books = {}; // ebibleCode -> { [ch]: { [v]: text } }
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([1-4A-Z]{3}) (\d+):(\d+) (.*)$/);
    if (!m) continue;
    const [, code, ch, v, text] = m;
    ((books[code] ||= {})[ch] ||= {})[v] = cleanText(text);
  }
  return books;
}

async function importVPL(id, src) {
  const zip = await download(src.download, path.join(CACHE, 'bibles', `${id}.zip`));
  const dir = path.join(CACHE, 'bibles', id);
  unzip(zip, dir);
  const vpl = fs.readdirSync(dir).find((f) => f.endsWith('_vpl.txt'));
  const raw = parseVPL(path.join(dir, vpl));
  const out = {};
  for (const b of BOOKS) {
    const chapters = raw[b.ebible] || (b.ebibleAlt && raw[b.ebibleAlt]);
    if (!chapters) {
      console.warn(`  [${id}] missing ${b.id}`);
      continue;
    }
    if (src.language === 'la') {
      // the Clementine edition marks canticles and quotations with [ ] – not part of the text
      for (const ch of Object.values(chapters)) for (const v of Object.keys(ch)) ch[v] = ch[v].replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim();
    }
    out[b.id] = chapters;
  }
  return out;
}

/** sacredbible.org/catholic pages: verses look like `{8:3} For though ...` */
async function importCPDV(id, src) {
  const out = {};
  for (const b of BOOKS) {
    const file = path.join(CACHE, 'bibles', id, `${b.cpdv}.htm`);
    if (!fs.existsSync(file)) {
      await download(src.download.replace('{page}', b.cpdv), file);
      await sleep(300);
    }
    const html = new TextDecoder('windows-1252').decode(fs.readFileSync(file));
    const text = html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|h\d|li|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
    const chapters = {};
    const re = /\{(\d+):(\d+)\}([^{]*)/g;
    let m;
    while ((m = re.exec(text))) {
      const t = cleanText(m[3].split(/\n\s*\n/)[0]);
      (chapters[m[1]] ||= {})[m[2]] = t;
    }
    if (!Object.keys(chapters).length) console.warn(`  [${id}] no verses parsed for ${b.id}`);
    out[b.id] = chapters;
  }
  return out;
}

const IMPORTERS = { 'ebible-vpl': importVPL, 'cpdv-html': importCPDV };

for (const [id, src] of Object.entries(SOURCES.bibles)) {
  if (only.length && !only.includes(id)) continue;
  console.log(`Importing ${src.name} (${id})…`);
  const books = await IMPORTERS[src.format](id, src);
  const index = { id, name: src.name, abbr: src.abbr, license: src.license, source: src.source, versification: src.versification, books: [] };
  let verses = 0;
  for (const b of BOOKS) {
    const chapters = books[b.id];
    if (!chapters) continue;
    const n = Object.values(chapters).reduce((a, c) => a + Object.keys(c).length, 0);
    verses += n;
    index.books.push({ id: b.id, chapters: Object.keys(chapters).map(Number).sort((a, z) => a - z) });
    writeJSON(path.join(DATA, 'bibles', id, `${b.id}.json`), { translation: id, book: b.id, versification: src.versification, chapters });
  }
  writeJSON(path.join(DATA, 'bibles', id, 'index.json'), index, { pretty: true });
  if (id === 'vul') console.log(`  vul: fixed the verse division of ${fixVulgate()} chapters to the Douay's`);
  if (id === 'dra') console.log(`  dra: ${fixDouay()} corrections (scanning errors, lost words, verse breaks)`);
  console.log(`  ${index.books.length} books, ${verses} verses`);
}
