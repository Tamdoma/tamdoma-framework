#!/usr/bin/env bun

import { type AgentStatus, type RefusalClass } from './command-boundaries';
import { paneNarrationContext } from './connector-contract';
import { observedEndFixture, startedDeliveryFixture, submittedPromptFixture } from './delivery-self-test-fixtures';
import { dispatchResultForStop } from './dispatch';
import { BENCH_RETRY_COOLDOWN_MS } from './driver-model';
import { adoptedPairFixture } from './historical-bootstrap-fixtures';
import type { DiscoveredPair } from './pair-discovery';
import type { BenchRecord, ObservedEnd } from './postcondition-policy';
import {
  benchResumeFingerprintFromCapture,
  benchResumeFingerprintFromPairContext,
  benchStateKey,
  classifyHeadAdvance,
  evaluatePostcondition,
  shouldResumeBench,
  shouldRetryBench
} from './postcondition-policy';
import {
  runErrorBenchConstructionSelfTests,
  runErrorBenchHoldSelfTests,
  runOperationalCounterSelfTests,
  runRetryableErrorBenchHoldSelfTests,
  runTransportRetrySelfTests
} from './postcondition-operational-self-test';
import { pendingDeliveryKey } from './reconciliation-contract';
import { type DriveAction, type RecoveryDriveAction, parseArtifactState, standardAction } from './reducer-model';
import {
  baseArtifactSources,
  completeArtifactSources,
  completeRecords,
  openedBlockFixture,
  resolvedBlockFixture,
  statusFixture,
  statusFixtureV3,
  targetFixture
} from './self-test-fixtures';
import { parseControlWorktreePath } from './session-lock';
import { assert } from './test-harness';
import type { PostconditionCapture } from './transcript-policy';
import { isSubstantiveParkSuccessor } from './wake-actions';

function postconditionFixtures() {
  const pending = parseArtifactState(baseArtifactSources(), statusFixture('planning.position.a'));
  const complete = parseArtifactState(
    completeArtifactSources(),
    statusFixture('check.review', { a: 'merge-ready', b: 'merge-ready' }, completeRecords())
  );
  const before: PostconditionCapture = {
    phase: 'P-draft',
    status: statusFixture('planning.position.a'),
    artifacts: pending
  };
  return {
    action: standardAction('planning-position-a', 'a', 'planning_position'),
    before,
    complete,
    pending
  };
}

function runBenchStateKeySelfTests(pair: DiscoveredPair): void {
  const { before, complete, pending } = postconditionFixtures();
  const artifactAfter: PostconditionCapture = { ...before, artifacts: complete };
  assert(
    benchStateKey({ ...before, pair }) === benchStateKey({ ...before, pair }),
    'expected a stable bench state key'
  );
  assert(
    benchStateKey({ ...before, pair }) !== benchStateKey({ ...artifactAfter, pair }),
    'expected artifact advancement to change the bench state key'
  );
  assert(
    benchStateKey({ ...before, pair }) !== benchStateKey({ ...before, phase: 'P-synth', pair }),
    'expected lifecycle phase advancement to change the bench state key'
  );
  const blockedPair: DiscoveredPair = { ...pair, slots: { ...pair.slots, a: { ...pair.slots.a, status: 'blocked' } } };
  assert(
    benchStateKey({ ...before, pair }) !== benchStateKey({ ...before, pair: blockedPair }),
    'expected a blocked pane to change the bench state key'
  );
  const rebuiltPair: DiscoveredPair = {
    ...pair,
    slots: { ...pair.slots, b: { ...pair.slots.b, sessionId: 'rebuilt-session' } }
  };
  assert(
    benchStateKey({ ...before, pair }) !== benchStateKey({ ...before, pair: rebuiltPair }),
    'expected a rebuilt pane session to change the bench state key'
  );
  const recoveryStatus = statusFixtureV3(
    'block.resolve',
    [openedBlockFixture('block-bench', { kind: 'consult-round', route_target: 'implementation' })],
    undefined,
    completeRecords()
  );
  assert(
    benchStateKey({ phase: 'C-ready', status: recoveryStatus, artifacts: complete, pair }) ===
      benchStateKey({ phase: 'C-ready', status: recoveryStatus, artifacts: pending, pair }),
    'expected same recovery block id to keep the bench stable across unrelated artifact changes'
  );
}

