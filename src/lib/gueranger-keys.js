// Keys that match a chapter of Dom Guéranger's The Liturgical Year to a day of the 1962 calendar.
// Both his headings ("WEDNESDAY, FOURTH WEEK OF LENT", "THIRD SUNDAY OF ADVENT", "DEC. 7. ST. AMBROSE") and the
// Missal's titles ("Feria IV after the IV Sunday of Lent", "III Sunday of Advent") reduce to the same key:
//   "sun:lent:4", "wd:lent:4:wed", "week:advent:1", "feast:ascension", or a date "12-07".
const ORD = { FIRST: 1, SECOND: 2, THIRD: 3, FOURTH: 4, FIFTH: 5, SIXTH: 6, SEVENTH: 7, EIGHTH: 8, NINTH: 9, TENTH: 10, ELEVENTH: 11, TWELFTH: 12, THIRTEENTH: 13, FOURTEENTH: 14, FIFTEENTH: 15, SIXTEENTH: 16, SEVENTEENTH: 17, EIGHTEENTH: 18, NINETEENTH: 19, TWENTIETH: 20 };
const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12, XIII: 13, XIV: 14, XV: 15, XVI: 16, XVII: 17, XVIII: 18, XIX: 19, XX: 20, XXI: 21, XXII: 22, XXIII: 23, XXIV: 24 };
const MONTHS = { JAN: 1, FEB: 2, MAR: 3, MARCH: 3, APR: 4, APRIL: 4, MAY: 5, JUNE: 6, JUN: 6, JULY: 7, JUL: 7, AUG: 8, SEPT: 9, SEP: 9, OCT: 10, NOV: 11, DEC: 12, JANUARY: 1, FEBRUARY: 2, AUGUST: 8, SEPTEMBER: 9, OCTOBER: 10, NOVEMBER: 11, DECEMBER: 12 };
const FERIA = { II: 'mon', III: 'tue', IV: 'wed', V: 'thu', VI: 'fri' };
const DAYS = { MONDAY: 'mon', TUESDAY: 'tue', WEDNESDAY: 'wed', THURSDAY: 'thu', FRIDAY: 'fri', SATURDAY: 'sat', SUNDAY: 'sun' };
const SEASONS = ['ADVENT', 'LENT', 'EPIPHANY', 'EASTER', 'PENTECOST'];
const FEASTS = [
  [/SEPTUAGESIMA/, 'septuagesima'], [/SEXAGESIMA/, 'sexagesima'], [/QUINQUAGESIMA/, 'quinquagesima'], [/ASH WEDNESDAY/, 'ash-wednesday'],
  [/PALM SUNDAY/, 'palm-sunday'], [/MAUNDY|HOLY THURSDAY/, 'holy-thursday'], [/GOOD FRIDAY/, 'good-friday'], [/HOLY SATURDAY/, 'holy-saturday'],
  [/^EASTER SUNDAY|^EASTER DAY|^SUNDAY OF THE RESURRECTION/, 'easter'], [/LOW SUNDAY|QUASIMODO/, 'low-sunday'], [/^(?:THE )?ASCENSION(?: DAY| OF OUR LORD)?$|^ASCENSION DAY/, 'ascension'],
  [/^PENTECOST SUNDAY$|^PENTECOST$|WHIT ?SUNDAY|^PENTECOST SUNDAY/, 'pentecost'], [/^TRINITY SUNDAY$|^(?:THE )?(?:FEAST OF THE )?MOST HOLY TRINITY$/, 'trinity'], [/^(?:THE )?(?:FEAST OF )?CORPUS CHRISTI$/, 'corpus-christi'],
  [/^(?:THE )?(?:FEAST OF THE )?(?:MOST )?SACRED HEART/, 'sacred-heart'], [/CHRISTMAS EVE|VIGIL OF CHRISTMAS/, 'christmas-eve'], [/^CHRISTMAS|NATIVITY OF OUR LORD/, 'christmas'], [/EPIPHANY OF|^THE EPIPHANY$|^EPIPHANY$/, 'epiphany'],
  [/CIRCUMCISION|OCTAVE DAY OF CHRISTMAS/, 'circumcision'], [/HOLY FAMILY/, 'holy-family'], [/HOLY NAME OF JESUS/, 'holy-name'], [/CHRIST THE KING/, 'christ-the-king'],
];
// OCR slips in the scanned running heads
const FIX = [[/\bOP\b/g, 'OF'], [/[OC]H[BR]I[S8]?TI|OHRISTI|CHRI8TI|CHBISTI|CHRI[S8]TI/g, 'CHRISTI'], [/SAORED|SACBED|SAGRED/g, 'SACRED'], [/\bO J\b|\bOP\b/g, 'OF'], [/TIM[SB] AFTER/g, 'TIME AFTER'], [/PENTEOOST|PENTEGOST/g, 'PENTECOST'], [/ADVBNT/g, 'ADVENT'], [/\s+/g, ' ']];

