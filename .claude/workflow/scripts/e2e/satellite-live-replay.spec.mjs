// Satellite live-replay E2E (satellite-network-simplify plan C7/C9). Serves
// each replayed site dist plus the network STATUS.html over loopback via the
// shared serveStatic helper and asserts the shipped output behaves like a
// clean static site: real status codes, working internal links, a real 404
// page, no console errors, no _astro build marker, and one review block per
// site with a resolving evidence link.
//
// Env contract (writer: run-satellite-live-replay.ts):
//   SATELLITE_REPLAY_EVIDENCE_DIR - absolute evidence dir (trace root is
//     <dir>/e2e, passed by the package script's --output flag)
//   SATELLITE_REPLAY_SITES_JSON   - absolute path to
//     { sites: [{ site_id, dist_dir, depth2_path }], status_html }
// Run via: npm run test:e2e:satellite-live-replay

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { serveStatic } from '../../../skills/_shared/libraries/static-http.mjs';

const evidenceDir = process.env.SATELLITE_REPLAY_EVIDENCE_DIR;
const sitesJsonPath = process.env.SATELLITE_REPLAY_SITES_JSON;
if (evidenceDir === undefined || sitesJsonPath === undefined) {
  throw new Error(
    'SATELLITE_REPLAY_EVIDENCE_DIR and SATELLITE_REPLAY_SITES_JSON are required; run via npm run test:e2e:satellite-live-replay',
  );
}
const contract = JSON.parse(readFileSync(sitesJsonPath, 'utf8'));
if (!Array.isArray(contract.sites) || contract.sites.length === 0 || typeof contract.status_html !== 'string') {
  throw new Error('SATELLITE_REPLAY_SITES_JSON must be { sites: [{ site_id, dist_dir, depth2_path }], status_html }');
}
const sites = contract.sites;

const isInternal = (href) => href !== null && !href.startsWith('#') && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(href);

// Browser-chrome requests are not page-authored failures: the favicon fetch is
// implicit (serveStatic logs it out of band for the same reason) and the
// missing-path probe is the test's own deliberate 404 navigation. Everything
// else at console severity "error" or thrown at page scope is a defect.
function watch(page, toleratedUrls) {
  const consoleErrors = [];
  const astroUrls = [];
  page.on('console', (msg) => {
    const url = msg.location()?.url ?? '';
    if (msg.type() === 'error' && !toleratedUrls.has(url)) {
      consoleErrors.push(msg.text() + ' (' + url + ')');
    }
  });
  page.on('pageerror', (err) => consoleErrors.push(String(err)));
  page.on('response', (res) => {
    if (res.url().includes('_astro')) astroUrls.push(res.url());
  });
  return { consoleErrors, astroUrls };
}

for (const site of sites) {
  test('site ' + site.site_id, async ({ page }) => {
    const server = await serveStatic(site.dist_dir, null);
    const seen = new Set();
    const missingUrl = server.origin + '/missing-no-such-page';
    const { consoleErrors, astroUrls } = watch(page, new Set([server.origin + '/favicon.ico', missingUrl]));
    const followLinks = async () => {
      const hrefs = await page.$$eval('a[href]', (anchors) => anchors.map((a) => a.getAttribute('href')));
      for (const href of hrefs.filter(isInternal)) {
        const url = new URL(href, server.origin + '/').href;
        if (seen.has(url)) continue;
        seen.add(url);
        const res = await page.goto(url);
        expect(res.status(), 'internal link ' + href).toBe(200);
      }
    };
    try {
      const home = await page.goto(server.origin + '/');
      expect(home.status()).toBe(200);
      expect(await page.content()).not.toContain('_astro');
      await followLinks();

      const depth2 = await page.goto(server.origin + site.depth2_path);
      expect(depth2.status()).toBe(200);
      expect(await page.content()).not.toContain('_astro');
      await followLinks();

      const expected404 = readFileSync(path.join(site.dist_dir, '404.html'), 'utf8');
      const missing = await page.goto(missingUrl);
      expect(missing.status()).toBe(404);
      expect(await missing.text()).toBe(expected404);

      expect(astroUrls, '_astro requests').toEqual([]);
      expect(consoleErrors, 'console errors').toEqual([]);
    } finally {
      await server.close();
    }
  });
}

test('STATUS.html', async ({ page }) => {
  const statusRoot = path.dirname(contract.status_html);
  const server = await serveStatic(statusRoot, null);
  try {
    const res = await page.goto(server.origin + '/' + path.basename(contract.status_html));
    expect(res.status()).toBe(200);
    const reviews = page.locator('section[id$="-card-review"]');
    await expect(reviews).toHaveCount(sites.length);
    for (let i = 0; i < sites.length; i++) {
      const link = reviews.nth(i).locator('a[href]');
      const href = await link.getAttribute('href');
      expect(href, 'review ' + i + ' evidence link').toBeTruthy();
      const evidence = await page.request.get(new URL(href, server.origin + '/').href);
      expect(evidence.status(), 'evidence link ' + href).toBe(200);
    }
  } finally {
    await server.close();
  }
});
