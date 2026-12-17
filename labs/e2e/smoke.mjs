import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin = process.env.PORTFOLIO_TEST_ORIGIN ?? 'http://127.0.0.1:4173';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
const pageErrors = [];
page.on('pageerror', error => { pageErrors.push(error.stack || error.message); process.stderr.write('BROWSER PAGE ERROR: '+(error.stack || error.message)+'\\n'); });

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

  assert.deepEqual(pageErrors, [], `Browser runtime errors: ${pageErrors.join('; ')}`);
  process.stdout.write('Browser smoke tests passed: CivicSignal case management and bulk operations; GridWatch meter segmentation, unit normalization, interval drilldown, load-shape exploration, scenario planning, exports, charts, and mobile overflow.\n');
} finally {
  await browser.close();
}
