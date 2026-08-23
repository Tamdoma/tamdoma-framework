#!/usr/bin/env bun

import type { ArtifactAction, ConfiguredPromptKey } from '../../diagnostics-boundaries';
import type { DriverRunStatusToken } from '../../driver-model';
import type { IssuePhase, RunStatusRecords } from '../../../lifecycle';
import { evaluateLifecycleProgress } from '../../postcondition-policy';
import type { ReducerDecision } from '../../reducer-model';
import { actionChainAfter, parseArtifactState, standardAction } from '../../reducer-model';
import { reduceDispatch } from '../../reducer-policy';
import {
  ALIGNMENT_ROUND_SETTLED_SOURCE,
  CONTESTED_POSITION_A,
  CONTESTED_POSITION_B,
  alignedArtifactSources,
  baseArtifactSources,
  statusFixture
} from '../../self-test-fixtures';
import { assert } from '../../test-harness';
import type { PostconditionCapture } from '../../transcript-policy';

// W7: the rebuttal gate under `implementation_rebuttal: auto`. A convergent classification skips
// both rebuttal rounds and reaches synthesis from the positions alone; a recorded fork still gets
// its round. Under `always` the gate never runs and the shipped path is unchanged.
export function assertImplementationRebuttalGateDispatch(): void {
  const positionRecords = {
    'implementation.position.a': 'complete',
    'implementation.position.b': 'complete'
  } as const;
  const gateInput = {
    phase: 'I-draft',
    status: statusFixture('implementation.rebuttal.round1.classify', undefined, positionRecords),
    artifacts: parseArtifactState(
      baseArtifactSources(),
      statusFixture('implementation.rebuttal.round1.classify', undefined, positionRecords)
    ),
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'auto',
    rebuttalRounds: 'auto'
  } as const;

  const gate = reduceDispatch(gateInput);
  assert(
    gate.kind === 'dispatch' &&
      gate.actions.length === 1 &&
      gate.actions[0].id === 'implementation-rebuttal-round1-classify' &&
      gate.actions[0].slot === 'b',
    'expected joined implementation positions under auto to dispatch the rebuttal gate to slot B'
  );

  const convergedRecords = { ...positionRecords, 'implementation.rebuttal.round1.classify': 'not-required' } as const;
  const converged = parseArtifactState(
    baseArtifactSources(),
    statusFixture('implementation.synthesize', undefined, convergedRecords)
  );
  const convergedSynthesis = reduceDispatch({
    ...gateInput,
    status: statusFixture('implementation.synthesize', undefined, convergedRecords),
    artifacts: converged
  });
  assert(
    convergedSynthesis.kind === 'dispatch' &&
      convergedSynthesis.actions.length === 1 &&
      convergedSynthesis.actions[0].id === 'implementation-synthesize' &&
      actionChainAfter(convergedSynthesis.actions[0]) === 'implementation_rebuttal_round1_classify',
    'expected a convergent gate to dispatch synthesis warm off the gate with no rebuttal round'
  );

  const convergedRoundOne = reduceDispatch({
    ...gateInput,
    status: statusFixture('implementation.rebuttal.round1.a', undefined, convergedRecords),
    artifacts: converged
  });
  assert(
    convergedRoundOne.kind === 'refusal' && convergedRoundOne.reason === 'stage-join',
    'expected a convergent gate to refuse a round-1 rebuttal dispatch'
  );

  const forkedRecords = { ...positionRecords, 'implementation.rebuttal.round1.classify': 'required' } as const;
  const forked = reduceDispatch({
    ...gateInput,
    status: statusFixture('implementation.rebuttal.round1.a', undefined, forkedRecords),
    artifacts: parseArtifactState(
      baseArtifactSources(),
      statusFixture('implementation.rebuttal.round1.a', undefined, forkedRecords)
    )
  });
  assert(
    forked.kind === 'dispatch' && forked.actions.length === 2,
    'expected a recorded fork to dispatch both round-1 rebuttals'
  );

  const alwaysRoundOne = reduceDispatch({
    ...gateInput,
    status: statusFixture('implementation.rebuttal.round1.a', undefined, positionRecords),
    implementationRebuttalGate: 'always'
  });
  assert(
    alwaysRoundOne.kind === 'dispatch' && alwaysRoundOne.actions.length === 2,
    'expected the always gate to dispatch round-1 rebuttals without any classification'
  );
}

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

