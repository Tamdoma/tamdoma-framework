#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { RUN_STATUS_PROTOCOL_V2, RUN_STATUS_PROTOCOL_V5, RUN_STATUS_PROTOCOL_V6 } from '../lifecycle-model';
import type { RunStatusRecordValue, RunStatusRecords, VersionedRunStatus } from '../run-status-model';
import type { WorkflowRunStatusRecordKey } from '../run-status-model';
import type { RunStatusToken } from '../lifecycle-model';
import { parseIssueState, parseIssuesConfig } from '../config-state-codec';
import { asPresentRunStatusRead } from '../merge-status-reconciliation';
import { assert, createIssueState, writeIssuePhase } from '../repository-discovery';
import { createVersionedRunStatus } from '../run-status-store';
import {
  openingRunStatusToken,
  recordedIssuePhaseDepth,
  resolveIssuePhaseDepth,
  writeRunStatusRecord
} from '../run-status-transitions';
import type { FixtureRepo } from '../self-test-support';
import { assertThrows, fixtureConfigYaml, writeFixtureFile } from '../self-test-support';
import { writeRunStatusFixture } from '../run-status-self-test-support';

const UNIFIED_DEBATE: RunStatusRecords = {
  'unified.position.a': 'complete',
  'unified.position.b': 'complete',
  'unified.rebuttal.a': 'complete',
  'unified.rebuttal.b': 'complete'
};

function recordSuccessor(
  ...[root, slug, recordKey, recordValue, nextStep]: [
    string,
    string,
    WorkflowRunStatusRecordKey,
    RunStatusRecordValue<WorkflowRunStatusRecordKey>,
    RunStatusToken
  ]
): VersionedRunStatus {
  return asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: root,
      locator: { target: 'issue', slug },
      recordKey,
      recordValue,
      nextStep
    })
  ).status;
}

// W8, as W2 rewrote it: two positions join into the alignment matcher, the matcher's verdict decides
// whether the rebuttal round runs at all, and the rebuttals join straight into the synthesis.
function runUnifiedSequenceSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'unified-happy', fixture.created);
  writeRunStatusFixture(
    fixture.root,
    'issues/open/unified-happy/run-status.yaml',
    createVersionedRunStatus('unified.position.a', {}, undefined)
  );
  const firstPosition = recordSuccessor(
    fixture.root,
    'unified-happy',
    'unified.position.a',
    'complete',
    'unified.position.b'
  );
  assert(
    firstPosition.next_step === 'unified.position.b' && firstPosition.protocol === RUN_STATUS_PROTOCOL_V5,
    'expected the first unified position to hold the stage open and raise the status to v5'
  );
  const joinedPositions = recordSuccessor(
    fixture.root,
    'unified-happy',
    'unified.position.b',
    'complete',
    'unified.align'
  );
  assert(joinedPositions.next_step === 'unified.align', 'expected joined unified positions to open the matcher');
  assertThrows(
    () =>
      writeRunStatusRecord({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'unified-happy' },
        recordKey: 'unified.align',
        recordValue: 'contested',
        nextStep: 'unified.synthesize'
      }),
    'Illegal run-status record successor'
  );
  const contested = recordSuccessor(fixture.root, 'unified-happy', 'unified.align', 'contested', 'unified.rebuttal.a');
  assert(
    contested.next_step === 'unified.rebuttal.a' && contested.protocol === RUN_STATUS_PROTOCOL_V6,
    'expected a contested alignment to open the scoped round and raise the status to v6'
  );
  recordSuccessor(fixture.root, 'unified-happy', 'unified.rebuttal.a', 'complete', 'unified.rebuttal.b');
  const joinedRebuttals = recordSuccessor(
    fixture.root,
    'unified-happy',
    'unified.rebuttal.b',
    'complete',
    'unified.synthesize'
  );
  assert(
    joinedRebuttals.next_step === 'unified.synthesize',
    'expected joined unified rebuttals to open the combined synthesis'
  );

  // The synthesis pass carries the issue to the phase a split issue reaches after its own
  // implementation synthesis, then records. `implementation_synth: auto` in the fixture config
  // routes it straight to execution with no plan-to-plan join and no fidelity audit.
  writeIssuePhase(fixture.root, 'unified-happy', 'P-synth');
  writeIssuePhase(fixture.root, 'unified-happy', 'I-synth');
  const synthesized = recordSuccessor(
    fixture.root,
    'unified-happy',
    'unified.synthesize',
    'complete',
    'implementation.execute'
  );
  assert(
    synthesized.next_step === 'implementation.execute' && synthesized.records['fidelity.audit'] === undefined,
    'expected the unified synthesis to reach execution with no fidelity audit'
  );
}

