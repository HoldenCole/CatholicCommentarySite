// The daily email service (a Cloudflare Worker, with a D1 database and a schedule every 15 minutes).
//
//   POST /subscribe     { email, tz, days, time, form, sections, brief, subject }  → sends a confirmation link
//   POST /confirm       { token }                       → confirms; returns the reader's choices
//   GET  /prefs?token=                                   → the reader's choices
//   POST /prefs         { token, tz, days, time, … }     → saves them
//   POST /unsubscribe   { token }  (or ?token= with the one-click body mail apps send) → deletes the reader
//   GET  /unsubscribe?token=                             → to the site's page, which asks first
//   POST /link          { email }                        → emails a link to change settings, if subscribed
//   GET  /health
// Every answer that could tell a stranger whether an address is signed up says the same thing either way.
//
// Settings (wrangler.toml [vars], and the secret RESEND_API_KEY): SITE_URL, API_URL (this worker's own address, for
// the one-click unsubscribe), MAIL_FROM, ALLOWED_ORIGINS (comma-separated), REPLY_TO (optional).
import { renderEmail } from '../../src/lib/email-render.js';
import { cleanEmail, cleanPrefs, publicPrefs, due, newToken, validToken } from './core.js';
import { sendOne, sendBatch } from './mail.js';

const site = (env) => (env.SITE_URL || 'https://glossascripture.com').replace(/\/+$/, '');
const nowIso = () => new Date().toISOString();

// ---------------------------------------------------------------- HTTP

function cors(req, env) {
  const origin = req.headers.get('origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || site(env)).split(',').map((s) => s.trim()).filter(Boolean);
  return allowed.includes(origin) ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'origin' } : { vary: 'origin' };
}
const json = (req, env, body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...cors(req, env) } });
const fail = (req, env, error, status = 400) => json(req, env, { ok: false, error }, status);

async function readJson(req) {
  const text = await req.text();
  if (text.length > 8000) return null;
  try { const v = JSON.parse(text); return v && typeof v === 'object' ? v : null; } catch { return null; }
}

async function sha(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}
/** Counts a request under a key; true when there have been more than `max` in the last `secs` */
async function tooMany(env, key, max, secs) {
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM hits WHERE key = ? AND at > ?').bind(key, now - secs).first();
  if ((row?.n || 0) >= max) return true;
  await env.DB.prepare('INSERT INTO hits (key, at) VALUES (?, ?)').bind(key, now).run();
  return false;
}
const ipKey = async (req) => `ip:${await sha(req.headers.get('cf-connecting-ip') || 'local')}`;

const byToken = (env, token) => env.DB.prepare('SELECT * FROM subscribers WHERE token = ?').bind(token).first();

// ---------------------------------------------------------------- the short emails: confirm, settings link

