import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const apps = ['LocalVault', 'HireLens', 'StudyOS', 'ShopLocal', 'HealthDesk', 'EventPort', 'CodeCanvas'];
const requiredIds = ['brand', 'headline', 'intro', 'stats', 'form', 'special', 'special-note', 'search', 'sort', 'export', 'import', 'reset', 'clear', 'items', 'theme'];
const root = 'local-first';
const sharedCss = readFileSync(root + '/style.css', 'utf8');
const appJs = readFileSync(root + '/app.js', 'utf8');
const sw = readFileSync(root + '/sw.js', 'utf8');
const hub = readFileSync(root + '/index.html', 'utf8');

assert.match(sharedCss, /prefers-reduced-motion/);
assert.doesNotMatch(sharedCss, /@import\s+url\(['"]https?:/i, 'local-first styles must not require remote fonts');
assert.match(sw, /new URL\('\.\/', self\.location\.href\)/, 'service worker root must follow the deployment path');
assert.match(sw, /sm-local-suite-v3/, 'service worker cache must be versioned');
assert.match(hub, /app-search/);
assert.match(hub, /app-grid/);
assert.match(appJs, /sm-' \+ appId \+ '-v1/, 'legacy browser records must migrate');
assert.match(appJs, /file\.size > 2_000_000/, 'JSON import must enforce a size limit');
assert.match(appJs, /exportCsv/, 'CSV export must remain available');
assert.match(appJs, /exportCalendar/, 'calendar export must remain available');
assert.match(appJs, /Analyse role fit/, 'HireLens role-fit analysis must remain available');
assert.match(appJs, /renderBasket/, 'stock-aware basket rendering must remain available');
assert.match(appJs, /refreshPanel/, 'dashboard summaries must refresh after writes');
assert.match(appJs, /setAttribute\('sandbox', 'allow-scripts'\)/, 'CodeCanvas must run in a sandboxed iframe');
assert.doesNotMatch(appJs, /allow-same-origin/, 'CodeCanvas must not grant same-origin access');
assert.match(appJs, /Notification/, 'StudyOS focus completion notifications must remain optional');

for (const name of apps) {
  const directory = root + '/' + name;
  const pagePath = directory + '/index.html';
  const manifestPath = directory + '/manifest.webmanifest';
  assert.ok(existsSync(pagePath), name + ' page is missing');
  assert.ok(existsSync(manifestPath), name + ' manifest is missing');
  assert.ok(existsSync(directory + '/icon.svg'), name + ' app icon is missing');
  const page = readFileSync(pagePath, 'utf8');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.name, name, name + ' manifest name mismatch');
  assert.ok(manifest.start_url && manifest.scope, name + ' manifest must define start URL and scope');
  assert.equal(manifest.icons[0].src, 'icon.svg', name + ' manifest must use its own app icon');
  assert.match(page, /href="icon\.svg"/);
  for (const id of requiredIds) assert.match(page, new RegExp("id=['\\\"]" + id + "['\\\"]"), name + ' page missing #' + id);
  assert.match(page, /\.\.\/style\.css/);
  assert.match(page, /\.\.\/app\.js/);
  assert.match(page, /manifest\.webmanifest/);
  assert.ok(appJs.includes(name.toLowerCase()), name + ' app configuration missing');
}

console.log('Local-first contract checks passed for 7 apps, 7 manifests, shared assets, responsive/motion CSS, and path-aware offline caching.');
