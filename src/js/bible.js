// Bible reader (Douay-Rheims) with clickable verses.
import { BOOKS, BOOK_BY_ID } from '../lib/books.js';
import { toCanonical, vulgPsalmLabel } from '../lib/versification.js';
import { formatRange } from '../lib/reference.js';
import { bibleIndex, bibleBook, commentaryChapter, authors, BIBLE_SCHEME } from './data.js';
import { openPanel } from './commentary.js';
import { esc } from './util.js';

const GROUPS = [
  ['The Pentateuch', ['GEN', 'EXO', 'LEV', 'NUM', 'DEU']],
  ['Historical Books', ['JOS', 'JDG', 'RUT', '1SA', '2SA', '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'TOB', 'JDT', 'EST', '1MA', '2MA']],
  ['Wisdom Books', ['JOB', 'PSA', 'PRO', 'ECC', 'SNG', 'WIS', 'SIR']],
  ['The Prophets', ['ISA', 'JER', 'LAM', 'BAR', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO', 'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL']],
  ['The Gospels & Acts', ['MAT', 'MRK', 'LUK', 'JHN', 'ACT']],
  ['The Letters & Revelation', ['ROM', '1CO', '2CO', 'GAL', 'EPH', 'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM', 'HEB', 'JAS', '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV']],
];

const chapterName = (book, c) => (book === 'PSA' ? `Psalm ${c} (${vulgPsalmLabel(c)})` : `${BOOK_BY_ID[book].name} ${c}`);

export async function renderBible(view, [book, chapter], params) {
  if (!book) return renderBooks(view);
  if (!BOOK_BY_ID[book]) { view.innerHTML = '<div class="error">Unknown book.</div>'; return; }
  if (!chapter) return renderChapters(view, book);
  return renderChapter(view, book, +chapter, params);
}

function renderBooks(view) {
  view.innerHTML = `
    <h1 class="page-title">The Holy Bible</h1>
    <p class="hint">Douay-Rheims, Challoner revision. Choose a book, or search a passage above. Douay names are shown under the modern names.</p>
    ${GROUPS.map(([title, ids]) => `
      <section class="book-section"><h2>${title}</h2>
        <div class="book-grid">${ids.map((id) => { const b = BOOK_BY_ID[id]; return `<a href="#/bible/${id}">${esc(b.name)}${b.drName ? `<span class="dr">${esc(b.drName)}</span>` : ''}</a>`; }).join('')}</div>
      </section>`).join('')}`;
}

async function renderChapters(view, book) {
  const b = BOOK_BY_ID[book];
  const idx = await bibleIndex();
  const chapters = idx.books.find((x) => x.id === book)?.chapters || [];
  view.innerHTML = `
    <div class="crumbs"><a href="#/bible">Bible</a> › ${esc(b.name)}</div>
    <h1 class="page-title">${esc(b.name)}${b.drName ? ` <span class="muted" style="font-size:.6em">(${esc(b.drName)})</span>` : ''}</h1>
    ${book === 'PSA' ? '<p class="hint">The Douay-Rheims numbers the Psalms after the Latin Vulgate. The modern (Hebrew) number is shown underneath.</p>' : ''}
    <div class="chapter-grid">${chapters.map((c) => `<a href="#/bible/${book}/${c}">${c}${book === 'PSA' && vulgPsalmLabel(c) !== String(c) ? `<small>${vulgPsalmLabel(c)}</small>` : ''}</a>`).join('')}</div>`;
}

async function renderChapter(view, book, chapter, params) {
  const b = BOOK_BY_ID[book];
  const [data, idx, A] = await Promise.all([bibleBook(book), bibleIndex(), authors()]);
  const verses = data.chapters[chapter];
  if (!verses) { view.innerHTML = '<div class="error">Chapter not found.</div>'; return; }
  const chapters = idx.books.find((x) => x.id === book).chapters;
  const ci = chapters.indexOf(chapter);
  const prev = chapters[ci - 1], next = chapters[ci + 1];
  const nums = Object.keys(verses).map(Number).sort((x, y) => x - y);
  const canon = Object.fromEntries(nums.map((v) => [v, toCanonical(BIBLE_SCHEME, book, chapter, v)]));

  view.innerHTML = `
    <div class="crumbs"><a href="#/bible">Bible</a> › <a href="#/bible/${book}">${esc(b.name)}</a> › ${chapter}</div>
    <h1 class="page-title">${esc(chapterName(book, chapter))}</h1>
    <div class="chapter-nav">
      ${prev ? `<a class="btn" href="#/bible/${book}/${prev}">‹ ${prev}</a>` : '<span></span>'}
      <span class="hint" style="margin:0;text-align:center">Tap a verse for commentary · <span style="color:var(--accent);font-weight:600">blue</span> numbers have some</span>
      ${next ? `<a class="btn" href="#/bible/${book}/${next}">${next} ›</a>` : '<span></span>'}
    </div>
    <div class="verses">${nums.map((v) => `<span class="verse" data-v="${v}"><span class="vn" data-cc="${v}">${v}</span>${esc(verses[v])}</span> `).join('')}</div>
    <div class="selbar" hidden><div class="inner"><span class="sel-label"></span><button data-open>Commentary</button><button class="x" data-clear aria-label="Clear selection">✕</button></div></div>
    <div class="chapter-nav" style="margin-top:28px">
      ${prev ? `<a class="btn" href="#/bible/${book}/${prev}">‹ ${esc(chapterName(book, prev))}</a>` : '<span></span>'}
      ${next ? `<a class="btn" href="#/bible/${book}/${next}">${esc(chapterName(book, next))} ›</a>` : '<span></span>'}
    </div>`;

  // commentary counts per verse (Catholic tradition)
  const canonChapters = [...new Set(Object.values(canon).map(([c]) => c))];
  Promise.all(canonChapters.map((c) => commentaryChapter(book, c))).then((lists) => {
    const entries = lists.flat().filter((e) => A[e.a] && ['catholic', 'scripture'].includes(A[e.a].tradition));
    for (const v of nums) {
      const [c, cv] = canon[v];
      const k = c * 10000 + cv;
      const n = entries.filter((e) => e.s[0] * 10000 + e.s[1] <= k && k <= e.e[0] * 10000 + e.e[1]).length;
      const el = view.querySelector(`[data-cc="${v}"]`);
      if (el && n) { el.classList.add('has'); el.title = `${n} commentaries`; }
    }
  });

  // selection
  let sel = null; // [from, to] Douay verse numbers
  const bar = view.querySelector('.selbar');
  const ranges = () => {
    const [a, z] = sel;
    return [{ book, start: canon[a], end: canon[z] }];
  };
  const label = () => (sel[0] === sel[1] ? `${chapterName(book, chapter)}:${sel[0]}` : `${chapterName(book, chapter)}:${sel[0]}–${sel[1]}`);
  function paint() {
    view.querySelectorAll('.verse').forEach((el) => {
      const v = +el.dataset.v;
      el.classList.toggle('sel', !!sel && v >= sel[0] && v <= sel[1]);
    });
    bar.hidden = !sel;
    if (sel) bar.querySelector('.sel-label').textContent = label();
  }
  const open = () => openPanel(ranges(), { title: label(), subtitle: `Douay-Rheims · ${ranges().map(formatRange).join('; ')}` });

  view.querySelector('.verses').onclick = (e) => {
    const el = e.target.closest('.verse');
    if (!el) return;
    const v = +el.dataset.v;
    if (e.shiftKey && sel) sel = [Math.min(sel[0], v), Math.max(sel[1], v)];
    else sel = [v, v];
    paint();
    if (!e.shiftKey) open();
  };
  bar.onclick = (e) => {
    if (e.target.closest('[data-open]')) open();
    if (e.target.closest('[data-clear]')) { sel = null; paint(); }
  };

  const vParam = params.get('v');
  if (vParam) {
    const [a, z = a] = vParam.split('-').map(Number);
    if (verses[a]) {
      sel = [a, verses[z] ? z : a];
      paint();
      view.querySelector(`[data-v="${a}"]`)?.scrollIntoView({ block: 'center' });
    }
  }
}
