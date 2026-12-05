// The Mysteries of the Rosary, for study and contemplation (#/rosary, #/rosary/<mystery>): the Scripture behind each
// mystery and what foreshadows it, what the Fathers, mystics and Popes wrote on it, its place in the story of
// salvation, the Catechism, and a quiet place to ponder it. Not a guide to praying the Rosary.
import { SETS, MYSTERIES, MYSTERY_BY_ID, PRAYERS, setForDay, setsInOrder, daysOf } from '../lib/rosary.js';
import { pref, setPref } from './prefs.js';
import { THREAD_BY_ID } from '../lib/story.js';
import { parseReference } from '../lib/reference.js';
import { authors, commentaryFor, versesFor } from './data.js';
import { openPanel, whoMatch, DEFAULT_TRADITIONS } from './commentary.js';
import { fmtRanges, refString } from './format.js';
import { esc, isoDate } from './util.js';

const P = (ref) => parseReference(ref);
const taste = (q, n = 300) => { const t = q.replace(/\s+/g, ' ').replace(/^[…\s.]+/, '').trim(); if (t.length <= n) return t; const c = t.slice(0, n); const e = Math.max(c.lastIndexOf('. '), c.lastIndexOf('? ')); return e > n / 2 ? c.slice(0, e + 1) : `${c.replace(/\s+\S*$/, '')}…`; };
const cccLinks = (ccc) => ccc.map(([a, b]) => `<a href="#/search?q=${encodeURIComponent(`CCC ${a}`)}">CCC ${a}${b !== a ? `–${b}` : ''}</a>`).join(', ');
const passageLink = (ref) => `#/passage/${encodeURIComponent(ref)}?ps=modern`;
// "SERMON 5.4" → "Sermon 5.4"; the Summa's long article titles shortened
const workTitle = (t) => {
  let s = t.replace(/\s*[—(].*$/, '').replace(/^(St\.|Saint) [A-Z][a-z]+,\s*/, '');
  if (s === s.toUpperCase()) s = s.toLowerCase().replace(/(^|[\s.,:;-])([a-z])/g, (x, a, b) => a + b.toUpperCase()).replace(/\b(On|Of|The|And|In|To)\b/g, (w, _x, i) => (i ? w.toLowerCase() : w));
  return s.length > 70 ? `${s.slice(0, 70).replace(/\s+\S*$/, '')}…` : s;
};
const STOP = new Set('the and of to a in that he his him for is was with as be it which they not by but this from on at all are thou thee thy unto shall them have hath had i my me we our you your ye she her their there were what who will so or an when then said saith also'.split(' '));
const trigrams = (t) => { const w = t.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((x) => x.length > 2 && !STOP.has(x)); return w.slice(2).map((x, i) => `${w[i]} ${w[i + 1]} ${x}`); };
// a key said as a word or the start of one ("eat", not "great"; "baptis" in "baptism")
const said = (w, text) => new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(text);
const span = (s, e) =>(e[0] - s[0]) * 30 + Math.min(e[1], 40) - Math.min(s[1], 40) + 1;

/** The excerpts on a mystery's passages, best first: those that speak of the mystery itself (its words), on a
 * focused stretch of the text, from the first passage; not the Summa's objections, which are not St. Thomas's view. */
function scoreVoices(m, per, A, texts) {
  const out = [];
  const grams = new Set(texts.flatMap(trigrams));
  const seen = new Set();
  per.forEach((list, k) => {
    const width = P(m.scripture[k]).reduce((n, r) => n + span(r.start, r.end), 0);
    for (const e of list) {
      const a = A[e.a];
      if (!a || seen.has(e) || !DEFAULT_TRADITIONS.has(a.tradition) || a.tradition === 'scripture') continue;
      seen.add(e);
      const q = e.q.replace(/\s+/g, ' ');
      if (q.length < 200 || /^(\W*)(Obj(ection)?\.?\s*\d|Reply\s+Obj|On the contrary|I answer that)/i.test(q.trimStart().replace(/^[…\s.]+/, ''))) continue;
      if (/^(Obj|Objection)/.test(q.trimStart()) || /Objection \d|Obj\. \d/.test(q.slice(0, 40))) continue;
      if (span(e.s, e.e) > Math.max(20, width * 4 + 5)) continue; // a whole book or many chapters
      const head = q.slice(0, 1500).toLowerCase();
      const quotes = trigrams(q.slice(0, 1500)).some((g) => grams.has(g)); // it quotes the passage
      const strong = m.keys.filter((w) => said(w, head));
      const hits = strong.length + m.also.filter((w) => said(w, head)).length;
      // two of its words, one of them the mystery's own ("angel" and "virgin" are said of much else)
      if (hits < 2 || !strong.length) continue;
      // a writing that only quotes the passage (a chapter of the Imitation on Communion quoting "Behold the handmaid")
      // must be about the mystery from its title or its opening
      if (e.k === 'writing' && !m.keys.some((w) => said(w, `${e.t || ''} ${q.slice(0, 600)}`.toLowerCase()))) continue;
      const score = Math.min(hits, 4) * 3 + Math.min(strong.length, 3) + (quotes ? 5 : 0) + (/^(St\.|Pope St\.|Bl\.|Ven\.)/.test(a.name) ? 1 : 0) + (k === 0 ? 2 : 0) + (e.k === 'homily' ? 1 : 0) - (/catena/i.test(e.t || '') ? 2 : 0) - Math.abs(q.length - 800) / 800;
      out.push({ e, score });
    }
  });
  return out.sort((x, y) => y.score - x.score);
}

export async function renderRosary(view, args) {
  view.classList.add('wide');
  if (args[0]) return renderMystery(view, MYSTERY_BY_ID[args[0]]);
  const lum = pref('luminous') !== '0';
  const today = setForDay(new Date().getDay(), lum);
  view.innerHTML = `<div class="rosary">
    <div class="crumbs"><a href="#/library">Library</a> ›</div>
    <h1 class="page-title">The Mysteries of the Rosary</h1>
    <p class="lede">The Rosary is a meditation on the life of Christ, seen with Mary, in fifteen mysteries, or twenty with the Luminous Mysteries added in 2002. Nearly every one is a scene of the Gospel, which is why the Popes have called it a compendium of the Gospel. Here each mystery is opened for study and contemplation: the Scripture that tells it and the Scripture that foreshadows it, and what the Fathers, the mystics and the saints saw in it.</p>
    <div class="ros-switch"><span>The Luminous Mysteries</span>
      <div class="segmented" role="group" aria-label="The Luminous Mysteries"><button data-lum="1" aria-pressed="${lum}">Included</button><button data-lum="0" aria-pressed="${!lum}">Not included</button></div>
      <span class="muted small">${lum ? 'The week as St. John Paul II arranged it in 2002, with the Luminous on Thursday.' : 'The fifteen mysteries of the older custom: the Joyful also on Thursday, the Glorious also on Saturday.'}</span></div>
    ${setsInOrder(lum).map((s) => `<section class="ros-set${s.id === today ? ' today' : ''}${!lum && s.id === 'luminous' ? ' ros-optional' : ''}" id="set-${s.id}">
      <div class="ros-set-head"><h2>${esc(s.name)}</h2><span class="muted small">${!lum && s.id === 'luminous' ? 'Not in your week; here to study' : esc(daysOf(s, lum))}${s.id === today ? ' · today' : ''}</span></div>
      <p class="muted">${esc(s.summary)}</p>
      <ol class="ros-list">${MYSTERIES.filter((m) => m.set === s.id).map((m) => `<li><a href="#/rosary/${m.id}"><span class="ros-n">${m.n}</span><span class="ros-title">${esc(m.title)}</span></a><span class="ros-refs">${m.scripture.map(esc).join(' · ')}</span></li>`).join('')}</ol>
    </section>`).join('')}
    <h2 class="subhead">Learning the Rosary</h2>
    <div class="ros-learn">
      <section><h3>The Scripture in its prayers</h3>
        <dl>${PRAYERS.map(([name, text, refs]) => `<dt>${esc(name)}</dt><dd>${esc(text)}${refs.length ? ` ${refs.map((r) => `<a href="${passageLink(r)}">${esc(r)}</a>`).join(' · ')}` : ''}</dd>`).join('')}</dl></section>
      <section><h3>A short history</h3>
        <p>Tradition links the Rosary with St. Dominic and the Order of Preachers, and Dominicans spread it from the fifteenth century. St. Pius V, a Dominican, gave it its classic form in 1569 (<em>Consueverunt Romani Pontifices</em>). After the victory at Lepanto on October 7, 1571, which he credited to the Rosary prayed across Christendom, he kept a feast of Our Lady of Victory; Gregory XIII made it the feast of the Holy Rosary in 1573, and it is still kept on October 7. Leo XIII wrote a series of encyclicals on it, beginning with <em>Supremi Apostolatus Officio</em> (1883). In 2002 St. John Paul II added the Luminous Mysteries, from Christ’s public life (<em>Rosarium Virginis Mariae</em>).</p></section>
      <section><h3>The mysteries through the week</h3>
        <p>${setsInOrder(lum).filter((s) => daysOf(s, lum)).map((s) => `<strong>${esc(s.name.replace('The ', ''))}</strong>: ${esc(daysOf(s, lum))}`).join('; ')}.</p>
        <p class="muted small">${lum ? 'Before 2002 the Joyful Mysteries were also kept on Thursday and the Glorious on Saturday. St. John Paul II proposed the Luminous Mysteries without making them obligatory, so many keep the fifteen; choose above.' : 'With the Luminous Mysteries (since 2002) the Luminous are kept on Thursday and the Joyful on Saturday instead; choose above.'} Many also keep the Joyful on the Sundays of Advent and Christmas, and the Sorrowful on the Sundays of Lent.</p>
        <p class="muted small">The Glorious Mysteries of the Assumption and the Coronation are not narrated in Scripture; each page shows the passages in which the Church reads them.</p></section>
    </div>
  </div>`;
  view.onclick = (e) => {
    const b = e.target.closest('[data-lum]');
    if (!b) return;
    setPref('luminous', b.dataset.lum);
    renderRosary(view, args);
  };
}

async function renderMystery(view, m) {
  if (!m) { view.innerHTML = '<h1 class="page-title">Mystery not found</h1><p class="error">There is nothing at this address. <a href="#/rosary">See all the mysteries</a>.</p>'; return; }
  const set = SETS.find((s) => s.id === m.set);
  const lum = pref('luminous') !== '0';
  const seq = setsInOrder(lum).flatMap((s) => MYSTERIES.filter((x) => x.set === s.id));
  const i = seq.indexOf(m);
  const ranges = m.scripture.flatMap(P);
  const nav = (x, label) => (x ? `<a class="btn" href="#/rosary/${x.id}">${label}</a>` : '<span></span>');
  view.innerHTML = `<div class="rosary ros-page">
    <div class="crumbs"><a href="#/library">Library</a> › <a href="#/rosary">The Mysteries of the Rosary</a> › ${esc(set.name.replace('The ', ''))}</div>
    <h1 class="page-title"><span class="st-num">${esc(set.name.replace('The ', '').replace(' Mysteries', ''))} · ${m.n}</span>${esc(m.title)}</h1>
    ${!lum && m.set === 'luminous' ? '<p class="hint">One of the Luminous Mysteries, added by St. John Paul II in 2002. You have them set as not included in your Rosary week; they are here to study. <a href="#/rosary">Change this</a>.</p>' : ''}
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
    <div class="chapter-nav">${nav(seq[i - 1], `‹ ${esc(seq[i - 1]?.title || '')}`)}${nav(seq[i + 1], `${esc(seq[i + 1]?.title || '')} ›`)}</div>
  </div>`;
  // the text of each passage
  const texts = await Promise.all(m.scripture.map(async (r, k) => {
    const vs = (await versesFor(P(r))).map((v) => v.text).join(' ');
    const el = view.querySelector(`[data-text="${k}"]`);
    if (el) el.textContent = vs.length > 900 ? `${vs.slice(0, 900).replace(/\s+\S*$/, '')}…` : vs;
    return vs;
  }));
  // the voices: two Fathers, two mystics or saints, a Pope, chosen for speaking of this mystery
  const A = await authors();
  const per = await Promise.all(m.scripture.map((r) => commentaryFor(P(r))));
  const pool = scoreVoices(m, per, A, texts);
  const used = new Set();
  const pick = (test, n) => {
    const out = [];
    for (const { e } of pool) {
      if (out.length >= n) break;
      if (e.m || !test(A[e.a]) || used.has(e.a) || used.has(e.q)) continue; // quotations only: a pope's paragraph is summarised, not quoted
      used.add(e.a); used.add(e.q); out.push(e);
    }
    return out;
  };
  const groups = [['The Fathers', pick((a) => whoMatch.fathers(a), 2), 'fathers'], ['The mystics and saints', pick((a) => whoMatch.mystics(a) || (whoMatch.saints(a) && !whoMatch.fathers(a)), 2), 'mystics'], ['The Popes', pick((a) => whoMatch.popes(a), 1), 'popes']].filter(([, l]) => l.length);
  const box = view.querySelector('[data-voices]');
  box.innerHTML = groups.length ? groups.map(([label, list, who]) => `<h3 class="bk-h3">${esc(label)} <button class="linklike small" data-who="${who}">All</button></h3>${list.map((e) => `<figure class="tl-quote"><blockquote>${esc(taste(e.q))}</blockquote><figcaption>${esc(A[e.a].name)}${e.t ? `, <span class="muted">${esc(workTitle(e.t))}</span>` : ''}</figcaption></figure>`).join('')}`).join('') : '<p class="muted">No commentary gathered on these passages yet.</p>';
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
  const set = setForDay(d.getDay(), pref('luminous') !== '0');
  const list = MYSTERIES.filter((m) => m.set === set);
  const week = Math.floor((d - new Date(d.getFullYear(), 0, 1)) / (7 * 864e5));
  return list[week % list.length];
}
export { refString };
