import { defineConfig } from '@playwright/test';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// This dir is type:module, so the config loads as ESM (import.meta.url
// supplies the dirname) and Playwright's require hook loads the .mjs
// helpers natively. The browser-owner reaper is spawned directly instead: it
// watches this runner's pid (which loads this config) and SIGKILLs every
// process carrying the tag when the runner dies for any reason.
// Consumer repos copy this fixture without _shared: when the reaper is absent
// the config still loads and launchOptions.env carries process.env only.
const reaperPath = process.env.TAMDOMA_BROWSER_HELPER
  ? path.join(path.dirname(process.env.TAMDOMA_BROWSER_HELPER), 'reaper.mjs')
  : path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../../libraries/browser-owner/reaper.mjs');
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

// upload.spec.ts drives repo-side files outside this fixture's copyable
// surface (the canonical _shared snippet, dev-cf-workers-deploy kit files,
// write-policy.ts). Consumer repos and copied fixture dirs (port-parallel)
// carry none of them, so the spec is discoverable only where its
// dependencies exist.
const uploadSpecDeps = [
  '../../../../libraries/formspark/upload-field.html',
  '../../../../../dev-cf-workers-deploy/kit/upload-worker.mjs',
  '../../../../../dev-cf-workers-deploy/kit/upload-settings.json',
  '../../../../libraries/csp/scripts/write-policy.ts',
].every((rel) => existsSync(path.join(path.dirname(fileURLToPath(import.meta.url)), rel)));

export default defineConfig({
  testDir: '.',
  testMatch: uploadSpecDeps ? '*.spec.ts' : 'formspark.spec.ts',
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
    trace: process.env.TAMDOMA_DIAGNOSTIC_RERUN === '1' ? 'on' : 'off',
    video: 'off'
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
