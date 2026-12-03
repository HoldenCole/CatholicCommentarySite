// Saints of the day, from the Seventy-Three dataset:
//   saint profiles (written for that project, CC BY 4.0), their own words (public-domain translations;
//   the AI-assisted translations are left out) and the Roman Martyrology (1908 tr., public domain).
//
// Output (data/saints/):
//   s/<id>.json        – one saint: name, feast, dates, type, bio, patronages, link, quotes, author id
//   of/<MM-DD>.json    – saint ids celebrated that day in the General Roman Calendar (+ others that day)
//   mart/<MM-DD>.json  – the Roman Martyrology for that day
//   and each 1962 Mass in data/liturgy/ef/<year>.json gains `saints: [ids]` matched from its title.
//
//   node scripts/import-saints.mjs
import fs from 'node:fs';
import path from 'node:path';
import { DATA, readJSON, writeJSON } from './lib/util.mjs';
import { ensureS73, s73 } from './lib/s73.mjs';

ensureS73({ fetch: false });
const saintsData = s73('saints.json');
const quotes = s73('quotes.json').q;
const mart = s73('martyrology.json');
const ourAuthors = new Set(readJSON(path.join(DATA, 'authors.json')).authors.map((a) => a.id));
const OUT = path.join(DATA, 'saints');
fs.rmSync(OUT, { recursive: true, force: true });

const ALIASES = {
  'basil-the-great': 'basil-of-caesarea', 'gregory-nazianzen': 'gregory-of-nazianzus', 'cyprian-of-carthage': 'cyprian', 'jerome-of-stridon': 'jerome',
  'bede-the-venerable': 'bede', 'gregory-i-the-great': 'gregory-the-dialogist', 'gregory-the-great': 'gregory-the-dialogist', 'leo-i-the-great': 'leo-the-great',
  'clement-i': 'clement-of-rome', 'irenaeus-of-lyon': 'irenaeus', 'john-of-damascus': 'john-damascene', justin: 'justin-martyr', 'gregory-thaumaturgus': 'gregory-of-neocaesarea',
  methodius: 'methodius-of-olympus', 'bonaventure-of-bagnoregio': 'bonaventure', 'thomas-aquinas': 'thomas-aquinas', 'john-chrysostom': 'john-chrysostom',
  'ambrose-of-milan': 'ambrose-of-milan', 'augustine-of-hippo': 'augustine-of-hippo', 'athanasius-of-alexandria': 'athanasius-of-alexandria',
};
const slugOf = (id) => id.replace(/^a:/, '').replace(/_(bishop|priest|pope|virgin|abbot|abbess|deacon|religious|martyr|martyrs|hermit|monk|nun|doctor|king|queen|layman|laywoman)$/, '').replace(/_/g, '-');
const authorOf = (id) => { const s = slugOf(id); const a = ALIASES[s] || s; return ourAuthors.has(a) ? a : null; };

const byQuote = new Map();
for (const q of quotes) {
  if (q.xl) continue;
  if (!byQuote.has(q.s)) byQuote.set(q.s, []);
  byQuote.get(q.s).push({ t: q.t, w: q.w, l: q.l, tr: q.tr, y: q.y });
}

const typeName = saintsData.types;
const byDay = new Map();
let n = 0;
for (const s of saintsData.saints) {
  const rec = {
    id: s.id, name: s.n, feast: s.f, born: s.b || null, died: s.d || null, type: typeName[s.t] || s.t, level: s.lv, gr: !!s.grc,
    region: s.r || null, bio: s.bio, patron: s.p || [], link: s.w || null, author: authorOf(s.id), quotes: (byQuote.get(s.id) || []).slice(0, 12),
  };
  writeJSON(path.join(OUT, 's', `${s.id.replace(/[^a-z0-9_-]/gi, '_')}.json`), rec);
  if (s.f) {
    if (!byDay.has(s.f)) byDay.set(s.f, []);
    byDay.get(s.f).push({ id: s.id, gr: rec.gr, sort: s.sort ?? 9999 });
  }
  n++;
}
for (const [day, list] of byDay) {
  list.sort((a, b) => (b.gr - a.gr) || a.sort - b.sort);
  writeJSON(path.join(OUT, 'of', `${day}.json`), list.map((x) => [x.id, x.gr ? 1 : 0]));
}
// every day has a file, even one with no saint of its own (Christmas, Our Lady of the Rosary…)
for (let m = 1; m <= 12; m++) for (let d = 1; d <= new Date(2028, m, 0).getDate(); d++) {
  const f = path.join(OUT, 'of', `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}.json`);
  if (!fs.existsSync(f)) writeJSON(f, []);
}
for (const [day, entries] of Object.entries(mart.days)) writeJSON(path.join(OUT, 'mart', `${day}.json`), entries);

