import { defineConfig } from '@playwright/test';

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
    trace: 'on',
    video: 'off',
    launchOptions: {
      channel: 'chromium',
      ignoreDefaultArgs: ['--disable-back-forward-cache'],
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
