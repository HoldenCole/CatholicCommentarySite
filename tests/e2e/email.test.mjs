// The daily email page (#/email), against a stand-in for the email service (worker/): signing up, the settings
// from a link, saving, unsubscribing, and the preview of the email.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setup, newPage, go, PHONE } from './helpers.mjs';

let env;
before(async () => { env = await setup(); });
after(async () => { await env?.close(); });

const API = 'https://email.test';
const TOKEN = 'T'.repeat(43);
const STORED = { email: 'te••••@example.com', confirmed: true, tz: 'America/Chicago', days: [1, 2, 3, 4, 5], time: '07:15', form: 'of', sections: ['saint', 'gospel'], brief: false, subject: 'Morning notes' };
const hasEmailData = fs.existsSync(new URL('../../dist/data/email/index.json', import.meta.url));

/** A page whose email service is the stand-in; calls holds every request made to it */
async function servicePage(opts = {}, answer = () => ({ ok: true })) {
  const page = await newPage({ ...opts, storage: { 'cc.emailApi': API } });
  page.calls = [];
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type' };
  await page.context().route(`${API}/**`, async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const url = new URL(req.url());
    const call = { method: req.method(), path: url.pathname, query: url.search, body: req.postData() ? JSON.parse(req.postData()) : null };
    page.calls.push(call);
    const { status = 200, ...body } = answer(call);
    return route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  });
  return page;
}

test('without the service configured, the page says it is being set up', async () => {
  const page = await newPage();
  await go(page, 'email');
  assert.match(await page.textContent('#view'), /being set up/);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('signing up sends the chosen days, time, contents in order and subject', async () => {
  const page = await servicePage();
  await go(page, 'email');
  await page.click('.email-form [type=submit]');
  assert.match(await page.textContent('.email-msg'), /email address/, 'an address is asked for first');
  assert.equal(page.calls.length, 0);
  await page.fill('[name=email]', 'tester@example.com');
  await page.click('[data-days="12345"]');
  await page.selectOption('[name=time]', '07:15');
  await page.check('[data-sec="imitation"]');
  await page.uncheck('[data-sec="saint"]');
  await page.click('[data-up="1"]'); // the commentary before the Gospel
  await page.click('[data-brief="1"]');
  await page.fill('[name=subject]', 'Morning notes');
  assert.match(await page.textContent('[data-subj]'), /^Morning notes · \w{3}, \w{3} \d+$/);
  await page.click('.email-form [type=submit]');
  await page.waitForSelector('.email-ok');
  const [call] = page.calls;
  assert.equal(call.path, '/subscribe');
  assert.equal(call.body.email, 'tester@example.com');
  assert.deepEqual(call.body.days, [1, 2, 3, 4, 5]);
  assert.equal(call.body.time, '07:15');
  assert.deepEqual(call.body.sections, ['father', 'gospel', 'imitation']);
  assert.equal(call.body.brief, true);
  assert.equal(call.body.subject, 'Morning notes');
  assert.ok(call.body.tz, 'the time zone is sent');
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('a manage link loads the settings; changes are saved; unsubscribing asks first', async () => {
  let saved = null;
  const page = await servicePage({}, (c) => {
    if (c.path === '/prefs' && c.method === 'GET') return { ok: true, prefs: STORED };
    if (c.path === '/prefs') { saved = c.body; return { ok: true, prefs: { ...STORED, ...c.body } }; }
    return { ok: true };
  });
  await go(page, `email?manage=${TOKEN}`);
  await page.waitForSelector('.email-form');
  assert.match(await page.textContent('.lede'), /te••••@example\.com/);
  assert.equal(await page.inputValue('[name=time]'), '07:15');
  assert.equal(await page.inputValue('[name=tz]'), 'America/Chicago');
  assert.deepEqual(await page.$$eval('[data-day][aria-pressed=true]', (x) => x.map((b) => +b.dataset.day)), [1, 2, 3, 4, 5]);
  assert.deepEqual(await page.$$eval('[data-sec]:checked', (x) => x.map((b) => b.dataset.sec)), ['saint', 'gospel'], 'in the stored order');
  await page.click('[data-day="6"]');
  await page.click('[data-form="ef"]');
  await page.click('.email-form [type=submit]');
  await page.waitForFunction(() => /Saved/.test(document.querySelector('.email-msg').textContent));
  assert.equal(saved.token, TOKEN);
  assert.deepEqual(saved.days, [1, 2, 3, 4, 5, 6]);
  assert.equal(saved.form, 'ef');
  // unsubscribe: a page that asks, then the call
  await page.click('[data-unsub]');
  await page.waitForFunction(() => location.hash.includes('unsubscribe='));
  await page.waitForSelector('[data-unsub]');
  assert.ok(!page.calls.some((c) => c.path === '/unsubscribe'), 'nothing is deleted before the reader confirms');
  await page.click('[data-unsub]');
  await page.waitForFunction(() => /unsubscribed/.test(document.getElementById('view').textContent));
  assert.ok(page.calls.some((c) => c.path === '/unsubscribe' && c.query.includes(TOKEN)));
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('a confirm link confirms once and becomes the settings page; an expired link says so', async () => {
  const page = await servicePage({ viewport: PHONE }, (c) => (c.path === '/confirm' ? { ok: true, prefs: STORED }
    : c.path === '/prefs' ? { status: 404, ok: false, error: 'This link is no longer valid.' } : { ok: true }));
  await go(page, `email?confirm=${TOKEN}`);
  await page.waitForSelector('.email-ok');
  assert.match(await page.textContent('.email-ok'), /signed up.*7:15 AM/s);
  assert.match(page.url(), /#\/email\?manage=/, 'a reload does not confirm again');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'no sideways scroll on a phone');
  await page.reload();
  await page.waitForSelector('.error');
  assert.match(await page.textContent('.error'), /no longer valid/);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('the preview shows the email as set up', { skip: !hasEmailData && 'no email content built (scripts/build-email.mjs)' }, async () => {
  const page = await servicePage();
  await go(page, 'email');
  await page.waitForFunction(() => document.querySelector('[data-pv-note]').textContent.startsWith('Subject'), null, { timeout: 15000 });
  const frame = page.frameLocator('.email-preview iframe');
  await frame.locator('h2').first().waitFor();
  const titles = async () => frame.locator('h2').allTextContents();
  assert.equal((await titles()).length, 3, 'the three default sections');
  await page.check('[data-sec="psalm"]');
  await frame.locator('h2').nth(3).waitFor();
  assert.ok((await titles()).length >= 4, 'a section turned on appears');
  assert.deepEqual(page.errors, []);
  await page.close();
});
