import { test, expect } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const repoRoot = path.resolve(import.meta.dir, '..', '..', '..');
const receiptPath = path.join(
  repoRoot,
  '.claude',
  'workflow',
  'scripts',
  'fixtures',
  'gate-run-receipts',
  'receipt.json'
);
const checker = path.join(repoRoot, '.claude', 'workflow', 'scripts', 'check-gate-run-receipts.ts');

test('gate-run-receipts live replay: committed receipt replays clean', () => {
  expect(
    fs.existsSync(receiptPath),
    'missing live receipt — run run-gate-receipts-live.ts'
  ).toBe(true);
  const run = spawnSync('bun', [checker, '--receipt', receiptPath], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 60000,
  });
  expect(run.status, 'checker stdout: ' + run.stdout + ' stderr: ' + run.stderr).toBe(0);
  const result = JSON.parse(run.stdout.trim()) as { pass: boolean; failure?: string };
  expect(result.pass).toBe(true);
});
