/**
 * capture-failure-mode Test
 *
 * review-B F5 round-3 proofs, slimmed: the client-voice capture drivers share
 * ONE failure path (stub 'claude' exits 1 -> launchSkillSession throws ->
 * driver catch -> finishEvidenceRun cleanup), so two spawned runs on the
 * smallest driver, capture-verify.ts, prove the mode; the per-driver
 * evidence layouts moved in-process to capture-failure-layouts.test.ts.
 *
 * The main invocation spawns the real driver (bun <script>) under a private TMPDIR and
 * a private HOME, with PATH prefixed by a stub 'claude' that exits 1, so
 * launchSkillSession takes its real failure path ('claude exited 1') at the
 * first session. Two variants:
 *
 *   caller   --evidence-root <holder> with an unrelated sentinel file and a
 *            stale trust-store entry under the holder prefix: the exit is
 *            non-zero, the failure evidence lands inside the holder, the
 *            sentinel survives, the stale trust entry is gone, and no
 *            consumer trees remain under the holder or TMPDIR outside the
 *            kept set.
 *   default  no flag: the printed 'evidence root: <dir>' under TMPDIR
 *            becomes the failure holder (kept + printed), with consumer
 *            trees pruned inside it. Run on capture-verify.ts only: a
 *            driver's default differs from caller only in the one
 *            mkdtemp expression that names the root; the failure path
 *            after it is the one caller mode runs on every driver.
 *
 * createReplayConsumer refuses a dirty worktree before any allocation, so
 * when the checkout is dirty the same invocation proves the documented
 * refusal instead of the failure-evidence path (the dirty branch asserts the
 * refusal and skips evidence assertions).
 *
 * The two scratch-lifetime witnesses no longer spawn the driver
 * (spawnCalls delta 0): they prepare roots only and exercise the driver's
 * real cleanup path in-process via cleanup()/finishEvidenceRun() from
 * capture-shared on the private roots; a node:os mock redirects os.homedir()
 * to the private home for the call (Bun pins HOME at process spawn).
 *
 * The checkout must not gain an entry: git status --porcelain --ignored is
 * snapshotted around the spawned pair. Witnesses watch a private dir
 * instead and never touch the checkout.
 */

import { expect, mock, test } from 'bun:test';
import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { delimiter, join, resolve } from 'node:path';
import { cleanup, finishEvidenceRun } from './fixtures/client-voice-spine/scripts/capture-shared';

const repoRoot: string = resolve(import.meta.dir, '../../..');
const scriptsDir: string = '.claude/hooks/tests/fixtures/client-voice-spine/scripts';

interface CaptureSpec {
  name: string;
  script: string;
  args: readonly string[];
  // Kept evidence shape on failure: root entries matching failurePrefix
  // must hold requiredRel inside (the named case evidence), and every other
  // root entry must match allowedRootEntry.
  failurePrefix: RegExp;
  requiredRel: readonly RegExp[];
  allowedRootEntry: readonly RegExp[];
}

const SENTINEL = 'sentinel.txt';

const VERIFY_CAPTURE: CaptureSpec = {
  name: 'capture-verify.ts --case record',
  script: scriptsDir + '/capture-verify.ts',
  args: ['--case', 'record'],
  failurePrefix: /^website$/,
  requiredRel: [/^website\/error\.txt$/],
  allowedRootEntry: [/^website$/, new RegExp('^' + SENTINEL + '$')],
};

interface ChildRun {
  exit: Promise<number | null>;
  output(): string;
}

let spawnCalls = 0;

const spawnChild = (args: readonly string[], env: NodeJS.ProcessEnv): ChildRun => {
  spawnCalls += 1;
  const child: ChildProcessWithoutNullStreams = spawn(process.execPath, [...args], { cwd: repoRoot, env });
  const chunks: Buffer[] = [];
  child.stdout.on('data', (chunk: Buffer): number => chunks.push(chunk));
  child.stderr.on('data', (chunk: Buffer): number => chunks.push(chunk));
  return { exit: new Promise<number | null>((resolveExit): void => { child.on('close', resolveExit); }), output: (): string => Buffer.concat(chunks).toString('utf8') };
};

const gitStatus = (): string => execFileSync('git', ['status', '--porcelain', '--ignored'], { cwd: repoRoot, encoding: 'utf8' });

const worktreeDirty = (): boolean =>
  execFileSync('git', ['status', '--porcelain'], { cwd: repoRoot, encoding: 'utf8' }).trim() !== '';