// W2: an agreeing alignment skips both rebuttal passes outright — the one positive record that buys
// the skip, and the whole of this workstream's saving.
function runUnifiedAgreementSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'unified-agreed', fixture.created);
  writeRunStatusFixture(
    fixture.root,
    'issues/open/unified-agreed/run-status.yaml',
    createVersionedRunStatus(
      'unified.align',
      { 'unified.position.a': 'complete', 'unified.position.b': 'complete' },
      undefined
    )
  );
  const agreed = recordSuccessor(fixture.root, 'unified-agreed', 'unified.align', 'agree', 'unified.synthesize');
  assert(
    agreed.next_step === 'unified.synthesize' && agreed.records['unified.rebuttal.a'] === undefined,
    'expected an agreeing alignment to reach synthesis with no rebuttal record'
  );
}

// W2/W8: escalation is the matcher's `split` verdict, and it hands the debate to the split lane at
// the point it has actually reached — positions written, no rebuttal round run. The retired
// classification gate keeps its own successors for statuses that already recorded it.
function runUnifiedEscalationSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'unified-split', fixture.created);
  writeRunStatusFixture(
    fixture.root,
    'issues/open/unified-split/run-status.yaml',
    createVersionedRunStatus(
      'unified.align',
      { 'unified.position.a': 'complete', 'unified.position.b': 'complete' },
      undefined
    )
  );
  const split = recordSuccessor(fixture.root, 'unified-split', 'unified.align', 'split', 'planning.rebuttal.round1.a');
  assert(
    split.next_step === 'planning.rebuttal.round1.a' && recordedIssuePhaseDepth(split.records) === 'split',
    'expected a split verdict to resume the planning lane at its unrun round and read as split-lane work'
  );

  createIssueState(fixture.root, 'unified-forked', fixture.created);
  writeRunStatusFixture(
    fixture.root,
    'issues/open/unified-forked/run-status.yaml',
    createVersionedRunStatus('unified.escalation.classify', UNIFIED_DEBATE, undefined)
  );
  const escalated = recordSuccessor(
    fixture.root,
    'unified-forked',
    'unified.escalation.classify',
    'required',
    'planning.rebuttal.round2.classify'
  );
  assert(
    escalated.next_step === 'planning.rebuttal.round2.classify',
    'expected an escalated debate to resume the split lane at the configured planning round'
  );

  writeFixtureFile(
    fixture.root,
    'issues/config.yaml',
    fixtureConfigYaml.replace('  rebuttal_rounds: auto\n', '  rebuttal_rounds: 1\n')
  );
  createIssueState(fixture.root, 'unified-forked-single', fixture.created);
  writeRunStatusFixture(
    fixture.root,
    'issues/open/unified-forked-single/run-status.yaml',
    createVersionedRunStatus('unified.escalation.classify', UNIFIED_DEBATE, undefined)
  );
  const singleRound = recordSuccessor(
    fixture.root,
    'unified-forked-single',
    'unified.escalation.classify',
    'required',
    'planning.synthesize'
  );
  assert(
    singleRound.next_step === 'planning.synthesize',
    'expected a one-round repository to escalate straight to the planning synthesis'
  );
  writeFixtureFile(fixture.root, 'issues/config.yaml', fixtureConfigYaml);
}

// W8 migration: an in-flight split issue is untouched. It writes no unified key, so it never leaves
// the protocol version it was already on and its successors are the ones it always had.
function runInFlightSplitIssueSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'unified-in-flight', fixture.created);
  writeRunStatusFixture(
    fixture.root,
    'issues/open/unified-in-flight/run-status.yaml',
    createVersionedRunStatus('planning.position.b', { 'planning.position.a': 'complete' }, undefined)
  );
  const joined = recordSuccessor(
    fixture.root,
    'unified-in-flight',
    'planning.position.b',
    'complete',
    'planning.align'
  );
  assert(
    joined.next_step === 'planning.align' && joined.protocol === RUN_STATUS_PROTOCOL_V2,
    'expected an in-flight split issue to keep its own successors and its own protocol version'
  );
}

