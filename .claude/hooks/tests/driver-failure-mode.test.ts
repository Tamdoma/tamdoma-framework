import { afterAll, expect, test } from 'bun:test';
import { execFileSync, spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, relative, resolve } from 'node:path';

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
 *  - run-batch-lane-trace: caller-named --scratch-root keeps the debug tree
 *    (consumer + seeds + handoff) after a claude failure; no batch-lane-trace-*
 *    default root appears in the private TMPDIR.
 *  - run-effort-guard-live: stub claude prints a session_id and exits 1 for
 *    every run. Owned root: receipts carry exit_code 1, exported .spec +
 *    runs.json land at --receipts, per-run consumers are pruned, the root is
 *    removed. Caller --scratch-root: consumers survive verbatim.
 *  - Every case asserts git status --porcelain --ignored is unchanged.
 *
 * The mockup recorders' contract consumer lives at the fixed CONSUMER_ROOT
 * path in the main checkout. The cases run --no-rebuild against a minimal
 * seeded consumer (only the blueprint file they read), restore it
 * afterwards, and abort the restore whenever a foreign rebuild replaced the
 * consumer mid-test (sentinel check).
 */

const repoRoot: string = resolve(import.meta.dir, '../../..');
const CONSUMER: string = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer';
const BLUEPRINT_REL: string = '.claude/workspaces/website/blueprints/local-business-website.md';
const SENTINEL: string = join(CONSUMER, '.driver-failure-mode-seed');

const gitStatus = (): string =>
  execFileSync('git', ['status', '--porcelain', '--ignored'], { cwd: repoRoot, encoding: 'utf8' });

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

// Seed only what --no-rebuild needs: .claude exists plus the blueprint file
// setWorkspacePhase reads. Anything else the walk needs is stub-bun skipped
// or fails at the claude spawn first.
interface ConsumerSeed { baseline: string[]; workspacesPreexisting: boolean }

function seedConsumer(): ConsumerSeed {
  const baseline: string[] = existsSync(CONSUMER) ? readdirSync(CONSUMER) : [];
  const workspacesPreexisting: boolean = existsSync(join(CONSUMER, '.claude', 'workspaces'));
  mkdirSync(dirname(join(CONSUMER, BLUEPRINT_REL)), { recursive: true });
  writeFileSync(
    join(CONSUMER, BLUEPRINT_REL),
    readFileSync(join(repoRoot, BLUEPRINT_REL), 'utf8'),
  );
  writeFileSync(SENTINEL, 'driver-failure-mode.test\n');
  return { baseline, workspacesPreexisting };
}

// Remove only the entries this run added; a foreign rebuild wipes the
// sentinel, in which case nothing here belongs to this test anymore.
function restoreConsumer(seed: ConsumerSeed): void {
  if (!existsSync(SENTINEL)) return;
  for (const entry of readdirSync(CONSUMER)) {
    if (seed.baseline.includes(entry)) continue;
    rmSync(join(CONSUMER, entry), { recursive: true, force: true });
  }
  // A baseline .claude is foreign, but the workspaces subtree was still
  // seeded by this run and must not outlive it.
  if (seed.baseline.includes('.claude') && !seed.workspacesPreexisting) {
    rmSync(join(CONSUMER, '.claude', 'workspaces'), { recursive: true, force: true });
  }
}

