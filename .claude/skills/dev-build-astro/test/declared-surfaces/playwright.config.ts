import { defineConfig } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const helperPath = process.env.TAMDOMA_BROWSER_HELPER ?? fileURLToPath(new URL('../../../_shared/libraries/browser-owner/index.mjs', import.meta.url));
const { ensureBrowserOwner, launchOptionsEnv } = await import(pathToFileURL(helperPath).href);
ensureBrowserOwner();
// Playwright launches browsers with the runner's environ; alias the
// run tag onto process.env since use.launchOptions.env is not
// forwarded to the browser process by this playwright version.
if (process.env.TAMDOMA_RUN_ID) process.env.TAMDOMA_BROWSER_RUN = process.env.TAMDOMA_RUN_ID;

export default defineConfig({
  testDir: '.',
  testMatch: 'e2e.spec.ts',
  workers: 1,
  reporter: [['list']],
  use: {
    launchOptions: {
      env: { ...process.env, ...launchOptionsEnv() }
    },
    trace: process.env.TAMDOMA_DIAGNOSTIC_RERUN === '1' ? 'on' : 'off'
  },
  projects: [{ name: 'chromium' }]
});
