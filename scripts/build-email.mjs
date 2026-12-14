// The daily email's content: each section of "My daily reading", for each day from yesterday to DAYS ahead and both
// forms, cleaned for email and written to dist/data/email/<form>/<date>.json (see src/lib/email-render.js).
//
// It renders the site's own page in a headless browser, so the email always carries what My daily reading shows
// (the same Father chosen for the Gospel, the same chapter of the Imitation…), with no second copy of that logic.
// Run after build-site.mjs. The site is rebuilt at least monthly (refresh-liturgy), so DAYS covers the gaps.
//
//   node scripts/build-email.mjs [--days 100] [--from 2026-12-14]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { SECTION_IDS } from '../src/lib/email-render.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(DIST, 'data', 'email');
const SITE = 'https://glossascripture.com';
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const DAYS = +arg('days', 100);
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = new Date(`${s}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const from = arg('from', addDays(iso(new Date()), -1));

if (!fs.existsSync(path.join(DIST, 'index.html'))) throw new Error('dist/ is not built: run build-site.mjs first');
const range = JSON.parse(fs.readFileSync(path.join(DIST, 'data', 'liturgy', 'range.json'), 'utf8'));

// a small static server for dist/
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = path.join(DIST, url);
  if (!file.startsWith(DIST)) { res.writeHead(403).end(); return; }
  if (url.endsWith('/')) file = path.join(file, 'index.html');
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(body);
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const jobs = [];
for (let i = 0; i <= DAYS; i++) {
  const date = addDays(from, i);
  for (const form of ['of', 'ef']) if (range[form] && date >= range[form].min && date <= range[form].max) jobs.push({ date, form });
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ serviceWorkers: 'block' });
// every section on, in the email's order; no first-visit tour
await ctx.addInitScript((ids) => {
  try { localStorage.setItem('cc.toured', '1'); localStorage.setItem('cc.daily', JSON.stringify({ on: ids, order: ids })); } catch { /* none */ }
}, SECTION_IDS);

// Turns one rendered section into plain email html (runs in the page)
function extract(site) {
  const body = document.querySelector('#d-body');
  if (!body || body.querySelector('.error')) return null;
  const ALLOWED = new Set(['P', 'H3', 'BLOCKQUOTE', 'CITE', 'A', 'SUP', 'EM', 'STRONG', 'B', 'I', 'BR', 'UL', 'OL', 'LI']);
  const abs = (href) => {
    if (!href) return null;
    if (href.startsWith('#')) return `${site}/${href}`;
    return /^https?:\/\//.test(href) ? href : null;
  };
  // plain text: a block per paragraph, verse numbers in brackets
  const textOf = (el) => {
    const c = el.cloneNode(true);
    c.querySelectorAll('sup').forEach((x) => x.replaceWith(`[${x.textContent.trim()}] `));
    c.querySelectorAll('cite').forEach((x) => x.replaceWith(`\n— ${x.textContent.trim()}`));
    return [...c.querySelectorAll(':scope > *')].map((b) => b.textContent.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim()).filter(Boolean).join('\n\n');
  };
  function clean(sec) {
    const s = sec.cloneNode(true);
    const h2 = s.querySelector('h2');
    const subEl = h2?.querySelector('.muted');
    const sub = subEl ? subEl.textContent.trim() : '';
    subEl?.remove();
    const title = (h2?.textContent || '').replace(/\s+/g, ' ').trim();
    h2?.remove();
    // the section's own link (to the chapter, the teaching, the mystery…), shown under it
    const footA = [...s.querySelectorAll('.d-foot a[href]')].pop();
    const link = footA && abs(footA.getAttribute('href')) ? { href: abs(footA.getAttribute('href')), label: footA.textContent.replace(/\s+/g, ' ').trim() } : null;
    s.querySelectorAll('.d-foot, button, textarea, input, select, script, style, [hidden]').forEach((x) => x.remove());
    // the source under a quotation reads as a caption
    s.querySelectorAll('.d-cite').forEach((x) => { const p = document.createElement('p'); const c = document.createElement('cite'); c.textContent = x.textContent.replace(/\s+/g, ' ').trim(); p.append(c); x.replaceWith(p); });
    // a sub-heading's reference after a dot ("First Reading · Numbers 24:2-7")
    s.querySelectorAll('h3 .muted').forEach((x) => x.replaceWith(` · ${x.textContent.trim()}`));
    // verse numbers as small figures; a psalm's heading as a line of its own
    s.querySelectorAll('.vn').forEach((x) => { const sup = document.createElement('sup'); sup.textContent = x.textContent; x.replaceWith(sup); });
    s.querySelectorAll('.ps-head').forEach((x) => { const p = document.createElement('p'); const em = document.createElement('em'); em.textContent = x.textContent.replace(/\s+/g, ' ').trim(); p.append(em); x.replaceWith(p); });
    // every other element becomes a plain tag, or gives way to its contents
    const walk = (el) => {
      for (const c of [...el.children]) {
        walk(c);
        if (c.tagName === 'DIV' || c.tagName === 'SECTION') {
          // a block of text with no blocks inside becomes a paragraph
          if (![...c.children].some((k) => /^(P|H3|BLOCKQUOTE|UL|OL|DIV)$/.test(k.tagName))) { const p = document.createElement('p'); p.append(...c.childNodes); c.replaceWith(p); } else c.replaceWith(...c.childNodes);
          continue;
        }
        if (!ALLOWED.has(c.tagName)) { c.replaceWith(...c.childNodes); continue; }
        for (const a of [...c.attributes]) if (!(c.tagName === 'A' && a.name === 'href')) c.removeAttribute(a.name);
        if (c.tagName === 'A') { const h = abs(c.getAttribute('href')); if (h) c.setAttribute('href', h); else c.replaceWith(...c.childNodes); }
      }
    };
    walk(s);
    // stray text at the top level goes into a paragraph
    for (const n of [...s.childNodes]) if (n.nodeType === 3 && n.textContent.trim()) { const p = document.createElement('p'); n.replaceWith(p); p.append(n); } else if (n.nodeType === 3) n.remove();
    s.querySelectorAll('p').forEach((p) => { if (!p.textContent.trim() && !p.querySelector('br')) p.remove(); });
    const html = s.innerHTML.replace(/\s+/g, ' ').replace(/> </g, '><').trim();
    // the opening, for "short" emails: whole blocks up to about 450 letters, the last one cut at a word
    const short = document.createElement('div');
    let n = 0;
    for (const b of [...s.children]) {
      if (n >= 450) break;
      const c = b.cloneNode(true);
      const len = c.textContent.length;
      if (n + len > 650 && c.tagName === 'P') {
        // cut inside the paragraph at a word, keeping its verse numbers and links: the text nodes after the cut go
        let left = 650 - n;
        const tw = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
        const texts = [];
        while (tw.nextNode()) texts.push(tw.currentNode);
        let cut = false;
        for (const t of texts) {
          if (cut) { t.remove(); continue; }
          if (t.textContent.length > left) { t.textContent = `${t.textContent.slice(0, left).replace(/\s+\S*$/, '')}…`; cut = true; } else left -= t.textContent.length;
        }
        c.querySelectorAll('sup, a, em, strong').forEach((x) => { if (!x.textContent.trim()) x.remove(); });
      }
      short.append(c);
      n += Math.min(len, 650);
    }
    return { title, sub, html, short: short.innerHTML.replace(/\s+/g, ' ').replace(/> </g, '><').trim(), text: textOf(s), shortText: textOf(short), link };
  }
  const title = body.querySelector('.d-day')?.textContent.replace(/\s+/g, ' ').trim() || '';
  const sections = {};
  for (const sec of body.querySelectorAll('section[data-sec]')) {
    const c = clean(sec);
    if (c.html) sections[sec.dataset.sec] = c;
  }
  return { title, sections };
}

let done = 0, written = 0;
const failed = [];
async function worker() {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('page error:', e.message));
  while (jobs.length) {
    const { date, form } = jobs.shift();
    try {
      await page.goto(`${base}#/daily?date=${date}&form=${form}`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => {
        const b = document.querySelector('#d-body');
        return b && !b.querySelector('.loading') && !b.querySelector('[data-slot]') && (b.querySelector('.d-day') || b.querySelector('.error'));
      }, null, { timeout: 60000 });
      const r = await page.evaluate(extract, SITE);
      if (r && Object.keys(r.sections).length) {
        fs.mkdirSync(path.join(OUT, form), { recursive: true });
        fs.writeFileSync(path.join(OUT, form, `${date}.json`), JSON.stringify({ date, form, ...r }));
        written++;
      } else failed.push(`${form} ${date}: nothing rendered`);
    } catch (e) {
      failed.push(`${form} ${date}: ${e.message.split('\n')[0]}`);
    }
    if (++done % 40 === 0) console.log(`  ${done} days rendered`);
  }
  await page.close();
}
const total = jobs.length;
await Promise.all(Array.from({ length: 4 }, worker));
await browser.close();
server.close();

// remove days that have passed, so the folder holds only what can still be sent
const keepFrom = from;
for (const form of ['of', 'ef']) {
  const dir = path.join(OUT, form);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) if (f.slice(0, 10) < keepFrom) fs.rmSync(path.join(dir, f));
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ from, to: addDays(from, DAYS), built: new Date().toISOString() }));
console.log(`email content: ${written} of ${total} days written (${from} to ${addDays(from, DAYS)})`);
if (failed.length) {
  console.error(`${failed.length} days failed:\n  ${failed.slice(0, 20).join('\n  ')}`);
  // a few days without content are tolerable (the email then says so); most failing means the page broke
  if (failed.length > total * 0.05) process.exit(1);
}