function runBenchRetrySelfTests(): void {
  const noProgressBench: BenchRecord = {
    key: 'state-key',
    recordReason: 'dispatch stopped without progress',
    resume: { kind: 'adopted-state', value: 'state-key' },
    kind: 'state',
    headAtBench: 'a'.repeat(40),
    retryable: true,
    benchedAt: 0,
    retries: 0
  };
  assert(
    !shouldResumeBench(noProgressBench, { kind: 'adopted-state', value: 'state-key' }),
    'expected unchanged disk-derived state to remain under bench policy'
  );
  assert(
    shouldResumeBench(noProgressBench, { kind: 'adopted-state', value: 'other-key' }),
    'expected disk-derived state progress to release the bench'
  );
  assert(
    !shouldResumeBench(noProgressBench, { kind: 'pair-context', value: 'state-key' }),
    'expected mismatched fingerprint variants not to resume directly'
  );
  const matching = { kind: 'adopted-state', value: 'state-key' } as const;
  assert(
    shouldRetryBench(noProgressBench, matching, BENCH_RETRY_COOLDOWN_MS, true) === 'retry',
    'expected one settled no-progress retry after the cooldown'
  );
  assert(
    shouldRetryBench(noProgressBench, { ...matching, value: 'other-key' }, BENCH_RETRY_COOLDOWN_MS, true) ===
      'fingerprint-mismatch',
    'expected fingerprint mismatch to classify first'
  );
  assert(
    shouldRetryBench(noProgressBench, { kind: 'pair-context', value: 'state-key' }, BENCH_RETRY_COOLDOWN_MS, true) ===
      'fingerprint-mismatch',
    'expected mismatched fingerprint variants to classify as fingerprint mismatch'
  );
  assert(
    shouldRetryBench({ ...noProgressBench, retryable: false }, matching, BENCH_RETRY_COOLDOWN_MS, true) ===
      'never-retryable',
    'expected a non-retryable state bench to be unavailable'
  );
  assert(
    shouldRetryBench({ ...noProgressBench, kind: 'error' }, matching, BENCH_RETRY_COOLDOWN_MS, true) ===
      'never-retryable',
    'expected an error bench to be unavailable'
  );
  assert(
    shouldRetryBench({ ...noProgressBench, retries: 1 }, matching, BENCH_RETRY_COOLDOWN_MS, false) ===
      'panes-unsettled',
    'expected unsettled panes to outrank a spent budget'
  );
  assert(
    shouldRetryBench({ ...noProgressBench, retries: 1 }, matching, BENCH_RETRY_COOLDOWN_MS - 1, true) === 'cooldown',
    'expected cooldown to outrank a spent budget'
  );
  assert(
    shouldRetryBench({ ...noProgressBench, retries: 1 }, matching, BENCH_RETRY_COOLDOWN_MS, true) === 'budget-spent',
    'expected a settled spent retry to classify as budget spent'
  );
}

function runAdoptedBenchFingerprintSelfTests(pair: DiscoveredPair): void {
  const { before, complete } = postconditionFixtures();
  const artifactAfter: PostconditionCapture = { ...before, artifacts: complete };
  const rebuiltPair: DiscoveredPair = {
    ...pair,
    slots: { ...pair.slots, b: { ...pair.slots.b, sessionId: 'rebuilt-session' } }
  };
  const adoptedTarget = targetFixture('P-draft');
  const adoptedFingerprint = benchResumeFingerprintFromCapture({ ...before, pair, target: adoptedTarget });
  const adoptedInvariantBench: BenchRecord = {
    key: 'adopted-invariant-key',
    recordReason: 'adopted invariant',
    resume: adoptedFingerprint,
    kind: 'error',
    headAtBench: 'a'.repeat(40),
    retryable: false,
    benchedAt: 0,
    retries: 0
  };
  assert(
    !shouldResumeBench(
      adoptedInvariantBench,
      benchResumeFingerprintFromCapture({ ...before, pair, target: adoptedTarget })
    ),
    'expected unchanged captured invariant state to stay latched'
  );
  assert(
    shouldResumeBench(
      adoptedInvariantBench,
      benchResumeFingerprintFromCapture({ ...artifactAfter, pair, target: adoptedTarget })
    ),
    'expected artifact changes to release captured invariant benches'
  );
  assert(
    shouldResumeBench(
      adoptedInvariantBench,
      benchResumeFingerprintFromCapture({ ...before, phase: 'P-synth', pair, target: targetFixture('P-synth') })
    ),
    'expected lifecycle changes to release captured invariant benches'
  );
  assert(
    shouldResumeBench(
      adoptedInvariantBench,
      benchResumeFingerprintFromCapture({ ...before, pair: rebuiltPair, target: adoptedTarget })
    ),
    'expected session changes to release captured invariant benches'
  );
}

