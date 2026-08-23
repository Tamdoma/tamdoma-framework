import * as path from 'path';
import type { CurrentLockOwner } from './adoption-lock-policy';
import { decideSessionLock, handoverStallDue } from './adoption-lock-policy';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import type { HostEffects } from './connector-contract';
import {
  acquireSessionLock,
  acknowledgePairHandoverRequest,
  consumePendingWakeToken,
  createPendingWakeToken,
  publishPairHandoverRequest,
  readPendingPairRequests,
  releaseSessionLock
} from './session-lock';
import { assert } from './test-harness';

function sessionOwner(
  sessionId: string,
  pid: number,
  overrides: Partial<Pick<CurrentLockOwner, 'workspaceId' | 'paneId'>> = {}
): CurrentLockOwner {
  return {
    pid,
    startedAt: `start-${pid}`,
    sessionName: 'fixture',
    socketPath: 'socket',
    workspaceId: overrides.workspaceId ?? 'workspace-1',
    execRoot: 'D:/repo',
    diagnosticsRunId: null,
    pairHostKind: 'watch',
    paneId: overrides.paneId ?? 'pane-fixture',
    ownership: { kind: 'session-owned', sessionId }
  };
}

async function acquireSessionOwnedLock(
  effects: HostEffects,
  sessionId: string
): Promise<Awaited<ReturnType<typeof acquireSessionLock>>> {
  return acquireSessionLock(effects, {
    currentSessionId: sessionId,
    diagnosticsRunId: null,
    launchOwner: { kind: 'session-owned', sessionId },
    pairHostKind: 'watch',
    paneId: effects.paneId
  });
}

function runSessionSuccessionPolicySelfTests(): void {
  const incumbent = sessionOwner('session-old', 1201);
  const contender = sessionOwner('session-new', 1202);
  const eligible = decideSessionLock(incumbent, true, {
    kind: 'lock-owner',
    contender,
    currentSessionId: 'session-new'
  });
  assert(eligible.kind === 'handover', 'expected a live current successor to receive the handover decision');
  const refusals = [
    { contender: sessionOwner('session-old', 1202), currentSessionId: 'session-old' },
    { contender: { ...contender, ownership: { kind: 'operator-shell-owned' as const } }, currentSessionId: null },
    {
      contender: sessionOwner('session-new', 1202, { workspaceId: 'workspace-other' }),
      currentSessionId: 'session-new'
    },
    { contender: sessionOwner('session-new', 1202, { paneId: 'pane-other' }), currentSessionId: 'session-new' },
    { contender, currentSessionId: 'session-other' }
  ];
  for (const encounter of refusals) {
    assert(
      decideSessionLock(incumbent, true, { kind: 'lock-owner', ...encounter }).kind === 'refuse',
      `expected unproved succession to refuse ${JSON.stringify(encounter)}`
    );
  }
  assert(
    decideSessionLock({ ...incumbent, ownership: { kind: 'operator-shell-owned' } }, true, {
      kind: 'lock-owner',
      contender,
      currentSessionId: 'session-new'
    }).kind === 'refuse',
    'expected an operator-owned incumbent to refuse succession'
  );
  assert(
    decideSessionLock({ ...incumbent, ownership: { kind: 'legacy' } }, true, {
      kind: 'lock-owner',
      contender,
      currentSessionId: 'session-new'
    }).kind === 'refuse',
    'expected a legacy incumbent to refuse succession'
  );
  assert(
    decideSessionLock(incumbent, false, {
      kind: 'lock-owner',
      contender,
      currentSessionId: 'session-new'
    }).kind === 'reclaim',
    'expected failed pid/start liveness to remain the only reclaim path'
  );
  assert(
    decideSessionLock(incumbent, true, { kind: 'reclaim-claimant' }).kind === 'refuse',
    'expected claimant reclaim to make handover impossible'
  );
  assert(handoverStallDue(0, null, 150_000), 'expected the first stall at 150 virtual seconds');
  assert(!handoverStallDue(0, 150_000, 209_999), 'expected no repeat before 60 virtual seconds');
  assert(handoverStallDue(0, 150_000, 210_000), 'expected a repeat at 60 virtual seconds');
}

async function runPairHandoverRendezvousSelfTest(root: string): Promise<void> {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([
      [1301, 'start-1301'],
      [1302, 'start-1302']
    ])
  };
  const incumbentEffects = memoryLockEffects(root, 1301, store);
  const contenderEffects = memoryLockEffects(root, 1302, store);
  const incumbentAttempt = await acquireSessionOwnedLock(incumbentEffects, 'session-old');
  if (incumbentAttempt.kind !== 'acquired') throw new Error('Expected incumbent fixture acquisition');
  const contenderAttempt = await acquireSessionOwnedLock(contenderEffects, 'session-new');
  if (contenderAttempt.kind !== 'handover') throw new Error('Expected contender fixture handover');
  const stored = await publishPairHandoverRequest(
    incumbentAttempt.handle.directory,
    { contender: contenderAttempt.contender, incumbentOwnerRaw: contenderAttempt.incumbentRaw },
    contenderEffects
  );
  await createPendingWakeToken(incumbentAttempt.handle.directory, contenderEffects);
  const concurrent = await consumePendingWakeToken(incumbentAttempt.handle.directory, incumbentEffects);
  assert(
    concurrent.kind === 'wake-and-handover' && concurrent.requests[0]?.raw === stored.raw,
    'expected ordinary wake and handover requests to remain independently visible'
  );
  const acknowledged = await acknowledgePairHandoverRequest(incumbentAttempt.handle, 'session-new', incumbentEffects);
  assert(acknowledged?.raw === stored.raw, 'expected incumbent acknowledgement to consume only the bound request');
  assert(
    store.files.has(path.join(incumbentAttempt.handle.directory, 'owner.json')),
    'expected acknowledgement to retain the incumbent owner until drain completes'
  );
  await releaseSessionLock(incumbentAttempt.handle, incumbentEffects);
  const successorAttempt = await acquireSessionOwnedLock(contenderEffects, 'session-new');
  if (successorAttempt.kind !== 'acquired') throw new Error('Expected ordinary successor acquisition after release');
  assert(
    successorAttempt.handle.owner.ownership.kind === 'session-owned' &&
      successorAttempt.handle.owner.ownership.sessionId === 'session-new',
    'expected successor owner bytes to carry the pinned launch session'
  );
  assert(
    (await readPendingPairRequests(successorAttempt.handle.directory, contenderEffects)).length === 0,
    'expected the acknowledged rendezvous to be empty after ordinary acquisition'
  );
  await releaseSessionLock(successorAttempt.handle, contenderEffects);
}

export async function runSessionLockHandoverSelfTests(root: string): Promise<void> {
  runSessionSuccessionPolicySelfTests();
  await runPairHandoverRendezvousSelfTest(root);
}
