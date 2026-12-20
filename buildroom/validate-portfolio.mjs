import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { projects } from './portfolio-data.js';

const index = await readFile(new URL('./index.html', import.meta.url), 'utf8');
const root = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const depthCss = await readFile(new URL('./portfolio-depth.css', import.meta.url), 'utf8');
const preview = await readFile(new URL('../assets/portfolio-preview.svg', import.meta.url), 'utf8');
const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');

assert.ok(projects.length >= 27, `Expected at least 27 project entries, found ${projects.length}`);
const names = projects.map((project) => project.name);
assert.equal(new Set(names).size, names.length, 'Project names must be unique');

for (const project of projects) {
  assert.ok(project.name?.trim(), 'Every project needs a name');
  assert.ok(project.area?.trim(), `${project.name} needs a category`);
  assert.ok(project.description?.trim(), `${project.name} needs a description`);
  assert.ok(/^https:\/\//.test(project.repo), `${project.name} needs an HTTPS source URL`);
  if (project.live) assert.ok(/^https:\/\//.test(project.live), `${project.name} has a non-HTTPS live URL`);
}

const localFirst = projects.filter((project) => project.area === 'Local-first');
assert.equal(localFirst.length, 7, `Expected seven Local-first apps, found ${localFirst.length}`);

const applyDesk = projects.find((project) => project.name === 'Apply Desk');
assert.ok(applyDesk, 'Apply Desk must remain in the project directory');
assert.equal(applyDesk.live, '', 'Do not publish an ApplyDesk live link while its demo is under maintenance');

for (const required of [
  '../labs/civicsignal/index.html',
  '../labs/civicsignal/styles.css',
  '../labs/civicsignal/app.js',
  '../labs/civicsignal/core.mjs',
  '../labs/civicsignal/README.md',
  '../labs/civicsignal/tests/core.test.mjs',
  '../labs/gridwatch/index.html',
  '../labs/gridwatch/styles.css',
  '../labs/gridwatch/app.js',
  '../labs/gridwatch/core.mjs',
  '../labs/gridwatch/README.md',
  '../labs/gridwatch/tests/core.test.mjs',
  '../labs/e2e/package.json',
  '../labs/e2e/smoke.mjs',
]) await access(new URL(required, import.meta.url));

for (const image of [
  '../assets/project-captures/civicsignal.svg',
  '../assets/project-captures/gridwatch.svg',
  '../assets/project-captures/modelbench.jpg',
  '../assets/project-captures/applydesk-live.png',
  '../assets/project-captures/dog-breed-recall.jpg',
  '../assets/project-captures/echo-dashboard.jpg',
  '../assets/project-captures/sitesentry.jpg',
  '../assets/project-captures/runscope-live.jpg',
  '../assets/Shubham-Meghani-Resume-2026.pdf',
  './portfolio-depth.css',
  './sitepeel-rest.css',
  '../assets/portfolio-preview.svg',
]) {
  await access(new URL(image, import.meta.url));
}

for (const contract of [
  'id="selected-work"',
  'id="all-work"',
  'id="project-search"',
  'id="project-filters"',
  'id="project-grid"',
  'id="contact"',
  'portfolio-sections.js',
  'aria-live="polite"',
  'Skip to projects and contact',
]) assert.ok(index.includes(contract), `Missing portfolio page contract: ${contract}`);

assert.ok(root.includes('buildroom/?v=sitepeel-first-screen-20261220'), 'Root page must load the current graphite studio document');
assert.ok(root.includes('/assets/portfolio-preview.svg') && !root.includes('neon-studio.svg'), 'Root social preview metadata must use the checked-in preview asset');
assert.ok(readme.includes('assets/portfolio-preview.svg') && readme.includes('runtime%20checks'), 'Repository README must display the custom preview and dynamic workflow badges');
assert.ok(readme.includes('Apply Desk') && readme.includes('public demo is currently under maintenance'), 'README must not promote the Apply Desk demo while it is under maintenance');
assert.ok(!readme.includes('Open the standalone [Apply Desk live app]'), 'README must not claim Apply Desk has a working public demo');
assert.equal((root.match(/portfolio-preview\.svg/g) || []).length, 2, 'Open Graph and Twitter preview metadata must both reference the checked-in asset');
assert.ok(preview.includes('<title') && preview.includes('<desc') && preview.includes('viewBox=\"0 0 1200 630\"'), 'Social preview must have accessible metadata and 1200×630 dimensions');
assert.ok(index.includes('portfolio-depth.css?v=visual-quality-20261218'), 'Studio must load the portfolio depth layer');
assert.ok(depthCss.includes('prefers-reduced-motion:reduce') && depthCss.includes('rotateY(var(--card-tilt-y'), 'Portfolio depth layer must support motion preferences and 3D card tilt');
assert.ok(root.includes('theme-color\" content=\"#17191b\"'), 'Root page browser chrome must use the graphite theme');
assert.ok(index.includes('graphite-studio.css?v=graphite-20261218'), 'Studio page must load the graphite visual system');
assert.ok(index.includes('theme-color\" content=\"#17191b\"'), 'Studio page browser chrome must use the graphite theme');
assert.ok(index.includes('Software built close to the problem.'), 'The redesigned editorial introduction must be present');
assert.ok(index.includes('Paid remote fresher or junior roles'), 'The owner-approved role preferences must be visible');
assert.ok(index.includes('<h3>Sana</h3>') && index.includes('<h3>ApplyDesk</h3>'), 'The two owner-confirmed lead projects must be featured');
assert.ok(index.includes('82.26% top-1 accuracy and 81.22% macro F1'), 'Dog Breed Recognition metrics must remain exact');
assert.ok(index.includes('[OWNER: confirm outcomes and personal contribution for the remaining case studies.]'), 'Unconfirmed case-study outcomes must remain explicitly marked');
assert.ok(index.includes('sitepeel-rest.css?v=20261220-1'), 'The full-page Sitepeel design layer must load');
assert.ok(!index.includes('class="proof-strip"'), 'The unsourced headline metric strip must be removed');
console.log(`Portfolio validation passed: ${projects.length} projects, ${localFirst.length} Local-first apps, featured media, résumé, and page contracts.`);
