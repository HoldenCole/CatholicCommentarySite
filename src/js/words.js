// Words of Scripture in the original (src/lib/words.js): marked in the Douay and the Vulgate where they stand; a tap
// opens a card with the original word, what it means, how it was translated, and what the Fathers wrote about the
// word itself. #/words lists them all, #/word/<id> gives one in full.
import { WORDS, WORD_BY_ID, CATS } from '../lib/words.js';
import { getJSON, authors } from './data.js';
import { pref } from './prefs.js';
import { esc } from './util.js';

let INDEX = {};
const ready = getJSON('words/index.json').then((x) => { INDEX = x; }).catch(() => {});
export const wordsReady = () => ready;

const LANG = { Greek: 'el', Hebrew: 'he', Aramaic: 'arc', Latin: 'la' };
const rx = (p) => new RegExp(`(${p.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s,;:]+')})`, 'i');

/** A verse's text (already escaped) with its key words marked. which: 'douay' | 'latin' */
export function markWords(html, book, c, v, which = 'douay') {
  const list = INDEX[`${book} ${c}:${v}`];
  if (!list) return html;
  for (const [id, d, l] of list) {
    const phrase = which === 'latin' ? l : d;
    if (!phrase) continue;
    html = html.replace(rx(phrase), `<button class="kw" data-kw="${id}" title="${esc(WORD_BY_ID[id]?.tr || '')}">$1</button>`);
  }
  return html;
}

// on the word's own page the word is the page's heading
const card = (w, voices, A, n, page = false) => `<div class="kw-head"><span class="kw-lang">${esc(w.lang)}</span><button class="kw-x" data-kw-close aria-label="Close">✕</button></div>
  <${page ? 'h1' : 'div'} class="kw-word" lang="${LANG[w.lang] || ''}" ${w.lang === 'Hebrew' || w.lang === 'Aramaic' ? 'dir="rtl"' : ''}>${esc(w.word)}</${page ? 'h1' : 'div'}>
  <div class="kw-tr">${esc(w.tr)}</div>
  <p class="kw-sense">${esc(w.sense)}</p>
  <p class="kw-note">${esc(w.note)}</p>
  ${w.differ ? `<p class="kw-differ"><strong>Where the Fathers differ.</strong> ${esc(w.differ)}</p>` : ''}
  ${voices.length ? `<h3 class="kw-sub">On the word itself</h3>${voices.slice(0, n).map((x) => voiceHtml(x, A)).join('')}` : ''}`;
const voiceHtml = (x, A) => `<figure class="kw-voice"><blockquote>${esc(x.x)}</blockquote><figcaption>${x.u ? `<a href="${esc(x.u)}" target="_blank" rel="noopener">` : ''}${esc(A[x.a]?.name || x.a)}${x.t ? `, <span class="muted">${esc(x.t.slice(0, 80))}</span>` : ''}${x.u ? ' ↗</a>' : ''} <span class="muted small">on ${esc(x.ref)}</span></figcaption></figure>`;

async function openCard(id, anchor) {
  const w = WORD_BY_ID[id];
  if (!w) return;
  closeCard();
  const el = document.createElement('div');
  el.className = 'kw-card';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', `${w.tr}: the word in the original`);
  el.innerHTML = '<p class="muted small">…</p>';
  document.body.append(el);
  const [d, A] = await Promise.all([getJSON(`words/${id}.json`).catch(() => ({ voices: [] })), authors()]);
  el.innerHTML = `${card(w, d.voices, A, 2)}<p class="kw-more"><a href="#/word/${id}">${d.voices.length > 2 ? `All ${d.voices.length} passages on the word` : 'The whole note'} ›</a></p>`;
  // beside the word on a wide screen; a sheet from the bottom on a phone
  if (innerWidth > 720 && anchor) {
    const r = anchor.getBoundingClientRect();
    const top = r.bottom + 8 + el.offsetHeight > innerHeight ? Math.max(70, r.top - el.offsetHeight - 8) : r.bottom + 8;
    el.style.top = `${top}px`;
    el.style.left = `${Math.min(Math.max(12, r.left - 20), innerWidth - el.offsetWidth - 16)}px`;
  } else el.classList.add('sheet');
  el.querySelector('[data-kw-close]').focus({ preventScroll: true });
}
function closeCard() { document.querySelector('.kw-card')?.remove(); }

// a key word opens its card instead of selecting the verse
document.addEventListener('click', (e) => {
  const k = e.target.closest('.kw');
  if (k && !document.documentElement.dataset.hide?.split(' ').includes('kw')) { e.preventDefault(); e.stopPropagation(); openCard(k.dataset.kw, k); return; }
  if (e.target.closest('[data-kw-close]') || (document.querySelector('.kw-card') && !e.target.closest('.kw-card'))) closeCard();
}, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCard(); });
addEventListener('hashchange', closeCard);

export async function renderWords(view, args) {
  view.classList.add('wide');
  const A = await authors();
  if (args[0]) {
    const w = WORD_BY_ID[args[0]];
    if (!w) { view.innerHTML = '<h1 class="page-title">Word not found</h1><p class="error">There is nothing at this address. <a href="#/words">See all the words</a>.</p>'; return; }
    const d = await getJSON(`words/${w.id}.json`).catch(() => ({ voices: [] }));
    view.innerHTML = `<div class="words word-page">
      <div class="crumbs"><a href="#/library">Library</a> › <a href="#/words">Words of Scripture</a> › ${esc(CATS.find(([c]) => c === w.cat)?.[1] || '')}</div>
      <div class="kw-page">${card(w, d.voices, A, 99, true)}</div>
      <h3 class="kw-sub">Where it stands</h3>
      <ul class="kw-refs">${w.refs.map(([r, dou, lat]) => `<li><a href="#/passage/${encodeURIComponent(r)}?ps=modern">${esc(r)}</a>${dou ? ` <span class="muted">Douay: “${esc(dou)}”</span>` : ''}${lat ? ` <span class="muted" lang="la">· Vulgate: <em>${esc(lat)}</em></span>` : ''}</li>`).join('')}</ul>
      ${w.sources?.length ? `<p class="muted small">See also: ${w.sources.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)} ↗</a>`).join(' · ')}</p>` : ''}
    </div>`;
    return;
  }
  view.innerHTML = `<div class="words">
    <div class="crumbs"><a href="#/library">Library</a> ›</div>
    <h1 class="page-title">Words of Scripture</h1>
    <p class="lede">Some words of the Hebrew, the Greek and the Latin carry more than any translation can. These are the ones the Fathers, the Doctors and the saints stopped to explain, in their own words. Each is marked <span class="kw kw-sample">like this</span> in the Bible where it stands; tap it there, or open it here.</p>
    ${CATS.map(([c, label]) => { const ws = WORDS.filter((w) => w.cat === c); return ws.length ? `<h2 class="subhead">${esc(label)}</h2><ul class="kw-list">${ws.map((w) => `<li><a href="#/word/${w.id}"><span class="kw-list-word" lang="${LANG[w.lang] || ''}">${esc(w.word)}</span> <span class="kw-list-tr">${esc(w.tr)}</span></a><span class="muted small">${esc(w.refs.map(([r]) => r).join(' · '))}</span><span class="kw-list-sense">${esc(w.sense)}</span></li>`).join('')}</ul>` : ''; }).join('')}
    <p class="muted small">Not every word is here, and none is here only to be translated: each was chosen because the Church’s writers found more in it.</p>
  </div>`;
}
export { pref };
