// The Didache (#/didache): "The Lord's Teaching Through the Twelve Apostles", the whole text, a chapter at a time,
// with the Scripture each chapter draws on (each opens that passage with what the Fathers say on it).
import { getJSON } from './data.js';
import { openPanel } from './commentary.js';
import { parseReference } from '../lib/reference.js';
import { esc } from './util.js';

export async function renderDidache(view) {
  view.classList.add('wide');
  const d = await getJSON('didache/didache.json');
  view.innerHTML = `<article class="didache">
    <div class="crumbs"><a href="#/library">Library</a> ›</div>
    <h1 class="page-title">The Didache</h1>
    <p class="muted">${esc(d.full)}</p>
    <p class="lede">A short handbook of the first Christians, written in Greek, probably in Syria, in the late first or early second century: how to live, how to baptise, fast and pray, how to keep the Eucharist and the Lord’s Day, and how to wait for the Lord. It was read in the early Church beside the Scriptures, then lost for centuries, until a copy was found in a library in Constantinople in 1873. It is short enough to read in one sitting.</p>
    <nav class="dd-contents" aria-label="Chapters">${d.chapters.map((c) => `<a href="#/didache" data-go="${c.n}"><span class="dd-n">${c.n}</span> ${esc(c.title)}</a>`).join('')}</nav>
    ${d.chapters.map((c) => `<section class="dd-ch" id="dd-${c.n}">
      <h2><span class="dd-n">${c.n}</span> ${esc(c.title)}</h2>
      ${c.note ? `<p class="dd-note">${esc(c.note)}</p>` : ''}
      <div class="dd-text">${c.paras.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
      ${c.scripture.length ? `<p class="dd-scr"><span class="muted small">With the Scripture</span> ${c.scripture.map((r) => `<button class="linklike" data-ref="${esc(r)}">${esc(r)}</button>`).join(' · ')}</p>` : ''}
    </section>`).join('')}
    <p class="muted small">${esc(d.source)}</p>
  </article>`;
  view.onclick = (e) => {
    const r = e.target.closest('[data-ref]');
    if (r) { const ranges = parseReference(r.dataset.ref); if (ranges.length) openPanel(ranges, { title: r.dataset.ref, subtitle: 'From the Didache' }); return; }
    const g = e.target.closest('[data-go]');
    if (g) { e.preventDefault(); view.querySelector(`#dd-${g.dataset.go}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  };
}
