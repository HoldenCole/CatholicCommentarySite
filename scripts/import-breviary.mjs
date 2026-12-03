// Import the Matins homilies of the Roman Breviary (1960 rubrics) from Divinum Officium (MIT):
// for every 1962 Missal day we have, find the Office of the day and the Father's homily on its Gospel.
//
// Output:
//   data/breviary/index.json        – [{ id, office, gospel, ranges, preacher, author, work }]
//   data/breviary/<id>.json         – { …, header, incipit, text: [paragraphs] }
//   data/liturgy/ef/<year>.json     – each Mass gains `homily: <id>` when one exists
//
//   node scripts/import-breviary.mjs [years…]
import fs from 'node:fs';
import path from 'node:path';
import { parseAlternatives, rangesOverlap } from '../src/lib/reference.js';
import { CACHE, DATA, download, readJSON, writeJSON, sleep } from './lib/util.mjs';

const RAW = 'https://raw.githubusercontent.com/DivinumOfficium/divinum-officium/master/web/www/horas/English/';
const years = process.argv.slice(2).filter((a) => /^\d{4}$/.test(a)).map(Number);
if (!years.length) for (const f of fs.readdirSync(path.join(DATA, 'liturgy', 'ef'))) if (/^\d{4}\.json$/.test(f)) years.push(+f.slice(0, 4));

// ---------------------------------------------------------------- Office files
const files = new Map();
// The English files hold only translated sections; the rules ("ex C1a") and many cross-references
// ("@Sancti/12-24:Lectio1") live in the Latin file of the same name.
async function office(file, lang = 'English') {
  const cacheKey = `${lang}/${file}`;
  if (files.has(cacheKey)) return files.get(cacheKey);
  const dest = path.join(CACHE, 'divinum-officium', lang === 'English' ? file : `${lang}/${file}`);
  let text = null;
  try {
    const existed = fs.existsSync(dest);
    await download(RAW.replace('/English/', `/${lang}/`) + file, dest);
    if (!existed) await sleep(120);
    text = fs.readFileSync(dest, 'utf8');
  } catch { text = null; }
  const sections = {};
  if (text) {
    let cur = '__head';
    sections[cur] = [];
    // a section may come twice, the second time for certain rubrics only ("[Lectio7] (nisi rubrica tridentina)"):
    // keep the text the 1960 rubrics use, never both
    const for1960 = (cond) => /nisi\s+rubrica\s+(tridentina|monastica|cisterciensis)/i.test(cond) || (!/nisi/i.test(cond) && /rubric\w*\s+(1955|196\d)/i.test(cond));
    const variant = new Set();
    let sink = null;
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\[([^\]]+)\]\s*(?:\((.*)\))?\s*$/);
      if (m) {
        cur = m[1].trim();
        const cond = (m[2] || '').trim();
        if (!cond) sink = variant.has(cur) ? [] : (sections[cur] ||= []);
        else if (for1960(cond)) { if (sections[cur] && !variant.has(cur)) sections[`${cur}~base`] = sections[cur]; sink = sections[cur] = []; variant.add(cur); }
        else sink = [];
        continue;
      }
      (sink || sections[cur]).push(line);
    }
  }
  const parsed = text ? { sections } : null;
  files.set(cacheKey, parsed);
  return parsed;
}

/** Section body with "@File:Section" references resolved. */
async function section(file, name, depth = 0) {
  const o = await office(file);
  if (!o || depth > 5) return null;
  let body = o.sections[name];
  if (!body) {
    // whole-file inheritance: a file whose head is "@Tempora/…"
    const inherit = (o.sections.__head || []).find((l) => /^@\S/.test(l));
    if (inherit) return section(`${inherit.slice(1).split(':')[0].trim()}.txt`, name, depth + 1);
    // the Latin file may say where this section comes from ("@Sancti/12-24:Lectio1")
    const latin = await office(file, 'Latin');
    const lref = (latin?.sections[name] || []).map((l) => l.trim()).find((l) => /^@\S/.test(l));
    if (lref) {
      const [f, sec] = lref.slice(1).split(':');
      return section(f ? `${f.trim()}.txt` : file, (sec || name).split(/\s/)[0].trim(), depth + 1);
    }
    // …or inherit the whole office from another day ("@Sancti/05-01" at the top of the Latin file)
    const lhead = (latin?.sections.__head || []).map((l) => l.trim()).find((l) => /^@\S/.test(l));
    if (lhead) return section(`${lhead.slice(1).split(':')[0].trim()}.txt`, name, depth + 1);
    return null;
  }
  const ref = body.find((l) => /^@\S/.test(l.trim()));
  if (ref && body.filter((l) => l.trim()).length <= 2) {
    const [f, s] = ref.trim().slice(1).split(':');
    return section(f ? `${f.trim()}.txt` : file, (s || name).split(/\s/)[0].trim(), depth + 1);
  }
  return body;
}

