import { defineConfig } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const helperPath = process.env.TAMDOMA_BROWSER_HELPER ?? fileURLToPath(new URL('../../../_shared/libraries/browser-owner/index.mjs', import.meta.url));
const { ensureBrowserOwner, launchOptionsEnv } = await import(pathToFileURL(helperPath).href);
ensureBrowserOwner();
// Playwright launches browsers with the runner's environ; alias the
// run tag onto process.env since use.launchOptions.env is not
// forwarded to the browser process by this playwright version.
if (process.env.TAMDOMA_RUN_ID) process.env.TAMDOMA_BROWSER_RUN = process.env.TAMDOMA_RUN_ID;

const MPA_BASE_URL = process.env.MPA_BASE_URL ?? (() => { throw new Error('MPA_BASE_URL is required: playwright config needs the allocated URL its runner serves on 127.0.0.1:0') })();

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: MPA_BASE_URL,
    trace: process.env.TAMDOMA_DIAGNOSTIC_RERUN === '1' ? 'on' : 'off',
    video: 'off',
    launchOptions: {
      channel: 'chromium',
      ignoreDefaultArgs: ['--disable-back-forward-cache'],
      env: { ...process.env, ...launchOptionsEnv() },
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
  timeout: 30 * 1000,
  expect: {
    timeout: 5 * 1000,
  },
});
