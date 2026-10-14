import { defineConfig } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// This config compiles to CommonJS (this dir has no type:module): top-level
// await and import.meta cannot load, and Playwright's require hook CJS-compiles
// .mjs imports, so a synchronous child imports the helper and registers the
// run-tag reaper keyed to this runner's pid. The owner key always re-mints to
// this pid (an inherited key names an ancestor, never this lane's runner).
const helperPath = process.env.TAMDOMA_BROWSER_HELPER ?? path.join(__dirname, '../../../skills/_shared/libraries/browser-owner/index.mjs');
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
const launchOptionsEnv = () => ({ ...JSON.parse(child.stdout), TAMDOMA_BROWSER_OWNER: ownerKey });

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.mjs',
  workers: 1,
  reporter: [['list']],
  use: {
    launchOptions: {
      env: { ...process.env, ...launchOptionsEnv() }
    }
  },
  projects: [{ name: 'chromium' }]
});