function runPairContextBenchSelfTests(pair: DiscoveredPair): void {
  const rebuiltPair: DiscoveredPair = {
    ...pair,
    slots: { ...pair.slots, b: { ...pair.slots.b, sessionId: 'rebuilt-session' } }
  };
  const pairContextTarget = targetFixture('I-ready');
  const pairContextStatus = statusFixture('implementation.execute');
  const pairContext = benchResumeFingerprintFromPairContext('I-ready', pairContextStatus, pair, pairContextTarget);
  const pairContextBench: BenchRecord = {
    key: 'invariant-key',
    recordReason: 'pair context invariant',
    resume: pairContext,
    kind: 'error',
    headAtBench: 'a'.repeat(40),
    retryable: false,
    benchedAt: 0,
    retries: 0
  };
  assert(
    !shouldResumeBench(
      pairContextBench,
      benchResumeFingerprintFromPairContext('I-ready', pairContextStatus, pair, pairContextTarget)
    ),
    'expected unchanged pre-capture pair context to stay latched'
  );
  assert(
    shouldResumeBench(
      pairContextBench,
      benchResumeFingerprintFromPairContext(
        'C-ready',
        statusFixture('check.review', { a: 'merge-ready' }),
        pair,
        targetFixture('C-ready')
      )
    ),
    'expected lifecycle changes to release pre-capture invariant benches'
  );
  assert(
    shouldResumeBench(
      pairContextBench,
      benchResumeFingerprintFromPairContext('I-ready', pairContextStatus, rebuiltPair, pairContextTarget)
    ),
    'expected session changes to release pre-capture invariant benches'
  );
}

function runDispatchAndHeadAdvanceSelfTests(): void {
  assert(
    dispatchResultForStop('settled-without-progress') === 'no-progress',
    'expected only settled-without-progress to enter the retryable bench path'
  );
  assert(
    dispatchResultForStop('blocked') === 'blocked',
    'expected blocked postconditions to retain their non-retryable stop reason'
  );
  assert(
    classifyHeadAdvance('a'.repeat(40), 'a'.repeat(40), []) === 'unchanged',
    'expected the same HEAD not to reverify'
  );
  assert(
    classifyHeadAdvance('a'.repeat(40), 'b'.repeat(40), ['issues/open/sample/plan.md']) === 'reanchor',
    'expected issue-only checkpoints to re-anchor without reverification'
  );
  assert(
    classifyHeadAdvance('a'.repeat(40), 'b'.repeat(40), [
      'issues/open/sample/plan.md',
      'issues/.scripts/lifecycle.ts'
    ]) === 'reverify',
    'expected control-root code changes to reverify once'
  );
  assert(
    parseControlWorktreePath('worktree D:/repo\nHEAD abc\n\nworktree D:/repo/issues/worktrees/sample\n') === 'D:/repo',
    'expected the first worktree porcelain entry to be the control root'
  );
}

function runBasicPostconditionSelfTests(pair: DiscoveredPair): void {
  const { action, before, complete } = postconditionFixtures();
  const artifactAfter: PostconditionCapture = { ...before, artifacts: complete };
  const endedFor = (status: AgentStatus): ObservedEnd =>
    observedEndFixture(startedDeliveryFixture(submittedPromptFixture(pair.slots.a, 'fixture prompt')), status);
  assert(
    evaluatePostcondition(action, before, artifactAfter, endedFor('idle')).reason === 'artifact-advance',
    'expected artifact postcondition'
  );
  assert(
    evaluatePostcondition(action, before, { ...before, phase: 'P-synth' }, endedFor('idle')).reason ===
      'phase-progress',
    'expected phase postcondition'
  );
  assert(
    evaluatePostcondition(action, before, { ...before, status: statusFixture('planning.approve') }, endedFor('done'))
      .reason === 'gate-or-terminal-successor',
    'expected gate postcondition'
  );
  const blockOpenedAfter: PostconditionCapture = {
    phase: 'C-ready',
    status: statusFixtureV3(
      'block.resolve',
      [openedBlockFixture('block-open', { kind: 'consult-round', route_target: 'implementation' })],
      undefined,
      completeRecords()
    ),
    artifacts: complete
  };
  assert(
    evaluatePostcondition(
      standardAction('check-review-a', 'a', 'check_review'),
      { phase: 'C-ready', status: statusFixture('check.review', undefined, completeRecords()), artifacts: complete },
      blockOpenedAfter,
      endedFor('blocked')
    ).reason === 'block-opened',
    'expected a new block opening to count as progress before pane blocking'
  );
}

