// Index Scripture citations in papal teaching documents (encyclicals and apostolic exhortations)
// published in English on vatican.va, Leo XIII → today.
//
// For every inline Scripture reference ("… (cf. Mt 26:26; Lk 22:19)") we keep the document,
// paragraph number and a link to the full text on vatican.va. The documents are © Libreria Editrice
// Vaticana and are read on vatican.va: the sentence(s) citing the verse are kept only in the local
// cache, keyed, and the site shows a one-sentence summary written for Glossa (data/papal/summaries.json).
//
// Output: data/papal/citations.json; .cache/papal-excerpts.json (not published)
//   node scripts/import-papal.mjs
import fs from 'node:fs';
import path from 'node:path';
import { parseReference } from '../src/lib/reference.js';
import { findBook } from '../src/lib/books.js';
import crypto from 'node:crypto';
import { CACHE, DATA, fetchRetry, readJSON, writeJSON, sleep } from './lib/util.mjs';

// chapters that exist in each book (Douay; Psalms 1-150 either way) – rejects "(col. 696)" etc.
const CHAPTERS = Object.fromEntries(readJSON(path.join(DATA, 'bibles', 'dra', 'index.json')).books.map((b) => [b.id, Math.max(...b.chapters)]));
const plausible = (ranges) => ranges.length && ranges.every((r) => r.start[0] >= 1 && r.end[0] <= (CHAPTERS[r.book] || 0) && r.start[1] < 200);
// a footnote that is (mostly) a Scripture reference: "15. Acts 20:28." / "18. Cf. Rom. 12:4-5."
const NOTE_REF = /^(cf\.?|see)?\s*([1-4I]{1,3}\s*)?[A-Z][a-z]{1,12}\.?\s+\d+\s*[:,.]\s*\d+/;

const BASE = 'https://www.vatican.va';
export const POPES = [
  { slug: 'leo-xiii', id: 'pope-leo-xiii', name: 'Pope Leo XIII', year: 1903, roles: ['pope'], vulgatePsalms: true },
  { slug: 'pius-x', id: 'pope-pius-x', name: 'Pope St. Pius X', year: 1914, roles: ['pope', 'saint'], vulgatePsalms: true },
  { slug: 'benedict-xv', id: 'pope-benedict-xv', name: 'Pope Benedict XV', year: 1922, roles: ['pope'], vulgatePsalms: true },
  { slug: 'pius-xi', id: 'pope-pius-xi', name: 'Pope Pius XI', year: 1939, roles: ['pope'], vulgatePsalms: true },
  { slug: 'pius-xii', id: 'pope-pius-xii', name: 'Ven. Pope Pius XII', year: 1958, roles: ['pope'], vulgatePsalms: true },
  { slug: 'john-xxiii', id: 'pope-john-xxiii', name: 'Pope St. John XXIII', year: 1963, roles: ['pope', 'saint'], vulgatePsalms: true },
  { slug: 'paul-vi', id: 'pope-paul-vi', name: 'Pope St. Paul VI', year: 1978, roles: ['pope', 'saint'] },
  { slug: 'john-paul-ii', id: 'pope-john-paul-ii', name: 'Pope St. John Paul II', year: 2005, roles: ['pope', 'saint'] },
  { slug: 'benedict-xvi', id: 'pope-benedict-xvi', name: 'Pope Benedict XVI', year: 2022, roles: ['pope'] },
  { slug: 'francesco', id: 'pope-francis', name: 'Pope Francis', year: 2025, roles: ['pope'] },
  { slug: 'leo-xiv', id: 'pope-leo-xiv', name: 'Pope Leo XIV', year: 2026, roles: ['pope'] },
];
const KINDS = [['encyclicals', 'Encyclical'], ['apost_exhortations', 'Apostolic Exhortation']];

async function get(url) {
  const file = path.join(CACHE, 'vatican', url.replace(/^https?:\/\/[^/]+\//, '').replace(/[^a-z0-9._-]+/gi, '_'));
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  const res = await fetchRetry(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; CatholicCommentarySite-index/0.1)' } });
  const text = await res.text();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  await sleep(250);
  return text;
}

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;|&lsquo;/g, "'").replace(/&ldquo;|&rdquo;/g, '"').replace(/&hellip;/g, '…').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&[a-z]+;/g, ' ');
const textOf = (html) => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

