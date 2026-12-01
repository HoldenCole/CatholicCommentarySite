// St. Thomas Aquinas, Summa Theologica: the whole text, and every Scripture citation indexed by verse.
//
// Source: Project Gutenberg (public domain), translated by the Fathers of the English Dominican
// Province (2nd ed., 1920), fetched from the aleph.pglaf.org mirror:
//   #17611 Part I · #17897 Part I-II · #18755 Part II-II · #19950 Part III
//
// Output (committed):
//   data/summa/index.json            – parts → treatises → questions (titles, article counts)
//   data/summa/<part>/<q>.json       – one question: introduction and its articles, paragraph by paragraph
//   data/summa/citations.json        – [ranges, part, q, a, paragraph kind, paragraph index]
//
//   node scripts/import-summa.mjs
import fs from 'node:fs';
import path from 'node:path';
import { citations } from '../src/lib/summa-refs.js';
import { CACHE, DATA, fetchRetry, writeJSON } from './lib/util.mjs';

const PARTS = [
  { id: 'I', ebook: 17611, title: 'First Part', latin: 'Prima Pars' },
  { id: 'I-II', ebook: 17897, title: 'First Part of the Second Part', latin: 'Prima Secundae' },
  { id: 'II-II', ebook: 18755, title: 'Second Part of the Second Part', latin: 'Secunda Secundae' },
  { id: 'III', ebook: 19950, title: 'Third Part', latin: 'Tertia Pars' },
];
const MIRROR = 'https://aleph.pglaf.org';
const DIR = path.join(CACHE, 'summa-gutenberg');
const OUT = path.join(DATA, 'summa');

async function source(part) {
  const file = path.join(DIR, `${part.ebook}.txt`);
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  const n = String(part.ebook);
  const dir = `${MIRROR}/${n.slice(0, 1)}/${n.slice(1, 2)}/${n.slice(2, 3)}/${n.slice(3, 4)}/${n}/`;
  const listing = await (await fetchRetry(dir)).text();
  const name = [...listing.matchAll(/href="([^"]+\.txt)"/g)].map((m) => m[1]).sort()[0];
  const text = await (await fetchRetry(dir + name)).text();
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(file, text);
  return text;
}

// ---------------------------------------------------------------- parsing
const ORDINAL = 'FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH|NINTH|TENTH|ELEVENTH|TWELFTH|THIRTEENTH|FOURTEENTH|FIFTEENTH|SIXTEENTH|SEVENTEENTH|EIGHTEENTH|NINETEENTH|TWENTIETH';
const ARTICLE_RE = new RegExp(`^(?:(?:(?:${ORDINAL})(?:[- ](?:${ORDINAL}))?|[A-Z-]+) )?ARTICLE \\[([I-]+), Q\\. (\\d+), Art\\.(?: (\\d+))?\\]\\s*$`);
const QUESTION_RE = /^QUESTION (\d+)\s*$/;
const TREATISE_RE = /^(TREATISE ON .+)$/;

