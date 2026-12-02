// The homily workbench (#/workbench?form=of&date=YYYY-MM-DD): the Sunday's readings and the best commentary on
// each on one side, the preacher's outline on the other: headings, quotations (with their citations) and notes,
// in any order. "+ Homily" on any excerpt anywhere on the site adds it to the homily being prepared.
// Kept in this browser, one outline per Sunday.
import { liturgyMonth, passageVerses, getJSON } from './data.js';
import { openPanel } from './commentary.js';
import { nextSunday, best } from './sunday.js';
import { trentFor } from './trent.js';
import { citation, citePlain } from './cite.js';
import { fmtRanges } from './format.js';
import { esc, store, addDays, longDate } from './util.js';

const KEY = (form, date) => `cc.wb.${form}.${date}`;
const load = (form, date) => { try { return JSON.parse(store(KEY(form, date)) || 'null') || { title: '', blocks: [] }; } catch { return { title: '', blocks: [] }; } };
const save = (form, date, d) => store(KEY(form, date), JSON.stringify({ ...d, updated: Date.now() }));
const current = () => { const [form, date] = (store('cc.wb.current') || '').split('|'); return form && date ? { form, date } : { form: store('cc.form') || 'of', date: nextSunday() }; };
const TEMPLATE = ['Opening', 'The Word of God', 'What the Fathers saw in it', 'What the Church teaches', 'For our lives', 'Closing'];
const taste = (q, n = 220) => { const t = q.replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t; };

/** Add a quotation to the homily being prepared (from the commentary panel anywhere on the site) */
export function addToHomily(q) {
  const { form, date } = current();
  const d = load(form, date);
  d.blocks.push({ type: 'quote', text: q.text, who: q.who, cite: q.cite, ref: q.ref || '' });
  save(form, date, d);
  toast(`Added to your homily for ${longDate(date)}. <a href="#/workbench?form=${form}&date=${date}">Open the workbench</a>`);
}

function toast(html) {
  document.querySelector('.wb-toast')?.remove();
  const t = document.createElement('div');
  t.className = 'wb-toast no-print';
  t.innerHTML = html;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 5000);
}

async function readingsFor(form, date) {
  const month = await liturgyMonth(form, date.slice(0, 7));
  const d = month.days[date];
  if (!d) return null;
  if (form === 'of') {
    const KEYS = [['first_reading', 'First Reading'], ['responsorial_psalm', 'Responsorial Psalm'], ['second_reading', 'Second Reading'], ['gospel', 'Gospel']];
    return { title: d.celebrations[0].name, readings: KEYS.filter(([k]) => d.readings?.[k]).map(([k, label]) => ({ label, cite: d.readings[k].alternatives[0].text, ranges: d.readings[k].alternatives[0].ranges })) };
  }
  const m = d[0];
  return { title: m.title, readings: (m.sections || []).filter((x) => /^(Lectio|Evangelium)/.test(x.id) && x.citation).map((x) => ({ label: x.label, cite: x.citation.text, ranges: x.citation.alternatives[0].ranges })) };
}

