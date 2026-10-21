// Shared headless-Chromium runner for kit/fixtures/motion-runtime fixtures.
// Serves the kit directory over HTTP (ES modules need it), runs each fixture,
// records a Playwright trace per fixture under a per-run os.tmpdir() root.

const assert = require('node:assert');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('@playwright/test');
const { launchTestBrowser } = require('../../_shared/libraries/browser-owner/index.mjs');

const ANIMATED = '[data-animate]';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

function opacities(page) {
  return page.$$eval(ANIMATED, (els) => els.map((el) => getComputedStyle(el).opacity));
}

function armedCount(page) {
  return page.$$eval(ANIMATED, (els) => els.filter((el) => el.hasAttribute('data-motion-armed')).length);
}

const FIXTURES = [
  {
    name: 'stagger',
    async check(page) {
      const delays = await page.$$eval(ANIMATED, (els) =>
        els.map((el) => el.style.getPropertyValue('--motion-delay')));
      assert.deepStrictEqual(delays, ['0ms', '40ms', '80ms', '250ms'],
        '--motion-delay must be index * --motion-stagger-step, data-delay kept verbatim');
      assert.strictEqual(await armedCount(page), 4, 'all elements armed');
    },
  },
  {
    name: 'first-paint',
    // dev-build-astro only: its observer reveals in-viewport elements at init
    // instead of arming them. The dev-create-pitch copy keeps the old
    // arm-everything behavior and has no first-paint fixture.
    skills: ['dev-build-astro'],
    async check(page) {
      const hero = await page.$('h1[data-animate]');
      assert.strictEqual(await hero.evaluate((el) => el.hasAttribute('data-motion-armed')), false,
        'in-viewport element must never be armed');
      assert.strictEqual(await hero.evaluate((el) => el.classList.contains('motion-visible')), true,
        'in-viewport element must be revealed at init');
      assert.strictEqual(await hero.evaluate((el) => getComputedStyle(el).opacity), '1',
        'in-viewport element must be visible at init');
      assert.strictEqual(await hero.evaluate((el) => getComputedStyle(el).transform), 'none',
        'in-viewport element must carry no reveal offset at init');
      const low = await page.$('#low');
      assert.strictEqual(await low.evaluate((el) => el.hasAttribute('data-motion-armed')), true,
        'below-fold element must still arm');
      // arming transitions opacity 1 -> 0 (pre-existing behavior); wait for
      // the armed state instead of asserting it instantly.
      await page.waitForFunction((el) => getComputedStyle(el).opacity === '0', low);
      // center the element: a minimal scrollIntoView leaves it below the
      // observer's -10% bottom rootMargin line at the document bottom.
      await low.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await page.waitForFunction((el) => getComputedStyle(el).opacity === '1', low);
    },
  },
  {
    name: 'js-disabled',
    contextOptions: { javaScriptEnabled: false },
    async check(page) {
      assert.deepStrictEqual(await opacities(page), ['1', '1', '1'],
        'all [data-animate] must be visible without JS');
      assert.strictEqual(await armedCount(page), 0, 'no arming without JS');
    },
  },
  {
    name: 'reduced-motion',
    contextOptions: { reducedMotion: 'reduce' },
    async check(page) {
      assert.deepStrictEqual(await opacities(page), ['1', '1', '1'],
        'all [data-animate] must be visible under reduced motion');
      const visible = await page.$$eval(ANIMATED, (els) =>
        els.filter((el) => el.classList.contains('motion-visible')).length);
      assert.strictEqual(visible, 3, 'reduced motion reveals all elements');
      assert.strictEqual(await armedCount(page), 0, 'reduced motion skips arming');
    },
  },
  {
    name: 'init-failure',
    async check(page) {
      assert.strictEqual(await page.evaluate(() => window.__initThrew), true,
        'sabotaged init must throw');
      assert.strictEqual(await armedCount(page), 0,
        'failed init must remove data-motion-armed');
      assert.deepStrictEqual(await opacities(page), ['1', '1', '1', '1'],
        'all [data-animate] must be visible after init failure');
    },
  },
];

function createServer(rootDir) {
  return http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url || '/', 'http://127.0.0.1').pathname);
    const file = path.join(rootDir, pathname.replace(/^\/+/, ''));
    if (!file.startsWith(rootDir + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' })
      .end(fs.readFileSync(file));
  });
}

async function runMotionRuntimeFixtures(kitDir) {
  const resultsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-runtime-results-'));
  process.on('exit', () => fs.rmSync(resultsDir, { recursive: true, force: true }));

  const server = createServer(kitDir);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const baseUrl = 'http://127.0.0.1:' + server.address().port;

  const browser = await launchTestBrowser(chromium, { channel: 'chromium', headless: true });
  let failures = 0;
  try {
    const skillName = path.basename(path.dirname(kitDir));
    for (const fixture of FIXTURES) {
      if (fixture.skills && !fixture.skills.includes(skillName)) continue;
      const context = await browser.newContext(fixture.contextOptions || {});
      await context.tracing.start({ screenshots: true, snapshots: true });
      const page = await context.newPage();
      const fixtureFile = path.join(kitDir, 'fixtures', 'motion-runtime', fixture.name + '.html');
      try {
        if (!fs.existsSync(fixtureFile)) {
          throw new Error('fixture file missing: ' + fixtureFile);
        }
        await page.goto(baseUrl + '/fixtures/motion-runtime/' + fixture.name + '.html', { waitUntil: 'load' });
        await fixture.check(page);
        console.log('[PASS] motion-runtime/' + fixture.name);
      } catch (error) {
        failures += 1;
        console.error('[FAIL] motion-runtime/' + fixture.name + ': ' + error.message);
      } finally {
        await context.tracing.stop({ path: path.join(resultsDir, fixture.name + '-trace.zip') });
        await context.close();
      }
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
  console.log('motion-runtime traces: ' + resultsDir);
  return failures === 0 ? 0 : 1;
}

module.exports = { runMotionRuntimeFixtures };
