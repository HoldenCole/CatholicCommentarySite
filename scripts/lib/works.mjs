// The work a commentary passage comes from, for filtering a writer's page by work (scripts/build-search.mjs) and
// for giving each of a writer's works one title (scripts/import-commentary.mjs).
// Numbered series are folded together ("Homily on Acts 19" -> "Homilies on Acts"); works.json { titles, doc: [title index | -1] }.
export const PLURAL = { Homily: 'Homilies', Sermon: 'Sermons', Letter: 'Letters', Epistle: 'Epistles', Tractate: 'Tractates', Exposition: 'Expositions', Lecture: 'Lectures', Oration: 'Orations', Discourse: 'Discourses', Catechesis: 'Catecheses', Question: 'Questions' };
export function workOf(t, u = '') {
  if (!t) return null;
  if (/ccel\.org/.test(u || '')) return t.split(', ')[0]; // the mystics: the book, not its chapter
  if (/^summa theologica/i.test(t)) return 'Summa Theologica';
  if (/^catena\b|catena aurea/i.test(t)) return 'Catena Aurea (gathered by St. Thomas Aquinas)';
  let w = t.replace(/\s*\((?:encyclical|apostolic|exhortation|letter|constitution|motu)[^)]*\).*$/i, '').replace(/,\s*§.*$/, '')
    .replace(/\s+[—–-]\s+read at Matins.*$/i, '').replace(/,?\s*\b(?:Books?|Chapters?|Parts?|Sections?|Paragraphs?)\s+(?:\d+|[IVXLC]+)\b.*$/i, '')
    // the place in the work given as numbers: "City of God 16.24", "On the Gift of Perseverance 2:2, 7:14", "On Continence 2-3"
    .replace(/,?\s+\d+(?:[.:]\d+)+[a-z]?(?:[-–]\d+)?(?:,\s*\d+(?:[.:]\d+)*(?:[-–]\d+)?)*$|,?\s+\d+\s*[-–]\s*\d+$/, '');
  const ordinal = /^\d+(?:st|nd|rd|th)\s+/i.test(w);
  w = w.replace(/^\d+(?:st|nd|rd|th)\s+/i, '').replace(/^Tract\b/i, 'Tractate');
  const series = w.match(/^(Homily|Sermon|Letter|Epistle|Tractate|Exposition|Lecture|Oration|Discourse|Catechesis|Question)\b(.*)$/i);
  if (series && (ordinal || /\d|\b[IVXLC]+\b/.test(w))) {
    let rest = series[2].replace(/\([^)]*\)/g, ' ').replace(/\b(?:\d+[A-Za-z]?(?:[./:]\d+[A-Za-z]?)*|[IVXLC]+)\b/g, '').replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim().replace(/^(?:no\.?|number)\s*/i, '');
    // the first part that names the work: "Letter 22, Section 3" and "Letter 9, To Donatus" are Letters, "Homily 1, on Psalm 1" Homilies on the Psalms
    rest = rest.split(',').map((x) => x.trim()).filter((x) => x && !/^(?:Sections?|Chapters?|Ch\.?|Books?|Bk\.?|Parts?|Paragraphs?|vol\.?|tom\.?|to|from|toward|towards)\b/i.test(x) && /[a-z]/i.test(x))[0] || '';
    rest = rest.replace(/^on Psalms?$/i, 'on the Psalms').replace(/[,;:]$/, '');
    const head = series[1][0].toUpperCase() + series[1].slice(1).toLowerCase();
    w = `${PLURAL[head] || head} ${rest}`.trim();
  }
  // tidy: bracketed fragments, trailing numbers and punctuation, a ", Homily 17" tail, SHOUTED words
  w = w.replace(/\[[^\]]*\]?/g, ' ').replace(/,\s*vol(?:ume)?\.?\s*\w*$/i, '').replace(/\s+,/g, ',').replace(/,\s*(?:Homily|Sermon|Letter|Tractate|Lecture|Question|Discourse|Psalm)(?:\s+(?:\d+[A-Za-z]?|[IVXLC]+)\b.*)?$/i, '');
  for (let i = 0; i < 3; i++) w = w.replace(/[\s.,:;–—-]+$/, '').replace(/\s+(?:\d+|[IVXLC]+)[a-z]?$/, '');
  w = w.replace(/\b[A-Z]{2,}\b/g, (x) => (/^[IVXLC]+$/.test(x) ? x : x[0] + x.slice(1).toLowerCase()))
    .replace(/(?<=\S )(To|The|Of|On|And|In|For)\b/g, (x) => x.toLowerCase());
  return w.replace(/\s*\([^)]*$/, '').replace(/\s+/g, ' ').trim() || null;
}
