// Dom Prosper Guéranger, O.S.B., The Liturgical Year (tr. Laurence Shepherd and the Benedictines of Stanbrook;
// 15 vols., editions of 1900–1912; public domain), from the Internet Archive scans V01…V15TheLiturgicalYear.
//
// The OCR text is cleaned (page numbers, broken words) and cut into chapters by the running heads at the top of
// each page ("DEC. 7. ST. AMBROSE.", "WEDNESDAY, FOURTH WEEK OF LENT"); each chapter is keyed to a day of the
// 1962 calendar by src/lib/gueranger-keys.js (a date "12-07" for the saints, a seasonal key for the rest).
//
// Output (committed): data/gueranger/chapters.json  [{ id, key, title, vol, paras: [text | "## heading"] }]
//   node scripts/import-gueranger.mjs
import fs from 'node:fs';
import path from 'node:path';
import { gKey } from '../src/lib/gueranger-keys.js';
import { englishColumns, lang } from './lib/latin-english.mjs';

// misread dates ("June 1 3.", "Nov. 80.") and feasts the 1962 calendar keeps on another day than Guéranger's
const KEY_FIX = new Proxy({}, { get: (_, k) => {
  const [key, title = ''] = String(k).split('|');
  if (key === '06-01' && /Anthony of Padua/i.test(title)) return '06-13';
  if (key === '11-80') return '11-30';
  if (key === '05-01' && /Philip/i.test(title)) return '05-11';
  if (key === '07-05' && /Cyril/i.test(title)) return '07-07';
  if (key === '10-17' && /Hedwig/i.test(title)) return '10-16';
  if (key === '05-26' && /Gregory the Seventh/i.test(title)) return '05-25';
  return undefined;
} });
import { CACHE, DATA, fetchRetry, writeJSON } from './lib/util.mjs';

const DIR = path.join(CACHE, 'gueranger');
const VOLS = Array.from({ length: 15 }, (_, i) => String(i + 1).padStart(2, '0'));
const VOL_TITLE = ['Advent', 'Christmas I', 'Christmas II', 'Septuagesima', 'Lent', 'Passiontide and Holy Week', 'Paschal Time I', 'Paschal Time II', 'Paschal Time III', 'Time after Pentecost I', 'Time after Pentecost II', 'Time after Pentecost III', 'Time after Pentecost IV', 'Time after Pentecost V', 'Time after Pentecost VI'];

async function volume(v) {
  const file = path.join(DIR, `${v}.txt`);
  if (!fs.existsSync(file)) {
    fs.mkdirSync(DIR, { recursive: true });
    const id = `V${v}TheLiturgicalYear`;
    fs.writeFileSync(file, await (await fetchRetry(`https://archive.org/download/${id}/${id}_djvu.txt`)).text());
  }
  return fs.readFileSync(file, 'utf8');
}