const realBunCache = (): string => {
  const home: string = process.env.HOME ?? '';
  return home === '' ? '' : join(home, '.bun', 'install', 'cache');
};

interface PreparedRoots {
  scratch: string;
  home: string;
  evidenceRoot: string;
  env: NodeJS.ProcessEnv;
  // Only the spawned prepare attaches a child.
  run?: ChildRun;
}

interface PreparedRun extends PreparedRoots {
  run: ChildRun;
}

// Private TMPDIR + private HOME + stub claude (exit 1), without the
// spawn: scratch-lifetime witnesses prepare roots only, and afterSetup
// still fires so a forced second-setup throw lands after registration.
// The bun install cache is shared read-only through BUN_INSTALL_CACHE_DIR
// so the consumer build can run 'bun install --frozen-lockfile' offline.
const prepareRoots = (variant: 'caller' | 'default', spec: CaptureSpec, pending?: string[], afterSetup?: () => void): PreparedRoots => {
  const scratch: string = mkdtempSync(join(process.env.TMPDIR ?? '/tmp', 'cfm-'));
  pending?.push(scratch);
  const home: string = join(scratch, 'home');
  mkdirSync(home, { recursive: true });
  const bin: string = join(scratch, 'bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'claude'), '#!/bin/sh\nexit 1\n');
  chmodSync(join(bin, 'claude'), 0o755);
  const evidenceRoot: string = join(scratch, 'holder');
  if (variant === 'caller') {
    mkdirSync(evidenceRoot, { recursive: true });
    writeFileSync(join(evidenceRoot, SENTINEL), 'unrelated caller evidence\n');
    writeFileSync(
      join(home, '.claude.json'),
      JSON.stringify({ projects: { [join(evidenceRoot, 'stale-consumer')]: {}, '/elsewhere/other': {} } }, null, 2) + '\n',
    );
  }
  const cache: string = realBunCache();
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    HOME: home,
    TMPDIR: scratch,
    PATH: join(scratch, 'bin') + delimiter + (process.env.PATH ?? ''),
    ...(cache === '' ? {} : { BUN_INSTALL_CACHE_DIR: cache }),
  };
  afterSetup?.();
  return { scratch, home, evidenceRoot, env };
};

const prepareRun = (variant: 'caller' | 'default', spec: CaptureSpec, pending?: string[], afterSetup?: () => void): PreparedRun => {
  const roots = prepareRoots(variant, spec, pending, afterSetup);
  const runArgs: readonly string[] = variant === 'caller' ? [...spec.args, '--evidence-root', roots.evidenceRoot] : spec.args;
  const run: ChildRun = spawnChild([spec.script, ...runArgs], roots.env);
  return { ...roots, run };
};

// All paths under dir (files and dirs), relative, sorted.
const tree = (dir: string): string[] => {
  const out: string[] = [];
  const visit = (prefix: string): void => {
    for (const name of readdirSync(join(dir, prefix))) {
      const rel: string = prefix === '' ? name : prefix + '/' + name;
      out.push(rel);
      if (statSync(join(dir, rel)).isDirectory()) visit(rel);
    }
  };
  visit('');
  return out.sort();
};

const trustKeys = (home: string): string[] => {
  const store: string = join(home, '.claude.json');
  if (!existsSync(store)) return [];
  const data = JSON.parse(readFileSync(store, 'utf8')) as { projects?: Record<string, unknown> };
  return Object.keys(data.projects ?? {});
};

// Failure-evidence boundary assertions shared by both variants.
const expectKeptFailure = (spec: CaptureSpec, evidenceRoot: string, output: string, sentinelExpected: boolean): void => {
  expect(existsSync(evidenceRoot), 'evidence root missing: ' + output).toBe(true);
  const entries: string[] = readdirSync(evidenceRoot).sort();
  for (const entry of entries) {
    expect(
      spec.allowedRootEntry.some((allowed) => allowed.test(entry)),
      spec.name + ': unexpected entry under evidence root: ' + entry + ' (all: ' + entries.join(', ') + ')\n' + output,
    ).toBe(true);
  }
  const failureDirs: string[] = entries.filter((entry) => spec.failurePrefix.test(entry));
  expect(failureDirs.length, spec.name + ': no failure evidence under ' + evidenceRoot + ': ' + output).toBeGreaterThan(0);
  const paths: string[] = tree(evidenceRoot);
  for (const required of spec.requiredRel) {
    expect(paths.some((rel) => required.test(rel)), spec.name + ': missing kept evidence ' + required + ' in ' + paths.join(', ') + '\n' + output).toBe(true);
  }
  // No owned consumer/scratch trees outside the kept set: the case evidence
  // dirs (evidenceDir) are named <case>-<pin> and are cleaned by the driver,
  // and pitch reduces its consumer to .spec/.temp before keeping it.
  expect(
    paths.some((rel) => /consumer\/(node_modules|\.claude)(\/|$)/.test(rel)),
    spec.name + ': consumer tree leaked outside the kept set: ' + paths.join(', ') + '\n' + output,
  ).toBe(false);
  if (sentinelExpected) {
    expect(existsSync(join(evidenceRoot, SENTINEL)), spec.name + ': caller sentinel removed\n' + output).toBe(true);
  }
};

