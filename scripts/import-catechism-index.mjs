// Build an index of the Catechism of the Catholic Church as published on vatican.va:
// which paragraph numbers are on which page, and the section headings.
// Only paragraph numbers, headings and links are stored – the Catechism text itself is
// © Libreria Editrice Vaticana and is read on vatican.va.
//
//   node scripts/import-catechism-index.mjs   -> data/catechism.json
import fs from 'node:fs';
import path from 'node:path';
import { CACHE, DATA, download, writeJSON, sleep } from './lib/util.mjs';

const BASE = 'https://www.vatican.va/archive/ENG0015/';
const dec = (buf) => new TextDecoder('windows-1252').decode(buf);
const clean = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/\s+/g, ' ').trim();

async function get(file) {
  const dest = path.join(CACHE, 'ccc', file);
  const existed = fs.existsSync(dest);
  await download(BASE + file, dest);
  if (!existed) await sleep(150);
  return dec(fs.readFileSync(dest));
}

const index = await get('_INDEX.HTM');
// table of contents: nested <ul>; record each link with its depth for breadcrumbs
const toc = [];
let depth = 0;
for (const tok of index.matchAll(/<(\/?)ul\b[^>]*>|<a href=(__P[0-9A-Z]+\.HTM)>([\s\S]*?)<\/a>/gi)) {
  if (tok[0].toLowerCase().startsWith('<ul')) depth++;
  else if (tok[0].toLowerCase().startsWith('</ul')) depth--;
  else toc.push({ file: tok[2], title: clean(tok[3]), depth });
}
console.log(`${toc.length} pages in table of contents`);

const pages = [];
const trail = [];
for (const [i, t] of toc.entries()) {
  while (trail.length && trail[trail.length - 1].depth >= t.depth) trail.pop();
  const html = await get(t.file);
  // paragraph numbers appear as a bold number at the start of a paragraph
  const body = html.replace(/[\r\n]+/g, ' ');
  const nums = [...body.matchAll(/<p[^>]*>\s*(\d{1,4})\s+(?=[^\s<])/gi)]
    .map((m) => +m[1]).filter((n) => n >= 1 && n <= 2865);
  const uniq = [...new Set(nums)].sort((a, b) => a - b);
  pages.push({
    file: t.file,
    title: t.title,
    path: trail.map((x) => x.title),
    first: uniq[0] ?? null,
    last: uniq[uniq.length - 1] ?? null,
  });
  trail.push(t);
  if (i % 50 === 0) process.stdout.write(`  ${i}/${toc.length}\r`);
}

// Some paragraphs use markup the pattern misses; the pages are in order, so each page with
// paragraphs runs until the next such page begins.
const withParas = pages.filter((p) => p.first);
for (let i = 0; i < withParas.length; i++) {
  const next = withParas[i + 1];
  withParas[i].last = next ? Math.max(withParas[i].last, next.first - 1) : 2865;
}
const covered = new Set();
for (const p of pages) if (p.first) for (let n = p.first; n <= p.last; n++) covered.add(n);
writeJSON(path.join(DATA, 'catechism.json'), {
  source: 'Catechism of the Catholic Church, vatican.va (paragraph index only)',
  base: BASE,
  pages,
}, { pretty: false });
console.log(`\n${pages.length} pages, ${pages.filter((p) => p.first).length} with paragraphs, ${covered.size} of 2865 paragraphs located`);