// Chunk 10 deliverable 4. The planning round-2 gate emits one token over a question the alignment
// artifact already answers wherever every contested row is an unmatched row carrying a response. Where
// it does, the reducer names the record instead of a dispatch, so the step costs a lifecycle write
// rather than a pane turn; where it does not, the model turn is dispatched exactly as before.
export function assertDerivedRoundTwoClassification(): void {
  const settled = ALIGNMENT_ROUND_SETTLED_SOURCE;
  const status = statusFixture('planning.rebuttal.round2.classify', undefined, PLANNING_JOINED);
  const derived = reduceDispatch({
    phase: 'P-draft',
    status,
    artifacts: parseArtifactState(alignedArtifactSources(settled, CONTESTED_POSITION_A, CONTESTED_POSITION_B), status),
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });
  assert(
    derived.kind === 'derived-record' &&
      derived.recordKey === 'planning.rebuttal.round2.classify' &&
      derived.recordValue === 'not-required' &&
      derived.nextStep === 'planning.synthesize' &&
      derived.reason.includes('A2'),
    `expected a settled census to derive the round-2 classification, got ${JSON.stringify(derived)}`
  );

  const contested = reduceDispatch({
    phase: 'P-draft',
    status,
    artifacts: parseArtifactState(
      alignedArtifactSources(
        settled.replace('    response: adopt', '    response: contest'),
        CONTESTED_POSITION_A,
        CONTESTED_POSITION_B
      ),
      status
    ),
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });
  assert(
    contested.kind === 'derived-record' &&
      contested.recordValue === 'required' &&
      contested.nextStep === 'planning.rebuttal.round2.a',
    `expected a recorded contest to derive a required round, got ${JSON.stringify(contested)}`
  );

  // An absent or refused artifact answers nothing, so the model turn is dispatched — the derivation
  // is an economy on evidence, never a substitute for it.
  assert(
    dispatchAt('P-draft', 'planning.rebuttal.round2.classify', PLANNING_JOINED).kind === 'dispatch',
    'expected an absent alignment artifact to leave the classification dispatched'
  );

  // Already recorded: the write is not repeated, and the stage reduces exactly as a dispatched
  // classification's rerun does.
  const rerunStatus = statusFixture('planning.rebuttal.round2.classify', undefined, {
    ...PLANNING_JOINED,
    'planning.rebuttal.round2.classify': 'not-required'
  });
  assert(
    reduceDispatch({
      phase: 'P-draft',
      status: rerunStatus,
      artifacts: parseArtifactState(
        alignedArtifactSources(settled, CONTESTED_POSITION_A, CONTESTED_POSITION_B),
        rerunStatus
      ),
      implementationSynthGate: 'operator',
      implementationRebuttalGate: 'always',
      rebuttalRounds: 'auto'
    }).kind === 'stale',
    'expected a recorded classification to leave the derivation unrepeated'
  );
}

interface CombinedPassCase {
  readonly phase: IssuePhase;
  readonly noForkRecords: RunStatusRecords;
  readonly forkRecords: RunStatusRecords;
  readonly roundTwoStep: DriverRunStatusToken;
  readonly synthesizeStep: DriverRunStatusToken;
  readonly synthesizeAction: ArtifactAction;
  readonly classifyKey: ConfiguredPromptKey;
}

const PLANNING_JOINED: RunStatusRecords = {
  'planning.position.a': 'complete',
  'planning.position.b': 'complete',
  'planning.rebuttal.round1.a': 'complete',
  'planning.rebuttal.round1.b': 'complete'
};

const IMPLEMENTATION_JOINED: RunStatusRecords = {
  'implementation.position.a': 'complete',
  'implementation.position.b': 'complete',
  'implementation.rebuttal.round1.a': 'complete',
  'implementation.rebuttal.round1.b': 'complete'
};

