// The copyright & privacy page, and the popes' teaching shown as summaries with links, never as their text.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, go } from './helpers.mjs';

let env;
before(async () => { env = await setup(); });
after(async () => { await env?.close(); });

test('the copyright & privacy page is linked from the footer and says how to report a problem', async () => {
  const page = await newPage();
  await go(page, 'today');
  await page.click('.site-footer a[href="#/legal"]');
  await page.waitForFunction(() => /Copyright, privacy/.test(document.querySelector('#view h1')?.textContent || ''), null, { timeout: 10000 });
  const t = await page.locator('#view').innerText();
  for (const s of [/Libreria Editrice Vaticana/, /CC BY 4\.0/, /Privacy/, /no analytics/i, /open an issue/i, /without warranty/i]) assert.match(t, s);
  assert.deepEqual(page.errors, []);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('nothing is loaded from another site', async () => {
  const page = await newPage();
  const outside = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (!['127.0.0.1', 'localhost'].includes(u.hostname) && u.protocol.startsWith('http')) outside.push(r.url()); });
  await go(page, 'bible/JHN/3');
  await page.waitForTimeout(800);
  assert.deepEqual(outside, []);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('a pope’s teaching is a summary with a link to the paragraph', async () => {
  const page = await newPage();
  await go(page, 'author/pope-benedict-xvi');
  await page.waitForSelector('#view .entry[data-k="papal"]', { timeout: 20000 });
  const first = page.locator('#view .entry[data-k="papal"]').first();
  assert.equal(await first.locator('.quote .sum').count(), 1, 'shown as a summary');
  assert.match(await first.locator('.sum-link').getAttribute('href'), /^https:\/\/www\.vatican\.va\//);
  assert.deepEqual(page.errors, []);
  await page.close();
});
