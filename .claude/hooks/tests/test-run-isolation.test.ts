import { expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { CHECKOUT_ROOT, isTestRunnerFor, makeScratch, runPlainBunTest, scanProcesses } from './harness/test-run-isolation-helpers';

// Proofs for the test-run-isolation leaf, criteria 1 and 2: a plain multi-file
// `bun test` at the repo root must run each file in a fresh global (the bunfig
// preload re-runs it as `bun test --isolate` behind a scoped death watchdog), and the rerun must
// keep the run's meaning. Every child run here is a real `bun test` process at
// the checkout root over scratch test files written outside the checkout —
// the real boundary the preload serves.

const PRELOAD = path.join(CHECKOUT_ROOT, '.claude', 'hooks', 'tests', 'harness', 'spec-sandbox-preload.ts');

// Mirrored pollution pair: non-isolated bun runs files lexicographically in
// one process (probed on bun 1.4.5), so exactly one of these assertions fails
// whenever the files share a global — in either argument order.
const Y_SET = `import { test, expect } from 'bun:test';
process.env.TRI_POLLUTE_Y = 'set-by-y';
(globalThis as any).TRI_GLOBAL_Y = 'global-by-y';
process.chdir('/');
test('y sees no pollution from z', () => {
  expect(process.env.TRI_POLLUTE_Z).toBeUndefined();
  expect((globalThis as any).TRI_GLOBAL_Z).toBeUndefined();
});
`;
const Z_SET = `import { test, expect } from 'bun:test';
process.env.TRI_POLLUTE_Z = 'set-by-z';
(globalThis as any).TRI_GLOBAL_Z = 'global-by-z';
test('z sees no pollution from y and an unchanged cwd', () => {
  expect(process.env.TRI_POLLUTE_Y).toBeUndefined();
  expect((globalThis as any).TRI_GLOBAL_Y).toBeUndefined();
  expect(process.cwd()).not.toBe('/');
});
`;

test('fresh global: a plain multi-file bun test runs each file isolated in either file order', () => {
  const scratch = makeScratch('tri-crit1-');
  try {
    const yFile = scratch.write('y-set.test.ts', Y_SET);
    const zFile = scratch.write('z-set.test.ts', Z_SET);
    for (const order of [
      [yFile, zFile],
      [zFile, yFile],
    ]) {
      const run = runPlainBunTest(order, {}, 60_000);
      expect(run.error, `spawn error for ${order.map((f) => path.basename(f)).join(' ')}`).toBeUndefined();
      expect(
        run.status,
        `plain bun test ${order.map((f) => path.basename(f)).join(' ')} must exit 0 with every case passing:\n${run.output.slice(-1500)}`,
      ).toBe(0);
      expect(run.output, 'run summary shows no failure').toMatch(/0 fail/);
    }
  } finally {
    scratch.cleanup();
  }
}, 120_000);

// The re-exec signature: the inner runner and its parent BOTH reference the
// scratch path — the parent is the outer runner that re-executed it. A
// user-invoked `--isolate` run is a child of the shell/proof process, whose
// cmdline never references the scratch path, so this chain shape can only
// come from the preload's re-exec. Mid-run there must be exactly one such
// inner runner.
function parentCmdline(pid: number): string {
  try {
    const status = fs.readFileSync(`/proc/${pid}/status`, 'utf8');
    const ppid = /PPid:\s*(\d+)/.exec(status)?.[1];
    if (!ppid) return '';
    return fs.readFileSync(`/proc/${ppid}/cmdline`, 'utf8');
  } catch {
    return '';
  }
}

function signatureRunners(needles: string[]): number {
  return scanProcesses((argv, pid) => {
    if (!isTestRunnerFor(argv, needles)) return false;
    const parent = parentCmdline(pid);
    return needles.some((needle) => parent.includes(needle));
  }).length;
}

function killSurvivors(needles: string[]): void {
  for (const survivor of scanProcesses((argv) => isTestRunnerFor(argv, needles))) {
    try {
      process.kill(survivor.pid, 'SIGKILL');
    } catch {
      // gone
    }
  }
}

test('a failing file still exits non-zero with its failure reported and sibling cases run', () => {
  const scratch = makeScratch('tri-crit2a-');
  try {
    // The polluter file is what makes this red-first: non-isolated it shares
    // one process with the green file, so the green case fails on base even
    // though the run already exits non-zero there.
    const polluterFile = scratch.write(
      'a-polluter.test.ts',
      `import { test, expect } from 'bun:test';
process.env.TRI_2A_POLLUTE = 'polluted';
test('tri polluter case', () => { expect(1).toBe(1); });
`,
    );
    const failFile = scratch.write(
      'mixed.test.ts',
      `import { test, expect } from 'bun:test';
test('tri deliberate failure case', () => { expect(1).toBe(2); });
test('tri passing sibling case', () => { expect(1).toBe(1); });
`,
    );
    const passFile = scratch.write(
      'z-green.test.ts',
      `import { test, expect } from 'bun:test';
test('tri green case in the other file', () => {
  expect(2).toBe(2);
  expect(process.env.TRI_2A_POLLUTE, 'no pollution crosses file boundaries').toBeUndefined();
});
`,
    );
    const run = runPlainBunTest([polluterFile, failFile, passFile], {}, 60_000);
    expect(run.status, `failing file must exit the run non-zero:\n${run.output.slice(-1500)}`).not.toBe(0);
    expect(run.output, 'the failing case ran and reported').toContain('tri deliberate failure case');
    expect(run.output, 'the passing sibling case ran').toContain('tri passing sibling case');
    expect(run.output, 'the other file ran and passed clean').toContain('(pass) tri green case in the other file');
    expect(run.output, 'exactly one case failed').toMatch(/1 fail/);
  } finally {
    scratch.cleanup();
  }
}, 120_000);

test('a -t filter and trailing arguments reach the rerun unchanged', () => {
  const scratch = makeScratch('tri-crit2b-');
  try {
    // The polluter file makes this red-first: filtering happens at runtime,
    // but a non-isolated run evaluates every file's module top, so the
    // matched case sees the pollution on base. After the fix the isolated
    // rerun carries the filter and the isolation.
    const polluterFile = scratch.write(
      'a-polluter.test.ts',
      `import { test, expect } from 'bun:test';
process.env.TRI_2B_POLLUTE = 'polluted';
test('tri polluter excluded', () => { expect(1).toBe(1); });
`,
    );
    const file = scratch.write(
      'z-filtered.test.ts',
      `import { test, expect } from 'bun:test';
test('tri filter alpha match', () => {
  expect(process.env.TRI_2B_POLLUTE, 'no pollution crosses file boundaries').toBeUndefined();
});
test('tri filter beta excluded', () => { expect(1).toBe(1); });
`,
    );
    const run = runPlainBunTest(['-t', 'tri filter alpha match', polluterFile, file], {}, 60_000);
    expect(run.status, `filtered run exit:\n${run.output.slice(-1500)}`).toBe(0);
    expect(run.output, 'the matching case ran and passed').toContain('(pass) tri filter alpha match');
    expect(run.output, 'exactly one test ran').toMatch(/1 pass/);
    expect(run.output, 'the excluded case did not run').not.toContain('tri filter beta excluded');
    expect(run.output, 'the polluter case was filtered out').toMatch(/filtered out/);
  } finally {
    scratch.cleanup();
  }
}, 120_000);

test('killing the outer runner leaves no nested descendant test runner alive', async () => {
  const scratch = makeScratch('tri-crit2c-nested-');
  try {
    // The slow file starts its own nested plain `bun test` — the shape real
    // repo tests already have (this file's own child runners, the coverage
    // fixture driver in scratch-root-inventory). The nested runner re-execs
    // in turn, so mid-run the tree holds nested runners two levels below the
    // top inner. Killing the outer must remove the whole tree, not only the
    // immediate inner runner.
    const nestedFile = scratch.write(
      'nested-slow.test.ts',
      `import { test, expect } from 'bun:test';
import * as fs from 'node:fs';
test('tri nested slow case', async () => {
  fs.writeFileSync(process.env.TRI_NESTED_READY!, 'ready');
  await new Promise((resolve) => setTimeout(resolve, 30_000));
  expect(1).toBe(1);
});
`,
    );
    const slowFile = scratch.write(
      'slow-nesting.test.ts',
      `import { test, expect } from 'bun:test';
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
test('tri nesting case', async () => {
  spawn(process.execPath, ['test', process.env.TRI_NESTED_FILE!], {
    cwd: process.env.TRI_CHECKOUT!,
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const deadline = Date.now() + 15_000;
  while (!fs.existsSync(process.env.TRI_NESTED_READY!) && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  fs.writeFileSync(process.env.TRI_READY!, 'ready');
  await new Promise((resolve) => setTimeout(resolve, 30_000));
  expect(1).toBe(1);
});
`,
    );
    const readyFile = path.join(scratch.dir, 'ready.mark');
    const nestedReadyFile = path.join(scratch.dir, 'nested-ready.mark');
    const child = spawn(process.execPath, ['test', slowFile], {
      cwd: CHECKOUT_ROOT,
      env: {
        ...process.env,
        TRI_READY: readyFile,
        TRI_NESTED_READY: nestedReadyFile,
        TRI_NESTED_FILE: nestedFile,
        TRI_CHECKOUT: CHECKOUT_ROOT,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const deadline = Date.now() + 25_000;
    while (!fs.existsSync(readyFile) && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    try {
      expect(fs.existsSync(readyFile), 'the nesting case started').toBe(true);
      expect(fs.existsSync(nestedReadyFile), 'the nested child runner started').toBe(true);
      const nestedRunners = scanProcesses((argv) => isTestRunnerFor(argv, [nestedFile]));
      expect(
        nestedRunners.length,
        'a nested test runner referencing the nested scratch file is alive mid-run',
      ).toBeGreaterThan(0);
      child.kill('SIGKILL');
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const survivors = scanProcesses((argv) => isTestRunnerFor(argv, [scratch.dir]));
      expect(
        survivors.map((s) => `${s.pid}: ${s.argv.join(' ')}`).join('\n'),
        'no test runner process at any depth survives the kill of the outer runner',
      ).toBe('');
    } finally {
      try {
        child.kill('SIGKILL');
      } catch {
        // already gone
      }
      killSurvivors([scratch.dir]);
    }
  } finally {
    scratch.cleanup();
  }
}, 60_000);

test('killing the outer runner leaves no test runner process alive', async () => {
  const scratch = makeScratch('tri-crit2c-');
  try {
    const slowFile = scratch.write(
      'slow.test.ts',
      `import { test, expect } from 'bun:test';
import * as fs from 'node:fs';
test('tri slow case', async () => {
  fs.writeFileSync(process.env.TRI_READY!, 'ready');
  await new Promise((resolve) => setTimeout(resolve, 30_000));
  expect(1).toBe(1);
});
`,
    );
    const readyFile = path.join(scratch.dir, 'ready.mark');
    const child = spawn(process.execPath, ['test', slowFile], {
      cwd: CHECKOUT_ROOT,
      env: { ...process.env, TRI_READY: readyFile },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const deadline = Date.now() + 20_000;
    while (!fs.existsSync(readyFile) && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    try {
      expect(fs.existsSync(readyFile), 'the slow case started (child runner alive)').toBe(true);
      // Mid-run: the re-exec must have spawned exactly one rerun carrying its
      // signature. On the unfixed preload there is no such process — this is
      // the red witness for criteria 2c/2d/2e.
      expect(
        signatureRunners([scratch.dir]),
        'exactly one re-executed runner (parent-chain signature) serves the run mid-flight',
      ).toBe(1);
      child.kill('SIGKILL');
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const survivors = scanProcesses((argv) => isTestRunnerFor(argv, [scratch.dir]));
      expect(
        survivors.map((s) => `${s.pid}: ${s.argv.join(' ')}`).join('\n'),
        'no test runner process survives the kill of the outer runner',
      ).toBe('');
    } finally {
      try {
        child.kill('SIGKILL');
      } catch {
        // already gone
      }
      // Belt and braces: never leave the slow child behind even on a failing assertion.
      killSurvivors([scratch.dir]);
    }
  } finally {
    scratch.cleanup();
  }
}, 60_000);

for (const flagSet of [['--isolate'], ['--no-isolate'], ['--parallel=2']]) {
  test(`a run already carrying ${flagSet.join(' ')} starts one runner only`, async () => {
    const scratch = makeScratch('tri-crit2d-');
    try {
      const slowFile = scratch.write(
        'slow-flag.test.ts',
        `import { test, expect } from 'bun:test';
test('tri slow flag case', async () => {
  await new Promise((resolve) => setTimeout(resolve, 8_000));
  expect(1).toBe(1);
});
`,
      );
      const child = spawn(process.execPath, ['test', ...flagSet, slowFile], {
        cwd: CHECKOUT_ROOT,
        env: { ...process.env },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      try {
        // Give the runner time to reach its steady state, then sample.
        await new Promise((resolve) => setTimeout(resolve, 2500));
        expect(
          signatureRunners([scratch.dir]),
          `${flagSet.join(' ')} run must not be re-executed: no parent-chain signature process`,
        ).toBe(0);
        const direct = scanProcesses(
          (argv) => argv.includes('test') && !argv.includes('--test-worker') && isTestRunnerFor(argv, [scratch.dir]),
        );
        expect(
          direct.length,
          `${flagSet.join(' ')} run has exactly one direct runner for the scratch file: ${direct
            .map((s) => `${s.pid}: ${s.argv.join(' ')}`)
            .join(' | ')}`,
        ).toBe(1);
      } finally {
        child.kill('SIGKILL');
        await new Promise((resolve) => setTimeout(resolve, 500));
        killSurvivors([scratch.dir]);
      }
    } finally {
      scratch.cleanup();
    }
  }, 60_000);
}

test('a run carrying --test-worker is never re-executed', async () => {
  // --test-worker is the internal per-file worker mode: standalone it parks
  // on its IPC channel forever and produces no test output (probed on bun
  // 1.4.5). If the preload re-executed it, the re-run would drop the protocol
  // and run the file as a normal green test — the exact recursion the guard
  // exists to prevent. The witness is the test's own pass line.
  const scratch = makeScratch('tri-crit2w-');
  try {
    const fastFile = scratch.write(
      'worker-case.test.ts',
      `import { test, expect } from 'bun:test';
test('tri worker protocol case', () => { expect(1).toBe(1); });
`,
    );
    const child = spawn(process.execPath, ['test', '--test-worker', fastFile], {
      cwd: CHECKOUT_ROOT,
      env: { ...process.env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout?.on('data', (chunk) => {
      output += chunk.toString();
    });
    child.stderr?.on('data', (chunk) => {
      output += chunk.toString();
    });
    try {
      await new Promise((resolve) => setTimeout(resolve, 4000));
      expect(
        signatureRunners([scratch.dir]),
        'a --test-worker invocation must never spawn a re-executed runner',
      ).toBe(0);
      expect(
        output,
        'the worker-protocol invocation produced no ordinary test output — it was not re-run as a normal runner',
      ).not.toContain('tri worker protocol case');
    } finally {
      child.kill('SIGKILL');
      await new Promise((resolve) => setTimeout(resolve, 500));
      killSurvivors([scratch.dir]);
    }
  } finally {
    scratch.cleanup();
  }
}, 60_000);

test('a plain bun --preload run of the test preload is never re-run', () => {
  const scratch = makeScratch('tri-crit2e-');
  try {
    const marker = path.join(scratch.dir, 'plain.mark');
    const code = `require('fs').appendFileSync(${JSON.stringify(marker)}, 'x'); console.log('tri plain preload ran');`;
    const run = spawnSync(process.execPath, ['--preload', PRELOAD, '-e', code], {
      cwd: CHECKOUT_ROOT,
      env: { ...process.env },
      encoding: 'utf8',
      timeout: 30_000,
    });
    const output = (run.stdout ?? '') + (run.stderr ?? '');
    expect(run.status, `plain --preload -e run exit:\n${output.slice(-800)}`).toBe(0);
    expect(output.match(/tri plain preload ran/g)?.length, 'the script ran exactly once').toBe(1);

    // A script that takes `test` as its own argument: the first non-flag
    // argument is the preload path, not test, so no re-run may happen.
    const script = scratch.write(
      'script-with-test-arg.ts',
      `import * as fs from 'node:fs';
fs.appendFileSync(${JSON.stringify(marker)}, 'x');
console.log('tri script with test arg ran');
`,
    );
    fs.writeFileSync(marker, '');
    const second = spawnSync(process.execPath, ['--preload', PRELOAD, script, 'test'], {
      cwd: CHECKOUT_ROOT,
      env: { ...process.env },
      encoding: 'utf8',
      timeout: 30_000,
    });
    const secondOutput = (second.stdout ?? '') + (second.stderr ?? '');
    expect(second.status, `script-with-test-arg run exit:\n${secondOutput.slice(-800)}`).toBe(0);
    expect(secondOutput.match(/tri script with test arg ran/g)?.length, 'the script ran exactly once').toBe(1);
    expect(fs.readFileSync(marker, 'utf8'), 'the script executed exactly once').toBe('x');
  } finally {
    scratch.cleanup();
  }
}, 60_000);
