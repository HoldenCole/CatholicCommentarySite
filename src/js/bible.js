// Bible reader (Douay-Rheims) with clickable verses.
import { BOOKS, BOOK_BY_ID, findBook } from '../lib/books.js';
import { markWords } from './words.js';
import { BOOK_INTRO, SECTION_INTRO } from '../lib/book-intros.js';
import { parseReference } from '../lib/reference.js';
import { toCanonical, vulgPsalmLabel } from '../lib/versification.js';
import { bibleIndex, bibleBook, latinBook, spans, BIBLE_SCHEME, getJSON, authors } from './data.js';
import { openPanel, panelIsOpen } from './commentary.js';
import { fmtRanges } from './format.js';
import { esc, store } from './util.js';
import { storyBar, eraOf } from './story.js';
import { chapterHighlights } from './study.js';
import { ERAS, THREADS } from '../lib/story.js';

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
  // a book by its name in a typed or shared address ("#/bible/John/3", "#/bible/1%20Cor/13"): the reader's own address
  if (!BOOK_BY_ID[book]) {
    const b = BOOK_BY_ID[book.toUpperCase()] ? book.toUpperCase() : findBook(book);
    if (b) { location.replace(`#/bible/${b}${chapter ? `/${chapter}` : ''}${params.toString() ? `?${params}` : ''}`); return; }
  }
  if (!BOOK_BY_ID[book]) { view.innerHTML = '<h1 class="page-title">Book not found</h1><p class="error">There is no such book in the Bible. <a href="#/bible">See the books</a>.</p>'; return; }
  if (!chapter) return renderChapters(view, book);
  return renderChapter(view, book, +chapter, params);
}

// ------------------------------------------------------------------ the Bible's contents
const readMap = () => { try { return JSON.parse(store('cc.read') || '{}'); } catch { return {}; } };
function markRead(book, chapter) {
  const m = readMap();
  const list = new Set(m[book] || []);
  if (list.has(chapter)) return;
  list.add(chapter);
  m[book] = [...list].sort((x, y) => x - y);
  store('cc.read', JSON.stringify(m));
}
const bookStats = () => getJSON('story/books.json').catch(() => ({}));
const QUICK = [['In the beginning', 'GEN', 1], ['The Lord is my shepherd', 'PSA', 22], ['The suffering Servant', 'ISA', 53], ['The Sermon on the Mount', 'MAT', 5], ['The Word made flesh', 'JHN', 1], ['Life in the Spirit', 'ROM', 8], ['The greatest is charity', '1CO', 13], ['The new Jerusalem', 'REV', 21]];

