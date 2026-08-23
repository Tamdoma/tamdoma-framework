#!/usr/bin/env bun

import type { DriverRunStatusToken } from '../../driver-model';
import type { IssuePhase, RunStatusRecords } from '../../../lifecycle';
import type { ArtifactSources, ReducerDecision } from '../../reducer-model';
import { actionChainAfter, parseArtifactState } from '../../reducer-model';
import { reduceDispatch } from '../../reducer-policy';
import {
  AGREEING_ALIGNMENT_SOURCE,
  AGREEING_POSITION_A,
  AGREEING_POSITION_B,
  CONTESTED_POSITION_A,
  CONTESTED_POSITION_B,
  UNANSWERED_ALIGNMENT_SOURCE,
  alignedArtifactSources,
  baseArtifactSources,
  openedBlockFixture,
  resolvedBlockFixture,
  statusFixture,
  statusFixtureV3
} from '../../self-test-fixtures';
import { assert } from '../../test-harness';

const UNIFIED_POSITIONS: RunStatusRecords = {
  'unified.position.a': 'complete',
  'unified.position.b': 'complete'
};

const UNIFIED_CONTESTED: RunStatusRecords = { ...UNIFIED_POSITIONS, 'unified.align': 'contested' };

const UNIFIED_DEBATE: RunStatusRecords = {
  ...UNIFIED_CONTESTED,
  'unified.rebuttal.a': 'complete',
  'unified.rebuttal.b': 'complete'
};

function dispatchWith(
  ...[sources, phase, nextStep, records]: [ArtifactSources, IssuePhase, DriverRunStatusToken, RunStatusRecords]
): ReducerDecision {
  const status = statusFixture(nextStep, undefined, records);
  return reduceDispatch({
    phase,
    status,
    artifacts: parseArtifactState(sources, status),
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });
}

function dispatchAt(phase: IssuePhase, nextStep: DriverRunStatusToken, records: RunStatusRecords): ReducerDecision {
  return dispatchWith(baseArtifactSources(), phase, nextStep, records);
}

// W2/W8: the unified lane's debate half — two positions, then the alignment matcher, then only the
// round the matcher licensed. Every stage refuses until the one before it joins, so the lane cannot
// skip a pass by writing a later record first, and no round is skipped without a positive record.
function assertUnifiedDebate(): void {
  const positions = dispatchAt('P-draft', 'unified.position.a', {});
  assert(
    positions.kind === 'dispatch' && positions.actions.length === 2,
    'expected an empty unified lane to dispatch both independent positions'
  );

  const earlyAlign = dispatchAt('P-draft', 'unified.align', { 'unified.position.a': 'complete' });
  assert(
    earlyAlign.kind === 'refusal' && earlyAlign.reason === 'stage-join',
    'expected a half-joined unified position stage to refuse the matcher'
  );

  const align = dispatchAt('P-draft', 'unified.align', UNIFIED_POSITIONS);
  assert(
    align.kind === 'dispatch' &&
      align.actions.length === 1 &&
      align.actions[0].id === 'unified-align' &&
      align.actions[0].slot === 'a',
    'expected joined unified positions to dispatch the matcher to slot A'
  );

  const unalignedRebuttal = dispatchAt('P-draft', 'unified.rebuttal.a', UNIFIED_POSITIONS);
  assert(
    unalignedRebuttal.kind === 'refusal' && unalignedRebuttal.reason === 'stage-join',
    'expected the rebuttal round to refuse until the matcher records'
  );

  const rebuttals = dispatchAt('P-draft', 'unified.rebuttal.a', UNIFIED_CONTESTED);
  assert(
    rebuttals.kind === 'dispatch' &&
      rebuttals.actions.length === 2 &&
      rebuttals.actions.every((action) => actionChainAfter(action) === undefined),
    'expected a contested alignment to dispatch both scoped rounds without unmeasured warm chaining'
  );

  const retiredGate = dispatchAt('P-synth', 'unified.escalation.classify', UNIFIED_DEBATE);
  assert(
    retiredGate.kind === 'refusal' && retiredGate.reason === 'stage-join',
    'expected the retired escalation gate to refuse rather than dispatch'
  );
}

