// Footnote and bibliography citations (Chicago style) for any excerpt, for papers and homilies.
// Built from the excerpt's writer, work, verse, kind and source; known editions are named in full.
const today = () => new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
import { editionOf, BOOKS } from '../lib/editions.js';

const HCF = 'Historical Christian Faith Commentaries Database';
const SUMMA_ED = { tr: 'Fathers of the English Dominican Province', ed: '2nd rev. ed. London: Burns Oates & Washbourne, 1920' };

/** Name as it is cited: "Augustine of Hippo", "Thomas Aquinas", "Pope Leo XIII", "George Leo Haydock" */
function citeName(a) {
  if (!a) return '';
  if (a.roles?.includes('pope')) return a.name.replace(/^(Ven\. |Bl\. )?Pope (St\. )?/, 'Pope ');
  return (a.folder || a.name).replace(/^(St\.|Sts\.|Bl\.|Ven\.|Bp\.|Fr\.)\s+/, '');
}
/** Inverted for a bibliography when it is a modern name ("Haydock, George Leo"); saints and Fathers stay as they are */
function bibName(a) {
  const n = citeName(a);
  if (!a || a.kind !== 'person' || a.roles?.includes('pope') || (a.year != null && a.year < 1500) || / of | the /i.test(n)) return n;
  const parts = n.split(' ');
  return parts.length > 1 ? `${parts[parts.length - 1]}, ${parts.slice(0, -1).join(' ')}` : n;
}

/** A work's title and the place cited in it: "Sermon 62, Chapter 2" → { work: "Sermon 62", loc: "Chapter 2" } */
const LOC_WORD = '(?:Books?|Bk\\.|Chapters?|Ch\\.|Sections?|Sect\\.|Parts?|Questions?|Articles?|Paragraphs?|Para\\.|Verses?|§)';
function splitWork(t) {
  const m = t.match(/^(.*?),\s*((?:Tractate|Homily|Sermon|Discourse|Letter|Epistle|Oration|Lecture)\s+[\dIVXLC].*)$/)
    || t.match(new RegExp(`^(.*?)(?:,\\s*|\\s+)(${LOC_WORD}\\s*[\\dIVXLC].*)$`, 'i'))
    || t.match(/^(.*?\S)\s+(\d[\d.:,\s–-]*|[IVXLC]+)\s*$/);
  return m && m[1] ? { work: m[1].replace(/,$/, '').trim(), loc: m[2].trim().replace(/(\d)-(\d)/g, '$1–$2') } : { work: t, loc: '' };
}

/**
 * x: { a: author record, t: work title, k: kind, u: source URL, b: Breviary flag, on: "John 6:51" }
 * returns { note, bib } as plain text (titles in *asterisks* for italics)
 */
