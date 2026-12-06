// My Study: bookmarks and notes are kept, shown in My Study, and come back after a reload; the backup.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, go } from './helpers.mjs';

let env;
before(async () => { env = await setup(); });
after(async () => { await env?.close(); });

test('a bookmark and a note on a passage are kept and listed in My Study', async () => {
  const page = await newPage();
  await go(page, 'bible/JHN/3');
  await page.click('.verse[data-v="16"] .vn');
  await page.waitForSelector('#panel [data-bookmark]', { timeout: 20000 });
  await page.click('#panel [data-bookmark]');
  await page.click('#panel [data-note-toggle]');
  await page.fill('#panel [data-note]', 'God so loved the world: a test note');
  await page.locator('#panel [data-note]').blur();
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  await page.reload();
  await go(page, 'study');
  const t = await page.locator('#view').innerText();
  assert.match(t, /John 3:16/);
  assert.match(t, /a test note/);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('the backup file is named with the local date', async () => {
  const page = await newPage();
  await go(page, 'study');
  const btn = page.locator('#view [data-backup]');
  assert.equal(await btn.count(), 1, 'My Study has a backup button');
  const [dl] = await Promise.all([page.waitForEvent('download'), btn.click()]);
  const local = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  assert.equal(dl.suggestedFilename(), `glossa-backup-${local}.json`);
  await page.close();
});
