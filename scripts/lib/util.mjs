import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CACHE = path.join(ROOT, '.cache');
export const DATA = path.join(ROOT, 'data');

export function readJSON(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

export function writeJSON(p, obj, { pretty = false } = {}) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(obj, null, pretty ? 2 : 0) + '\n');
}

export const SOURCES = readJSON(path.join(ROOT, 'config', 'sources.json'));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** fetch with retries + polite user agent. Returns a Response. */
export async function fetchRetry(url, { tries = 4, delay = 1500, ...opts } = {}) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, {
        ...opts,
        headers: { 'user-agent': 'CatholicCommentarySite-data-import/0.1', ...(opts.headers || {}) },
      });
      if (res.ok) return res;
      lastErr = new Error(`HTTP ${res.status} for ${url}`);
      if (res.status < 500 && res.status !== 429) break;
    } catch (e) {
      lastErr = e;
    }
    await sleep(delay * (i + 1));
  }
  throw lastErr;
}

/** Download url to dest (cached unless force). */
export async function download(url, dest, { force = false } = {}) {
  if (!force && fs.existsSync(dest)) return dest;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const res = await fetchRetry(url);
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  return dest;
}

export function unzip(zip, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  execFileSync('unzip', ['-oq', zip, '-d', destDir]);
}

export { sleep };
