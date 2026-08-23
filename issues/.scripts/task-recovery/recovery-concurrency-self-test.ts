#!/usr/bin/env bun

import { runExecFileSync, runSpawn } from '../child-process';
import * as fs from 'fs';
import * as path from 'path';
import { pathToFileURL } from 'url';
import {
  RUN_STATUS_HOOK_DIR_ENV,
  RUN_STATUS_HOOK_STAGE_ENV,
  RUN_STATUS_HOOK_TAG_ENV,
  RUN_STATUS_LOCK_RETRY_MS,
  sleepMs
} from '../lifecycle';
import type { TaskRecoveryIdentity, TaskRecoveryNarrative } from './recovery-model';
import { TASK_RECOVERY_WRITE_HOOK_STAGE, readTaskRecoveryPacket } from './recovery-store';

// A single refresh in its own process. It pauses inside the packet lock at
// `TASK_RECOVERY_WRITE_HOOK_STAGE`, so the parent can hold one writer there and observe what the
// other writer does, then reports its own completion through a marker file: the parent polls
// synchronously and never runs an event loop that could deliver a process exit.
const CHILD_REFRESH_SCRIPT = [
  "import * as fs from 'node:fs';",
  '',
  'const donePath = process.env.TASK_RECOVERY_DONE_PATH;',
  'try {',
  '  const store = await import(process.env.TASK_RECOVERY_STORE_URL);',
  '  const fingerprint = await import(process.env.TASK_RECOVERY_FINGERPRINT_URL);',
  '  store.refreshTaskRecoveryPacket({',
  '    controlRoot: process.env.TASK_RECOVERY_CONTROL_ROOT,',
  '    worktreePath: process.env.TASK_RECOVERY_WORKTREE,',
  '    identity: JSON.parse(process.env.TASK_RECOVERY_IDENTITY),',
  '    narrative: JSON.parse(process.env.TASK_RECOVERY_NARRATIVE),',
  '    effects: fingerprint.nodeRecoveryEvidenceEffects',
  '  });',
  "  fs.writeFileSync(donePath, 'ok', 'utf8');",
  '} catch (error) {',
  "  fs.writeFileSync(`${donePath}.error`, error instanceof Error ? (error.stack ?? error.message) : String(error), 'utf8');",
  '}'
].join('\n');

const CHILD_TIMEOUT_MS = 30_000;

const BLOCKED_OBSERVATION_MS = 250;

const PLAN_PATH = 'issues/open/concurrent/implementation/plan.md';

const NARRATIVE_TEMPLATE: Omit<TaskRecoveryNarrative, 'lastCompletedAction'> = {
  role: 'implementer',
  status: 'working',
  planPath: PLAN_PATH,
  completedChecklistIds: [],
  openChecklistIds: [],
  verificationEntryIds: [],
  findings: [],
  nextExactAction: 'continue the held step'
};

interface ChildRefresh {
  tag: string;
  readyPath: string;
  releasePath: string;
  donePath: string;
  errorPath: string;
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(`task-recovery concurrency self-test: ${message}`);
}

function waitForFile(filePath: string, description: string, sibling: string): void {
  const startedAt = Date.now();
  while (!fs.existsSync(filePath)) {
    if (fs.existsSync(sibling))
      throw new Error(
        `task-recovery concurrency self-test: ${description} failed\n${fs.readFileSync(sibling, 'utf8')}`
      );
    if (Date.now() - startedAt >= CHILD_TIMEOUT_MS)
      throw new Error(`task-recovery concurrency self-test: timed out waiting for ${description}`);
    sleepMs(RUN_STATUS_LOCK_RETRY_MS);
  }
}

interface ConcurrencyFixture {
  controlRoot: string;
  worktreePath: string;
  hookDir: string;
  scriptPath: string;
  firstCommit: string;
}

function git(root: string, args: readonly string[]): string {
  return runExecFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
}

function createFixture(root: string): ConcurrencyFixture {
  const worktreePath = path.join(root, 'worktree');
  const hookDir = path.join(root, 'hooks');
  fs.mkdirSync(path.join(worktreePath, path.dirname(PLAN_PATH)), { recursive: true });
  fs.mkdirSync(hookDir, { recursive: true });
  fs.writeFileSync(path.join(worktreePath, PLAN_PATH), '# plan\n', 'utf8');
  git(worktreePath, ['init', '--quiet']);
  git(worktreePath, ['config', 'user.email', 'self-test@example.invalid']);
  git(worktreePath, ['config', 'user.name', 'Task Recovery Self Test']);
  git(worktreePath, ['add', '--all']);
  git(worktreePath, ['commit', '--quiet', '--message', 'seed']);
  const scriptPath = path.join(root, 'refresh-child.mjs');
  fs.writeFileSync(scriptPath, CHILD_REFRESH_SCRIPT, 'utf8');
  return {
    controlRoot: path.join(root, 'control'),
    worktreePath,
    hookDir,
    scriptPath,
    firstCommit: git(worktreePath, ['rev-parse', 'HEAD'])
  };
}

