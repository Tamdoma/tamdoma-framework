#!/usr/bin/env bun

import type { RefusalClass } from '../../command-boundaries';
import { DRIVER_RUN_STATUS_TOKENS, OPERATOR_DECISION_NECESSITY_STANDARD } from '../../driver-model';
import { pendingAction } from '../../iteration-context';
import { malformedBlockIdentity } from '../../lifecycle-boundary-codec';
import type { DiscoveredPair } from '../../pair-discovery';
import { assertOmittedRebuttalRoundsCapture } from '../../rebuttal-rounds-self-test';
import type { BlockRoute } from '../../lifecycle-boundary-model';
import type { ReducerDecision } from '../../reducer-model';
import { ACTION_CLASSIFICATION, parseArtifactState, standardAction } from '../../reducer-model';
import { reduceDispatch } from '../../reducer-policy';
import {
  baseArtifactSources,
  completeArtifactSources,
  completeRecords,
  openedBlockFixture,
  statusFixture,
  statusFixtureV3
} from '../../self-test-fixtures';
import { assert } from '../../test-harness';
import { assertCheckPostureDispatch } from './check-staffing-self-test';
import { assertWarmChainMarks } from './warm-chain-self-test';
import {
  assertClassificationRecordProgress,
  assertCombinedClassifySynthesisDispatch,
  assertDerivedRoundTwoClassification,
  assertImplementationRebuttalGateDispatch
} from './rebuttal-gate-self-test';
export function runDispatchReducerSelfTests(pair: DiscoveredPair, covered: Set<RefusalClass>): void {
  const pending = parseArtifactState(baseArtifactSources(), statusFixture('planning.position.a'));
  const complete = parseArtifactState(
    completeArtifactSources(),
    statusFixture('check.review', { a: 'merge-ready', b: 'merge-ready' }, completeRecords())
  );
  assertActionClassification(complete);
  assertPositionDispatch(pending, complete, covered);
  assertPlanningRebuttalDispatch(pair);
  assertDerivedRoundTwoClassification();
  assertImplementationRebuttalDispatch(pair);
  assertCheckDispatch(complete);
  assertRecoveryDispatch(complete);
  assertRecoveryRouteDispatch(complete);
  assertRecoveryIdentity();
  assertHouseRuleRouteParks(complete);
  assertWarmChainMarks(pending);
}

function assertActionClassification(complete: ReturnType<typeof parseArtifactState>): void {
  assert(
    Object.keys(ACTION_CLASSIFICATION).sort().join('|') === [...DRIVER_RUN_STATUS_TOKENS].sort().join('|'),
    'expected exhaustive run-status classification'
  );

  for (const token of DRIVER_RUN_STATUS_TOKENS) {
    reduceDispatch({
      phase: 'I-synth',
      status: statusFixture(token, undefined, completeRecords()),
      artifacts: complete,
      implementationSynthGate: 'operator',
      implementationRebuttalGate: 'always',
      rebuttalRounds: 'auto'
    });
  }

  for (const token of ['planning.approve', 'merge.approve', 'merge.execute'] as const) {
    assert(ACTION_CLASSIFICATION[token].kind !== 'driveable', `expected ${token} to be non-driveable`);
  }
}