const clean = (lines) => lines.join('\n').replace(/\r/g, '').trim();

/** Find a homily (Gospel header + "Homily…") in lessons 7-9 or 1-3 of a file. */
async function findHomily(file, sets = [[7, 8, 9], [1, 2, 3]]) {
  for (const set of sets) {
    const first = await section(file, `Lectio${set[0]}`);
    if (!first) continue;
    // a lesson read as a commemoration begins "!Commemoration for …"; a second, 1960 variant of the lesson may follow
    let lines = first.map((l) => l.trimEnd()).filter((l) => !/^!Commemoration/i.test(l));
    const end = lines.findIndex((l) => /^&teDeum|^@:/.test(l));
    if (end > 0) lines = lines.slice(0, end);
    const sep = lines.indexOf('_');
    const head = lines.slice(0, sep > 0 ? sep : 0);
    const cite = head.find((l) => l.startsWith('!'));
    if (sep < 0 || !cite || !/gospel/i.test(head[0] || '')) continue;
    const after = lines.slice(sep + 1);
    const preacher = (after[0] || '').trim();
    if (!/homily|sermon|treatise|exposition|book|commentary|tract/i.test(preacher)) continue;
    const work = after[1]?.startsWith('!') ? after[1].slice(1).trim() : '';
    const body = after.slice(work ? 2 : 1);
    const text = [clean(body)];
    for (const n of set.slice(1)) {
      const s = await section(file, `Lectio${n}`);
      if (!s || s.some((l) => /^!Commemoration/i.test(l.trim()))) break; // another day's homily, read as a commemoration
      const t = clean(s.filter((l) => !l.startsWith('&') && !l.startsWith('$')));
      if (!t || /^(From the|Continuation|Lesson from|The Lesson)/.test(t)) break;
      text.push(t);
    }
    return {
      header: head[0].trim(),
      gospel: cite.slice(1).trim().replace(/\.$/, ''),
      incipit: head.filter((l) => l && !l.startsWith('!')).slice(1).join(' ').trim(),
      preacher,
      work,
      text: text.join('\n\n').replace(/^!.*$/gm, '').replace(/^&\w+.*$/gm, '').replace(/\n{3,}/g, '\n\n').trim(),
    };
  }
  return null;
}

/** The Fathers' reading at the second nocturn (lessons 4-6), on days whose Office has no homily on the Gospel
 *  (the Triduum, All Souls): "From the Treatise of St. Augustine … Upon the Psalms" */