// W8 config: the repository default and the per-issue posture an operator fixes at create or import.
function runPhaseDepthConfigSelfTests(fixture: FixtureRepo): void {
  assert(
    parseIssuesConfig(fixtureConfigYaml).orchestrator?.phases === undefined,
    'expected an unset orchestrator.phases to parse as absent'
  );
  assert(
    parseIssuesConfig(fixtureConfigYaml.replace('  rebuttal_rounds: auto\n', '  phases: unified\n')).orchestrator
      ?.phases === 'unified',
    'expected orchestrator.phases to parse its configured depth'
  );
  assertThrows(
    () => parseIssuesConfig(fixtureConfigYaml.replace('  rebuttal_rounds: auto\n', '  phases: deep\n')),
    'Expected config.yaml.orchestrator.phases to be one of auto, unified, split'
  );

  const autoConfig = parseIssuesConfig(fixtureConfigYaml);
  const splitConfig = parseIssuesConfig(fixtureConfigYaml.replace('  rebuttal_rounds: auto\n', '  phases: split\n'));
  assert(
    resolveIssuePhaseDepth(autoConfig, undefined) === 'unified' &&
      resolveIssuePhaseDepth(splitConfig, undefined) === 'split' &&
      resolveIssuePhaseDepth(splitConfig, 'unified') === 'unified' &&
      resolveIssuePhaseDepth(autoConfig, 'split') === 'split',
    'expected a per-issue posture to win over the configured default, and auto to open unified'
  );
  assert(
    openingRunStatusToken('unified') === 'unified.position.a' &&
      openingRunStatusToken('split') === 'planning.position.a',
    'expected each lane to name its own opening run-status token'
  );

  createIssueState(fixture.root, 'unified-posture', fixture.created);
  writeFixtureFile(
    fixture.root,
    'issues/open/unified-posture/state.yaml',
    `slug: unified-posture\nphase: P-draft\ncreated: '${fixture.created}'\nphases: split\n`
  );
  const state = parseIssueState(
    `slug: unified-posture\nphase: P-draft\ncreated: '${fixture.created}'\nphases: split\n`
  );
  assert(state.phases === 'split', 'expected a per-issue phase depth to parse');
  assertThrows(
    () => parseIssueState(`slug: unified-posture\nphase: P-draft\ncreated: '${fixture.created}'\nphases: auto\n`),
    'Expected state.yaml.phases to be one of unified, split'
  );
  writeIssuePhase(fixture.root, 'unified-posture', 'P-synth');
  assert(
    parseIssueState(fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'unified-posture', 'state.yaml'), 'utf8'))
      .phases === 'split',
    'expected a phase transition to carry the per-issue posture forward'
  );
}

// W8b: the lane a live target is on, read from its own records. Every consuming pass reads this
// through the packet's `runStatus.phaseDepth`, so no skill has to infer the lane from an artifact's
// shape or from an absent fidelity audit.
function runRecordedPhaseDepthSelfTests(): void {
  assert(recordedIssuePhaseDepth({}) === 'split', 'expected a target with no records to read as split');
  assert(
    recordedIssuePhaseDepth({ 'planning.position.a': 'complete' }) === 'split',
    'expected a split-lane debate to read as split'
  );
  assert(
    recordedIssuePhaseDepth(UNIFIED_DEBATE) === 'unified',
    'expected a unified debate to read as unified before its gate is recorded'
  );
  assert(
    recordedIssuePhaseDepth({ ...UNIFIED_DEBATE, 'unified.escalation.classify': 'not-required' }) === 'unified',
    'expected a converged unified debate to stay unified'
  );
  assert(
    recordedIssuePhaseDepth({ ...UNIFIED_DEBATE, 'unified.escalation.classify': 'required' }) === 'split',
    'expected an escalated debate to read as split, because it is split-lane work from the gate onwards'
  );
}

export function runUnifiedLaneSelfTests(fixture: FixtureRepo): void {
  runUnifiedSequenceSelfTests(fixture);
  runUnifiedAgreementSelfTests(fixture);
  runUnifiedEscalationSelfTests(fixture);
  runInFlightSplitIssueSelfTests(fixture);
  runPhaseDepthConfigSelfTests(fixture);
  runRecordedPhaseDepthSelfTests();
}