// ---------------------------------------------------------------------------
// Scratch lifetime (scratch-lifetime leaf, criterion 3): prepared roots are
// registered for removal as soon as they exist, and a failed no-new-entries
// check still removes them — the check runs first, removal in a nested finally.
// ---------------------------------------------------------------------------

// Registration + drain shared by the lifetime proofs and the main test: every
// prepared root lands in pending the moment prepareRoots creates it, and the
// caller's finally drains pending so removal cannot be skipped by a throwing
// setup or a failing check.
const drainPending = (pending: string[]): void => {
  for (const root of pending.splice(0)) rmSync(root, { recursive: true, force: true });
};

// Watched-entry check shared by the checkout snapshot and witness-private
// dirs: THIS run adds no entry, not that the whole status is frozen.
interface EntryWatch {
  name: string;
  snapshot(): string;
}

const expectNoNew = (watch: EntryWatch, before: string): void => {
  const beforeSet = new Set(before.split('\n').filter(Boolean));
  const gained = watch.snapshot().split('\n').filter((line) => line !== '' && !beforeSet.has(line));
  expect(gained, watch.name + ' gained entries: ' + gained.join(' ')).toEqual([]);
};

const gitWatch = (name: string): EntryWatch => ({ name, snapshot: () => gitStatus() });
const dirWatch = (dir: string, name: string): EntryWatch => ({ name, snapshot: () => readdirSync(dir).sort().join('\n') });

// Caller-variant cleanup proof shared by both witnesses: the driver's real
// cleanup path (cleanup(), or finishEvidenceRun() which calls it) must remove
// a fabricated case dir, keep the caller sentinel, and drop the stale trust
// key under the evidence root — the same things the spawned runs proved.
// Bun's os.homedir() reads HOME once at process spawn, so assigning
// process.env.HOME cannot redirect the trust store the driver's cleanup
// edits; the node:os mock below makes homedir() read a mutable privateHome
// pointer that withPrivateHome sets per call (and restores in finally).
// The only os.homedir callers in this file's import graph are
// capture-shared's removeTrustEntries and its jq absence check.
let privateHome: string | null = null;
mock.module('node:os', () => {
  const real = import.meta.require('node:os') as typeof import('node:os');
  return { ...real, homedir: (): string => privateHome ?? real.homedir() };
});

const expectCleanupProved = (roots: PreparedRoots, caseDir: string, absenceOk: boolean): void => {
  expect(existsSync(caseDir), 'case dir must be removed: ' + caseDir).toBe(false);
  expect(existsSync(join(roots.evidenceRoot, SENTINEL)), 'caller sentinel removed').toBe(true);
  expect(existsSync(roots.evidenceRoot), 'non-empty evidence root must survive').toBe(true);
  const keys: string[] = trustKeys(roots.home);
  expect(keys.filter((key) => key.startsWith(roots.evidenceRoot)), 'trust entries under the evidence root survived: ' + keys.join(', ')).toEqual([]);
  expect(absenceOk, 'absence check failed inside cleanup').toBe(true);
};

const withPrivateHome = (home: string, run: () => void): void => {
  const saved: string | undefined = process.env.HOME;
  privateHome = home;
  process.env.HOME = home;
  try {
    run();
  } finally {
    privateHome = null;
    process.env.HOME = saved;
  }
};

const exerciseCleanup = (roots: PreparedRoots): void => {
  const caseDir: string = join(roots.evidenceRoot, 'website-record-pin');
  mkdirSync(caseDir, { recursive: true });
  writeFileSync(join(caseDir, 'error.txt'), 'claude exited 1\n');
  withPrivateHome(roots.home, () => expectCleanupProved(roots, caseDir, cleanup(roots.evidenceRoot, caseDir)));
};

