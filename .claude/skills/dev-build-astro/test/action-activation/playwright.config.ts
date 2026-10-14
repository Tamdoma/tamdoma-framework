import { defineConfig } from '@playwright/test';

const ACTION_BASE_URL = process.env.ACTION_BASE_URL ?? (() => { throw new Error('ACTION_BASE_URL is required: playwright config needs the allocated URL its runner serves on 127.0.0.1:0') })();

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: ACTION_BASE_URL,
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