const titleCase = (s) => s.toLowerCase().replace(/(^|[\s(“"-])([a-z])/g, (m, a, b) => a + b.toUpperCase())
  .replace(/\b(Of|The|And|In|On|To|A|An|As|By|For|Or|With|At|From|Into|Its)\b/g, (w, _1, i) => (i ? w.toLowerCase() : w));
const clean = (s) => s.replace(/_([^_]+)_/g, '$1').replace(/\s+/g, ' ').replace(/ ([,;:.?])/g, '$1').trim();

/** Paragraph kind: o1 = Objection 1, sc = On the contrary, r = I answer that, a1 = Reply to Objection 1 */
function kindOf(p) {
  let m;
  if ((m = p.match(/^(?:Objection|Obj\.)\s*(\d+)\s*:/))) return 'o' + m[1];
  if (/^_?On the contrary,?_?/.test(p)) return 'sc';
  if (/^_?I answer that,?_?/.test(p)) return 'r';
  if ((m = p.match(/^Reply (?:to )?Obj(?:ection|\.)?\s*(\d+)\s*:/))) return 'a' + m[1];
  if (/^Reply (?:to )?Obj(?:ection|\.)?s?\s*\d+\s*(?:and|,)/.test(p)) return 'a' + p.match(/\d+/)[0];
  return null;
}

function parsePart(part, text) {
  const body = text.slice(text.search(/\*\*\* ?START/), text.search(/\*\*\* ?END/));
  const lines = body.split(/\r?\n/).map((l) => l.trimEnd());
  // the table of contents lists the treatises; in the text a treatise heading precedes its first question
  const questions = [];
  const treatise = null;
  let q = null, art = null, para = [], numbered = null, atitle = false;
  const newQuestion = (title) => {
    q = { part: part.id, q: numbered, title, treatise, intro: [], articles: [] };
    questions.push(q);
    numbered = null;
    art = null;
  };
  const flush = () => {
    if (!para.length) return;
    const lines_ = para;
    para = [];
    const raw = lines_.join(' ').replace(/\s+/g, ' ').trim();
    if (!raw || /^_{5,}$/.test(raw) || /^\[".*"\]$/.test(raw)) return;
    // question title: capitals, ending with "(In Four Articles)"
    // after "QUESTION n" the next paragraph is the title (with a footnote or "(In n Articles)" perhaps)
    if (numbered != null) {
      newQuestion(titleCase(clean(raw.replace(/\[\*[^\]]*\]/g, '').replace(/\*/g, '').replace(/\((?:in )?[\w-]+ articles?\)/i, ''))));
      return;
    }
    const qt = raw.match(/^(.*?)\s*(\([^()]*\))$/);
    if (qt && !/[a-z]/.test(qt[1]) && /^\((?:in )?[\w-]+ articles?\)$/i.test(qt[2])) { newQuestion(titleCase(clean(qt[1]))); return; }
    // a question of one article has no article heading: its first objection opens it
    if (q && !q.articles.length && kindOf(raw) === 'o1') {
      art = { a: 1, title: q.title, paras: [] };
      q.articles.push(art);
    }
    if (atitle) { art.title = clean(raw); atitle = false; return; }
    if (art) {
      const k = kindOf(raw);
      const t = clean(raw);
      // a paragraph without a heading continues the previous one (long answers run over several paragraphs)
      if (!k && art.paras.length) art.paras[art.paras.length - 1].t += '\n\n' + t;
      else art.paras.push({ k: k || 'r', t });
    } else if (q) q.intro.push(clean(raw));
  };
  for (const line of lines) {
    let m;
    if ((m = line.match(TREATISE_RE))) { flush(); continue; }
    if ((m = line.match(QUESTION_RE))) { flush(); numbered = +m[1]; continue; }
    if ((m = line.match(ARTICLE_RE))) {
      flush();
      const qn = +m[2], an = m[3] ? +m[3] : 1;
      if (!q || (q.q != null && q.articles.length && +an === 1 && qn !== q.q)) newQuestion(`Question ${qn}`);
      if (q.q == null) q.q = qn;
      art = { a: +an, title: '', paras: [] };
      q.articles.push(art);
      atitle = true;
      continue;
    }
    if (!line.trim()) { flush(); continue; }
    para.push(line.trim());
  }
  flush();
  for (const x of questions) x.treatise = TREATISES[part.id].find(([, a, z]) => x.q >= a && x.q <= z)?.[0] || null;
  return questions.filter((x) => x.articles.length);
}

// The traditional divisions (the Gutenberg text marks them inconsistently)
const TREATISES = {
  I: [['Sacred Doctrine', 1, 1], ['The One God', 2, 26], ['The Most Holy Trinity', 27, 43], ['The Creation', 44, 49], ['The Angels', 50, 64],
    ['The Work of the Six Days', 65, 74], ['Man', 75, 102], ['The Conservation and Government of Creatures', 103, 119]],
  'I-II': [['The Last End', 1, 5], ['Human Acts', 6, 21], ['The Passions', 22, 48], ['Habits', 49, 54], ['Virtues, Gifts and Vices', 55, 89],
    ['Law', 90, 108], ['Grace', 109, 114]],
  'II-II': [['The Theological Virtues', 1, 46], ['Prudence and Justice', 47, 122], ['Fortitude and Temperance', 123, 170],
    ['Gratuitous Graces', 171, 182], ['The States of Life', 183, 189]],
  III: [['The Incarnation', 1, 59], ['The Sacraments', 60, 90]],
};

// ---------------------------------------------------------------- Scripture citations
// ---------------------------------------------------------------- run
const index = { source: 'Summa Theologica, tr. Fathers of the English Dominican Province (2nd rev. ed., 1920), Project Gutenberg (public domain)', parts: [] };
const cites = [];
fs.rmSync(OUT, { recursive: true, force: true });
let nArticles = 0, nParas = 0;
for (const part of PARTS) {
  const qs = parsePart(part, await source(part));
  const treatises = [];
  for (const q of qs) {
    let t = treatises[treatises.length - 1];
    if (!t || t.title !== q.treatise) treatises.push((t = { title: q.treatise, questions: [] }));
    t.questions.push([q.q, q.title, q.articles.length]);
    writeJSON(path.join(OUT, part.id, `${q.q}.json`), { part: part.id, q: q.q, title: q.title, treatise: q.treatise, intro: q.intro, articles: q.articles }, { pretty: false });
    for (const a of q.articles) {
      nArticles++;
      a.paras.forEach((p, i) => {
        nParas++;
        const seen = new Set();
        for (const r of citations(p.t)) {
          const key = `${r.book}${r.start}${r.end}`;
          if (seen.has(key)) continue;
          seen.add(key);
          cites.push([[r.book, r.start, r.end], part.id, q.q, a.a, p.k, i]);
        }
      });
    }
  }
  index.parts.push({ id: part.id, title: part.title, latin: part.latin, treatises });
  console.log(`${part.id}: ${qs.length} questions, ${qs.reduce((n, q) => n + q.articles.length, 0)} articles`);
}
writeJSON(path.join(OUT, 'index.json'), index, { pretty: false });
writeJSON(path.join(OUT, 'citations.json'), { source: index.source, citations: cites }, { pretty: false });
console.log(`${nArticles} articles, ${nParas} paragraphs, ${cites.length} Scripture citations`);