async function findReading(file) {
  const first = await section(file, 'Lectio4');
  if (!first) return null;
  const lines = first.map((l) => l.trimEnd()).filter((l) => l && !l.startsWith('&') && !l.startsWith('$'));
  const heading = lines[0] || '';
  if (!/^From (the|a) .*(St\.|Saint|Blessed|Pope)/i.test(heading)) return null;
  let work = lines[1]?.startsWith('!') ? lines[1].slice(1).trim() : '';
  const text = [clean(lines.slice(work ? 2 : 1))];
  // "Cap. 2 & 3" alone: name the book from the heading ("… on the Care for the Deceased")
  const named = heading.match(/,\s*(on|upon)\s+(the\s+.+)$/i);
  if (/^Cap\./i.test(work) && named) work = `On ${named[2]}, ch. ${work.replace(/^Cap\.\s*/i, '').replace(/\s*&\s*/g, '–')}`;
  for (const n of [5, 6]) {
    const s2 = await section(file, `Lectio${n}`);
    if (!s2) break;
    const t = clean(s2.filter((l) => !l.startsWith('&') && !l.startsWith('$') && !l.startsWith('!')));
    if (!t || /^(From the|Continuation|Lesson from|The Lesson)/.test(t)) break;
    text.push(t);
  }
  // "On Psalm liv, 1" names the psalm it expounds (Vulgate numbering)
  const ps = work.match(/Psalm\s+([ivxlc]+)\b/i);
  const roman = (x) => x.toLowerCase().split('').reduce((acc, ch, i, a) => { const v = { i: 1, v: 5, x: 10, l: 50, c: 100 }[ch]; const nx = { i: 1, v: 5, x: 10, l: 50, c: 100 }[a[i + 1]] || 0; return acc + (v < nx ? -v : v); }, 0);
  return {
    kind: 'reading', header: heading, gospel: ps ? `Psalm ${roman(ps[1])}` : '', incipit: '',
    preacher: heading.replace(/^From (the|a)\s+/i, ''), work,
    text: text.join('\n\n').replace(/^!.*$/gm, '').replace(/\n{3,}/g, '\n\n').trim(),
  };
}

/** "vide C4a" style rules point to the Common of saints for the lessons. */
async function commonOf(file) {
  const rules = [...((await office(file))?.sections.Rule || []), ...((await office(file, 'Latin'))?.sections.Rule || [])].join(' ');
  const m = rules.match(/(?:vide|ex)\s+(C\d+[a-z]?)/i);
  return m ? `Commune/${m[1]}.txt` : null;
}

/** Map a Missalemeum proper id to Divinum Officium office files to try, in order. */
function officeFiles(id) {
  const [kind, key] = id.split(':');
  // "Quad6-0r" (1960 rubrics variant) holds little more than a title: fall back to "Quad6-0"
  if (kind === 'tempora') return key.endsWith('r') ? [`Tempora/${key}.txt`, `Tempora/${key.slice(0, -1)}.txt`] : [`Tempora/${key}.txt`];
  if (kind === 'sancti') {
    const base = key.replace(/m\d$/, '').replace(/[a-z]$/, '');
    return [`Sancti/${key}.txt`, `Sancti/${base}.txt`];
  }
  return [];
}

