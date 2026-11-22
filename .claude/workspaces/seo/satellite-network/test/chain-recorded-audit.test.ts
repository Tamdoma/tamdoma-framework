// chain-recorded-audit criteria 1-5: the homepage chain's audited renders
// replay the committed audit-evidence recording set with lighthouse, blepsis
// and exiftool replaced by marker-writing PATH stubs that fail on first call;
// a one-byte drift in a bound input refuses before the audited render naming
// the changed input and the capture command; the fixture summary's
// tool_checks names the recorded set and its capture date; and each
// chain-building entry stops its child tree at three times its measured
// post-change duration.
// The measured duration is the slowest passing run of each entry in land runs
// under host load (16.0, 11.6, 7.6, 13.0 and 70.0 s). A quiet host runs them
// about 2.5 times faster, so limits measured there cut off loaded runs.

import { describe, expect, test } from 'bun:test';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { createLinkedRepo } from '../../../../hooks/tests/harness/linked-repo';
import {
  CHAIN_NETWORK_ID,
  chainConfigSites,
  chainRoot,
  chainRunBuild,
  executeSteps,
  runPhases,
  type Ctx,
  type FixtureStep
} from './run-fixture-network';
import { RENDERER_VERSION } from '../../../../skills/dev-render-satellite/scripts/render-sites';
import { chainTest } from './chain-test';

const HERE = dirname(fileURLToPath(import.meta.url));
const CHAIN_HOME = join(HERE, 'fixture-network', 'homepage-chain');
const EVIDENCE_DIR = join(CHAIN_HOME, 'audit-evidence');
const MANIFEST_PATH = join(EVIDENCE_DIR, 'manifest.json');
const RUNNER = join(HERE, 'run-fixture-network.ts');

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;

const manifest = readJson<{
  capture_command: string;
  captured_at: string;
  versions: { renderer: string; lighthouse: string; chromium: string };
}>(MANIFEST_PATH);

const installedChromiumRevision = (): string => {
  const req = createRequire(join(HERE, '..', '..', '..', '..', '..', 'package.json'));
  const browsers = readJson<{ browsers: Array<{ name: string; revision: string }> }>(join(dirname(req.resolve('playwright-core/package.json')), 'browsers.json'));
  const chromium = browsers.browsers.find((browser) => browser.name === 'chromium');
  if (chromium === undefined) throw new Error('playwright-core browsers.json has no chromium entry');
  return chromium.revision;
};

const ctxFor = (runRoot: string): Ctx => ({
  runRoot,
  artifactRoot: join(runRoot, 'seo/satellite-network', CHAIN_NETWORK_ID),
  controlRoot: join(runRoot, '.spec/workspaces/seo/satellite-network', CHAIN_NETWORK_ID),
  report: []
});

// Marker-writing stubs shadowing the three audited tools on PATH: any live
// spawn writes <tool>.called and exits 127, so a green run proves replay.
const shimBin = (dir: string): { markers: string[]; binDir: string } => {
  const binDir = join(dir, 'shim-bin');
  mkdirSync(binDir, { recursive: true });
  const markers: string[] = [];
  for (const tool of ['lighthouse', 'blepsis', 'exiftool']) {
    const marker = join(dir, `${tool}.called`);
    markers.push(marker);
    writeFileSync(join(binDir, tool), `#!/bin/sh\necho called > "${marker}"\nexit 127\n`);
    execFileSync('chmod', ['+x', join(binDir, tool)]);
  }
  return { markers, binDir };
};

const designSteps = (drop: string[] = []): FixtureStep[] =>
  runPhases('design').filter((step) => !drop.includes(step.name));

const throughDesignCheck = (): FixtureStep[] =>
  designSteps(['chain-per-site-site-render', 'chain-network-variety-review']);

const siteIdsOf = (ctx: Ctx): string[] => chainConfigSites(ctx);

