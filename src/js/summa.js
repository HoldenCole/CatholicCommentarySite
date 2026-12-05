// St. Thomas Aquinas, Summa Theologica: contents (#/summa) and one question with its articles (#/summa/I-II/3?a=2).
import { getJSON, authors } from './data.js';
import { citation, citeHtml, citePlain } from './cite.js';
import { esc } from './util.js';
import { refString, fmtRanges } from './format.js';
import { mapCitations } from '../lib/summa-refs.js';

const index = () => getJSON('summa/index.json');
const question = (part, q) => getJSON(`summa/${part}/${q}.json`);
const PART_NAME = { I: 'I', 'I-II': 'I-II', 'II-II': 'II-II', III: 'III' };

const LABELS = [
  [/^(Objection|Obj\.)\s*(\d+)\s*:\s*/, (m) => `Objection ${m[2]}`],
  [/^On the contrary,?\s*/, () => 'On the contrary'],
  [/^I answer that,?\s*/, () => 'I answer that'],
  [/^Reply (?:to )?Obj(?:ection|\.)?s?\s*([\d, and]+?)\s*:\s*/, (m) => `Reply to Objection ${m[1].trim()}`],
];
const CLASS = { o: 'obj', s: 'sc', r: 'resp', a: 'reply' };

// the Gutenberg text's marks: a word* pointing to its footnote, and rules of underscores between articles
const clean = (t) => String(t || '').replace(/([\w'’"”.,)])\*(?!\])/g, '$1').replace(/\s*_{4,}\s*/g, ' ').trim();

/** Escaped paragraph text, with Scripture citations linked to their passage and footnotes set apart */
function prose(raw) {
  const text = clean(raw);
  const parts = [];
  const html = mapCitations(text, (m, ranges) => {
    parts.push(`<a class="scrip" href="#/passage/${encodeURIComponent(refString(ranges))}" title="${esc(fmtRanges(ranges))}">${esc(m)}</a>`);
    return `\u0000${parts.length - 1}\u0000`;
  });
  return esc(html)
    .replace(/\[\*([^\]]*)\]/g, '<span class="fn">[$1]</span>')
    .replace(/\u0000(\d+)\u0000/g, (_, i) => parts[+i])
    .split(/\n\n/).join('</p><p>');
}

function paragraph(p) {
  let text = p.t, label = '';
  for (const [re, fn] of LABELS) {
    const m = text.match(re);
    if (m) { label = fn(m); text = text.slice(m[0].length); break; }
  }
  return `<div class="st-para ${CLASS[p.k[0]] || ''}">${label ? `<span class="st-label">${esc(label)}.</span> ` : ''}<p>${prose(text)}</p></div>`;
}

export async function renderSumma(view, args, params) {
  const ix = await index();
  if (!args[0]) return renderContents(view, ix);
  const part = ix.parts.find((p) => p.id === args[0]);
  const qn = +args[1];
  if (!part || !qn) { view.innerHTML = '<h1 class="page-title">Not in the Summa</h1><p class="error">There is nothing at this address. <a href="#/summa">See the contents</a>.</p>'; return; }
  let Q;
  try { Q = await question(part.id, qn); } catch { view.innerHTML = `<h1 class="page-title">Question not found</h1><p class="error">There is nothing at this address. <a href="#/summa">See the contents</a>.</p>`; return; }
  const all = part.treatises.flatMap((t) => t.questions.map((q) => q[0]));
  const i = all.indexOf(qn);
  const nav = (n, label) => (n ? `<a class="btn" href="#/summa/${part.id}/${n}">${label}</a>` : '<span></span>');
  view.innerHTML = `<div class="summa-page">
    <div class="crumbs"><a href="#/library">Library</a> › <a href="#/summa">Summa Theologica</a> › ${esc(part.title)} › ${esc(Q.treatise || '')}</div>
    <h1 class="page-title"><span class="st-ref">ST ${PART_NAME[part.id]} q. ${qn}:</span> ${esc(clean(Q.title))}</h1>
    <p class="muted">St. Thomas Aquinas · <em>Summa Theologica</em> ${PART_NAME[part.id]}, question ${qn} · ${Q.articles.length} article${Q.articles.length === 1 ? '' : 's'}</p>
    ${Q.intro.length ? `<div class="st-intro">${Q.intro.map((t) => `<p>${prose(t)}</p>`).join('')}</div>` : ''}
    ${Q.articles.length > 1 ? `<ol class="st-toc">${Q.articles.map((a) => `<li><a href="#/summa/${part.id}/${qn}?a=${a.a}" data-art="${a.a}">${esc(clean(a.title))}</a></li>`).join('')}</ol>` : ''}
    ${Q.articles.map((a) => `<section class="st-article" id="art-${a.a}">
      <h2><span class="st-num">Article ${a.a}</span> ${esc(clean(a.title))}</h2>
      ${a.paras.map(paragraph).join('')}
      <div class="entry-actions st-acts"><button class="act" data-st="copy" data-art-n="${a.a}">Copy</button><button class="act" data-st="cite" data-art-n="${a.a}">Cite</button><button class="act" data-st="homily" data-art-n="${a.a}">+ Homily</button></div>
    </section>`).join('')}
    <div class="chapter-nav">${nav(all[i - 1], '‹ Question ' + all[i - 1])}${nav(all[i + 1], 'Question ' + all[i + 1] + ' ›')}</div>
    <p class="note">Translated by the Fathers of the English Dominican Province (2nd ed., 1920), public domain, from Project Gutenberg. Scripture references follow the Douay numbering; tap one to read the passage with its commentary.</p>
  </div>`;
  // Copy, Cite and + Homily for an article, as for any excerpt
  // one listener for the page however often it is drawn (otherwise Cite opens and closes at once)
  if (view._stClick) view.removeEventListener('click', view._stClick);
  view._stClick = async (e) => {
    const cc = e.target.closest('[data-cite-copy]');
    if (cc) {
      await navigator.clipboard?.writeText(citePlain(cc.closest('.cite-row').querySelector('.cite-text').dataset.plain)).catch(() => {});
      cc.textContent = 'Copied'; setTimeout(() => { cc.textContent = 'Copy'; }, 1500);
      return;
    }
    const b = e.target.closest('[data-st]');
    if (!b) return;
    const art = Q.articles.find((x) => x.a === +b.dataset.artN);
    const A = await authors();
    const c = citation({ a: A['thomas-aquinas'], k: 'summa', t: `Summa Theologica ${part.id}, q. ${qn}, a. ${art.a}` });
    const text = art.paras.map((p) => clean(p.t)).join('\n\n').replace(/\[\*[^\]]*\]/g, '');
    if (b.dataset.st === 'copy') {
      await navigator.clipboard?.writeText(`${clean(art.title)}\n\n${text}\n\n${citePlain(c.note)}`).catch(() => {});
      b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1500);
    } else if (b.dataset.st === 'cite') {
      const box = b.parentElement.nextElementSibling?.classList.contains('cite-box') ? b.parentElement.nextElementSibling : null;
      if (box) { box.remove(); return; }
      const row = (label, t) => `<div class="cite-row"><span class="cite-label">${label}</span><span class="cite-text" data-plain="${esc(t)}">${citeHtml(t, esc)}</span><button class="act" data-cite-copy>Copy</button></div>`;
      b.parentElement.insertAdjacentHTML('afterend', `<div class="cite-box">${row('Footnote', c.note)}${row('Bibliography', c.bib)}</div>`);
    } else if (b.dataset.st === 'homily') {
      const { addToHomily } = await import('./workbench.js');
      const answer = art.paras.find((p) => /^I answer that/.test(p.t));
      addToHomily({ text: clean((answer || art.paras[0]).t).replace(/^I answer that,?\s*/, '').replace(/\[\*[^\]]*\]/g, ''), who: 'St. Thomas Aquinas', cite: c.note, ref: `${part.id}, q. ${qn}, a. ${art.a}` });
      b.textContent = '✓ Added';
    }
  };
  view.addEventListener('click', view._stClick);
  const a = +params.get('a');
  if (a) {
    const el = view.querySelector(`#art-${a}`);
    if (el) { el.classList.add('target'); requestAnimationFrame(() => el.scrollIntoView({ block: 'start' })); }
  }
}

