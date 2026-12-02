// The Mysteries of the Rosary, for study and contemplation (#/rosary, #/rosary/<mystery>): the Scripture behind each
// mystery and what foreshadows it, what the Fathers, mystics and Popes wrote on it, its place in the story of
// salvation, the Catechism, and a quiet place to ponder it. Not a guide to praying the Rosary.
import { SETS, MYSTERIES, MYSTERY_BY_ID, PRAYERS, setForDay } from '../lib/rosary.js';
import { THREAD_BY_ID } from '../lib/story.js';
import { parseReference } from '../lib/reference.js';
import { authors, commentaryFor, passageVerses } from './data.js';
import { openPanel, whoMatch, DEFAULT_TRADITIONS } from './commentary.js';
import { fmtRanges, refString } from './format.js';
import { esc, isoDate } from './util.js';

const P = (ref) => parseReference(ref);
const taste = (q, n = 300) => { const t = q.replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const c = t.slice(0, n); const e = Math.max(c.lastIndexOf('. '), c.lastIndexOf('? ')); return e > n / 2 ? c.slice(0, e + 1) : `${c.replace(/\s+\S*$/, '')}…`; };
const cccLinks = (ccc) => ccc.map(([a, b]) => `<a href="#/search?q=${encodeURIComponent(`CCC ${a}`)}">CCC ${a}${b !== a ? `–${b}` : ''}</a>`).join(', ');
const passageLink = (ref) => `#/passage/${encodeURIComponent(ref)}?ps=modern`;

export async function renderRosary(view, args) {
  view.classList.add('wide');
  if (args[0]) return renderMystery(view, MYSTERY_BY_ID[args[0]]);
  const today = setForDay(new Date().getDay());
  view.innerHTML = `<div class="rosary">
    <div class="crumbs"><a href="#/library">Library</a> ›</div>
    <h1 class="page-title">The Mysteries of the Rosary</h1>
    <p class="lede">The Rosary is a meditation on the life of Christ, seen with Mary, in twenty mysteries. Nearly every one is a scene of the Gospel, which is why the Popes have called it a compendium of the Gospel. Here each mystery is opened for study and contemplation: the Scripture that tells it and the Scripture that foreshadows it, and what the Fathers, the mystics and the saints saw in it.</p>
    ${SETS.map((s) => `<section class="ros-set${s.id === today ? ' today' : ''}" id="set-${s.id}">
      <div class="ros-set-head"><h2>${esc(s.name)}</h2><span class="muted small">${esc(s.days)}${s.id === today ? ' · today' : ''}</span></div>
      <p class="muted">${esc(s.summary)}</p>
      <ol class="ros-list">${MYSTERIES.filter((m) => m.set === s.id).map((m) => `<li><a href="#/rosary/${m.id}"><span class="ros-n">${m.n}</span><span class="ros-title">${esc(m.title)}</span></a><span class="ros-refs">${m.scripture.map(esc).join(' · ')}</span></li>`).join('')}</ol>
    </section>`).join('')}
    <h2 class="subhead">Learning the Rosary</h2>
    <div class="ros-learn">
      <section><h3>The Scripture in its prayers</h3>
        <dl>${PRAYERS.map(([name, text, refs]) => `<dt>${esc(name)}</dt><dd>${esc(text)}${refs.length ? ` ${refs.map((r) => `<a href="${passageLink(r)}">${esc(r)}</a>`).join(' · ')}` : ''}</dd>`).join('')}</dl></section>
      <section><h3>A short history</h3>
        <p>Tradition links the Rosary with St. Dominic and the Order of Preachers, and Dominicans spread it from the fifteenth century. St. Pius V, a Dominican, gave it its classic form in 1569 (<em>Consueverunt Romani Pontifices</em>). After the victory at Lepanto in 1571, credited to the Rosary prayed across Christendom, the feast now kept on October 7 as Our Lady of the Rosary was instituted. Leo XIII wrote a series of encyclicals on it, beginning with <em>Supremi Apostolatus Officio</em> (1883). In 2002 St. John Paul II added the Luminous Mysteries, from Christ’s public life (<em>Rosarium Virginis Mariae</em>).</p></section>
      <section><h3>The mysteries through the week</h3>
        <p>${SETS.map((s) => `<strong>${esc(s.name.replace('The ', ''))}</strong>: ${esc(s.days)}`).join('; ')}. Before 2002 the Joyful Mysteries were also kept on Thursday and the Glorious on Saturday.</p>
        <p class="muted small">The Glorious Mysteries of the Assumption and the Coronation are not narrated in Scripture; each page shows the passages in which the Church reads them.</p></section>
    </div>
  </div>`;
}