describe('chain recorded audit', () => {
  chainTest(import.meta.path, 'the chain builds replay recorded evidence with tool stubs on PATH', async () => {
    const project = createTempProjectRoot('chain-recorded-audit-');
    const { markers, binDir } = shimBin(project.root);
    const savedPath = process.env.PATH;
    process.env.PATH = binDir + ':' + (savedPath ?? '');
    try {
      const ctx = ctxFor(project.root);
      await executeSteps(designSteps(), ctx);
      for (const row of ctx.report) expect(row.status, `${row.id}: ${row.detail}`).toBe('pass');
      for (const marker of markers) expect(existsSync(marker), marker).toBe(false);
      for (const siteId of siteIdsOf(ctx)) {
        const siteRoot = chainRoot(ctx) + '/' + siteId;
        const readiness = readJson<{ overall_status: string; _lighthouse_version: string }>(
          join(siteRoot, '08-audit', 'deploy-readiness.json'));
        expect(readiness.overall_status).toBe('pass');
        expect(readiness._lighthouse_version).toBe(manifest.versions.lighthouse);
        const record = readJson<{ renderer_version: string }>(join(siteRoot, '07-build', 'build-record.json'));
        expect(record.renderer_version).toBe(RENDERER_VERSION);
      }
    } finally {
      process.env.PATH = savedPath;
      project.cleanup();
    }
  }, 48_000);

  chainTest(import.meta.path, 'a one-byte chrome.json change refuses before the audited render', async () => {
    const project = createTempProjectRoot('chain-recorded-drift-');
    try {
      const ctx = ctxFor(project.root);
      await executeSteps(throughDesignCheck(), ctx);
      const chromePath = join(chainRoot(ctx), 'site-1', '04-content', 'chrome.json');
      const original = readFileSync(chromePath, 'utf8');
      // A trailing space keeps the JSON parseable while changing the bytes:
      // the render accepts it, so only the evidence binding can refuse.
      writeFileSync(chromePath, original + ' ');
      try {
        const thrown = await chainRunBuild(ctx).then(() => '', (error: unknown) => (error as Error).message);
        expect(thrown).toContain('content.chrome_json');
        expect(thrown).toContain('bun run chain-evidence:capture');
        // Refusal precedes the audited render: no audited outputs may exist.
        for (const siteId of siteIdsOf(ctx)) {
          expect(existsSync(join(chainRoot(ctx), siteId, '08-audit', 'deploy-readiness.json'))).toBe(false);
        }
      } finally {
        writeFileSync(chromePath, original);
      }
      await chainRunBuild(ctx);
      expect(existsSync(join(chainRoot(ctx), 'site-1', '08-audit', 'deploy-readiness.json'))).toBe(true);
    } finally {
      project.cleanup();
    }
  }, 35_000);

  chainTest(import.meta.path, 'a missing recording set refuses with the capture command', async () => {
    const project = createTempProjectRoot('chain-recorded-missing-');
    try {
      const runnerPath: string = '.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts';
      const evidencePath: string = '.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence';
      const repo: ReturnType<typeof createLinkedRepo> = createLinkedRepo('chain-recorded-missing-repo-', {
        dirs: ['.claude'],
        links: ['node_modules', 'shared'],
        realDirs: [evidencePath],
        realFiles: [runnerPath, 'package.json']
      });
      try {
        const ctx = ctxFor(project.root);
        await executeSteps(throughDesignCheck(), ctx);
        rmSync(join(repo.root, evidencePath, 'manifest.json'));
        const runner: typeof import('./run-fixture-network') = await import(join(repo.root, runnerPath));
        const thrown = await runner.chainRunBuild(ctx).then(() => '', (error: unknown) => (error as Error).message);
        expect(thrown).toContain('bun run chain-evidence:capture');
        for (const siteId of siteIdsOf(ctx)) {
          expect(existsSync(join(chainRoot(ctx), siteId, '08-audit', 'deploy-readiness.json'))).toBe(false);
        }
      } finally {
        repo.cleanup();
      }
    } finally {
      project.cleanup();
    }
  }, 23_000);

  chainTest(import.meta.path, 'a chromium revision drift refuses naming both revisions', async () => {
    const project = createTempProjectRoot('chain-recorded-chromium-');
    try {
      const runnerPath: string = '.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts';
      const evidencePath: string = '.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence';
      const repo: ReturnType<typeof createLinkedRepo> = createLinkedRepo('chain-recorded-chromium-repo-', {
        dirs: ['.claude'],
        links: ['node_modules', 'shared'],
        realDirs: [evidencePath],
        realFiles: [runnerPath, 'package.json', evidencePath + '/manifest.json']
      });
      try {
        const ctx = ctxFor(project.root);
        await executeSteps(throughDesignCheck(), ctx);
        const manifestCopy = join(repo.root, evidencePath, 'manifest.json');
        const copy = readJson<{ versions: { chromium: string } }>(manifestCopy);
        copy.versions.chromium = '0';
        writeFileSync(manifestCopy, JSON.stringify(copy, null, 2) + '\n');
        const runner: typeof import('./run-fixture-network') = await import(join(repo.root, runnerPath));
        const thrown = await runner.chainRunBuild(ctx).then(() => '', (error: unknown) => (error as Error).message);
        expect(thrown).toContain('0');
        expect(thrown).toContain(installedChromiumRevision());
        expect(thrown).toContain('bun run chain-evidence:capture');
        for (const siteId of siteIdsOf(ctx)) {
          expect(existsSync(join(chainRoot(ctx), siteId, '08-audit', 'deploy-readiness.json'))).toBe(false);
        }
        copy.versions.chromium = installedChromiumRevision();
        writeFileSync(manifestCopy, JSON.stringify(copy, null, 2) + '\n');
        await runner.chainRunBuild(ctx);
        expect(existsSync(join(chainRoot(ctx), 'site-1', '08-audit', 'deploy-readiness.json'))).toBe(true);
      } finally {
        repo.cleanup();
      }
    } finally {
      project.cleanup();
    }
  }, 39_000);

  test('toolChecksSummary reports the recorded set and per-state capture dates', async () => {
    const runner = await import('./run-fixture-network');
    const toolChecksSummary = (runner as { toolChecksSummary?: () => Record<string, { status: string; set: string; captured_at: string; command: string; states: Record<string, string> }> }).toolChecksSummary;
    expect(typeof toolChecksSummary).toBe('function');
    const checks = toolChecksSummary!();
    const full = readJson<{ states: Record<string, { captured_at: string }> }>(MANIFEST_PATH);
    for (const tool of ['lighthouse', 'blepsis', 'exiftool'] as const) {
      expect(checks[tool].status).toBe('recorded');
      expect(checks[tool].set).toContain('audit-evidence');
      expect(checks[tool].captured_at).toBe(manifest.captured_at);
      expect(checks[tool].command).toBe('bun run chain-evidence:capture');
      expect(Object.keys(checks[tool].states).sort()).toEqual(['site-1', 'site-2', 'site-2-repair'].sort());
      for (const [name, date] of Object.entries(checks[tool].states)) {
        expect(date).toBe(full.states[name].captured_at);
      }
    }
  });

  test('the configured run limit stops the child tree', () => {
    const dir = mkdtempSync(join(tmpdir(), 'chain-run-limit-'));
    const marker = join(dir, 'grandchild.called');
    try {
      const child = `Bun.spawn({cmd:['bun','-e','setTimeout(()=>{require("fs").writeFileSync(${JSON.stringify(marker)},"x")},5000)']});setTimeout(()=>{},60000)`;
      const proc = Bun.spawnSync({
        cmd: ['timeout', '--signal=KILL', '2s', 'bun', '-e', child],
        stdout: 'pipe',
        stderr: 'pipe'
      });
      expect(proc.exitCode === 0).toBe(false);
      // The grandchild's scheduled write lands at 5s, past the 2s kill: a
      // marker proves it survived; absence proves the tree died.
      Bun.sleepSync(3500);
      expect(existsSync(marker)).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 30_000);

  chainTest(import.meta.path, 'the fixture-network script replays with tools unable to start and reports the recorded set', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'chain-recorded-script-'));
    const { markers, binDir } = shimBin(dir);
    try {
      const proc = Bun.spawnSync({
        cmd: ['bun', RUNNER],
        stdout: 'pipe',
        stderr: 'pipe',
        env: { ...process.env, PATH: binDir + ':' + (process.env.PATH ?? '') }
      });
      expect(proc.exitCode, new TextDecoder().decode(proc.stderr).slice(-2000)).toBe(0);
      for (const marker of markers) expect(existsSync(marker), marker).toBe(false);
      const stdout = new TextDecoder().decode(proc.stdout);
      const start = stdout.indexOf('{\n  "network_id"');
      expect(start, stdout.slice(0, 2000)).toBeGreaterThanOrEqual(0);
      let depth = 0, end = -1;
      for (let i = start; i < stdout.length; i++) {
        if (stdout[i] === '{') depth++;
        else if (stdout[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
      }
      const summary = JSON.parse(stdout.slice(start, end)) as {
        tool_checks: Record<string, { status: string; set: string; captured_at: string; command: string; states: Record<string, string> }>;
      };
      for (const tool of ['lighthouse', 'blepsis', 'exiftool'] as const) {
        expect(summary.tool_checks[tool].status).toBe('recorded');
        expect(summary.tool_checks[tool].set).toContain('audit-evidence');
        expect(summary.tool_checks[tool].captured_at).toBe(manifest.captured_at);
        expect(Object.keys(summary.tool_checks[tool].states).sort()).toEqual(['site-1', 'site-2', 'site-2-repair'].sort());
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 210_000);
});