function docMeta(html, url) {
  const title = textOf((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s*\|.*$/, '').trim();
  // the title carries the date: "Dum Multa (December 24, 1902)"; otherwise read it from the file name
  let year = +((title.match(/\b(18[7-9]\d|19\d\d|20\d\d)\)?\s*$/) || title.match(/\b(18[7-9]\d|19\d\d|20\d\d)\b/) || [])[1]) || null;
  if (!year) {
    for (const m of url.matchAll(/(\d{8})/g)) {
      const x = m[1];
      if (/^(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(x)) { year = +x.slice(0, 4); break; }
      if (/^(0[1-9]|[12]\d|3[01])(0[1-9]|1[0-2])(18|19|20)\d{2}$/.test(x)) { year = +x.slice(4); break; }
    }
  }
  const latin = (url.match(/_([a-z-]+)\.html$/) || url.match(/-([a-z-]+)\.html$/) || [])[1];
  return { title, year, latin: latin ? latin.replace(/^(enciclica|esortazione-ap|esortazione-apostolica)-/, '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '' };
}

/** "\"Evangelii Gaudium\": Apostolic Exhortation on …  (24 November 2013)" -> "Evangelii Gaudium" */
function shortTitle(t) {
  return t.replace(/\s*\([^()]*\)\s*$/, '').replace(/^(Encyclical|Apostolic Exhortation|Post-Synodal Apostolic Exhortation)\s+/i, '')
    .split(/:\s/)[0].replace(/^["“'‘]+|["”'’]+$/g, '').trim();
}

const ROMAN = { i: 1, v: 5, x: 10, l: 50, c: 100 };
function romanToInt(r) {
  let n = 0;
  const t = r.toLowerCase();
  for (let i = 0; i < t.length; i++) {
    const a = ROMAN[t[i]], b = ROMAN[t[i + 1]] || 0;
    n += a < b ? -a : a;
  }
  return n;
}

/**
 * "(Matt. 16, 18)": in the older documents a comma parts chapter from verse, as with Roman chapters ("Matth. IX, 37"),
 * not two chapters (Aeterna Dei Sapientia §22 was filed under all of Matthew 16 and 18). Applied to the reference
 * alone, so the excerpt (and the key of its summary) is unchanged.
 */
const commaVerse = (ref, douay) => (douay ? ref.replace(/^((?:[1-4]|I{1,3})\s*)?([A-Z][a-z]{1,10})\.?\s+(\d{1,3}),\s*(\d{1,3}(?:\s*[-–]\s*\d{1,3})?)\s*$/, (m, num, name, c, v) => (findBook(`${num ? `${num.trim()} ` : ''}${name}`, { douay }) ? `${num || ''}${name}. ${c}:${v}` : m)) : ref);

/**
 * Older documents cite "Matth. IX, 37-38", "Ps. xviii. 5", "I Kings xvi, 7" (Douay names before 1960).
 * Rewrite such references as "Matth. 9:37-38" so the reference parser can read them.
 */
function modernizeRefs(text, douay) {
  // "Ps 23 [22]:1, 4" – modern Psalm number with the Vulgate number in brackets: keep the modern one
  text = text.replace(/\b(Ps(?:alms?)?\.?\s*\d{1,3})\s*\[\d{1,3}\]/g, '$1');
  text = text.replace(/\b((?:[1-4]|I{1,3})\s*)?([A-Z][a-z]{1,10})\.?\s+(\d{1,3})\.(\d{1,3})\b/g, (m, num, name, c, v) => (findBook(`${num ? `${num.trim()} ` : ''}${name}`, { douay }) ? `${num || ''}${name}. ${c}:${v}` : m));
  return text.replace(/\b((?:[1-4]|I{1,3}|IV)\s*)?([A-Z][a-z]{1,10})\.?\s+([ivxlc]{1,8}|[IVXLC]{1,8})\s*[,.:]\s*(\d{1,3})/g, (m, num, name, roman, verse) => {
    const book = `${num ? `${num.trim()} ` : ''}${name}`;
    if (!findBook(book, { douay })) return m;
    const ch = romanToInt(roman);
    if (!ch || ch > 150) return m;
    return `${book} ${ch}:${verse}`;
  });
}

const citations = [];
const docs = [];
const excerpts = {}; // key -> excerpt, kept only in the local cache
for (const pope of POPES) {
  for (const [kind, kindLabel] of KINDS) {
    let index;
    try { index = await get(`${BASE}/content/${pope.slug}/en/${kind}.index.html`); } catch { continue; }
    const links = [...new Set([...index.matchAll(new RegExp(`href="(/content/${pope.slug}/en/${kind}/documents/[^"#]+\\.html)"`, 'g'))].map((m) => m[1]))];
    for (const link of links) {
      const url = BASE + link;
      let html;
      try { html = await get(url); } catch { continue; }
      const meta = docMeta(html, url);
      // Notes laid out as table rows (<td><sup>9</sup></td><td>Rom. X, 16.</td>) -> "<p>9. Rom. X, 16.</p>",
      // and superscript note markers in the text -> "[9]"
      html = html
        .replace(/<td[^>]*>\s*(?:<[^>]+>\s*)*?<sup>\s*(?:<[^>]+>\s*)*(\d{1,3})(?:\s*<\/[^>]+>)*\s*<\/sup>(?:\s*<\/[^>]+>)*\s*<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/gi, '<p>$1. $2</p>')
        .replace(/<sup>\s*(?:<[^>]+>\s*)*(\d{1,3})(?:\s*<\/[^>]+>)*\s*<\/sup>/gi, '[$1]');
      const opts = { psalmScheme: pope.vulgatePsalms ? 'vulgate' : null, douayNames: !!pope.vulgatePsalms };
      const paras = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => modernizeRefs(textOf(m[1]), !!pope.vulgatePsalms)).filter(Boolean)
        .flatMap((p) => p.split(/\s(?=(?:\d{1,3}\.|\(\d{1,3}[a-z]?\))\s+(?:cf\.?\s*)?(?:[1-4I]{1,3}\s*)?[A-Z][a-z]{1,12}\.?\s+\d+\s*[:,.])/i)); // notes run together: "15. Acts 20:28" / "(2) Matt. 28.20" 
      // footnotes that are Scripture references (the last occurrence of each number wins)
      const notes = {};
      const isNote = new Set();
      paras.forEach((p, i) => {
        const m = p.match(/^(?:(\d{1,3})\.|\((\d{1,3})\))\s+(.{3,260})$/);
        const num = +(m?.[1] || m?.[2]);
        const body = m?.[3];
        if (!m || !NOTE_REF.test(body)) return;
        const ranges = parseReference(commaVerse(body.replace(/^(cf\.?|see)\s*/i, '').replace(/\.\s*$/, ''), !!pope.vulgatePsalms), opts);
        if (plausible(ranges)) { notes[num] = ranges; isNote.add(i); }
      });
      let section = null;
      let n = 0;
      const cite = (para, endAt, ranges) => {
        let start = Math.max(0, endAt - 480);
        const sentenceStart = para.slice(0, Math.max(0, endAt - 120)).search(/[.!?]["”']?\s+[^.!?]*$/);
        if (sentenceStart > start) start = sentenceStart + 1;
        let excerpt = para.slice(start, endAt).trim();
        if (start > 0) excerpt = `… ${excerpt.replace(/^[^A-Z“"(]*/, '')}`;
        // the popes' words are © Libreria Editrice Vaticana and are not published: the citation keeps only a key
        // to a summary written for Glossa (data/papal/summaries.json); the excerpts stay in the local cache
        // (.cache/papal-excerpts.json), for writing summaries of new citations
        const key = crypto.createHash('sha1').update(excerpt).digest('hex').slice(0, 12);
        excerpts[key] = excerpt;
        citations.push({ pope: pope.id, kind: kindLabel, doc: shortTitle(meta.title) || meta.latin, title: meta.title, year: meta.year, section, url, ranges, key });
        n++;
      };
      for (const [pi, para] of paras.entries()) {
        if (isNote.has(pi)) continue;
        const num = para.match(/^(\d{1,3})\.\s/);
        if (num) section = +num[1];
        // footnote markers "(15)" pointing at Scripture notes
        for (const fm of para.matchAll(/\((\d{1,3})\)|\[(\d{1,3})\]/g)) { const k = +(fm[1] || fm[2]); if (notes[k]) cite(para, fm.index + fm[0].length, notes[k]); }
        // inline references in ( … ) or [ … ] ("[ Mark xvi, 15]", "( John xx:21]")
        for (const pm of para.matchAll(/[([]([^()[\]]{3,160})[)\]]/g)) {
          const inner = pm[1].replace(/^\s*(cf\.?|see|compare)\s*/i, '').trim();
          if (!/[a-z]/i.test(inner) || !/\d+\s*[:,.]\s*\d+|\b\d+\b/.test(inner)) continue;
          const ranges = parseReference(commaVerse(inner, !!pope.vulgatePsalms), opts);
          if (!plausible(ranges)) continue;
          // excerpt: the sentence(s) leading up to and including the citation, ≤ ~500 chars
          cite(para, pm.index + pm[0].length, ranges);
        }
      }
      docs.push({ pope: pope.id, title: meta.title, year: meta.year, url, citations: n });
    }
    process.stdout.write(`  ${pope.name} ${kind}: ${links.length} documents\n`);
  }
}

writeJSON(path.join(CACHE, 'papal-excerpts.json'), excerpts);
writeJSON(path.join(DATA, 'papal', 'citations.json'), {
  source: 'Scripture citations in papal encyclicals and apostolic exhortations, vatican.va (references and links only; summaries in summaries.json are written for Glossa; full texts © Libreria Editrice Vaticana)',
  popes: POPES,
  docs,
  citations,
});
console.log(`${docs.length} documents, ${citations.length} Scripture citations`);
