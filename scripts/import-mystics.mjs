// The mystics in their own words: every passage of their works that cites Scripture, indexed by the verse.
// Texts from the Christian Classics Ethereal Library (ThML, with each Scripture reference already marked up),
// limited to translations that are in the public domain.
//
// Output (committed): data/mystics/citations.json  [{ a, work, section, url, text, refs: [[book, [c,v], [c,v]]] }]
//   node scripts/import-mystics.mjs
import fs from 'node:fs';
import path from 'node:path';
import { parseReference } from '../src/lib/reference.js';
import { BOOK_BY_ID, BOOKS } from '../src/lib/books.js';
import { CACHE, DATA, fetchRetry, writeJSON } from './lib/util.mjs';
import { findQuotes } from './lib/quote-match.mjs';
import { wayOfPerfection } from './lib/way-of-perfection.mjs';

const ROOT = path.join(DATA, '..');

// [CCEL path, writer id, work title, translation (for the credit)]
const WORKS = [
  ['j/john_cross/ascent', 'john-of-the-cross', 'Ascent of Mount Carmel', 'tr. E. Allison Peers, from the uncopyrighted 1962 Image Books edition'],
  ['j/john_cross/dark_night', 'john-of-the-cross', 'Dark Night of the Soul', 'tr. E. Allison Peers, from the uncopyrighted 1959 Image Books edition'],
  ['j/john_cross/canticle', 'john-of-the-cross', 'A Spiritual Canticle of the Soul', 'tr. David Lewis, ed. Benedict Zimmerman (1909)'],
  ['t/teresa/castle2', 'teresa-of-avila', 'The Interior Castle', 'tr. the Benedictines of Stanbrook (3rd ed., 1921)'],
  ['t/teresa/life', 'teresa-of-avila', 'The Life of St. Teresa of Jesus', 'tr. David Lewis (1904)'],
  ['c/catherine/dialog', 'catherine-of-siena', 'The Dialogue', 'tr. Algar Thorold (1907)'],
  ['d/desales/devout_life', 'francis-de-sales', 'Introduction to the Devout Life', 'Library of Spiritual Works for English Catholics (London: Rivingtons, c. 1876)'],
  ['d/desales/love', 'francis-de-sales', 'Treatise on the Love of God', 'tr. Henry Benedict Mackey (1884)'],
  ['s/suso/wisdom', 'henry-suso', 'A Little Book of Eternal Wisdom', 'tr. (1910)'],
  ['r/ruysbroeck/adornment', 'john-ruysbroeck', 'The Adornment of the Spiritual Marriage', 'tr. C. A. Wynschenk Dom (1916)'],
  ['j/julian/revelations', 'julian-of-norwich', 'Revelations of Divine Love', 'ed. Grace Warrack (1901)'],
  ['h/hilton/ladder', 'walter-hilton', 'The Scale (or Ladder) of Perfection', 'ed. (1869–70)'],
  ['l/lawrence/practice', 'brother-lawrence', 'The Practice of the Presence of God', 'tr. (1895)'],
  ['t/therese/autobio', 'therese-of-the-child-jesus-and-the-holy-face-of-lisieux', 'The Story of a Soul', 'tr. Thomas N. Taylor (London: Burns, Oates & Washbourne, 1912)', /^(note to|epilogue)/i],
];
const DIR = path.join(CACHE, 'ccel');

// OSIS book abbreviations (as CCEL marks them up) -> our book ids
const OSIS = { Gen: 'GEN', Exod: 'EXO', Lev: 'LEV', Num: 'NUM', Deut: 'DEU', Josh: 'JOS', Judg: 'JDG', Ruth: 'RUT', '1Sam': '1SA', '2Sam': '2SA', '1Kgs': '1KI', '2Kgs': '2KI', '1Chr': '1CH', '2Chr': '2CH', Ezra: 'EZR', Neh: 'NEH', Tob: 'TOB', Jdt: 'JDT', Esth: 'EST', '1Macc': '1MA', '2Macc': '2MA', Job: 'JOB', Ps: 'PSA', Prov: 'PRO', Eccl: 'ECC', Song: 'SNG', Wis: 'WIS', Sir: 'SIR', Isa: 'ISA', Jer: 'JER', Lam: 'LAM', Bar: 'BAR', Ezek: 'EZK', Dan: 'DAN', Hos: 'HOS', Joel: 'JOL', Amos: 'AMO', Obad: 'OBA', Jonah: 'JON', Mic: 'MIC', Nah: 'NAM', Hab: 'HAB', Zeph: 'ZEP', Hag: 'HAG', Zech: 'ZEC', Mal: 'MAL', Matt: 'MAT', Mark: 'MRK', Luke: 'LUK', John: 'JHN', Acts: 'ACT', Rom: 'ROM', '1Cor': '1CO', '2Cor': '2CO', Gal: 'GAL', Eph: 'EPH', Phil: 'PHP', Col: 'COL', '1Thess': '1TH', '2Thess': '2TH', '1Tim': '1TI', '2Tim': '2TI', Titus: 'TIT', Phlm: 'PHM', Heb: 'HEB', Jas: 'JAS', '1Pet': '1PE', '2Pet': '2PE', '1John': '1JN', '2John': '2JN', '3John': '3JN', Jude: 'JUD', Rev: 'REV' };

