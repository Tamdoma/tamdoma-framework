#!/usr/bin/env bun

import type { IssuePhase } from '../../../lifecycle';
import type { DriverRunStatusToken } from '../../driver-model';
import { ISSUE_PHASES } from '../../lifecycle-boundary-model';
import { parseArtifactState } from '../../reducer-model';
import { reduceDispatch } from '../../reducer-policy';
import { baseArtifactSources, completeArtifactSources, completeRecords, statusFixture } from '../../self-test-fixtures';
import { assert } from '../../test-harness';
function runCompletionDecisionSelfTests(): void {
  const complete = parseArtifactState(
    completeArtifactSources(),
    statusFixture('check.review', { a: 'merge-ready', b: 'merge-ready' }, completeRecords())
  );

  const withoutRoundTwo = parseArtifactState(
    baseArtifactSources(),
    statusFixture('planning.synthesize', undefined, {
      'planning.position.a': 'complete',
      'planning.position.b': 'complete',
      'planning.rebuttal.round1.a': 'complete',
      'planning.rebuttal.round1.b': 'complete',
      'planning.rebuttal.round2.classify': 'required'
    })
  );

  assert(
    reduceDispatch({
      phase: 'P-draft',
      status: statusFixture('planning.synthesize'),
      artifacts: withoutRoundTwo,
      implementationSynthGate: 'operator',
      implementationRebuttalGate: 'always',
      rebuttalRounds: 1
    }).kind === 'dispatch',
    'expected one-round config to proceed to synthesis'
  );

  assert(
    reduceDispatch({
      phase: 'P-draft',
      status: statusFixture('planning.synthesize'),
      artifacts: withoutRoundTwo,
      implementationSynthGate: 'operator',
      implementationRebuttalGate: 'always',
      rebuttalRounds: 2
    }).kind === 'refusal',
    'expected two-round config to require joined round two'
  );

  assert(
    reduceDispatch({
      phase: 'P-draft',
      status: statusFixture('planning.synthesize'),
      artifacts: withoutRoundTwo,
      implementationSynthGate: 'operator',
      implementationRebuttalGate: 'always',
      rebuttalRounds: 'auto'
    }).kind === 'refusal',
    'expected auto config to honor required round-two record policy'
  );

  const auto = reduceDispatch({
    phase: 'I-synth',
    status: statusFixture('implementation.approve', undefined, completeRecords()),
    artifacts: complete,
    implementationSynthGate: 'auto',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    auto.kind === 'dispatch' && auto.actions[0].id === 'implementation-approve',
    'expected the auto gate to take the approval itself'
  );

  // The fidelity evidence this gate once required is retired with the audit (W3): what is left is the
  // gate, so an `operator` setting is the only thing that holds the approval for a human.
  const operator = reduceDispatch({
    phase: 'I-synth',
    status: statusFixture('implementation.approve', undefined, completeRecords()),
    artifacts: complete,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });
  assert(
    operator.kind === 'operator-gate' &&
      operator.reason === 'implementation approval is held by the configured implementation-synthesis gate',
    'expected the operator gate to hold the approval'
  );
}

function runMergeCompletionSelfTests(): void {
  const complete = parseArtifactState(
    completeArtifactSources(),
    statusFixture('check.review', { a: 'merge-ready', b: 'merge-ready' }, completeRecords())
  );
  const hold = reduceDispatch({
    phase: 'D-merge',
    status: statusFixture('merge.shared-logic-hold', { a: 'merge-ready', b: 'merge-ready' }, completeRecords()),
    artifacts: complete,
    mergeGate: 'operator-release',
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    hold.kind === 'operator-gate' && hold.reason === 'shared-logic resolution is operator-owned',
    'expected merge shared-logic hold to win before release readiness'
  );

  const mergeRelease = reduceDispatch({
    phase: 'D-merge',
    status: statusFixture('merge.execute', { a: 'merge-ready', b: 'merge-ready' }, completeRecords()),
    artifacts: complete,
    mergeGate: 'auto-drain',
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    mergeRelease.kind === 'merge-release' && mergeRelease.gate === 'auto-drain',
    'expected D-merge dual readiness to route into typed merge release'
  );

  const divergence = reduceDispatch({
    phase: 'D-merge',
    status: statusFixture('merge.execute', { a: 'merge-ready' }, completeRecords()),
    artifacts: complete,
    mergeGate: 'operator-release',
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    divergence.kind === 'refusal' && divergence.message === 'merge.execute requires both slot verdicts merge-ready',
    'expected merge.execute divergence without both merge-ready verdicts'
  );
}

const LEGAL_STATUS_CASES: Readonly<Record<IssuePhase, readonly DriverRunStatusToken[]>> = {
  'P-draft': [
    'park.hold',
    'park.release',
    'operator.answers.wait',
    'planning.position.a',
    'planning.position.b',
    'planning.rebuttal.round1.a',
    'planning.rebuttal.round1.b',
    'planning.rebuttal.round2.classify',
    'planning.rebuttal.round2.a',
    'planning.rebuttal.round2.b',
    'planning.synthesize',
    'planning.approve'
  ],
  'P-synth': ['operator.answers.wait', 'planning.approve', 'implementation.position.a', 'implementation.position.b'],
  'I-draft': [
    'operator.answers.wait',
    'implementation.position.a',
    'implementation.position.b',
    'implementation.rebuttal.round1.a',
    'implementation.rebuttal.round1.b',
    'implementation.rebuttal.round2.classify',
    'implementation.rebuttal.round2.a',
    'implementation.rebuttal.round2.b',
    'implementation.synthesize',
    'implementation.approve',
    'fidelity.audit'
  ],
  'I-synth': [
    'operator.answers.wait',
    'planning.synthesize',
    'implementation.position.a',
    'implementation.position.b',
    'implementation.rebuttal.round1.a',
    'implementation.rebuttal.round1.b',
    'implementation.rebuttal.round2.classify',
    'implementation.rebuttal.round2.a',
    'implementation.rebuttal.round2.b',
    'implementation.synthesize',
    'implementation.approve',
    'fidelity.audit',
    'fidelity.repair',
    'fidelity.operator-direction',
    'implementation.execute'
  ],
  'I-ready': [
    'operator.answers.wait',
    'implementation.synthesize',
    'fidelity.audit',
    'implementation.execute',
    'check.review',
    'block.resolve'
  ],
  'C-ready': [
    'operator.answers.wait',
    'implementation.synthesize',
    'fidelity.audit',
    'check.review',
    'repair.execute',
    'block.resolve',
    'merge.approve',
    'merge.execute'
  ],
  'C-fix': [
    'operator.answers.wait',
    'implementation.synthesize',
    'fidelity.audit',
    'check.review',
    'repair.execute',
    'block.resolve',
    'merge.approve',
    'merge.execute'
  ],
  'D-merge': ['operator.answers.wait', 'merge.execute', 'merge.shared-logic-hold']
};

function runLegalStatusCases(): void {
  const complete = parseArtifactState(
    completeArtifactSources(),
    statusFixture('check.review', { a: 'merge-ready', b: 'merge-ready' }, completeRecords())
  );
  for (const phase of ISSUE_PHASES) {
    for (const token of LEGAL_STATUS_CASES[phase]) {
      reduceDispatch({
        phase,
        status: statusFixture(token, undefined, completeRecords()),
        artifacts: complete,
        implementationSynthGate: 'operator',
        implementationRebuttalGate: 'always',
        rebuttalRounds: 'auto'
      });
    }
  }
}

export function runCompletionReducerSelfTests(): void {
  runCompletionDecisionSelfTests();
  runMergeCompletionSelfTests();
  runLegalStatusCases();
}
