import { defineConfig } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const helperPath = process.env.TAMDOMA_BROWSER_HELPER ?? fileURLToPath(new URL('../../../_shared/libraries/browser-owner/index.mjs', import.meta.url));
const { ensureBrowserOwner, launchOptionsEnv } = await import(pathToFileURL(helperPath).href);
ensureBrowserOwner();

export default defineConfig({
  testDir: '.',
  testMatch: 'e2e.spec.ts',
  workers: 1,
  reporter: [['list']],
  use: {
    launchOptions: {
      env: { ...process.env, ...launchOptionsEnv() }
    }
  },
  projects: [{ name: 'chromium' }]
});
