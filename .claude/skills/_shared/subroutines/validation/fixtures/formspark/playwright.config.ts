import { defineConfig } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// This config compiles to CommonJS (this dir has no type:module): top-level
// await and import.meta cannot load, and Playwright's require hook CJS-compiles
// .mjs imports, so a synchronous child imports the helper and registers the
// run-tag reaper keyed to this runner's pid. The owner key always re-mints to
// this pid (an inherited key names an ancestor, never this lane's runner).
// Consumer repos copy this fixture without _shared: when the helper is absent
// the config still loads and launchOptions.env carries process.env only.
const helperPath = process.env.TAMDOMA_BROWSER_HELPER ?? path.join(__dirname, '../../../../libraries/browser-owner/index.mjs');
let launchOptionsEnv: () => Record<string, string> | undefined;
if (existsSync(helperPath)) {
  const ownerKey = `${process.pid}.${randomUUID()}`;
  const child = spawnSync(process.execPath, [
    '--input-type=module',
    '--eval',
    'const h = await import(process.env.TAMDOMA_HELPER_URL); h.ensureRunOwner(); console.log(JSON.stringify(h.launchOptionsEnv()));',
  ], {
    env: {
      ...process.env,
      TAMDOMA_HELPER_URL: pathToFileURL(helperPath).href,
      TAMDOMA_RUN_ID: process.env.TAMDOMA_RUN_ID ?? `${process.pid}.${randomUUID()}`,
    },
    encoding: 'utf8',
  });
  if (child.status !== 0) {
    throw new Error(`browser-owner helper failed (${child.status}): ${String(child.stderr).trim()}`);
  }
  launchOptionsEnv = () => ({ ...JSON.parse(child.stdout), TAMDOMA_BROWSER_OWNER: ownerKey });
}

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
    launchOptions: {
      env: { ...process.env, ...launchOptionsEnv?.() }
    },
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
