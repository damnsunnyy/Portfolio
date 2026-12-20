import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const origin = process.env.PORTFOLIO_TEST_ORIGIN ?? 'http://127.0.0.1:4173';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
const pageErrors = [];
page.on('pageerror', error => { const details = error.stack || error.message; if (details.includes('embed-cdn.spotifycdn.com') && details.includes('Minified React error #418')) { process.stderr.write('Ignoring known third-party Spotify embed hydration error\\n'); return; } pageErrors.push(details); process.stderr.write('BROWSER PAGE ERROR: '+details+'\\n'); });

try {
  await page.goto(`${origin}/labs/civicsignal/`, { waitUntil: 'domcontentloaded' });
  await page.locator('#metric-total').waitFor();
  assert.equal(await page.locator('#metric-total').textContent(), '30', 'CivicSignal should load its 30-row sample');
  assert.ok(Number(await page.locator('#metric-risk').textContent()) >= 0);
  assert.ok(await page.locator('#issue-rows tr').count() > 0, 'CivicSignal should render its priority queue');

  await page.locator('#issue-rows tr').first().click();
  assert.equal(await page.locator('#detail-panel').isVisible(), true, 'Selecting a report should open its evidence inspector');
  assert.ok((await page.locator('#detail-category').textContent()).length > 0);

  await page.locator('#search').fill('pothole');
  assert.ok(await page.locator('#issue-rows tr').count() > 0, 'Search should filter civic reports');
  await page.locator('#search').fill('');

  await page.locator('#issue-rows tr').first().locator('.row-select').check();
  await page.locator('#bulk-status').selectOption('Resolved');
  await page.locator('#apply-bulk').click();
  assert.match(await page.locator('#notice').textContent(), /Updated selected cases to Resolved/);
  await page.locator('#issue-rows tr').first().click();
  await page.locator('#detail-status').selectOption('In progress');
  await page.locator('#detail-owner').fill('Roads response team');
  await page.locator('#detail-note').fill('Inspection scheduled; verify repair after site visit.');
  await page.locator('#save-case').click();
  assert.equal(await page.locator('#detail-status').inputValue(), 'In progress');

  const civicDownloadPromise = page.waitForEvent('download');
  await page.locator('#export-csv').click();
  const civicDownload = await civicDownloadPromise;
  assert.equal(civicDownload.suggestedFilename(), 'civicsignal-priority-queue.csv');

  const civicCsv = Buffer.from('id,description,ward\nA,Blocked storm drain near school,North\nB,Overflowing garbage collection point,South');
  await page.locator('#csv-file').setInputFiles({ name: 'civic-reports.csv', mimeType: 'text/csv', buffer: civicCsv });
  await page.waitForFunction(() => document.querySelector('#metric-total')?.textContent === '2');
  assert.equal(await page.locator('#metric-total').textContent(), '2', 'CSV import should replace the civic sample with imported rows');

  await page.setViewportSize({ width: 390, height: 844 });
  const civicOverflow = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    offenders: [...document.querySelectorAll('body *')].map(element => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return { tag: element.tagName, id: element.id, className: typeof element.className === 'string' ? element.className : '', left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width), position: style.position, overflow: style.overflow };
    }).filter(item => item.width > 0 && item.right > window.innerWidth + 1 && item.position !== 'fixed').slice(0, 12)
  }));
  assert.equal(civicOverflow.document > civicOverflow.viewport, false, `CivicSignal mobile overflow: ${JSON.stringify(civicOverflow)}`);

  await page.goto(`${origin}/labs/gridwatch/`, { waitUntil: 'domcontentloaded' });
  await page.locator('#total').waitFor();
  await page.waitForFunction(() => document.querySelector('#total')?.textContent !== '—');
  assert.match(await page.locator('#total').textContent(), /kWh/, 'GridWatch should render total consumption');
  assert.ok(Number(await page.locator('#anomalies').textContent()) >= 3, 'GridWatch should detect the injected sample spikes');
  await page.waitForFunction(() => document.querySelectorAll('#forecast-bars .forecast-item').length === 12, null, { timeout: 8000 });
  assert.equal(await page.locator('#forecast-bars .forecast-item').count(), 12, 'GridWatch should render a 24-hour outlook in 2-hour display bins');
  assert.ok(await page.locator('#chart-lines path').count() >= 3, 'GridWatch should render actual, baseline and forecast curves');

  await page.locator('#target-reduction').evaluate(element => { element.value = '35'; element.dispatchEvent(new Event('input', { bubbles: true })); });
  assert.equal(await page.locator('#target-label').textContent(), '35%');
  await page.locator('#hour-profile .hour-cell').first().click();
  assert.match(await page.locator('#hour-detail').textContent(), /UTC.*readings/);
  await page.locator('#alert-rows tr').first().click();
  assert.equal(await page.locator('#interval-detail').isVisible(), true);
  await page.locator('#threshold').selectOption('3');
  assert.ok(Number(await page.locator('#anomalies').textContent()) >= 3, 'Lower threshold should preserve or increase detected anomalies');

  const energyDownloadPromise = page.waitForEvent('download');
  await page.locator('#export-csv').click();
  const energyDownload = await energyDownloadPromise;
  assert.equal(energyDownload.suggestedFilename(), 'gridwatch-anomalies.csv');

  const telemetryRows = Array.from({ length: 24 }, (_, index) =>
    `${new Date(Date.UTC(2026, 0, 1, index)).toISOString()},${(3000 + index * 20).toFixed(2)},East,Wh`
  );
  const telemetryCsv = Buffer.from(['timestamp,value,site,unit', ...telemetryRows].join('\n'));
  await page.locator('#file').setInputFiles({ name: 'meter.csv', mimeType: 'text/csv', buffer: telemetryCsv });
  await page.waitForFunction(() => document.querySelector('#notice')?.textContent.includes('Imported 24 valid readings'));
  assert.match(await page.locator('#total').textContent(), /kWh/, 'GridWatch should accept a valid telemetry CSV');
  assert.equal(await page.locator('#site-filter').inputValue(), 'all');
  await page.locator('#site-filter').selectOption({ label: 'East' });
  assert.match(await page.locator('#total').textContent(), /[7-9][0-9]\.\d kWh/, 'Wh values should be normalized to kWh before analysis');
  assert.match(await page.locator('#quality-sites').textContent(), /1 meter/);

  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false, 'GridWatch should not create page-level horizontal overflow on mobile');

  // Portfolio entry shell and studio visual-system / responsive-navigation checks.
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'), '#17191b', 'Root entry should use graphite browser chrome');
  assert.ok((await page.locator('iframe[title*="interactive 3D portfolio"]').getAttribute('src')).includes('sitepeel-first-screen-20261220'), 'Root entry should load the cache-busted graphite studio');
  assert.equal(await page.locator('body').evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(21, 23, 25)');
  assert.equal(await page.locator('meta[property="og:image"]').getAttribute('content'), 'https://damnsunnyy.github.io/Portfolio/assets/portfolio-preview.svg', 'Social preview metadata should point to the checked-in portfolio artwork');
  const studioResponse = await page.goto(`${origin}/buildroom/`, { waitUntil: 'domcontentloaded' });
  const studioMarkup = await studioResponse.text();
  assert.ok(studioMarkup.includes('class="loading-mark"'), 'The original SM loading mark must remain in the loader markup');
  await page.locator('#experience').waitFor();
  assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'), '#17191b');
  assert.equal(await page.locator('link[href*="graphite-studio.css"]').evaluate(link => Boolean(link.sheet && link.sheet.cssRules.length > 0)), true, 'Graphite theme stylesheet should load');
  assert.equal(await page.locator('link[href*="portfolio-depth.css"]').evaluate(link => Boolean(link.sheet && link.sheet.cssRules.length > 0)), true, 'Portfolio 2.5D visual layer should load');
  assert.equal(await page.locator('.scene-title').count(), 1, 'Studio must retain one introduction overlay');
  assert.equal(await page.locator('.scene-title').isVisible(), true, 'Studio introduction should be visible in overview');
  const heroCopy = await page.locator('.scene-title').textContent();
  for (const phrase of ['Offline AI.', 'Local-first tools.', 'Sana', 'ApplyDesk']) assert.ok(heroCopy.includes(phrase), `First screen must include ${phrase}`);
  const featuredCopy = await page.locator('#selected-work').textContent();
  for (const phrase of ['Sana', 'ApplyDesk', 'Dog Breed Recognition', '82.26% top-1 accuracy', '81.22% macro F1', '[OWNER: confirm outcomes']) assert.ok(featuredCopy.includes(phrase), `Selected work must retain ${phrase}`);
  assert.equal(await page.locator('#selected-work .featured-card').count(), 8, 'Selected work should show the eight authored case studies');
  assert.equal(await page.locator('#selected-work .featured-card-sana').count(), 1, 'Sana must be the lead case study');
  assert.equal(await page.locator('#selected-work .featured-card-applydesk').count(), 1, 'ApplyDesk must be the second owner-confirmed case study');
  assert.equal(await page.locator('.proof-strip').count(), 0, 'The old row of unsupported headline metrics must be removed');
  assert.equal(await page.locator('.portfolio-intro .availability-row').count(), 1, 'The next-role criteria must be explicit');
  assert.equal(await page.locator('#all-work').isVisible(), true, 'The searchable project index must remain');
  assert.equal(await page.locator('#approach').isVisible(), true, 'The engineering approach section must remain');
  assert.equal(await page.locator('#background').isVisible(), true, 'Education and experience must remain');
  assert.equal(await page.locator('#contact').isVisible(), true, 'Contact links must remain');
  const brokenAnchors = await page.locator('.portfolio-content a').evaluateAll(links => links.filter(link => !link.getAttribute('href') || link.getAttribute('href') === '#').map(link => link.outerHTML));
  assert.deepEqual(brokenAnchors, [], 'Every portfolio link must have a destination');
  assert.equal(await page.locator('.portfolio-content').evaluate(element => getComputedStyle(element).backdropFilter), 'none', 'Portfolio content must not use frosted glass');
  assert.equal(await page.locator('.scene-title .scene-work-link').getAttribute('href'), '#selected-work', 'The first-screen action should lead to selected work');
  assert.equal(await page.locator('.scene-title .scene-work-link').evaluate(element => element.getBoundingClientRect().height >= 44), true, 'The main action must meet the 44px touch target');
  assert.equal(await page.locator('.scene-title').evaluate(element => getComputedStyle(element).backdropFilter), 'none', 'The first-screen panel must be solid, not frosted glass');
  assert.equal(await page.locator('.scene-title h1').evaluate(element => getComputedStyle(element).fontFamily.includes('Fira Sans Condensed')), true, 'The headline must use Fira Sans Condensed');
  assert.equal(await page.locator('.interaction-hint').isVisible(), true, 'Studio should explain the room interaction');
  assert.equal(await page.locator('.room-nav [data-focus="overview"]').count(), 1);
  assert.equal(await page.locator('.room-nav [data-focus="leftScreen"]').count(), 1);
  assert.equal(await page.locator('.room-nav [data-focus="rightScreen"]').count(), 1);
  assert.equal(await page.locator('.top-actions a[href="resume.html"]').isVisible(), true, 'Résumé action should remain available');
  await page.waitForFunction(() => window.__studioHasRendered === true || document.querySelector('#fallback')?.hidden === false, null, { timeout: 12000 });
  const studioRendered = await page.evaluate(() => window.__studioHasRendered === true);
  mkdirSync('artifacts', { recursive: true });
  await page.screenshot({ path: 'artifacts/portfolio-desktop.png', fullPage: false });
  await page.screenshot({ path: 'artifacts/portfolio-full-desktop.png', fullPage: true });
  const featuredCard = page.locator('.featured-card').first();
  await featuredCard.scrollIntoViewIfNeeded();
  const cardBounds = await featuredCard.boundingBox();
  await page.mouse.move(cardBounds.x + cardBounds.width * 0.9, cardBounds.y + cardBounds.height * 0.2);
  assert.notEqual(await featuredCard.evaluate(element => element.style.getPropertyValue('--card-tilt-y')), '', 'Desktop featured cards should respond to pointer movement');
  await page.mouse.move(5, 5);
  assert.equal(await featuredCard.evaluate(element => element.style.getPropertyValue('--card-tilt-y')), '0deg', 'Featured card tilt should reset when the pointer leaves');
  await page.evaluate(() => window.scrollTo(0, 0));
  if (studioRendered) {
    await page.locator('body').click({ position: { x: 700, y: 500 } });
    await page.keyboard.press('3');
    assert.equal(await page.locator('.room-nav [data-focus="rightScreen"]').getAttribute('class').then(value => value?.includes('active')), true, 'Keyboard shortcut 3 should focus Projects');
    await page.keyboard.press('r');
    assert.equal(await page.locator('.room-nav [data-focus="overview"]').getAttribute('class').then(value => value?.includes('active')), true, 'R should restore the overview camera');
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'artifacts/portfolio-mobile.png', fullPage: false });
  await page.screenshot({ path: 'artifacts/portfolio-full-mobile.png', fullPage: true });
  const portfolioMobile = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    dockOverflow: getComputedStyle(document.querySelector('.room-nav')).overflowX,
    resumeVisible: Boolean(document.querySelector('.top-actions a[href="resume.html"]')?.getClientRects().length),
    hiddenSocialShortcuts: [...document.querySelectorAll('.room-nav a[href*="github.com"],.room-nav a[href*="linkedin.com"]')].every(link => getComputedStyle(link).display === 'none')
  }));
  assert.equal(portfolioMobile.document > portfolioMobile.viewport, false, `Portfolio mobile horizontal overflow: ${JSON.stringify(portfolioMobile)}`);
  assert.equal(portfolioMobile.body > portfolioMobile.viewport, false, `Portfolio body overflow: ${JSON.stringify(portfolioMobile)}`);
  assert.equal(portfolioMobile.dockOverflow, 'auto', 'Mobile navigation should use its own horizontally scrollable dock');
  assert.equal(portfolioMobile.resumeVisible, true, 'Résumé should remain available in the mobile header');
  assert.equal(portfolioMobile.hiddenSocialShortcuts, true, 'Secondary social links should not crowd the mobile dock');

  assert.deepEqual(pageErrors, [], `Browser runtime errors: ${pageErrors.join('; ')}`);
  process.stdout.write('Browser smoke tests passed: CivicSignal case management and bulk operations; GridWatch meter segmentation, unit normalization, interval drilldown, load-shape exploration, scenario planning, exports, charts, and mobile overflow.\n');
} finally {
  await browser.close();
}
