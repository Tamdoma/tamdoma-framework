/**
 * HELD-LEASE BARRIER TESTS (session-lease unit 8)
 *
 * Proves the held-lease context rule with a controlled Promise barrier:
 * withLeaseAdmission parked mid-callback holds the lease lock while a nested
 * call reuses the same HeldLease and an unrelated call in a spawned process
 * waits on the lock, then runs after release. Rejected and throwing paths
 * leave no active context and no lock file; absent and expired lease files
 * return unowned with zero callbacks.
 *
 * Plan D11, acceptance 13. Call shapes copied from session-lease.ts;
 * per-test mkdtempSync spec root copied from hook-state.test.ts isolation.
 */

import { test, expect, beforeEach, afterEach } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { pathToFileURL } from 'url';
import {
  LEASE_IDLE_MS,
  leasePath,
  withLeaseAdmission,
  withLeaseLock,
  withLeaseOwner
} from '../infrastructure/session-lease';
import type { HeldLease, LeaseResult } from '../infrastructure/session-lease';
import { resetTestSpecRoot, setTestSpecRoot } from '../infrastructure/paths';

const PRELOAD_SPEC_ROOT = process.env.TAMDOMA_TEST_SPEC_ROOT;
const SESSION_A = 'sess-held-a';
const NOW = 1_800_000_000_000;

let specRoot = '';

beforeEach(() => {
  specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'session-lease-held-'));
  setTestSpecRoot(specRoot);
});

afterEach(() => {
  if (PRELOAD_SPEC_ROOT === undefined) {
    resetTestSpecRoot();
  } else {
    setTestSpecRoot(PRELOAD_SPEC_ROOT);
  }
  if (specRoot !== '') {
    fs.rmSync(specRoot, { recursive: true, force: true });
    specRoot = '';
  }
});

function lockPath(): string {
  return `${leasePath()}.lock`;
}

function lockExists(): boolean {
  return fs.existsSync(lockPath());
}

function writeLease(sessionId: string, lastSeen: number): void {
  fs.mkdirSync(path.dirname(leasePath()), { recursive: true });
  fs.writeFileSync(leasePath(), JSON.stringify({ session_id: sessionId, last_seen: lastSeen }));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForFile(filePath: string, timeoutMs = 15000): Promise<void> {
  const start = Date.now();
  while (!fs.existsSync(filePath)) {
    if (Date.now() - start > timeoutMs) {
      throw new Error(`timed out waiting for ${filePath}`);
    }
    await sleep(25);
  }
}

type Settled<T> = { kind: 'resolved'; value: T } | { kind: 'rejected'; error: unknown };

function capture<T>(promise: Promise<T>): Promise<Settled<T>> {
  return promise.then(
    (value): Settled<T> => ({ kind: 'resolved', value }),
    (error: unknown): Settled<T> => ({ kind: 'rejected', error })
  );
}

test('s8-c1+c2: nested call reuses the held context; unrelated call waits on the lock then runs', async () => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });

  let heldRef: HeldLease | null = null;
  let nestedResult: LeaseResult<string> | null = null;
  let nestedHeld: HeldLease | null = null;

  // Runs synchronously to the gate: lock taken, lease written, nested done.
  const admission = withLeaseAdmission(SESSION_A, NOW, async (held) => {
    heldRef = held;
    nestedResult = withLeaseOwner(SESSION_A, NOW, held, (nested) => {
      nestedHeld = nested;
      return 'nested';
    });
    await gate;
    return { decision: 'allow' };
  });

  expect(heldRef, 'admission handed out a held context').not.toBeNull();
  expect(heldRef!.active, 'context stays active at the barrier').toBe(true);
  expect(lockExists(), 'the admission holds the one lock file').toBe(true);
  expect(fs.readFileSync(lockPath(), 'utf8').trim(), 'lock belongs to this process').toBe(String(process.pid));

  // Criterion 1: the nested call ran under the held context as owner with no
  // second acquire (a re-acquire would have deadlocked on the held lock).
  expect(nestedResult!.status, 'nested call ran as lease owner').toBe('owner');
  if (nestedResult!.status === 'owner') {
    expect(nestedResult!.value).toBe('nested');
  }
  expect(nestedHeld, 'nested call received the same held context').toBe(heldRef);
  expect(nestedHeld!.active, 'context was active inside the nested call').toBe(true);
  expect(fs.existsSync(leasePath()), 'lease file written once by the admission').toBe(true);

  // Criterion 2: an unrelated call with no context in a second process marks
  // its attempt, then spins on the held lock instead of running.
  const attemptMarker = path.join(specRoot, 'contender-attempted');
  const ranMarker = path.join(specRoot, 'contender-ran');
  const moduleUrl = pathToFileURL(path.join(__dirname, '..', 'infrastructure', 'session-lease.ts')).href;
  const childCode = [
    '(async () => {',
    "  const fs = await import('node:fs');",
    `  const { withLeaseLock } = await import('${moduleUrl}');`,
    '  fs.writeFileSync(process.env.LEASE_HELD_ATTEMPT, \'attempt\');',
    "  const value = withLeaseLock(null, () => 'contender-ran');",
    '  fs.writeFileSync(process.env.LEASE_HELD_RAN, String(value));',
    "  process.stdout.write('CONTENDER:' + value + '\\n');",
    '})();'
  ].join('\n');
  const child = Bun.spawn([process.execPath, '-e', childCode], {
    env: {
      ...process.env,
      TAMDOMA_TEST_SPEC_ROOT: specRoot,
      LEASE_HELD_ATTEMPT: attemptMarker,
      LEASE_HELD_RAN: ranMarker
    },
    stdout: 'pipe',
    stderr: 'pipe'
  });
  let childExited = false;
  child.exited.then(() => { childExited = true; });

  await waitForFile(attemptMarker);
  await sleep(300);
  expect(childExited, 'unrelated call still waits on the held lock').toBe(false);
  expect(fs.existsSync(ranMarker), 'contender callback has not run at the barrier').toBe(false);

  release();
  const admissionResult = await admission;
  expect(admissionResult.status).toBe('owner');
  if (admissionResult.status === 'owner') {
    expect(admissionResult.value.decision).toBe('allow');
  }

  const exitCode = await child.exited;
  const stdout = await new Response(child.stdout).text();
  const stderr = await new Response(child.stderr).text();
  expect(exitCode, `contender acquired and exited cleanly: ${stderr}`).toBe(0);
  expect(stdout).toContain('contender-ran');
  expect(fs.existsSync(ranMarker), 'contender ran after the lock released').toBe(true);

  expect(heldRef!.active, 'context deactivated once the admission settled').toBe(false);
  expect(lockExists(), 'no lock file left after admission and contender').toBe(false);
}, { timeout: 30000 });