export function citation(x) {
  const name = citeName(x.a), bname = bibName(x.a);
  const t = (x.t || '').trim();
  const on = x.on ? `, on ${x.on}` : '';
  const web = (u) => (u && /^https?:/.test(u) ? `${u} (accessed ${today()})` : '');

  if (x.k === 'summa') {
    const m = t.match(/^Summa Theologica (I|I-II|II-II|III), q\. (\d+), a\. (\d+)/);
    const loc = m ? `${m[1]}, q. ${m[2]}, a. ${m[3]}` : '';
    return {
      note: `${name}, *Summa Theologica* ${loc}, trans. ${SUMMA_ED.tr}, ${SUMMA_ED.ed.replace(/^2nd rev\. ed\. /, '2nd rev. ed. (').replace(/$/, ')')}.`,
      bib: `Thomas Aquinas. *Summa Theologica*. Translated by ${SUMMA_ED.tr}. ${SUMMA_ED.ed}.`,
    };
  }
  if (x.a?.id === 'haydock') {
    return { note: `George Leo Haydock, *Haydock's Catholic Bible Commentary* (1859)${on}.`, bib: 'Haydock, George Leo. *The Holy Bible … with Useful Notes … by the Rev. Geo. Leo Haydock*. New York: Edward Dunigan, 1859.' };
  }
  if (x.a?.id === 'challoner') {
    return { note: `Richard Challoner, notes to the Douay-Rheims Bible${on}.`, bib: 'Challoner, Richard, ed. *The Holy Bible, Translated from the Latin Vulgate (Douay-Rheims)*. Baltimore: John Murphy, 1899.' };
  }
  if (x.k === 'papal') {
    const m = t.match(/^(.*?) \(([^,)]+)(?:, (\d{4}))?\)(?:, §(.+))?$/);
    const doc = m ? m[1] : t, kind = m?.[2], year = m?.[3], sec = m?.[4];
    return {
      note: `${name}, *${doc}*${kind ? ` (${kind}${year ? `, ${year}` : ''})` : ''}${sec ? `, §${sec}` : ''}, ${web(x.u) || 'vatican.va'}.`,
      bib: `${name}. *${doc}*. ${kind ? `${kind}, ` : ''}${year || ''}. Vatican: Libreria Editrice Vaticana.${x.u ? ` ${x.u}.` : ''}`.replace(', .', '.'),
    };
  }
  if (x.b) {
    const work = t.replace(/\s*[—–-]?\s*read at Matins.*$/i, '').replace(/[\s.,;]+$/, '');
    return {
      note: `${name}${work ? `, ${work}` : ''}${on}, read at Matins in *Breviarium Romanum* (1960); English from Divinum Officium, ${web('https://www.divinumofficium.com')}.`,
      bib: `*Breviarium Romanum*. Typical edition, 1960. English translation from Divinum Officium. https://www.divinumofficium.com.`,
    };
  }
  if (/catena/i.test(t)) {
    const c = BOOKS.catena;
    return {
      verified: true,
      note: `${name}, quoted in Thomas Aquinas, *Catena Aurea*${on}, ed. John Henry Newman (${c.place}: ${c.pub}, ${c.year}).`,
      bib: `Thomas Aquinas. *${c.title}*. Edited by John Henry Newman. ${c.place}: ${c.pub}, ${c.year}.`,
    };
  }
  // a standard printed edition: the Ante-Nicene and Nicene and Post-Nicene Fathers, the Oxford Library of the Fathers…
  const ed = x.a && editionOf(x.a.id, t);
  // the work and the place in it: "Against Heresies Book 3" → *Against Heresies*, Book 3; "Homily on Matthew 23" →
  // *Homily on Matthew* 23; "The Proof of the Gospel, Book 7, Chapter 1" → *The Proof of the Gospel*, Book 7, Chapter 1
  const { work: wk, loc } = splitWork(t.replace(/\s*\(tr\. [^)]*\)\s*$/, ''));
  const titled = wk ? `*${wk}*${loc ? (/^\d|^[IVXLC]+$/.test(loc) ? ` ${loc}` : `, ${loc}`) : ''}` : '';
  if (ed?.series) {
    const s = ed.series;
    return {
      verified: true,
      note: `${name}${titled ? `, ${titled}` : ''}${on}, in *${s.title}*, vol. ${ed.vol}, ed. ${s.eds} (${s.place}: ${s.pub}, ${ed.year}).`,
      bib: `${s.edsInv}, ${/ and /.test(s.eds) ? 'eds' : 'ed'}. *${s.title}*. Vol. ${ed.vol}. ${s.place}: ${s.pub}, ${ed.year}.`,
    };
  }
  if (ed?.book) {
    const b = ed.book;
    // the book's own title stands for the work; the place in it is kept ("Book 7, Chapter 1")
    return {
      verified: true,
      note: `${name}, *${b.title}*${loc ? `, ${loc}` : ''}${on}, trans. ${b.tr}${b.series ? `, ${b.series}` : ''} (${b.place}: ${b.pub}, ${b.year}).`,
      bib: `${bname}. *${b.title}*. Translated by ${b.tr}.${b.series ? ` ${b.series}.` : ''} ${b.place}: ${b.pub}, ${b.year}.`,
    };
  }
  // the saints' own words (Seventy-Three): "Work, section (tr. Translator, year)"
  if (!x.u && x.k === 'writing') {
    const m = t.match(/^(.*?)\s*\(tr\. ([^,)]+)(?:, (\d{4}))?\)$/);
    const work = m ? m[1] : t, tr = m?.[2], yr = m?.[3];
    const S73 = 'Seventy-Three, https://github.com/faustogq/seventy-three';
    return {
      note: `${name}${work ? `, *${work}*` : ''}${tr && tr !== '-' ? `, trans. ${tr}${yr ? ` (${yr})` : ''}` : ''}${on}, quoted in ${S73}.`,
      bib: `${bname}. ${work ? `*${work}*. ` : ''}${tr && tr !== '-' ? `Translated by ${tr}${yr ? `, ${yr}` : ''}. ` : ''}Quoted in ${S73}.`,
    };
  }
  const work = t ? `*${t}*` : '';
  if (/ccel\.org/.test(x.u || '')) {
    const [w, ...rest] = t.split(', ');
    return {
      note: `${name}, *${w}*${rest.length ? `, ${rest.join(', ')}` : ''}${on}, Christian Classics Ethereal Library, ${web(x.u)}.`,
      bib: `${bname}. *${w}*. Christian Classics Ethereal Library. ${x.u}.`,
    };
  }
  return {
    unverified: !!x.u && /historicalchristian/.test(x.u),
    note: `${name}${work ? `, ${work}` : ''}${on}, ${HCF}${x.u && /^https?:/.test(x.u) ? `, ${web(x.u)}` : ''}.`.replace(/, ,/g, ','),
    bib: `${bname}. ${work ? `${work}. ` : ''}${HCF}.${x.u && /^https?:/.test(x.u) ? ` ${x.u}.` : ''}`,
  };
}

/** Markdown-ish *italics* to HTML for display */
export const citeHtml = (s, esc) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
/** For copying: plain text without the asterisks */
export const citePlain = (s) => s.replace(/\*([^*]+)\*/g, '$1');