function assertPositionDispatch(
  pending: ReturnType<typeof parseArtifactState>,
  complete: ReturnType<typeof parseArtifactState>,
  covered: Set<RefusalClass>
): void {
  const both = reduceDispatch({
    phase: 'P-draft',
    status: statusFixture('planning.position.a'),
    artifacts: pending,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(both.kind === 'dispatch' && both.actions.length === 2, 'expected both-slot position dispatch');

  const planningAComplete = parseArtifactState(
    baseArtifactSources(),
    statusFixture('planning.position.b', undefined, { 'planning.position.a': 'complete' })
  );

  const one = reduceDispatch({
    phase: 'P-draft',
    status: statusFixture('planning.position.b'),
    artifacts: planningAComplete,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    one.kind === 'dispatch' && one.actions.length === 1 && one.actions[0].slot === 'b',
    'expected one-slot completion dispatch'
  );

  const join = reduceDispatch({
    phase: 'P-draft',
    status: statusFixture('planning.rebuttal.round1.a'),
    artifacts: pending,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(join.kind === 'refusal' && join.reason === 'stage-join', 'expected stage join enforcement');

  covered.add('stage-join');

  const refresh = reduceDispatch({
    phase: 'P-draft',
    status: statusFixture('planning.position.a', undefined, completeRecords()),
    artifacts: complete,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    refresh.kind === 'dispatch' && refresh.actions.length === 1 && refresh.actions[0].slot === 'a',
    'expected status-named position refresh over substantive artifact'
  );

  const staleRebuttal = reduceDispatch({
    phase: 'P-draft',
    status: statusFixture('planning.rebuttal.round1.a', undefined, completeRecords()),
    artifacts: complete,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(staleRebuttal.kind === 'stale', 'expected never-re-dispatch-substantive for non-named stages');
  assert(
    both.kind === 'dispatch' && pendingAction(both, both.actions[0]),
    'expected pending action before manual artifact advancement'
  );
  assert(
    !pendingAction(staleRebuttal, standardAction('planning-rebuttal-round1-a', 'a', 'planning_rebuttal_round1')),
    'expected manual advancement to cancel stale pre-dispatch action'
  );
  covered.add('stale-action');
}

function assertPlanningRebuttalDispatch(pair: DiscoveredPair): void {
  const stalePlanningJoin = parseArtifactState(
    baseArtifactSources(),
    statusFixture('planning.rebuttal.round1.a', undefined, {
      'planning.position.a': 'complete',
      'planning.position.b': 'complete',
      'planning.rebuttal.round1.a': 'complete',
      'planning.rebuttal.round1.b': 'complete'
    })
  );

  const planningClassify = reduceDispatch({
    phase: 'P-draft',
    status: statusFixture('planning.rebuttal.round1.a'),
    artifacts: stalePlanningJoin,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    planningClassify.kind === 'dispatch' &&
      planningClassify.actions.length === 1 &&
      planningClassify.actions[0].id === 'planning-rebuttal-round2-classify',
    'expected a stale joined planning round-1 token to dispatch classification'
  );

  const planningSynthesize = reduceDispatch({
    phase: 'P-draft',
    status: statusFixture('planning.rebuttal.round1.a'),
    artifacts: stalePlanningJoin,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 1
  });

  assert(
    planningSynthesize.kind === 'dispatch' &&
      planningSynthesize.actions.length === 1 &&
      planningSynthesize.actions[0].id === 'planning-synthesize',
    'expected one-round joined planning rebuttals to dispatch synthesis'
  );

  assertOmittedRebuttalRoundsCapture({
    pair,
    phase: 'P-draft',
    status: statusFixture('planning.rebuttal.round1.a'),
    artifacts: stalePlanningJoin,
    expectedActionId: 'planning-synthesize',
    message: 'expected omitted rebuttal_rounds capture to default planning to one round'
  });

  const onePlanningRebuttal = parseArtifactState(
    baseArtifactSources(),
    statusFixture('planning.rebuttal.round1.a', undefined, {
      'planning.position.a': 'complete',
      'planning.position.b': 'complete',
      'planning.align': 'contested',
      'planning.rebuttal.round1.a': 'complete'
    })
  );

  const planningStillJoining = reduceDispatch({
    phase: 'P-draft',
    status: statusFixture('planning.rebuttal.round1.a'),
    artifacts: onePlanningRebuttal,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    planningStillJoining.kind === 'dispatch' &&
      planningStillJoining.actions.length === 1 &&
      planningStillJoining.actions[0].slot === 'b',
    'expected one substantive planning rebuttal to dispatch only the missing peer'
  );
}

function assertImplementationRebuttalDispatch(pair: DiscoveredPair): void {
  const staleImplementationJoin = parseArtifactState(
    baseArtifactSources(),
    statusFixture('implementation.rebuttal.round1.b', undefined, {
      'implementation.position.a': 'complete',
      'implementation.position.b': 'complete',
      'implementation.rebuttal.round1.a': 'complete',
      'implementation.rebuttal.round1.b': 'complete'
    })
  );

  const implementationClassify = reduceDispatch({
    phase: 'I-draft',
    status: statusFixture('implementation.rebuttal.round1.b'),
    artifacts: staleImplementationJoin,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    implementationClassify.kind === 'dispatch' &&
      implementationClassify.actions.length === 1 &&
      implementationClassify.actions[0].id === 'implementation-rebuttal-round2-classify',
    'expected a stale joined implementation round-1 token to dispatch classification'
  );

  const implementationSynthesize = reduceDispatch({
    phase: 'I-draft',
    status: statusFixture('implementation.rebuttal.round1.b'),
    artifacts: staleImplementationJoin,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 1
  });

  assert(
    implementationSynthesize.kind === 'dispatch' &&
      implementationSynthesize.actions.length === 1 &&
      implementationSynthesize.actions[0].id === 'implementation-synthesize',
    'expected one-round joined implementation rebuttals to dispatch synthesis'
  );

  assertOmittedRebuttalRoundsCapture({
    pair,
    phase: 'I-draft',
    status: statusFixture('implementation.rebuttal.round1.b'),
    artifacts: staleImplementationJoin,
    expectedActionId: 'implementation-synthesize',
    message: 'expected omitted rebuttal_rounds capture to default implementation to one round'
  });

  assertRepairLoopSynthesizeDispatch();
  assertImplementationRebuttalGateDispatch();
  assertCombinedClassifySynthesisDispatch();
  assertClassificationRecordProgress();
}

function assertRepairLoopSynthesizeDispatch(): void {
  const joinedRecords = {
    'implementation.position.a': 'complete',
    'implementation.position.b': 'complete',
    'implementation.rebuttal.round1.a': 'complete',
    'implementation.rebuttal.round1.b': 'complete',
    'implementation.synthesize': 'complete'
  } as const;

  const repairLoopStatus = statusFixture('implementation.synthesize', undefined, {
    ...joinedRecords,
    'fidelity.repair': 'complete'
  });
  const repairLoop = reduceDispatch({
    phase: 'I-ready',
    status: repairLoopStatus,
    artifacts: parseArtifactState(completeArtifactSources(), repairLoopStatus),
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 1
  });

  assert(
    repairLoop.kind === 'dispatch' &&
      repairLoop.actions.length === 1 &&
      repairLoop.actions[0].id === 'implementation-synthesize',
    'expected a complete fidelity.repair record to dispatch re-synthesis despite a retained synthesize record'
  );

  const settledStatus = statusFixture('implementation.synthesize', undefined, joinedRecords);
  const settled = reduceDispatch({
    phase: 'I-ready',
    status: settledStatus,
    artifacts: parseArtifactState(completeArtifactSources(), settledStatus),
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 1
  });

  assert(
    settled.kind === 'derived-record' &&
      settled.recordKey === 'implementation.synthesize' &&
      settled.recordValue === 'complete' &&
      settled.nextStep === 'implementation.approve',
    `expected a substantive named synthesize record to derive completion toward the configured gate, got ${JSON.stringify(settled)}`
  );
}

function assertCheckDispatch(complete: ReturnType<typeof parseArtifactState>): void {
  const checkBoth = reduceDispatch({
    phase: 'C-ready',
    status: statusFixture('check.review', undefined, completeRecords()),
    artifacts: complete,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    checkBoth.kind === 'dispatch' && checkBoth.actions.length === 1 && checkBoth.actions[0].slot === 'a',
    'expected inspector 1 to dispatch alone on a fresh cycle, with inspector 2 held for its verdict (O2/D9)'
  );

  const checkPeer = reduceDispatch({
    phase: 'C-ready',
    status: statusFixture('check.review', { a: 'merge-ready' }, completeRecords()),
    artifacts: complete,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    checkPeer.kind === 'dispatch' && checkPeer.actions.length === 1 && checkPeer.actions[0].slot === 'b',
    'expected only the verdict-unrecorded slot to check'
  );

  const checkSettled = reduceDispatch({
    phase: 'C-ready',
    status: statusFixture('check.review', { a: 'merge-ready', b: 'not-yet-merge-ready' }, completeRecords()),
    artifacts: complete,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(checkSettled.kind === 'stale', 'expected two recorded verdicts to settle the check cycle');
  assertCheckPostureDispatch(complete);
}

function assertRecoveryDispatch(complete: ReturnType<typeof parseArtifactState>): void {
  const recoveryDispatch = reduceDispatch({
    phase: 'C-ready',
    status: statusFixtureV3(
      'block.resolve',
      [
        openedBlockFixture(
          'block-oldest',
          { kind: 'consult-round', route_target: 'implementation' },
          'check.review',
          'a'
        ),
        openedBlockFixture('block-later', { kind: 'plan-amendment', route_target: 'planning' }, 'check.review', 'b')
      ],
      undefined,
      completeRecords()
    ),
    artifacts: complete,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    recoveryDispatch.kind === 'dispatch' &&
      recoveryDispatch.actions.length === 1 &&
      recoveryDispatch.actions[0].kind === 'recovery' &&
      recoveryDispatch.actions[0].blockId === 'block-oldest' &&
      recoveryDispatch.actions[0].id === 'block-recovery-consult-round-implementation',
    'expected oldest unresolved block recovery dispatch'
  );

  const recoveryImplementationAmendment = reduceDispatch({
    phase: 'I-ready',
    status: statusFixtureV3(
      'block.resolve',
      [
        openedBlockFixture(
          'block-impl',
          { kind: 'plan-amendment', route_target: 'implementation' },
          'implementation.execute',
          'b'
        )
      ],
      undefined,
      completeRecords()
    ),
    artifacts: complete,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    recoveryImplementationAmendment.kind === 'dispatch' &&
      recoveryImplementationAmendment.actions[0].kind === 'recovery' &&
      recoveryImplementationAmendment.actions[0].id === 'block-recovery-plan-amendment-implementation',
    'expected implementation amendment recovery dispatch'
  );
}

function assertRecoveryRouteDispatch(complete: ReturnType<typeof parseArtifactState>): void {
  const recoveryPlanningAmendment = reduceDispatch({
    phase: 'C-fix',
    status: statusFixtureV3(
      'block.resolve',
      [openedBlockFixture('block-plan', { kind: 'plan-amendment', route_target: 'planning' }, 'repair.execute', 'b')],
      undefined,
      completeRecords()
    ),
    artifacts: complete,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    recoveryPlanningAmendment.kind === 'dispatch' &&
      recoveryPlanningAmendment.actions[0].kind === 'recovery' &&
      recoveryPlanningAmendment.actions[0].slot === 'b' &&
      recoveryPlanningAmendment.actions[0].id === 'block-recovery-plan-amendment-planning',
    'expected planning amendment recovery dispatch in C-fix'
  );

  const recoveryConsultPlanning = reduceDispatch({
    phase: 'C-ready',
    status: statusFixtureV3(
      'block.resolve',
      [
        openedBlockFixture(
          'block-consult-planning',
          { kind: 'consult-round', route_target: 'planning' },
          'check.review',
          'a'
        )
      ],
      undefined,
      completeRecords()
    ),
    artifacts: complete,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    recoveryConsultPlanning.kind === 'dispatch' &&
      recoveryConsultPlanning.actions[0].kind === 'recovery' &&
      recoveryConsultPlanning.actions[0].slot === 'a' &&
      recoveryConsultPlanning.actions[0].blockId === 'block-consult-planning' &&
      recoveryConsultPlanning.actions[0].id === 'block-recovery-consult-round-planning',
    'expected planning consult-round recovery dispatch'
  );
}

function assertRecoveryIdentity(): void {
  assert(
    malformedBlockIdentity({
      runStatusFilePath: 'issues/open/sample/run-status.yaml',
      stateFilePath: 'issues/open/sample/state.yaml',
      phase: 'C-ready',
      field: 'records.blocked.events.0.block_id',
      message: 'bad',
      observed: 'block-3'
    }) === 'block-3',
    'expected a recoverable block identity from a block_id field diagnostic'
  );

  assert(
    malformedBlockIdentity({
      runStatusFilePath: 'issues/open/sample/run-status.yaml',
      stateFilePath: 'issues/open/sample/state.yaml',
      phase: 'C-ready',
      field: 'records.blocked.events.0.route',
      message: 'bad'
    }) === 'malformed-block',
    'expected the stable malformed sentinel when no block identity is recoverable'
  );
}

// W4: both house-rule routes park instead of asking. `record-debt-and-proceed` never reaches the
// reducer — `open-block` closes it in the same write — so an unresolved one is by construction a
// route the table did not cover.
function assertHouseRuleRouteParks(complete: ReturnType<typeof parseArtifactState>): void {
  const parkDecision = (route: BlockRoute, blockId: string): ReducerDecision =>
    reduceDispatch({
      phase: 'C-ready',
      status: statusFixtureV3('block.resolve', [openedBlockFixture(blockId, route)], undefined, completeRecords()),
      artifacts: complete,
      implementationSynthGate: 'operator',
      implementationRebuttalGate: 'always',
      rebuttalRounds: 'auto'
    });

  const operatorDecision = parkDecision(
    { kind: 'operator-decision', necessity: OPERATOR_DECISION_NECESSITY_STANDARD },
    'block-op'
  );
  assert(
    operatorDecision.kind === 'park' &&
      operatorDecision.blockId === 'block-op' &&
      operatorDecision.reason === OPERATOR_DECISION_NECESSITY_STANDARD,
    'expected an operator-decision route to park rather than ask'
  );

  const qualityFailure = parkDecision({ kind: 'pre-existing-quality-failure' }, 'block-quality');
  assert(
    qualityFailure.kind === 'park' && qualityFailure.blockId === 'block-quality',
    'expected an uncovered pre-existing-quality-failure route to park'
  );

  const environmental = parkDecision(
    { kind: 'environmental', wall: 'the worktree dependency-junction lint check fails', failing_check: 'exit 1' },
    'block-env'
  );
  assert(
    environmental.kind === 'park' &&
      environmental.blockId === 'block-env' &&
      environmental.reason === 'the worktree dependency-junction lint check fails',
    'expected an environmental route to park with the named wall as the reason'
  );
}
