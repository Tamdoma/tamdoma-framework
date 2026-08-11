#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { RUN_STATUS_PROTOCOL_V2, RUN_STATUS_PROTOCOL_V5 } from '../lifecycle-model';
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

// W8: the unified lane's durable sequence. Two positions join into one rebuttal round, the rebuttals
// join into the escalation gate, and the gate's verdict decides which lane synthesizes.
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
    'unified.rebuttal.a'
  );
  assert(joinedPositions.next_step === 'unified.rebuttal.a', 'expected joined unified positions to open the rebuttal');
  recordSuccessor(fixture.root, 'unified-happy', 'unified.rebuttal.a', 'complete', 'unified.rebuttal.b');
  const joinedRebuttals = recordSuccessor(
    fixture.root,
    'unified-happy',
    'unified.rebuttal.b',
    'complete',
    'unified.escalation.classify'
  );
  assert(
    joinedRebuttals.next_step === 'unified.escalation.classify',
    'expected joined unified rebuttals to open the escalation gate'
  );
  assertThrows(
    () =>
      writeRunStatusRecord({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'unified-happy' },
        recordKey: 'unified.escalation.classify',
        recordValue: 'not-required',
        nextStep: 'implementation.execute'
      }),
    'Illegal run-status record successor'
  );
  const converged = recordSuccessor(
    fixture.root,
    'unified-happy',
    'unified.escalation.classify',
    'not-required',
    'unified.synthesize'
  );
  assert(converged.next_step === 'unified.synthesize', 'expected a no-fork gate to open the combined synthesis');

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

// W8: escalation hands the debate to the split lane at the point it has already reached. The fixture
// config runs `rebuttal_rounds: auto`, so the escalated issue resumes at the planning round-2
// classification exactly as a split issue whose round one has joined would.
function runUnifiedEscalationSelfTests(fixture: FixtureRepo): void {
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
    'planning.rebuttal.round1.a'
  );
  assert(
    joined.next_step === 'planning.rebuttal.round1.a' && joined.protocol === RUN_STATUS_PROTOCOL_V2,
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
  runUnifiedEscalationSelfTests(fixture);
  runInFlightSplitIssueSelfTests(fixture);
  runPhaseDepthConfigSelfTests(fixture);
  runRecordedPhaseDepthSelfTests();
}
