import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: 'formspark.spec.ts',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  preserveOutput: 'always',
  outputDir: 'test-results',
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:8123',
    trace: 'on',
    video: 'off',
    screenshot: 'only-on-failure'
  },
  projects: [
    {
      name: 'chromium'
    }
  ],
  webServer: {
    command: 'node serve.mjs',
    url: 'http://127.0.0.1:8123',
    reuseExistingServer: false,
    timeout: 10 * 1000
  },
  timeout: 30 * 1000,
  expect: {
    timeout: 5 * 1000
  }
});
