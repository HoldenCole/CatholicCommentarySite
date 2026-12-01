// Canonical book table (Catholic canon, 73 books, Catholic order).
//
// id      – our stable 3-letter id (USFM-style), used in URLs and data files
// name    – display name (modern Catholic usage, as in RSV-CE / NABRE)
// drName  – the name used in the Douay-Rheims, where it differs
// ebible  – book code used by ebible.org VPL files
// hcf     – book name used by the HistoricalChristianFaith commentary database
// cpdv    – page name on sacredbible.org/catholic (Catholic Public Domain Version)
// alt     – extra aliases accepted by the reference parser (lower-case, no dots)
export const BOOKS = [
  // Pentateuch
  { id: 'GEN', name: 'Genesis', ebible: 'GEN', hcf: 'Genesis', cpdv: 'OT-01_Genesis', testament: 'OT', alt: ['gen', 'gn', 'ge', 'genes'] },
  { id: 'EXO', name: 'Exodus', ebible: 'EXO', hcf: 'Exodus', cpdv: 'OT-02_Exodus', testament: 'OT', alt: ['exod', 'ex', 'exo'] },
  { id: 'LEV', name: 'Leviticus', ebible: 'LEV', hcf: 'Leviticus', cpdv: 'OT-03_Leviticus', testament: 'OT', alt: ['lev', 'lv', 'le'] },
  { id: 'NUM', name: 'Numbers', ebible: 'NUM', hcf: 'Numbers', cpdv: 'OT-04_Numbers', testament: 'OT', alt: ['num', 'nm', 'nb'] },
  { id: 'DEU', name: 'Deuteronomy', ebible: 'DEU', hcf: 'Deuteronomy', cpdv: 'OT-05_Deuteronomy', testament: 'OT', alt: ['deut', 'dt', 'deu'] },
  // Historical
  { id: 'JOS', name: 'Joshua', drName: 'Josue', ebible: 'JOS', hcf: 'Joshua', cpdv: 'OT-06_Joshua', testament: 'OT', alt: ['josh', 'jos', 'jsh', 'josue'] },
  { id: 'JDG', name: 'Judges', ebible: 'JDG', hcf: 'Judges', cpdv: 'OT-07_Judges', testament: 'OT', alt: ['judg', 'jdg', 'jgs', 'jg'] },
  { id: 'RUT', name: 'Ruth', ebible: 'RUT', hcf: 'Ruth', cpdv: 'OT-08_Ruth', testament: 'OT', alt: ['ru', 'rth', 'rut'] },
  { id: '1SA', name: '1 Samuel', drName: '1 Kings', ebible: '1SA', hcf: '1 Samuel', cpdv: 'OT-09_1-Samuel', testament: 'OT', alt: ['1 sam', '1 sm', '1sam', 'i samuel', '1 kgdms'] },
  { id: '2SA', name: '2 Samuel', drName: '2 Kings', ebible: '2SA', hcf: '2 Samuel', cpdv: 'OT-10_2-Samuel', testament: 'OT', alt: ['2 sam', '2 sm', '2sam', 'ii samuel', '2 kgdms'] },
  { id: '1KI', name: '1 Kings', drName: '3 Kings', ebible: '1KI', hcf: '1 Kings', cpdv: 'OT-11_1-Kings', testament: 'OT', alt: ['1 kgs', '1 ki', '1kgs', 'i kings', '3 kings', '3 kgdms', '3 kgs', '3 reg'] },
  { id: '2KI', name: '2 Kings', drName: '4 Kings', ebible: '2KI', hcf: '2 Kings', cpdv: 'OT-12_2-Kings', testament: 'OT', alt: ['2 kgs', '2 ki', '2kgs', 'ii kings', '4 kings', '4 kgdms', '4 kgs', '4 reg'] },
  { id: '1CH', name: '1 Chronicles', drName: '1 Paralipomenon', ebible: '1CH', hcf: '1 Chronicles', cpdv: 'OT-13_1-Chronicles', testament: 'OT', alt: ['1 chr', '1 chron', '1 par', '1 paralipomenon'] },
  { id: '2CH', name: '2 Chronicles', drName: '2 Paralipomenon', ebible: '2CH', hcf: '2 Chronicles', cpdv: 'OT-14_2-Chronicles', testament: 'OT', alt: ['2 chr', '2 chron', '2 par', '2 paralipomenon'] },
  { id: 'EZR', name: 'Ezra', drName: '1 Esdras', ebible: 'EZR', hcf: 'Ezra', cpdv: 'OT-15_Ezra', testament: 'OT', alt: ['ezr', 'ezra', '1 esdras', '1 esd'] },
  { id: 'NEH', name: 'Nehemiah', drName: '2 Esdras', ebible: 'NEH', hcf: 'Nehemiah', cpdv: 'OT-16_Nehemiah', testament: 'OT', alt: ['neh', 'ne', '2 esdras', 'nehemias', '2 esd'] },
  { id: 'TOB', name: 'Tobit', drName: 'Tobias', ebible: 'TOB', hcf: 'Tobit', cpdv: 'OT-17_Tobit', testament: 'OT', deutero: true, alt: ['tob', 'tb', 'tobias'] },
  { id: 'JDT', name: 'Judith', ebible: 'JDT', hcf: 'Judith', cpdv: 'OT-18_Judith', testament: 'OT', deutero: true, alt: ['jdt', 'jud th', 'jth'] },
  { id: 'EST', name: 'Esther', ebible: 'EST', ebibleAlt: 'ESG', hcf: 'Esther', cpdv: 'OT-19_Esther', testament: 'OT', alt: ['esth', 'est', 'es'] },
  { id: '1MA', name: '1 Maccabees', drName: '1 Machabees', ebible: '1MA', hcf: '1 Maccabees', cpdv: 'OT-45_1-Maccabees', testament: 'OT', deutero: true, alt: ['1 macc', '1 mc', '1 mac', '1 machabees', '1 mach'] },
  { id: '2MA', name: '2 Maccabees', drName: '2 Machabees', ebible: '2MA', hcf: '2 Maccabees', cpdv: 'OT-46_2-Maccabees', testament: 'OT', deutero: true, alt: ['2 macc', '2 mc', '2 mac', '2 machabees', '2 mach'] },
  // Wisdom
  { id: 'JOB', name: 'Job', ebible: 'JOB', hcf: 'Job', cpdv: 'OT-20_Job', testament: 'OT', alt: ['jb', 'job'] },
  { id: 'PSA', name: 'Psalms', singular: 'Psalm', ebible: 'PSA', hcf: 'Psalms', cpdv: 'OT-21_Psalms', testament: 'OT', alt: ['ps', 'pss', 'psa', 'psalm', 'psalms', 'psalter'] },
  { id: 'PRO', name: 'Proverbs', ebible: 'PRO', hcf: 'Proverbs', cpdv: 'OT-22_Proverbs', testament: 'OT', alt: ['prov', 'prv', 'pr', 'pro'] },
  { id: 'ECC', name: 'Ecclesiastes', ebible: 'ECC', hcf: 'Ecclesiastes', cpdv: 'OT-23_Ecclesiastes', testament: 'OT', alt: ['eccl', 'eccles', 'ecc', 'qoh', 'qoheleth'] },
  { id: 'SNG', name: 'Song of Songs', drName: 'Canticle of Canticles', ebible: 'SOL', hcf: 'Song of Solomon', cpdv: 'OT-24_Song', testament: 'OT', alt: ['song', 'sg', 'song of solomon', 'canticle of canticles', 'cant', 'canticles', 'sos'] },
  { id: 'WIS', name: 'Wisdom', ebible: 'WIS', hcf: 'Wisdom', cpdv: 'OT-25_Wisdom', testament: 'OT', deutero: true, alt: ['wis', 'ws', 'wisd', 'wisdom of solomon', 'sap', 'sapientia'] },
  { id: 'SIR', name: 'Sirach', drName: 'Ecclesiasticus', ebible: 'SIR', hcf: 'Sirach', cpdv: 'OT-26_Sirach', testament: 'OT', deutero: true, alt: ['sir', 'ecclus', 'ecclesiasticus', 'ben sira', 'eccli'] },
  // Prophets
  { id: 'ISA', name: 'Isaiah', drName: 'Isaias', ebible: 'ISA', hcf: 'Isaiah', cpdv: 'OT-27_Isaiah', testament: 'OT', alt: ['isa', 'is', 'isaias', 'isai'] },
  { id: 'JER', name: 'Jeremiah', drName: 'Jeremias', ebible: 'JER', hcf: 'Jeremiah', cpdv: 'OT-28_Jeremiah', testament: 'OT', alt: ['jer', 'jr', 'jeremias', 'jerem'] },
  { id: 'LAM', name: 'Lamentations', ebible: 'LAM', hcf: 'Lamentations', cpdv: 'OT-29_Lamentations', testament: 'OT', alt: ['lam', 'la'] },
  { id: 'BAR', name: 'Baruch', ebible: 'BAR', hcf: 'Baruch', cpdv: 'OT-30_Baruch', testament: 'OT', deutero: true, alt: ['bar', 'ba'] },
  { id: 'EZK', name: 'Ezekiel', drName: 'Ezechiel', ebible: 'EZE', hcf: 'Ezekiel', cpdv: 'OT-31_Ezekiel', testament: 'OT', alt: ['ezek', 'ez', 'eze', 'ezechiel', 'ezech'] },
  { id: 'DAN', name: 'Daniel', ebible: 'DAN', ebibleAlt: 'DNG', hcf: 'Daniel', cpdv: 'OT-32_Daniel', testament: 'OT', alt: ['dan', 'dn', 'da'] },
  { id: 'HOS', name: 'Hosea', drName: 'Osee', ebible: 'HOS', hcf: 'Hosea', cpdv: 'OT-33_Hosea', testament: 'OT', alt: ['hos', 'ho', 'osee'] },
  { id: 'JOL', name: 'Joel', ebible: 'JOE', hcf: 'Joel', cpdv: 'OT-34_Joel', testament: 'OT', alt: ['jl', 'joel'] },
  { id: 'AMO', name: 'Amos', ebible: 'AMO', hcf: 'Amos', cpdv: 'OT-35_Amos', testament: 'OT', alt: ['am', 'amos'] },
  { id: 'OBA', name: 'Obadiah', drName: 'Abdias', ebible: 'OBA', hcf: 'Obadiah', cpdv: 'OT-36_Obadiah', testament: 'OT', alt: ['obad', 'ob', 'abdias'] },
  { id: 'JON', name: 'Jonah', drName: 'Jonas', ebible: 'JON', hcf: 'Jonah', cpdv: 'OT-37_Jonah', testament: 'OT', alt: ['jon', 'jonah', 'jonas'] },
  { id: 'MIC', name: 'Micah', drName: 'Micheas', ebible: 'MIC', hcf: 'Micah', cpdv: 'OT-38_Micah', testament: 'OT', alt: ['mic', 'mi', 'micheas', 'mich'] },
  { id: 'NAM', name: 'Nahum', ebible: 'NAH', hcf: 'Nahum', cpdv: 'OT-39_Nahum', testament: 'OT', alt: ['nah', 'na'] },
  { id: 'HAB', name: 'Habakkuk', drName: 'Habacuc', ebible: 'HAB', hcf: 'Habakkuk', cpdv: 'OT-40_Habakkuk', testament: 'OT', alt: ['hab', 'hb', 'habacuc'] },
  { id: 'ZEP', name: 'Zephaniah', drName: 'Sophonias', ebible: 'ZEP', hcf: 'Zephaniah', cpdv: 'OT-41_Zephaniah', testament: 'OT', alt: ['zeph', 'zep', 'sophonias'] },
  { id: 'HAG', name: 'Haggai', drName: 'Aggeus', ebible: 'HAG', hcf: 'Haggai', cpdv: 'OT-42_Haggai', testament: 'OT', alt: ['hag', 'hg', 'aggeus'] },
  { id: 'ZEC', name: 'Zechariah', drName: 'Zacharias', ebible: 'ZEC', hcf: 'Zechariah', cpdv: 'OT-43_Zechariah', testament: 'OT', alt: ['zech', 'zec', 'zacharias', 'zach'] },
  { id: 'MAL', name: 'Malachi', drName: 'Malachias', ebible: 'MAL', hcf: 'Malachi', cpdv: 'OT-44_Malachi', testament: 'OT', alt: ['mal', 'ml', 'malachias'] },
  // Gospels & Acts
  { id: 'MAT', name: 'Matthew', ebible: 'MAT', hcf: 'Matthew', cpdv: 'NT-01_Matthew', testament: 'NT', alt: ['matt', 'mt', 'mat', 'matth', 'mathew'] },
  { id: 'MRK', name: 'Mark', ebible: 'MAR', hcf: 'Mark', cpdv: 'NT-02_Mark', testament: 'NT', alt: ['mk', 'mar', 'mrk', 'mr', 'marc'] },
  { id: 'LUK', name: 'Luke', ebible: 'LUK', hcf: 'Luke', cpdv: 'NT-03_Luke', testament: 'NT', alt: ['lk', 'luk', 'lu', 'luc', 'lucas'] },
  { id: 'JHN', name: 'John', ebible: 'JOH', hcf: 'John', cpdv: 'NT-04_John', testament: 'NT', alt: ['jn', 'jhn', 'joh', 'joann', 'joan', 'jo', 'ioann', 'ioan', 'johan'] },
  { id: 'ACT', name: 'Acts', ebible: 'ACT', hcf: 'Acts', cpdv: 'NT-05_Acts', testament: 'NT', alt: ['acts', 'ac', 'act', 'acts of the apostles'] },
  // Epistles
  { id: 'ROM', name: 'Romans', ebible: 'ROM', hcf: 'Romans', cpdv: 'NT-06_Romans', testament: 'NT', alt: ['rom', 'rm', 'ro'] },
  { id: '1CO', name: '1 Corinthians', ebible: '1CO', hcf: '1 Corinthians', cpdv: 'NT-07_1-Corinthians', testament: 'NT', alt: ['1 cor', '1 co', '1cor'] },
  { id: '2CO', name: '2 Corinthians', ebible: '2CO', hcf: '2 Corinthians', cpdv: 'NT-08_2-Corinthians', testament: 'NT', alt: ['2 cor', '2 co', '2cor'] },
  { id: 'GAL', name: 'Galatians', ebible: 'GAL', hcf: 'Galatians', cpdv: 'NT-09_Galatians', testament: 'NT', alt: ['gal', 'ga', 'galat'] },
  { id: 'EPH', name: 'Ephesians', ebible: 'EPH', hcf: 'Ephesians', cpdv: 'NT-10_Ephesians', testament: 'NT', alt: ['eph', 'ep', 'ephes'] },
  { id: 'PHP', name: 'Philippians', ebible: 'PHI', hcf: 'Philippians', cpdv: 'NT-11_Philippians', testament: 'NT', alt: ['phil', 'php', 'phl', 'philipp'] },
  { id: 'COL', name: 'Colossians', ebible: 'COL', hcf: 'Colossians', cpdv: 'NT-12_Colossians', testament: 'NT', alt: ['col', 'coloss'] },
  { id: '1TH', name: '1 Thessalonians', ebible: '1TH', hcf: '1 Thessalonians', cpdv: 'NT-13_1-Thessalonians', testament: 'NT', alt: ['1 thess', '1 thes', '1 th'] },
  { id: '2TH', name: '2 Thessalonians', ebible: '2TH', hcf: '2 Thessalonians', cpdv: 'NT-14_2-Thessalonians', testament: 'NT', alt: ['2 thess', '2 thes', '2 th'] },
  { id: '1TI', name: '1 Timothy', ebible: '1TI', hcf: '1 Timothy', cpdv: 'NT-15_1-Timothy', testament: 'NT', alt: ['1 tim', '1 tm', '1 ti'] },
  { id: '2TI', name: '2 Timothy', ebible: '2TI', hcf: '2 Timothy', cpdv: 'NT-16_2-Timothy', testament: 'NT', alt: ['2 tim', '2 tm', '2 ti'] },
  { id: 'TIT', name: 'Titus', ebible: 'TIT', hcf: 'Titus', cpdv: 'NT-17_Titus', testament: 'NT', alt: ['tit', 'ti'] },
  { id: 'PHM', name: 'Philemon', ebible: 'PHM', hcf: 'Philemon', cpdv: 'NT-18_Philemon', testament: 'NT', alt: ['phlm', 'phm', 'philem'] },
  { id: 'HEB', name: 'Hebrews', ebible: 'HEB', hcf: 'Hebrews', cpdv: 'NT-19_Hebrews', testament: 'NT', alt: ['heb', 'hebr'] },
  { id: 'JAS', name: 'James', ebible: 'JAM', hcf: 'James', cpdv: 'NT-20_James', testament: 'NT', alt: ['jas', 'jam', 'jm', 'jac', 'jacob'] },
  { id: '1PE', name: '1 Peter', ebible: '1PE', hcf: '1 Peter', cpdv: 'NT-21_1-Peter', testament: 'NT', alt: ['1 pet', '1 pt', '1 pe', '1 petr'] },
  { id: '2PE', name: '2 Peter', ebible: '2PE', hcf: '2 Peter', cpdv: 'NT-22_2-Peter', testament: 'NT', alt: ['2 pet', '2 pt', '2 pe', '2 petr'] },
  { id: '1JN', name: '1 John', ebible: '1JO', hcf: '1 John', cpdv: 'NT-23_1-John', testament: 'NT', alt: ['1 jn', '1 jo', '1 joh', '1 john'] },
  { id: '2JN', name: '2 John', ebible: '2JO', hcf: '2 John', cpdv: 'NT-24_2-John', testament: 'NT', alt: ['2 jn', '2 jo', '2 joh'] },
  { id: '3JN', name: '3 John', ebible: '3JO', hcf: '3 John', cpdv: 'NT-25_3-John', testament: 'NT', alt: ['3 jn', '3 jo', '3 joh'] },
  { id: 'JUD', name: 'Jude', ebible: 'JUD', hcf: 'Jude', cpdv: 'NT-26_Jude', testament: 'NT', alt: ['jude', 'jud', 'jd'] },
  { id: 'REV', name: 'Revelation', drName: 'Apocalypse', ebible: 'REV', hcf: 'Revelation', cpdv: 'NT-27_Revelation', testament: 'NT', alt: ['rev', 'rv', 'apoc', 'apocalypse', 'revelations'] },
];

