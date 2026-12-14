// The daily email service end to end, without the network: sign up, confirm, change settings, the schedule in
// different time zones, sending, one-click unsubscribe, and the guards against misuse.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { handle, sendDue } from '../src/index.js';
import { cleanPrefs, due, localNow } from '../src/core.js';
import { memoryD1 } from './d1.mjs';

const SITE = 'https://glossascripture.com';
const DAY = (date, form = 'of') => ({
  date, form, title: 'Tuesday of the Third Week of Advent',
  sections: {
    gospel: { title: 'Today’s Gospel', sub: 'Matthew 21:28-32', html: '<p><sup>28</sup>But what think you?</p>', short: '<p><sup>28</sup>But what think you?</p>', text: '[28] But what think you?', shortText: '[28] But what think you?', link: null },
    father: { title: 'St. Jerome on the Gospel', sub: '', html: '<p>A long passage.</p><p><cite>Jerome</cite></p>', short: '<p>A long…</p>', text: 'A long passage.', shortText: 'A long…', link: null },
    saint: { title: 'The saint of the day', sub: '', html: '<h3>St. Lucy</h3><p>Virgin and martyr.</p>', short: '<h3>St. Lucy</h3><p>Virgin and martyr.</p>', text: 'St. Lucy', shortText: 'St. Lucy', link: null },
  },
});

let env, realFetch, served;
beforeEach(() => {
  env = { DB: memoryD1(), MAIL_MODE: 'log', OUTBOX: [], SITE_URL: SITE, API_URL: 'https://glossa-email.example.workers.dev', MAIL_FROM: 'Glossa <daily@glossascripture.com>', ALLOWED_ORIGINS: SITE };
  served = [];
  realFetch = globalThis.fetch;
  // the site's day files, from a fixture
  globalThis.fetch = async (url) => {
    const m = String(url).match(/\/data\/email\/(of|ef)\/(\d{4}-\d{2}-\d{2})\.json$/);
    served.push(String(url));
    if (m && !env.noContent) return new Response(JSON.stringify(DAY(m[2], m[1])), { status: 200 });
    return new Response('not found', { status: 404 });
  };
});
afterEach(() => { globalThis.fetch = realFetch; });

