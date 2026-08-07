#!/usr/bin/env bun

import type { BlockCounterState, CFixCounter } from './adoption-lock-policy';
import { reduceBlockCounter, reduceCFixCounter, shouldNotifyGate } from './adoption-lock-policy';
import { type AgentStatus, type CommandRequest, CommandExecutionError, type RefusalClass } from './command-boundaries';
import { decideTransportRetry, paneNarrationContext } from './connector-contract';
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
import { errorBenchHolds } from './failure-recovery';
import { pendingDeliveryKey } from './reconciliation-contract';
import { createOperationalState } from './reconciliation-scheduler';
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
  assert(
    shouldRetryBench(noProgressBench, { kind: 'adopted-state', value: 'state-key' }, BENCH_RETRY_COOLDOWN_MS, true),
    'expected one settled no-progress retry after the cooldown'
  );
  assert(
    !shouldRetryBench(
      { ...noProgressBench, retries: 1 },
      { kind: 'adopted-state', value: 'state-key' },
      BENCH_RETRY_COOLDOWN_MS * 2,
      true
    ),
    'expected no second no-progress retry without state change'
  );
  assert(
    !shouldRetryBench(
      noProgressBench,
      { kind: 'adopted-state', value: 'state-key' },
      BENCH_RETRY_COOLDOWN_MS - 1,
      true
    ),
    'expected cooldown enforcement'
  );
  assert(
    !shouldRetryBench(noProgressBench, { kind: 'adopted-state', value: 'state-key' }, BENCH_RETRY_COOLDOWN_MS, false),
    'expected unsettled panes to block the retry'
  );
  assert(
    !shouldRetryBench(
      { ...noProgressBench, kind: 'error' },
      { kind: 'adopted-state', value: 'state-key' },
      BENCH_RETRY_COOLDOWN_MS,
      true
    ),
    'expected error benches to remain state-change-only'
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

function runOperationalCounterSelfTests(covered: Set<RefusalClass>): void {
  assert(
    shouldNotifyGate(undefined, 'key') && !shouldNotifyGate('key', 'key') && shouldNotifyGate('key', 'other'),
    'expected gate dedupe tuple behavior'
  );
  const counter: CFixCounter = { count: 0, cap: 2, phase: 'C-fix' };
  const first = reduceCFixCounter(counter, 'C-fix', 'repair-completed');
  assert(first.kind === 'continue' && first.state.count === 1, 'expected first C-fix count');
  const second = reduceCFixCounter(first.state, 'C-fix', 'repair-completed');
  assert(second.kind === 'stop' && second.state.count === 2, 'expected stop at C-fix cap');
  assert(reduceCFixCounter(second.state, 'C-ready', 'observe').state.count === 0, 'expected C-fix reset outside phase');
  const blockCounterStart: BlockCounterState = { seenIds: new Set(), count: 0, cap: 2 };
  const blockCounterFirst = reduceBlockCounter(blockCounterStart, ['block-1']);
  assert(
    blockCounterFirst.kind === 'continue' && blockCounterFirst.state.count === 1,
    'expected first unresolved block to increment once'
  );
  assert(
    reduceBlockCounter(blockCounterFirst.state, ['block-1']).state.count === 1,
    'expected polling the same unresolved block not to increment'
  );
  const blockCounterSecond = reduceBlockCounter(blockCounterFirst.state, ['block-1', 'block-2']);
  assert(
    blockCounterSecond.kind === 'stop' && blockCounterSecond.state.count === 2,
    'expected every newly observed unresolved block to stop at the configured limit while an older block remains active'
  );
  const blockCounterAtCap = reduceBlockCounter(blockCounterSecond.state, []);
  assert(
    blockCounterAtCap.kind === 'stop' && blockCounterAtCap.state.count === 2,
    'expected resolved blocks to retain the seen count and the cap to stay latched'
  );
  assert(
    reduceBlockCounter(blockCounterSecond.state, ['block-1']).kind === 'stop',
    'expected polling a seen block at cap to remain stopped until driver restart'
  );
  covered.add('c-fix-cap');
}

function runTransportRetrySelfTests(): void {
  const request: CommandRequest = { command: 'herdr', args: ['agent', 'wait'], cwd: '.', timeoutMs: 1 };
  const error = new CommandExecutionError(request, 'nonzero-exit', 1, '', 'transport failure', 'failed');
  assert(
    decideTransportRetry(0, error).kind === 'retry' && decideTransportRetry(1, error).kind === 'raise',
    'expected a read-only transport retry once then raise'
  );
  const promptRequest: CommandRequest = { command: 'herdr', args: ['agent', 'prompt'], cwd: '.', timeoutMs: 1 };
  const promptError = new CommandExecutionError(promptRequest, 'nonzero-exit', 1, '', 'agent_prompt_stalled', 'failed');
  assert(
    decideTransportRetry(0, promptError).kind === 'raise',
    'expected prompt submission failures not to bypass delivery observation through transport retry'
  );
  const lifecycleRequest: CommandRequest = {
    command: 'bun',
    args: ['lifecycle.ts', 'phase', 'issue', 'sample'],
    cwd: '.',
    timeoutMs: 1
  };
  const lifecycleError = new CommandExecutionError(lifecycleRequest, 'nonzero-exit', 1, '', 'missing issue', 'failed');
  assert(
    decideTransportRetry(0, lifecycleError).kind === 'raise',
    'expected lifecycle failures to propagate without dispatch retry'
  );
}

async function runErrorBenchHoldSelfTests(): Promise<void> {
  const headA = 'a'.repeat(40);
  const headB = 'b'.repeat(40);
  let currentHead = headA;
  const effects = {
    execute: (request: CommandRequest): Promise<{ exitStatus: number; stdout: string; stderr: string }> =>
      Promise.resolve({
        exitStatus: 0,
        stdout: request.args[0] === 'worktree' ? 'worktree D:/control-root\n' : `${currentHead}\n`,
        stderr: ''
      })
  };
  const errorBench: BenchRecord = {
    key: 'error|no-binding|resolve failed',
    resume: { kind: 'pair-context', value: 'error|no-binding' },
    kind: 'error',
    headAtBench: headA,
    retryable: false,
    benchedAt: 0,
    retries: 0
  };
  const operational = createOperationalState();
  operational.benched.set('wX:t1', errorBench);
  assert(
    await errorBenchHolds('wX:t1', 'D:/control-root', effects, operational),
    'expected an error bench to hold while the control-root head is unchanged'
  );
  assert(
    operational.benched.has('wX:t1'),
    'expected a holding error bench to keep its record'
  );
  assert(
    !(await errorBenchHolds('wX:t2', 'D:/control-root', effects, operational)),
    'expected a tab without a bench record not to hold'
  );
  operational.benched.set('wX:t3', { ...errorBench, kind: 'state', retryable: true });
  assert(
    !(await errorBenchHolds('wX:t3', 'D:/control-root', effects, operational)),
    'expected state benches to stay outside the error-bench hold'
  );
  currentHead = headB;
  assert(
    !(await errorBenchHolds('wX:t1', 'D:/control-root', effects, operational)),
    'expected a control-root head advance to release the error bench'
  );
  assert(
    !operational.benched.has('wX:t1'),
    'expected the released error bench record to be deleted for a fresh attempt'
  );
}

export async function runPostconditionAndOperationalSelfTests(
  pair: DiscoveredPair,
  covered: Set<RefusalClass>
): Promise<void> {
  await runErrorBenchHoldSelfTests();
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