/** Books with a single chapter: "Jude 3" means Jude 1:3. */
export const ONE_CHAPTER = new Set(['OBA', 'PHM', '2JN', '3JN', 'JUD']);

export const BOOK_BY_ID = Object.fromEntries(BOOKS.map((b) => [b.id, b]));

/** Normalise a book name for lookup: lower-case, strip dots, collapse spaces, roman numerals → digits. */
export function normBookName(s) {
  return s
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/^(iii|ii|i)\s+/, (m) => ({ 'i ': '1 ', 'ii ': '2 ', 'iii ': '3 ' })[m])
    .replace(/^(first|second|third)\s+/, (m) => ({ 'first ': '1 ', 'second ': '2 ', 'third ': '3 ' })[m])
    .replace(/^([123])\s*/, '$1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

const LOOKUP = new Map();
for (const b of BOOKS) {
  const keys = [b.id, b.name, b.singular, b.hcf, ...(b.alt || [])].filter(Boolean);
  for (const k of keys) {
    const n = normBookName(k);
    // first writer wins so that modern names take precedence over Douay names
    if (!LOOKUP.has(n)) LOOKUP.set(n, b.id);
  }
  const nid = normBookName(b.id);
  LOOKUP.set(nid, b.id);
}
// Douay names that do not collide with modern ones
for (const b of BOOKS) {
  if (b.drName) {
    const n = normBookName(b.drName);
    if (!LOOKUP.has(n)) LOOKUP.set(n, b.id);
  }
}

// Douay-Rheims numbering of Samuel/Kings ("1 Kings" = 1 Samuel … "4 Kings" = 2 Kings).
const DOUAY = new Map([['1 kings', '1SA'], ['2 kings', '2SA'], ['1 kgs', '1SA'], ['2 kgs', '2SA'], ['1 reg', '1SA'], ['2 reg', '2SA']]);

/**
 * Resolve any accepted book name/abbreviation to a book id, or null.
 * With { douay: true }, "1 Kings"/"2 Kings" mean 1/2 Samuel (Douay-Rheims / 1962 Missal usage).
 */
export function findBook(name, { douay = false } = {}) {
  const n = normBookName(name);
  if (douay && DOUAY.has(n)) return DOUAY.get(n);
  return LOOKUP.get(n) || null;
}