// a running head: capitals with the page number before or after it
const HEAD = /^(\d{1,4}\s+)?([A-Z][A-Z0-9 ,.'’"“”&()-]{5,}?)\.?(\s+\d{1,4})?$/;
const isHead = (l) => HEAD.test(l) && (/^\d{1,4}\s/.test(l) || /\s\d{1,4}$/.test(l));
const label = (l) => l.replace(/^\d{1,4}\s+/, '').replace(/\s+\d{1,4}$/, '').replace(/[.,]+$/, '').trim();
// sub-headings inside a chapter (kept as headings, never a new chapter)
const SUBHEAD = /^(LET US PRAY|PRAYER|HYMN|SEQUENCE|ANTIPHON|RESPONSORY|RESPONSE|OFFERTORY|COMMUNION|POSTCOMMUNION|COLLECT|SECRET|EPISTLE|LESSON|GOSPEL|GRADUAL|TRACT|ALLELUIA|INTROIT|PREFACE|CAPITULUM|CONTESTATION|PSALM|CANTICLE|THE ORDINARY|ORDINARY OF|IN THE |AT |FOR THE |FROM THE |OF THE |THE SAME DAY|PRACTICE|MYSTERY|HISTORY|MORNING|NIGHT|EVENING|BEFORE|AFTER|ACT OF|SUPPLICATION|GENERAL|VERSICLE|LITANY|ANTHEM)/;

const STOP = new Set('the of and to in that is a his he which for with as this by it be was not are from her him our we they their on at all who but have so us shall will these into when what you thou thy may has its them were had then there or an i my me'.split(' '));
/** share of common English words (the Latin of the parallel columns has almost none) */
const english = (p) => { const ws = p.toLowerCase().match(/[a-z]+/g) || []; return ws.length ? ws.filter((w) => STOP.has(w)).length / ws.length : 0; };
const MONTH_NAMES = 'January|February|March|April|May|June|July|August|September|October|November|December';
const SKIP_WORDS = new Set('saint saints st the of and martyr martyrs bishop confessor virgin pope abbot doctor church queen king widow apostle apostles evangelist commemoration'.split(' '));
const sig = (s) => new Set((s.toLowerCase().match(/[a-z]+/g) || []).filter((w) => w.length > 2 && !SKIP_WORDS.has(w)));

// ---------------------------------------------------------------- contents and pages
const SUBPART = /^(Mass|Vespers|First Vespers|Second Vespers|Matins|Lauds|Compline|Prime|Tierce|Sext|None|The Office|Procession|Blessing|Office of|Vespers of the Dead|Morning|Evening|Night|Mass of|Benediction|Litany|Hymn|Prayer)\b/i;
const WEEKDAY = /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)\b/i;

/** The contents: [{ title, page }] in order, wrapped titles joined, weekdays given their week ("Tuesday" → "Tuesday of the first week of Lent") */
function contents(raw) {
  const startIdx = raw.findIndex((l) => /^CONTENTS\b/i.test(l));
  if (startIdx < 0) return { entries: [], end: 0 };
  const entries = [];
  let buf = '', end = startIdx, prose = 0;
  for (let i = startIdx + 1; i < Math.min(raw.length, startIdx + 1500); i++) {
    const l = raw[i];
    if (!l || /^(PAGE|PAdK|Page|HAPTBR PAGE|CHAPTER PAGE|[ivxl]+ CONTENTS\.?|CONTENTS\.?( [IVXL]+)?)$/i.test(l)) continue;
    const m = l.match(/^(.*?)[\s.,…]*\b(\d{1,4})\s*$/);
    if (m && m[1].length > 1) {
      // (a word broken at the line end, "Saint Saturni- / nus", is joined again)
      const title = (/[a-z]-$/.test(buf) && /^[a-z]/.test(m[1]) ? `${buf.slice(0, -1)}${m[1]}` : `${buf.replace(/-$/, "")} ${m[1]}`).replace(/,?-r-/g, ' — ').replace(/[\s.,—–-]+$/, '').replace(/\s+/g, ' ').trim()
        .replace(/^.*?\b(?:PA[GOD][EK]|Page)\s+/, '') // "vii PAGE The Second Sunday…"
        .replace(/^(?:[A-Z]{2,}[A-Z.,'’]*\s+)+(?=[A-Z][a-z])/, '') // "PROPER OF THE TIME The First Sunday…"
        .replace(/^(?:[ivxlc]+\.?\s+)(?=[A-Z])/, '');
      buf = '';
      entries.push({ title, page: +m[2] });
      end = i; prose = 0;
      continue;
    }
    if (l.length > 70 && /[a-z]{4,} [a-z]{3,} [a-z]{3,}/.test(l)) { if (++prose > 4) break; } // the body has begun
    buf = (/[a-z]-$/.test(buf) && /^[a-z]/.test(l) ? `${buf.slice(0, -1)}${l}` : `${buf} ${l}`).trim();
    if (buf.length > 200) buf = '';
  }
  // a synopsis followed by the day ("… On schism. Fifth Sunday"): keep the day; "Fifth Sunday" takes the season of the entries around it
  let season = null;
  for (const e of entries) {
    const tail = e.title.match(/(?:^|[.;?!—)]\s*)((?:The )?[A-Z][a-z]+(?:-[A-Za-z]+)? "?Sunday(?: (?:of|after|in) (?:the )?[A-Z][a-z]+)?)$/);
    if (e.title.length > 45 && tail) e.title = tail[1].replace(/"/g, '');
    const sm = e.title.match(/(after Pentecost|after (?:the )?Epiphany|of Advent|of Lent|after Easter)/i);
    if (sm) season = sm[1];
    // (only a numbered Sunday: "Septuagesima Sunday" is no Sunday "after the Epiphany")
    else if (/^(?:The )?[A-Z][a-z]+(?:-[A-Za-z]+)? Sunday$/.test(e.title) && !/^(?:The )?(?:Septuagesima|Sexagesima|Quinquagesima|Passion|Palm|Low|Easter|Trinity|Whit|Pentecost)\b/.test(e.title) && season) e.title = `${e.title} ${season}`;
  }
  // weekdays listed bare after a full entry inherit its week
  let ctx = null;
  for (const e of entries) {
    const full = e.title.match(/(?:of|in) the (\w+) week of (\w+)/i) || e.title.match(/in (Passion|Holy|Easter) Week/i);
    if (full) ctx = full[2] ? `of the ${full[1]} week of ${full[2]}` : `in ${full[1]} Week`;
    else if (WEEKDAY.test(e.title) && ctx && !/week|octave|after|before|within/i.test(e.title)) e.title = `${e.title.match(WEEKDAY)[1]} ${ctx}${/ember/i.test(e.title) ? ' (Ember Day)' : ''}`;
    if (/Ember/i.test(e.title) && !/Advent|Lent|September|Pentecost/i.test(e.title) && ctx) e.title = `${e.title} of ${ctx.match(/(Advent|Lent|Pentecost)/i)?.[1] || ''}`.trim();
    if (/Sunday/i.test(e.title) && !full) ctx = /Advent|Lent/i.test(e.title) ? `of the week of ${e.title.match(/Advent|Lent/i)[0]}` : null;
  }
  return { entries, end };
}

function chaptersOf(v, text) {
  let raw = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => !/^Digitized\s+by|^Google$/i.test(l));
  // the work ends at "END OF CHRISTMAS." (the publisher's list and the library's slip after it are no chapter's)
  const fin = raw.findIndex((l, i) => i > raw.length * 0.8 && (/^[BE]ND OF\b.*\b(VOLUME|CHRISTMAS|ADVENT|LENT|SEPTUAGESIMA|PASSIONTIDE|TIME|PENTECOST)\b/.test(l) || /^(A FINE IS INCURRED|THE BORROWER WILL BE)\b/.test(l)));
  if (fin > 0) raw = raw.slice(0, fin);
  const vocab = new Map();
  for (const l of raw) for (const w of l.toLowerCase().match(/[a-z]+/g) || []) vocab.set(w, (vocab.get(w) || 0) + 1);
  const { entries, end } = contents(raw);
  // days: entries with a key; the sub-parts (Mass, Vespers…) stay with their day
  const days = [];
  // a day named inside a garbled contents line ("The Evening, ibid. Good Friday, The Night Office…")
  const INNER = /(Passion Sunday|Palm Sunday|Good Friday|Holy Saturday|Easter Sunday|Low Sunday|Trinity Sunday|Whit ?Sunday|(?:First|Second|Third|Fourth|Fifth|Sixth) Sunday after (?:Easter|Pentecost|the Epiphany|Epiphany)|(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday) (?:in|of) (?:Passion|Holy|Easter|Whitsun) Week|(?:The )?Holy Name of Jesus|(?:Feast of )?the Most Holy Trinity)/i;
  for (const e of entries) {
    if (SUBPART.test(e.title) && days.length && !INNER.test(e.title)) continue;
    let key = gKey(e.title.replace(/^([A-Za-z]+)\s+(\d{1,2})\.?\s*\d?\s*[^A-Za-z0-9]*/, '$1 $2 '));
    if (!key) { const m = e.title.match(INNER); if (m) { key = gKey(m[1]); if (key) e.title = m[1]; } }
    days.push({ ...e, key });
  }
  // the page of every body line, from the printed page numbers (alone on a line or in a running head)
  const pageOf = new Array(raw.length).fill(0);
  let page = 0;
  for (let i = end + 1; i < raw.length; i++) {
    const l = raw[i];
    const m = l.match(/^(\d{1,4})$/) || l.match(/^(\d{1,4})\s+[A-Z]/) || l.match(/[A-Z.]\s+(\d{1,4})$/);
    // accept the next page number, or resynchronise after a run of pages the OCR missed (confirmed by the following number)
    if (m) {
      const n = +m[1];
      if (n > page && n - page <= 3) page = n;
      else if (n > page && n - page <= 40) {
        const after = raw.slice(i + 1, i + 160).map((x) => (x.match(/^(\d{1,4})$/) || x.match(/^(\d{1,4})\s+[A-Z]/) || x.match(/[A-Z.]\s+(\d{1,4})$/))?.[1]).filter(Boolean).map(Number);
        if (after.some((x) => x > n && x - n <= 3)) page = n;
      }
    }
    pageOf[i] = page;
  }
  const dateLine = new Map();
  for (let i = end + 1; i < raw.length; i++) {
    if (!/^(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}$/.test(raw[i])) continue;
    // (only where the saint's title follows: a date alone may also be a running head)
    if (!raw.slice(i + 1, i + 5).some((x) => /^(SAINT|SAINTS|ST\.|SS\.|THE|OUR|BLESSED)\s[A-Z .,'’—-]{4,}$/.test(x))) continue;
    const k = gKey(raw[i]);
    if (k && !dateLine.has(k)) dateLine.set(k, i);
  }
  const out = [];
  const starts = []; // the first line of each chapter found through the contents
  const ends = []; // and the line after its last
  const cuts = []; // the next day's running heads that ended a chapter: where that day begins
  days.forEach((d, k) => {
    if (!d.key) return;
    const last = days.slice(k + 1).find((x) => x.page > d.page)?.page ?? Infinity;
    // the chapter's first page rarely has a running head (its number is missed): start at its title on the page before
    const words = sig(d.title);
    let from = raw.findIndex((l, i) => i > end && pageOf[i] >= d.page);
    // the day's date alone at the head of its first page ("August 23") is surer than page numbers the scan misread
    const dated = dateLine.get(d.key);
    if (dated != null && (from < 0 || Math.abs(dated - from) < 3000)) from = dated;
    // a page the body never reaches (the contents misread): leave the day to the search for its heading below
    if (from < 0) return;
    if (from > 0 && words.size) {
      for (let i = from - 1; i > end && pageOf[i] >= d.page - 3 && from - i < 500; i--) {
        const w = sig(raw[i]);
        // (the title may carry its page number, misread: "EASTER SUNDAY 1" for 113)
        if (/^[A-Z][A-Z .,'’—-]{4,}(?:\s+[\dIlO]{1,4})?$/.test(raw[i]) && [...words].filter((x) => w.has(x)).length >= Math.min(2, words.size)) { from = i; }
      }
    }
    const lines = [];
    starts.push(Math.max(from, end + 1));
    let i = Math.max(from, end + 1);
    // (where the page numbers are already past the next day's, the next date line ends the chapter)
    const stop = dated != null && from === dated && pageOf[i] >= last ? Infinity : last;
    for (const from0 = i; i < raw.length && pageOf[i] < stop && (stop !== Infinity || i - from0 < 4000); i++) {
      // when the next day's page number was misread, its date line or running head still ends this one
      const l = raw[i];
      if (lines.length > 40 && /^(January|February|March|April|May|June|July|August|September|October|November|December|JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)\.?\s+\d{1,2}\b\.?(\s*$|\s+[A-Z]{2,}.*)/.test(l)) {
        const k = gKey(l);
        // (unless it names this day's saint: "MAY 26. ST. BERNARDIN" is a misread running head of May 20)
        const own = [...sig(l.replace(/^[A-Za-z]+\.?\s+\d{1,2}\b\.?/, ''))].filter((x) => words.has(x) && !/^(saint|st|blessed|martyr|martyrs|bishop|confessor|doctor|church|pope|virgin|abbot)$/.test(x)).length;
        if (k && /^\d/.test(k) && /^\d/.test(d.key) && k > d.key && !own) { cuts.push({ key: k, at: i, title: titleCase(l.replace(/^(\S+\s+\d{1,2}\b.*?\S)\s+\d{1,4}\s*$/, '$1').replace(/\.$/, '')) }); break; }
      }
      lines.push(l);
    }
    ends.push(i);
    const paras = paragraphs(lines, vocab);
    if (paras.filter((p) => !p.startsWith('## ')).join(' ').length > 400) out.push({ vol: +v, key: d.key, title: d.title, paras, at: starts[starts.length - 1], to: i });
  });
  // days the contents did not yield: their own heading in the body ("PASSION SUNDAY", "SECOND SUNDAY AFTER EASTER"),
  // running to the next chapter
  const have = new Set(out.map((c) => c.key));
  const found = [];
  // a day's first page, in some volumes, opens with its date alone ("March 9"): the surest start
  for (let i = end + 1; i < raw.length; i++) {
    const m = raw[i].match(/^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2})$/);
    const k = m && gKey(raw[i]);
    if (!k || have.has(k) || found.some((f) => f.key === k)) continue;
    // inside a chapter the contents gave ("February 25" in St. Mathias's, for leap years): not a day of its own
    if (starts.some((a, n) => a <= i && i < ends[n])) continue;
    const head = raw.slice(i + 1, i + 6).find((x) => /^[A-Z][A-Z .,'’—-]{6,}$/.test(x) && !/^(SEPTUAGESIMA|LENT|PASSIONTIDE|PASCHAL TIME|TIME AFTER PENTECOST|ADVENT|CHRISTMAS)\b/.test(x));
    // a misread date ("February 28" for 23) on a day the contents already gave
    const hw = sig(head || '');
    if (hw.size && out.some((c) => [...sig(c.title)].filter((x) => hw.has(x) && !/^(saint|st|blessed|martyr|martyrs|bishop|confessor|doctor|church|pope|virgin|abbot|apostle)$/.test(x)).length)) continue;
    found.push({ key: k, at: i, exact: true, title: titleCase(`${raw[i]}. ${head || ''}`.replace(/[. ]+$/, '')) });
  }
  for (let i = end + 1; i < raw.length; i++) {
    const l = raw[i];
    const dated = /^(JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER|JAN|FEB|MAR|APR|AUG|SEPT|OCT|NOV|DEC)\.?\s+\d{1,2}\b/.test(l);
    if (!/^[A-Z][A-Z0-9 .,'’—-]{6,75}$/.test(l) || !(dated || /SUNDAY|WEEK|SATURDAY|FRIDAY|TRINITY|HOLY NAME/.test(l))) continue;
    const k = gKey(l);
    if (!k || /\b(null|undefined)\b/.test(k) || (/^\d/.test(k) && !dated) || have.has(k) || found.some((f) => f.key === k)) continue;
    found.push({ key: k, at: i, title: titleCase(l.replace(/\.$/, '')) });
  }
  for (const c of cuts) if (!have.has(c.key) && !found.some((f) => f.key === c.key)) found.push(c);
  found.sort((a, b) => a.at - b.at);
  // a misread date ("DEC. 81") is no day
  for (let k = found.length - 1; k >= 0; k--) if (/^\d\d-\d\d$/.test(found[k].key) && (+found[k].key.slice(3) > 31 || +found[k].key.slice(0, 2) > 12)) found.splice(k, 1);
  const allStarts = [...starts, ...found.map((f) => f.at)].sort((a, b) => a - b);
  for (const f of found) {
    const next = allStarts.find((x) => x > f.at) ?? raw.length;
    // the heading found may be a running head on a later page: the chapter begins where the one before it ended
    const prevEnd = Math.max(end + 1, ...ends.filter((x) => x <= f.at), ...found.filter((g) => g.at < f.at).map((g) => g.at + 1));
    const from = !f.exact && f.at - prevEnd < 400 ? prevEnd : f.at;
    const paras = paragraphs(raw.slice(from, Math.min(next, f.at + 2500)), vocab);
    if (paras.filter((p) => !p.startsWith('## ')).join(' ').length > 400) out.push({ vol: +v, key: f.key, title: f.title, paras, at: from, to: Math.min(next, f.at + 2500) });
  }
  // a chapter that opens mid-sentence began on an earlier page (its page number misread): it starts again at its own
  // title there, and the chapter that had taken those pages ends where it begins
  const midway = (c) => /^[a-z]/.test((c.paras.find((p) => !p.startsWith('## ')) || 'X').replace(/^[\s'"“‘*_~^€?1-9]+\s*/, ''));
  const CAPS = /^[A-Z][A-Z0-9 .,'’—:;^-]{3,}$/;
  // the title a day is printed under, where it is not the name the contents give it
  const TITLE_ALIAS = { 'feast:trinity': 'Feast of the Most Holy Trinity' };
  const KEYW = /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth|vigil|octave)$/;
  const MONTH = /^(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|aug|sept|oct|nov|dec)$/;
  // the line where a chapter's own title is printed, between two lines: the earliest (the title, not a running head of
  // its later pages); every word of the title (one may be misread), and no other day's ("MONDAY, SECOND WEEK OF LENT")
  const unv = (l) => (l || '').replace(/^[a-z]\s+(?=[A-Z]{2})/, '');
  const titleLine = (c, lo, hi) => {
    // (both read through the usual mending: "Saint Aones" in the contents, "THE FOUKTH SUNDAY AFTEE PENTECOST" on the page)
    const words = new Set([...sig(fixWords(TITLE_ALIAS[c.key] || c.title))].filter((x) => !MONTH.test(x)));
    if (!words.size) return -1;
    let j = -1;
    for (let i = hi - 1; i >= lo; i--) {
      if (!CAPS.test(unv(raw[i]))) continue;
      const block = [unv(raw[i])];
      for (let k = i + 1; k < raw.length && block.length < 4 && k - i < 8; k++) { if (!raw[k]) continue; if (!CAPS.test(raw[k]) || LITURGICAL.test(raw[k])) break; block.push(raw[k]); }
      const w = sig(fixWords(block.join(' ')));
      const miss = [...words].filter((x) => !w.has(x)).length + [...words].filter((x) => KEYW.test(x) && !w.has(x)).length * 9;
      const others = [...w].filter((x) => !words.has(x) && !MONTH.test(x));
      const extra = others.filter((x) => KEYW.test(x) || /^(after|within|eve|before)$/.test(x)).length;
      const single = others.length === 0 && [...words][0].length >= 5 && !/^(advent|christmas|lent|septuagesima|passiontide|easter|pentecost|epiphany|paschal)$/.test([...words][0]);
      if ((words.size >= 2 || single) && !extra && others.length <= 1 && miss <= (words.size >= 3 ? 1 : 0)) j = i;
    }
    return j;
  };
  for (const c of out) {
    // (a later piece of a day carries on from the piece before it)
    if (!midway(c) || out.some((o) => o !== c && o.key === c.key && o.at < c.at)) continue;
    // never further back than the start of the chapter printed before it
    const floor = Math.max(end + 1, ...out.filter((o) => o !== c && o.at < c.at).map((o) => o.at + 1), c.at - 4000);
    const j = titleLine(c, floor, c.at);
    if (process.env.DEBUG_KEY === c.key) console.log('DBGM', c.at, floor, raw.slice(c.at - 30, c.at + 5).join(' | '));
    if (process.env.DEBUG_CLIP) console.log('midway', v, c.key, c.title, j < 0 ? 'no title found' : `${c.at - j} lines back: ${raw[j]}`);
    const here = titleLine(c, Math.max(floor, c.at - 8), Math.min(c.to, c.at + 8));
    const lower = midway(c);
    if (j < 0 && here >= 0 && lower && /^\d\d-\d\d$/.test(c.key) && !/within the octave/i.test(c.title)) {
      // the scan gives the title block after the text of the page it heads ("…Miracles seem to constitute his life :" /
      // "March 21" / "SAINT BENEDICT" / "429" / "he cures the sick…"): that page is the chapter's first, from the first
      // sentence that begins on it after the end of the chapter before
      let ps = here - 1;
      while (ps > floor && !/^(Digitized by|Google$|\d{1,4}$)/.test(raw[ps]) && !(CAPS.test(raw[ps]) && /\d{1,4}$/.test(raw[ps]))) ps--;
      let q = -1;
      for (let i = ps + 1; i < here; i++) {
        if (!raw[i] || !/^[A-Z][a-z]*,? [a-z0-9]+ [a-z]+ [a-z]+/.test(raw[i]) || CAPS.test(raw[i]) || english(raw[i]) < 0.3) continue;
        let k = i - 1; while (k > ps && !raw[k]) k--;
        if (k <= ps || /[.!?]['"”’)]*$/.test(raw[k])) { q = i; break; }
      }
      if (process.env.DEBUG_CLIP) console.log('  title after its page', c.key, q < 0 ? 'no sentence start' : `${here - q} lines: ${raw[q]}`);
      if (q > 0 && here - q < 60) {
        for (const o of out) if (o !== c && o.at < q && o.to > q) { o.to = q; o.paras = paragraphs(raw.slice(o.at, q), vocab); }
        c.at = q; c.paras = paragraphs(raw.slice(q, c.to), vocab);
      }
      continue;
    }
    if (j < 0) {
      // its title further on: what comes before it is the end of something else (a volume's introduction)
      const f = titleLine(c, c.at + 1, Math.min(c.to, c.at + 400));
      if (f > c.at && titleLine(c, Math.max(floor, c.at - 15), c.at + 15) < 0 && !out.some((o) => o !== c && o.at < c.at && o.to >= c.at - 5)) { c.at = f; c.paras = paragraphs(raw.slice(f, c.to), vocab); }
      continue;
    }
    for (const o of out) if (o !== c && o.at < j && o.to > j) { o.to = j; o.paras = paragraphs(raw.slice(o.at, j), vocab); }
    c.at = j; c.paras = paragraphs(raw.slice(j, c.to), vocab);
  }
  // two chapters that took the same pages, or a chapter that opens mid-sentence right after the one before it: the
  // pages belong to the later day from its own title on, to the earlier before it
  const seq = out.filter((c) => !/^week:/.test(c.key)).sort((a, b) => a.at - b.at);
  for (let n = 1; n < seq.length; n++) {
    const a = seq[n - 1], b = seq[n];
    if (!(a.to > b.at || (midway(b) && a.to >= b.at - 5)) || a.key === b.key) continue;
    const t = titleLine(b, b.at, Math.min(b.to, b.at + 1200));
    if (process.env.DEBUG_KEY === b.key) console.log('DBG', b.title, b.at, a.to, t, raw.slice(b.at, b.at + 400).filter((l) => CAPS.test(l)).join(' | '));
    const was = [a.to, b.at];
    // (a garbled title where the chapter already starts, "SAINTS COSMAS AND SATAN", is still its title: the later match
    // would be a running head)
    const tw = new Set([...sig(b.title)].filter((x) => !MONTH.test(x)));
    const near = tw.size >= 2 && raw.slice(Math.max(0, b.at - 8), b.at + 25).map(unv).some((l) => { if (!CAPS.test(l)) return false; const w = sig(l); return ![...w].some((x) => KEYW.test(x) && !tw.has(x)) && [...tw].filter((x) => w.has(x)).length >= tw.size - 1 && [...tw].filter((x) => KEYW.test(x)).every((x) => w.has(x)); });
    if (t > b.at && !near) b.at = t;
    // (unless that would leave the earlier day almost nothing: then the scan's pages are too confused to judge)
    if (b.at - a.at < 0.3 * (a.to - a.at)) { b.at = was[1]; continue; }
    a.to = b.at;
    if (process.env.DEBUG_CLIP) console.log('overlap', v, a.key, '→', b.key, 'earlier ends', was[0] - a.to, 'lines sooner; later starts', b.at - was[1], 'lines later');
    a.paras = paragraphs(raw.slice(a.at, a.to), vocab);
    b.paras = paragraphs(raw.slice(b.at, b.to), vocab);
  }
  // pieces of one day that took the same pages: the earlier ends where the later begins
  const pieces = [...out].sort((a, b) => a.at - b.at);
  for (let n = 1; n < pieces.length; n++) {
    const a = pieces.slice(0, n).reverse().find((x) => x.key === pieces[n].key);
    if (a && a.to > pieces[n].at) { a.to = pieces[n].at; a.paras = paragraphs(raw.slice(a.at, a.to), vocab); }
  }
  return out;
}

/** cleaned paragraphs; capitals lines become "## headings"; running heads, page numbers and Latin columns dropped */
function paragraphs(lines, vocab) {
  const paras = [];
  let buf = [];
  const flush = () => {
    if (!buf.length) return;
    const joined = buf.reduce((acc, l) => {
      if (!acc) return l;
      const a = acc.match(/([A-Za-z]+)-?$/)?.[1] || '', b = l.match(/^([a-z]+)/)?.[1] || '';
      // rejoin a word broken at the line end, when the whole is a word the books use more than once and the halves are
      // not both common words ("Martha then" is not "Marthathen")
      const n = (w) => vocab.get(w.toLowerCase()) || 0;
      if (a && b && n(a + b) >= 2 && (acc.endsWith('-') ? !(n(a) >= 50 && n(b) >= 50 && n(a + b) < 5) : n(a) < 2 || n(b) < 2)) return acc.replace(/-?$/, '') + l;
      return `${acc.replace(/-$/, '')} ${l}`;
    }, '').replace(/\s+([,;:.!?])/g, '$1')
      // "thus,0 Jesus": the O of address, not a footnote
      .replace(/([,;:!?])0(?=\s+[A-Z])/g, '$1 O')
      // footnote marks glued to a word ("Elias,1", "tree3"), not verse numbers ("xi.3", "v. 4"); "wa3" is "was"
      .replace(/(^|\s)([A-Za-z]*[a-z][A-Za-z]*[.,;:!?]?)(\d{1,2})(?=[\s,.;:]|$)/g, (m, sp, w, d) => (/^[ivxlcIVXLC]+\.$/.test(w) ? m : /^[389]$/.test(d) && /[a-z]$/.test(w) && (vocab.get(`${w}s`.toLowerCase()) || 0) >= 20 && !vocab.get(w.toLowerCase()) ? `${sp}${w}s` : sp + w))
      .trim();
    buf = [];
    const last = paras[paras.length - 1];
    // a piece that carries on the paragraph before it (begins in lower case after an unfinished sentence) is kept
    // however short: it is the rest of a sentence the column split or a page break cut
    const carries = last && !last.startsWith('## ') && !/[.!?"'”’)]$/.test(last) && /^[a-z]/.test(joined);
    // Latin alone: most words Latin, leaving out the few both languages share
    const ws = joined.split(' ').filter((w) => !/^(in|a|me|i|is|at|an|et|o|te|de|per|se)$/i.test(w.replace(/\W/g, '')));
    const latinOnly = ws.length >= 5 && ws.reduce((a, w) => a + lang(w), 0) / ws.length < -0.4;
    const short = joined.length < 40 && !/[a-z]{3,}.*[.!?]$/.test(joined) && !carries && !/^[a-z]/.test(joined) && !/[,;:]$/.test(joined);
    if (!joined || latinOnly || (joined.length > 60 && english(joined) < 0.12) || (english(joined) < 0.12 && joined.split(' ').reduce((a, w) => a + lang(w), 0) <= -4) || short || /^(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}\.?$/.test(joined)) return;
    if (last && !last.startsWith('## ') && (!/[.!?:;"'”’)]$/.test(last) || (last.length < 80 && last.endsWith(':'))) && /^[a-z]/.test(joined)) paras[paras.length - 1] = /[a-z]-$/.test(last) ? last.slice(0, -1) + joined : `${last} ${joined}`;
    else paras.push(joined);
  };
  // Latin and English printed side by side: keep the English column
  lines = englishColumns(lines, (l) => /^\d{1,4}$/.test(l) || isHead(l));
  for (const l of lines) {
    if (!l) { flush(); continue; }
    if (/^\d{1,4}$/.test(l) || isHead(l)) continue;
    if (/^[A-Z][A-Z0-9 ,.'’;:-]{4,}$/.test(l) && /[A-Z]{3}/.test(l) && l.length < 80) { flush(); if (paras[paras.length - 1] !== `## ${label(l)}`) paras.push(`## ${label(l)}`); continue; }
    buf.push(l);
  }
  flush();
  // a heading repeated as a running head on every page: keep only its first appearance
  const seen = new Map();
  for (const p of paras) if (p.startsWith('## ')) seen.set(p, (seen.get(p) || 0) + 1);
  const shown = new Set();
  return paras.filter((p) => !p.startsWith('## ') || (seen.get(p) < 3 || !shown.has(p)) && shown.add(p));
}

// ---------------------------------------------------------------- OCR word repair
// A word the books never otherwise use is replaced by the common word one confusable-letter swap away
// ("oonsider" → "consider", "Churoh" → "Church", "Aones" → "Agnes").
const SWAPS = [['o', 'c'], ['c', 'o'], ['c', 'e'], ['e', 'c'], ['b', 'h'], ['h', 'b'], ['rn', 'm'], ['m', 'rn'], ['li', 'h'], ['8', 's'], ['0', 'o'], ['1', 'l'], ['o', 'g'], ['e', 'o'], ['n', 'u'], ['u', 'n'], ['B', 'R'], ['E', 'R']];
let VOCAB = null;
function repair(text) {
  text = text
    // "0 Lord" for "O Lord"
    .replace(/(^|[\s,;:!(“"])0(?= [A-Z])/g, '$1O')
    // the many misreadings of "&c." after "Through…"
    .replace(/(Through(?: the same)?(?: Christ(?: our Lord)?)?,?)\s+(?:dec\.?|<?f?[&dA<][kbt]?[c&]\.?|<£<\?\.|&o\.|&c[,m]|<&&|<bc|<fcc\.|dkc\.|dtc\.)(?=\s|$)/g, '$1 &c.')
    // a word broken at a line end without its hyphen ("sin  less", "drink  eth")
    .replace(/\b([A-Za-z]+)  +([a-z]+)\b/g, (m, a, b) => ((VOCAB.get((a + b).toLowerCase()) || 0) >= 2 && !((VOCAB.get(b) || 0) >= 200 && (VOCAB.get(a.toLowerCase()) || 0) >= 200) ? a + b : `${a} ${b}`));
  text = text.replace(/\b([A-Za-z]+)- ([a-z]+)\b/g, (m, a, b) => {
    const whole = (a + b).toLowerCase();
    if ((VOCAB.get(whole) || 0) >= 2) return a + b;
    if ((VOCAB.get(a.toLowerCase()) || 0) >= 20 && (VOCAB.get(b) || 0) >= 20) return `${a}-${b}`;
    return m;
  });
  if (!text.startsWith('## ') && english(text) < 0.15) return text; // leave the Latin alone
  return text.replace(/[A-Za-z0-9]*[A-Za-z][A-Za-z0-9]*/g, (w) => {
    const lw = w.toLowerCase();
    const own = VOCAB.get(lw) || 0;
    if (w.length < 4 || own >= 400) return w;
    let best = null, n = 0;
    for (const [a, b] of SWAPS) {
      for (let i = w.indexOf(a); i >= 0; i = w.indexOf(a, i + 1)) {
        const cand = w.slice(0, i) + b + w.slice(i + a.length);
        const c = VOCAB.get(cand.toLowerCase()) || 0;
        if (c > n) { n = c; best = cand; }
      }
    }
    return n >= 50 && n > 5 * own ? best : w;
  });
}

// ---------------------------------------------------------------- titles and headings
// The titles (from the contents) and the capitals headings in the body are where the scan does worst: stray marks
// ("February* 10", "Saint Peter, Martyr, •"), digits for letters ("PBNTEC08T", "VE8PEE8"), letters for letters
// ("Soholastica", "Op Jesus"), words split ("Con Fessor"), and the running heads of the pages read as headings
// ("TIME AFTER PENTECOST", "OF THE FIRST WEEK OF ADVENT", "DEC. 10. S1").
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const STRAY = /[*•^°£®©™¢„«»|~\\]/g;
const DIGIT_FOR = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 6: 's', 7: 't', 8: 's', 9: 's' };
const letters2 = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
function likeness(a, b) {
  const grams = (s) => { const k = letters2(s), m = new Map(); for (let i = 0; i + 1 < k.length; i++) m.set(k.slice(i, i + 2), (m.get(k.slice(i, i + 2)) || 0) + 1); return m; };
  const x = grams(a), y = grams(b);
  let n = 0, t = 0;
  for (const [g, v] of x) { n += Math.min(v, y.get(g) || 0); t += v; }
  for (const v of y.values()) t += v;
  return t ? (2 * n) / t : 0;
}
function editDistance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
let COMMON = null;
const fixedWords = new Map();
const freq = (w) => VOCAB.get(w.toLowerCase()) || 0;
const likeCase = (model, w) => (/^[A-Z]{2,}$/.test(model.replace(/[^A-Za-z]/g, '')) ? w.toUpperCase() : /^[A-Z0-9]/.test(model) ? w[0].toUpperCase() + w.slice(1) : w);
/** one word of a title or heading, mended: digits read for letters, or a word the books hardly use one or two letters from a common one */
// short words the scan misreads that no spelling rule can tell from real ones
const WORD_FIX = { holt: 'holy', tfle: 'the', thb: 'the', db: 'de', oe: 'of', oue: 'our', op: 'of', te: 'the', cboss: 'cross', 'an,d': 'and', bat: 'day', petee: 'peter', feances: 'frances', confessob: 'confessor', pbrpetua: 'perpetua', soholastica: 'scholastica', nerbus: 'nereus', aohilleus: 'achilleus', ratmund: 'raymund', peonafort: 'penafort', monioa: 'monica', aones: 'agnes', foukth: 'fourth', 'r-vigil': 'vigil' };
function fixWord(w) {
  if (fixedWords.has(w)) return fixedWords.get(w);
  let out = w;
  const known = WORD_FIX[w.toLowerCase()];
  if (known) out = likeCase(w, known);
  else if (/^\d+(st|nd|rd|th)?$/i.test(w) || /^[IVXLC]+$/.test(w)) out = w;
  else {
    // digits read for letters ("PBNTEC08T"), or a word the books use at most once a letter or two from a common one
    // ("Soholastica", "Monioa"); a name the books use a few times is left as it is ("Corsini", "Dorothy")
    const digits = /[0-9]/.test(w) && /[a-z]/i.test(w);
    const mapped = digits ? w.replace(/[0-9]/g, (d) => DIGIT_FOR[d] || d) : w;
    const lw = mapped.toLowerCase();
    // (in capitals, where the scan does worst, a rarer reading one letter from a word fifty times commoner: "PRATER", "TIMB")
    const caps = /^[A-Z]{4,}$/.test(mapped);
    if (/^[a-z]+$/.test(lw) && lw.length >= 4 && (freq(lw) < 20 || caps) && (digits || caps || freq(lw) <= 1)) {
      COMMON ??= [...VOCAB].filter(([x, n]) => n >= 30 && x.length >= 3 && /^[a-z]+$/.test(x));
      const max = lw.length >= 8 || digits || (caps && lw.length >= 6) ? 2 : 1;
      let best = null, bn = Math.max(digits ? 29 : 49, caps && !digits && freq(lw) > 1 ? 50 * freq(lw) : 0);
      for (const [x, n] of COMMON) if (n > bn && Math.abs(x.length - lw.length) <= max && editDistance(lw, x) <= max) { best = x; bn = n; }
      out = best ? likeCase(w, best) : digits ? likeCase(w, lw) : w;
    } else out = digits ? likeCase(w, lw) : w;
    // still a word the books hardly use: the letters the scan confuses in capitals ("RESPONSOBIES", "NOCTTJRN",
    // "PBNTBCOST", "SATUKNINUS", "Ohbisti")
    if (out === w && /^[a-z]+$/.test(lw) && lw.length >= 5 && (freq(lw) <= 2 || (caps && freq(lw) < 30))) out = confusable(w, lw) || out;
  }
  fixedWords.set(w, out);
  return out;
}
// letters the scan reads for one another in capitals, and pairs it reads for one letter ("TT", "TJ" for U)
const CONFUSED = new Set(['BR', 'BE', 'BH', 'BS', 'BP', 'EF', 'EK', 'EB', 'KN', 'KR', 'KH', 'KE', 'XN', 'XU', 'OC', 'OG', 'OQ', 'OD', 'CG', 'TI', 'TY', 'JI', 'IL', 'HN', 'HM', 'PF', 'PR', 'YV', 'UV', 'ZS', 'DO', 'SE', 'FP', 'YT', 'MN', 'BD', 'JL']
  .flatMap((p) => [p, p[1] + p[0]]));
const CONFUSED2 = new Set(['TT:U', 'TJ:U', 'JJ:U', 'II:U', 'IJ:U', 'VV:W', 'RN:M', 'NN:M', 'IN:M', 'LI:H', 'CL:D', 'JB:Æ', 'JB:E', 'TL:U', 'XJ:U']);
let CANDIDATES = null;
/** the word of the books a rare word is a misreading of, through confusable letters only (one other slip allowed
 *  in a long word), the commonest such word, and only one far commoner than the rare word itself */
function confusable(w, lw) {
  CANDIDATES ??= [...VOCAB].filter(([x, n]) => n >= 10 && x.length >= 4 && /^[a-z]+$/.test(x)).map(([x, n]) => [x.toUpperCase(), n]);
  const W = lw.toUpperCase(), own = freq(lw);
  let best = null, bn = 0;
  for (const [x, n] of CANDIDATES) {
    if (n < 10 * Math.max(1, own) || Math.abs(x.length - W.length) > 3) continue;
    // cost: [confusions, other slips], a DP over both words
    const rows = W.length + 1, cols = x.length + 1, D = Array.from({ length: rows }, () => new Array(cols).fill(null));
    D[0][0] = [0, 0];
    const better = (a, b) => (!b || a[1] < b[1] || (a[1] === b[1] && a[0] < b[0]) ? a : b);
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const c = D[i][j];
      if (!c || c[1] > 1) continue;
      if (i < W.length && j < x.length) {
        const same = W[i] === x[j];
        D[i + 1][j + 1] = better(same ? c : CONFUSED.has(W[i] + x[j]) ? [c[0] + 1, c[1]] : [c[0], c[1] + 1], D[i + 1][j + 1]);
      }
      if (i + 1 < W.length && j < x.length && CONFUSED2.has(W[i] + W[i + 1] + ':' + x[j])) D[i + 2][j + 1] = better([c[0] + 1, c[1]], D[i + 2][j + 1]);
      // (a letter dropped or added is no misreading: "COLLEGTIO" is not "COLLECTION")
      if (i < W.length) D[i + 1][j] = better([c[0], c[1] + 2], D[i + 1][j]);
      if (j < x.length) D[i][j + 1] = better([c[0], c[1] + 2], D[i][j + 1]);
    }
    const r = D[W.length][x.length];
    if (!r) continue;
    const slips = r[1], changed = r[0] + r[1];
    if (changed === 0 || slips > (W.length >= 8 && own <= 2 ? 1 : 0) || changed > Math.max(1, Math.floor(W.length * 0.3))) continue;
    // the commonest word, each change counting against it ("JTJDE" is JUDE, not JUBE; "Ohbisti" Christi, not the
    // misreading "Ohristi")
    if (n / 4 ** changed > bn) { best = x; bn = n / 4 ** changed; }
  }
  // (the word found may itself be a common misreading: "PBATKB" → "PRATER" → "PRAYER")
  return best ? fixWord(likeCase(w, best.toLowerCase())) : null;
}
/** the words of a title or heading mended, and words split in two by the scan rejoined ("Con Fessor", "Chris Tians") */
function fixWords(s) {
  const toks = s.replace(/\^e/g, 'Æ').replace(/\bO\*(?=\s)/g, 'of').replace(/(?<=[A-Za-z])[*•^°£®©™¢](?=[a-z])/g, '').replace(STRAY, ' ').replace(/\s+/g, ' ').trim().split(' ');
  for (let i = 0; i + 1 < toks.length; i++) {
    const a = toks[i].match(/^([A-Za-z]+)$/)?.[1], b = toks[i + 1].match(/^([A-Za-z]+)([,.;:]?)$/);
    if (!a || !b) continue;
    const whole = freq(a + b[1]);
    if (whole >= 10 && whole > 3 * Math.min(freq(a), freq(b[1])) && !(freq(a) >= 200 && freq(b[1]) >= 200)) { toks.splice(i, 2, a + (/^[A-Z]{2,}$/.test(a) ? b[1].toUpperCase() : b[1].toLowerCase()) + b[2]); i--; }
  }
  // a word the scan spaced out or the contents broke at a line end, in two to four pieces ("Saturni Nus", "Eras
  // Mus", "SEPTU AGE SIM A", "M A RCELLINUS"): joined when the whole is a word of the books at least a quarter as
  // common as its rarest piece, and the pieces are not all common words in their own right ("a rose")
  for (let i = 0; i + 1 < toks.length; i++) {
    for (let n = Math.min(4, toks.length - i); n >= 2; n--) {
      const parts = toks.slice(i, i + n), m = parts.map((t, k) => t.match(k === n - 1 ? /^([A-Za-zÆæ]+)([,.;:]?)$/ : /^([A-Za-zÆæ]+)$/));
      if (m.some((x) => !x)) continue;
      const ws = m.map((x) => x[1]), whole = freq(ws.join(''));
      if (whole < 3 || ws.every((w) => freq(w) >= 100) || whole < Math.min(...ws.map(freq)) / 4) continue;
      const caps = ws.every((w) => /^[A-ZÆ]+$/.test(w));
      toks.splice(i, n, ws[0] + ws.slice(1).map((w) => (caps ? w.toUpperCase() : w.toLowerCase())).join('') + m[n - 1][2]);
      break;
    }
  }
  return toks.map((t) => (WORD_FIX[t.toLowerCase()] ? fixWord(t) : t.replace(/[A-Za-z0-9Ææ]*[A-Za-z][A-Za-z0-9Ææ]*/g, fixWord))).join(' ');
}
const SMALL = (s) => s.replace(/\b(Of|The|And|In|On|After|To|For|At|Within|Or|Before)\b/g, (w, _x, i) => (i ? w.toLowerCase() : w)).replace(/\bOp\b/g, 'of').replace(/\bSt\b(?!\.)/g, 'St.');
/** a chapter's title: for a saint's day "December 26 — Saint Stephen, the First Martyr", the date from its key */
function tidyTitle(t, dateKey) {
  t = t.replace(/\bSt\.{2,}/g, 'St.').replace(/\bAth Anasius\b/g, 'Athanasius').replace(/\bSt\.,/g, 'St.');
  if (dateKey && /^\d\d-\d\d$/.test(dateKey)) {
    const [mm, dd] = dateKey.split('-').map(Number);
    // the date as the contents printed it ("Dec. 2.", "December 26.—", "February* 10 :", "„ 24.", "May 26. —")
    let name = t.replace(/^(?:[A-Za-z]+\.?|„)?[\s*•.,]*\d{1,2}(?:\s\d)?\b[\s.:—–*-]*/, '');
    if (name === t && /^[A-Za-z]+\.?$/.test(t.split(' ')[0]) && MONTHS.some((m) => t.startsWith(m.slice(0, 3)))) name = '';
    name = SMALL(fixWords(name).replace(/(^|\s+)of (Advent|Lent)$/i, '').replace(/\s+[A-Z]$/, '').replace(/ \. /g, ', ').replace(/\b([A-Z][a-z]+) L,/g, '$1 I,').replace(/\s*['’]?\d{2,4}$/, '').replace(/[\s,.;:'’—–-]+$/, '').replace(/^[\s,.;:'’—–-]+/, ''));
    name = name.replace(/^[a-z]/, (c) => c.toUpperCase());
    return name ? `${MONTHS[mm - 1]} ${dd} — ${name}` : `${MONTHS[mm - 1]} ${dd}`;
  }
  return SMALL(fixWords(t.replace(/^[„\s]*\d{1,2}\.\s*/, '')).replace(/\s+\d{3,4}$/, '').replace(/,\s*(and)$/, '').replace(/[\s,.;:'’—–-]+$/, ''));
}
const SEASON_HEAD = /^(TIME AFTER PENTECOST|PASCHAL TIME|PASCH(?:AL)? TIME|ADVENT|CHRISTMAS|SEPTUAGESIMA|LENT|PASSIONTIDE(?: AND HOLY WEEK)?|PENTECOST|EPIPHANY|HOLY WEEK|L{1,2} TIME|AFTER THE EPIPHANY|AFTER PENTECOST|AFTER EASTER)(?:[ .]+[IVX]+)?$/;
const FRAGMENT = /^(?:(?:SAINT|SAINTS|ST|SS|POPE|POPES|MARTYRS?|BISHOPS?|CONFESSORS?|DOCTORS?|VIRGINS?|ABBOT|ABBESS|WIDOW|APOSTLES?|EVANGELIST|PRIEST|KING|QUEEN|PENITENT|DEACON|AND|OF|THE|CHURCH)\b[ .,]*)+$|^(?:THE )?(?:(?:FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|LAST) )?(?:SUNDAY|MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY)\b|^(?:FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH)$|^OF THE .*\bWEEK\b|^(?:IN|WITHIN) THE OCTAVE\b|^(?:PLAINSONG WORKS|BENEDICTINES OF STANBROOK)$/;
const LITURGICAL = /^(LET US PRAY|PRAYER|HYMN|SEQUENCE|ANTIPHON|RESPONSOR|OFFERTORY|COMMUNION|POSTCOMMUNION|COLLECT|SECRET|EPISTLE|LESSON|GOSPEL|GRADUAL|TRACT|ALLELUIA|INTROIT|PREFACE|CAPITULUM|OREMUS|ORATIO|VESPERS|MASS|FIRST|SECOND|THIRD|THE MAGNIFICAT|ILLATIO|MISSA|PSALM|CANTICLE)/;
const GARBLED_PAGE = /(?:^|\s)(?=\S*\d)[0-9SIlJGOoQTBZ?]{1,4}$|^(?=\S*\d)[0-9SIlJGO£]{1,4}\s/;
const DATED = /^(JAN|FEB|MAR|APR|MAY|JUNE?|JULY?|AUG|SEPT?|OCT|NOV|DEC)[A-Z]*\.? ?\d/;
// running heads misread past mending: a season's name with a few letters wrong ("TIME AFTER PBNTBOOST", "TTMB AFTHB
// PENTECOST"), with its volume number ("PASOH TIME. III"), or an abbreviated date or season ("NOT. 2. LAI", "PENT. VU X")
const SEASONS = ['TIME AFTER PENTECOST', 'PASCHAL TIME', 'PASCH TIME', 'PASSION WEEK', 'IN PASSION WEEK', 'WHITSUN WEEK', 'AFTER PENTECOST', 'TIME AFTER EPIPHANY'];
function garbledRunning(h, title) {
  const bare = h.replace(/(?:[ .,:]+(?:[IVXLUT]{1,4}|\d{1,2}|[A-Z]))+$/, '').replace(/[ .,:]+$/, '');
  if (SEASONS.some((x) => editDistance(x, bare) <= Math.max(2, Math.round(x.length * 0.35)))) return true;
  if (/^[A-Z]{3,5}\. ?(?:\d{1,2}\b|[IVXLUT]{1,4}\b)/.test(h) && !LITURGICAL.test(h)) return true; // "KOV. 2. ALL OOTJLS", "PENT. VU X", "MMT. TU"
  if (/^\S+ \S+\. [IVX]{1,4}$/.test(h) && !LITURGICAL.test(h)) return true; // "TAMCK TUCK. I"
  // the day's own name as the page head of its office: "HOLY SATURDAY: TENEBRAE", "EASTER SUNDAY: MASS"
  const t = title.toUpperCase().replace(/^THE /, '');
  if (h.includes(':') && likeness(h.split(':')[0].trim(), t) >= 0.6) return true;
  return false;
}
// The headings the scan garbled past any rule, read against the page: the heading it is (or null for a running head,
// whose sentence is then rejoined). Checked by hand, heading by heading.
const HEAD_FIX = {
  'SECOND WEDNES': null, 'AFTERNOON OF THE Ivi': 'THE AFTERNOON OF CHRISTMAS EVE', 'INTO.OIT': 'INTROIT', 'PRAY SR': 'PRAYER',
  'PBAVBBS': 'PRAYERS', 'PBATKB': 'PRAYER', 'HTIOT': 'HYMN', 'SIQUXNCK': 'SEQUENCE', 'THTTBSDAT': null, 'EASTER MOITOAY': null,
  'EASTER STTCTDAT: MASS': null, 'PASCH : TTKJC, II. 2 N': null, 'HATTOS': 'MATINS', 'TIEECB': 'TIERCE', 'MOCBSSION': 'PROCESSION',
  'XD HSABX OF JESUS': null, 'ST. WII': null, 'ST. BEI': null, 'SAINT MORTIS': null, 'TOO UTTER PBNTROOST': null, 'STV HENRY': null,
  'FIFTH DAY WITHIN OCI': null, 'SAINT JOHN CATIS': null, 'SS. PETER AND PAUL, APP': null, 'SAINT SOSB OF LIMA': null,
  'HYMN FOB THE FEAST OF THE HOLY FATHERS': 'HYMN FOR THE FEAST OF THE HOLY FATHERS', 'SEQUENCE FOB THE TIME OF ADVENT': 'SEQUENCE FOR THE TIME OF ADVENT',
  'PRAYER FOB THE TIME OF ADVENT': 'PRAYER FOR THE TIME OF ADVENT', 'PKA.YEE FOR THE TIME OF ADVENT': 'PRAYER FOR THE TIME OF ADVENT',
  'LET US PBA.Y': 'LET US PRAY', 'LET TTS PRAY': 'LET US PRAY', 'LET Itb PRAY': 'LET US PRAY', 'LET DS PRAY': 'LET US PRAY',
  'OAPITULUM': 'CAPITULUM', 'EESPONSORIES': 'RESPONSORIES', 'PBA.YEB': 'PRAYER', 'OFPBBTORY': 'OFFERTORY', 'WITHIN THK OCTAVE OF THE EPIPHANY': 'WITHIN THE OCTAVE OF THE EPIPHANY',
  'XVH. DDE JANUARII': 'XVII. DIE JANUARII', 'DIE XXIII. FEURUARII': 'DIE XXIII. FEBRUARII', 'OCTAVO KALENDAS JA-': 'OCTAVO KALENDAS JANUARII', 'NUARII': null,
  'A TYROPHAGI': null, 'SAINT ANDREW COESINI, BISHOP AND': 'SAINT ANDREW CORSINI, BISHOP AND CONFESSOR', 'SAINT DOEOTHY, VIRGIN AND MARTYR': 'SAINT DOROTHY, VIRGIN AND MARTYR',
  'SAINT. MAEGAEET OF COETONA, PENITENT': 'SAINT MARGARET OF CORTONA, PENITENT', 'THE OFFICE OF TENEBRIS': 'THE OFFICE OF TENEBRAE', 'THE FIRsT NOCTURN': 'THE FIRST NOCTURN',
  'THE OCTAVE OF THE PAsCH': 'THE OCTAVE OF THE PASCH', 'POSTOOMMTTKIOK': 'POSTCOMMUNION', 'BIsHOP AND MARTYR': 'BISHOP AND MARTYR', 'ST. GREGORY NAZTA.NZEN': 'ST. GREGORY NAZIANZEN',
  'BFISTLB': 'EPISTLE', 'THE FEAsT': 'THE FEAST', 'SAINT FRANCIS CABACCIOLO': 'SAINT FRANCIS CARACCIOLO', 'ST. NORBBRT': 'ST. NORBERT', 'SS. PRIMUS AND FBLICIAN': 'SS. PRIMUS AND FELICIAN',
  'SAINT MAEGAEET': 'SAINT MARGARET', 'ST. MARGARET, QUBBN': 'ST. MARGARET, QUEEN', 'ST. JOHN A 8. FACUNDO': 'ST. JOHN A S. FACUNDO', 'ST. JULIANA FALCONIERT': 'ST. JULIANA FALCONIERI',
  'ST. SILVEKIUS': 'ST. SILVERIUS', 'PETRI BT PAULI CANON': 'PETRI ET PAULI CANON', 'SB. CYFIL AND METHODIUS': 'SS. CYRIL AND METHODIUS', 'SAINTS ABDON AND SEEN': 'SAINTS ABDON AND SENNEN', 'SAINTS PRIMUS AND FELIOIAN': 'SAINTS PRIMUS AND FELICIAN', 'MISSA IN ASSUMPTION S. M. M. D. N': 'MISSA IN ASSUMPTIONE S. M. M. D. N.',
  'SS. ABDON AND SEEN, MM': 'SS. ABDON AND SENNEN, MM', 'SAINT CAJETAN OF THIENNA': 'SAINT CAJETAN OF THIENE', 'MISSA S. LAURENTI, MARY': 'MISSA S. LAURENTII, MARTYRIS',
  'COLLEGTIO POST DOMINE': 'COLLECTIO POST NOMINA', 'IN ASSUMPTIONE V. MARE': 'IN ASSUMPTIONE B. V. MARIAE', 'SAINT ZEPHYRINTJS': 'SAINT ZEPHYRINUS', 'SAINT ZEPHYKINUS': 'SAINT ZEPHYRINUS',
  'SAINT KAYMTTND XONNATTTS': null, 'MENTIS SEPTEMBRIS, DIE VIII': 'MENSIS SEPTEMBRIS, DIE VIII', 'SAINT EDWAJLD': 'SAINT EDWARD', 'SAINT BDWARB': null, 'SAINT HKDWIGK': 'SAINT HEDWIG',
  'SAINT EAPHAEL': 'SAINT RAPHAEL', 'SAINTS OHRTSANTHUS AND DAEIA': 'SAINTS CHRYSANTHUS AND DARIA', 'SAINT EVAMSTUS': 'SAINT EVARISTUS', 'SAINT EVAEISTUS': 'SAINT EVARISTUS',
  'SECOND NOOTUEN': 'SECOND NOCTURN', 'ANTIPHON OF THK MAGNIFICAT': 'ANTIPHON OF THE MAGNIFICAT', 'BISHOP AND CONFEsSOR': 'BISHOP AND CONFESSOR', 'SAINT SATUKNINUS, MARTYR': 'SAINT SATURNINUS, MARTYR',
  'QUOD DUCE THE MUNDUS SURREXIT IN ASTRA TRIUM-': 'QUOD DUCE TE MUNDUS SURREXIT IN ASTRA TRIUMPHANS', 'HAS, HANC CONSTANTINUS VICTOR TIBI CONDIDIT': 'HANC CONSTANTINUS VICTOR TIBI CONDIDIT AULAM',
};
// a few saints' names the scan misread in the contents, and so in the chapter's title
const TITLE_FIX = [[/\bOuu Lord\b/, 'Our Lord'], [/\bFelioian\b/, 'Felician'], [/\bMaroellian\b/, 'Marcellian'], [/\bDidaous\b/, 'Didacus'], [/\bAveluno\b/, 'Avellino'], [/\bJohn A San Facundo\b/, 'John a San Facundo']];
/** the headings of a chapter mended, and the running heads among them dropped (the paragraphs they cut rejoined) */
function tidyHeads(paras, title) {
  const out = [], seen = [];
  for (const p of paras) {
    if (!p.startsWith('## ')) {
      const prev = out[out.length - 1];
      if (prev && !prev.startsWith('## ') && !/[.!?:;"'”’)]$/.test(prev) && /^[a-z]/.test(p)) out[out.length - 1] = /[a-z]-$/.test(prev) ? prev.slice(0, -1) + p : `${prev} ${p}`;
      else out.push(p);
      continue;
    }
    const raw = p.slice(3).replace(STRAY, ' ').replace(/\s+/g, ' ').trim();
    const h = fixWords(raw).replace(/[\s,.;:'’]+$/, '').replace(/^[\s,.;:'’]+/, '');
    if (/^[A-Z ]+\.\d$/.test(h) && LITURGICAL.test(h)) { out.push(`## ${h.replace(/\.\d$/, '')}`); seen.push(h); continue; } // "HYMN.1": its footnote mark
    if (h in HEAD_FIX) { const f = HEAD_FIX[h]; seen.push(h); if (f && out[out.length - 1] !== `## ${f}`) out.push(`## ${f}`); continue; }
    const running = GARBLED_PAGE.test(raw) || DATED.test(h) || garbledRunning(h, title) || SEASON_HEAD.test(h) || FRAGMENT.test(h) || !/[A-Z]{3}/.test(h)
      || (!LITURGICAL.test(h) && (seen.some((s) => likeness(s, h) >= 0.8) || likeness(h, title) >= 0.75));
    seen.push(h);
    if (running) continue;
    if (out[out.length - 1] !== `## ${h}`) out.push(`## ${h}`);
  }
  // a heading printed over two lines ("SAINT JOHN A S. FACUNDO" / "OR OF SAHAGUN", "DE B. VIRGINE IN" / "TEMPLUM RECEPTA")
  for (let i = out.length - 1; i > 0; i--) {
    const a = out[i - 1], b = out[i];
    if (a.startsWith('## ') && b.startsWith('## ') && (/\b(AND|IN|OF|THE|FORGIVE|TO)$|-$/.test(a) || /^## (OR|AND|THEM|TEMPLUM|OF THE|OF ALL)\b/.test(b))) {
      out.splice(i - 1, 2, /-$/.test(a) ? a.slice(0, -1) + b.slice(3) : `${a} ${b.slice(3)}`);
    }
  }
  return out;
}
const titleCase = (s) => s.toLowerCase().replace(/(^|[\s(-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Of|The|And|In|On|After|To|For|At|Within)\b/g, (w, _x, i) => (i ? w.toLowerCase() : w)).replace(/\bSt\b/g, 'St.');
VOCAB = new Map();
for (const v of VOLS) for (const w of (await volume(v)).toLowerCase().match(/[a-z]+/g) || []) VOCAB.set(w, (VOCAB.get(w) || 0) + 1);
const chapters = [];
for (const v of VOLS) {
  const list = chaptersOf(v, await volume(v));
  // merge consecutive pieces of the same day
  for (const c of list) {
    const prev = chapters[chapters.length - 1];
    if (prev && prev.key === c.key && prev.vol === c.vol) {
      // in the order of the pages (a piece found by its heading may come earlier in the book than the contents' one)
      if (process.env.DEBUG_KEY === c.key) console.log('MERGE', prev.at, c.at, c.paras[0].slice(0, 60));
      if (c.at < prev.at) { prev.paras.unshift(...c.paras.map(repair)); prev.at = c.at; } else prev.paras.push(...c.paras.map(repair));
      continue;
    }
    const label = c.title || c.label, key = KEY_FIX[c.key + '|' + label] || c.key;
    // (the title keeps Guéranger's own date where the 1962 calendar moved the feast; a misread date takes the key's)
    const dated = key !== c.key && !/^\d\d-([0-2]\d|3[01])$/.test(c.key) || /Anthony of Padua|Gregory the Seventh/i.test(label) ? key : c.key;
    chapters.push({ id: chapters.length + 1, key, title: tidyTitle(repair(titleCase(label)), dated), vol: c.vol, volTitle: VOL_TITLE[c.vol - 1], paras: c.paras.map(repair), at: c.at });
  }
  console.log(`vol ${v}: ${list.length} chapter pieces`);
}
for (const c of chapters) {
  for (const [re, to] of TITLE_FIX) c.title = c.title.replace(re, to);
  c.paras = tidyHeads(c.paras, c.title);
  c.paras = c.paras.filter((p) => !/^[\W\d_]{1,8}$/.test(p)); // a page number left on its own ("225;")
  // a scrap of a title or of the scan left as a paragraph of its own ("queen of the franks.", "and", "~7d> UK:")
  c.paras = c.paras.filter((p, i) => p.startsWith('## ') || p.length >= 25 || /^[A-Z"“‘'(]/.test(p) && /[a-z]{3}/.test(p) && i > 2);
  // the publisher's list of books printed after the last chapter of a volume
  const ads = c.paras.findIndex((p, i) => p === '## PUBLISHED BY THE' || (p === '## WORKS' && c.paras[i + 1] === '## PUBLISHED BY THE'));
  if (ads > 0) c.paras.length = ads;
}
// A chapter begins with the first line of its first page, so it may open with the end of the chapter before it
// ("of these captives, and thy hand broke the chains…" before St. Apollonia): a first paragraph that carries on an
// unfinished sentence goes back to the chapter printed before it
for (const c of chapters) {
  if (!/^[a-z]/.test(c.paras[0] || '')) continue;
  const prev = chapters.filter((x) => x.vol === c.vol && x.at < c.at).sort((a, b) => b.at - a.at)[0];
  if (!prev) continue;
  const p = c.paras.shift(), last = prev.paras[prev.paras.length - 1];
  if (last && !last.startsWith('## ') && !/[.!?:;"'”’)]$/.test(last)) prev.paras[prev.paras.length - 1] = /[a-z]-$/.test(last) ? last.slice(0, -1) + p : `${last} ${p}`;
  else prev.paras.push(p);
}
for (const c of chapters) { delete c.at; delete c.to; }
// Sundays a volume gives only the prayers of, "explained in the next volume" (Christmas II has the Mass prayers of
// Septuagesima, Sexagesima and Quinquagesima): the day's chapter is the next volume's, so these are dropped
const WORD_N = { one: 1, two: 2, three: 3, four: 4, five: 5 };
for (const c of [...chapters]) {
  const note = c.paras.slice(0, 3).join(' ').match(/\bthis and the (\w+) following Sundays\b[^.]*\bexplained in the next volume/i);
  if (!note) continue;
  const later = new Set(chapters.filter((x) => x.vol === c.vol + 1).map((x) => x.key));
  const gone = chapters.filter((x) => x.vol === c.vol && later.has(x.key)).slice(0, 1 + (WORD_N[note[1].toLowerCase()] || 0));
  for (const x of gone) chapters.splice(chapters.indexOf(x), 1);
  console.log(`vol ${c.vol}: prayers only, given in full in vol ${c.vol + 1}: ${gone.map((x) => x.title).join(', ')}`);
}
// A few openings the scan leaves that no rule above settles: an Easter versicle run on from the Saturday's Vespers, the
// last word of a Latin inscription repeated before its translation, an opening quote read as a letter ("u Where
// springs…"), and the first page of All Saints, which is missing from the scanned volume
const first = (c) => c.paras.findIndex((p) => !p.startsWith('## '));
for (const c of chapters) {
  const i = first(c);
  c.paras = c.paras.map((p) => p.startsWith('## ') ? p.replace(/\bDAT\b/g, 'DAY') : p);
  if (i < 0) continue;
  if (c.key === 'sun:easter:2' && /^thy resurrection, O Christ/.test(c.paras[i])) c.paras.splice(i, 1);
  else if (c.key === '11-18') c.paras[i] = c.paras[i].replace(/^aulam\.\s+/, '');
  else if (c.key === '11-01' && /^fathers have followed/.test(c.paras[i])) c.paras.splice(i, 0, '[The opening page of this chapter is missing from the scanned edition; the text resumes mid-sentence.]');
  else c.paras[i] = c.paras[i].replace(/^(?:u|t|€t?)\s+(?=[A-Z])/, '“');
}
// A running head, or the day's own title printed after its first page, that the scan put in the middle of a sentence
// ("…previous to Juli-" / "ST. JULIANA FALCONIERI" / "ana's birth…"): dropped and the sentence joined again; the
// title, if no heading came before it, goes to the top. (Latin headings of the Mass beside the English go untouched.)
const RUN_W = /^(january|february|march|april|may|june|july|august|september|october|november|december|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|week|mass|day|time|after|before|within|octave|advent|christmas|lent|septuagesima|passiontide|passion|easter|paschal|pentecost|epiphany|whitsun|saint|saints)$/;
for (const c of chapters) {
  // (a title the contents gave only as a date, "April 5", is named by the chapter's first heading)
  const h0 = c.paras.find((p) => p.startsWith('## ')) || '';
  const tw = new Set([...sig(fixWords(c.title)), ...sig(c.title), ...(sig(c.title).size <= 1 ? sig(h0) : [])]);
  for (let i = 1; i + 1 < c.paras.length; i++) {
    const h = c.paras[i], a = c.paras[i - 1], b = c.paras[i + 1];
    if (!h.startsWith('## ') || a.startsWith('## ') || b.startsWith('## ') || /[.!?:;"'”’)]\s*$/.test(a) || !/^[a-z]/.test(b) || LITURGICAL.test(h.slice(3))) continue;
    const w = [...sig(h.slice(3))].map((x) => tw.has(x) ? x : [...sig(fixWords(x))][0] || x);
    const known = w.filter((x) => tw.has(x) || RUN_W.test(x)).length;
    if (!w.length || !w.some((x) => tw.has(x)) && known < w.length || w.length - known > (w.length >= 3 ? 1 : 0)) continue;
    const isTitle = w.filter((x) => tw.has(x)).length >= Math.min(2, tw.size) && !c.paras.slice(0, i).some((p) => p.startsWith('## '));
    c.paras.splice(i - 1, 3, /[a-z]-$/.test(a) ? a.slice(0, -1) + b : `${a} ${b}`);
    if (isTitle) c.paras.unshift(h);
    i--;
  }
}
// Words the printer broke across two lines and the scan left in two pieces ("be lieveth", "coun tenance"): joined
// where the whole word is found elsewhere (in the book or the Douay-Rheims) and the two pieces are not both words.
// What is a word is judged by the Douay-Rheims, the Summa and the Imitation, cleanly typeset texts (the book itself
// can't say: it splits some words so often that "lieveth" looks like one). So "in deed" or "a bridge" are left alone.
{
  const all = new Map(), clean = new Map();
  const count = (m, t) => { for (const w of t.match(/[A-Za-z]+/g) || []) { const k = w.toLowerCase(); m.set(k, (m.get(k) || 0) + 1); } };
  chapters.forEach((c) => c.paras.forEach((p) => count(all, p)));
  const dra = path.join(DATA, 'bibles', 'dra');
  for (const f of fs.readdirSync(dra)) { const t = fs.readFileSync(path.join(dra, f), 'utf8'); count(all, t); count(clean, t); }
  const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.json')) count(clean, fs.readFileSync(p, 'utf8')); } };
  walk(path.join(DATA, 'summa'));
  walk(path.join(DATA, 'imitation'));
  const word = (w) => (clean.get(w) || 0) >= 2;
  const log = new Map();
  for (const c of chapters) {
    // (the second piece is looked ahead at, not taken, so "that be lieveth" still tests "be lieveth")
    c.paras = c.paras.map((p) => p.replace(/\b([A-Za-z]*[a-z]) (?=([a-z]+)\b)/g, (m, a, b) => {
      const lo = a.toLowerCase();
      if ((lo + b).length < 5 || (all.get(lo + b) || 0) < 2 || (word(lo) && word(b))) return m; // (short pieces are too often other scan damage)
      log.set(`${a} ${b}`, (log.get(`${a} ${b}`) || 0) + 1);
      return a;
    }));
  }
  console.log(`  ${[...log.values()].reduce((x, y) => x + y, 0)} words broken across lines joined`);
  if (process.env.JOIN_LOG) fs.writeFileSync(process.env.JOIN_LOG, [...log].map(([k, n]) => `${n}\t${k}`).join('\n'));
}
chapters.forEach((c, i) => { c.id = i + 1; });
writeJSON(path.join(DATA, 'gueranger', 'chapters.json'), { source: 'Dom Prosper Guéranger, The Liturgical Year, tr. L. Shepherd and the Benedictines of Stanbrook (1900–1912 eds.), public domain; https://archive.org/details/V01TheLiturgicalYear …V15', chapters }, { pretty: false });
const keys = new Set(chapters.map((c) => c.key));
console.log(`${chapters.length} chapters, ${keys.size} days (${[...keys].filter((k) => /^\d/.test(k)).length} dates, ${[...keys].filter((k) => !/^\d/.test(k)).length} seasonal)`);
if (process.env.DEBUG_VOL) {
  const raw = (await volume(process.env.DEBUG_VOL)).split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => !/^Digitized\s+by|^Google$/i.test(l));
  const { entries, end } = contents(raw);
  console.log('contents entries', entries.length, 'end line', end);
  console.log(entries.slice(0, 40).map((e) => `${e.page} ${e.title} → ${gKey(e.title.replace(/^([A-Za-z]+)\s+(\d{1,2})\.?\s*\d?\s*[^A-Za-z0-9]*/, '$1 $2 '))}`).join('\n'));
  let page = 0, marks = 0;
  const days = entries.filter((e) => gKey(e.title));
  console.log('keyed entries', days.length, days.slice(0, 12).map((d) => `${d.page}:${gKey(d.title)}`).join(' '));
  const pages = [];
  for (let i = end + 1; i < raw.length; i++) { const l = raw[i]; const m = l.match(/^(\d{1,4})$/) || l.match(/^(\d{1,4})\s+[A-Z]/) || l.match(/[A-Z.]\s+(\d{1,4})$/); if (m) pages.push(+m[1]); }
  console.log('page-number candidates', pages.length, pages.slice(0, 60).join(','));
  console.log('chapters', chaptersOf(process.env.DEBUG_VOL, raw.join('\n')).length);
}
