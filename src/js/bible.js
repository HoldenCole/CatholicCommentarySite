// Bible reader (Douay-Rheims) with clickable verses.
import { BOOKS, BOOK_BY_ID } from '../lib/books.js';
import { toCanonical, vulgPsalmLabel } from '../lib/versification.js';
import { bibleIndex, bibleBook, latinBook, spans, BIBLE_SCHEME } from './data.js';
import { openPanel, panelIsOpen } from './commentary.js';
import { fmtRanges } from './format.js';
import { esc, store } from './util.js';
import { storyBar } from './story.js';
import { ERAS } from '../lib/story.js';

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
  keyNav = null;
  const last = (store('cc.last') || '').split('/');
  const cont = BOOK_BY_ID[last[0]] && last[1] ? `<a class="continue" href="#/bible/${last[0]}/${last[1]}"><span class="muted small">Continue reading</span><span class="continue-ref">${esc(chapterName(last[0], +last[1]))} →</span></a>` : '';
  const story = store('cc.books') === 'story';
  const tile = (id, extra = '') => { const b = BOOK_BY_ID[id]; return `<a href="#/bible/${id}"${extra}>${esc(b.name)}${b.drName ? `<span class="dr">${esc(b.drName)}</span>` : ''}</a>`; };
  // a book named with chapters ("1 Kings 12-22") opens at its first chapter
  const storyTile = (ref, along) => { const m = ref.match(/^(.*?)(?:\s+(\d+)(?:-\d+)?)?$/); const b = BOOKS.find((x) => x.name === m[1]); if (!b) return ''; return `<a href="#/bible/${b.id}${m[2] ? `/${m[2]}` : ''}" class="${along ? 'along' : ''}">${esc(ref)}${b.drName && !m[2] ? `<span class="dr">${esc(b.drName)}</span>` : ''}</a>`; };
  view.innerHTML = `
    <h1 class="page-title">The Holy Bible</h1>
    <p class="hint">Douay-Rheims, Challoner revision. Choose a book, or search a passage above. Douay names are shown under the modern names.</p>
    ${cont}
    <div class="segmented" role="group" aria-label="Arrange the books" style="margin:6px 0 4px"><button data-books="canon" aria-pressed="${!story}">By section</button><button data-books="story" aria-pressed="${story}">In the order of the story</button></div>
    ${story
    ? `<p class="hint">The books that tell each period of salvation history, with the books to read alongside (lighter). <a href="#/story">The Story of Salvation ›</a></p>
      ${ERAS.map((e, i) => `<section class="book-section"><h2><a class="era-h" href="#/story?era=${e.id}"><b>${i + 1}</b> ${esc(e.title)}</a> <span class="muted small">${esc(e.when)}</span></h2>
        <div class="book-grid">${e.tell.map((r) => storyTile(r)).join('')}${e.alongside.map((r) => storyTile(r, true)).join('')}</div></section>`).join('')}`
    : GROUPS.map(([title, ids]) => `
      <section class="book-section"><h2>${title}</h2>
        <div class="book-grid">${ids.map((id) => tile(id)).join('')}</div>
      </section>`).join('')}`;
  view.querySelectorAll('[data-books]').forEach((b) => { b.onclick = () => { store('cc.books', b.dataset.books); renderBooks(view); }; });
}

async function renderChapters(view, book) {
  keyNav = null;
  const b = BOOK_BY_ID[book];
  const idx = await bibleIndex();
  const chapters = idx.books.find((x) => x.id === book)?.chapters || [];
  view.innerHTML = `
    <div class="crumbs"><a href="#/bible">Bible</a> › ${esc(b.name)}</div>
    <h1 class="page-title">${esc(b.name)}${b.drName ? ` <span class="muted" style="font-size:.6em">(${esc(b.drName)})</span>` : ''}</h1>
    ${book === 'PSA' ? '<p class="hint">The Douay-Rheims numbers the Psalms after the Latin Vulgate. The modern (Hebrew) number is shown underneath.</p>' : ''}
    <div class="chapter-grid">${chapters.map((c) => `<a href="#/bible/${book}/${c}">${c}${book === 'PSA' && vulgPsalmLabel(c) !== String(c) ? `<small>${vulgPsalmLabel(c)}</small>` : ''}</a>`).join('')}</div>`;
}