async function renderMystery(view, m) {
  if (!m) { view.innerHTML = '<div class="error">Mystery not found. <a href="#/rosary">See all the mysteries</a>.</div>'; return; }
  const set = SETS.find((s) => s.id === m.set);
  const i = MYSTERIES.indexOf(m);
  const ranges = m.scripture.flatMap(P);
  const nav = (x, label) => (x ? `<a class="btn" href="#/rosary/${x.id}">${label}</a>` : '<span></span>');
  view.innerHTML = `<div class="rosary ros-page">
    <div class="crumbs"><a href="#/library">Library</a> › <a href="#/rosary">The Mysteries of the Rosary</a> › ${esc(set.name.replace('The ', ''))}</div>
    <h1 class="page-title"><span class="st-num">${esc(set.name.replace('The ', '').replace(' Mysteries', ''))} · ${m.n}</span>${esc(m.title)}</h1>
    <p class="muted">Traditionally asked for: <strong>${esc(m.fruit)}</strong> · The Catechism: ${cccLinks(m.ccc)}</p>
    <div class="ros-cols">
      <div>
        <h2 class="subhead">In Scripture</h2>
        ${m.scriptureNote ? `<p class="hint">${esc(m.scriptureNote)}</p>` : ''}
        ${m.scripture.map((r, k) => `<blockquote class="ros-text"><p data-text="${k}">…</p><footer><a href="${passageLink(r)}">${esc(r)}</a> · <button class="linklike" data-comm="${k}">What the writers say</button></footer></blockquote>`).join('')}
        <h3 class="bk-h3">Foreshadowed</h3>
        <ul class="ros-fore">${m.foreshadowed.map(([r, t]) => `<li><a href="${passageLink(r)}">${esc(t)}</a> <span class="muted small">${esc(r)}</span></li>`).join('')}</ul>
        ${m.threads.length ? `<h3 class="bk-h3">In the story of salvation</h3><p>${m.threads.map((t) => `<a href="#/story/${t}">↝ ${esc(THREAD_BY_ID[t].title)}</a>`).join(' · ')}</p>` : ''}
      </div>
      <aside>
        <h2 class="subhead">What the Church’s writers saw in it</h2>
        <div data-voices><p class="muted small">Gathering the Fathers, the mystics and the Popes…</p></div>
      </aside>
    </div>
    <section class="ros-contemplate">
      <h2 class="subhead">Contemplate</h2>
      <p class="ros-ponder">${esc(m.ponder)}</p>
      <textarea class="d-journal" data-ros-note rows="3" placeholder="A thought to keep…"></textarea>
      <p class="muted small" data-saved>Your note is added to today’s journal on My daily reading.</p>
    </section>
    <div class="chapter-nav">${nav(MYSTERIES[i - 1], `‹ ${esc(MYSTERIES[i - 1]?.title || '')}`)}${nav(MYSTERIES[i + 1], `${esc(MYSTERIES[i + 1]?.title || '')} ›`)}</div>
  </div>`;
  // the text of each passage
  m.scripture.forEach(async (r, k) => {
    const vs = (await Promise.all(P(r).map(passageVerses))).flat().map((v) => v.text).join(' ');
    const el = view.querySelector(`[data-text="${k}"]`);
    if (el) el.textContent = vs.length > 900 ? `${vs.slice(0, 900).replace(/\s+\S*$/, '')}…` : vs;
  });
  // the voices: two Fathers, two mystics or saints, a Pope
  const [A, all] = await Promise.all([authors(), commentaryFor(ranges)]);
  const pool = all.filter((e) => A[e.a] && DEFAULT_TRADITIONS.has(A[e.a].tradition) && A[e.a].tradition !== 'scripture' && e.q.length > 200);
  const pick = (test, n) => { const out = [], seen = new Set(); for (const e of [...pool].sort((x, y) => (y.k === 'homily') - (x.k === 'homily') || Math.abs(x.q.length - 800) - Math.abs(y.q.length - 800))) { if (!test(A[e.a], e) || seen.has(e.a) || used.has(e.a)) continue; seen.add(e.a); used.add(e.a); out.push(e); if (out.length >= n) break; } return out; };
  const used = new Set();
  const groups = [['The Fathers', pick((a) => whoMatch.fathers(a), 2), 'fathers'], ['The mystics and saints', pick((a) => whoMatch.mystics(a) || (whoMatch.saints(a) && !whoMatch.fathers(a)), 2), 'mystics'], ['The Popes', pick((a) => whoMatch.popes(a), 1), 'popes']].filter(([, l]) => l.length);
  const box = view.querySelector('[data-voices]');
  box.innerHTML = groups.length ? groups.map(([label, list, who]) => `<h3 class="bk-h3">${esc(label)} <button class="linklike small" data-who="${who}">All</button></h3>${list.map((e) => `<figure class="tl-quote"><blockquote>${esc(taste(e.q))}</blockquote><figcaption>${esc(A[e.a].name)}${e.t ? `, <span class="muted">${esc(e.t.replace(/\s*[—(].*$/, '').slice(0, 70))}</span>` : ''}</figcaption></figure>`).join('')}`).join('') : '<p class="muted">No commentary gathered on these passages yet.</p>';
  view.addEventListener('click', (e) => {
    const c = e.target.closest('[data-comm]');
    if (c) { const r = P(m.scripture[+c.dataset.comm]); openPanel(r, { title: fmtRanges(r), subtitle: m.title }); return; }
    const w = e.target.closest('[data-who]');
    if (w) openPanel(ranges, { title: fmtRanges(ranges), subtitle: m.title, who: w.dataset.who });
  });
  // a note for today's journal
  const key = `cc.daily.note.${isoDate(new Date())}`;
  view.querySelector('[data-ros-note]').addEventListener('change', (e) => {
    const v = e.target.value.trim();
    if (!v) return;
    let note = '';
    try { note = localStorage.getItem(key) || ''; localStorage.setItem(key, `${note}${note ? '\n\n' : ''}${m.title}: ${v}`); } catch {}
    view.querySelector('[data-saved]').textContent = 'Added to today’s journal.';
  });
}

/** For the daily page: one mystery of the day's set, in turn through the week */
export function mysteryForDay(iso) {
  const d = new Date(`${iso}T12:00:00`);
  const set = setForDay(d.getDay());
  const list = MYSTERIES.filter((m) => m.set === set);
  const week = Math.floor((d - new Date(d.getFullYear(), 0, 1)) / (7 * 864e5));
  return list[week % list.length];
}
export { refString };
