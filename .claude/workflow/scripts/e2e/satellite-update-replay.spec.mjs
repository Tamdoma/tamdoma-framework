// Satellite update-replay E2E (update-replay plan D8/D11). The run script's
// live step loads the redeployed page at its live URL in headless Chromium and
// asserts the refreshed text shipped. Trace is retained by the package
// script's --trace=on --output=<evidence>/e2e flags; no video is recorded.
//
// Env contract (writer: run-satellite-update-replay.ts):
//   SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR - absolute evidence dir (trace root is
//     <dir>/e2e, passed by the package script's --output flag)
//   SATELLITE_UPDATE_REPLAY_PAGE_JSON    - absolute path to
//     { live_url, expected_text }
// Run via: npm run test:e2e:satellite-update-replay

import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const evidenceDir = process.env.SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR;
const pageJsonPath = process.env.SATELLITE_UPDATE_REPLAY_PAGE_JSON;
if (evidenceDir === undefined || pageJsonPath === undefined) {
  throw new Error(
    'SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR and SATELLITE_UPDATE_REPLAY_PAGE_JSON are required; run via npm run test:e2e:satellite-update-replay',
  );
}
const contract = JSON.parse(readFileSync(pageJsonPath, 'utf8'));
if (typeof contract.live_url !== 'string' || typeof contract.expected_text !== 'string') {
  throw new Error('SATELLITE_UPDATE_REPLAY_PAGE_JSON must be { live_url, expected_text }');
}

// Console and page errors at error severity are defects. The favicon fetch is
// browser-chrome, not page-authored, so its console error is tolerated.
function watch(page) {
  const consoleErrors = [];
  const favicon = new URL('/favicon.ico', contract.live_url).href;
  page.on('console', (msg) => {
    const url = msg.location()?.url ?? '';
    if (msg.type() === 'error' && url !== favicon) consoleErrors.push(msg.text() + ' (' + url + ')');
  });
  page.on('pageerror', (err) => consoleErrors.push(String(err)));
  return consoleErrors;
}

test('updated page serves refreshed text', async ({ page }) => {
  const consoleErrors = watch(page);
  const res = await page.goto(contract.live_url);
  expect(res.status()).toBe(200);
  expect(await page.textContent('body')).toContain(contract.expected_text);
  expect(consoleErrors, 'console errors').toEqual([]);
});