let keyNav = null; // current chapter's ←/→ handler
document.addEventListener('keydown', (e) => {
  if (!keyNav || panelIsOpen() || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
  if (!location.hash.startsWith('#/bible/')) return;
  if (e.key === 'ArrowLeft') keyNav(-1);
  if (e.key === 'ArrowRight') keyNav(1);
});

async function renderChapter(view, book, chapter, params) {
  const b = BOOK_BY_ID[book];
  const [data, idx] = await Promise.all([bibleBook(book), bibleIndex()]);
  const verses = data.chapters[chapter];
  if (!verses) { view.innerHTML = '<div class="error">Chapter not found.</div>'; return; }
  store('cc.last', `${book}/${chapter}`);
  const chapters = idx.books.find((x) => x.id === book).chapters;
  const order = idx.books.map((x) => x.id);
  const ci = chapters.indexOf(chapter);
  // previous/next chapter, continuing into the neighbouring book
  const neighbour = (dir) => {
    if (chapters[ci + dir]) return [book, chapters[ci + dir]];
    const nb = order[order.indexOf(book) + dir];
    if (!nb) return null;
    const nch = idx.books.find((x) => x.id === nb).chapters;
    return [nb, dir > 0 ? nch[0] : nch[nch.length - 1]];
  };
  const prev = neighbour(-1), next = neighbour(1);
  keyNav = (dir) => { const t = dir < 0 ? prev : next; if (t) location.hash = `#/bible/${t[0]}/${t[1]}`; };
  const showLatin = store('cc.vulgate') === '1';
  const latin = showLatin ? (await latinBook(book).catch(() => null))?.chapters?.[chapter] : null;
  const nums = Object.keys(verses).map(Number).sort((x, y) => x - y);
  const canon = Object.fromEntries(nums.map((v) => [v, toCanonical(BIBLE_SCHEME, book, chapter, v)]));
  const navLink = (t, dir) => (t ? `<a class="btn" href="#/bible/${t[0]}/${t[1]}" title="${dir < 0 ? 'Previous' : 'Next'} chapter (${dir < 0 ? '←' : '→'})">${dir < 0 ? '‹ ' : ''}${esc(chapterName(t[0], t[1]))}${dir > 0 ? ' ›' : ''}</a>` : '<span></span>');

  view.innerHTML = `
    <div class="crumbs"><a href="#/bible">Bible</a> › <a href="#/bible/${book}">${esc(b.name)}</a></div>
    <div class="chapter-head">
      <h1 class="page-title">${esc(chapterName(book, chapter))}</h1>
      <div class="jump">
        <select data-jump-book aria-label="Book">${idx.books.map((x) => `<option value="${x.id}" ${x.id === book ? 'selected' : ''}>${esc(BOOK_BY_ID[x.id].name)}</option>`).join('')}</select>
        <select data-jump-chapter aria-label="Chapter">${chapters.map((c) => `<option value="${c}" ${c === chapter ? 'selected' : ''}>${book === 'PSA' && vulgPsalmLabel(c) !== String(c) ? `${c} (${vulgPsalmLabel(c)})` : c}</option>`).join('')}</select>
      </div>
    </div>
    <div class="toolbar" style="margin:8px 0 10px"><div class="segmented" role="group" aria-label="Text"><button data-latin="0" aria-pressed="${!showLatin}">Douay-Rheims</button><button data-latin="1" aria-pressed="${showLatin}">Latin Vulgate + Douay</button></div></div>
    ${storyBar([{ book, start: canon[nums[0]] || [chapter, 1], end: canon[nums[nums.length - 1]] || [chapter, 999] }])}
    <p class="hint">Tap a verse to read what the Fathers and saints wrote on it. <span class="has-key">Blue</span> verse numbers have commentary. <span class="desk-only">Shift-click to select several verses · ← → for chapters.</span></p>
    ${showLatin && latin
    ? `<div class="verses parallel">${nums.map((v) => `<div class="vrow"><span class="verse" data-v="${v}"><span class="vn" data-cc="${v}">${v}</span>${esc(verses[v])}</span><span class="la-verse" lang="la"><span class="vn">${v}</span>${esc(latin[v] || '')}</span></div>`).join('')}</div>`
    : `<div class="verses">${nums.map((v) => `<span class="verse" data-v="${v}"><span class="vn" data-cc="${v}">${v}</span>${esc(verses[v])}</span> `).join('')}</div>`}
    <div class="selbar" hidden><div class="inner"><span class="sel-label"></span><button data-open>Commentary</button><button class="x" data-clear aria-label="Clear selection">✕</button></div></div>
    <div class="chapter-nav" style="margin-top:32px">${navLink(prev, -1)}${navLink(next, 1)}</div>`;

  view.querySelectorAll('[data-latin]').forEach((b) => { b.onclick = () => { store('cc.vulgate', b.dataset.latin); renderChapter(view, book, chapter, params); }; });
  view.querySelector('[data-jump-book]').onchange = (e) => { location.hash = `#/bible/${e.target.value}`; };
  view.querySelector('[data-jump-chapter]').onchange = (e) => { location.hash = `#/bible/${book}/${e.target.value}`; };

  // verses with Catholic-tradition commentary get a blue number
  const canonChapters = [...new Set(Object.values(canon).map(([c]) => c))];
  Promise.all(canonChapters.map((c) => spans(book, c))).then((lists) => {
    const all = lists.flat();
    for (const v of nums) {
      const [c, cv] = canon[v];
      const k = c * 10000 + cv;
      const ids = new Set();
      for (const [id, sc, sv, ec, ev] of all) if (sc * 10000 + sv <= k && k <= ec * 10000 + ev) ids.add(id);
      const el = view.querySelector(`[data-cc="${v}"]`);
      if (el && ids.size) { el.classList.add('has'); el.title = `${ids.size} commentaries`; }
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
  const open = () => openPanel(ranges(), { title: label(), subtitle: book === 'PSA' ? fmtRanges(ranges()) : '' });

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
