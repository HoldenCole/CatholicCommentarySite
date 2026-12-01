// Passage search result: Douay text + full commentary side by side.
import { parseReference, formatRange } from '../lib/reference.js';
import { passageVerses } from './data.js';
import { renderCommentary } from './commentary.js';
import { verseHtml } from './today.js';
import { esc } from './util.js';
import { BOOK_BY_ID } from '../lib/books.js';

export async function renderPassage(view, refText) {
  const ranges = parseReference(refText);
  if (!ranges.length) {
    view.innerHTML = `<h1 class="page-title">Search</h1>
      <div class="error">“${esc(refText)}” isn’t a passage I recognise. Try something like <a href="#/passage/Romans%208:3-6">Romans 8:3-6</a>, <a href="#/passage/John%206:51-58">John 6:51-58</a> or <a href="#/passage/Psalm%2023">Psalm 23</a>.</div>
      <p class="hint" style="margin-top:16px">Or <a href="#/search?q=${encodeURIComponent(refText)}">search the teachings and writings for “${esc(refText)}”</a>.</p>`;
    return;
  }
  view.classList.add('wide');
  const title = ranges.map(formatRange).join('; ');
  view.innerHTML = `
    <div class="crumbs"><a href="#/bible">Bible</a> › Passage</div>
    <h1 class="page-title">${esc(title)}</h1>
    <div class="passage-layout">
      <div class="scripture-col">
        <div class="reading">
          <div class="reading-label">Douay-Rheims</div>
          <div class="scripture" id="ptext"><div class="loading">Loading…</div></div>
          <div class="reading-foot" id="plinks"></div>
        </div>
        ${ranges.some((r) => r.book === 'PSA') ? '<p class="note">Psalms are searched by their modern (Hebrew) number; the Douay number is shown in the text.</p>' : ''}
      </div>
      <div class="inline-comm" id="pcomm"></div>
    </div>`;
  const parts = await Promise.all(ranges.map(passageVerses));
  view.querySelector('#ptext').innerHTML = parts.map((vs, i) => verseHtml(vs, ranges[i].book)).join('');
  const first = parts.flat()[0];
  if (first) {
    view.querySelector('#plinks').innerHTML = `<a class="btn" href="#/bible/${ranges[0].book}/${first.c}?v=${first.v}">Open ${esc(BOOK_BY_ID[ranges[0].book].name)} ${first.c} in the reader</a>`;
  }
  renderCommentary(view.querySelector('#pcomm'), ranges, { title: 'Commentary & homilies', inline: true });
}
