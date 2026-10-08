import { defineConfig } from '@playwright/test';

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
  outputDir: 'test-results',
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:8177',
    viewport: { width: 360, height: 800 },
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
    url: 'http://127.0.0.1:8177/reveal.html',
    reuseExistingServer: false,
    timeout: 10 * 1000
  },
  timeout: 60 * 1000,
  expect: {
    timeout: 10 * 1000
  }
});
