#!/usr/bin/env bun

import { actionChainAfter, parseArtifactState } from '../../reducer-model';
import { reduceDispatch } from '../../reducer-policy';
import { baseArtifactSources, statusFixture } from '../../self-test-fixtures';
import { assert } from '../../test-harness';
// The chain list is closed: an unforked classification hands its synthesis a warm pane, and a
// position re-dispatched onto its own pane is a resumed interview. Everything else stays unmarked.
export function assertWarmChainMarks(pending: ReturnType<typeof parseArtifactState>): void {
  const positions = reduceDispatch({
    phase: 'P-draft',
    status: statusFixture('planning.position.a'),
    artifacts: pending,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });
  assert(
    positions.kind === 'dispatch' &&
      positions.actions.every((action) => actionChainAfter(action) === 'planning_position'),
    'expected both planning positions to chain off a resumed interview'
  );

  const joinedRecords = {
    'planning.position.a': 'complete',
    'planning.position.b': 'complete',
    'planning.rebuttal.round1.a': 'complete',
    'planning.rebuttal.round1.b': 'complete'
  } as const;
  const unforkedStatus = statusFixture('planning.synthesize', undefined, {
    ...joinedRecords,
    'planning.rebuttal.round2.classify': 'not-required'
  });
  const unforked = reduceDispatch({
    phase: 'P-draft',
    status: unforkedStatus,
    artifacts: parseArtifactState(baseArtifactSources(), unforkedStatus),
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });
  assert(
    unforked.kind === 'dispatch' &&
      unforked.actions.length === 1 &&
      actionChainAfter(unforked.actions[0]) === 'planning_rebuttal_round2_classify',
    'expected a no-fork classification to chain into synthesis'
  );

  const forkedStatus = statusFixture('planning.synthesize', undefined, {
    ...joinedRecords,
    'planning.rebuttal.round2.classify': 'required',
    'planning.rebuttal.round2.a': 'complete',
    'planning.rebuttal.round2.b': 'complete'
  });
  const forked = reduceDispatch({
    phase: 'P-draft',
    status: forkedStatus,
    artifacts: parseArtifactState(baseArtifactSources(), forkedStatus),
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });
  assert(
    forked.kind === 'dispatch' && forked.actions.length === 1 && actionChainAfter(forked.actions[0]) === undefined,
    'expected a forked classification to leave its synthesis unchained'
  );

  const configuredTwoRounds = reduceDispatch({
    phase: 'P-draft',
    status: forkedStatus,
    artifacts: parseArtifactState(baseArtifactSources(), forkedStatus),
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 2
  });
  assert(
    configuredTwoRounds.kind === 'dispatch' && actionChainAfter(configuredTwoRounds.actions[0]) === undefined,
    'expected a configured two-round run to leave its synthesis unchained whatever the verdict'
  );
}