export async function renderWorkbench(view, params) {
  view.classList.add('wide');
  const form = params.get('form') === 'ef' ? 'ef' : params.get('form') === 'of' ? 'of' : current().form;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') || '') ? params.get('date') : nextSunday();
  store('cc.wb.current', `${form}|${date}`);
  const go = (p) => { location.hash = `#/workbench?${new URLSearchParams({ form, date, ...p })}`; };
  const day = await readingsFor(form, date).catch(() => null);
  let doc = load(form, date);
  const put = () => save(form, date, doc);

  view.innerHTML = `<div class="wb">
    <div class="crumbs"><a href="#/library">Library</a> ›</div>
    <div class="wb-head">
      <div><h1 class="page-title">Homily workbench</h1>
        <p class="muted">${esc(day?.title || 'No readings for this day')} · ${esc(longDate(date))}</p></div>
      <div class="wb-nav no-print">
        <div class="segmented" role="group" aria-label="Form"><button data-form="of" aria-pressed="${form === 'of'}">Current</button><button data-form="ef" aria-pressed="${form === 'ef'}">1962</button></div>
        <button class="btn icon" data-week="-7" aria-label="Previous Sunday">‹</button><button class="btn icon" data-week="7" aria-label="Next Sunday">›</button>
        <a class="btn" href="#/sunday?form=${form}&date=${date}">Sunday preparation</a>
      </div>
    </div>
    <div class="wb-cols">
      <aside class="wb-src no-print">
        <p class="hint">Add what you want to use. “+ Homily” also appears under every excerpt in the commentary.</p>
        ${(day?.readings || []).map((r, i) => `<section class="wb-reading" data-r="${i}">
          <div class="reading-label">${esc(r.label)}</div><div class="wb-cite">${esc(r.cite)}</div>
          <p class="wb-text" data-rtext="${i}">…</p>
          <div class="wb-acts"><button class="linklike" data-add-reading="${i}">+ Add the text</button> · <button class="linklike" data-open="${i}">All commentary</button></div>
          <div class="wb-picks" data-picks="${i}"><span class="muted small">Finding the best commentary…</span></div>
        </section>`).join('')}
        <div data-trent></div>
      </aside>
      <section class="wb-out">
        <input class="wb-title" data-title placeholder="Title of the homily" value="${esc(doc.title)}">
        <ol class="wb-blocks" data-blocks></ol>
        <div class="wb-print" data-print-copy></div>
        <div class="wb-add no-print">
          <button class="btn" data-new="head">+ Heading</button><button class="btn" data-new="note">+ Note</button>
          <span class="wb-spacer"></span>
          <button class="btn" data-copy-all>Copy as text</button><button class="btn" data-print>Print</button><button class="btn ghost" data-clear>Clear</button>
        </div>
        <p class="muted small no-print">Saved in this browser as you work, one outline for each Sunday.</p>
      </section>
    </div></div>`;

  const blocksEl = view.querySelector('[data-blocks]');
  const printCopy = () => {
    view.querySelector('[data-print-copy]').innerHTML = `${doc.title ? `<h2>${esc(doc.title)}</h2>` : ''}<p class="muted">${esc(day?.title || '')} · ${esc(longDate(date))}</p>${doc.blocks.map((b) => (b.type === 'head' ? `<h3>${esc(b.text)}</h3>` : b.type === 'note' ? `<p>${esc(b.text)}</p>` : `<blockquote><p>${esc(b.text)}</p><footer>${b.type === 'quote' ? `— ${esc(b.who || '')}` : esc(b.ref)}${b.cite ? `<br><small>${esc(citePlain(b.cite))}</small>` : ''}</footer></blockquote>`)).join('')}`;
  };
  const draw = () => {
    printCopy();
    if (!doc.blocks.length) {
      blocksEl.innerHTML = `<li class="wb-empty">Your outline is empty. <button class="linklike" data-template>Start with headings</button> (${TEMPLATE.join(' · ')}), or add quotations from the left.</li>`;
      return;
    }
    blocksEl.innerHTML = doc.blocks.map((b, i) => `<li class="wb-b wb-t-${b.type}" data-i="${i}">
      ${b.type === 'head' ? `<input class="wb-h" data-edit="${i}" value="${esc(b.text)}" aria-label="Heading">` : ''}
      ${b.type === 'note' ? `<textarea class="wb-note" data-edit="${i}" rows="${Math.max(2, Math.ceil((b.text || '').length / 70))}" placeholder="Your words…" aria-label="Note">${esc(b.text)}</textarea>` : ''}
      ${b.type === 'quote' ? `<blockquote><textarea class="wb-q" data-edit="${i}" rows="${Math.min(10, Math.max(3, Math.ceil(b.text.length / 80)))}" aria-label="Quotation (shorten it as you like)">${esc(b.text)}</textarea><footer>— ${esc(b.who || '')}${b.ref ? `, on ${esc(b.ref)}` : ''}</footer>${b.cite ? `<small class="wb-cite-note">${esc(citePlain(b.cite))}</small>` : ''}</blockquote>` : ''}
      ${b.type === 'reading' ? `<blockquote class="wb-scripture"><textarea class="wb-q" data-edit="${i}" rows="${Math.min(8, Math.max(2, Math.ceil(b.text.length / 80)))}">${esc(b.text)}</textarea><footer>${esc(b.ref)}</footer></blockquote>` : ''}
      <span class="wb-ctl no-print"><button class="icon-mini" data-up="${i}" aria-label="Move up">↑</button><button class="icon-mini" data-down="${i}" aria-label="Move down">↓</button><button class="icon-mini" data-del="${i}" aria-label="Remove">✕</button></span>
    </li>`).join('');
  };
  draw();

  // the readings' text and the best commentary on each
  (day?.readings || []).forEach(async (r, i) => {
    const vs = (await Promise.all(r.ranges.map(passageVerses))).flat().map((v) => v.text).join(' ');
    r.text = vs;
    const el = view.querySelector(`[data-rtext="${i}"]`);
    if (el) el.textContent = taste(vs, 260);
    const { A, picked } = await best(r.ranges, 3).catch(() => ({ picked: [] }));
    r.picks = picked.map((e) => ({ e, a: A[e.a] }));
    const box = view.querySelector(`[data-picks="${i}"]`);
    if (box) box.innerHTML = r.picks.length ? r.picks.map((p, j) => `<div class="wb-pick"><p>${esc(taste(p.e.q))}</p><div class="small"><b>${esc(p.a.name)}</b>${p.e.t ? `, ${esc(p.e.t.replace(/\s*[—(].*$/, '').slice(0, 60))}` : ''} <button class="linklike" data-pick="${i}:${j}">+ Add</button></div></div>`).join('') : '<span class="muted small">No commentary on this reading.</span>';
  });
  // the Catechism of Trent's outline for the day
  trentFor({ form, date, title: day?.title, readings: day?.readings || [] }).then(async (rows) => {
    if (!rows.length) return;
    const t = await getJSON(`trent/${rows[0][0]}.json`).catch(() => null);
    if (!t?.analysis?.length) return;
    const box = view.querySelector('[data-trent]');
    box.innerHTML = `<section class="wb-reading"><div class="reading-label">The Catechism of Trent</div><div class="wb-cite">${esc(t.subject)}</div>
      ${t.analysis.filter((p) => !p.startsWith('## ')).map((p, j) => `<div class="wb-pick"><p>${esc(taste(p, 200))}</p><button class="linklike small" data-trent-add="${j}">+ Add as a note</button></div>`).join('')}</section>`;
    box.trentParas = t.analysis.filter((p) => !p.startsWith('## '));
  });

  view.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.form) { go({ form: b.dataset.form, date: b.dataset.form === 'ef' || b.dataset.form === 'of' ? date : date }); return; }
    if (b.dataset.week) { go({ date: addDays(date, +b.dataset.week) }); return; }
    if (b.dataset.open != null) { const r = day.readings[+b.dataset.open]; openPanel(r.ranges, { title: fmtRanges(r.ranges), subtitle: r.label }); return; }
    if (b.dataset.addReading != null) { const r = day.readings[+b.dataset.addReading]; doc.blocks.push({ type: 'reading', text: r.text || '', ref: `${r.label}: ${r.cite}` }); }
    else if (b.dataset.pick) {
      const [i, j] = b.dataset.pick.split(':').map(Number);
      const p = day.readings[i].picks[j];
      const c = citation({ a: p.a, t: p.e.t, k: p.e.k, u: p.e.u, b: !!p.e.b, on: fmtRanges(day.readings[i].ranges) });
      doc.blocks.push({ type: 'quote', text: p.e.q.replace(/\s+/g, ' ').trim(), who: p.a.name, cite: c.note, ref: fmtRanges(day.readings[i].ranges) });
      b.textContent = '✓ Added';
    } else if (b.dataset.trentAdd != null) doc.blocks.push({ type: 'note', text: view.querySelector('[data-trent]').trentParas[+b.dataset.trentAdd] });
    else if (b.dataset.new) doc.blocks.push({ type: b.dataset.new, text: '' });
    else if (b.hasAttribute('data-template')) doc.blocks = TEMPLATE.map((text) => ({ type: 'head', text }));
    else if (b.dataset.up != null) { const i = +b.dataset.up; if (i > 0) [doc.blocks[i - 1], doc.blocks[i]] = [doc.blocks[i], doc.blocks[i - 1]]; }
    else if (b.dataset.down != null) { const i = +b.dataset.down; if (i < doc.blocks.length - 1) [doc.blocks[i + 1], doc.blocks[i]] = [doc.blocks[i], doc.blocks[i + 1]]; }
    else if (b.dataset.del != null) doc.blocks.splice(+b.dataset.del, 1);
    else if (b.hasAttribute('data-clear')) { if (!confirm('Clear this outline?')) return; doc = { title: '', blocks: [] }; view.querySelector('[data-title]').value = ''; }
    else if (b.hasAttribute('data-print')) { window.print(); return; }
    else if (b.hasAttribute('data-copy-all')) {
      const text = [doc.title, ...doc.blocks.map((x) => (x.type === 'head' ? `\n${x.text.toUpperCase()}` : x.type === 'quote' ? `“${x.text}” — ${x.who}${x.cite ? ` [${citePlain(x.cite)}]` : ''}` : x.type === 'reading' ? `${x.text} (${x.ref})` : x.text))].filter(Boolean).join('\n\n');
      navigator.clipboard?.writeText(text).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy as text'; }, 1500); });
      return;
    } else return;
    put();
    draw();
  });
  view.addEventListener('input', (e) => {
    const t = e.target;
    if (t.matches('[data-title]')) { doc.title = t.value; put(); printCopy(); return; }
    if (t.dataset.edit != null) { doc.blocks[+t.dataset.edit].text = t.value; put(); printCopy(); }
  });
}
