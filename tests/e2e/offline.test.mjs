// Offline: a page seen on the first visit still works without a connection, commentary included.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, go } from './helpers.mjs';

let env;
before(async () => { env = await setup(); });
after(async () => { await env?.close(); });

test('a passage and its commentary seen once work offline', async () => {
  const page = await newPage({ serviceWorkers: 'allow' });
  await go(page, 'passage/John%203:16');
  await page.waitForSelector('#pcomm .entry, #pcomm .quote', { timeout: 20000 });
  // the worker takes over and stores what the page already loaded
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(async () => {
    const c = await caches.open('glossa-data');
    return (await c.keys()).some((r) => r.url.includes('authors.json'));
  }, null, { timeout: 20000, polling: 500 });
  await page.waitForTimeout(1500);
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForSelector('#view h1', { timeout: 20000 });
  await page.waitForSelector('#pcomm .entry, #pcomm .quote', { timeout: 20000 });
  assert.match(await page.locator('#view h1').innerText(), /John 3/);
  await page.context().setOffline(false);
  await page.close();
});
