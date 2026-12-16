// The owner's own daily email, with everything: the current calendar's Gospel and readings, the Fathers on the
// Gospel, the saint in full (every passage in their own words) with the Martyrology, the Imitation, and Dom
// Guéranger's whole chapter for the day (from the 1962 calendar, which his book follows).
// Usage: node scripts/personal-email.mjs [YYYY-MM-DD] <out-prefix>  → <out>.html, <out>.txt, <out>.json ({subject, html, text})
// The day's content comes from dist/ if built, else from the live site; the saint and Guéranger from data/.
// (Sending is done by whoever runs it, e.g. a scheduled session with the Gmail connector.)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderEmail } from '../src/lib/email-render.js';
process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const args = process.argv.slice(2);
const date = /^\d{4}-\d\d-\d\d$/.test(args[0] || '') ? args.shift() : new Date().toLocaleDateString('en-CA', { timeZone: process.env.TZ_EMAIL || 'America/Chicago' });
const out = args[0] || `email-${date}`;
async function dayJSON(form) {
  const local = `dist/data/email/${form}/${date}.json`;
  if (fs.existsSync(local)) return JSON.parse(fs.readFileSync(local, 'utf8'));
  const res = await fetch(`https://glossascripture.com/data/email/${form}/${date}.json`);
  if (!res.ok) throw new Error(`no email content for ${form} ${date} (${res.status})`);
  return res.json();
}
const of = await dayJSON('of');
const ef = await dayJSON('ef').catch(() => ({ sections: {} }));
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const site = 'https://glossascripture.com';

// the saint: the full profile and every quotation in their own words
const sections = { ...of.sections };
const ids = fs.readdirSync('data/saints/s');
const saintName = (of.sections.saint?.text || '').split('\n').find(Boolean);
const saintFile = ids.find((f) => JSON.parse(fs.readFileSync(`data/saints/s/${f}`)).name === saintName);
if (saintFile) {
  const s = JSON.parse(fs.readFileSync(`data/saints/s/${saintFile}`));
  const life = [s.born && s.died ? `${s.born}–${s.died}` : '', s.region].filter(Boolean).join(' · ');
  const html = `<h3>${esc(s.name)}</h3>${life ? `<p><em>${esc(life)}</em></p>` : ''}<p>${esc(s.bio)}</p>`
    + (s.quotes || []).map((q) => `<blockquote>${esc(q.t)}<cite>${esc([q.w, q.l].filter(Boolean).join(', '))}${q.tr ? ` (tr. ${esc(q.tr)}${q.y ? `, ${esc(q.y)}` : ''})` : ''}</cite></blockquote>`).join('');
  const text = `${s.name}\n${life}\n\n${s.bio}\n\n` + (s.quotes || []).map((q) => `“${q.t}”\n— ${[q.w, q.l].filter(Boolean).join(', ')}`).join('\n\n');
  sections.saint = { title: 'The saint of the day', sub: s.quotes?.length ? `${s.quotes.length} passages in their own words` : '', html, short: html, text, shortText: text, link: s.author ? { href: `${site}/#/author/${s.author}`, label: `All of ${s.name}’s writings on Scripture` } : null };
}
// Guéranger: the whole chapter for the day
const G = JSON.parse(fs.readFileSync('data/gueranger/chapters.json')).chapters;
const gTitle = (ef.sections.gueranger?.text || '').split('\n').find(Boolean);
const ch = G.find((c) => c.title === gTitle);
if (ch) {
  // (headings in the book are stored as "## IN EMBER WEEK": shown as headings, in title case)
  const SMALL = /^(a|an|and|at|by|for|from|in|of|on|or|the|to|with)$/;
  const tc = (t) => t.toLowerCase().replace(/[a-zà-ÿ]+/g, (w, i) => (i && SMALL.test(w) ? w : w[0].toUpperCase() + w.slice(1)));
  const html = `<h3>${esc(ch.title)}</h3>` + ch.paras.map((p) => (p.startsWith('## ') ? `<h3>${esc(tc(p.slice(3)))}</h3>` : `<p>${esc(p)}</p>`)).join('');
  sections.gueranger = { title: 'Dom Guéranger, The Liturgical Year', sub: `Vol. ${ch.vol}: ${ch.volTitle}`, html, short: html, text: `${ch.title}\n\n${ch.paras.map((p) => (p.startsWith('## ') ? tc(p.slice(3)) : p)).join('\n\n')}`, shortText: '', link: { href: `${site}/#/gueranger/${ch.id}`, label: 'Read it on the site' } };
}
const day = { ...of, sections };
const r = renderEmail(day, { sections: ['gospel', 'readings', 'father', 'more', 'saint', 'martyrology', 'imitation', 'gueranger'], subject: 'Daily reading', siteUrl: site });
fs.writeFileSync(`${out}.html`, r.html);
fs.writeFileSync(`${out}.txt`, r.text);
fs.writeFileSync(`${out}.json`, JSON.stringify({ subject: r.subject, html: r.html, text: r.text }));
console.log(r.subject, '|', saintFile, '|', ch?.id, ch?.title, '|', r.html.length, 'bytes');
