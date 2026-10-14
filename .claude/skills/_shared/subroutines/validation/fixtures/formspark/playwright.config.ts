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
    trace: 'on',
    video: 'off',
    screenshot: 'only-on-failure'
  },
  projects: [
    {
      name: 'chromium'
    }
  ],
  timeout: 30 * 1000,
  expect: {
    timeout: 5 * 1000
  }
});
