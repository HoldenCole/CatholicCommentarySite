// #/mode: choose a mode, then change any of its settings.
import { MODES, PREFS, mode, modeKind, pref, setMode, setPref, resetPrefs, isCustom } from './prefs.js';
import { esc } from './util.js';
import { backupHtml, wireBackup } from './backup.js';

export function renderModes(view) {
  view.classList.add('wide');
  const cur = mode();
  const draw = () => {
    const m = MODES.find((x) => x.id === mode()) || MODES[0];
    view.innerHTML = `<div class="modes">
      <div class="crumbs"><a href="#/library">Library</a> ›</div>
      <h1 class="page-title">How you use Glossa</h1>
      <p class="lede">Choose a mode and the site arranges itself for it: the home page, the form of the Mass, what comes first and what is put away. Then change anything you like below.</p>
      <ol class="mode-list">${MODES.map((x) => `<li class="${x.id === mode() ? 'on' : ''}">
        <button class="mode-pick" data-mode="${x.id}" aria-pressed="${x.id === mode()}"><span class="mode-name">${esc(x.name)}</span><span class="mode-sub">${esc(x.sub)}</span></button>
        <p class="mode-text">${esc(x.text)}</p>
        ${x.kinds && x.id === mode() ? `<div class="mode-kinds" role="group" aria-label="Which Mass">${x.kinds.map(([k, l]) => `<button data-kind="${k}" aria-pressed="${modeKind() === k}">${esc(l)}</button>`).join('')}</div>` : ''}
      </li>`).join('')}</ol>
      <h2 class="subhead">Settings <span class="muted small">${isCustom() ? `${esc(m.name)}, changed · <button class="linklike" data-reset>Back to the ${esc(m.name.toLowerCase())} settings</button>` : `as set by ${esc(m.name)}`}</span></h2>
      <dl class="pref-list">${PREFS.map(([k, label, kind, opts]) => {
        const v = pref(k);
        const ctl = kind === 'multi'
          ? `<div class="pref-multi">${opts.map(([o, l]) => `<label><input type="checkbox" data-multi="${k}" value="${o}" ${v.includes(o) ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</div>`
          : `<div class="segmented pref-seg" role="group" aria-label="${esc(label)}">${opts.map(([o, l]) => `<button data-pref="${k}" data-v="${o}" aria-pressed="${v === o}">${esc(l)}</button>`).join('')}</div>`;
        return `<dt>${esc(label)}</dt><dd>${ctl}</dd>`;
      }).join('')}</dl>
      <p class="muted small">Kept in this browser. Text size, theme and Psalm numbering are under <strong>Aa</strong>.</p>
      <h2 class="subhead">Backup <span class="muted small">to keep a copy, or to use Glossa on another device</span></h2>
      ${backupHtml()}
    </div>`;
    wireBackup(view, (msg) => { draw(); const n = view.querySelector('.backup p'); if (n) n.textContent = msg; });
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
