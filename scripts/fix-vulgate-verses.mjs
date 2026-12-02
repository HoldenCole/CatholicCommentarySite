// The Vulgate text we import divides a few verses differently from the Douay-Rheims (which follows the Clementine
// Vulgate's numbering): one verse split in two, or two joined. Left alone, every verse after the break would stand
// beside the wrong English. Each fix below was checked by reading both texts; it runs only on the chapter as first
// imported (its verse count), so it is safe to run again. Run by import-bibles, or alone: node scripts/fix-vulgate-verses.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'data', 'bibles', 'vul');

// [book, chapter, verse count as imported, operations]; split: [verse, the words that begin the next verse]; join: [verse]
export const FIXES = [
  ['1TH', 4, 18, [['join', 11]]],
  ['2CO', 1, 23, [['split', 23, 'non quia dominamur']]],
  ['2TH', 2, 17, [['join', 10]]],
  ['GEN', 5, 31, [['split', 31, 'Noë vero']]],
  ['ISA', 45, 25, [['split', 23, 'quia mihi curvabitur']]],
  ['ISA', 46, 13, [['join', 11]]],
  ['JDT', 4, 17, [['join', 5]]],
  ['JHN', 11, 56, [['split', 56, 'Dederant autem']]],
  ['PSA', 15, 10, [['split', 10, 'Notas mihi']]],
  ['PSA', 19, 10, [['join', 9]]],
  ['PSA', 42, 5, [['split', 4, 'Confitebor tibi'], ['split', 6, 'Spera in Deo'], ['join', 5]]],
  ['PSA', 125, 6, [['split', 6, 'Venientes autem']]],
  ['PSA', 135, 26, [['split', 26, 'Confitemini Domino dominorum']]],
  ['SIR', 29, 35, [['join', 16]]],
  ['TOB', 7, 20, [['split', 3, 'At illi dixerunt'], ['join', 7]]],
];

/** verses as an array (index 0 = verse 1) back to { "1": … } */
const toObj = (list) => Object.fromEntries(list.map((t, i) => [String(i + 1), t]));

export function fixChapter(verses, ops) {
  const list = Object.keys(verses).map(Number).sort((a, b) => a - b).map((v) => verses[v]);
  for (const [op, v, words] of ops) {
    if (op === 'split') {
      const t = list[v - 1];
      const at = t.indexOf(words);
      if (at <= 0) throw new Error(`split ${v}: "${words}" not found`);
      list.splice(v - 1, 1, t.slice(0, at).trim(), t.slice(at).replace(/^./, (c) => c.toUpperCase()).trim());
    } else if (op === 'join') {
      list.splice(v - 1, 2, `${list[v - 1]} ${list[v]}`);
    }
  }
  return toObj(list);
}

export function fixVulgate() {
  let n = 0;
  for (const [book, c, before, ops] of FIXES) {
    const f = path.join(DIR, `${book}.json`);
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    const ch = d.chapters[c] || d.chapters[String(c)];
    if (!ch || Object.keys(ch).length !== before) continue; // already fixed, or a different source
    const [op, v, words] = ops[0];
    if (op === 'split' && !(ch[v] || ch[String(v)] || '').slice(1).includes(words)) continue; // already split
    d.chapters[String(c)] = fixChapter(ch, ops);
    fs.writeFileSync(f, JSON.stringify(d));
    n++;
  }
  return n;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`fixed ${fixVulgate()} chapters`);
