import { expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT: string = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const RECORDINGS: string = join(ROOT, '.claude/workflow/scripts/recordings/variant-count-proofs');

test('variant hooks proof names the prerequisite when its recording directory is absent', () => {
  // variant-count-proofs.test.ts derives ROOT from `git rev-parse` at its cwd,
  // so the absence proof needs a private root: deleting the live recordings
  // dir races parallel checkout observers in capture-failure-mode.
  const copyRoot: string = mkdtempSync(join(tmpdir(), 'prereq-variant-copy-'));
  execFileSync('git', ['init', '-q', copyRoot]);
  cpSync(RECORDINGS, join(copyRoot, '.claude/workflow/scripts/recordings/variant-count-proofs'), { recursive: true });
  cpSync(join(ROOT, '.claude/workflow/scripts/check-variant-count-proofs.ts'), join(copyRoot, '.claude/workflow/scripts/check-variant-count-proofs.ts'));
  cpSync(join(ROOT, '.claude/workflow/scripts/lib/context-acceptance-consumer.ts'), join(copyRoot, '.claude/workflow/scripts/lib/context-acceptance-consumer.ts'));
  cpSync(join(ROOT, '.claude/hooks/infrastructure'), join(copyRoot, '.claude/hooks/infrastructure'), { recursive: true });
  cpSync(join(ROOT, '.claude/skills/_shared/libraries'), join(copyRoot, '.claude/skills/_shared/libraries'), { recursive: true });
  mkdirSync(join(copyRoot, '.claude/hooks/tests'), { recursive: true });
  cpSync(join(ROOT, '.claude/hooks/tests/variant-count-proofs.test.ts'), join(copyRoot, '.claude/hooks/tests/variant-count-proofs.test.ts'));
  cpSync(join(ROOT, '.claude/hooks/tests/harness/spec-sandbox-preload.ts'), join(copyRoot, '.claude/hooks/tests/harness/spec-sandbox-preload.ts'));
  cpSync(join(ROOT, 'bunfig.toml'), join(copyRoot, 'bunfig.toml'));
  symlinkSync(join(ROOT, 'node_modules'), join(copyRoot, 'node_modules'), 'dir');
  try {
    rmSync(join(copyRoot, '.claude/workflow/scripts/recordings/variant-count-proofs'), { recursive: true });
    const result: ReturnType<typeof spawnSync> = spawnSync(process.execPath, [
      'test', './.claude/hooks/tests/variant-count-proofs.test.ts',
    ], { cwd: copyRoot, encoding: 'utf8', timeout: 120_000 });
    const output: string = String(result.stdout) + String(result.stderr);
    expect(result.status).toBe(1);
    expect(output).toContain('MISSING_PREREQ(variant-count recordings)');
    expect(output).toContain('Provide it:');
  } finally {
    rmSync(copyRoot, { recursive: true, force: true });
  }
});

test('fixture filter with no matching case exits nonzero and identifies the filter', () => {
  const filter: string = 'headless chorme';
  const result: ReturnType<typeof spawnSync> = spawnSync(process.execPath, [
    '.claude/skills/test-audit-satellite-network/test/run-fixtures.ts', '--only', filter,
  ], { cwd: ROOT, encoding: 'utf8', timeout: 120_000 });
  const output: string = String(result.stdout) + String(result.stderr);
  expect(result.status).toBe(1);
  expect(output).toContain('--only');
  expect(output).toContain(filter);
  expect(output.split('\n').some((line: string): boolean => line.startsWith('PASS '))).toBe(false);
});

test('fixture filtering reports unexecuted cases as SKIP without PASS', () => {
  const result: ReturnType<typeof spawnSync> = spawnSync(process.execPath, [
    '.claude/skills/test-audit-satellite-network/test/run-fixtures.ts', '--only', 'audit rule coverage',
  ], { cwd: ROOT, encoding: 'utf8', timeout: 120_000 });
  const output: string = String(result.stdout) + String(result.stderr);
  expect(result.status).toBe(0);
  expect(output).toContain('PASS audit rule coverage');
  expect(output.split('\n').filter((line: string): boolean => line.startsWith('SKIP ')).length).toBeGreaterThan(0);
  expect(output).not.toContain('PASS SKIP ');
});
