/**
 * selftest-aggregation Test (plan D7, criterion 3)
 *
 * Each converted --self-test runner must report every failing fixture, not
 * stop at the first one. The test copies scripts/ into a temp root, breaks
 * two pass fixtures, runs the self-test and asserts the output names both
 * broken fixtures and exits non-zero.
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterAll, expect, test } from 'bun:test';

const repoRoot = path.resolve(__dirname, '..', '..', '..', '..');
const scriptsDir = path.join(repoRoot, '.claude/skills/arch-create-analytics-config/scripts');
const tempParent = fs.mkdtempSync(path.join(os.tmpdir(), 'selftest-aggregation-'));

interface RunResult { status: number; output: string }

function tempScriptsDir(): string {
  const root = fs.mkdtempSync(path.join(tempParent, 'case-'));
  fs.cpSync(scriptsDir, path.join(root, 'scripts'), { recursive: true });
  fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(root, 'node_modules'), 'dir');
  return path.join(root, 'scripts');
}

function runSelfTest(scriptPath: string, runtime: 'node' | 'bun'): RunResult {
  const proc = Bun.spawnSync([runtime, scriptPath, '--self-test'], { stdout: 'pipe', stderr: 'pipe' });
  return { status: proc.exitCode, output: proc.stdout.toString() + proc.stderr.toString() };
}

function breakJson(filePath: string, mutate: (data: Record<string, unknown>) => void): void {
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
  mutate(data);
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

afterAll(() => {
  fs.rmSync(tempParent, { recursive: true, force: true });
});

test('verify-gtm-import --self-test names two failing fixtures', () => {
  const dir = tempScriptsDir();
  breakJson(path.join(dir, 'fixtures/gtm-import/structural-pass/gtm-desired-state.json'), (data) => {
    delete data.measurement_id;
  });
  breakJson(path.join(dir, 'fixtures/gtm-import/declined-ga4-direct-pass/analytics-apply-branch.json'), (data) => {
    data.decision = 'bogus';
  });
  const result = runSelfTest(path.join(dir, 'verify-gtm-import.js'), 'node');
  expect(result.status).toBe(1);
  expect(result.output).toContain('structural-pass');
  expect(result.output).toContain('declined-ga4-direct-pass');
});

test('verify-analytics-apply --self-test names two failing fixtures', () => {
  const dir = tempScriptsDir();
  breakJson(path.join(dir, 'fixtures/analytics-apply/configured-pass/outputs.json'), (data) => {
    data.tags_created = [];
  });
  breakJson(path.join(dir, 'fixtures/analytics-apply/declined-pass/analytics-apply-branch.json'), (data) => {
    data.decision = 'bogus';
  });
  const result = runSelfTest(path.join(dir, 'verify-analytics-apply.js'), 'node');
  expect(result.status).toBe(1);
  expect(result.output).toContain('configured-pass');
  expect(result.output).toContain('declined-pass');
});

test('verify-offer-import --self-test names two failing fixtures', () => {
  const dir = tempScriptsDir();
  fs.rmSync(path.join(dir, 'fixtures/offer-import/diff-clean-add-pass/gtm-export-after.json'));
  fs.rmSync(path.join(dir, 'fixtures/offer-import/diff-shared-ref-reuse-pass/gtm-export-after.json'));
  const result = runSelfTest(path.join(dir, 'verify-offer-import.js'), 'node');
  expect(result.status).toBe(1);
  expect(result.output).toContain('diff-clean-add-pass');
  expect(result.output).toContain('diff-shared-ref-reuse-pass');
});

test('prepare-offer-import --self-test names two failing fixtures', () => {
  const dir = tempScriptsDir();
  fs.writeFileSync(path.join(dir, 'fixtures/offer-import/prepare-first-offer/gtm-desired-state.json'), '{ broken\n');
  fs.writeFileSync(path.join(dir, 'fixtures/offer-import/prepare-second-offer/gtm-desired-state.json'), '{ broken\n');
  const result = runSelfTest(path.join(dir, 'prepare-offer-import.js'), 'node');
  expect(result.status).toBe(1);
  expect(result.output).toContain('prepare-first-offer');
  expect(result.output).toContain('prepare-second-offer');
});
