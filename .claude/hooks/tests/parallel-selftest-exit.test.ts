#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { describe, expect, test } from 'bun:test';

// Proofs for the parallel-selftest leaf and the lanes-rebalance shard split:
// hooks:selftest composes shard members; each shard runs bun test with
// --shard=<n>/2 and --parallel=<n> under the checkout guard; the members'
// --parallel values together stay at or under the 8-worker cap; under those
// flags a deliberately failing case exits non-zero while the remaining cases
// still run.

const PACKAGE_JSON: string = path.resolve(import.meta.dir, '../../../package.json');
const GUARD_PREFIX: string = 'bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test ';

function manifest(): { scripts: Record<string, string> } {
  return JSON.parse(fs.readFileSync(PACKAGE_JSON, 'utf8')) as { scripts: Record<string, string> };
}

function shardScripts(): Record<string, string> {
  const selftest: string | undefined = manifest().scripts['hooks:selftest'];
  if (selftest === undefined) {
    throw new Error('package.json has no hooks:selftest script');
  }
  const members = selftest
    .replace(/^bun run --parallel --no-exit-on-error\s+/, '')
    .split(/\s+/)
    .filter((token) => token !== '' && !token.startsWith('--'));
  if (members.length === 0 || members.some((name) => manifest().scripts[name] === undefined)) {
    throw new Error(`hooks:selftest does not compose shard scripts: ${selftest}`);
  }
  return Object.fromEntries(members.map((name) => [name, manifest().scripts[name]]));
}

function shardArgs(body: string): string[] {
  if (!body.startsWith(GUARD_PREFIX)) {
    throw new Error(`shard body is not a guarded bun test run: ${body}`);
  }
  const tail: string = body.slice(GUARD_PREFIX.length);
  const match = tail.match(/^(.*) \.\/\.claude\/hooks\/tests$/);
  if (match === null) {
    throw new Error(`shard does not end in a bun test run of ./.claude/hooks/tests: ${body}`);
  }
  return match[1].split(/\s+/);
}

function flagValue(args: string[], prefix: string): string | null {
  const flag = args.find((arg) => arg.startsWith(prefix));
  return flag === undefined ? null : flag.slice(prefix.length);
}

describe('hooks:selftest shard wiring', () => {
  test('each shard member runs guarded bun test over the hooks tests dir with --isolate and --shard=<n>/2', () => {
    const seen: number[] = [];
    for (const [name, body] of Object.entries(shardScripts())) {
      const args: string[] = shardArgs(body);
      expect(args, `${name} keeps --isolate`).toContain('--isolate');
      expect(flagValue(args, '--timings='), `${name} keeps --timings`)
        .toBe('.claude/hooks/selftest-timings.json');
      expect(flagValue(args, '--path-ignore-patterns='), `${name} keeps the spine ignore`)
        .toBe('.claude/hooks/tests/backlink-audit-spine.test.ts');
      const shard = flagValue(args, '--shard=');
      expect(shard, `${name} has --shard=<n>/2`).toMatch(/^[12]\/2$/);
      seen.push(Number(shard!.split('/')[0]));
    }
    expect(seen.sort(), 'shard indices cover both halves').toEqual([1, 2]);
  });

  test('shard --parallel workers together stay at or under the 8-worker cap', () => {
    let total = 0;
    for (const [name, body] of Object.entries(shardScripts())) {
      const n = Number(flagValue(shardArgs(body), '--parallel='));
      expect(Number.isInteger(n) && n > 0, `${name} has --parallel=<n>`).toBe(true);
      total += n;
    }
    expect(total, 'combined shard workers').toBeLessThanOrEqual(8);
  });

  test('a failing case exits non-zero under the shard flags while other cases still run', () => {
    const scratch: string = fs.mkdtempSync(path.join(os.tmpdir(), 'parallel-exit-'));
    const testsDir: string = path.join(scratch, 'tests');
    const markDir: string = path.join(scratch, 'marks');
    fs.mkdirSync(testsDir);
    fs.mkdirSync(markDir);
    const writes = (file: string, body: string): void =>
      fs.writeFileSync(path.join(testsDir, file), body);
    writes(
      'passing-a.test.ts',
      "import { test, expect } from 'bun:test';\n" +
        "import * as fs from 'node:fs';\n" +
        "test('passing case writes its marker', () => { fs.writeFileSync(process.env.MARK_DIR + '/passing.mark', '1'); expect(1).toBe(1); });\n"
    );
    writes(
      'failing.test.ts',
      "import { test, expect } from 'bun:test';\n" +
        "test('deliberately failing case', () => { expect(2 + 2).toBe(5); });\n"
    );
    // Seed a timings file so shard 1 gets the failing file and shard 2 the
    // passing one regardless of bun's placement of unlisted files.
    fs.writeFileSync(
      path.join(scratch, 'timings.json'),
      JSON.stringify({ version: 1, files: { 'failing.test.ts': 1000, 'passing-a.test.ts': 1 } })
    );

    const exits: number[] = [];
    const outputs: string[] = [];
    for (const body of Object.values(shardScripts())) {
      const args: string[] = shardArgs(body)
        .map((arg) => (arg.startsWith('--timings=') ? '--timings=timings.json' : arg))
        .filter((arg) => !arg.startsWith('--path-ignore-patterns'));
      const proc = Bun.spawnSync(
        ['bun', 'test', ...args, './tests'],
        { cwd: scratch, env: { ...process.env, MARK_DIR: markDir }, stdout: 'pipe', stderr: 'pipe' }
      );
      exits.push(proc.exitCode);
      outputs.push(proc.stdout.toString() + proc.stderr.toString());
    }

    expect(
      exits.filter((code) => code !== 0).length,
      `exactly one shard carries the failing case:\n${outputs.join('\n')}`
    ).toBe(1);
    expect(
      fs.existsSync(path.join(markDir, 'passing.mark')),
      `passing case did not run beside the failing one:\n${outputs.join('\n')}`
    ).toBe(true);
  });
});
