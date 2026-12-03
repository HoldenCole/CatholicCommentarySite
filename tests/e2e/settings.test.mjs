// Settings: modes, the form of the Mass, the Aa reading switches, and the tabs.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, go } from './helpers.mjs';

let env;
before(async () => { env = await setup(); });
after(async () => { await env?.close(); });

const pressed = (page, sel) => page.locator(`${sel}[aria-pressed="true"]`).first().getAttribute('data-form');
const visibleTabs = (page) => page.evaluate(() => [...document.querySelectorAll('.main-nav a[data-nav]')].filter((a) => !a.hidden).map((a) => a.dataset.nav));

test('a shared 1962 link shows 1962 without changing the reader’s own setting', async () => {
  const page = await newPage();
  await go(page, 'today?form=ef');
  assert.equal(await pressed(page, '#view [data-form]'), 'ef');
  await go(page, 'library');
  await go(page, 'today');
  assert.equal(await pressed(page, '#view [data-form]'), 'of', 'Today goes back to the current calendar');
  await go(page, 'sunday');
  assert.equal(await pressed(page, '#view [data-form]'), 'of', 'Sunday preparation too');
  await page.close();
});

test('choosing 1962 on Today is the setting everywhere, and survives other changes', async () => {
  const page = await newPage();
  await go(page, 'today');
  await page.click('#view [data-form="ef"]');
  await page.waitForFunction(() => location.hash.includes('form=ef'));
  await go(page, 'settings');
  assert.match(await page.locator('[data-pref="form"][aria-pressed="true"]').innerText(), /1962/);
  // an unrelated setting does not undo it
  await page.locator('details.pref-group', { has: page.locator('[data-pref="sort"]') }).locator('summary').click();
  await page.locator('[data-pref="sort"][data-v="focus"]').click();
  for (const r of ['today', 'sunday', 'daily', 'workbench']) {
    await go(page, r);
    assert.equal(await pressed(page, '#view [data-form]'), 'ef', `${r} follows the 1962 setting`);
  }
  await page.close();
});

test('a mode arranges the tabs; Reader puts Writers in the Library', async () => {
  const page = await newPage();
  await go(page, 'today');
  const reader = await visibleTabs(page);
  assert.deepEqual(reader, ['today', 'daily', 'bible', 'study', 'library']);
  await go(page, 'authors');
  assert.equal(await page.locator('.main-nav a.active').getAttribute('data-nav'), 'library', 'Writers lights the Library tab');
  await go(page, 'settings');
  await page.click('[data-mode="priest"]');
  await page.waitForTimeout(300);
  const priest = await visibleTabs(page);
  assert.ok(priest.includes('workbench') && !priest.includes('daily'), `priest tabs: ${priest}`);
  await go(page, 'authors');
  assert.equal(await page.locator('.main-nav a.active').getAttribute('data-nav'), 'authors');
  await page.close();
});

test('the Aa switches change the page at once', async () => {
  const page = await newPage();
  await go(page, 'bible/JHN/1');
  const vnShown = () => page.evaluate(() => { const v = document.querySelector('#view .verse .vn'); return v && parseFloat(getComputedStyle(v).fontSize) > 0; });
  assert.equal(await vnShown(), true);
  await page.click('#settings-btn');
  await page.uncheck('#settings [data-pref="numbers"]');
  await page.waitForTimeout(500);
  assert.equal(await vnShown(), false, 'verse numbers hidden');
  await page.check('#settings [data-pref="latin"]');
  await page.waitForFunction(() => document.querySelector('#view .la-verse'), null, { timeout: 10000 });
  await page.check('#settings [data-pref="numbers"]');
  await page.waitForTimeout(500);
  assert.equal(await vnShown(), true, 'verse numbers back');
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('the settings groups stay open or closed while settings change', async () => {
  const page = await newPage();
  await go(page, 'settings');
  const groups = page.locator('details.pref-group');
  assert.ok(await groups.count() >= 3);
  await groups.nth(1).locator('summary').click();
  await page.locator('[data-pref="sort"][data-v="focus"]').click();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('details.pref-group').nth(1).evaluate((d) => d.open), true);
  await page.close();
});
