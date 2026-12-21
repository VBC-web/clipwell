#!/usr/bin/env node
// Submit URLs to IndexNow (Bing, Yandex, Seznam, Naver, ...).
// Google does not participate in IndexNow; use Search Console for Google.
//
// Usage:
//   npm run indexnow                  # submit every URL in dist/sitemap-0.xml
//   npm run indexnow -- <url> [...]   # submit only the given URLs
//
// The key file must already be live at https://clipwell.net/<key>.txt.

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const KEY = '6801c56b1b224450b690bfef784ed8f3';
const HOST = 'clipwell.net';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const MAX_URLS = 10000;

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function urlsFromSitemap() {
  const xml = await readFile(join(root, 'dist', 'sitemap-0.xml'), 'utf8');
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
}

const cliUrls = process.argv.slice(2).filter(Boolean);
const urls = cliUrls.length > 0 ? cliUrls : await urlsFromSitemap();

if (urls.length === 0) {
  console.error('No URLs to submit. Build first or pass URLs as arguments.');
  process.exit(1);
}

if (urls.length > MAX_URLS) {
  console.error(`Too many URLs (${urls.length}); IndexNow accepts at most ${MAX_URLS} per request.`);
  process.exit(1);
}

const response = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList: urls,
  }),
});

console.log(`IndexNow: submitted ${urls.length} URL(s) -> HTTP ${response.status} ${response.statusText}`);
if (!response.ok) {
  const body = await response.text().catch(() => '');
  if (body) console.error(body);
  process.exit(1);
}
