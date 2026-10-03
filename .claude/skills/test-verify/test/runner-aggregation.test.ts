import { expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

// D7 proof: scripts/test-meta-content-coverage.ts was a self-rolled runner
// that threw on its own first failure; its surviving checks now run under
// bun:test, which collects every failure. Seeded twin failures must both be
// named with a non-zero exit.
test('runner names both seeded failures and exits non-zero', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'test-verify-runner-'));
  const file = path.join(dir, 'seeded.test.ts');
  fs.writeFileSync(file, [
    "import { test } from 'bun:test';",
    "test('seeded failure alpha', () => { throw new Error('alpha broke'); });",
    "test('seeded failure beta', () => { throw new Error('beta broke'); });",
    ''
  ].join('\n'));
  const res = Bun.spawnSync({
    cmd: [process.execPath, 'test', file],
    cwd: dir,
    stdout: 'pipe',
    stderr: 'pipe'
  });
  const output = res.stdout.toString() + res.stderr.toString();
  expect(res.exitCode).not.toBe(0);
  expect(output).toContain('seeded failure alpha');
  expect(output).toContain('seeded failure beta');
});