// ---------------------------------------------------------------- authors
const PREACHERS = [
  [/gregory.*(pope|great)|pope st\.? gregory|st\.? gregory,? pope/i, 'gregory-the-dialogist'],
  [/gregory.*nyssa/i, 'gregory-of-nyssa'], [/gregory.*nazian/i, 'gregory-of-nazianzus'],
  [/augustine/i, 'augustine-of-hippo'], [/bede/i, 'bede'], [/ambrose/i, 'ambrose-of-milan'], [/jerome/i, 'jerome'],
  [/chrys?t?ostom/i, 'john-chrysostom'], [/chrysologus/i, 'peter-chrysologus'], [/leo/i, 'leo-the-great'],
  [/hilary/i, 'hilary-of-poitiers'], [/origen/i, 'origen-of-alexandria'], [/bernard/i, 'bernard-of-clairvaux'],
  [/maximus/i, 'maximus-of-turin'], [/cyril.*alexandria/i, 'cyril-of-alexandria'], [/cyril.*jerusalem/i, 'cyril-of-jerusalem'],
  [/john damascene|damascus/i, 'john-damascene'], [/basil/i, 'basil-of-caesarea'], [/athanasius/i, 'athanasius-of-alexandria'],
  [/fulgentius/i, 'fulgentius-of-ruspe'], [/bonaventure/i, 'bonaventure'], [/anselm/i, 'anselm-of-canterbury'],
  [/cyprian/i, 'cyprian'], [/eusebius/i, 'eusebius-of-caesarea'], [/remigius/i, 'remigius-of-rheims'],
  [/thomas aquinas/i, 'thomas-aquinas'], [/ephrem/i, 'ephrem-the-syrian'], [/isidore/i, 'isidore-of-seville'],
  // later saints, added to the author list by config/authors.mjs (EXTRA_AUTHORS)
  [/bellarmine/i, 'robert-bellarmine'], [/francis de sales/i, 'francis-de-sales'], [/canisius/i, 'peter-canisius'],
  [/albert the great/i, 'albert-the-great'], [/germain|germanus/i, 'germanus-of-constantinople'], [/paulinus/i, 'paulinus-of-nola'],
];
const authorFor = (preacher) => {
  for (const [re, id] of PREACHERS) if (re.test(preacher)) return id;
  return null;
};
/** "A Homily by St. Robert Bellarmine, Bishop" -> "St. Robert Bellarmine, Bishop" */
const preacherName = (p) => p.replace(/^(a\s+)?(homily|sermon|treatise|exposition|commentary|tract|book)\s+(by|of|from)\s+(the\s+)?/i, '').replace(/[.(]+$/, '').trim();

// ---------------------------------------------------------------- run
const out = new Map(); // office file -> homily record
let days = 0, withHomily = 0;
for (const y of years) {
  const p = path.join(DATA, 'liturgy', 'ef', `${y}.json`);
  const data = readJSON(p);
  for (const masses of Object.values(data.days)) {
    days++;
    let found = false;
    for (const m of masses) {
      delete m.homily;
      let rec = null;
      // Several Masses on one day (Christmas: m1 night, m2 dawn, m3 day) each have their own homily:
      // lessons 7, 8 and 9 of Matins comment on the three Gospels in turn.
      const nth = +(m.id.split(':')[1]?.match(/m([1-3])$/)?.[1] || 0);
      for (const f of officeFiles(m.id)) {
        const key = nth ? `${f}#${nth}` : f;
        if (out.has(key)) { rec = out.get(key); break; }
        let h = nth ? await findHomily(f, [[6 + nth]]) : null;
        if (!h) h = await findHomily(f);
        if (!h) {
          const common = (await office(f)) && (await commonOf(f));
          if (common) h = await findHomily(common);
        }
        if (h) {
          const alts = parseAlternatives(h.gospel, { scheme: 'vulgate' });
          rec = { id: key.replace(/\.txt/, '').replace(/[^A-Za-z0-9]+/g, '-').toLowerCase(), office: f, ...h, preacherName: preacherName(h.preacher), ranges: alts[0]?.ranges || [], author: authorFor(h.preacher) };
          out.set(key, rec);
          break;
        }
      }
      // a weekday that keeps the Sunday's Mass after a feast took the Sunday (the week after Trinity): the Sunday's
      // homily is read as a commemoration in the ninth lesson of the feast
      if (!rec && /^tempora:[^:]+a(:|$)/.test(m.id)) {
        const f = `Tempora/${m.id.split(':')[1].slice(0, -1)}.txt`;
        const key = `${f}#c9`;
        if (out.has(key)) rec = out.get(key);
        else {
          // (under the 1960 rubrics the ninth lesson finishes the feast's homily; the Sunday's is the older text)
          const h = (await findHomily(f, [['9~base']])) || (await findHomily(f, [[9]]));
          if (h) {
            const alts = parseAlternatives(h.gospel, { scheme: 'vulgate' });
            rec = { id: key.replace(/\.txt/, '').replace(/[^A-Za-z0-9]+/g, '-').toLowerCase(), office: f, ...h, preacherName: preacherName(h.preacher), ranges: alts[0]?.ranges || [], author: authorFor(h.preacher) };
            out.set(key, rec);
          }
        }
      }
      // no homily on the Gospel at all (the Triduum, All Souls): the Fathers' reading of the second nocturn
      if (!rec) for (const f of officeFiles(m.id)) {
        const key = `${f}#n2`;
        if (out.has(key)) { rec = out.get(key); break; }
        const h = await findReading(f);
        if (h) {
          const alts = h.gospel ? parseAlternatives(h.gospel, { scheme: 'vulgate' }) : [];
          rec = { id: key.replace(/\.txt/, '').replace(/[^A-Za-z0-9]+/g, '-').toLowerCase(), office: f, ...h, preacherName: preacherName(h.preacher), ranges: alts[0]?.ranges || [], author: authorFor(h.preacher) };
          out.set(key, rec);
          break;
        }
      }
      if (rec) { m.homily = rec.id; delete m.homilyFrom; found = true; }
      else delete m.homilyFrom;
    }
    if (found) withHomily++;
  }
  writeJSON(p, data);
  process.stdout.write(`  ${y} done\n`);
}

// Masses still without a homily whose Gospel is read on another day with a homily on exactly that passage
// (the days within the Christmas octave and the Saturday Masses of Our Lady): that homily, marked as borrowed
{
  const same = (a, b) => a.length && a.length === b.length && a.every((r, i) => r.book === b[i].book && r.start.join() === b[i].start.join() && r.end.join() === b[i].end.join());
  const recs = [...out.values()].filter((r) => r.kind !== 'reading' && r.ranges.length);
  // the day whose own Office has the homily, by its title in our calendar
  const owner = new Map();
  for (const y of years) for (const masses of Object.values(readJSON(path.join(DATA, 'liturgy', 'ef', `${y}.json`)).days)) for (const m of masses) if (m.homily && !owner.has(m.homily)) owner.set(m.homily, m.title);
  let borrowed = 0, replaced = 0;
  for (const y of years) {
    const p = path.join(DATA, 'liturgy', 'ef', `${y}.json`);
    const data = readJSON(p);
    for (const masses of Object.values(data.days)) for (const m of masses) {
      const g = (m.sections || []).find((x) => x.label === 'Gospel');
      const cite = (g?.en || '').match(/\*([^*]+)\*/)?.[1]?.trim().replace(/[.;,]+$/, '');
      if (!cite) continue;
      const ranges = parseAlternatives(cite.replace(/^Joann/, 'John').replace(/^Luc\b/, 'Luke'), { scheme: 'vulgate' })[0]?.ranges || [];
      if (!ranges.length) continue;
      // the Office's own homily may be on another Gospel (a saint's Mass from one Common, the Office from another):
      // a homily on this Mass's own Gospel, read on another day, is the better one
      const own = m.homily && [...out.values()].find((r) => r.id === m.homily);
      if (own && (!own.ranges.length || own.ranges.some((a) => ranges.some((b) => rangesOverlap(a, b))))) continue;
      const rec = recs.find((r) => same(r.ranges, ranges));
      if (!rec || rec.id === m.homily) continue;
      if (own) replaced++;
      m.homily = rec.id;
      m.homilyFrom = owner.get(rec.id) || '';
      borrowed++;
    }
    writeJSON(p, data);
  }
  console.log(`${borrowed} Masses given the homily on the same Gospel from another day's Office (${replaced} in place of their own Office's homily on another Gospel)`);
}

const dir = path.join(DATA, 'breviary');
// a run for some years only (node scripts/import-breviary.mjs 2027) keeps the homilies the other years use;
// a full run starts afresh
const partial = process.argv.slice(2).some((a) => /^\d{4}$/.test(a));
const ids = new Set([...out.values()].map((r) => r.id));
const kept = partial && fs.existsSync(path.join(dir, 'index.json')) ? readJSON(path.join(dir, 'index.json')).homilies.filter((h) => !ids.has(h.id)) : [];
if (!partial) fs.rmSync(dir, { recursive: true, force: true });
const index = [...kept];
for (const r of out.values()) {
  writeJSON(path.join(dir, `${r.id}.json`), r);
  index.push({ id: r.id, office: r.office, gospel: r.gospel, ranges: r.ranges, preacher: r.preacherName, author: r.author, work: r.work, ...(r.kind ? { kind: r.kind } : {}) });
}
writeJSON(path.join(dir, 'index.json'), { source: 'Divinum Officium (MIT) – Roman Breviary, Matins', homilies: index }, { pretty: true });
const unmatched = index.filter((h) => !h.author).map((h) => h.preacher);
console.log(`${days} days, ${withHomily} with a Matins homily; ${index.length} distinct homilies; ${index.filter((h) => !h.ranges.length).length} without parsed Gospel; preachers not linked: ${[...new Set(unmatched)].slice(0, 12).join(' | ')}`);
