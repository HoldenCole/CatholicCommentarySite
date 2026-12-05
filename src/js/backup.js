// Backup and restore: everything kept in this browser in one file, to keep a copy or to carry it to another device.
// Restoring merges with what is already here and never deletes: the newer note wins, journals that differ are both
// kept, highlights, bookmarks, saved excerpts and chapters read are gathered together. Settings are taken from the
// file only if asked.
import { load as loadStudy, mergeStudy } from './study.js';
import { store, esc, cleanOutline, isoDate } from './util.js';
import { apply } from './prefs.js';

const SETTINGS = ['cc.mode', 'cc.modeKind', 'cc.prefs', 'cc.form', 'cc.sort', 'cc.vulgate', 'cc.latin', 'cc.theme', 'cc.scale', 'cc.psalms', 'cc.counts', 'cc.others', 'cc.books', 'cc.daily', 'cc.brief.prefs', 'cc.quick'];
// progress through study paths and journeys: kept like notes, merged on restore, not treated as settings
const PROGRESS = ['cc.paths', 'cc.journeys'];
const keys = (prefix) => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(prefix)) out.push(k); } } catch { /* storage unavailable */ } return out; };
const json = (s, d) => { try { return JSON.parse(s) ?? d; } catch { return d; } };

export function collect() {
  return {
    app: 'glossa', version: 1, exported: new Date().toISOString(),
    study: loadStudy(),
    journal: Object.fromEntries(keys('cc.daily.note.').map((k) => [k.slice('cc.daily.note.'.length), store(k)]).filter(([, v]) => v)),
    workbench: Object.fromEntries(keys('cc.wb.').filter((k) => k !== 'cc.wb.current').map((k) => [k.slice('cc.wb.'.length), json(store(k), null)]).filter(([, v]) => v && (v.title || v.blocks?.length))),
    read: json(store('cc.read'), {}),
    last: store('cc.last') || '',
    progress: Object.fromEntries(PROGRESS.map((k) => [k, json(store(k), {})])),
    settings: Object.fromEntries(SETTINGS.map((k) => [k, store(k)]).filter(([, v]) => v != null)),
  };
}

/** What a file holds, for the person to see before restoring */
export function describe(b) {
  const s = b.study || b; // a study-only export from before
  const n = (x) => (Array.isArray(x) ? x.length : Object.keys(x || {}).length);
  return [
    [n(s.highlights), 'highlight'], [n(s.notes), 'note'], [n(s.passages), 'saved passage'], [n(s.excerpts), 'saved excerpt'],
    [n(b.journal), 'day of journal', 'days of journal'], [n(b.workbench), 'homily outline'],
    [Object.values(b.read || {}).reduce((t, l) => t + l.length, 0), 'chapter read', 'chapters read'],
    [Object.values(b.progress || {}).reduce((t, o) => t + Object.values(o || {}).filter((x) => x?.done?.length).length, 0), 'study path or journey under way', 'study paths and journeys under way'],
  ].filter(([c]) => c).map(([c, one, many]) => `${c} ${c === 1 ? one : many || `${one}s`}`);
}

