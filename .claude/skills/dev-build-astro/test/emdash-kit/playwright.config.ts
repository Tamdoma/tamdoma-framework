import { defineConfig } from '@playwright/test';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

// This config compiles to CommonJS (this dir has no type:module): top-level
// await and import.meta cannot load, and Playwright's require hook CJS-compiles
// .mjs imports. The browser-owner reaper is spawned directly instead: it
// watches this runner's pid (which loads this config) and SIGKILLs every
// process carrying the tag when the runner dies for any reason.
// Consumer repos copy this fixture without _shared: when the reaper is absent
// the config still loads and launchOptions.env carries process.env only.
const reaperPath = process.env.TAMDOMA_BROWSER_HELPER
  ? path.join(path.dirname(process.env.TAMDOMA_BROWSER_HELPER), 'reaper.mjs')
  : path.join(__dirname, '../../../_shared/libraries/browser-owner/reaper.mjs');
let launchOptionsEnv: () => Record<string, string> = () => ({});
if (existsSync(reaperPath)) {
  // Mirror ensureBrowserOwner(): the lane re-keys the owner tag to this
  // runner's pid and watches only that tag; the RUN tag is watched by the
  // run owner's own reaper (spawned by ensureRunOwner), never by lanes.
  const ownerKey = `${process.pid}.${randomUUID()}`;
  const runKey = process.env.TAMDOMA_RUN_ID;
  const stat = readFileSync(`/proc/${process.pid}/stat`, 'utf8');
  const starttime = stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19];
  spawn(process.execPath, [reaperPath, String(process.pid), starttime, 'TAMDOMA_BROWSER_OWNER', ownerKey], { detached: true, stdio: 'ignore' }).unref();
  process.env.TAMDOMA_BROWSER_OWNER = ownerKey;
  if (runKey) process.env.TAMDOMA_BROWSER_RUN = runKey;
  launchOptionsEnv = () => ({ TAMDOMA_BROWSER_OWNER: ownerKey, ...(runKey ? { TAMDOMA_BROWSER_RUN: runKey } : {}) });
}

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
