// #/settings (also #/mode): choose a mode, then change any of its settings, in groups.
import { MODES, PREFS, mode, modeKind, pref, setMode, setPref, resetPrefs, isCustom } from './prefs.js';
import { esc } from './util.js';

// the settings in groups; how the text looks (theme, size, Latin, verse numbers, key words) is under Aa
const GROUPS = [
  ['Home and Today', ['home', 'form', 'first', 'today']],
  ['Commentary', ['comm', 'who', 'lead', 'sort', 'tools', 'xrefs']],
  ['The Bible and the Rosary', ['storybar', 'luminous']],
  ['Tabs', ['tabs']],
];

export function renderModes(view) {
  view.classList.add('wide');
  const cur = mode();
  const openGroups = new Set([0]);
  const draw = () => {
    const m = MODES.find((x) => x.id === mode()) || MODES[0];
    view.innerHTML = `<div class="modes">
      <h1 class="page-title">Settings</h1>
      <p class="lede">Choose a mode and the site arranges itself for it: the home page, the form of the Mass, what comes first and what is put away. Then change anything you like below.</p>
      <ol class="mode-list">${MODES.map((x) => `<li class="${x.id === mode() ? 'on' : ''}">
        <button class="mode-pick" data-mode="${x.id}" aria-pressed="${x.id === mode()}"><span class="mode-name">${esc(x.name)}</span><span class="mode-sub">${esc(x.sub)}</span></button>
        <p class="mode-text">${esc(x.text)}</p>
        ${x.kinds && x.id === mode() ? `<div class="mode-kinds" role="group" aria-label="Which Mass">${x.kinds.map(([k, l]) => `<button data-kind="${k}" aria-pressed="${modeKind() === k}">${esc(l)}</button>`).join('')}</div>` : ''}
      </li>`).join('')}</ol>
      <h2 class="subhead">Your settings <span class="muted small">${isCustom() ? `${esc(m.name)}, changed · <button class="linklike" data-reset>Back to the ${esc(m.name.toLowerCase())} settings</button>` : `as set by ${esc(m.name)}`}</span></h2>
      ${GROUPS.map(([name, keys]) => `<details class="pref-group"><summary>${esc(name)}</summary><dl class="pref-list">${keys.map((key) => PREFS.find(([k]) => k === key)).filter(Boolean).map(([k, label, kind, opts]) => {
        const v = pref(k);
        const ctl = kind === 'multi'
          ? `<div class="pref-multi">${opts.map(([o, l]) => `<label><input type="checkbox" data-multi="${k}" value="${o}" ${v.includes(o) ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</div>`
          : `<div class="segmented pref-seg" role="group" aria-label="${esc(label)}">${opts.map(([o, l]) => `<button data-pref="${k}" data-v="${o}" aria-pressed="${v === o}">${esc(l)}</button>`).join('')}</div>`;
        return `<dt>${esc(label)}</dt><dd>${ctl}</dd>`;
      }).join('')}</dl></details>`).join('')}
      <p class="muted small">Kept in this browser. Theme, text size, Psalm numbers, the Latin, verse numbers and key words are under <strong>Aa</strong>. To keep a copy of your notes and settings, or move them to another device, see <a href="#/study">My Study</a> › Backup.</p>
    </div>`;
    // keep open the groups the reader opened
    view.querySelectorAll('.pref-group').forEach((d, i) => { if (openGroups.has(i)) d.open = true; d.ontoggle = () => (d.open ? openGroups.add(i) : openGroups.delete(i)); });
  };
  draw();
  view.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.mode) { const x = MODES.find((y) => y.id === b.dataset.mode); setMode(x.id, x.kinds ? modeKind() : null); }
    else if (b.dataset.kind) setMode(mode(), b.dataset.kind);
    else if (b.dataset.pref) setPref(b.dataset.pref, b.dataset.v);
    else if (b.hasAttribute('data-reset')) resetPrefs();
    else return;
    draw();
  };
  view.onchange = (e) => {
    const c = e.target.closest('[data-multi]');
    if (!c) return;
    const key = c.dataset.multi;
    const vals = [...view.querySelectorAll(`[data-multi="${key}"]:checked`)].map((x) => x.value);
    if (key === 'tabs' && vals.length < 2) { c.checked = true; return; }
    setPref(key, vals);
    draw();
  };
  void cur;
}