const strip = (h) => h.replace(/<note\b[\s\S]*?<\/note>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16))).replace(/\s+/g, ' ').trim();

/** "|Matt|7|14|0|0" -> canonical ranges. These writers cite the Vulgate (the Psalms numbered as in the Douay). */
function refs(parsed, shown = '') {
  // a translation that prints both numbers, "Ps. 22[23]:1", has already put the Hebrew one in `parsed`
  const hebrew = new RegExp(`\\d+\\s*\\[(\\d+)\\]`).exec(shown)?.[1];
  const out = [];
  for (const part of parsed.split(';')) {
    const [, b, c1, v1, c2, v2] = part.split('|');
    const book = OSIS[b];
    if (!book || !+c1 || !+v1) continue; // a whole chapter ("Romans 8") is too vague to file under its verses
    const name = BOOK_BY_ID[book].name;
    const spec = `${name} ${c1}${+v1 ? `:${v1}` : ''}${+c2 ? `-${+c2 !== +c1 ? `${c2}:` : ''}${v2 || ''}` : ''}`.replace(/-$/, '');
    const vulgate = book === 'PSA' && !(hebrew && +hebrew === +c1);
    for (const r of parseReference(spec, { scheme: vulgate ? 'vulgate' : 'english' })) out.push([r.book, r.start, r.end]);
  }
  return out;
}

