import { defineConfig } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const helperPath = process.env.TAMDOMA_BROWSER_HELPER ?? fileURLToPath(new URL('../../../_shared/libraries/browser-owner/index.mjs', import.meta.url));
const { ensureBrowserOwner, launchOptionsEnv } = await import(pathToFileURL(helperPath).href);
ensureBrowserOwner();
if (process.env.TAMDOMA_RUN_ID) process.env.TAMDOMA_BROWSER_RUN = process.env.TAMDOMA_RUN_ID;

const GA4_CLICK_BASE_URL = process.env.GA4_CLICK_BASE_URL ?? (() => { throw new Error('GA4_CLICK_BASE_URL is required: playwright config needs the URL its runner serves on 127.0.0.1:0') })();

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: GA4_CLICK_BASE_URL,
    launchOptions: {
      env: { ...process.env, ...launchOptionsEnv() },
    },
    trace: 'on',
    video: 'off',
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
