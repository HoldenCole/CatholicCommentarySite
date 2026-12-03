// Bad input, unsafe input and failed downloads: the site stays whole and says what happened.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, go } from './helpers.mjs';

let env;
before(async () => { env = await setup(); });
after(async () => { await env?.close(); });

test('impossible or garbled dates fall back instead of breaking a page', async () => {
  const page = await newPage();
  for (const r of ['today?date=foo', 'today?date=2026-02-30', 'daily?date=foo', 'sunday?date=foo', 'sunday?date=2026-13-01', 'brief?date=foo', 'workbench?date=2026-02-30']) {
    await go(page, r);
    const t = await page.locator('#view').innerText();
    assert.doesNotMatch(t, /Invalid Date|NaN|undefined/, r);
    assert.deepEqual(page.errors, [], `${r}: script errors`);
  }
  // the workbench never saves under an impossible date
  assert.doesNotMatch(await page.evaluate(() => localStorage.getItem('cc.wb.current') || ''), /02-30/);
  // and Sunday's arrows still work after a garbled date
  await go(page, 'sunday?date=foo');
  await page.click('#view [data-week="7"]');
  await page.waitForTimeout(1500);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('a date outside the calendar says which dates there are', async () => {
  const page = await newPage();
  await go(page, 'today?date=1700-01-01');
  await page.waitForFunction(() => /aren’t available|not available/.test(document.getElementById('view').innerText), null, { timeout: 10000 });
  await page.close();
});

test('markup put into an address is shown as text, never run', async () => {
  const page = await newPage();
  const p = encodeURIComponent('"><img src=x onerror="window.__pwned=1"><script>window.__pwned=1</script>');
  for (const r of [`search?q=${p}`, `passage/${p}`, `topic/${p}`, `author/${p}`, `summa/${p}/1`, `word/${p}`, `story/${p}`, `today?date=${p}&form=${p}`, `sunday?date=${p}`, `bible/${p}/1`, `bible/JHN/3?v=${p}`, `today?c=${p}`]) {
    await go(page, r).catch(() => {});
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => window.__pwned), undefined, r);
    assert.equal(await page.locator('#view img[src="x"]').count(), 0, r);
  }
  await page.close();
});

test('notes and outlines stored in this browser are shown as text', async () => {
  const bad = '<img src=x onerror="window.__pwned=1">';
  const page = await newPage({ storage: { 'cc.study': JSON.stringify({ passages: [{ ref: 'John 3:16', t: 1 }], notes: { 'John 3:16': { text: bad, t: 1 } }, excerpts: [], highlights: {} }) } });
  await go(page, 'study');
  await page.waitForTimeout(500);
  assert.match(await page.locator('#view').innerText(), /<img src=x/, 'the note is shown, as text');
  assert.equal(await page.evaluate(() => window.__pwned), undefined);
  await page.close();
});

test('a failed load of the search index is tried again on the next search', async () => {
  const page = await newPage();
  let fail = true;
  await page.route('**/data/search/docs.json', (r) => (fail ? r.abort() : r.continue()));
  await go(page, 'search?q=mercy');
  await page.waitForTimeout(1500);
  fail = false;
  await go(page, 'search?q=charity');
  await page.waitForSelector('#s-results .entry, #s-results .quote, #s-results .author', { timeout: 20000 });
  assert.doesNotMatch(await page.locator('#view').innerText(), /went wrong/i);
  await page.close();
});
