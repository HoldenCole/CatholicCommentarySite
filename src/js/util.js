export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Plain text with blank-line paragraphs -> <p> HTML (escaped). */
export function paragraphs(text) {
  return String(text || '')
    .split(/\n\s*\n|\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${esc(p)}</p>`)
    .join('');
}

export function store(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch { /* storage unavailable */ }
  return value;
}

/** The calendar asked for: only "of" (current) or "ef" (1962); anything else falls back */
export function formOf(params) {
  const f = params.get('form') || store('cc.form');
  return f === 'ef' ? 'ef' : 'of';
}

export function isoDate(d) {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
}

export function addDays(iso, n) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}

export function longDate(iso) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// an outline as stored (or restored from a backup file): only the known block types, text always a string
const TYPES = ['head', 'note', 'quote', 'reading'];
const str = (x) => (typeof x === 'string' ? x : x == null ? '' : String(x));
export function cleanOutline(d) {
  if (!d || typeof d !== 'object') return { title: '', blocks: [] };
  const blocks = (Array.isArray(d.blocks) ? d.blocks : []).filter((b) => b && TYPES.includes(b.type))
    .map((b) => ({ type: b.type, text: str(b.text), who: str(b.who), ref: str(b.ref), ...(b.cite && typeof b.cite === 'object' ? { cite: b.cite } : {}) }));
  return { ...d, title: str(d.title), blocks };
}

/** A real calendar date "YYYY-MM-DD" (Date.parse accepts "2026-02-30") */
export function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/** The three pages for preparing a Sunday, each a link to the others for the same day and form */
export function prepNav(current, form, date) {
  const q = `form=${encodeURIComponent(form)}&date=${encodeURIComponent(date)}`;
  const pages = [['sunday', 'Sunday preparation'], ['workbench', 'Homily workbench'], ['brief', 'Print a brief']];
  return `<nav class="prep-nav no-print" aria-label="Preparing for Sunday"><a href="#/today">Today</a> › ${pages.map(([id, name]) => (id === current ? `<span aria-current="page">${name}</span>` : `<a href="#/${id}?${q}">${name}</a>`)).join(' · ')}</nav>`;
}
