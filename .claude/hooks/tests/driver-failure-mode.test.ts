import { expect, test } from 'bun:test';
import { dlopen, FFIType } from 'bun:ffi';
import { execFileSync, spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { chmodSync, closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, relative, resolve } from 'node:path';
import { createLinkedRepo, type LinkedRepo } from './harness/linked-repo';

/**
 * driver-failure-mode Test — review-B F5 round-3 proofs for the live
 * recorder/trace drivers, spawned as real processes with a stub claude on
 * PATH. No real session ever starts.
 *
 *  - record-mockup-bundle / record-mockup-video: claude exits 1 at the first
 *    Skill dispatch. The owned mkdtemp scratch and the consumer's
 *    .temp/mockup-* symlink must be gone at exit, the consumer flock must be
 *    released (a second run proceeds past the lock), and no recording file
 *    may land in the consumer or outside RECORDINGS_ROOT.
 *  - run-batch-lane-trace: caller-named --scratch-root keeps failure state and captures
 *    after a claude failure, removes the consumer; no batch-lane-trace-*
 *    default root appears in the private TMPDIR.
 *  - run-effort-guard-live: stub claude prints a session_id and exits 1 for
 *    every run. Owned root: receipts carry exit_code 1, exported .spec +
 *    runs.json land at --receipts, per-run consumers are pruned, the root is
 *    removed. Caller --scratch-root: consumers survive verbatim.
 *  - Every case asserts git status --porcelain --ignored is unchanged.
 *
 * Recorder cases run against a private linked repository (createLinkedRepo),
 * binding only CONSUMER_ROOT to an owned consumer. Fixture writes and cleanup
 * stay inside the test root, including when two worktree suites overlap.
 */

const repoRoot: string = resolve(import.meta.dir, '../../..');

const gitStatus = (): string =>
  execFileSync('git', ['status', '--porcelain', '--ignored'], { cwd: repoRoot, encoding: 'utf8' });

// Concurrent tests may remove pre-existing ignored entries; the contract is
// only that this run adds none.
const expectNoNewEntries = (before: string): void => {
  const beforeSet = new Set(before.split('\n').filter(Boolean));
  const gained = gitStatus().split('\n').filter((line) => line !== '' && !beforeSet.has(line));
  expect(gained, 'checkout gained entries: ' + gained.join(' ')).toEqual([]);
};

function stubBin(dir: string, entries: Record<string, string>): string {
  mkdirSync(dir, { recursive: true });
  for (const [name, body] of Object.entries(entries)) {
    const abs: string = join(dir, name);
    writeFileSync(abs, body);
    chmodSync(abs, 0o755);
  }
  return dir;
}

const STUB_CLAUSE_FAIL: string = '#!/bin/sh\necho stub-claude: refusing live session >&2\nexit 1\n';
const STUB_CLAUSE_EXIT_ONE: string = '#!/bin/sh\nprintf \'{"session_id":"stub-session"}\\n\'\nexit 1\n';
const STUB_BUN_OK: string = '#!/bin/sh\nexit 0\n';

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const abs: string = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(abs) : [abs];
  });
}

// --- recorder cases ---------------------------------------------------------

interface RecorderCase {
  name: string;
  script: string;
  scratchPrefix: string;
  linkRel: string;
  fixtureRoot: string;
}

const recorders: readonly RecorderCase[] = [
  {
    name: 'record-mockup-bundle.ts',
    script: './.claude/workflow/scripts/record-mockup-bundle.ts',
    scratchPrefix: 'mockup-bundle-',
    linkRel: '.temp/mockup-bundle',
    fixtureRoot: '.claude/hooks/tests/fixtures/mockup-bundle',
  },
  {
    name: 'record-mockup-video.ts',
    script: './.claude/workflow/scripts/record-mockup-video.ts',
    scratchPrefix: 'mockup-video-',
    linkRel: '.temp/mockup-video',
    fixtureRoot: '.claude/hooks/tests/fixtures/mockup-video',
  },
];

