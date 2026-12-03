// Every page draws: one heading, a title, no script errors, nothing wider than the screen.
// Addresses that lead nowhere get a heading and a way back, not an empty or broken page.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, go, PHONE, DESKTOP } from './helpers.mjs';

let env;
before(async () => { env = await setup(); });
after(async () => { await env?.close(); });

const PAGES = [
  'today', 'today?form=ef', 'today?form=of&date=2026-04-05', 'today?form=ef&date=2026-12-25', 'daily', 'daily?form=ef',
  'bible', 'bible/GEN/1', 'bible/PSA/23', 'bible/JHN/3', 'passage/Romans%208:3-6', 'passage/Psalm%2023',
  'topics', 'topic/trinity', 'authors', 'author/augustine-of-hippo', 'search?q=grace', 'search?q=Romans%208',
  'library', 'study', 'settings', 'about', 'sunday', 'workbench', 'brief',
  'summa', 'summa/I/1', 'gueranger', 'gueranger/1', 'goffine', 'goffine/1', 'imitation', 'imitation/1/1',
  'trent', 'trent/1', 'rosary', 'rosary/annunciation', 'story', 'story/lamb', 'words', 'word/ehyeh',
  'didache', 'journey', 'journey/pride', 'path', 'path/pray',
];

// [address, words the page must say]
const NOWHERE = [
  ['no-such-page', /page not found/i],
  ['passage/John%2099', /John has 21 chapters/],
  ['passage/xyzzy', /isn’t a passage/],
  ['bible/XYZ/1', /book not found/i],
  ['bible/JHN/99', /chapter not found/i],
  ['topic/no-such-teaching', /teaching not found/i],
  ['author/no-such-writer', /writer not found/i],
  ['summa/IX/999', /not in the summa|question not found/i],
  ['gueranger/99999', /not found/i],
  ['goffine/99999', /not found/i],
  ['imitation/9/99', /not found/i],
  ['trent/99999', /not found/i],
  ['rosary/no-such', /not found/i],
  ['story/no-such', /not found/i],
  ['word/no-such', /not found/i],
  ['journey/no-such', /not found/i],
  ['path/no-such', /not found/i],
];

async function check(page, route) {
  const r = await page.evaluate(() => ({
    h1: [...document.querySelectorAll('#view h1, #view [aria-level="1"]')].filter((h) => h.offsetParent && (h.getAttribute('aria-level') || '1') === '1').length,
    title: document.title,
    overflow: document.documentElement.scrollWidth - innerWidth,
    invalid: /Invalid Date|undefined|NaN|\[object Object\]/.test(document.getElementById('view').innerText),
  }));
  assert.equal(r.h1, 1, `${route}: one heading on the page (found ${r.h1})`);
  assert.match(r.title, /Glossa/, `${route}: title`);
  assert.ok(r.overflow <= 1, `${route}: ${r.overflow}px wider than the screen`);
  assert.ok(!r.invalid, `${route}: shows "Invalid Date", "undefined" or "NaN"`);
  assert.deepEqual(page.errors, [], `${route}: script errors`);
}

for (const [name, viewport] of [['desktop', DESKTOP], ['phone', PHONE]]) {
  test(`every page draws cleanly (${name})`, async () => {
    const page = await newPage({ viewport });
    for (const route of PAGES) {
      await go(page, route);
      await check(page, route);
    }
    await page.close();
  });
}

test('addresses that lead nowhere say so, with a heading and a link back', async () => {
  const page = await newPage();
  for (const [route, says] of NOWHERE) {
    await go(page, route);
    const view = await page.locator('#view').innerText();
    assert.match(view, says, `${route}`);
    assert.equal(await page.locator('#view h1:not([aria-level])').count(), 1, `${route}: one heading`);
    assert.ok(await page.locator('#view a').count() >= 1, `${route}: a link onward`);
    assert.deepEqual(page.errors, [], `${route}: script errors`);
  }
  await page.close();
});
