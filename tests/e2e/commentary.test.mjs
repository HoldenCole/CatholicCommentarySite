// The commentary panel: opening, moving between verses, closing, and recovering from a failed load.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, go, PHONE } from './helpers.mjs';

let env;
before(async () => { env = await setup(); });
after(async () => { await env?.close(); });

const panelOpen = (page) => page.evaluate(() => document.getElementById('panel').classList.contains('open'));
const ref = (page) => new URL(page.url()).hash.match(/[?&]c=([^&]*)/)?.[1]?.replace(/\+/g, ' ') ?? null;
// the panel has drawn the commentary (or said there is none) for the verse asked for
const waitEntries = (page, verse) => page.waitForFunction((v) => {
  const p = document.getElementById('panel');
  const t = p.querySelector('.comm-title')?.textContent || '';
  return p.classList.contains('open') && (!v || t.includes(v)) && p.querySelector('.entry, .empty');
}, verse, { timeout: 20000 });

test('a verse opens its commentary; another verse replaces it; one close shuts the panel', async () => {
  const page = await newPage();
  await go(page, 'bible/JHN/3');
  await page.click('.verse[data-v="16"] .vn');
  await waitEntries(page);
  assert.equal(decodeURIComponent(ref(page)), 'John 3:16');
  await page.click('.verse[data-v="17"] .vn', { force: true });
  await page.waitForFunction(() => /John\+?%20?\s?3(:|%3A)17/.test(location.hash) || decodeURIComponent(location.hash).includes('3:17'));
  // ✕ closes it at once, and does not go back to verse 16
  await page.click('#panel [data-close]');
  await page.waitForTimeout(400);
  assert.equal(await panelOpen(page), false, 'panel closed by one ✕');
  assert.equal(ref(page), null);
  // Escape closes it too
  await page.click('.verse[data-v="5"] .vn');
  await waitEntries(page);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  assert.equal(await panelOpen(page), false, 'Escape closes the panel');
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('Back closes the panel and stays on the page', async () => {
  const page = await newPage();
  await go(page, 'bible/MAT/5');
  await page.click('.verse[data-v="3"] .vn');
  await waitEntries(page);
  await page.goBack();
  await page.waitForTimeout(500);
  assert.equal(await panelOpen(page), false);
  assert.match(page.url(), /#\/bible\/MAT\/5/);
  await page.close();
});

test('on a phone the open panel is a modal dialog and the page behind is inert', async () => {
  const page = await newPage({ viewport: PHONE });
  await go(page, 'bible/JHN/1');
  await page.click('.verse[data-v="1"] .vn');
  await waitEntries(page);
  const a = await page.evaluate(() => ({ role: document.getElementById('panel').getAttribute('role'), modal: document.getElementById('panel').getAttribute('aria-modal'), inert: document.getElementById('view').inert }));
  assert.deepEqual(a, { role: 'dialog', modal: 'true', inert: true });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => document.getElementById('view').inert), false, 'page usable again after closing');
  await page.close();
});

test('a failed load of the writers list is tried again, not remembered', async () => {
  const page = await newPage();
  let fail = true;
  await page.route('**/data/authors.json', (r) => (fail ? r.abort() : r.continue()));
  await go(page, 'bible/JHN/3');
  await page.click('.verse[data-v="16"] .vn');
  // the first try fails: the panel says so instead of hanging on "Gathering commentary…"
  await page.waitForFunction(() => /could not be loaded|offline/i.test(document.getElementById('panel').innerText), null, { timeout: 15000 });
  await page.click('#panel [data-close]');
  fail = false;
  await page.click('.verse[data-v="17"] .vn');
  await waitEntries(page, '3:17');
  assert.ok(await page.locator('#panel .entry').count() > 0, 'commentary shown on the second try');
  await page.close();
});

test('the toggle listener is not added again on every opening', async () => {
  const page = await newPage();
  await go(page, 'bible/JHN/3');
  await page.evaluate(() => {
    const el = document.getElementById('panel-inner');
    const add = el.addEventListener.bind(el);
    window.__toggles = 0;
    el.addEventListener = (t, fn, o) => { if (t === 'toggle') window.__toggles++; return add(t, fn, o); };
    const rm = el.removeEventListener.bind(el);
    el.removeEventListener = (t, fn, o) => { if (t === 'toggle') window.__toggles--; return rm(t, fn, o); };
  });
  for (const v of [1, 2, 3, 4]) {
    await page.click(`.verse[data-v="${v}"] .vn`, { force: true });
    await waitEntries(page);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
  assert.ok(await page.evaluate(() => window.__toggles) <= 1, 'at most one toggle listener');
  await page.close();
});