function noteEmail(env, { subject, lines, button, href }) {
  const font = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:24px 12px;background:#f6f7f9;font-family:${font};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background:#fff;border:1px solid #e5e7eb;border-radius:6px;"><tr><td style="padding:28px;">
${lines.map((l) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.55;color:#1f2328;">${esc(l)}</p>`).join('')}
<p style="margin:20px 0;"><a href="${esc(href)}" style="display:inline-block;padding:11px 18px;background:#2f5d9f;color:#fff;text-decoration:none;border-radius:5px;font-size:15px;">${esc(button)}</a></p>
<p style="margin:0;font-size:13px;line-height:1.5;color:#8c959f;">Or open this link: ${esc(href)}</p>
</td></tr></table></td></tr></table></body></html>`;
  const text = `${lines.join('\n\n')}\n\n${button}: ${href}\n`;
  return { subject, html, text };
}
const confirmEmail = (env, token) => noteEmail(env, {
  subject: 'Confirm your daily reading email',
  lines: ['Please confirm that you would like a daily reading email from Glossa.', 'If you did not ask for this, ignore this message and nothing will be sent.'],
  button: 'Confirm', href: `${site(env)}/#/email?confirm=${token}`,
});
const manageEmail = (env, token) => noteEmail(env, {
  subject: 'Your daily reading email settings',
  lines: ['Here is the link to change the days, time or contents of your daily reading email, or to unsubscribe.', 'If you did not ask for this, you can ignore this message.'],
  button: 'Change settings', href: `${site(env)}/#/email?manage=${token}`,
});

// ---------------------------------------------------------------- routes

async function subscribe(req, env) {
  const b = await readJson(req);
  if (!b) return fail(req, env, 'Something went wrong. Please try again.');
  const email = cleanEmail(b.email);
  if (!email) return fail(req, env, 'Enter a valid email address.');
  const { prefs, error } = cleanPrefs(b);
  if (error) return fail(req, env, error);
  if (await tooMany(env, await ipKey(req), 8, 3600) || await tooMany(env, `sub:${await sha(email)}`, 3, 3600)) return fail(req, env, 'Too many requests. Please try again in an hour.', 429);
  const row = await env.DB.prepare('SELECT * FROM subscribers WHERE email = ?').bind(email).first();
  if (row?.confirmed) {
    // already signed up: their settings are not changed by a stranger; they are sent their own link
    await sendOne(env, { to: email, ...manageEmail(env, row.token) });
    return json(req, env, { ok: true });
  }
  const p = prefs;
  if (row) {
    await env.DB.prepare('UPDATE subscribers SET tz=?, days=?, send_min=?, form=?, sections=?, brief=?, subject=?, confirm_sent_at=? WHERE id=?')
      .bind(p.tz, p.days, p.send_min, p.form, p.sections, p.brief, p.subject, nowIso(), row.id).run();
    await sendOne(env, { to: email, ...confirmEmail(env, row.token) });
  } else {
    const token = newToken();
    await env.DB.prepare('INSERT INTO subscribers (email, token, confirmed, tz, days, send_min, form, sections, brief, subject, created_at, confirm_sent_at) VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(email, token, p.tz, p.days, p.send_min, p.form, p.sections, p.brief, p.subject, nowIso(), nowIso()).run();
    await sendOne(env, { to: email, ...confirmEmail(env, token) });
  }
  return json(req, env, { ok: true });
}

async function confirm(req, env) {
  const b = await readJson(req);
  if (!validToken(b?.token)) return fail(req, env, 'This link is not valid.', 404);
  const row = await byToken(env, b.token);
  if (!row) return fail(req, env, 'This link is no longer valid. You may have unsubscribed; you can sign up again.', 404);
  if (!row.confirmed) await env.DB.prepare('UPDATE subscribers SET confirmed = 1 WHERE id = ?').bind(row.id).run();
  return json(req, env, { ok: true, prefs: publicPrefs({ ...row, confirmed: 1 }) });
}

async function getPrefs(req, env, url) {
  const token = url.searchParams.get('token');
  if (!validToken(token)) return fail(req, env, 'This link is not valid.', 404);
  const row = await byToken(env, token);
  if (!row) return fail(req, env, 'This link is no longer valid. You may have unsubscribed; you can sign up again.', 404);
  return json(req, env, { ok: true, prefs: publicPrefs(row) });
}

async function setPrefs(req, env) {
  const b = await readJson(req);
  if (!validToken(b?.token)) return fail(req, env, 'This link is not valid.', 404);
  const row = await byToken(env, b.token);
  if (!row) return fail(req, env, 'This link is no longer valid.', 404);
  const { prefs: p, error } = cleanPrefs(b);
  if (error) return fail(req, env, error);
  // a reader who moves the time later on the day of an email already sent is not sent a second one that day
  await env.DB.prepare('UPDATE subscribers SET tz=?, days=?, send_min=?, form=?, sections=?, brief=?, subject=? WHERE id=?')
    .bind(p.tz, p.days, p.send_min, p.form, p.sections, p.brief, p.subject, row.id).run();
  return json(req, env, { ok: true, prefs: publicPrefs({ ...row, ...p }) });
}

async function unsubscribe(req, env, url) {
  // mail apps' one-click unsubscribe posts "List-Unsubscribe=One-Click" to the address in the header
  let token = url.searchParams.get('token');
  if (!token && (req.headers.get('content-type') || '').includes('json')) token = (await readJson(req))?.token;
  if (!validToken(token)) return fail(req, env, 'This link is not valid.', 404);
  await env.DB.prepare('DELETE FROM subscribers WHERE token = ?').bind(token).run();
  return json(req, env, { ok: true });
}

async function sendLink(req, env) {
  const b = await readJson(req);
  const email = cleanEmail(b?.email);
  if (!email) return fail(req, env, 'Enter a valid email address.');
  if (await tooMany(env, await ipKey(req), 8, 3600) || await tooMany(env, `link:${await sha(email)}`, 3, 3600)) return fail(req, env, 'Too many requests. Please try again in an hour.', 429);
  const row = await env.DB.prepare('SELECT * FROM subscribers WHERE email = ?').bind(email).first();
  if (row) await sendOne(env, { to: email, ...(row.confirmed ? manageEmail(env, row.token) : confirmEmail(env, row.token)) });
  return json(req, env, { ok: true });
}

export async function handle(req, env) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api/, '').replace(/\/+$/, '') || '/';
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req, env) });
  try {
    if (req.method === 'GET' && path === '/health') return json(req, env, { ok: true });
    if (req.method === 'POST' && path === '/subscribe') return await subscribe(req, env);
    if (req.method === 'POST' && path === '/confirm') return await confirm(req, env);
    if (req.method === 'GET' && path === '/prefs') return await getPrefs(req, env, url);
    if (req.method === 'POST' && path === '/prefs') return await setPrefs(req, env);
    if (req.method === 'POST' && path === '/unsubscribe') return await unsubscribe(req, env, url);
    if (req.method === 'GET' && path === '/unsubscribe') {
      const t = url.searchParams.get('token');
      return Response.redirect(`${site(env)}/#/email${validToken(t) ? `?unsubscribe=${t}` : ''}`, 302);
    }
    if (req.method === 'POST' && path === '/link') return await sendLink(req, env);
    return fail(req, env, 'Not found', 404);
  } catch (e) {
    console.error('request failed', path, e?.stack || e);
    return fail(req, env, 'Something went wrong. Please try again.', 500);
  }
}