const citations = [];
for (const [p, a, work, tr, skip] of WORKS) {
  const file = path.join(DIR, `${p.replace(/\//g, '_')}.xml`);
  if (!fs.existsSync(file)) {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(file, await (await fetchRetry(`https://ccel.org/ccel/${p}.xml`)).text());
  }
  const xml = fs.readFileSync(file, 'utf8');
  const [, auth, name] = p.split('/');
  // section titles: the nearest div with a title before each paragraph
  const divs = [...xml.matchAll(/<div(\d)\b[^>]*\btitle="([^"]*)"[^>]*\bid="([^"]*)"/g)].map((m) => ({ at: m.index, level: +m[1], title: strip(m[2]), id: m[3] }));
  let n = 0;
  // a translation that marks none of its Scripture: find the quotations by their words (strictly)
  const unmarked = !xml.includes('<scripRef');
  for (const m of xml.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)) {
    const body = m[1];
    if (!unmarked && !body.includes('<scripRef')) continue;
    const found = [];
    if (unmarked) {
      const before = divs.filter((d) => d.at < m.index);
      if (!before.length || before.some((d) => /introduction|preface|translator|biograph/i.test(d.title) && d.level === before[before.length - 1].level)) continue;
      found.push(...findQuotes(strip(body), ROOT));
    } else for (const r of body.matchAll(/<scripRef\b[^>]*\bparsed="([^"]+)"[^>]*>([\s\S]*?)<\/scripRef>/g)) found.push(...refs(r[1], r[2]));
    if (!found.length) continue;
    const text = strip(body);
    if (text.length < 120) continue;
    const before = divs.filter((d) => d.at < m.index);
    const chain = [];
    for (let i = before.length - 1; i >= 0 && chain.length < 2; i--) if (!chain.length || before[i].level < chain[0].level) chain.unshift(before[i]);
    const short = (t) => (t.length > 40 ? t.split(/[.:;]/)[0] : t).replace(/\bThe First\b/, 'I').replace(/\bThe Second\b/, 'II').replace(/\bThe Third\b/, 'III').trim();
    // titles set in capitals ("CHAPTER IX - THE NIGHT OF THE SOUL") in ordinary case
    const caps = (t) => (/[a-z]/.test(t) ? t : t.toLowerCase().replace(/(^|[\s(-])(\p{L})/gu, (x, b, c) => b + c.toUpperCase()).replace(/\b(Of|The|And|In|To|A|An|On|As|Her|His)\b/g, (w, _y, i) => (i ? w.toLowerCase() : w)).replace(/\b([IVXLC]+)\b/gi, (r) => (/^[ivxlc]+$/i.test(r) && r.length <= 5 && !/^(civil|mix|live|vivid)$/i.test(r) ? r.toUpperCase() : r)).replace(/ - (\p{L})/gu, (x, c) => `: ${c.toUpperCase()}`));
    const sect = chain.map((d) => caps(short(d.title))).filter((t) => t && t !== work).join(', ');
    if (skip && skip.test(sect)) continue;
    const id = chain[chain.length - 1]?.id;
    const seen = new Set();
    const uniq = found.filter((r) => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; });
    citations.push({ a, work, tr, section: sect, url: `https://ccel.org/ccel/${auth}/${name}/${name}.${id}.html`, text, refs: uniq });
    n++;
  }
  console.log(`${work}: ${n} passages citing Scripture`);
}
// St. Jerome's letters (tr. W. H. Fremantle, NPNF² 6, 1893), each Scripture reference marked by CCEL. Only his own
// letters: those "From Augustine", "From Pope Damasus"… are left out, and so is the translator's summary that opens
// each letter (Jerome's text is in numbered paragraphs).
{
  const file = path.join(DIR, 'npnf206.xml');
  if (!fs.existsSync(file)) fs.writeFileSync(file, await (await fetchRetry('https://ccel.org/ccel/schaff/npnf206.xml')).text());
  const xml = fs.readFileSync(file, 'utf8');
  const letters = [...xml.matchAll(/<div2\b[^>]*title="(Letter [IVXLC]+)"[^>]*id="([^"]+)"[^>]*>([\s\S]*?)(?=<div2\b|<div1\b|$)/g)];
  let n = 0, skipped = 0;
  for (const [, , id, body] of letters) {
    const paras = [...body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1]);
    const head = strip(paras[0] || '');
    const m = head.match(/^Letter ([IVXLC]+)\.\s*(.*)$/);
    if (!m || /^From\b/i.test(m[2])) { skipped++; continue; }
    const firstOwn = paras.findIndex((p, i) => i > 0 && /^\d+\.\s/.test(strip(p)));
    const own = paras.slice(firstOwn > 0 ? firstOwn : 2);
    for (const p of own) {
      if (!p.includes('<scripRef')) continue;
      const found = [];
      for (const r of p.matchAll(/<scripRef\b[^>]*\bparsed="([^"]+)"[^>]*>([\s\S]*?)<\/scripRef>/g)) found.push(...refs(r[1], r[2]));
      const text = strip(p).replace(/^\d+\.\s*/, '');
      if (!found.length || text.length < 120) continue;
      const seen = new Set();
      citations.push({ a: 'jerome', work: 'Letters', tr: 'tr. W. H. Fremantle, in Nicene and Post-Nicene Fathers, 2nd series, vol. 6 (1893)', section: `Letter ${m[1]}, ${m[2].replace(/\.$/, '')}`, url: `https://ccel.org/ccel/schaff/npnf206.${id}.html`, text, refs: found.filter((r) => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; }) });
      n++;
    }
  }
  console.log(`St. Jerome, Letters: ${n} passages citing Scripture (${skipped} letters by others left out)`);
}

// St. Teresa's Way of Perfection, from the scan of the 1911 Stanbrook translation (its footnotes give the references)
{
  const way = wayOfPerfection(path.join(CACHE, 'src'), ROOT);
  citations.push(...way);
  console.log(`The Way of Perfection: ${way.length} passages citing Scripture`);
}
// St. Thérèse's "Counsels and Reminiscences" are her sayings as her novices remembered them, with their own framing
for (const c of citations) if (/^Counsels and Reminiscences/.test(c.section)) c.section = 'Counsels and Reminiscences (her sayings, as her novices recorded them)';
writeJSON(path.join(DATA, 'mystics', 'citations.json'), { source: 'Christian Classics Ethereal Library (public-domain translations)', citations }, { pretty: false });
console.log(`${citations.length} passages, ${citations.reduce((s, c) => s + c.refs.length, 0)} verse references`);