const call = (method, path, body, headers = {}) => handle(new Request(`https://w.example${path}`, {
  method, headers: { origin: SITE, 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.9', ...headers }, body: body ? JSON.stringify(body) : undefined,
}), env).then(async (r) => ({ status: r.status, headers: r.headers, body: r.headers.get('content-type')?.includes('json') ? await r.json() : await r.text() }));
const PREFS = { tz: 'America/New_York', days: [1, 2, 3, 4, 5], time: '06:30', form: 'of', sections: ['gospel', 'father', 'saint'], brief: false, subject: 'Morning notes' };
const tokenFrom = (m) => (m.text.match(/(?:confirm|manage)=([A-Za-z0-9_-]+)/) || [])[1];

async function signUp(email = 'Reader@Example.com', prefs = PREFS) {
  const r = await call('POST', '/subscribe', { email, ...prefs });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const m = env.OUTBOX.at(-1);
  return { r, m, token: tokenFrom(m) };
}

test('choices are checked: days, time on the quarter hour, a real time zone, known sections', () => {
  assert.ok(cleanPrefs(PREFS).prefs);
  assert.equal(cleanPrefs({ ...PREFS, days: [] }).error, 'Choose at least one day.');
  assert.equal(cleanPrefs({ ...PREFS, time: '06:31' }).error, 'Choose a time.');
  assert.equal(cleanPrefs({ ...PREFS, time: '24:00' }).error, 'Choose a time.');
  assert.equal(cleanPrefs({ ...PREFS, tz: 'Mars/Olympus' }).error, 'Choose a time zone.');
  assert.equal(cleanPrefs({ ...PREFS, sections: ['nope'] }).error, 'Choose at least one thing to include.');
  assert.equal(cleanPrefs({ ...PREFS, subject: '<b>Hi</b>\nthere' }).prefs.subject, 'bHi/b there');
  assert.equal(cleanPrefs({ ...PREFS, days: [5, 1, 1, 9] }).prefs.days, '15');
});

test('sign-up sends a confirmation link and nothing else until it is used', async () => {
  const { m, token } = await signUp();
  assert.equal(m.to, 'reader@example.com');
  assert.match(m.subject, /Confirm/);
  assert.ok(token && token.length >= 40);
  // not confirmed: nothing due, even at the right time
  const r = await sendDue(env, new Date('2026-12-15T11:30:00Z'));
  assert.equal(r.due, 0);
  const c = await call('POST', '/confirm', { token });
  assert.equal(c.body.ok, true);
  assert.equal(c.body.prefs.confirmed, true);
  assert.match(c.body.prefs.email, /^re•+@example\.com$/);
  assert.equal(c.body.prefs.time, '06:30');
});

test('the email goes out at the reader’s own time, once a day, only on the days chosen', async () => {
  const { token } = await signUp();
  await call('POST', '/confirm', { token });
  env.OUTBOX.length = 0;
  // 6:15 in New York (11:15 UTC on a Tuesday in December): not yet
  assert.equal((await sendDue(env, new Date('2026-12-15T11:15:00Z'))).sent, 0);
  // 6:30: due
  const r = await sendDue(env, new Date('2026-12-15T11:30:00Z'));
  assert.deepEqual([r.due, r.sent], [1, 1]);
  const m = env.OUTBOX.at(-1);
  assert.equal(m.subject, 'Morning notes · Tue, Dec 15');
  assert.match(m.html, /But what think you\?/);
  assert.match(m.html, /St\. Jerome on the Gospel/);
  assert.match(m.text, /Unsubscribe: https:\/\/glossascripture\.com\/#\/email\?unsubscribe=/);
  assert.equal(m.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  assert.match(m.headers['List-Unsubscribe'], /^<https:\/\/glossa-email\.example\.workers\.dev\/unsubscribe\?token=/);
  assert.ok(served.some((u) => u.endsWith('/data/email/of/2026-12-15.json')), 'the reader’s local date');
  // 6:45: already sent today
  assert.equal((await sendDue(env, new Date('2026-12-15T11:45:00Z'))).due, 0);
  // Saturday is not chosen
  assert.equal((await sendDue(env, new Date('2026-12-19T11:30:00Z'))).due, 0);
  // the next weekday: again
  assert.equal((await sendDue(env, new Date('2026-12-16T11:30:00Z'))).sent, 1);
});

test('local dates and summer time are the reader’s, not the server’s', () => {
  // 1:00 UTC on Dec 15 is still Dec 14 in Los Angeles
  assert.deepEqual(localNow(new Date('2026-12-15T01:00:00Z'), 'America/Los_Angeles'), { date: '2026-12-14', weekday: 1, minutes: 17 * 60 });
  const row = { confirmed: 1, tz: 'America/New_York', days: '0123456', send_min: 390, last_sent: null };
  // 6:30 in New York is 11:30 UTC in winter and 10:30 UTC in summer
  assert.equal(due(row, new Date('2026-12-15T11:30:00Z')), '2026-12-15');
  assert.equal(due(row, new Date('2026-07-15T10:30:00Z')), '2026-07-15');
  assert.equal(due(row, new Date('2026-07-15T11:30:00Z')), '2026-07-15', 'an hour late is still sent');
  assert.equal(due(row, new Date('2026-07-15T13:00:00Z')), null, 'too late: wait for tomorrow');
  // across the world
  assert.equal(due({ ...row, tz: 'Asia/Manila' }, new Date('2026-12-14T22:30:00Z')), '2026-12-15');
});

test('a day without content yet is tried again later, and sent when it appears', async () => {
  const { token } = await signUp();
  await call('POST', '/confirm', { token });
  env.noContent = true;
  const a = await sendDue(env, new Date('2026-12-15T11:30:00Z'));
  assert.deepEqual([a.due, a.sent, a.missing], [1, 0, 1]);
  env.noContent = false;
  assert.equal((await sendDue(env, new Date('2026-12-15T11:45:00Z'))).sent, 1);
});

test('settings can be read and changed with the link; short emails carry a link to read on', async () => {
  const { token } = await signUp();
  await call('POST', '/confirm', { token });
  const g = await call('GET', `/prefs?token=${token}`);
  assert.deepEqual(g.body.prefs.days, [1, 2, 3, 4, 5]);
  const s = await call('POST', '/prefs', { token, ...PREFS, tz: 'Europe/London', days: [6], time: '08:00', brief: true, sections: ['saint', 'father'], subject: '' });
  assert.equal(s.body.ok, true);
  assert.deepEqual(s.body.prefs.sections, ['saint', 'father']);
  env.OUTBOX.length = 0;
  // Saturday 8:00 in London
  assert.equal((await sendDue(env, new Date('2026-12-19T08:00:00Z'))).sent, 1);
  const m = env.OUTBOX.at(-1);
  assert.equal(m.subject, 'Daily reading · Sat, Dec 19', 'an empty subject becomes the default');
  assert.ok(m.html.indexOf('The saint of the day') < m.html.indexOf('St. Jerome'), 'in the reader’s order');
  assert.match(m.html, /Continue reading/);
  assert.doesNotMatch(m.html, /But what think you/, 'the Gospel was left out');
});

test('one-click unsubscribe from the mail app deletes the reader; the footer link goes to a page that asks first', async () => {
  const { token } = await signUp();
  await call('POST', '/confirm', { token });
  const g = await call('GET', `/unsubscribe?token=${token}`);
  assert.equal(g.status, 302);
  assert.equal(g.headers.get('location'), `${SITE}/#/email?unsubscribe=${token}`);
  assert.ok(env.DB.raw.prepare('SELECT * FROM subscribers').get(), 'a GET (link previews, scanners) deletes nothing');
  const r = await handle(new Request(`https://w.example/unsubscribe?token=${token}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'List-Unsubscribe=One-Click' }), env);
  assert.equal(r.status, 200);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM subscribers').get().n, 0);
  assert.equal((await call('GET', `/prefs?token=${token}`)).status, 404);
});

test('a stranger cannot change an existing reader’s settings by signing up with their address', async () => {
  const { token } = await signUp();
  await call('POST', '/confirm', { token });
  env.OUTBOX.length = 0;
  const r = await call('POST', '/subscribe', { email: 'reader@example.com', ...PREFS, days: [0], time: '23:00' }, { 'cf-connecting-ip': '198.51.100.1' });
  assert.deepEqual(r.body, { ok: true }, 'the same answer either way');
  assert.match(env.OUTBOX.at(-1).subject, /settings/, 'the reader is sent their own link instead');
  assert.equal((await call('GET', `/prefs?token=${token}`)).body.prefs.time, '06:30');
});

test('"send me my link" answers the same whether or not the address is signed up', async () => {
  const a = await call('POST', '/link', { email: 'nobody@example.com' });
  assert.deepEqual(a.body, { ok: true });
  assert.equal(env.OUTBOX.length, 0);
  const { token } = await signUp();
  await call('POST', '/confirm', { token });
  const b = await call('POST', '/link', { email: 'READER@example.com' });
  assert.deepEqual(b.body, { ok: true });
  assert.equal(tokenFrom(env.OUTBOX.at(-1)), token);
});

test('too many sign-ups from one place are refused', async () => {
  let last;
  for (let i = 0; i < 9; i++) last = await call('POST', '/subscribe', { email: `p${i}@example.com`, ...PREFS });
  assert.equal(last.status, 429);
});

test('bad requests are refused politely; other sites cannot call it from a browser', async () => {
  assert.equal((await call('POST', '/subscribe', { email: 'not-an-address', ...PREFS })).body.error, 'Enter a valid email address.');
  assert.equal((await call('POST', '/confirm', { token: 'short' })).status, 404);
  assert.equal((await call('GET', '/nope')).status, 404);
  const pre = await handle(new Request('https://w.example/subscribe', { method: 'OPTIONS', headers: { origin: SITE } }), env);
  assert.equal(pre.headers.get('access-control-allow-origin'), SITE);
  const evil = await handle(new Request('https://w.example/subscribe', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } }), env);
  assert.equal(evil.headers.get('access-control-allow-origin'), null);
});

test('when the mail service refuses a batch, each email is tried alone so one bad address does not stop the rest', async () => {
  for (const e of ['a@example.com', 'b@example.com']) { const { token } = await signUp(e); await call('POST', '/confirm', { token }); }
  env.MAIL_MODE = 'live';
  env.RESEND_API_KEY = 'test';
  const sent = [];
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('/data/email/')) return new Response(JSON.stringify(DAY('2026-12-15')), { status: 200 });
    if (String(url).endsWith('/emails/batch')) return new Response('{"message":"invalid"}', { status: 422 });
    const body = JSON.parse(init.body);
    if (body.to[0] === 'b@example.com') return new Response('{"message":"bad address"}', { status: 422 });
    sent.push(body.to[0]);
    return new Response('{"id":"x"}', { status: 200 });
  };
  const r = await sendDue(env, new Date('2026-12-15T11:30:00Z'));
  assert.deepEqual([r.sent, r.failed], [1, 1]);
  assert.deepEqual(sent, ['a@example.com']);
});