// Linked scratch repo: declared trees are symlink entries, so spawned entry
// points and every write target that must not reach the checkout are declared
// real. Entry scripts are realFiles because bun resolves __dirname through
// symlinked scripts — a linked entry would re-derive ROOT at the checkout.
// .claude/skills is a realDir because materializeScratchAssets creates new
// skill dirs inside the consumer's extracted tree; a linked dir would write
// into the checkout. Fixture dirs are realDirs because the recorder rmSyncs
// their entries (links drop the link, never the source bytes).
function buildRepo(): LinkedRepo {
  return createLinkedRepo('driver-failure-repo-', {
    dirs: ['.claude', 'integrations'],
    links: ['node_modules'],
    realDirs: [
      '.claude/skills',
      '.claude/hooks/tests/fixtures/mockup-bundle',
      '.claude/hooks/tests/fixtures/mockup-video',
    ],
    realFiles: [
      '.claude/workflow/scripts/lib/context-acceptance-consumer.ts',
      '.claude/workflow/scripts/record-mockup-bundle.ts',
      '.claude/workflow/scripts/record-mockup-video.ts',
      '.claude/workflow/scripts/run-batch-lane-trace.ts',
      '.claude/hooks/tests/driver-failure-mode.test.ts',
      'package.json', 'bun.lock', '.gitignore',
    ],
    commit: true,
  });
}

function prepareRecorder(scratch: string): { repo: LinkedRepo; consumer: string } {
  const repo: LinkedRepo = buildRepo();
  const consumer: string = join(scratch, 'consumer');
  const helper: string = join(repo.root, '.claude/workflow/scripts/lib/context-acceptance-consumer.ts');
  writeFileSync(helper, readFileSync(helper, 'utf8').replace(
    /export const CONSUMER_ROOT = [^;]+;/,
    'export const CONSUMER_ROOT = ' + JSON.stringify(consumer) + ';',
  ));
  // The consumer builder refuses a dirty worktree and archives HEAD, so the
  // CONSUMER_ROOT binding has to be committed into the fixture.
  execFileSync('git', ['add', '-u'], { cwd: repo.root });
  execFileSync('git', ['-c', 'user.name=Linked Fixture', '-c', 'user.email=linked@example.invalid', 'commit', '-qm', 'bind consumer root'], { cwd: repo.root });
  const home: string = join(scratch, 'home');
  mkdirSync(home);
  writeFileSync(join(home, '.claude.json'), JSON.stringify({ projects: { [consumer]: { hasTrustDialogAccepted: true } } }));
  return { repo, consumer };
}

