// Passage search result: Douay text + full commentary side by side.
import { parseReference } from '../lib/reference.js';
import { BOOK_BY_ID } from '../lib/books.js';
import { fromCanonical } from '../lib/versification.js';
import { passageVerses, latinBook, bibleBook } from './data.js';
import { renderCommentary } from './commentary.js';
import { verseHtml } from './today.js';
import { fmtRanges, psalmMode } from './format.js';
import { esc, store } from './util.js';
import { storyBar } from './story.js';

/** Outside the Psalms, the Douay-Rheims (after the Vulgate) sometimes numbers verses differently from modern
 * Bibles (John 6:52-71, Malachi 4, much of the Prophets): say which verses the text shown is, in its own numbers */
function numberNote(ranges) {
  const r = ranges.find((x) => x.book !== 'PSA');
  if (!r) return '';
  const dr = ranges.filter((x) => x.book !== 'PSA').map((x) => ({ book: x.book, start: fromCanonical('vulgate', x.book, ...x.start), end: fromCanonical('vulgate', x.book, ...x.end) }));
  const a = fmtRanges(ranges.filter((x) => x.book !== 'PSA')), b = fmtRanges(dr);
  return a === b ? '' : `<p class="note">The Douay-Rheims numbers these verses ${esc(b)}; ${esc(a)} is the modern numbering.</p>`;
}

export async function renderPassage(view, refText, params = new URLSearchParams()) {
  // ?ps=douay|modern overrides the reader's Psalm-numbering preference for this one search
  const mode = params.get('ps') || psalmMode();
  const ranges = parseReference(refText, { psalmScheme: mode === 'douay' ? 'vulgate' : 'hebrew' });
  if (!ranges.length) {
    view.innerHTML = `<h1 class="page-title">Search</h1>
      <p class="error">“${esc(refText)}” isn’t a passage I recognise. Try something like <a href="#/passage/Romans%208:3-6">Romans 8:3-6</a>, <a href="#/passage/John%206:51-58">John 6:51-58</a> or <a href="#/passage/Psalm%2023">Psalm 23</a>.</p>
      <p class="hint" style="margin-top:16px">Or <a href="#/search?q=${encodeURIComponent(refText)}">search the teachings and writings for “${esc(refText)}”</a>.</p>`;
    return;
  }
  // a verse split across two ranges (3a, 3b) is shown once, in the first
  const seen = new Set();
  const parts = (await Promise.all(ranges.map(passageVerses))).map((vs) => vs.filter((v) => { const k = `${v.c}:${v.v}`; if (seen.has(k)) return false; seen.add(k); return true; }));
  // a chapter or verse the book does not have ("John 99"): say so, rather than show an empty page with tools
  if (!parts.flat().length) {
    const book = BOOK_BY_ID[ranges[0].book];
    const n = Object.keys((await bibleBook(ranges[0].book).catch(() => null))?.chapters || {}).length;
    view.innerHTML = `<h1 class="page-title">${esc(fmtRanges(ranges))}</h1>
      <p class="error">${n ? `${esc(book.name)} has ${n} chapter${n === 1 ? '' : 's'} in the Douay-Rheims, and this passage isn’t among them.` : 'This passage isn’t in the Douay-Rheims.'} <a href="#/bible/${book.id}">Open ${esc(book.name)}</a>.</p>`;
    return;
  }
  view.classList.add('wide');
  const title = fmtRanges(ranges);
  const psalm = ranges.find((r) => r.book === 'PSA');
  let psalmNote = '';
  if (psalm) {
    const other = mode === 'douay' ? 'modern' : 'douay';
    const typed = refText.match(/(\d+)/)?.[1];
    const [dc] = fromCanonical('vulgate', 'PSA', psalm.start[0], psalm.start[1]);
    const differs = dc !== psalm.start[0];
    psalmNote = differs ? `<p class="note">${mode === 'douay'
      ? `Psalm numbers are read in the <strong>Douay</strong> numbering, so this is Psalm ${psalm.start[0]} in modern Bibles.`
      : `Psalm numbers are read in the <strong>modern</strong> numbering used by most Bibles, so this is Psalm ${dc} in the Douay-Rheims.`}
      ${typed ? `<a href="#/passage/${encodeURIComponent(refText)}?ps=${other}">Show ${other === 'douay' ? 'Douay' : 'modern'} Psalm ${esc(typed)} instead</a> · ` : ''}<button class="more" data-psalms="${other}">Always use ${other === 'douay' ? 'Douay' : 'modern'} numbering</button></p>` : '';
  }
  view.innerHTML = `
    <div class="crumbs"><a href="#/bible">Bible</a> › Passage</div>
    <h1 class="page-title">${esc(title)}</h1>
    ${psalmNote}${numberNote(ranges)}
    ${storyBar(ranges)}
    <div class="passage-layout">
      <div class="scripture-col">
        <div class="reading">
          <div class="reading-head" style="margin-bottom:8px"><div class="reading-label">Douay-Rheims</div>
            <label class="toggle"><input type="checkbox" data-vulgate ${store('cc.vulgate') === '1' ? 'checked' : ''}> Latin Vulgate</label></div>
          <div class="scripture" id="ptext"><div class="loading">Loading…</div></div>
          <div class="reading-foot" id="plinks"></div>
        </div>
      </div>
      <div class="inline-comm" id="pcomm"></div>
    </div>`;
  view.querySelector('[data-psalms]')?.addEventListener('click', (e) => {
    store('cc.psalms', e.target.dataset.psalms);
    location.hash = `#/passage/${encodeURIComponent(refText)}`;
  });
  const drawText = async () => {
    const latin = store('cc.vulgate') === '1';
    if (!latin) { view.querySelector('#ptext').innerHTML = parts.map((vs, i) => verseHtml(vs, ranges[i].book)).join(''); return; }
    const books = await Promise.all(ranges.map((r) => latinBook(r.book).catch(() => null)));
    view.querySelector('#ptext').innerHTML = parts.map((vs, i) => `<div class="parallel-passage">${vs.map((v) => `<div class="vrow"><span><span class="vn">${v.c}:${v.v}</span>${esc(v.text)}</span><span class="la-verse" lang="la"><span class="vn">${v.c}:${v.v}</span>${esc(books[i]?.chapters?.[v.c]?.[v.v] || '')}</span></div>`).join('')}</div>`).join('');
  };
  await drawText();
  view.querySelector('[data-vulgate]').onchange = (e) => { store('cc.vulgate', e.target.checked ? '1' : '0'); drawText(); };
  const first = parts.flat()[0];
  if (first) {
    view.querySelector('#plinks').innerHTML = `<a class="btn" href="#/bible/${ranges[0].book}/${first.c}?v=${first.v}">Read ${esc((BOOK_BY_ID[ranges[0].book].singular || BOOK_BY_ID[ranges[0].book].name))} ${first.c} in context</a>`;
  }
  renderCommentary(view.querySelector('#pcomm'), ranges, { title: 'Commentary & homilies', inline: true });
}
