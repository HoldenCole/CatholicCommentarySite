// Getting about: the search box, Back, focus, quick successive clicks, folded lists, the 1962 jump links.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, go, waitReady } from './helpers.mjs';

let env;
before(async () => { env = await setup(); });
after(async () => { await env?.close(); });

async function search(page, q) {
  await page.evaluate(() => { window.__oldView = document.getElementById('view'); });
  await page.fill('#search-input', q);
  await page.press('#search-input', 'Enter');
  await waitReady(page);
}

test('the search box opens a passage for a reference, and searches otherwise', async () => {
  const page = await newPage();
  await go(page, 'today');
  await search(page, 'Romans 8:3-6');
  assert.match(page.url(), /#\/passage\//);
  await search(page, 'grace');
  assert.match(page.url(), /#\/search\?q=grace/);
  await page.waitForSelector('#s-results .entry, #s-results .quote, #s-results .author', { timeout: 20000 });
  await search(page, 'CCC 1213');
  assert.match(page.url(), /#\/search/);
  await search(page, 'Psalm 23');
  assert.match(page.url(), /#\/passage\//);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('Back returns to where the page was scrolled', async () => {
  const page = await newPage();
  await go(page, 'library');
  await page.evaluate(() => scrollTo(0, 500));
  await page.waitForTimeout(400);
  const y = await page.evaluate(() => scrollY);
  assert.ok(y > 300, 'the Library is long enough to scroll');
  await page.evaluate(() => { window.__oldView = document.getElementById('view'); });
  await page.locator('#view a[href="#/topics"]').first().click();
  await waitReady(page);
  assert.equal(await page.evaluate(() => scrollY), 0, 'a new page starts at the top');
  await page.evaluate(() => { window.__oldView = document.getElementById('view'); });
  await page.goBack();
  await waitReady(page);
  await page.waitForTimeout(400);
  assert.ok(Math.abs(await page.evaluate(() => scrollY) - y) < 5, 'back where it was');
  await page.close();
});

test('after following a link, focus is on the new page', async () => {
  const page = await newPage();
  await go(page, 'today');
  await page.evaluate(() => { window.__oldView = document.getElementById('view'); });
  await page.locator('.main-nav a[data-nav="bible"]').click();
  await waitReady(page);
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'view');
  await page.close();
});

test('quick successive clicks end on the last page asked for', async () => {
  const page = await newPage();
  await go(page, 'today');
  await page.evaluate(async () => {
    for (const h of ['#/bible/GEN/1', '#/authors', '#/search?q=mercy', '#/topics', '#/bible/JHN/1']) { location.hash = h; await new Promise((r) => setTimeout(r, 30)); }
  });
  await page.waitForTimeout(4000);
  assert.match(await page.title(), /^John 1/);
  assert.match(await page.locator('#view h1').innerText(), /John 1/);
  assert.equal(await page.locator('#view h1').count(), 1);
  await page.close();
});

test('Teachings and Writers fold into parts and ages, and open when searched', async () => {
  const page = await newPage();
  await go(page, 'topics');
  assert.ok(await page.locator('details.part-section').count() >= 3);
  assert.equal(await page.locator('details.part-section[open]').count(), 0, 'folded at first');
  await page.fill('#t-q', 'purgatory');
  await page.waitForTimeout(500);
  assert.ok(await page.locator('#view a[href="#/topic/purgatory"]').isVisible(), 'the match is shown');
  await go(page, 'authors');
  assert.ok(await page.locator('details.w-era').count() >= 4);
  await page.fill('#w-q', 'Augustine');
  await page.waitForTimeout(500);
  assert.ok(await page.locator('#view a[href^="#/author/augustine"]').first().isVisible());
  await page.close();
});

test('the 1962 page shows its jump links and stays responsive', async () => {
  const page = await newPage();
  await go(page, 'today?form=ef&date=2026-12-06');
  await page.waitForFunction(() => [...document.querySelectorAll('.day-jumps a')].some((a) => !a.hidden), null, { timeout: 15000 });
  // the page answers quickly: nothing loops on the main thread
  const t0 = Date.now();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
  assert.ok(Date.now() - t0 < 1000, 'page responsive');
  const names = await page.evaluate(() => [...document.querySelectorAll('.day-jumps a')].filter((a) => !a.hidden).map((a) => a.textContent));
  assert.ok(names.includes('Gospel'), `jump links: ${names}`);
  await page.locator('.day-jumps a', { hasText: 'Gospel' }).click();
  await page.waitForTimeout(800);
  assert.ok(await page.evaluate(() => scrollY) > 100, 'jumped down the page');
  await page.close();
});

test('Sunday preparation, workbench and brief link to one another', async () => {
  const page = await newPage();
  for (const r of ['sunday', 'workbench', 'brief']) {
    await go(page, r);
    const links = await page.locator('#view .prep-nav a, #view .prep-nav [aria-current]').allInnerTexts();
    assert.ok(links.length >= 3, `${r}: ${links}`);
  }
  await page.close();
});