const COMBINED_PASS_CASES: readonly CombinedPassCase[] = [
  {
    phase: 'P-draft',
    noForkRecords: { ...PLANNING_JOINED, 'planning.rebuttal.round2.classify': 'not-required' },
    forkRecords: { ...PLANNING_JOINED, 'planning.rebuttal.round2.classify': 'required' },
    roundTwoStep: 'planning.rebuttal.round2.a',
    synthesizeStep: 'planning.synthesize',
    synthesizeAction: 'planning-synthesize',
    classifyKey: 'planning_rebuttal_round2_classify'
  },
  {
    phase: 'I-draft',
    noForkRecords: { ...IMPLEMENTATION_JOINED, 'implementation.rebuttal.round2.classify': 'not-required' },
    forkRecords: { ...IMPLEMENTATION_JOINED, 'implementation.rebuttal.round2.classify': 'required' },
    roundTwoStep: 'implementation.rebuttal.round2.a',
    synthesizeStep: 'implementation.synthesize',
    synthesizeAction: 'implementation-synthesize',
    classifyKey: 'implementation_rebuttal_round2_classify'
  }
];

// W7: the combined no-fork pass, in both phases. A `not-required` verdict leaves the synthesis as the
// only remaining dispatch and chains it warm off the classification, so the pair spends one invocation
// on the two records. A recorded fork gets its round dispatched separately and holds the synthesis back
// until both responses join — convergence skipping never suppresses a fork.
export function assertCombinedClassifySynthesisDispatch(): void {
  for (const testCase of COMBINED_PASS_CASES) {
    const combined = dispatchAt(testCase.phase, testCase.synthesizeStep, testCase.noForkRecords);
    assert(
      combined.kind === 'dispatch' &&
        combined.actions.length === 1 &&
        combined.actions[0].id === testCase.synthesizeAction &&
        actionChainAfter(combined.actions[0]) === testCase.classifyKey,
      `expected a no-fork ${testCase.phase} classification to dispatch its synthesis warm and alone`
    );

    const forkedRound = dispatchAt(testCase.phase, testCase.roundTwoStep, testCase.forkRecords);
    assert(
      forkedRound.kind === 'dispatch' &&
        forkedRound.actions.length === 2 &&
        forkedRound.actions.every((action): boolean => actionChainAfter(action) === undefined),
      `expected a recorded ${testCase.phase} fork to dispatch both round-2 responses on cleared panes`
    );

    const forkedSynthesis = dispatchAt(testCase.phase, testCase.synthesizeStep, testCase.forkRecords);
    assert(
      forkedSynthesis.kind === 'refusal' && forkedSynthesis.reason === 'stage-join',
      `expected a recorded ${testCase.phase} fork to hold its synthesis until round 2 joins`
    );
  }
}

// W7: a classification step's deliverable is its completion record, so a delivered pass that wrote the
// record and no artifact still advanced. The rule is closed to the classification actions: everywhere
// else a record written over an unchanged artifact is the "claimed done, wrote nothing" case.
export function assertClassificationRecordProgress(): void {
  const positions: RunStatusRecords = {
    'implementation.position.a': 'complete',
    'implementation.position.b': 'complete'
  };
  const capture = (nextStep: DriverRunStatusToken, records: RunStatusRecords): PostconditionCapture => {
    const status = statusFixture(nextStep, undefined, records);
    return { phase: 'I-draft', status, artifacts: parseArtifactState(baseArtifactSources(), status) };
  };
  const before = capture('implementation.rebuttal.round1.classify', positions);
  const forkRecorded = capture('implementation.rebuttal.round1.a', {
    ...positions,
    'implementation.rebuttal.round1.classify': 'required'
  });
  assert(
    evaluateLifecycleProgress(
      standardAction('implementation-rebuttal-round1-classify', 'b', 'implementation_rebuttal_round1_classify'),
      before,
      forkRecorded
    ) === 'record-advance',
    'expected a rebuttal gate that wrote only its own record to count as progress'
  );
  assert(
    evaluateLifecycleProgress(
      standardAction('implementation-synthesize', 'b', 'implementation_synthesize'),
      before,
      forkRecorded
    ) === undefined,
    'expected the multi-record rule to stay closed to actions whose deliverable is an artifact'
  );
}