const exerciseFinishRun = (roots: PreparedRoots): void => {
  const caseDir: string = join(roots.evidenceRoot, 'website-record-pin');
  mkdirSync(caseDir, { recursive: true });
  writeFileSync(join(caseDir, 'error.txt'), 'claude exited 1\n');
  withPrivateHome(roots.home, () => expectCleanupProved(roots, caseDir, finishEvidenceRun(roots.evidenceRoot, [caseDir], false, false) === 0));
};

type Prepare<P extends PreparedRoots> = (variant: 'caller' | 'default', spec: CaptureSpec, pending: string[], afterSetup?: () => void) => P;

interface PairOptions<P extends PreparedRoots> {
  // Roots-only prepare for the spawn-free witnesses; default spawns.
  prepare?: Prepare<P>;
  // Witnesses watch a private dir; default diffs the real checkout status.
  watch?: EntryWatch;
  // Forced throw inside the second setup, after its root registered.
  afterSecondSetup?: () => void;
  // Runs with the caller prepared, before the second setup: witness 1's
  // cleanup proof needs live roots while the pair's assertion never runs.
  onCallerPrepared?: (caller: P) => void;
  // Overrides the baseline the finally's check diffs against.
  statusBefore?: string;
}

// The main invocation's cleanup path, shared with the lifetime proofs below:
// both prepare calls run inside try with every root in pending the moment it
// exists; finally runs the no-new-entries check first, then drains pending in
// a nested finally so a failed check still removes roots. Spawned children
// (main invocation only) are awaited before drain so no child outlives its
// root; roots-only prepares have no child to await.
const runCapturePair = async <P extends PreparedRoots>(
  spec: CaptureSpec,
  assertions: (runs: { caller: P; fallback: P }, dirty: boolean) => Promise<void> | void,
  options?: PairOptions<P>,
): Promise<void> => {
  const prepare: Prepare<P> = options?.prepare ?? (prepareRun as Prepare<P>);
  const watch: EntryWatch = options?.watch ?? gitWatch(spec.name + ' caller+default run');
  const pending: string[] = [];
  const awaited: P[] = [];
  const statusBefore: string = options?.statusBefore ?? watch.snapshot();
  const dirty: boolean = worktreeDirty();
  try {
    const caller: P = prepare('caller', spec, pending);
    awaited.push(caller);
    options?.onCallerPrepared?.(caller);
    const fallback: P = prepare('default', spec, pending, options?.afterSecondSetup);
    awaited.push(fallback);
    await assertions({ caller, fallback }, dirty);
  } finally {
    await Promise.all(awaited.map((prepared) => prepared.run?.exit));
    // In finally so a run that dirties the checkout fails this test too:
    // expect throws and aborts the test, but the finally still runs, and
    // removal must survive a failed check — hence the nested finally.
    try {
      expectNoNew(watch, statusBefore);
    } finally {
      drainPending(pending);
    }
  }
};

test('a failing second prepare still removes the first scratch root', async () => {
  const spec: CaptureSpec = VERIFY_CAPTURE;
  const spawnsAtStart = spawnCalls;
  const before: ReadonlySet<string> = new Set(readdirSync(process.env.TMPDIR ?? '/tmp'));
  // The pair never reaches its assertions, so the driver's real cleanup path
  // runs on the caller roots from onCallerPrepared while they still live.
  const watchRoot: string = mkdtempSync(join(process.env.TMPDIR ?? '/tmp', 'cfmw-'));
  try {
    await expect(
      runCapturePair(spec, () => {}, {
        prepare: prepareRoots,
        watch: dirWatch(watchRoot, 'witness watch dir'),
        onCallerPrepared: exerciseCleanup,
        afterSecondSetup: () => {
          throw new Error('forced second-setup failure');
        },
      }),
    ).rejects.toThrow('forced second-setup failure');
  } finally {
    rmSync(watchRoot, { recursive: true, force: true });
  }
  const leaked: string[] = readdirSync(process.env.TMPDIR ?? '/tmp').filter(
    (entry) => entry.startsWith('cfm-') && !before.has(entry),
  );
  expect(leaked, 'cfm-* roots left under TMPDIR: ' + leaked.join(', ')).toEqual([]);
  expect(spawnCalls - spawnsAtStart, 'cleanup witness must not launch a capture driver').toBe(0);
}, 120000);