export function gKey(label) {
  let t = String(label).toUpperCase().replace(/[’']/g, "'").replace(/[^A-Z0-9 ,.'-]/g, ' ');
  for (const [re, to] of FIX) t = t.replace(re, to);
  t = t.replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
  t = t.replace(/\b1ST\b/g, 'FIRST').replace(/\b2ND\b/g, 'SECOND').replace(/\b3RD\b/g, 'THIRD').replace(/\b4TH\b/g, 'FOURTH').replace(/\b5TH\b/g, 'FIFTH').replace(/\b6TH\b/g, 'SIXTH');
  let m;
  // dates: "DEC 7 ST AMBROSE", "DECEMBER FIRST"
  if ((m = t.match(/^(JAN|FEB|MARCH|MAR|APRIL|APR|MAY|JUNE|JUN|JULY|JUL|AUG|SEPT|SEP|OCT|NOV|DEC)[A-Z]*\s+(\d{1,2})\b/))) return `${pad(MONTHS[m[1]])}-${pad(+m[2])}`;
  if ((m = t.match(/^(JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)\s+([A-Z]+(?:-[A-Z]+)?)\b/)) && ordinalWord(m[2])) return `${pad(MONTHS[m[1]])}-${pad(ordinalWord(m[2]))}`;
  if (/WITHIN THE OCTAVE|OCTAVE DAY OF (?!CHRISTMAS)|^OCTAVE OF/.test(t)) return null;
  const lead = t.replace(/^(?:THE |FEAST OF THE |FEAST OF )+/, '');
  if (!/^(CHAP|[IVX]+ )/.test(t)) for (const [re, k] of FEASTS) if (re.test(lead) && (re.source.startsWith('^') || lead.search(re) < 12)) return `feast:${k}`;
  const season = SEASONS.find((s) => t.includes(s))?.toLowerCase();
  // Missal: "II Sunday of Lent", "Feria IV after the IV Sunday of Lent", "Saturday after the II Sunday of Lent", "Ember Wednesday of Lent"
  if ((m = t.match(/^([IVX]+) SUNDAY (?:OF|AFTER)/)) && season) return `sun:${season}:${ROMAN[m[1]]}`;
  if ((m = t.match(/^FERIA ([IV]+) AFTER (?:THE )?([IVX]+) SUNDAY/)) && season) return `wd:${season}:${ROMAN[m[2]]}:${FERIA[m[1]]}`;
  if ((m = t.match(/^SATURDAY AFTER (?:THE )?([IVX]+) SUNDAY/)) && season) return `wd:${season}:${ROMAN[m[1]]}:sat`;
  if ((m = t.match(/^EMBER (WEDNESDAY|FRIDAY|SATURDAY)/)) && season) return `wd:${season}:${season === 'advent' ? 3 : season === 'pentecost' ? 0 : 1}:${DAYS[m[1]]}`;
  if ((m = t.match(/^(MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY) (?:OF|IN) HOLY WEEK/))) return `wd:holy:0:${DAYS[m[1]]}`;
  if ((m = t.match(/^FERIA ([IV]+) OF (PASSION|HOLY) WEEK/))) return m[2] === 'HOLY' ? `wd:holy:0:${FERIA[m[1]]}` : `wd:lent:5:${FERIA[m[1]]}`;
  if ((m = t.match(/^(MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY) (?:IN|WITHIN) THE OCTAVE OF EASTER/))) return `wd:easter:0:${DAYS[m[1]]}`;
  if ((m = t.match(/^(MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY) (?:AFTER|IN|WITHIN THE OCTAVE OF|OF) (?:PENTECOST|WHITSUN)/)) || (m = t.match(/^WHIT[- ]?(MONDAY|TUESDAY)/))) return `wd:pentecost:0:${DAYS[m[1]]}`;
  if ((m = t.match(/^EASTER (MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY)/)) || (m = t.match(/^(MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY) (?:OF|IN) EASTER WEEK/))) return `wd:easter:0:${DAYS[m[1]]}`;
  if ((m = t.match(/^(MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY) (?:OF|IN) PASSION WEEK/))) return `wd:lent:5:${DAYS[m[1]]}`;
  if ((m = t.match(/^PASSION SUNDAY/))) return 'sun:lent:5';
  if ((m = t.match(/^(?:FERIA (V|VI)|(THURSDAY|FRIDAY|SATURDAY)) AFTER ASH WEDNESDAY/))) return `wd:ash:${m[1] ? FERIA[m[1]] : DAYS[m[2]]}`;
  if ((m = t.match(/^(MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY) IN EMBER WEEK/)) && season) return `wd:${season}:${season === 'advent' ? 3 : 1}:${DAYS[m[1]]}`;
  // Guéranger: "THIRD SUNDAY OF ADVENT", "WEDNESDAY, FOURTH WEEK OF LENT", "OF THE FIRST WEEK OF ADVENT"
  if ((m = t.match(/^(?:THE )?([A-Z]+(?:-[A-Z]+)?) SUNDAY (?:OF|AFTER|IN) /)) && season && ordinalWord(m[1])) return `sun:${season}:${ordinalWord(m[1])}`;
  if ((m = t.match(/^(MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY) (?:OF THE |IN THE )?([A-Z]+) WEEK OF (LENT|ADVENT)/))) return `wd:${m[3].toLowerCase()}:${ordinalWord(m[2])}:${DAYS[m[1]]}`;
  if ((m = t.match(/^(?:OF THE )?([A-Z]+) WEEK OF ADVENT/)) && ordinalWord(m[1])) return `week:advent:${ordinalWord(m[1])}`;
  return null;
}
const pad = (n) => String(n).padStart(2, '0');
function ordinalWord(w) {
  if (ORD[w]) return ORD[w];
  const m = w.match(/^TWENTY-?([A-Z]+)$/);
  if (m) return 20 + (ORD[m[1]] || 0);
  if (w === 'LAST') return 24;
  return null;
}
/** The fallback for a weekday without its own chapter: the week's general chapter */
export const weekKey = (k) => (k && k.startsWith('wd:advent:') ? `week:advent:${k.split(':')[2]}` : null);