// W2/W8: the unified lane's synthesis half. The matcher must record before the combined synthesis
// runs, an agreeing alignment reaches it with no rebuttal at all, and an unanswered unmatched row
// blocks it by row id.
function assertUnifiedSynthesis(): void {
  const unaligned = dispatchAt('P-synth', 'unified.synthesize', UNIFIED_POSITIONS);
  assert(
    unaligned.kind === 'refusal' && unaligned.reason === 'stage-join',
    'expected the unified synthesis to refuse until the matcher records'
  );

  const agreed = dispatchWith(
    alignedArtifactSources(AGREEING_ALIGNMENT_SOURCE, AGREEING_POSITION_A, AGREEING_POSITION_B),
    'P-synth',
    'unified.synthesize',
    { ...UNIFIED_POSITIONS, 'unified.align': 'agree' }
  );
  assert(
    agreed.kind === 'dispatch' && agreed.actions.length === 1 && agreed.actions[0].id === 'unified-synthesize',
    'expected an agreeing alignment to reach the combined synthesis with no rebuttal dispatched'
  );

  // Fail-closed: the record alone is not the evidence. A recorded `agree` over an absent artifact
  // leaves both rounds owed.
  const recordOnly = dispatchAt('P-synth', 'unified.rebuttal.a', { ...UNIFIED_POSITIONS, 'unified.align': 'agree' });
  assert(
    recordOnly.kind === 'dispatch' && recordOnly.actions.length === 2,
    'expected an agreeing record with no artifact to keep owing both rounds'
  );

  const staleSources = dispatchWith(
    alignedArtifactSources(
      AGREEING_ALIGNMENT_SOURCE.replace('    a: F1\n    b: F1', '    a: F99\n    b: F99'),
      AGREEING_POSITION_A,
      AGREEING_POSITION_B
    ),
    'P-draft',
    'unified.rebuttal.a',
    { ...UNIFIED_POSITIONS, 'unified.align': 'agree' }
  );
  assert(
    staleSources.kind === 'dispatch' && staleSources.actions.length === 2,
    'expected nonexistent source fork ids to invalidate agreement and keep both rounds owed'
  );

  const blocked = dispatchWith(
    alignedArtifactSources(UNANSWERED_ALIGNMENT_SOURCE, CONTESTED_POSITION_A, CONTESTED_POSITION_B),
    'P-synth',
    'unified.synthesize',
    UNIFIED_DEBATE
  );
  assert(
    blocked.kind === 'refusal' && blocked.message.includes('A2'),
    'expected an unanswered unmatched row to block the synthesis by row id'
  );

  const synthesis = dispatchAt('P-synth', 'unified.synthesize', UNIFIED_DEBATE);
  assert(
    synthesis.kind === 'dispatch' && synthesis.actions.length === 1 && synthesis.actions[0].id === 'unified-synthesize',
    'expected a completed scoped round to dispatch the combined synthesis'
  );
}

// W2/W8: escalation is the matcher's `split` verdict. The unified synthesis refuses outright and the
// split lane owes the round the escalation bought — no artifact moves, because the unified debate
// already wrote the planning slot files. The retired gate keeps its own successors where a status
// already recorded it.
function assertUnifiedEscalation(): void {
  const escalated = { ...UNIFIED_POSITIONS, 'unified.align': 'split' } as const;
  const refusedSynthesis = dispatchAt('P-synth', 'unified.synthesize', escalated);
  assert(
    refusedSynthesis.kind === 'refusal' && refusedSynthesis.reason === 'stage-join',
    'expected an escalated debate to refuse the unified synthesis'
  );

  const splitRound = dispatchAt('P-synth', 'planning.rebuttal.round1.a', escalated);
  assert(
    splitRound.kind === 'dispatch' && splitRound.actions.length === 2,
    'expected an escalated debate to owe the split lane its round-1 rebuttals'
  );

  const legacyEscalated = { ...UNIFIED_DEBATE, 'unified.escalation.classify': 'required' } as const;
  const splitClassify = dispatchAt('P-synth', 'planning.rebuttal.round2.classify', legacyEscalated);
  assert(
    splitClassify.kind === 'dispatch' &&
      splitClassify.actions.length === 1 &&
      splitClassify.actions[0].id === 'planning-rebuttal-round2-classify',
    'expected the unified debate to stand in for the planning positions and round-1 rebuttals'
  );

  const splitSynthesis = dispatchAt('P-synth', 'planning.synthesize', {
    ...legacyEscalated,
    'planning.rebuttal.round2.classify': 'not-required'
  });
  assert(
    splitSynthesis.kind === 'dispatch' &&
      splitSynthesis.actions.length === 1 &&
      splitSynthesis.actions[0].id === 'planning-synthesize',
    'expected an escalated debate to dispatch the split lane planning synthesis'
  );
}

