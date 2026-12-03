// Dom Guéranger, The Liturgical Year: the chapters for a day of the 1962 calendar, and a reader (#/gueranger/<id>).
import { getJSON, liturgyMonth } from './data.js';
import { esc, isoDate } from './util.js';
import { gKey, weekKey } from '../lib/gueranger-keys.js';

const index = () => getJSON('gueranger/index.json');
const STOP = /\b(the|of|and|to|in|that|is|his|which|with|this|by|her|our|we|they|it|be)\b/gi;
const englishish = (p) => (p.match(STOP) || []).length / Math.max(1, p.split(/\s+/).length);
const tidyTitle = (t) => t.replace(/^(?:[A-Z][a-z]+\s+\d{1,2}\.?\s*[—–-]+\s*)/, '').replace(/\s+/g, ' ').replace(/\bOp\b/g, 'of').trim();

/** Chapters for a date and the Missal's title of the day: the day's own (seasonal), else its week's, and the saint of the date */
export async function guerangerFor(date, title, { fallback = true } = {}) {
  let ix;
  try { ix = (await index()).chapters; } catch { return []; }
  const k = gKey(title || '');
  const keys = [k, k && !ix.some((c) => c[1] === k) ? weekKey(k) : null, date.slice(5)].filter(Boolean);
  const out = [];
  for (const key of keys) for (const c of ix) if (c[1] === key && !out.some((o) => o[0] === c[0])) out.push(c);
  const rows = out.map(([id, key, t, vol, volTitle]) => ({ id, key, title: tidyTitle(t), vol, volTitle }));
  // a weekday with no chapter of its own: the chapter of its Sunday, which Guéranger meant for the week
  if (!rows.length && fallback) {
    const d = new Date(`${date}T12:00:00`);
    if (d.getDay() !== 0) {
      d.setDate(d.getDate() - d.getDay());
      const sun = isoDate(d);
      const m = await liturgyMonth('ef', sun.slice(0, 7)).catch(() => null);
      const st = m?.days?.[sun]?.[0]?.title;
      if (st) return (await guerangerFor(sun, st, { fallback: false })).filter((r) => !/^\d/.test(r.key)).map((r) => ({ ...r, fromSunday: st }));
    }
  }
  return rows;
}

/** The first clean paragraph of a chapter (the scans' page breaks can leave a fragment at the start) */
export function preview(paras) {
  return paras.find((p) => !p.startsWith('## ') && /^["“‘']?[A-Z]/.test(p) && p.length > 160 && englishish(p) > 0.18) || paras.find((p) => !p.startsWith('## ')) || '';
}

export async function guerangerSection(date, title) {
  const found = await guerangerFor(date, title);
  if (!found.length) return '';
  const full = await Promise.all(found.map((c) => getJSON(`gueranger/${c.id}.json`).catch(() => null)));
  const parts = found.map((c, i) => full[i] && `<article class="gu-card">
      <div class="gu-head"><span class="gu-title">${esc(c.title)}</span><span class="muted small">${c.fromSunday ? 'For this week, from Sunday’s chapter · ' : ''}${esc(c.volTitle)} (vol. ${c.vol})</span></div>
      <p class="gu-preview">${esc(preview(full[i].paras))}</p>
      <a class="btn" href="#/gueranger/${c.id}">Read the whole chapter</a>
    </article>`).filter(Boolean);
  if (!parts.length) return '';
  return `<section class="gueranger"><h2 class="subhead">Dom Guéranger, <em>The Liturgical Year</em></h2>${parts.join('')}</section>`;
}

/** The contents: the fifteen volumes, each with its days */
async function renderContents(view) {
  const list = (await index()).chapters;
  const vols = new Map();
  for (const c of list) (vols.get(c[3]) || vols.set(c[3], { title: c[4], days: [] }).get(c[3])).days.push(c);
  view.innerHTML = `<div class="gu-page">
    <div class="crumbs"><a href="#/library">Library</a> ›</div>
    <h1 class="page-title">The Liturgical Year</h1>
    <p class="lede">Dom Prosper Guéranger, O.S.B. (1805–1875), abbot of Solesmes: the Mass and feasts of the traditional Roman year explained day by day, in fifteen volumes. Each day’s chapter is also shown with the 1962 Mass on <a href="#/today?form=ef">Today</a>.</p>
    ${[...vols].map(([n, v]) => `<details class="collapsible"${n === 1 ? ' open' : ''}><summary>Vol. ${n}: ${esc(v.title)} <span class="muted small">${v.days.length} chapters</span></summary>
      <ul class="toc-list">${v.days.map((c) => `<li><a href="#/gueranger/${c[0]}">${esc(tidyTitle(c[2]))}</a></li>`).join('')}</ul></details>`).join('')}
  </div>`;
}

export async function renderGueranger(view, id) {
  view.classList.add('wide');
  if (!id) { await renderContents(view); return; }
  let ch, ix;
  try { [ch, ix] = await Promise.all([getJSON(`gueranger/${+id}.json`), index()]); } catch { view.innerHTML = '<h1 class="page-title">Chapter not found</h1><p class="error">There is nothing at this address. <a href="#/gueranger">See the contents</a>.</p>'; return; }
  const list = ix.chapters;
  const i = list.findIndex((c) => c[0] === ch.id);
  const nav = (c, label) => (c ? `<a class="btn" href="#/gueranger/${c[0]}">${label}</a>` : '<span></span>');
  let started = false;
  const body = ch.paras.map((p) => {
    if (p.startsWith('## ')) return started ? `<h2 class="gu-h">${esc(p.slice(3).toLowerCase().replace(/(^|\s)\w/g, (m) => m.toUpperCase()))}</h2>` : '';
    started = true;
    return `<p>${esc(p)}</p>`;
  }).join('');
  view.innerHTML = `<div class="gu-page">
    <div class="crumbs"><a href="#/library">Library</a> › <a href="#/gueranger">Dom Guéranger, <em>The Liturgical Year</em></a> › ${esc(ch.volTitle)} (vol. ${ch.vol})</div>
    <h1 class="page-title">${esc(tidyTitle(ch.title))}</h1>
    <p class="note">From the English translation by Dom Laurence Shepherd and the Benedictines of Stanbrook (editions of 1900–1912, public domain), read from scans of the printed books. Some words may be misread, and the beginning or end of a chapter may run into its neighbour.</p>
    <div class="gu-body">${body}</div>
    <div class="chapter-nav">${nav(list[i - 1], '‹ Previous day')}${nav(list[i + 1], 'Next day ›')}</div>
  </div>`;
}