test('a failed new-entries check still removes prepared roots', async () => {
  const spec: CaptureSpec = VERIFY_CAPTURE;
  const spawnsAtStart = spawnCalls;
  const before: ReadonlySet<string> = new Set(readdirSync(process.env.TMPDIR ?? '/tmp'));
  // The check diffs a private watched dir now that witnesses do not touch
  // the checkout: a baseline missing the seeded entry makes the real check
  // observe one new entry after the assertions run — check-before-removal
  // ordering — with no write inside the checkout.
  const watchRoot: string = mkdtempSync(join(process.env.TMPDIR ?? '/tmp', 'cfmw-'));
  try {
    writeFileSync(join(watchRoot, 'seed.txt'), 'seed\n');
    const watch: EntryWatch = dirWatch(watchRoot, 'witness watch dir');
    const statusBefore: string = watch.snapshot().replace(/^seed\.txt$/m, '');
    expect(statusBefore, 'baseline trick must drop the seeded entry').not.toContain('seed.txt');
    let proofError: unknown = null;
    let checkError: unknown = null;
    try {
      await runCapturePair(spec, ({ caller }) => {
        try {
          exerciseFinishRun(caller);
        } catch (error) {
          proofError = error;
        }
      }, { prepare: prepareRoots, watch, statusBefore });
    } catch (error) {
      checkError = error;
    }
    expect(proofError, 'driver cleanup proof must not fail: ' + String(proofError)).toBeNull();
    expect(checkError instanceof Error, 'the new-entries check must fail on the gained seed entry').toBe(true);
  } finally {
    rmSync(watchRoot, { recursive: true, force: true });
  }
  const leaked: string[] = readdirSync(process.env.TMPDIR ?? '/tmp').filter(
    (entry) => entry.startsWith('cfm-') && !before.has(entry),
  );
  expect(leaked, 'cfm-* roots left under TMPDIR: ' + leaked.join(', ')).toEqual([]);
  expect(spawnCalls - spawnsAtStart, 'cleanup witness must not launch a capture driver').toBe(0);
}, 120000);

test(
  VERIFY_CAPTURE.name + ' keeps failure evidence at caller and default holders',
  async () => {
    const spec: CaptureSpec = VERIFY_CAPTURE;
    await runCapturePair<PreparedRun>(spec, async ({ caller, fallback }, dirty) => {
      const [callerCode, defaultCode]: Array<number | null> = await Promise.all([caller.run.exit, fallback.run.exit]);
      const callerOutput: string = caller.run.output();
      const defaultOutput: string = fallback.run.output();
      expect(callerCode, spec.name + ' caller run must exit non-zero on a stub-claude failure:\n' + callerOutput).not.toBe(0);
      expect(defaultCode, spec.name + ' default run must exit non-zero on a stub-claude failure:\n' + defaultOutput).not.toBe(0);
      if (dirty) {
        expect(callerOutput, 'dirty-tree invocation must hit the documented refusal').toContain('dirty-worktree');
        expect(
          readdirSync(caller.evidenceRoot).filter((entry) => spec.failurePrefix.test(entry)),
          'refusal allocated failure evidence',
        ).toEqual([]);
        expect(defaultOutput, 'dirty-tree invocation must hit the documented refusal').toContain('dirty-worktree');
      } else {
        expect(callerOutput, spec.name + ': the stub claude must be the failure point:\n' + callerOutput).toContain('claude exited 1');
        expectKeptFailure(spec, caller.evidenceRoot, callerOutput, true);
        // Trust entries scoped under the evidence root are removed.
        const callerKeys: string[] = trustKeys(caller.home);
        expect(callerKeys.filter((key) => key.startsWith(caller.evidenceRoot)), 'trust entries under the evidence root survived: ' + callerKeys.join(', ')).toEqual([]);

        const rootMatch = /evidence root: (\/[^\s]+)/.exec(defaultOutput);
        expect(rootMatch, spec.name + ': no printed evidence root:\n' + defaultOutput).not.toBeNull();
        const evidenceRoot: string = rootMatch![1];
        expect(evidenceRoot.startsWith(fallback.scratch), spec.name + ': default root ' + evidenceRoot + ' escaped the private TMPDIR').toBe(true);
        expect(defaultOutput, spec.name + ': the stub claude must be the failure point:\n' + defaultOutput).toContain('claude exited 1');
        expect(existsSync(evidenceRoot), spec.name + ': default root must survive as the failure holder:\n' + defaultOutput).toBe(true);
        expectKeptFailure(spec, evidenceRoot, defaultOutput, false);
        const keys: string[] = trustKeys(fallback.home);
        expect(keys.filter((key) => key.startsWith(evidenceRoot)), 'trust entries under the default root survived: ' + keys.join(', ')).toEqual([]);
      }
    });
  },
  480000,
);
