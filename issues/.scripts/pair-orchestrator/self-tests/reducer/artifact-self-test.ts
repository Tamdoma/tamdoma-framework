#!/usr/bin/env bun

import { parseArtifactState, positionsComplete } from '../../reducer-model';
import { reduceDispatch } from '../../reducer-policy';
import {
  baseArtifactSources,
  completeArtifactSources,
  completeRecords,
  paraphraseArtifactSources,
  statusFixture
} from '../../self-test-fixtures';
import { assert } from '../../test-harness';
function assertPendingArtifactState(): void {
  const pending = parseArtifactState(baseArtifactSources(), statusFixture('planning.position.a'));

  assert(!pending.planning.positions.a, 'expected planning records to remain pending when absent');

  assert(!pending.planning.rebuttalRound1.b, 'expected planning rebuttal record absence to remain pending');

  assert(!pending.planning.synthesized, 'expected planning synthesis record absence to remain pending');

  assert(
    [
      !pending.implementation.positions.a,
      !pending.implementation.rebuttalRound2.b,
      !pending.implementation.synthesized
    ].every(Boolean),
    'expected implementation record absence to remain pending'
  );

  assert(
    [
      pending.fidelity.verdict === 'absent',
      pending.fidelity.fresh,
      !pending.reviews.a,
      !pending.implementation.executed
    ].every(Boolean),
    'expected audit/review/execution records pending'
  );
}

function assertCompletedArtifactState(): void {
  const sources = completeArtifactSources();

  const complete = parseArtifactState(
    sources,
    statusFixture('check.review', { a: 'merge-ready', b: 'merge-ready' }, completeRecords())
  );

  assert(
    positionsComplete(complete.planning.positions) && positionsComplete(complete.planning.rebuttalRound1),
    'expected planning completion records'
  );

  assert(
    [
      complete.planning.classificationRecorded,
      complete.planning.requiresRoundTwo,
      positionsComplete(complete.planning.rebuttalRound2)
    ].every(Boolean),
    'expected planning round two'
  );

  assert(
    [complete.implementation.synthesized, complete.implementation.executed, complete.implementation.repaired].every(
      Boolean
    ),
    'expected implementation completion states'
  );

  assert(
    [complete.fidelity.verdict === 'faithful', complete.fidelity.fresh, complete.reviews.a, complete.reviews.b].every(
      Boolean
    ),
    'expected faithful reviews'
  );

  const paraphrase = parseArtifactState(
    paraphraseArtifactSources(),
    statusFixture('check.review', { a: 'merge-ready', b: 'merge-ready' }, completeRecords())
  );

  assert(
    [
      paraphrase.planning.synthesized === complete.planning.synthesized,
      paraphrase.implementation.synthesized === complete.implementation.synthesized
    ].every(Boolean),
    'expected paraphrased artifacts to preserve reducer semantics'
  );

  assert(
    paraphrase.fingerprints.planningA !== complete.fingerprints.planningA,
    'expected paraphrased artifacts to keep independent fingerprints'
  );

  const paraphraseDecision = reduceDispatch({
    phase: 'C-ready',
    status: statusFixture('check.review', undefined, completeRecords()),
    artifacts: paraphrase,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  const canonicalDecision = reduceDispatch({
    phase: 'C-ready',
    status: statusFixture('check.review', undefined, completeRecords()),
    artifacts: complete,
    implementationSynthGate: 'operator',
    implementationRebuttalGate: 'always',
    rebuttalRounds: 'auto'
  });

  assert(
    JSON.stringify(paraphraseDecision) === JSON.stringify(canonicalDecision),
    'expected prose paraphrases to be behavior-free once records exist'
  );
}

export function runArtifactReducerSelfTests(): void {
  assertPendingArtifactState();
  assertCompletedArtifactState();
}
