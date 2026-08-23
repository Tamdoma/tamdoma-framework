#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { TaskRecoveryPacket } from '../task-recovery';
import type { ChildRegistryIdentity, ChildRegistryRecord, ChildRegistryStatus } from './child-registry';
import {
  childRegistryIdentity,
  childRegistryRecord,
  childRegistryStep,
  decideChildSpawn,
  parseChildRegistryRecord,
  renderChildRegistryRecord,
  summarizeChildActivity
} from './child-registry';
import {
  childRegistryRecordPath,
  clearChildRegistryRecords,
  readChildRegistryRecord,
  readChildRegistryStepRecords,
  writeChildRegistryRecord
} from './child-registry-store';
import { resolveExecutionPolicy } from '../lifecycle/execution-policy';
import { routeModelTaskFailure } from './task-failure-route';
import { assert, assertThrows } from './test-harness';

const IMPLEMENT_POLICY = resolveExecutionPolicy('implementation_execute');
const CHECK_POLICY = resolveExecutionPolicy('check_review');
const REPAIR_POLICY = resolveExecutionPolicy('repair_execute');

const FINGERPRINT = 'sha256:1111111111111111111111111111111111111111111111111111111111111111';
const NEXT_FINGERPRINT = 'sha256:2222222222222222222222222222222222222222222222222222222222222222';

function identity(overrides: Partial<ChildRegistryIdentity> = {}): ChildRegistryIdentity {
  return {
    targetKey: 'issue:sample',
    semanticStep: 'implementation.execute',
    diffFingerprint: FINGERPRINT,
    childRole: 'bounded-qa',
    ...overrides
  };
}

function record(
  status: ChildRegistryStatus,
  overrides: Partial<ChildRegistryIdentity> = {},
  times: { startedAt: string; updatedAt: string } = {
    startedAt: '2026-08-08T10:00:00.000Z',
    updatedAt: '2026-08-08T10:05:00.000Z'
  }
): ChildRegistryRecord {
  return childRegistryRecord({ identity: identity(overrides), status, ...times });
}

function runIdentitySelfTests(): void {
  assert(
    childRegistryIdentity(identity()) === `issue:sample|implementation.execute|${FINGERPRINT}|bounded-qa`,
    'expected the identity to be target, semantic step, diff fingerprint and child role in that order'
  );
  assert(
    childRegistryIdentity(identity({ diffFingerprint: NEXT_FINGERPRINT })) !== childRegistryIdentity(identity()),
    'expected a changed worktree revision to produce a different identity'
  );
  assert(
    childRegistryStep('implementation_execute') === 'implementation.execute' &&
      childRegistryStep('check_review') === 'check.review',
    'expected the child-bearing steps to resolve to their run-status tokens'
  );
  assert(
    childRegistryStep('fidelity_audit') === undefined && childRegistryStep('planning_position') === undefined,
    'expected zero-child-budget keys to own no registry step'
  );
}

function runCodecSelfTests(): void {
  const rendered = renderChildRegistryRecord(record('live'));
  const parsed = parseChildRegistryRecord(rendered, 'record.json');
  assert(
    renderChildRegistryRecord(parsed) === rendered,
    'expected a re-rendered record to be byte-identical to the file it came from'
  );
  const withPointer = renderChildRegistryRecord({ ...record('completed'), resultPointer: 'qa-result.json' });
  assert(
    parseChildRegistryRecord(withPointer, 'record.json').resultPointer === 'qa-result.json',
    'expected the result pointer to survive a round trip'
  );
  assertThrows(
    () => parseChildRegistryRecord(JSON.stringify({ ...record('live'), identity: 'other' }), 'record.json'),
    'does not match its own identity fields'
  );
  assertThrows(
    () => parseChildRegistryRecord(JSON.stringify({ ...record('live'), protocol: 'child-registry/v0' }), 'record.json'),
    'expected child-registry/v1'
  );
  assertThrows(
    () => parseChildRegistryRecord(JSON.stringify({ ...record('live'), spare: 1 }), 'record.json'),
    'unexpected'
  );
}

