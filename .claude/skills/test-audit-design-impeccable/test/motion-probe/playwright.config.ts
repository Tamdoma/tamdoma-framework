import { defineConfig } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const helperPath = process.env.TAMDOMA_BROWSER_HELPER ?? fileURLToPath(new URL('../../../_shared/libraries/browser-owner/index.mjs', import.meta.url));
const { ensureBrowserOwner, launchOptionsEnv } = await import(pathToFileURL(helperPath).href);
ensureBrowserOwner();
// Playwright launches browsers with the runner's environ; alias the
// run tag onto process.env since use.launchOptions.env is not
// forwarded to the browser process by this playwright version.
if (process.env.TAMDOMA_RUN_ID) process.env.TAMDOMA_BROWSER_RUN = process.env.TAMDOMA_RUN_ID;

// One chromium worker at the probe's 360x800 viewport so Playwright-observed
// states are comparable with the blepsis probe records bit-for-bit.
export default defineConfig({
  testDir: '.',
  testMatch: 'motion-probe.spec.ts',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  preserveOutput: 'always',
  // Traces follow the runner's out-of-tree scratch dir so parallel repo
  // walks never observe them (merge F5); direct runs keep test-results/.
  outputDir: process.env.MOTION_PROBE_TEMP
    ? path.join(process.env.MOTION_PROBE_TEMP, 'test-results')
    : 'test-results',
  reporter: [['list']],
  use: {
    // baseURL comes from the fixture-server worker fixture (fixture-server.mjs).
    launchOptions: {
      env: { ...process.env, ...launchOptionsEnv() }
    },
    viewport: { width: 360, height: 800 },
    trace: process.env.TAMDOMA_DIAGNOSTIC_RERUN === '1' ? 'on' : 'off',
    video: 'off'
  },
  projects: [
    {
      name: 'chromium'
    }
  ],
  timeout: 60 * 1000,
  expect: {
    timeout: 10 * 1000
  }
});
