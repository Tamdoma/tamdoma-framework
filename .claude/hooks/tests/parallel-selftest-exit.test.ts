#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { describe, expect, test } from 'bun:test';

// Proofs for the parallel-selftest leaf: the hooks:selftest script must run
// bun test with --parallel=<n>, and under that flag set a deliberately failing
// case exits non-zero while the remaining cases still run.

const SELFTEST_SCRIPT: string = (
  JSON.parse(fs.readFileSync(path.resolve(import.meta.dir, '../../../package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  }
).scripts['hooks:selftest'];

function runnerArgs(): string[] {
  const [runner, args] = SELFTEST_SCRIPT.split(' -- -- ');
  if (runner !== 'bun .claude/hooks/scripts/run-with-checkout-guard.ts') {
    throw new Error(`hooks:selftest does not route through run-with-checkout-guard: ${runner}`);
  }
  const match = args.match(/^bun test (.*) \.\/\.claude\/hooks\/tests$/);
  if (match === null) {
    throw new Error(`hooks:selftest does not end in a bun test run of ./.claude/hooks/tests: ${args}`);
  }
  return match[1].split(/\s+/);
}

function parallelN(args: string[]): number | null {
  const flag = args.find((arg) => arg.startsWith('--parallel='));
  return flag === undefined ? null : Number(flag.slice('--parallel='.length));
}

describe('hooks:selftest parallel wiring', () => {
  test('hooks:selftest runs bun test with --parallel below the core count', () => {
    const n = parallelN(runnerArgs());
    expect(n, 'hooks:selftest has no --parallel=<n> flag').not.toBeNull();
    expect(n!).toBeGreaterThan(1);
    expect(n!).toBeLessThan(os.cpus().length);
  });

  test('a failing case exits non-zero under the selftest parallel flags while other cases still run', () => {
    const n = parallelN(runnerArgs());
    expect(n, 'hooks:selftest has no --parallel=<n> flag').not.toBeNull();

    const scratch: string = fs.mkdtempSync(path.join(os.tmpdir(), 'parallel-exit-'));
    const testsDir: string = path.join(scratch, 'tests');
    const markDir: string = path.join(scratch, 'marks');
    fs.mkdirSync(testsDir);
    fs.mkdirSync(markDir);
    fs.writeFileSync(
      path.join(testsDir, 'passing.test.ts'),
      "import { test, expect } from 'bun:test';\n" +
        "import * as fs from 'node:fs';\n" +
        "test('passing case writes its marker', () => { fs.writeFileSync(process.env.MARK_DIR + '/passing.mark', '1'); expect(1).toBe(1); });\n"
    );
    fs.writeFileSync(
      path.join(testsDir, 'failing.test.ts'),
      "import { test, expect } from 'bun:test';\n" +
        "test('deliberately failing case', () => { expect(2 + 2).toBe(5); });\n"
    );

    const args: string[] = runnerArgs();
    const proc = Bun.spawnSync(
      ['bun', 'test', ...args.filter((arg) => !arg.startsWith('--timings')), './tests'],
      { cwd: scratch, env: { ...process.env, MARK_DIR: markDir }, stdout: 'pipe', stderr: 'pipe' }
    );

    const output: string = proc.stdout.toString() + proc.stderr.toString();
    expect(proc.exitCode, `parallel run with a failing case must exit non-zero:\n${output}`).not.toBe(0);
    expect(
      fs.existsSync(path.join(markDir, 'passing.mark')),
      `passing case did not run beside the failing one:\n${output}`
    ).toBe(true);
  });
});