function runDecisionSelfTests(): void {
  const spawn = decideChildSpawn({
    policy: IMPLEMENT_POLICY,
    identity: identity(),
    existing: undefined,
    stepRecords: [],
    spawnCapability: 'available'
  });
  assert(
    spawn.kind === 'spawn' && spawn.identity === childRegistryIdentity(identity()),
    'expected a first bounded-qa child under an unused implementation budget to be spawnable'
  );

  const completed = decideChildSpawn({
    policy: IMPLEMENT_POLICY,
    identity: identity(),
    existing: record('completed'),
    stepRecords: [record('completed')],
    spawnCapability: 'available'
  });
  assert(completed.kind === 'reuse-result', 'expected a duplicate identity to reuse the existing completed record');

  const live = decideChildSpawn({
    policy: IMPLEMENT_POLICY,
    identity: identity(),
    existing: record('live'),
    stepRecords: [record('live')],
    spawnCapability: 'available'
  });
  assert(live.kind === 'query-existing', 'expected a live identity to be queried rather than respawned');

  const failed = decideChildSpawn({
    policy: IMPLEMENT_POLICY,
    identity: identity(),
    existing: record('failed'),
    stepRecords: [record('failed')],
    spawnCapability: 'available'
  });
  assert(
    failed.kind === 'require-recovery-decision',
    'expected a failed identity to require an explicit recovery decision rather than a silent respawn'
  );

  const afterFailure = decideChildSpawn({
    policy: IMPLEMENT_POLICY,
    identity: identity({ diffFingerprint: NEXT_FINGERPRINT }),
    existing: undefined,
    stepRecords: [record('failed')],
    spawnCapability: 'available'
  });
  assert(
    afterFailure.kind === 'spawn',
    'expected a changed fingerprint to permit a new bounded QA identity even after a failure'
  );
}

function runRefusalSelfTests(): void {
  const zeroBudget = decideChildSpawn({
    policy: resolveExecutionPolicy('fidelity_audit'),
    identity: identity({ semanticStep: 'fidelity.audit' }),
    existing: undefined,
    stepRecords: [],
    spawnCapability: 'available'
  });
  assert(
    zeroBudget.kind === 'refuse' && zeroBudget.reason === 'zero-child-budget',
    'expected a zero-budget step to refuse every spawn'
  );

  // The check review's one child is the bounded judgment child and nothing else: a QA identity
  // there is the role its policy does not allow.
  const reviewQa = decideChildSpawn({
    policy: CHECK_POLICY,
    identity: identity({ semanticStep: 'check.review' }),
    existing: undefined,
    stepRecords: [],
    spawnCapability: 'available'
  });
  assert(
    reviewQa.kind === 'refuse' && reviewQa.reason === 'role-not-allowed',
    'expected a check review to refuse a non-judgment child role'
  );
  const reviewJudgment = decideChildSpawn({
    policy: CHECK_POLICY,
    identity: identity({ semanticStep: 'check.review', childRole: 'bounded-judgment' }),
    existing: undefined,
    stepRecords: [],
    spawnCapability: 'available'
  });
  assert(
    reviewJudgment.kind === 'spawn',
    'expected a check review to spawn its one bounded judgment child under an unused budget'
  );

  // The repair pass staffs a delta verifier only, so a QA reviewer identity is the role its policy
  // does not allow. The implementation pass allows both roles — round 1 full scope, later rounds
  // delta-scoped — so it cannot prove this refusal.
  const wrongRole = decideChildSpawn({
    policy: REPAIR_POLICY,
    identity: identity({ semanticStep: 'repair.execute', childRole: 'bounded-qa' }),
    existing: undefined,
    stepRecords: [],
    spawnCapability: 'available'
  });
  assert(
    wrongRole.kind === 'refuse' && wrongRole.reason === 'role-not-allowed',
    'expected a child role outside the policy allowance to be refused'
  );

  const exhausted = decideChildSpawn({
    policy: IMPLEMENT_POLICY,
    identity: identity({ diffFingerprint: NEXT_FINGERPRINT }),
    existing: undefined,
    stepRecords: [record('completed')],
    spawnCapability: 'available'
  });
  assert(
    exhausted.kind === 'refuse' && exhausted.reason === 'child-budget-exhausted',
    'expected a second concurrent child on one step to exceed the budget'
  );

  const noHost = decideChildSpawn({
    policy: IMPLEMENT_POLICY,
    identity: identity(),
    existing: undefined,
    stepRecords: [],
    spawnCapability: 'absent'
  });
  assert(
    noHost.kind === 'parent-performs',
    'expected an absent spawn capability to route the QA pass to the parent rather than fail'
  );
}