function renderContents(view, ix) {
  view.innerHTML = `<div class="summa-page">
    <div class="crumbs"><a href="#/library">Library</a> ›</div>
    <h1 class="page-title">Summa Theologica</h1>
    <p class="hint">St. Thomas Aquinas (1225–1274), Doctor of the Church. The whole of theology in ${ix.parts.reduce((n, p) => n + p.treatises.reduce((m, t) => m + t.questions.length, 0), 0)} questions: each article states the objections, the authority “on the contrary”, St. Thomas’s answer and his reply to each objection. Every verse he cites also appears in that verse’s commentary.</p>
    ${ix.parts.map((p) => `<section class="st-part">
      <h2 class="subhead">${esc(p.title)} <span class="muted">· ${esc(p.latin)}</span></h2>
      ${p.treatises.map((t) => `<details class="st-treatise"${p.id === 'I' && t === p.treatises[0] ? ' open' : ''}>
        <summary>${esc(t.title)} <span class="muted small">${t.questions.length > 1 ? `q. ${t.questions[0][0]}–${t.questions[t.questions.length - 1][0]}` : `q. ${t.questions[0][0]}`}</span></summary>
        <ol class="st-qs">${t.questions.map(([n, title, arts]) => `<li value="${n}"><a href="#/summa/${p.id}/${n}">${esc(clean(title))}</a> <span class="muted small">${arts} art.</span></li>`).join('')}</ol>
      </details>`).join('')}
    </section>`).join('')}
    <p class="note">${esc(ix.source)}.</p>
  </div>`;
}
