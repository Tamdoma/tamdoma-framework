import { test, expect } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';

// Capture-command refusal and list-mode proofs for the recording-replay leaf,
// exercised at the shipped CLI boundary (locked criterion 6: the command is
// imported by no test or CI path). No live flag, no identity label, or a
// resource name outside the run's probe prefix refuses before any network
// call; list mode prints the declared cases and resources without writes.

const REPO = path.resolve(import.meta.dir, '..', '..', '..', '..');
const STD_PIN = '.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt';
const COMMAND = path.join(REPO, '.claude/skills/_shared/scripts/recording-capture.ts');

const runCli = (args: string[], cwd = REPO): { status: number; stdout: string; stderr: string } => {
  const proc = spawnSync('bun', [COMMAND, ...args], { cwd, encoding: 'utf-8', timeout: 60000 });
  return { status: proc.status ?? 1, stdout: proc.stdout ?? '', stderr: proc.stderr ?? '' };
};

const tmpCaptureRoot = (cases: unknown): string => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-decl-'));
  fs.writeFileSync(path.join(tmp, 'cases.json'), JSON.stringify({ version: '4.143.1', tool: 'wrangler', pin_file: STD_PIN, cases }, null, 2));
  return tmp;
};

test('criterion 4: live mode refuses without --live', () => {
  const result = runCli(['--pin', STD_PIN, '--case', 'p2-r2-bucket-create', '--identity', 'audit-1']);
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('live');
});

test('criterion 4: live mode refuses without an identity label', () => {
  const result = runCli(['--pin', STD_PIN, '--case', 'p2-r2-bucket-create', '--live']);
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('identity');
});

test('criterion 4: a declared resource name without the run probe prefix refuses', () => {
  const root = tmpCaptureRoot([
    {
      name: 'bad-case',
      argv: ['r2', 'bucket', 'create', '{bucket}'],
      resources: [{ slot: 'bucket', kind: 'r2-bucket', name: 'unprefixed-bucket' }],
      cleanup_argv: ['r2', 'bucket', 'delete', '{bucket}'],
      runnable: true,
    },
  ]);
  const result = runCli([
    '--pin', STD_PIN, '--declarations', root, '--case', 'bad-case',
    '--live', '--identity', 'audit-1', '--probe-prefix', 'probe-x',
  ]);
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('probe');
});

test('criterion 4: --list prints every declared case and resource without network or writes', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-list-writes-'));
  const pin = path.join(REPO, STD_PIN);
  const result = runCli(['--pin', pin, '--list'], tmp);
  expect(result.status).toBe(0);
  expect(result.stdout).toContain('p2-r2-bucket-create');
  expect(result.stdout).toContain('r2-bucket');
  expect(fs.readdirSync(tmp)).toEqual([]);
});