// 1962: match each Mass title / commemoration to a saint ("St. Francis Xavier", "Sts. Peter and Paul" …)
const norm = (x) => x.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set(['st', 'sts', 'saint', 'saints', 'and', 'the', 'of', 'bl', 'blessed', 'pope', 'bishop', 'confessor', 'martyr', 'martyrs', 'virgin', 'doctor', 'abbot', 'widow', 'priest', 'king', 'queen', 'apostle', 'apostles', 'evangelist', 'companions', 'holy', 'church', 'deacon', 'religious']);
// the 1962 books and the saints list spell some names differently
const SPELL = { theresa: 'therese', teresa: 'therese', laurence: 'lawrence', hedwige: 'hedwig', ephraem: 'ephrem', irenaeus: 'irenaeus', paschal: 'paschal', cajetan: 'cajetan', hilary: 'hilary', nicolas: 'nicholas', ignatius: 'ignatius', basil: 'basil', silvester: 'sylvester' };
// a pope's number counts ("John Paul II" is not "Sts. John & Paul", "Gregory X" not "Gregory Barbarigo")
const keyWords = (name) => norm(name).split(' ').filter((w) => (w.length > 2 || /^[ivxl]+$/.test(w)) && !STOP.has(w)).map((w) => SPELL[w] || w);
const NONE = [/\bSts\.? John (&|and) Paul\b/i]; // the Roman martyrs, not the Apostles
const ALIAS = [[/\bEphrem\b/i, 'ephrem_the_syrian_deacon'], [/\bIrenaeus\b/i, 'irenaeus_of_lyon_bishop']];
const candidates = saintsData.saints.map((s) => ({ id: s.id, words: keyWords(s.n), feast: s.f }));
function matchSaints(title, mmdd) {
  if (!/\b(st|sts|saint|bl|blessed)\b|\bpope\b/i.test(title)) return [];
  if (NONE.some((re) => re.test(title))) return []; // saints not in the list, whose names would match others
  const t = new Set(keyWords(title));
  let hits = candidates.filter((c) => c.words.length && c.words.every((w) => t.has(w)));
  // the 1962 title is often shorter than the saint's full name ("St. Augustine" for Augustine of Hippo):
  // the first name is enough when the saint's feast is kept on that very day, or within a few days
  if (!hits.length && mmdd) {
    const near = (f) => f && f.slice(0, 2) === mmdd.slice(0, 2) && Math.abs(+f.slice(3) - +mmdd.slice(3)) <= 3;
    hits = candidates.filter((c) => c.words.length && t.has(c.words[0]) && near(c.feast));
    hits.sort((a, b) => (a.feast === mmdd ? 0 : 1) - (b.feast === mmdd ? 0 : 1));
    if (hits.some((h) => h.feast === mmdd)) hits = hits.filter((h) => h.feast === mmdd);
  }
  // 1962 titles that name a saint differently, kept on another day than now
  if (!hits.length) for (const [re, id] of ALIAS) if (re.test(title)) hits = candidates.filter((c) => c.id === id);
  // prefer the most specific names (most words), at most 3
  hits.sort((a, b) => b.words.length - a.words.length);
  const out = [];
  for (const h of hits) if (!out.some((o) => o.words.every((w) => h.words.includes(w)) || h.words.every((w) => o.words.includes(w)))) out.push(h);
  return out.slice(0, 3).map((h) => h.id);
}
let efMatched = 0;
for (const f of fs.readdirSync(path.join(DATA, 'liturgy', 'ef'))) {
  if (!/^\d{4}\.json$/.test(f)) continue;
  const p = path.join(DATA, 'liturgy', 'ef', f);
  const data = readJSON(p);
  for (const [date, masses] of Object.entries(data.days)) {
    for (const m of masses) {
      const ids = [...new Set([m.title, ...(m.commemorations || [])].flatMap((t) => matchSaints(t, date.slice(5))))];
      if (ids.length) { m.saints = ids; efMatched++; } else delete m.saints;
    }
  }
  writeJSON(p, data);
}
console.log(`${n} saints, ${byDay.size} feast days, ${Object.keys(mart.days).length} martyrology days, ${[...byQuote.values()].reduce((a, q) => a + q.length, 0)} quotations; ${efMatched} 1962 Masses matched to saints`);