test('s8-c3: rejected admission leaves no active context and no lock; next call acquires', async () => {
  let seen: HeldLease | null = null;
  const settled = await capture(withLeaseAdmission(SESSION_A, NOW, (held) => {
    seen = held;
    return Promise.reject(new Error('admission-rejected'));
  }));

  expect(settled.kind, 'rejected admission propagates').toBe('rejected');
  if (settled.kind === 'rejected') {
    expect((settled.error as Error).message).toBe('admission-rejected');
  }
  expect(seen, 'admission handed out a held context').not.toBeNull();
  expect(seen!.active, 'rejected admission deactivated the context').toBe(false);
  expect(lockExists(), 'rejected admission left no lock file').toBe(false);

  const value = withLeaseLock(null, () => 'next-call-ran');
  expect(value, 'a subsequent call acquires the lock and runs').toBe('next-call-ran');
  expect(lockExists(), 'subsequent call left no lock file').toBe(false);
});

test('s8-c4: throwing nested callback leaves no active context and no lock; next call acquires', async () => {
  let heldRef: HeldLease | null = null;
  const settled = await capture(withLeaseAdmission(SESSION_A, NOW, async (held) => {
    heldRef = held;
    withLeaseOwner(SESSION_A, NOW, held, () => {
      throw new Error('nested-throw');
    });
    return { decision: 'allow' };
  }));

  expect(settled.kind, 'nested throw propagates out of the admission').toBe('rejected');
  if (settled.kind === 'rejected') {
    expect((settled.error as Error).message).toBe('nested-throw');
  }
  expect(heldRef, 'admission handed out a held context').not.toBeNull();
  expect(heldRef!.active, 'throwing nested callback deactivated the context').toBe(false);
  expect(lockExists(), 'throwing nested callback left no lock file').toBe(false);

  const value = withLeaseLock(null, () => 'after-throw-ran');
  expect(value, 'a subsequent call acquires the lock and runs').toBe('after-throw-ran');
  expect(lockExists(), 'subsequent call left no lock file').toBe(false);
});

test('s8-c5: withLeaseOwner returns unowned on absent and expired leases, running nothing', () => {
  let runs = 0;
  const callback = () => { runs += 1; return 'ran'; };

  const absent = withLeaseOwner(SESSION_A, NOW, null, callback);
  expect(absent).toEqual({ status: 'refused', reason: 'unowned' });
  expect(runs, 'absent lease ran zero callbacks').toBe(0);
  expect(fs.existsSync(leasePath()), 'absent case created no lease file').toBe(false);
  expect(lockExists(), 'absent case left no lock file').toBe(false);

  // Expired lease: file on disk, clock past the idle limit. Even the recorded
  // owner gets unowned; the stale bytes are neither renewed nor taken.
  writeLease(SESSION_A, NOW - LEASE_IDLE_MS - 1000);
  const leaseBytes = fs.readFileSync(leasePath());
  const expired = withLeaseOwner(SESSION_A, NOW, null, callback);
  expect(expired).toEqual({ status: 'refused', reason: 'unowned' });
  expect(runs, 'expired lease ran zero callbacks').toBe(0);
  expect(fs.readFileSync(leasePath()).equals(leaseBytes), 'expired lease bytes unchanged').toBe(true);
  expect(lockExists(), 'expired case left no lock file').toBe(false);
});