function runRecoveryPostconditionSelfTests(pair: DiscoveredPair): void {
  const { complete } = postconditionFixtures();
  const endedFor = (status: AgentStatus): ObservedEnd =>
    observedEndFixture(startedDeliveryFixture(submittedPromptFixture(pair.slots.a, 'fixture prompt')), status);
  const recoveryAction: DriveAction = {
    kind: 'recovery',
    id: 'block-recovery-plan-amendment-implementation',
    slot: 'b',
    semanticKey: 'block_recovery_plan_amendment_implementation',
    blockId: 'block-resolve',
    phaseFolder: 'implementation',
    fingerprint: 'implementation-plan'
  };
  const recoveryBefore: PostconditionCapture = {
    phase: 'C-fix',
    status: statusFixtureV3(
      'block.resolve',
      [
        openedBlockFixture(
          'block-resolve',
          { kind: 'plan-amendment', route_target: 'implementation' },
          'repair.execute',
          'b'
        )
      ],
      undefined,
      completeRecords()
    ),
    artifacts: complete
  };
  const recoveryAfter: PostconditionCapture = {
    phase: 'C-fix',
    status: statusFixtureV3(
      'fidelity.audit',
      [
        openedBlockFixture(
          'block-resolve',
          { kind: 'plan-amendment', route_target: 'implementation' },
          'repair.execute',
          'b'
        ),
        resolvedBlockFixture('block-resolve', 'fidelity.audit', 'implementation-plan-amended', 'b')
      ],
      undefined,
      completeRecords()
    ),
    artifacts: complete
  };
  assert(
    evaluatePostcondition(recoveryAction, recoveryBefore, recoveryAfter, endedFor('done')).reason === 'block-resolved',
    'expected recovery resolution to satisfy the postcondition'
  );
  const nextRecoveryAction: RecoveryDriveAction = { ...recoveryAction, blockId: 'block-resolve-next' };
  const recoveryAdopted = adoptedPairFixture(pair, 'C-fix', recoveryBefore.status);
  const recoveryPendingKey = pendingDeliveryKey({
    adopted: recoveryAdopted,
    action: recoveryAction,
    sessionId: pair.slots.b.sessionId,
    before: recoveryBefore
  });
  const nextRecoveryPendingKey = pendingDeliveryKey({
    adopted: recoveryAdopted,
    action: nextRecoveryAction,
    sessionId: pair.slots.b.sessionId,
    before: recoveryBefore
  });
  assert(
    recoveryPendingKey !== nextRecoveryPendingKey &&
      recoveryPendingKey.includes(recoveryAction.blockId) &&
      nextRecoveryPendingKey.includes(nextRecoveryAction.blockId),
    'expected serial same-route recovery deliveries to retain distinct block identities'
  );
}

function runSettledPostconditionSelfTests(pair: DiscoveredPair): void {
  const { action, before } = postconditionFixtures();
  const endedFor = (status: AgentStatus): ObservedEnd =>
    observedEndFixture(startedDeliveryFixture(submittedPromptFixture(pair.slots.a, 'fixture prompt')), status);
  assert(
    evaluatePostcondition(
      action,
      before,
      { ...before, status: statusFixture('planning.position.b', undefined, { 'planning.position.a': 'complete' }) },
      endedFor('done')
    ).reason === 'settled-without-progress',
    'expected a valid record with unchanged owned fingerprint to settle without progress'
  );
  assert(
    evaluatePostcondition(action, before, before, endedFor('blocked')).reason === 'blocked',
    'expected blocked stop'
  );
  assert(
    evaluatePostcondition(action, before, before, endedFor('idle')).reason === 'settled-without-progress',
    'expected settled-without-progress stop without resend'
  );
  assert(
    evaluatePostcondition(action, before, { ...before, phase: 'C-ready' }, endedFor('done')).reason ===
      'settled-without-progress',
    'expected illegal phase jump rejection'
  );
  assert(
    isSubstantiveParkSuccessor('planning.position.a'),
    'expected unpark to accept a substantive driveable successor'
  );
  assert(
    !isSubstantiveParkSuccessor('park.release') && !isSubstantiveParkSuccessor('planning.approve'),
    'expected unpark to reject transient and operator-gate successors'
  );
  const parkReleaseNarration = paneNarrationContext(pair.label, 'a', 'park-release');
  assert(
    parkReleaseNarration.pair === pair.label &&
      parkReleaseNarration.slot === 'a' &&
      parkReleaseNarration.target === `${pair.label}:a` &&
      parkReleaseNarration.action === 'park-release',
    'expected park release narration to carry pair, slot, pane target, and action metadata'
  );
}

export async function runPostconditionAndOperationalSelfTests(
  pair: DiscoveredPair,
  covered: Set<RefusalClass>
): Promise<void> {
  await runErrorBenchConstructionSelfTests();
  await runErrorBenchHoldSelfTests();
  await runRetryableErrorBenchHoldSelfTests();
  runBenchStateKeySelfTests(pair);
  runBenchRetrySelfTests();
  runAdoptedBenchFingerprintSelfTests(pair);
  runPairContextBenchSelfTests(pair);
  runDispatchAndHeadAdvanceSelfTests();
  runBasicPostconditionSelfTests(pair);
  runRecoveryPostconditionSelfTests(pair);
  runSettledPostconditionSelfTests(pair);
  runOperationalCounterSelfTests(covered);
  runTransportRetrySelfTests();
}
