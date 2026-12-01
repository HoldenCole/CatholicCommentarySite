// The Catechism paragraphs for each Sunday and holy day, from Appendix I of the Homiletic Directory
// (Congregation for Divine Worship, 2014): "paragraphs in the Catechism of the Catholic Church that resonate with
// the biblical readings for Sundays and holy days". Only the paragraph numbers and their short themes are kept;
// the site links each paragraph to the Catechism on vatican.va.
//
// Output: data/liturgy/ccc-sundays.json  { "<LitCal key>|<A|B|C|*>": [[[first, last], …], theme], … }
//   node scripts/import-homiletic.mjs
import fs from 'node:fs';
import path from 'node:path';
import { CACHE, DATA, fetchRetry, writeJSON } from './lib/util.mjs';

const URL = 'https://www.vatican.va/roman_curia/congregations/ccdds/documents/rc_con_ccdds_doc_20140629_direttorio-omiletico_en.html';
const file = path.join(CACHE, 'vatican', 'homiletic.html');
if (!fs.existsSync(file)) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, await (await fetchRetry(URL)).text());
}
let t = fs.readFileSync(file, 'utf8')
  .replace(/<(br|\/p|\/div|\/h\d|\/li|\/tr)[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;| /g, ' ').replace(/&#8217;|&rsquo;/g, '’').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16)))
  .replace(/[ \t\r]+/g, ' ');
const start = t.indexOf('CYCLE A');
t = t.slice(start, t.indexOf('Appendix II', start));

const ORD = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth'];
function ordinal(word) {
  const w = word.toLowerCase();
  const i = ORD.findIndex((o) => o.toLowerCase() === w);
  if (i > 0) return i;
  const m = w.match(/^(twenty|thirty)-(\w+)$/);
  if (m) return (m[1] === 'twenty' ? 20 : 30) + ORD.findIndex((o) => o.toLowerCase() === (m[2] === 'first' ? 'first' : m[2]));
  return { twentieth: 20, thirtieth: 30 }[w] || null;
}
function keyOf(head) {
  const h = head.replace(/:.*$/, '').replace(/\s+/g, ' ').replace(/(\w)Sunday/, '$1 Sunday').replace(/Sunday in(\w)/, 'Sunday in $1').trim();
  let m;
  if ((m = h.match(/^([\w-]+) Sunday of Advent$/))) return `Advent${ordinal(m[1])}`;
  if ((m = h.match(/^([\w-]+) Sunday of Lent$/))) return `Lent${ordinal(m[1])}`;
  if ((m = h.match(/^([\w-]+) Sunday of Easter$/))) return `Easter${ordinal(m[1])}`;
  if ((m = h.match(/^([\w-]+) Sunday in Ordinary Time$/))) return `OrdSunday${ordinal(m[1])}`;
  const fixed = [
    [/Christmas/, 'Christmas'], [/Holy Family/, 'HolyFamily'], [/Mother of God/, 'MaryMotherOfGod'], [/after the Nativity/, 'ChristmasSunday2'],
    [/Epiphany/, 'Epiphany'], [/Baptism of the Lord/, 'BaptismLord'], [/Palm Sunday/, 'PalmSun'], [/Lord’s Supper/, 'HolyThurs'], [/Passion of the Lord/, 'GoodFri'],
    [/Easter Sunday/, 'Easter'], [/Ascension/, 'Ascension'], [/Pentecost/, 'Pentecost'], [/Holy Trinity/, 'Trinity'], [/Body and Blood/, 'CorpusChristi'],
    [/Sacred Heart/, 'SacredHeart'], [/Christ the King/, 'ChristKing'], [/Saint Joseph/, 'StJoseph'], [/Peter and Paul/, 'StsPeterPaulAp'],
    [/Assumption/, 'Assumption'], [/All Saints/, 'AllSaints'], [/Immaculate Conception/, 'ImmaculateConception'],
  ];
  for (const [re, k] of fixed) if (re.test(h)) return k;
  return null;
}
/** "668-677, 769" -> [[668,677],[769,769]]; "1427-29" -> [[1427,1429]] */
function ranges(s) {
  return s.split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
    const [a, b] = x.split(/[-–]/).map((n) => n.trim());
    const A = +a;
    if (!b) return [A, A];
    const B = b.length < a.length ? +(a.slice(0, a.length - b.length) + b) : +b;
    return [A, B];
  }).filter(([a, b]) => a > 0 && b >= a && b <= 2865);
}

const out = {};
let cycle = null, key = null, unknown = [];
for (const raw of t.split('\n')) {
  const line = raw.trim();
  if (!line) continue;
  let m;
  if ((m = line.match(/^CYCLE ([ABC])$/))) { cycle = m[1]; continue; }
  if (/^OTHER HOLY DAYS$/.test(line)) { cycle = '*'; continue; }
  if ((m = line.match(/^CCC ([\d ,\-–]+):?\s*(.*)$/))) {
    if (!key) continue;
    (out[`${key}|${cycle}`] ||= []).push([ranges(m[1]), m[2].trim()]);
    continue;
  }
  key = keyOf(line.replace(/^\w+ \d+:\s*/, ''));
  if (!key) unknown.push(line);
}
writeJSON(path.join(DATA, 'liturgy', 'ccc-sundays.json'), { source: `Homiletic Directory (2014), Appendix I: ${URL}`, days: out }, { pretty: false });
console.log(`${Object.keys(out).length} Sundays and holy days, ${Object.values(out).reduce((n, l) => n + l.length, 0)} themes${unknown.length ? `; unrecognised headings: ${unknown.join(' | ')}` : ''}`);