async function renderBooks(view) {
  keyNav = null;
  view.classList.add('wide');
  const [idx, stats] = await Promise.all([bibleIndex(), bookStats()]);
  const chaptersOf = Object.fromEntries(idx.books.map((x) => [x.id, x.chapters]));
  const read = readMap();
  const total = idx.books.reduce((n, x) => n + x.chapters.length, 0);
  const done = Object.values(read).reduce((n, l) => n + l.length, 0);
  const story = store('cc.books') === 'story';
  const last = (store('cc.last') || '').split('/');
  const lastBook = BOOK_BY_ID[last[0]] && last[1] ? last[0] : null;

  const row = (id, label, along) => {
    const b = BOOK_BY_ID[id];
    const n = chaptersOf[id]?.length || 0;
    const r = (read[id] || []).length;
    return `<a class="book-row${along ? ' along' : ''}" href="#/bible/${id}">
      <span class="br-top"><span class="br-name">${esc(label || b.name)}${b.drName && !label ? `<span class="dr">${esc(b.drName)}</span>` : ''}</span><span class="br-lead" aria-hidden="true"></span><span class="br-n" aria-hidden="true">${n}</span><span class="br-chev" aria-hidden="true">›</span></span>
      <span class="br-intro">${esc(BOOK_INTRO[id] || '')}</span>
      <span class="br-meta">${n} chapter${n === 1 ? '' : 's'}${r ? ` · ${r} read` : ''}${along ? ' · read alongside' : ''}</span>
      ${r ? `<span class="br-prog" title="${r} of ${n} chapters read"><i style="width:${Math.round((100 * r) / n)}%"></i></span>` : ''}
    </a>`;
  };
  const storyRow = (ref, along) => { const m = ref.match(/^(.*?)(?:\s+(\d+(?:-\d+)?))?$/); const b = BOOKS.find((x) => x.name === m[1]); return b ? row(b.id, m[2] ? ref : null, along) : ''; };
  const sections = story
    ? ERAS.map((e, i) => ({ id: `era-${e.id}`, title: `${i + 1}. ${e.title}`, sub: e.when, intro: e.summary, rows: [...e.tell.map((r) => storyRow(r)), ...e.alongside.map((r) => storyRow(r, true))] }))
    : GROUPS.map(([title, ids]) => ({ id: `s-${ids[0]}`, title, sub: `${ids.length} books`, intro: SECTION_INTRO[title], rows: ids.map((id) => row(id)) }));

  let lastText = '';
  if (lastBook) { try { const bk = await bibleBook(lastBook); const vs = bk.chapters[+last[1]]; const t = vs && vs[Object.keys(vs).map(Number).sort((x, y) => x - y)[0]]; lastText = t ? (t.length > 170 ? `${t.slice(0, 170).replace(/\s+\S*$/, '')}…` : t) : ''; } catch {} }
  const lastN = lastBook ? chaptersOf[lastBook]?.length || 0 : 0;
  const lastRead = lastBook ? (read[lastBook] || []).length : 0;

  view.innerHTML = `<div class="bh">
    <h1 class="page-title">The Holy Bible</h1>
    <p class="lede">The Douay-Rheims in Bishop Challoner’s revision, with the Latin Vulgate beside it, and the Fathers, Doctors and saints on every verse.</p>
    <div class="bh-hero">
      ${lastBook ? `<a class="bh-continue" href="#/bible/${lastBook}/${last[1]}">
        <span class="bh-kicker">Continue reading</span>
        <span class="bh-ref">${esc(chapterName(lastBook, +last[1]))}</span>
        ${lastText ? `<span class="bh-snip">${esc(lastText)}</span>` : ''}
        <span class="bh-prog"><span class="br-prog"><i style="width:${Math.round((100 * lastRead) / Math.max(1, lastN))}%"></i></span><span class="muted small">${lastRead} of ${lastN} chapters of ${esc(BOOK_BY_ID[lastBook].name)} read</span></span>
      </a>` : `<a class="bh-continue" href="#/bible/GEN/1"><span class="bh-kicker">Begin</span><span class="bh-ref">Genesis 1</span><span class="bh-snip">In the beginning God created heaven, and earth.</span></a>`}
      <div class="bh-go">
        <form class="bh-form" data-go><label class="bh-kicker" for="bh-ref">Go to a passage</label>
          <div class="bh-input"><input id="bh-ref" type="search" placeholder="John 3:16, Psalm 22, Isaias 53…" autocomplete="off"><button class="btn primary">Open</button></div></form>
        <div class="bh-quick">${QUICK.map(([l, b, c]) => `<a href="#/bible/${b}/${c}"><b>${esc(chapterName(b, c))}</b><span>${esc(l)}</span></a>`).join('')}</div>
      </div>
    </div>
    <div class="bh-body">
      <nav class="bh-index" aria-label="Sections">
        <div class="segmented" role="group" aria-label="Arrange the books"><button data-books="canon" aria-pressed="${!story}">Sections</button><button data-books="story" aria-pressed="${story}">Story order</button></div>
        <ol>${sections.map((x) => `<li><a href="#${x.id}" data-jump="${x.id}">${esc(x.title)}</a></li>`).join('')}</ol>
        <div class="bh-total"><span class="br-prog"><i style="width:${((100 * done) / total).toFixed(1)}%"></i></span><span class="muted small">${done ? `${done} of ${total.toLocaleString()} chapters read` : `${total.toLocaleString()} chapters, ${idx.books.length} books`}</span></div>
        ${story ? '<a class="small" href="#/story">The Story of Salvation ›</a>' : ''}
      </nav>
      <div class="bh-list">${sections.map((x) => `<section class="bh-sec" id="${x.id}">
        <div class="bh-sec-head"><h2>${esc(x.title)} <span class="muted small">${esc(x.sub || '')}</span></h2>${x.intro ? `<p class="muted">${esc(x.intro)}</p>` : ''}</div>
        <div class="book-rows">${x.rows.join('')}</div></section>`).join('')}</div>
    </div></div>`;

  view.querySelectorAll('[data-books]').forEach((b) => { b.onclick = () => { store('cc.books', b.dataset.books); renderBooks(view); }; });
  view.querySelector('.bh-index').addEventListener('click', (e) => {
    const a = e.target.closest('[data-jump]');
    if (!a) return;
    e.preventDefault();
    view.querySelector(`#${CSS.escape(a.dataset.jump)}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  view.querySelector('[data-go]').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = view.querySelector('#bh-ref').value.trim();
    if (!q) return;
    if (/\d/.test(q)) { location.hash = `#/passage/${encodeURIComponent(q)}`; return; }
    const id = findBook(q, { douay: true }) || findBook(q);
    location.hash = id ? `#/bible/${id}` : `#/search?q=${encodeURIComponent(q)}`;
  });
}

// ------------------------------------------------------------------ a book
async function renderChapters(view, book) {
  keyNav = null;
  view.classList.add('wide');
  const b = BOOK_BY_ID[book];
  const [idx, stats] = await Promise.all([bibleIndex(), bookStats()]);
  const A = await authors();
  const chapters = idx.books.find((x) => x.id === book)?.chapters || [];
  const st = stats[book] || { ch: {}, top: [] };
  const max = Math.max(1, ...Object.values(st.ch));
  const read = new Set(readMap()[book] || []);
  const last = (store('cc.last') || '').split('/');
  const cont = last[0] === book && last[1] ? +last[1] : null;
  const section = GROUPS.find(([, ids]) => ids.includes(book))?.[0];
  const whole = [{ book, start: [1, 1], end: [999, 999] }];
  const found = eraOf(whole);
  const moments = ERAS.flatMap((e) => e.events.filter(([, ref]) => parseReference(ref)[0]?.book === book).map(([t, ref]) => [t, ref]));
  const steps = THREADS.flatMap((t) => t.steps.map(([ref, title], i) => ({ t, i, title, r: parseReference(ref).find((x) => x.book === book) })).filter((x) => x.r));
  const pct = (c) => Math.min(1, (st.ch[c] || 0) / max);

  view.innerHTML = `<div class="bk">
    <div class="crumbs"><a href="#/bible">Bible</a> › ${esc(section || '')}</div>
    <div class="bk-head">
      <div>
        <h1 class="page-title">${esc(b.name)}${b.drName ? ` <span class="bk-dr">${esc(b.drName)}</span>` : ''}</h1>
        <p class="lede">${esc(BOOK_INTRO[book] || '')}</p>
        <div class="bk-tags">${section ? `<span class="meta-pill">${esc(section)}</span>` : ''}${found ? `<a class="meta-pill" href="#/story?era=${found.era.id}">${ERAS.indexOf(found.era) + 1} · ${esc(found.era.title)}${found.told ? '' : ' (read alongside)'}</a>` : ''}<span class="meta-pill">${chapters.length} chapter${chapters.length === 1 ? '' : 's'}</span></div>
      </div>
      <div class="bk-actions">
        ${cont ? `<a class="btn primary" href="#/bible/${book}/${cont}">Continue: chapter ${cont}</a><a class="btn" href="#/bible/${book}/${chapters[0]}">From the beginning</a>` : `<a class="btn primary" href="#/bible/${book}/${chapters[0]}">Start reading</a>`}
      </div>
    </div>
    <div class="bk-grid-wrap">
      <div class="bk-legend"><span>Chapters</span><span class="muted small">How much the Fathers and saints wrote on each chapter${read.size ? ' · ✓ read' : ''}</span></div>
      ${book === 'PSA' ? '<p class="hint">Numbered as in the Douay-Rheims and the Vulgate; the modern number is shown small.</p>' : ''}
      <div class="chapter-grid heat" style="--n:${chapters.length}">${chapters.map((c) => `<a href="#/bible/${book}/${c}" style="--d:${pct(c).toFixed(2)}" class="${pct(c) > 0.55 ? 'dark' : ''}${read.has(c) ? ' read' : ''}${c === cont ? ' cont' : ''}" title="Chapter ${c}: ${st.ch[c] || 0} passages of commentary"><span class="cbar" aria-hidden="true"></span><b class="cn">${c}</b>${book === 'PSA' && vulgPsalmLabel(c) !== String(c) ? `<small>${vulgPsalmLabel(c)}</small>` : ''}</a>`).join('')}</div>
    </div>
    <div class="bk-cols">
      ${moments.length || steps.length ? `<section><h2 class="subhead">In this book</h2>
        ${moments.length ? `<ul class="bk-moments">${moments.map(([t, ref]) => `<li><a href="#/passage/${encodeURIComponent(ref)}?ps=modern">${esc(t)}</a> <span class="muted small">${esc(ref)}</span></li>`).join('')}</ul>` : ''}
        ${steps.length ? `<h3 class="bk-h3">Threads of the story</h3><p class="bk-th-note">Where ${esc(b.name)} takes up a thread that runs through the whole Bible.</p><dl class="bk-threads">${[...new Set(steps.map((x) => x.t))].map((t) => `<dt><a href="#/story/${t.id}">${esc(t.title)}</a></dt><dd>${steps.filter((x) => x.t === t).map((x) => `<a href="#/story/${t.id}?step=${x.i}">${esc(x.title)}</a> <span class="bk-ref">${esc(fmtRanges([x.r]).replace(/^[^\d]+/, ''))}</span>`).join('<span class="bk-sep"> · </span>')}</dd>`).join('')}</dl>` : ''}
      </section>` : ''}
      ${st.top.length ? `<section><h2 class="subhead">Who wrote most on ${esc(b.name)}</h2>
        <ul class="bk-writers">${st.top.filter(([a]) => A[a]).map(([a, n]) => `<li><a href="#/author/${a}?book=${book}">${esc(A[a].name)}</a><span class="muted small">${n.toLocaleString()}</span></li>`).join('')}</ul></section>` : ''}
    </div>
  </div>`;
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
  if (!verses) { view.innerHTML = `<h1 class="page-title">Chapter not found</h1><p class="error">${esc(b.name)} has ${Object.keys(data.chapters).length} chapters in the Douay-Rheims. <a href="#/bible/${book}">Choose one</a>.</p>`; return; }
  store('cc.last', `${book}/${chapter}`);
  markRead(book, chapter);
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
    <p class="hint">Tap a verse to read what the Fathers and saints wrote on it. <span class="key-note"><span class="has-key">Blue</span> verse numbers have commentary.</span> <span class="desk-only">Shift-click to select several verses · ← → for chapters.</span></p>
    ${showLatin && latin
    ? `<div class="verses parallel">${nums.map((v) => `<div class="vrow"><span class="verse" data-v="${v}"><span class="vn" data-cc="${v}">${v}</span>${markWords(esc(verses[v]), book, chapter, v)}</span><span class="la-verse" lang="la"><span class="vn">${v}</span>${markWords(esc(latin[v] || ''), book, chapter, v, 'latin')}</span></div>`).join('')}</div>`
    : `<div class="verses">${nums.map((v) => `<span class="verse" data-v="${v}"><span class="vn" data-cc="${v}">${v}</span>${markWords(esc(verses[v]), book, chapter, v)}</span> `).join('')}</div>`}
    <div class="selbar" hidden><div class="inner"><span class="sel-label"></span><button data-open>Commentary</button><button class="x" data-clear aria-label="Clear selection">✕</button></div></div>
    <div class="chapter-nav" style="margin-top:32px">${navLink(prev, -1)}${navLink(next, 1)}</div>`;

  view.querySelectorAll('[data-latin]').forEach((b) => { b.onclick = () => { store('cc.vulgate', b.dataset.latin); renderChapter(view, book, chapter, params); }; });
  view.querySelector('[data-jump-book]').onchange = (e) => { location.hash = `#/bible/${e.target.value}`; };
  view.querySelector('[data-jump-chapter]').onchange = (e) => { location.hash = `#/bible/${book}/${e.target.value}`; };

  // verses with Catholic-tradition commentary get a blue number
  const canonChapters = [...new Set(Object.values(canon).map(([c]) => c))];
  // highlighted verses (My Study), repainted when a highlight changes
  const paintHighlights = () => {
    const hl = chapterHighlights(book, canon);
    view.querySelectorAll('.verse[data-v]').forEach((el) => {
      el.classList.remove('hl-gold', 'hl-green', 'hl-blue', 'hl-rose');
      if (hl[el.dataset.v]) el.classList.add(`hl-${hl[el.dataset.v]}`);
    });
  };
  paintHighlights();
  document.removeEventListener('study:highlights', window.__glossaHl || (() => {}));
  window.__glossaHl = paintHighlights;
  document.addEventListener('study:highlights', paintHighlights);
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
