#!/usr/bin/env bun

import type { DriverRunStatusToken } from '../../driver-model';
import type { IssuePhase, RunStatusRecords } from '../../../lifecycle';
import type { ReducerDecision } from '../../reducer-model';
import { actionChainAfter, parseArtifactState } from '../../reducer-model';
import { reduceDispatch } from '../../reducer-policy';
import { baseArtifactSources, statusFixture } from '../../self-test-fixtures';
import { assert } from '../../test-harness';

const UNIFIED_POSITIONS: RunStatusRecords = {
  'unified.position.a': 'complete',
  'unified.position.b': 'complete'
};

const UNIFIED_DEBATE: RunStatusRecords = {
  ...UNIFIED_POSITIONS,
  'unified.rebuttal.a': 'complete',
  'unified.rebuttal.b': 'complete'
};

function dispatchAt(phase: IssuePhase, nextStep: DriverRunStatusToken, records: RunStatusRecords): ReducerDecision {
  const status = statusFixture(nextStep, undefined, records);
  return reduceDispatch({
    phase,
    status,
    artifacts: parseArtifactState(baseArtifactSources(), status),
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });
}

// W8: the unified lane's debate half — two positions, then one rebuttal round, then the escalation
// gate. Every stage refuses until the one before it joins, so the lane cannot skip a pass by writing
// a later record first.
function assertUnifiedDebate(): void {
  const positions = dispatchAt('P-draft', 'unified.position.a', {});
  assert(
    positions.kind === 'dispatch' && positions.actions.length === 2,
    'expected an empty unified lane to dispatch both independent positions'
  );

  const earlyRebuttal = dispatchAt('P-draft', 'unified.rebuttal.a', { 'unified.position.a': 'complete' });
  assert(
    earlyRebuttal.kind === 'refusal' && earlyRebuttal.reason === 'stage-join',
    'expected a half-joined unified position stage to refuse the rebuttal round'
  );

  const rebuttals = dispatchAt('P-draft', 'unified.rebuttal.a', UNIFIED_POSITIONS);
  assert(
    rebuttals.kind === 'dispatch' && rebuttals.actions.length === 2,
    'expected joined unified positions to dispatch both rebuttals'
  );

  const gate = dispatchAt('P-synth', 'unified.escalation.classify', UNIFIED_DEBATE);
  assert(
    gate.kind === 'dispatch' &&
      gate.actions.length === 1 &&
      gate.actions[0].id === 'unified-escalation-classify' &&
      gate.actions[0].slot === 'a',
    'expected joined unified rebuttals to dispatch the escalation gate to slot A'
  );
}

// W8: the unified lane's synthesis half. The gate must record before the combined synthesis runs,
// and a no-fork verdict leaves its pane holding exactly what the synthesis reads.
function assertUnifiedSynthesis(): void {
  const ungatedSynthesis = dispatchAt('P-synth', 'unified.synthesize', UNIFIED_DEBATE);
  assert(
    ungatedSynthesis.kind === 'refusal' && ungatedSynthesis.reason === 'stage-join',
    'expected the unified synthesis to refuse until the escalation gate records'
  );

  const converged = { ...UNIFIED_DEBATE, 'unified.escalation.classify': 'not-required' } as const;
  const synthesis = dispatchAt('P-synth', 'unified.synthesize', converged);
  assert(
    synthesis.kind === 'dispatch' &&
      synthesis.actions.length === 1 &&
      synthesis.actions[0].id === 'unified-synthesize' &&
      actionChainAfter(synthesis.actions[0]) === 'unified_escalation_classify',
    'expected a no-fork gate to dispatch the combined synthesis warm off the gate'
  );
}

// W8: escalation. A recorded fork leaves the unified lane for the split one, so the unified synthesis
// refuses outright and the planning synthesis the escalation routed to dispatches instead — no
// artifact moves, because the unified debate already wrote the planning slot files.
function assertUnifiedEscalation(): void {
  const escalated = { ...UNIFIED_DEBATE, 'unified.escalation.classify': 'required' } as const;
  const refusedSynthesis = dispatchAt('P-synth', 'unified.synthesize', escalated);
  assert(
    refusedSynthesis.kind === 'refusal' && refusedSynthesis.reason === 'stage-join',
    'expected an escalated debate to refuse the unified synthesis'
  );

  const splitClassify = dispatchAt('P-synth', 'planning.rebuttal.round2.classify', escalated);
  assert(
    splitClassify.kind === 'dispatch' &&
      splitClassify.actions.length === 1 &&
      splitClassify.actions[0].id === 'planning-rebuttal-round2-classify',
    'expected the unified debate to stand in for the planning positions and round-1 rebuttals'
  );

  const splitSynthesis = dispatchAt('P-synth', 'planning.synthesize', {
    ...escalated,
    'planning.rebuttal.round2.classify': 'not-required'
  });
  assert(
    splitSynthesis.kind === 'dispatch' &&
      splitSynthesis.actions.length === 1 &&
      splitSynthesis.actions[0].id === 'planning-synthesize',
    'expected an escalated debate to dispatch the split lane planning synthesis'
  );
}

// W8: a joined rebuttal round routes straight to the escalation gate even when the run status still
// names a rebuttal slot, so a pass that settled the second rebuttal never re-dispatches the first.
function assertJoinedUnifiedRebuttalRoutes(): void {
  const joined = dispatchAt('P-draft', 'unified.rebuttal.b', UNIFIED_DEBATE);
  assert(
    joined.kind === 'dispatch' && joined.actions.length === 1 && joined.actions[0].id === 'unified-escalation-classify',
    'expected a joined unified rebuttal round to route to the escalation gate'
  );

  const recorded = dispatchAt('P-draft', 'unified.rebuttal.b', {
    ...UNIFIED_DEBATE,
    'unified.escalation.classify': 'not-required'
  });
  assert(recorded.kind === 'stale', 'expected an already-recorded escalation gate to read as stale');
}

export function runUnifiedLaneReducerSelfTests(): void {
  assertUnifiedDebate();
  assertUnifiedSynthesis();
  assertUnifiedEscalation();
  assertJoinedUnifiedRebuttalRoutes();
}
