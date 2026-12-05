// Homily preparation for any day, the evening Vigil Mass on Today, and the search box's references.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, go, waitReady, DESKTOP } from './helpers.mjs';

let env;
before(async () => { env = await setup(); });
after(async () => { await env?.close(); });

test('a Saturday is the weekday, with the Sunday Vigil Mass as a link', async () => {
  const page = await newPage();
  await go(page, 'today?form=of&date=2026-12-05');
  await page.waitForSelector('#view .day-title');
  assert.match(await page.locator('#view .day-title').innerText(), /Saturday of the 1st Week of Advent/);
  assert.match(await page.locator('#view .day-head').innerText(), /This evening: Second Sunday of Advent \(Vigil Mass\)/);
  assert.doesNotMatch(await page.locator('#view .day-meta').innerText(), /Solemnity/);
  await go(page, 'today?form=of&date=2026-12-06');
  await page.waitForSelector('#view .day-title');
  assert.match(await page.locator('#view .day-meta').innerText(), /Sunday/);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('homily preparation works on a weekday, and + Add goes under the heading that fits', async () => {
  const page = await newPage({ viewport: DESKTOP });
  await go(page, 'workbench?form=of&date=2026-12-08');
  assert.match(await page.locator('#view .wb-day').innerText(), /Immaculate Conception/);
  assert.match(await page.locator('#view #wb-readings').innerText(), /Luke 1:26-38/);
  await page.click('#view [data-template]');
  await page.waitForSelector('#view [data-pick]', { timeout: 20000 });
  await page.locator('#view [data-pick]').first().click();
  await page.locator('#view [data-add-reading]').first().click();
  const order = await page.locator('#view .wb-blocks > li').evaluateAll((ls) => ls.map((l) => (l.querySelector('.wb-h') ? `H:${l.querySelector('.wb-h').value}` : l.className.match(/wb-t-(\w+)/)[1])));
  const at = (h) => order.indexOf(`H:${h}`);
  const quote = order.indexOf('quote'), reading = order.indexOf('reading');
  assert.ok(quote > at('What the Fathers saw in it') && quote < at('What the Church teaches'), `quote placed: ${order}`);
  assert.ok(reading > at('The Word of God') && reading < at('What the Fathers saw in it'), `reading placed: ${order}`);
  // ◎ sends everything under a chosen heading
  await page.locator('#view .wb-b', { has: page.locator('input[value="For our lives"]') }).locator('[data-at]').click();
  await page.waitForSelector('#view [data-church-add]', { timeout: 20000 });
  await page.locator('#view [data-church-add]').first().click();
  const order2 = await page.locator('#view .wb-blocks > li').evaluateAll((ls) => ls.map((l) => (l.querySelector('.wb-h') ? `H:${l.querySelector('.wb-h').value}` : 'x')));
  assert.equal(order2[order2.indexOf('H:Closing') - 1], 'x', `added under For our lives: ${order2}`);
  // Print opens the print dialog once
  await page.evaluate(() => { window.__prints = 0; window.print = () => { window.__prints++; }; });
  await page.click('#view [data-wb-print]');
  assert.equal(await page.evaluate(() => window.__prints), 1);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('#/sunday opens homily preparation on a Sunday', async () => {
  const page = await newPage();
  await go(page, 'sunday?form=of&date=2026-12-06');
  assert.match(page.url(), /#\/workbench\?form=of&date=2026-12-06/);
  assert.match(await page.locator('#view .wb-day').innerText(), /Second Sunday of Advent/);
  await page.close();
});

async function search(page, q) {
  await page.evaluate(() => { window.__oldView = document.getElementById('view'); });
  await page.fill('#search-input', q);
  await page.press('#search-input', 'Enter');
  await waitReady(page);
}

test('the search box: references without a colon, the Summa, and a writer by name', async () => {
  const page = await newPage();
  await go(page, 'today');
  await search(page, 'mt 16 18');
  assert.match(decodeURIComponent(page.url()), /#\/passage\/mt 16:18/);
  await search(page, 'I-II q. 81 a. 1');
  assert.match(page.url(), /#\/summa\/I-II\/81\?a=1/);
  await search(page, 'Rosary');
  assert.match(page.url(), /#\/rosary/);
  await search(page, 'Augustine');
  assert.match(page.url(), /#\/author\//);
  await page.close();
});

test('quick links in the rail: add one, add this page, remove one, reset', async () => {
  const page = await newPage({ viewport: { width: 1440, height: 900 } });
  await go(page, 'rosary');
  const names = () => page.locator('.nav-quick-row a').allInnerTexts();
  const before = await names();
  // the Reader's defaults: prayer and reading, not the preaching tools
  assert.ok(before.includes('The Mysteries of the Rosary') && !before.includes('Prepare a homily'), `defaults: ${before}`);
  await page.click('.nav-quick [data-quick-pick]');
  await page.click('.nav-quick [data-quick-add="didache"]');
  assert.ok((await names()).includes('The Didache'));
  await go(page, 'author/augustine-of-hippo');
  await page.click('.nav-quick [data-quick-pick]');
  await page.click('.nav-quick [data-quick-here]');
  const added = await names();
  assert.ok(added.some((n) => /Augustine/.test(n)), `this page: ${added}`);
  await page.locator('.nav-quick-row', { hasText: 'The Mysteries of the Rosary' }).hover();
  await page.locator('.nav-quick-row', { hasText: 'The Mysteries of the Rosary' }).locator('.nav-quick-x').click();
  assert.ok(!(await names()).includes('The Mysteries of the Rosary'));
  // …and put back with Undo, then removed again
  await page.click('.nav-quick [data-quick-undo]');
  assert.ok((await names()).includes('The Mysteries of the Rosary'));
  await page.locator('.nav-quick-row', { hasText: 'The Mysteries of the Rosary' }).hover();
  await page.locator('.nav-quick-row', { hasText: 'The Mysteries of the Rosary' }).locator('.nav-quick-x').click();
  // kept after a reload
  await page.reload();
  await page.waitForSelector('.nav-quick-row');
  assert.ok((await names()).includes('The Didache') && !(await names()).includes('The Mysteries of the Rosary'));
  await page.click('.nav-quick [data-quick-pick]');
  await page.click('.nav-quick [data-quick-reset]');
  assert.deepEqual(await names(), before);
  // a priest's defaults start with homily preparation
  await page.evaluate(() => { localStorage.setItem('cc.mode', 'priest'); });
  await page.reload();
  await page.waitForSelector('.nav-quick-row');
  assert.ok((await names()).includes('Print a brief'), `priest: ${await names()}`);
  assert.deepEqual(page.errors, []);
  await page.close();
});