// W2: a joined rebuttal round routes straight to the synthesis even when the run status still names a
// rebuttal slot, so a pass that settled the second rebuttal never re-dispatches the first.
function assertJoinedUnifiedRebuttalRoutes(): void {
  const joined = dispatchAt('P-draft', 'unified.rebuttal.b', UNIFIED_DEBATE);
  assert(
    joined.kind === 'dispatch' && joined.actions.length === 1 && joined.actions[0].id === 'unified-synthesize',
    'expected a joined unified rebuttal round to route to the combined synthesis'
  );

  const recorded = dispatchAt('P-draft', 'unified.rebuttal.b', {
    ...UNIFIED_DEBATE,
    'unified.synthesize': 'complete'
  });
  assert(recorded.kind === 'stale', 'expected an already-recorded synthesis to read as stale');
}

// A converged unified debate stands in for the implementation debate too: after `fidelity.repair`
// re-points the run at `implementation.synthesize`, the unified records satisfy the implementation
// join and the retained pre-repair synthesize record must not read as substantive. An escalated
// debate ran the split implementation lane, so it gets no substitution and still refuses.
function assertUnifiedPostRepairResynthesis(): void {
  const converged = { ...UNIFIED_DEBATE, 'unified.synthesize': 'complete' } as const;

  const resynthesis = dispatchAt('C-fix', 'implementation.synthesize', {
    ...converged,
    'fidelity.repair': 'complete'
  });
  assert(
    resynthesis.kind === 'dispatch' &&
      resynthesis.actions.length === 1 &&
      resynthesis.actions[0].id === 'implementation-synthesize' &&
      resynthesis.actions[0].slot === 'b',
    'expected a repaired converged unified run to dispatch the implementation re-synthesis'
  );

  const settled = dispatchAt('I-synth', 'implementation.synthesize', converged);
  assert(
    settled.kind === 'derived-record' &&
      settled.recordKey === 'implementation.synthesize' &&
      settled.recordValue === 'complete' &&
      settled.nextStep === 'implementation.approve',
    `expected a substantive named synthesis to derive completion toward the configured gate, got ${JSON.stringify(settled)}`
  );

  const escalated = dispatchAt('C-fix', 'implementation.synthesize', {
    ...UNIFIED_POSITIONS,
    'unified.align': 'split',
    'fidelity.repair': 'complete'
  });
  assert(
    escalated.kind === 'refusal' && escalated.reason === 'stage-join',
    'expected an escalated unified run to keep joining on the split implementation records'
  );
}

// The amendment-resume completion: a resolved plan amendment re-names `implementation.synthesize`
// on a converged unified debate, whose `unified.synthesize` substitution keeps the step substantive.
// The reducer derives the record instead of idling stale, and the return lands on the resolved
// block's source step rather than the configured gate.
function assertAmendmentResumeDerivedCompletion(): void {
  const status = statusFixtureV3(
    'implementation.synthesize',
    [
      openedBlockFixture(
        'block-amendment',
        { kind: 'plan-amendment', route_target: 'implementation' },
        'implementation.execute',
        'b'
      ),
      resolvedBlockFixture('block-amendment', 'implementation.synthesize', 'implementation-plan-amended', 'b')
    ],
    undefined,
    { ...UNIFIED_DEBATE, 'unified.synthesize': 'complete' }
  );
  const resumed = reduceDispatch({
    phase: 'I-ready',
    status,
    artifacts: parseArtifactState(baseArtifactSources(), status),
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });
  assert(
    resumed.kind === 'derived-record' &&
      resumed.recordKey === 'implementation.synthesize' &&
      resumed.recordValue === 'complete' &&
      resumed.nextStep === 'implementation.execute' &&
      resumed.slot === 'b',
    `expected a resolved amendment to derive completion back to its source step, got ${JSON.stringify(resumed)}`
  );
}

export function runUnifiedLaneReducerSelfTests(): void {
  assertUnifiedDebate();
  assertUnifiedSynthesis();
  assertUnifiedEscalation();
  assertJoinedUnifiedRebuttalRoutes();
  assertUnifiedPostRepairResynthesis();
  assertAmendmentResumeDerivedCompletion();
}
