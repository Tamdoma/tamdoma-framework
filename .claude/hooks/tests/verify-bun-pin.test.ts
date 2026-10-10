/**
 * verify-bun-pin Test
 *
 * Spawns .claude/hooks/scripts/verify-bun-pin.ts and asserts:
 * - green on this repo under the pinned node_modules/.bin/bun binary
 * - each named JSON error (BunPinPackageMissing, BunPinMissingRevisionHash,
 *   BunPinMismatch, BunRuntimeRevisionMismatch) fires in a fabricated temp repo
 *   holding only a copied script, package.json, and node_modules/bun/package.json
 */

import { afterEach, describe, expect, test } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const repoRoot = path.resolve(import.meta.dir, '../../..');
const scriptSource = path.join(repoRoot, '.claude/hooks/scripts/verify-bun-pin.ts');
const pinnedBun = path.join(repoRoot, 'node_modules/.bin/bun');

const REAL_PIN = '1.4.2-canary.20261008.1';
const REAL_INSTALLED = '1.4.2-canary.20261008.1+620b50f';
const PINNED_REVISION_PREFIX = '620b50f';

let tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  tempDirs = [];
});

interface SpawnResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function runScript(bin: string, scriptPath: string): SpawnResult {
  const result = spawnSync(bin, [scriptPath], { encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

interface TempRepoOptions {
  pin?: string;
  installedVersion?: string;
}

function tempRepo(options: TempRepoOptions): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-bun-pin-'));
  tempDirs.push(root);

  const scriptDir = path.join(root, '.claude/hooks/scripts');
  fs.mkdirSync(scriptDir, { recursive: true });
  fs.copyFileSync(scriptSource, path.join(scriptDir, 'verify-bun-pin.ts'));

  fs.writeFileSync(
    path.join(root, 'package.json'),
    JSON.stringify({ devDependencies: { bun: options.pin ?? REAL_PIN } })
  );

  if (options.installedVersion !== undefined) {
    const bunDir = path.join(root, 'node_modules/bun');
    fs.mkdirSync(bunDir, { recursive: true });
    fs.writeFileSync(
      path.join(bunDir, 'package.json'),
      JSON.stringify({ name: 'bun', version: options.installedVersion })
    );
  }

  return path.join(scriptDir, 'verify-bun-pin.ts');
}

function stderrError(result: SpawnResult): string {
  const parsed: { error?: string } = JSON.parse(result.stderr);
  return parsed.error ?? '<none>';
}

describe('verify-bun-pin', () => {
  test('exits 0 naming the pinned revision under the pinned binary', () => {
    const result = runScript(pinnedBun, scriptSource);
    expect({ status: result.status, stderr: result.stderr }).toEqual({ status: 0, stderr: '' });
    expect(result.stdout).toContain('verify-bun-pin: running pinned Bun');
    expect(result.stdout).toContain(PINNED_REVISION_PREFIX);
  });

  test('BunPinPackageMissing when node_modules/bun/package.json is absent', () => {
    const result = runScript('bun', tempRepo({}));
    expect({ status: result.status, error: stderrError(result) }).toEqual({
      status: 1,
      error: 'BunPinPackageMissing',
    });
  });

  test('BunPinMissingRevisionHash when installed version has no + suffix', () => {
    const result = runScript('bun', tempRepo({ pin: '9.9.9', installedVersion: '9.9.9' }));
    expect({ status: result.status, error: stderrError(result) }).toEqual({
      status: 1,
      error: 'BunPinMissingRevisionHash',
    });
  });

  test('BunPinMismatch when the devDependencies.bun pin differs from the installed base', () => {
    const result = runScript(
      'bun',
      tempRepo({ pin: '0.0.0-different-pin', installedVersion: REAL_INSTALLED })
    );
    expect(result.status).toBe(1);
    expect(stderrError(result)).toBe('BunPinMismatch');
    expect(result.stderr).toContain('0.0.0-different-pin');
    expect(result.stderr).toContain(REAL_INSTALLED);
  });

  test('BunRuntimeRevisionMismatch when the running revision lacks the installed suffix prefix', () => {
    const result = runScript(
      'bun',
      tempRepo({ pin: '1.4.2-canary.20261008.1', installedVersion: '1.4.2-canary.20261008.1+deadbeef' })
    );
    expect(result.status).toBe(1);
    expect(stderrError(result)).toBe('BunRuntimeRevisionMismatch');
    expect(result.stderr).toContain('deadbeef');
  });
});
