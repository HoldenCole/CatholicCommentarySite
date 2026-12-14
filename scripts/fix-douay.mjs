// Corrections to the Douay-Rheims text as imported (ebible's engDRA, from a scan of the Challoner revision):
// words the scan lost, a few verses whose words slid into the next verse (so the English stood beside the
// wrong Latin), and plain scanning errors. Each was checked against the Challoner text and the Clementine
// Vulgate. Every fix applies only where the faulty text is still there, so it is safe to run again.
// Run by import-bibles, or alone: node scripts/fix-douay.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'data', 'bibles', 'dra');

// [book, chapter, verse, wrong, right]
export const WORDS = [
  ['PSA', 127, 3, 'on the sides of thy house.', 'on the sides of thy house. Thy children as olive plants, round about thy table.'],
  ['ISA', 5, 4, 'that I have not done to it?', 'that I have not done to it? was it that I looked that it should bring forth grapes, and it hath brought forth wild grapes?'],
  ['PSA', 141, 4, 'then thou newest my paths.', 'then thou knewest my paths. In this way wherein I walked, they have hidden a snare for me.'],
  ['PSA', 140, 1, 'cried to the, O Lord', 'cried to thee, O Lord'],
  ['1CH', 20, 3, 'alibis', 'all his'], ['2CH', 9, 29, 'boobs', 'books'], ['2CO', 7, 1, 'sactification', 'sanctification'],
  ['2CO', 10, 5, 'exhalteth', 'exalteth'], ['2KI', 14, 28, 'velour', 'valour'], ['NUM', 11, 5, 'the Ash', 'the fish'],
  ['REV', 17, 2, 'whine', 'wine'], ['1SA', 2, 28, 'sitar', 'altar'], ['2MA', 14, 14, 'docks', 'flocks'],
  ['JER', 29, 8, 'Lord of hoses', 'Lord of hosts'], ['LUK', 17, 35, 'keft', 'left'], ['MRK', 2, 16, 'disiples', 'disciples'],
  ['MAT', 8, 6, 'grieviously', 'grievously'], ['ISA', 5, 2, 'broutht', 'brought'], ['ISA', 5, 5, 'wnat', 'what'],
  ['TOB', 7, 4, 'captiveof', 'captive of'], ['BAR', 3, 35, 'cheerfu Iness', 'cheerfulness'], ['EZK', 28, 13, 'teas', 'was'],
  ['NEH', 9, 4, 'seep', 'step'], ['JER', 7, 19, 'contenance', 'countenance'], ['JER', 13, 2, 'accoding', 'according'],
  ['1SA', 28, 5, 'Plilistines', 'Philistines'], ['2MA', 11, 8, 'jerusatem', 'Jerusalem'], ['1KI', 14, 21, ' wee ', ' was '],
  ['2SA', 18, 31, 'bad passed', 'had passed'], ['ISA', 30, 19, 'he shell hear', 'he shall hear'],
  ['PRO', 14, 2, 'feareth God, Cis despised', 'feareth God, is despised'], ['NUM', 24, 3, 'whose eye ire stopped', 'whose eye is stopped'],
];

// words that belong to the end of one verse but were printed at the start of the next, or the reverse:
// [book, chapter, verse, words]; 'back' moves the words opening verse+1 to the end of verse, 'on' moves the words
// ending verse to the start of verse+1
export const MOVES = [
  ['GEN', 7, 2, 'back', 'But of the beasts that are unclean two and two, the male and the female.'],
  ['1SA', 24, 14, 'on', 'After whom dost thou come out, O king of Israel?'],
  ['2SA', 18, 30, 'back', 'And when he had passed, and stood still,'],
  ['PSA', 37, 12, 'back', 'And they that sought my soul used violence.'],
  ['PSA', 38, 11, 'on', 'The strength of thy hand hath made me faint in rebukes:'],
  ['MAL', 1, 6, 'back', 'To you, O priests, that despise my name, and have said: Wherein have we despised thy name?'],
  ['JDT', 1, 2, 'on', 'But on the square of them, each side was extended the space of twenty feet.'],
  ['ACT', 8, 7, 'back', 'And many, taken with the palsy, and that were lame, were healed.'],
  ['ACT', 8, 8, 'back', 'There was therefore great joy in that city.'],
];

const lowerFirst = (s) => s.replace(/^(\s*)([A-Z])(?=[a-z])/, (_, w, c) => w + c.toLowerCase());
const upperFirst = (s) => s.replace(/^(\s*)([a-z])/, (_, w, c) => w + c.toUpperCase());

export function fixDouay() {
  let n = 0;
  const books = new Map();
  const book = (b) => {
    if (!books.has(b)) books.set(b, JSON.parse(fs.readFileSync(path.join(DIR, `${b}.json`), 'utf8')));
    return books.get(b);
  };
  for (const [b, c, v, wrong, right] of WORDS) {
    const ch = book(b).chapters[c];
    if (ch?.[v]?.includes(wrong) && !ch[v].includes(right)) { ch[v] = ch[v].replace(wrong, right); n++; }
  }
  for (const [b, c, v, dir, words] of MOVES) {
    const ch = book(b).chapters[c];
    if (ch?.[v] == null || !ch[v + 1]) continue;
    if (dir === 'back' && ch[v + 1].startsWith(words)) {
      ch[v] = `${ch[v].trim()} ${words}`.trim();
      ch[v + 1] = upperFirst(ch[v + 1].slice(words.length).trim());
      n++;
    } else if (dir === 'on' && ch[v].trim().endsWith(words)) {
      ch[v] = ch[v].trim().slice(0, -words.length).trim();
      ch[v + 1] = `${words} ${/[.!]$/.test(words) ? ch[v + 1].trim() : lowerFirst(ch[v + 1].trim())}`;
      n++;
    }
  }
  for (const [b, data] of books) fs.writeFileSync(path.join(DIR, `${b}.json`), JSON.stringify(data));
  return n;
}

if (import.meta.url === `file://${process.argv[1]}`) console.log(`${fixDouay()} Douay-Rheims fixes applied`);