// ---------------------------------------------------------------- the schedule

/** Sends every email due at `at`. Returns { due, sent, missing, failed } for the log and the tests. */
export async function sendDue(env, at = new Date()) {
  const { results: rows = [] } = await env.DB.prepare('SELECT * FROM subscribers WHERE confirmed = 1').all();
  const todo = rows.map((r) => ({ r, date: due(r, at) })).filter((x) => x.date);
  const days = new Map();
  const dayFor = async (form, date) => {
    const k = `${form}/${date}`;
    if (!days.has(k)) {
      days.set(k, fetch(`${site(env)}/data/email/${k}.json`, { cf: { cacheTtl: 300 } }).then((r) => (r.ok ? r.json() : null)).catch(() => null));
    }
    return days.get(k);
  };
  const api = (env.API_URL || '').replace(/\/+$/, '');
  const ready = [];
  let missing = 0;
  for (const { r, date } of todo) {
    const day = await dayFor(r.form, date);
    // no content for that day yet (the site not rebuilt): tried again at the next run, within the late limit
    if (!day) { missing++; continue; }
    const manageUrl = `${site(env)}/#/email?manage=${r.token}`;
    const unsubscribeUrl = `${site(env)}/#/email?unsubscribe=${r.token}`;
    const m = renderEmail(day, { sections: r.sections.split(','), brief: !!r.brief, subject: r.subject, siteUrl: site(env), manageUrl, unsubscribeUrl });
    const oneClick = api ? `${api}/unsubscribe?token=${r.token}` : unsubscribeUrl;
    ready.push({ id: r.id, date, msg: { to: r.email, subject: m.subject, html: m.html, text: m.text, headers: { 'List-Unsubscribe': `<${oneClick}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } } });
  }
  let sent = 0, failed = 0;
  for (let i = 0; i < ready.length; i += 100) {
    const chunk = ready.slice(i, i + 100);
    const res = await sendBatch(env, chunk.map((x) => x.msg));
    if (res.ok) {
      sent += chunk.length;
      await env.DB.batch(chunk.map((x) => env.DB.prepare('UPDATE subscribers SET last_sent = ?, fails = 0 WHERE id = ?').bind(x.date, x.id)));
      continue;
    }
    console.error('batch send failed', res.status, res.error);
    // one refused address can fail a whole batch: unless the service is down or busy, send each alone
    const each = res.status >= 400 && res.status < 500 && res.status !== 429;
    for (const x of chunk) {
      const r1 = each ? await sendOne(env, x.msg) : res;
      if (r1.ok) { sent++; await env.DB.prepare('UPDATE subscribers SET last_sent = ?, fails = 0 WHERE id = ?').bind(x.date, x.id).run(); continue; }
      failed++;
      await env.DB.prepare('UPDATE subscribers SET fails = fails + 1 WHERE id = ?').bind(x.id).run();
    }
  }
  return { due: todo.length, sent, missing, failed };
}

async function tidy(env) {
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
  await env.DB.prepare('DELETE FROM subscribers WHERE confirmed = 0 AND created_at < ?').bind(weekAgo).run();
  await env.DB.prepare('DELETE FROM hits WHERE at < ?').bind(Math.floor(Date.now() / 1000) - 86400).run();
}

export default {
  fetch: (req, env) => handle(req, env),
  async scheduled(event, env, ctx) {
    const at = new Date(event.scheduledTime || Date.now());
    const r = await sendDue(env, at);
    if (r.due) console.log(`daily email ${at.toISOString()}: ${r.sent} sent, ${r.missing} waiting for content, ${r.failed} failed`);
    if (at.getUTCMinutes() < 15 && at.getUTCHours() === 3) ctx.waitUntil(tidy(env));
  },
};