for (const recorder of recorders) {
  test(recorder.name + ': claude exit 1 removes owned scratch, the consumer link, and releases the flock', () => {
    const scratch: string = mkdtempSync(join(tmpdir(), 'driver-failure-'));
    const statusBefore: string = gitStatus();
    const seed: ConsumerSeed = seedConsumer();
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
        [recorder.script, '--no-rebuild'],
        { cwd: repoRoot, env, encoding: 'utf8', timeout: 280000 },
      );
      expect(first.status, first.stdout + first.stderr).toBe(1);
      expect(first.stdout + first.stderr).toContain('claude exited 1');

      // Owned mkdtemp scratch + the consumer alias are gone.
      expect(readdirSync(scratch).filter((entry) => entry.startsWith(recorder.scratchPrefix))).toEqual([]);
      expect(existsSync(join(CONSUMER, recorder.linkRel))).toBe(false);

      // No recording artifacts landed in the consumer: only the seeded
      // .claude/.spec trees and the sentinel remain.
      const stray: string[] = listFiles(CONSUMER)
        .map((abs) => relative(CONSUMER, abs))
        .filter((rel) => !rel.startsWith('.claude/') && !rel.startsWith('.spec/') && rel !== '.driver-failure-mode-seed');
      expect(stray).toEqual([]);

      // The flock is released: a second run proceeds past the lock and
      // fails at the same claude boundary instead of blocking.
      const second: SpawnSyncReturns<string> = spawnSync(
        process.execPath,
        [recorder.script, '--no-rebuild'],
        { cwd: repoRoot, env, encoding: 'utf8', timeout: 280000 },
      );
      expect(second.status, second.stdout + second.stderr).toBe(1);
      expect(second.stdout + second.stderr).toContain('claude exited 1');
      expect(readdirSync(scratch).filter((entry) => entry.startsWith(recorder.scratchPrefix))).toEqual([]);
      expect(existsSync(join(CONSUMER, recorder.linkRel))).toBe(false);
    } finally {
      restoreConsumer(seed);
      rmSync(scratch, { recursive: true, force: true });
      // A failed walk clears RECORDINGS_ROOT/recordings|evidence|delivery
      // before the claude spawn; restore the committed fixture tree.
      execFileSync('git', ['restore', '--source=HEAD', '--worktree', '--', recorder.fixtureRoot], { cwd: repoRoot });
      execFileSync('git', ['clean', '-fdx', '--', recorder.fixtureRoot], { cwd: repoRoot });
    }
    expect(gitStatus()).toBe(statusBefore);
  }, 580000);
}

// --- run-batch-lane-trace ----------------------------------------------------

test('run-batch-lane-trace: claude failure keeps the caller-named debug root and creates no default root', () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'driver-failure-'));
  const statusBefore: string = gitStatus();
  try {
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
      { cwd: repoRoot, env, encoding: 'utf8', timeout: 280000 },
    );
    expect(run.status, run.stdout + run.stderr).toBe(1);
    expect(run.stdout + run.stderr).toContain('claude exited 1');

    // The holder keeps exactly one run dir whose name is <head7>-<stamp>;
    // it holds the built consumer debug tree and no receipt.
    const runDirs: string[] = readdirSync(holder);
    expect(runDirs).toHaveLength(1);
    const runDir: string = join(holder, runDirs[0]);
    expect(existsSync(join(runDir, 'trace-receipt.json'))).toBe(false);
    const consumer: string = join(runDir, 'consumer');
    expect(existsSync(join(consumer, '.claude'))).toBe(true);
    expect(existsSync(join(consumer, 'integrations'))).toBe(true);
    expect(existsSync(join(consumer, '.spec/workspaces/trace/orchestrator/state.md'))).toBe(true);
    expect(existsSync(join(consumer, '.spec/workspaces/trace/orchestrator/handoffs/trace-prep-001.json'))).toBe(true);

    // No owned batch-lane-trace-* default root appeared in the TMPDIR.
    expect(readdirSync(scratch).filter((entry) => entry.startsWith('batch-lane-trace-'))).toEqual([]);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
  expect(gitStatus()).toBe(statusBefore);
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
  expect(gitStatus()).toBe(statusBefore);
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
  expect(gitStatus()).toBe(statusBefore);
}, 300000);

// If a recorder test died between seed and restore, drop the seeded entries
// now; the sentinel guard makes a foreign-rebuilt consumer a no-op.
afterAll((): void => {
  if (!existsSync(SENTINEL)) return;
  for (const entry of readdirSync(CONSUMER)) {
    rmSync(join(CONSUMER, entry), { recursive: true, force: true });
  }
});