export function restore(b, { settings = false } = {}) {
  if (!b || typeof b !== 'object') throw new Error('not a backup');
  const isOld = !b.app && (b.excerpts || b.notes || b.highlights || b.passages);
  if (!isOld && b.app !== 'glossa') throw new Error('not a backup');
  mergeStudy(isOld ? b : b.study || {});
  if (isOld) return;
  // the journal: the same day written on two devices keeps both
  const obj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  for (const [date, text] of Object.entries(obj(b.journal) ? b.journal : {})) {
    if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const k = `cc.daily.note.${date}`;
    const mine = store(k) || '';
    if (!mine || text.includes(mine)) store(k, text);
    else if (!mine.includes(text)) store(k, `${mine}\n\n${text}`);
  }
  // homily outlines: the newer, or the fuller
  for (const [key, wb] of Object.entries(obj(b.workbench) ? b.workbench : {})) {
    if (!obj(wb)) continue;
    const k = `cc.wb.${key}`;
    const mine = json(store(k), null);
    const newer = !mine || (wb.updated || 0) > (mine.updated || 0) || (!wb.updated && !mine.updated && (wb.blocks?.length || 0) > (mine.blocks?.length || 0));
    if (newer) store(k, JSON.stringify(cleanOutline(wb)));
  }
  // chapters read: all of them
  const read = json(store('cc.read'), {});
  for (const [book, list] of Object.entries(obj(b.read) ? b.read : {})) if (Array.isArray(list)) read[book] = [...new Set([...(Array.isArray(read[book]) ? read[book] : []), ...list.filter(Number.isInteger)])].sort((x, y) => x - y);
  store('cc.read', JSON.stringify(read));
  if (typeof b.last === 'string' && !store('cc.last')) store('cc.last', b.last);
  // study paths and journeys: the steps done on either device
  // (older backups kept them among the settings)
  for (const k of PROGRESS) {
    let theirs = b.progress?.[k] || json(b.settings?.[k], null) || {};
    if (!obj(theirs)) theirs = {};
    let mine = json(store(k), {});
    if (!obj(mine)) mine = {};
    for (const [id, x] of Object.entries(theirs)) {
      if (!obj(x) || !Array.isArray(x.done)) continue;
      const m = mine[id] || { done: [] };
      mine[id] = { ...m, done: [...new Set([...(Array.isArray(m.done) ? m.done : []), ...x.done.filter(Number.isInteger)])].sort((a, c) => a - c), at: Math.max(m.at || 0, x.at || 0) };
    }
    store(k, JSON.stringify(mine));
  }
  if (settings) {
    for (const [k, v] of Object.entries(obj(b.settings) ? b.settings : {})) {
      if (!SETTINGS.includes(k) || typeof v !== 'string' || v.length > 5000) continue;
      if (k === 'cc.form' && !/^(of|ef)$/.test(v)) continue;
      if (/^(cc\.prefs|cc\.daily|cc\.brief\.prefs)$/.test(k) && !obj(json(v, null))) continue;
      store(k, v);
    }
    const t = store('cc.theme');
    if (t && t !== 'auto') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
    apply();
  }
}

export function download() {
  const blob = new Blob([JSON.stringify(collect(), null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `glossa-backup-${isoDate(new Date())}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** The backup controls: a button to save, a file to restore, and what the file holds before it is merged */
export function backupHtml() {
  const c = collect();
  const have = describe(c);
  return `<div class="backup">
    <p>${have.length ? `Here: ${have.join(', ')}.` : 'Nothing saved here yet.'} Kept only in this browser.</p>
    <div class="backup-btns"><button class="btn" data-backup>Save a backup</button><label class="btn">Restore from a backup<input type="file" accept="application/json,.json" data-restore hidden></label></div>
    <div data-restore-ask hidden></div>
  </div>`;
}
export function wireBackup(root, after) {
  root.querySelector('[data-backup]')?.addEventListener('click', download);
  const input = root.querySelector('[data-restore]');
  const ask = root.querySelector('[data-restore-ask]');
  if (!input) return;
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    let b;
    try { b = JSON.parse(await file.text()); describe(b); } catch { b = null; }
    if (!b || (b.app !== 'glossa' && !(b.excerpts || b.notes || b.highlights))) {
      ask.hidden = false; ask.innerHTML = '<p class="error">That file is not a Glossa backup.</p>'; input.value = ''; return;
    }
    const what = describe(b);
    ask.hidden = false;
    ask.innerHTML = `<p><strong>${esc(file.name)}</strong>${b.exported ? `, saved ${new Date(b.exported).toLocaleDateString()}` : ''}: ${what.length ? what.join(', ') : 'nothing to restore'}.</p>
      <p class="muted small">It is added to what is here; nothing here is deleted. Where the same note was changed in both places, the newer one is kept; journal entries for the same day are both kept.</p>
      ${b.settings && Object.keys(b.settings).length ? '<label class="small"><input type="checkbox" data-restore-settings> Also use its settings (mode, theme, text size…)</label>' : ''}
      <div class="backup-btns"><button class="btn primary" data-restore-go>Restore</button><button class="btn" data-restore-no>Cancel</button></div>`;
    ask.querySelector('[data-restore-no]').onclick = () => { ask.hidden = true; input.value = ''; };
    ask.querySelector('[data-restore-go]').onclick = () => {
      try {
        restore(b, { settings: !!ask.querySelector('[data-restore-settings]')?.checked });
        input.value = '';
        after?.(`Restored: ${what.join(', ')}.`);
      } catch { ask.innerHTML = '<p class="error">That file could not be restored.</p>'; }
    };
  });
}