for (const recorder of recorders) {
  test(recorder.name + ': claude exit 1 removes owned scratch, the consumer link, and releases the flock', () => {
    const scratch: string = mkdtempSync(join(tmpdir(), 'driver-failure-'));
    const statusBefore: string = gitStatus();
    const fixture: { repo: LinkedRepo; consumer: string } = prepareRecorder(scratch);
    try {
      const bin: string = stubBin(join(scratch, 'bin'), { claude: STUB_CLAUSE_FAIL, bun: STUB_BUN_OK });
      const env: NodeJS.ProcessEnv = {
        ...process.env,
        TMPDIR: scratch,
        HOME: join(scratch, 'home'),
        PATH: bin + delimiter + (process.env.PATH ?? ''),
      };
      const first: SpawnSyncReturns<string> = spawnSync(
        process.execPath,
        [recorder.script],
        { cwd: fixture.repo.root, env, encoding: 'utf8', timeout: 280000 },
      );
      expect(first.status, first.stdout + first.stderr).toBe(1);
      expect(first.stdout + first.stderr).toContain('claude exited 1');

      // Owned mkdtemp scratch + the consumer alias are gone.
      expect(readdirSync(scratch).filter((entry) => entry.startsWith(recorder.scratchPrefix))).toEqual([]);
      expect(existsSync(join(fixture.consumer, recorder.linkRel))).toBe(false);

      // The rebuilt consumer is empty after the recorder disposes it.
      const stray: string[] = listFiles(fixture.consumer)
        .map((abs) => relative(fixture.consumer, abs))
        .filter((rel) => !rel.startsWith('.claude/') && !rel.startsWith('.spec/'));
      expect(stray).toEqual([]);

      execFileSync('git', ['restore', '--worktree', '--', recorder.fixtureRoot], { cwd: fixture.repo.root });

      // The lane flock is released: a nonblocking LOCK_EX probe takes it,
      // then LOCK_UN frees the probe's own hold so nothing leaks.
      const libc = dlopen('libc.so.6', {
        flock: { args: [FFIType.i32, FFIType.i32], returns: FFIType.i32 },
      });
      const lockFd: number = openSync(fixture.consumer + '.flock', 'a', 0o600);
      const acquired: number = libc.symbols.flock(lockFd, 2 | 4); // LOCK_EX | LOCK_NB
      if (acquired === 0) libc.symbols.flock(lockFd, 8); // LOCK_UN
      libc.close();
      closeSync(lockFd);
      expect(acquired, 'consumer lane flock still held after driver exit').toBe(0);
    } finally {
      fixture.repo.cleanup();
      rmSync(scratch, { recursive: true, force: true });
    }
    expectNoNewEntries(statusBefore);
  }, 580000);
}

// --- run-batch-lane-trace ----------------------------------------------------

test('run-batch-lane-trace: claude failure keeps the caller-named debug root and creates no default root', () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'driver-failure-'));
  const statusBefore: string = gitStatus();
  const repo: LinkedRepo = buildRepo();
  try {
    // Sibling suite tests legitimately dirty the shared checkout mid-run,
    // which would trip assertCleanTree before the failure path. The driver
    // resolves ROOT from its own script location, so run the real script
    // from a private clean repo (same recorder-proof-isolation pattern).
    const bin: string = stubBin(join(scratch, 'bin'), { claude: STUB_CLAUSE_FAIL, bun: STUB_BUN_OK });
    const holder: string = join(scratch, 'caller-holder');
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      TMPDIR: scratch,
      HOME: join(scratch, 'home'),
      PATH: bin + delimiter + (process.env.PATH ?? ''),
    };
    const run: SpawnSyncReturns<string> = spawnSync(
      process.execPath,
      ['./.claude/workflow/scripts/run-batch-lane-trace.ts', '--scratch-root', holder],
      { cwd: repo.root, env, encoding: 'utf8', timeout: 280000 },
    );
    expect(run.status, run.stdout + run.stderr).toBe(1);
    expect(run.stdout + run.stderr).toContain('claude exited 1');

    // The holder keeps exactly one run dir whose name is <head7>-<stamp>;
    // it holds explicit failure evidence and no receipt or consumer scratch.
    const runDirs: string[] = readdirSync(holder);
    expect(runDirs).toHaveLength(1);
    const runDir: string = join(holder, runDirs[0]);
    expect(existsSync(join(runDir, 'trace-receipt.json'))).toBe(false);
    const consumer: string = join(runDir, 'consumer');
    expect(existsSync(consumer)).toBe(false);
    const failure: { exit_code: number; source_revision: string } = JSON.parse(readFileSync(join(runDir, 'failure.json'), 'utf8'));
    expect(failure.exit_code).toBe(1);
    expect(failure.source_revision).toBe(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo.root, encoding: 'utf8' }).trim());
    expect(existsSync(join(runDir, 'failure-state/workspaces/trace/orchestrator/state.md'))).toBe(true);
    expect(existsSync(join(runDir, 'failure-state/workspaces/trace/orchestrator/handoffs/trace-prep-001.json'))).toBe(true);

    // No owned batch-lane-trace-* default root appeared in the TMPDIR.
    expect(readdirSync(scratch).filter((entry) => entry.startsWith('batch-lane-trace-'))).toEqual([]);
  } finally {
    repo.cleanup();
    rmSync(scratch, { recursive: true, force: true });
  }
  expectNoNewEntries(statusBefore);
}, 300000);

