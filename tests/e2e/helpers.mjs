// Shared set-up for the browser tests: a small static server for dist/ and a Chromium browser.
// Each test gets a fresh browser context (its own storage), with the first-visit tour turned off
// unless the test asks for it. Run the site build first (see README, "Tests").
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };

if (!fs.existsSync(path.join(ROOT, 'index.html'))) throw new Error('dist/ is not built: run the build before the tests');

export async function startServer() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(ROOT, url);
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    if (url.endsWith('/')) file = path.join(file, 'index.html');
    fs.readFile(file, (err, body) => {
      if (err) { res.writeHead(404).end('not found'); return; }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(body);
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { server, base: `http://127.0.0.1:${server.address().port}/` };
}

let shared;
/** One server and one browser for a test file; call close() in after(). */
export async function setup() {
  const { server, base } = await startServer();
  const browser = await chromium.launch();
  shared = { server, base, browser };
  return {
    base,
    browser,
    close: async () => { await browser.close(); server.close(); },
  };
}

export const PHONE = { width: 390, height: 844 };
export const DESKTOP = { width: 1280, height: 900 };

/**
 * A fresh page (own storage). Page errors and console errors are collected in page.errors.
 * opts: { viewport, tour: false, serviceWorkers: 'block' | 'allow', storage: { key: value } }
 */
export async function newPage(opts = {}) {
  const ctx = await shared.browser.newContext({ viewport: opts.viewport || DESKTOP, serviceWorkers: opts.serviceWorkers || 'block' });
  const storage = { 'cc.toured': opts.tour ? '' : '1', ...(opts.storage || {}) };
  await ctx.addInitScript((s) => { if (window !== top) return; if (!sessionStorage.getItem('__seeded')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); } }, storage);
  const page = await ctx.newPage();
  page.errors = [];
  // (Playwright's own scripts also run in sandboxed frames, such as the email preview, and fail there harmlessly)
  page.on('pageerror', (e) => { if (!/is sandboxed and lacks the 'allow-same-origin'/.test(e.message)) page.errors.push(e.message); });
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|404|503/.test(m.text())) page.errors.push(m.text()); });
  page.close = ((orig) => async () => { await orig.call(page); await ctx.close(); })(page.close);
  return page;
}

/** Go to a route (without "#/") and wait until its page has drawn a heading and finished loading. */
export async function go(page, route, { settle = 300 } = {}) {
  const url = `${shared.base}#/${route}`;
  if (page.url().startsWith(shared.base) && page.url() !== 'about:blank') {
    // mark the page now shown, and wait for the router to replace it
    await page.evaluate((h) => { window.__oldView = document.getElementById('view'); location.hash = h; }, `#/${route}`);
  } else {
    await page.goto(url);
  }
  try {
    await waitReady(page);
  } catch (e) {
    const shown = await page.evaluate(() => document.getElementById('view')?.innerText.slice(0, 200)).catch(() => '?');
    throw new Error(`#/${route} did not finish drawing (${e.message.split('\n')[0]}). On screen: ${JSON.stringify(shown)}`);
  }
  if (settle) await page.waitForTimeout(settle);
}

export async function waitReady(page, timeout = 20000) {
  await page.waitForFunction(() => {
    const v = document.getElementById('view');
    return v && v !== window.__oldView && v.querySelector('h1') && !v.querySelector(':scope > .loading, .page-loading');
  }, null, { timeout });
}

export const text = (page, sel = '#view') => page.locator(sel).first().innerText();