function runActivitySelfTests(): void {
  const window = { startedAt: '2026-08-08T10:00:00.000Z', completedAt: '2026-08-08T11:00:00.000Z' };
  const started = record(
    'completed',
    {},
    { startedAt: '2026-08-08T10:10:00.000Z', updatedAt: '2026-08-08T10:20:00.000Z' }
  );
  const carried = record(
    'completed',
    { diffFingerprint: NEXT_FINGERPRINT },
    { startedAt: '2026-08-08T09:00:00.000Z', updatedAt: '2026-08-08T10:30:00.000Z' }
  );
  const stillFailed = record(
    'failed',
    { childRole: 'bounded-delta-verifier' },
    { startedAt: '2026-08-08T09:30:00.000Z', updatedAt: '2026-08-08T09:40:00.000Z' }
  );
  const summary = summarizeChildActivity([started, carried, stillFailed], window);
  assert(
    summary.spawnCount === 1 && summary.reusedCount === 1,
    `expected one in-window spawn and one reused identity, got ${summary.spawnCount}/${summary.reusedCount}`
  );
  assert(
    summary.failureCount === 0 && summary.pendingRecoveryCount === 1,
    'expected a failure outside the window to stand as pending recovery without counting as an in-window failure'
  );
}

function runStoreSelfTests(root: string): void {
  const controlRoot = path.join(root, 'child-registry');
  assert(
    readChildRegistryStepRecords({
      controlRoot,
      targetKey: 'issue:sample',
      semanticStep: 'implementation.execute'
    }).length === 0,
    'expected an absent store to read as empty rather than fail'
  );
  const live = record('live');
  writeChildRegistryRecord({ controlRoot, record: live });
  writeChildRegistryRecord({ controlRoot, record: record('completed', { diffFingerprint: NEXT_FINGERPRINT }) });
  writeChildRegistryRecord({ controlRoot, record: record('live', { semanticStep: 'repair.execute' }) });
  writeChildRegistryRecord({ controlRoot, record: record('live', { targetKey: 'series:opt/leaf' }) });

  const step = readChildRegistryStepRecords({
    controlRoot,
    targetKey: 'issue:sample',
    semanticStep: 'implementation.execute'
  });
  assert(step.length === 2, `expected only this target's implementation-execute records, got ${step.length}`);
  assert(
    readChildRegistryRecord({ controlRoot, identity: identity() })?.status === 'live',
    'expected the stored record to be readable by its own identity'
  );
  assert(
    readChildRegistryRecord({ controlRoot, identity: identity({ childRole: 'bounded-delta-verifier' }) }) === undefined,
    'expected an unstored identity to read as absent'
  );
  assert(
    fs.existsSync(path.dirname(childRegistryRecordPath(controlRoot, identity({ targetKey: 'series:opt/leaf' })))),
    'expected a target key carrying a path separator to own an encoded directory of its own'
  );
  assert(
    fs
      .readdirSync(path.dirname(childRegistryRecordPath(controlRoot, identity())))
      .every((entry) => entry.endsWith('.json')),
    'expected the atomic write to leave no temporary file behind'
  );

  const cleared = clearChildRegistryRecords({ controlRoot, targetKey: 'issue:sample' });
  assert(
    cleared.outcome === 'cleared' && cleared.removed.length === 3,
    'expected a clear to report every removed record of the named target'
  );
  assert(
    readChildRegistryStepRecords({ controlRoot, targetKey: 'issue:sample', semanticStep: 'repair.execute' }).length ===
      0,
    'expected a clear to remove every semantic step of the named target'
  );
  assert(
    readChildRegistryRecord({ controlRoot, identity: identity({ targetKey: 'series:opt/leaf' }) })?.status === 'live',
    'expected a clear to leave another target records intact'
  );
  assert(
    clearChildRegistryRecords({ controlRoot, targetKey: 'issue:sample' }).outcome === 'absent',
    'expected a repeated clear to report absence rather than fail'
  );
}

