import { test, expect } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { runCapture } from './recording-capture';

// Capture-command refusal and list-mode proofs for the recording-replay leaf:
// no live flag, no identity label, or a resource name outside the run's probe
// prefix refuses before any network call; list mode prints the declared cases
// and resources without writes.

const REPO = path.resolve(import.meta.dir, '..', '..', '..', '..');
const STD_PIN = '.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt';

const tmpCaptureRoot = (cases: unknown): string => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-decl-'));
  fs.writeFileSync(path.join(tmp, 'cases.json'), JSON.stringify({ version: '4.143.1', tool: 'wrangler', pin_file: STD_PIN, cases }, null, 2));
  return tmp;
};

test('criterion 4: live mode refuses without --live', async () => {
  await expect(
    runCapture(['--pin', STD_PIN, '--case', 'p2-r2-bucket-create', '--identity', 'audit-1'], { repoRoot: REPO }),
  ).rejects.toThrow(/live/);
});

test('criterion 4: live mode refuses without an identity label', async () => {
  await expect(
    runCapture(['--pin', STD_PIN, '--case', 'p2-r2-bucket-create', '--live'], { repoRoot: REPO }),
  ).rejects.toThrow(/identity/);
});

test('criterion 4: a declared resource name without the run probe prefix refuses', async () => {
  const root = tmpCaptureRoot([
    {
      name: 'bad-case',
      argv: ['r2', 'bucket', 'create', '{bucket}'],
      resources: [{ slot: 'bucket', kind: 'r2-bucket', name: 'unprefixed-bucket' }],
      cleanup_argv: ['r2', 'bucket', 'delete', '{bucket}'],
      runnable: true,
    },
  ]);
  await expect(
    runCapture(['--pin', STD_PIN, '--case', 'bad-case', '--live', '--identity', 'audit-1', '--probe-prefix', 'probe-x'], {
      repoRoot: REPO,
      declarationsRoot: root,
    }),
  ).rejects.toThrow(/probe/);
});

test('criterion 4: --list prints every declared case and resource without network or writes', async () => {
  const out: string[] = [];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-list-writes-'));
  const result = await runCapture(['--pin', STD_PIN, '--list'], {
    repoRoot: REPO,
    print: (line: string) => out.push(line),
    noWriteDir: tmp,
  });
  expect(result).toBe(0);
  const text = out.join('\n');
  expect(text).toContain('p2-r2-bucket-create');
  expect(text).toContain('r2-bucket');
  expect(fs.readdirSync(tmp)).toEqual([]);
});
