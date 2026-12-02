// Words of Scripture whose original carries more than a translation can: chosen because the Fathers, Doctors and
// saints (or the Church's scholars) wrote about the word itself. Each is marked in the Douay where it stands and
// opens a short note with the original, what it means, how the Vulgate and the Douay render it, and the writers'
// own words on it, gathered from the commentary by `match` (scripts/build-words.mjs).
//   id, lang, word (original script), tr (transliteration), cat, refs [[reference (modern numbering), Douay phrase
//   to mark, Vulgate phrase to mark]], sense (a line), note (a few sentences), match (a pattern that finds the
//   writers discussing the word), differ (where the Fathers disagree), sources [[label, url]]
export const CATS = [
  ['god', 'God and his names'],
  ['christ', 'Christ'],
  ['mary', 'Mary'],
  ['sacraments', 'Worship and the sacraments'],
  ['grace', 'Sin, grace and conversion'],
  ['church', 'The Church'],
  ['names', 'Names that mean something'],
  ['readings', 'Where the texts read differently'],
];

export const WORDS = [
  {
    id: 'epiousios', lang: 'Greek', word: 'ἐπιούσιος', tr: 'epiousios', cat: 'sacraments',
    refs: [['Matthew 6:11', 'supersubstantial bread', 'panem nostrum supersubstantialem'], ['Luke 11:3', 'daily bread', 'panem nostrum quotidianum']],
    sense: 'The bread asked for in the Our Father: a word found nowhere else in Greek.',
    note: 'The word is not found in any earlier Greek writing; Origen already remarked that the Evangelists seem to have formed it. It is built from epi ("upon", "over") and ousia ("being", "substance") or from the verb for "coming". St. Jerome rendered it supersubstantialem in Matthew and kept the older quotidianum ("daily") in Luke; the Douay follows him in both. The Fathers read both senses together: the bread for each day, and the bread above all substance, the Eucharist.',
    match: 'ἐπιούσι|epiousi|supersubstantial|super-substantial',
    sources: [['Catechism of the Catholic Church 2837', 'https://www.vatican.va/archive/ENG0015/__P9V.HTM']],
  },
];
export const WORD_BY_ID = Object.fromEntries(WORDS.map((w) => [w.id, w]));
