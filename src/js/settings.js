// Reader settings: theme, text size, commentary markers. Stored per browser.
import { store, esc } from './util.js';
import { MODES, mode, isCustom, pref, setPref } from './prefs.js';
import { psalmMode } from './format.js';
import { isInstalled, canPrompt, isIOS, promptInstall, saveForOffline, savedOn, storedMB, onAppStateChange } from './offline.js';

const THEMES = [['auto', 'Auto'], ['light', 'Light'], ['sepia', 'Sepia'], ['dominican', 'Dominican'], ['dark', 'Dark']];
const SWATCH = { auto: 'linear-gradient(135deg,#f7f6f3 50%,#16181b 50%)', light: '#f7f6f3', sepia: '#f3ead8', dominican: 'linear-gradient(135deg,#f6f2ea 50%,#17171a 50%)', dark: '#16181b' };
const SIZES = [['0.9', 'A', '.85rem'], ['1', 'A', '1rem'], ['1.12', 'A', '1.15rem'], ['1.25', 'A', '1.3rem']];

const root = document.documentElement;
const pop = document.getElementById('settings');
const btn = document.getElementById('settings-btn');

function apply() {
  const theme = store('cc.theme') || 'auto';
  if (theme === 'auto') delete root.dataset.theme; else root.dataset.theme = theme;
  root.style.setProperty('--scale', store('cc.scale') || '1');
  root.classList.toggle('hide-counts', store('cc.counts') === '0');
}

function draw() {
  const theme = store('cc.theme') || 'auto';
  const scale = store('cc.scale') || '1';
  const counts = store('cc.counts') !== '0';
  const psalms = psalmMode();
  const m = MODES.find((x) => x.id === mode()) || MODES[0];
  pop.innerHTML = `
    <div class="row"><h3>Mode</h3><p class="settings-hint" style="margin:0"><strong>${esc(m.name)}</strong>${isCustom() ? ', with your changes' : ''} · <a href="#/settings">All settings</a></p></div>
    <div class="row"><h3>Calendar</h3><div class="opt-group">${[['of', 'Current'], ['ef', '1962 Missal']].map(([k, l]) => `<button data-form="${k}" aria-pressed="${pref('form') === k}">${l}</button>`).join('')}</div></div>
    <div class="row"><h3>Theme</h3><div class="opt-group themes">${THEMES.map(([k, l]) => `<button data-theme="${k}" aria-pressed="${theme === k}"><span class="theme-swatch" style="background:${SWATCH[k]}"></span>${l}</button>`).join('')}</div></div>
    <div class="row"><h3>Text size</h3><div class="opt-group">${SIZES.map(([k, l, fs]) => `<button data-scale="${k}" aria-pressed="${scale === k}" style="font-size:${fs}" aria-label="Text size ${k}">${l}</button>`).join('')}</div></div>
    <div class="row"><h3>Psalm numbers</h3><div class="opt-group">${[['modern', 'Modern (Ps 23)'], ['douay', 'Douay (Ps 22)']].map(([k, l]) => `<button data-psalms="${k}" aria-pressed="${psalms === k}">${l}</button>`).join('')}</div>
      <p class="settings-hint">How Psalm numbers you type are read. The Douay-Rheims and the 1962 Missal follow the Latin numbering.</p></div>
    <div class="row"><h3>Reading</h3>
      <label class="toggle"><input type="checkbox" data-counts ${counts ? 'checked' : ''}> Highlight verse numbers that have commentary</label>
      <label class="toggle"><input type="checkbox" data-pref="numbers" ${pref('numbers') === '1' ? 'checked' : ''}> Verse numbers</label>
      <label class="toggle"><input type="checkbox" data-pref="latin" ${pref('latin') === '1' ? 'checked' : ''}> The Latin beside the Douay</label>
      <label class="toggle"><input type="checkbox" data-pref="words" ${pref('words') === '1' ? 'checked' : ''}> Key words in the original marked</label></div>
    <div class="row"><h3>App &amp; offline</h3>${appRow()}</div>`;
  storedMB().then((mb) => { const el = pop.querySelector('[data-usage]'); if (el && mb) el.textContent = ` · about ${mb} MB stored`; });
}

let saving = null;
function appRow() {
  const install = isInstalled()
    ? '<p class="settings-hint">Glossa is installed on this device.</p>'
    : canPrompt()
      ? '<button class="btn" data-install>Install Glossa as an app</button>'
      : isIOS()
        ? '<p class="settings-hint">To install: in Safari tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.</p>'
        : '<p class="settings-hint">To install, use your browser’s menu: <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>';
  const when = savedOn();
  return `${install}
    <button class="btn" data-offline ${saving ? 'disabled' : ''}>${saving ? esc(saving) : when ? 'Update offline copy' : 'Save for offline'}</button>
    <p class="settings-hint">Stores the whole Bible (English and Latin) and the next three months of readings. Commentary you open is kept too.${when ? ` Saved ${esc(when)}` : ''}<span data-usage></span></p>`;
}
onAppStateChange(() => { if (!pop.hidden) draw(); });

pop.addEventListener('click', (e) => {
  if (e.target.closest('a[href]')) { toggle(false); return; } // "All settings" and other links leave the panel
  const b = e.target.closest('button, input');
  if (!b) return;
  if (b.dataset.theme) store('cc.theme', b.dataset.theme);
  if (b.dataset.scale) store('cc.scale', b.dataset.scale);
  if (b.hasAttribute('data-counts')) store('cc.counts', b.checked ? '1' : '0');
  if (b.dataset.psalms) store('cc.psalms', b.dataset.psalms);
  if (b.dataset.form) { setPref('form', b.dataset.form); dispatchEvent(new HashChangeEvent('hashchange')); }
  if (b.dataset.pref) { setPref(b.dataset.pref, b.checked ? '1' : '0'); window.dispatchEvent(new Event('cc:prefs')); }
  if (b.hasAttribute('data-install')) { promptInstall(); return; }
  if (b.hasAttribute('data-offline')) {
    if (saving) return;
    saving = 'Preparing…';
    draw();
    saveForOffline((done, total) => {
      saving = `Saving… ${Math.round((100 * done) / total)}%`;
      const el = pop.querySelector('[data-offline]');
      if (el) el.textContent = saving;
    }).finally(() => { saving = null; draw(); });
    return;
  }
  apply();
  draw();
});

function toggle(open = pop.hidden) {
  pop.hidden = !open;
  btn.setAttribute('aria-expanded', String(open));
  if (open) draw();
}
btn.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
/** Opened from elsewhere ("Use offline" in the Library or in search): Aa, at its install & offline row */
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-open-offline]')) return;
  e.preventDefault(); e.stopPropagation();
  toggle(true);
  pop.querySelector('[data-offline]')?.scrollIntoView({ block: 'nearest' });
  pop.querySelector('[data-offline]')?.focus({ preventScroll: true });
}, true);
// composedPath: the clicked button may already have been redrawn (and detached) by the time this runs
document.addEventListener('click', (e) => { if (!pop.hidden && !e.composedPath().includes(pop)) toggle(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) toggle(false); });
apply();