function packetFixture(overrides: Partial<TaskRecoveryPacket> = {}): TaskRecoveryPacket {
  return {
    protocol: 'task-recovery/v1',
    targetKey: 'issue:sample',
    semanticStep: 'implementation.execute',
    role: 'implementer',
    status: 'interrupted',
    planPath: 'issues/open/sample/implementation/plan.md',
    planHash: 'sha256:plan',
    diffFingerprint: FINGERPRINT,
    baseCommit: 'a'.repeat(40),
    changedFiles: ['a.ts'],
    completedChecklistIds: ['1'],
    openChecklistIds: ['2'],
    verificationEntryIds: [],
    findings: [],
    lastCompletedAction: 'wrote the codec',
    nextExactAction: 'wire the store into dispatch-attempt',
    updatedAt: '2026-08-08T10:30:00.000Z',
    ...overrides
  };
}

function runFailureRouteSelfTests(): void {
  const parent = routeModelTaskFailure({
    packet: packetFixture(),
    policy: IMPLEMENT_POLICY,
    occupiedChildBudget: 0
  });
  assert(
    parent.kind === 'parent-continuation' && parent.nextExactAction === 'wire the store into dispatch-attempt',
    'expected an interrupted step to continue in the parent at the packet next action'
  );

  const narrowed = routeModelTaskFailure({
    packet: packetFixture({
      findings: [{ id: 'F1', severity: 'blocking', surface: 'a.ts', summary: 'unverified branch' }]
    }),
    policy: IMPLEMENT_POLICY,
    occupiedChildBudget: 0
  });
  assert(
    narrowed.kind === 'narrow-remainder' && narrowed.childRole === 'bounded-qa',
    'expected a blocking finding with budget left to narrow the remainder to the allowed child role'
  );

  const noBudget = routeModelTaskFailure({
    packet: packetFixture({
      findings: [{ id: 'F1', severity: 'blocking', surface: 'a.ts', summary: 'unverified branch' }]
    }),
    policy: resolveExecutionPolicy('fidelity_audit'),
    occupiedChildBudget: 0
  });
  assert(
    noBudget.kind === 'parent-continuation',
    'expected a zero-child-budget step to continue in the parent rather than narrow to a child'
  );

  const spent = routeModelTaskFailure({
    packet: packetFixture({
      findings: [{ id: 'F1', severity: 'blocking', surface: 'a.ts', summary: 'unverified branch' }]
    }),
    policy: IMPLEMENT_POLICY,
    occupiedChildBudget: 1
  });
  assert(
    spent.kind === 'parent-continuation',
    'expected an exhausted child budget to keep the remainder in the parent'
  );

  const absent = routeModelTaskFailure({ packet: undefined, policy: IMPLEMENT_POLICY, occupiedChildBudget: 0 });
  assert(
    absent.kind === 'block' && absent.reason === 'no-recovery-packet',
    'expected an absent packet to block rather than restart the role'
  );

  const contradiction = routeModelTaskFailure({
    packet: packetFixture({ status: 'completed' }),
    policy: IMPLEMENT_POLICY,
    occupiedChildBudget: 0
  });
  assert(
    contradiction.kind === 'block' && contradiction.reason === 'step-recorded-complete',
    'expected a completed packet under a stopped dispatch to be an operator-owned block'
  );
}

export function runChildRegistrySelfTests(root: string): void {
  runIdentitySelfTests();
  runCodecSelfTests();
  runDecisionSelfTests();
  runRefusalSelfTests();
  runActivitySelfTests();
  runStoreSelfTests(root);
  runFailureRouteSelfTests();
}