function startRefresh(
  fixture: ConcurrencyFixture,
  tag: string,
  identity: TaskRecoveryIdentity,
  lastCompletedAction: string
): ChildRefresh {
  const donePath = path.join(fixture.hookDir, `${tag}.done`);
  runSpawn('bun', [fixture.scriptPath], {
    cwd: fixture.worktreePath,
    stdio: 'ignore',
    env: {
      ...process.env,
      [RUN_STATUS_HOOK_DIR_ENV]: fixture.hookDir,
      [RUN_STATUS_HOOK_TAG_ENV]: tag,
      [RUN_STATUS_HOOK_STAGE_ENV]: TASK_RECOVERY_WRITE_HOOK_STAGE,
      TASK_RECOVERY_STORE_URL: pathToFileURL(path.join(import.meta.dir, 'recovery-store.ts')).href,
      TASK_RECOVERY_FINGERPRINT_URL: pathToFileURL(path.join(import.meta.dir, 'recovery-fingerprint.ts')).href,
      TASK_RECOVERY_CONTROL_ROOT: fixture.controlRoot,
      TASK_RECOVERY_WORKTREE: fixture.worktreePath,
      TASK_RECOVERY_IDENTITY: JSON.stringify(identity),
      TASK_RECOVERY_NARRATIVE: JSON.stringify({ ...NARRATIVE_TEMPLATE, lastCompletedAction }),
      TASK_RECOVERY_DONE_PATH: donePath
    }
  });
  return {
    tag,
    readyPath: path.join(fixture.hookDir, `${tag}.ready`),
    releasePath: path.join(fixture.hookDir, `${tag}.release`),
    donePath,
    errorPath: `${donePath}.error`
  };
}

function release(child: ChildRefresh): void {
  fs.writeFileSync(child.releasePath, 'release', 'utf8');
  waitForFile(child.donePath, `${child.tag} to finish its refresh`, child.errorPath);
}

// Two writers on one packet file must serialize with the read inside the lock, or the second silently
// discards the first's narrative. The base commit is the discriminator: the first writer observes the
// worktree at `firstCommit` while paused, a second commit lands, and only a second writer that read
// *after* the first wrote can carry `firstCommit` forward as the base while recording the new head. A
// read outside the lock would find no packet and seed the base from the second commit instead.
function runSameStepSerializationSelfTest(fixture: ConcurrencyFixture): void {
  const identity: TaskRecoveryIdentity = {
    targetKey: 'issue:concurrent',
    semanticStep: 'implementation.execute'
  };
  const first = startRefresh(fixture, 'first', identity, 'first writer');
  waitForFile(first.readyPath, 'the first writer to hold the packet lock', first.errorPath);

  fs.writeFileSync(path.join(fixture.worktreePath, 'advanced.txt'), 'advanced\n', 'utf8');
  git(fixture.worktreePath, ['add', '--all']);
  git(fixture.worktreePath, ['commit', '--quiet', '--message', 'advance']);
  const secondCommit = git(fixture.worktreePath, ['rev-parse', 'HEAD']);

  const second = startRefresh(fixture, 'second', identity, 'second writer');
  sleepMs(BLOCKED_OBSERVATION_MS);
  assert(!fs.existsSync(second.readyPath), 'expected the second writer to block on the held packet lock');

  release(first);
  waitForFile(second.readyPath, 'the second writer to take the packet lock', second.errorPath);
  release(second);

  const packet = readTaskRecoveryPacket({ controlRoot: fixture.controlRoot, identity });
  assert(packet !== undefined, 'expected a packet after both writers finished');
  assert(
    packet?.baseCommit === fixture.firstCommit,
    'expected the second writer to have read the first writer packet inside the lock'
  );
  assert(packet?.headCommit === secondCommit, 'expected the second writer to record the advanced head');
  assert(packet?.lastCompletedAction === 'second writer', 'expected the last writer narrative to survive');
}

// The lock is per packet file, so a held target must not stall an unrelated one.
function runDistinctTargetSelfTest(fixture: ConcurrencyFixture): void {
  const held = startRefresh(
    fixture,
    'held-target',
    { targetKey: 'series:optimization:05', semanticStep: 'implementation.execute' },
    'held target'
  );
  waitForFile(held.readyPath, 'the held target to take its packet lock', held.errorPath);
  const other = startRefresh(
    fixture,
    'other-target',
    { targetKey: 'series:optimization:06', semanticStep: 'implementation.execute' },
    'other target'
  );
  waitForFile(other.readyPath, 'a distinct target to proceed while another is held', other.errorPath);
  release(other);
  release(held);
}

export function runTaskRecoveryConcurrencySelfTests(root: string): void {
  const fixture = createFixture(root);
  runSameStepSerializationSelfTest(fixture);
  runDistinctTargetSelfTest(fixture);
}