// --- run-effort-guard-live ----------------------------------------------------

interface EffortReceipt {
  run: string;
  exit_code: number;
  consumer: string;
}

test('run-effort-guard-live: nonzero stub exits still record receipts, export .spec, and remove the owned root', () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'driver-failure-'));
  const statusBefore: string = gitStatus();
  try {
    const bin: string = stubBin(join(scratch, 'bin'), { claude: STUB_CLAUSE_EXIT_ONE });
    const receiptsPath: string = join(scratch, 'holder', 'runs.json');
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      TMPDIR: scratch,
      HOME: join(scratch, 'home'),
      PATH: bin + delimiter + (process.env.PATH ?? ''),
    };
    const run: SpawnSyncReturns<string> = spawnSync(
      process.execPath,
      ['./.claude/workflow/scripts/run-effort-guard-live.ts', '--receipts', receiptsPath],
      { cwd: repoRoot, env, encoding: 'utf8', timeout: 280000 },
    );
    expect(run.status, run.stdout + run.stderr).toBe(0);

    const rootLine: string = run.stdout.split('\n').find((line) => line.startsWith('scratch consumers under: '))!;
    const ownedRoot: string = rootLine.slice('scratch consumers under: '.length);
    expect(ownedRoot.startsWith(scratch)).toBe(true);
    // Owned root absent at exit: receipts were written and live outside it.
    expect(existsSync(ownedRoot)).toBe(false);

    const receipts: EffortReceipt[] = JSON.parse(readFileSync(receiptsPath, 'utf8'));
    expect(receipts).toHaveLength(4);
    for (const receipt of receipts) {
      expect(receipt.exit_code).toBe(1);
      expect(existsSync(join(receipt.consumer, '.spec', 'orchestrator', 'handoffs', 'live-' + receipt.run + '.json'))).toBe(true);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
  expectNoNewEntries(statusBefore);
}, 300000);

test('run-effort-guard-live: caller --scratch-root keeps consumers verbatim after nonzero stub exits', () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'driver-failure-'));
  const statusBefore: string = gitStatus();
  try {
    const bin: string = stubBin(join(scratch, 'bin'), { claude: STUB_CLAUSE_EXIT_ONE });
    const callerRoot: string = join(scratch, 'caller-scratch-root');
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      TMPDIR: scratch,
      HOME: join(scratch, 'home'),
      PATH: bin + delimiter + (process.env.PATH ?? ''),
    };
    const run: SpawnSyncReturns<string> = spawnSync(
      process.execPath,
      ['./.claude/workflow/scripts/run-effort-guard-live.ts', '--scratch-root', callerRoot],
      { cwd: repoRoot, env, encoding: 'utf8', timeout: 280000 },
    );
    expect(run.status, run.stdout + run.stderr).toBe(0);

    const receipts: EffortReceipt[] = JSON.parse(readFileSync(join(callerRoot, 'runs.json'), 'utf8'));
    expect(receipts).toHaveLength(4);
    for (const receipt of receipts) {
      expect(receipt.exit_code).toBe(1);
      // Caller-named holder: per-run consumers survive verbatim alongside
      // the exported .spec copies.
      expect(receipt.consumer).toBe(join(callerRoot, 'consumers', receipt.run));
      expect(existsSync(join(callerRoot, receipt.run, '.spec'))).toBe(true);
      expect(existsSync(join(callerRoot, 'consumers', receipt.run, '.spec'))).toBe(true);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
  expectNoNewEntries(statusBefore);
}, 300000);
