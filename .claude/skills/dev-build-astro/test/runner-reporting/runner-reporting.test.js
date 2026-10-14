// D4/D5 meta-tests: one case per reporting rule. D4: a changed multi-case
// runner must report ALL case failures, not stop at the first. D5: a
// --sequential --no-exit-on-error chain must run and report both legs.

import { describe, expect, test } from 'bun:test';
import { cpSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const scriptsDir = join(import.meta.dir, '..', '..', 'scripts');
const testDir = join(import.meta.dir, '..');
const repoRoot = join(import.meta.dir, '..', '..', '..', '..', '..');

function run(script, args = [], env = {}) {
  const result = spawnSync(process.execPath, [join(scriptsDir, script), ...args], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
  return {
    status: result.status ?? -1,
    output: String(result.stdout || '') + String(result.stderr || ''),
  };
}

function copyRoot(source) {
  const scratch = mkdtempSync(join(tmpdir(), 'runner-reporting-'));
  cpSync(source, scratch, { recursive: true });
  return scratch;
}

// Swap the contents of two sibling case dirs; when the case list is keyed by
// dir name and the two cases have opposite expectations, both report.
function swapDirs(root, a, b) {
  const tmp = join(root, a + '.swap-tmp');
  renameSync(join(root, a), tmp);
  renameSync(join(root, b), join(root, a));
  renameSync(tmp, join(root, b));
}

// Each corrupted case must own a failure line: its name as a whole token on a
// "[FAIL]" or "expected exit" line, so a "[PASS] <name>" line does not count.
function expectBothReported(result, names) {
  expect(result.status).not.toBe(0);
  const failureLines = result.output.split('\n').filter((line) => /\[FAIL\]|expected exit/.test(line)).join('\n');
  for (const name of names) {
    expect(failureLines).toMatch(new RegExp(`(?<![\\w-])${name}(?![\\w-])`));
  }
}

describe('runner failure reporting', () => {
  test('verify-route-source-fixtures reports both corrupted cases', () => {
    const scratch = copyRoot(join(testDir, 'route-source-fixtures'));
    try {
      swapDirs(scratch, 'pass-canonical-route-prop', 'fail-replace-sibling-slug');
      const result = run('verify-route-source-fixtures.js', [], { ROUTE_SOURCE_FIXTURE_ROOT: scratch });
      expectBothReported(result, ['pass-canonical-route-prop', 'fail-replace-sibling-slug']);
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }, { timeout: 60000 });
});

// D5 meta-test: a --sequential --no-exit-on-error chain runs and reports both
// legs, each leg's failure named under its "<name> |" prefix.

function runBunScript(name, env = {}, cwd = repoRoot) {
  const result = spawnSync(process.execPath, ['run', name], {
    encoding: 'utf8',
    cwd,
    env: { ...process.env, ...env },
  });
  return {
    status: result.status ?? -1,
    output: String(result.stdout || '') + String(result.stderr || ''),
  };
}

function expectLegReported(output, legName, failureText) {
  const legIndex = output.search(new RegExp(legName + ' *\\|'));
  expect(legIndex).toBeGreaterThanOrEqual(0);
  expect(output.slice(legIndex)).toContain(failureText);
}

describe('sequential chain failure reporting', () => {
  test('chain composes --sequential --no-exit-on-error and reports both failing legs', () => {
    const packageJson = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8'));
    expect(packageJson.scripts['test:redirect-continuity']).toBe('bun run --sequential --no-exit-on-error test:redirect-continuity:tsc test:redirect-continuity:fixtures');

    const scratch = mkdtempSync(join(tmpdir(), 'sequential-chain-'));
    try {
      const scripts = {
        alpha: 'exit 3',
        beta: 'exit 7',
        chain: 'bun run --sequential --no-exit-on-error alpha beta',
      };
      writeFileSync(join(scratch, 'package.json'), JSON.stringify({ name: 'sequential-chain-scratch', scripts }));
      const result = runBunScript('chain', {}, scratch);
      expect(result.status).not.toBe(0);
      expectLegReported(result.output, 'alpha', 'Exited with code 3');
      expectLegReported(result.output, 'beta', 'Exited with code 7');
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }, { timeout: 60000 });
});
