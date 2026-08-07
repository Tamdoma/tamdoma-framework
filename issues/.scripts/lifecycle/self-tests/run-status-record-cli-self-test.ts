#!/usr/bin/env bun

import type { PresentRunStatusRead } from '../run-status-model';
import { assert, createIssueState, writeIssuePhase } from '../repository-discovery';
import { createVersionedRunStatus } from '../run-status-store';
import { asPresentRunStatusRead } from '../merge-status-reconciliation';
import { writeRunStatusNextStep, writeRunStatusRecord } from '../run-status-transitions';
import type { FixtureRepo } from '../self-test-support';
import { assertThrows, fixtureConfigYaml, writeFixtureFile } from '../self-test-support';
import { assertVersionedStatus, writeRunStatusFixture } from '../run-status-self-test-support';
import {
  STATUS_RECORD_USAGE,
  runRunStatusOmittedRebuttalRoundSelfTests,
  runRunStatusRecordSuccessorErrorSelfTests
} from '../run-status-transition-self-tests';
import { runCliCore } from '../cli/cli-core';

export function runRunStatusRecordCliSelfTests(fixture: FixtureRepo): void {
  runStatusRecordTargetCliSelfTests(fixture);
  runStatusRecordRoutingSelfTests(fixture);
  runSingleRebuttalRoundSelfTest(fixture);
  runRunStatusOmittedRebuttalRoundSelfTests(fixture);
  runRunStatusRecordSuccessorErrorSelfTests(fixture);
}

function runStatusRecordTargetCliSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'record-shorthand', fixture.created);
  createIssueState(fixture.root, 'record-issue', fixture.created);
  let shorthandOutput = '';
  runCliCore(
    ['status-record', 'record-shorthand', 'planning.position.a', 'complete', 'planning.position.b'],
    fixture.root,
    (message) => {
      shorthandOutput = message;
    }
  );
  const shorthandStatus = JSON.parse(shorthandOutput) as PresentRunStatusRead;
  assert(
    shorthandStatus.runStatusFilePath === 'issues/open/record-shorthand/run-status.yaml',
    'expected shorthand status-record to resolve the standalone issue root'
  );
  assertVersionedStatus(shorthandStatus.status, 'planning.position.b', { 'planning.position.a': 'complete' });
  let issueOutput = '';
  runCliCore(
    ['status-record', 'issue', 'record-issue', 'planning.position.a', 'complete', 'planning.position.b'],
    fixture.root,
    (message) => {
      issueOutput = message;
    }
  );
  assert(
    (JSON.parse(issueOutput) as PresentRunStatusRead).runStatusFilePath === 'issues/open/record-issue/run-status.yaml',
    'expected issue-qualified status-record to resolve the standalone issue root'
  );
  let seriesOutput = '';
  runCliCore(
    ['status-record', 'series', 'series', 'folder', 'planning.position.a', 'complete', 'planning.position.b'],
    fixture.root,
    (message) => {
      seriesOutput = message;
    }
  );
  assert(
    (JSON.parse(seriesOutput) as PresentRunStatusRead).runStatusFilePath ===
      'issues/open/series/02-folder/02p-folder/run-status.yaml',
    'expected series-qualified status-record to resolve the series leaf root'
  );
  assertThrows(
    () => runCliCore(['status-record', 'record-shorthand', 'planning.position.a', 'complete'], fixture.root),
    STATUS_RECORD_USAGE
  );
  assertThrows(
    () => runCliCore(['status-record', 'record-shorthand', 'check.review', 'complete', 'check.review'], fixture.root),
    'Expected record-key to be one of'
  );
  assertThrows(
    () =>
      runCliCore(
        ['status-record', 'record-shorthand', 'planning.position.a', 'done', 'planning.position.b'],
        fixture.root
      ),
    'Expected record-value to be one of complete'
  );
  assertThrows(
    () => runCliCore(['status-write', 'record-shorthand', 'planning.rebuttal.round1.a'], fixture.root),
    'Run-status stage requires status-record'
  );
}

function runStatusRecordRoutingSelfTests(fixture: FixtureRepo): void {
  const statusOnlyPause = asPresentRunStatusRead(
    writeRunStatusNextStep({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'record-shorthand' },
      nextStep: 'operator.answers.wait'
    })
  );
  assertVersionedStatus(statusOnlyPause.status, 'operator.answers.wait', { 'planning.position.a': 'complete' });
  const resumedRecordStage = asPresentRunStatusRead(
    writeRunStatusNextStep({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'record-shorthand' },
      nextStep: 'planning.position.b'
    })
  );
  assertVersionedStatus(resumedRecordStage.status, 'planning.position.b', { 'planning.position.a': 'complete' });

  createIssueState(fixture.root, 'status-only-route', fixture.created);
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'status-only-route' },
    nextStep: 'planning.approve'
  });
  writeIssuePhase(fixture.root, 'status-only-route', 'P-synth');
  const statusOnlyRouted = asPresentRunStatusRead(
    writeRunStatusNextStep({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'status-only-route' },
      nextStep: 'implementation.position.a'
    })
  );
  assertVersionedStatus(statusOnlyRouted.status, 'implementation.position.a', {});
}

function runSingleRebuttalRoundSelfTest(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'rounds-one', fixture.created);
  writeFixtureFile(
    fixture.root,
    'issues/config.yaml',
    fixtureConfigYaml.replace('rebuttal_rounds: auto', 'rebuttal_rounds: 1')
  );
  writeRunStatusFixture(
    fixture.root,
    'issues/open/rounds-one/run-status.yaml',
    createVersionedRunStatus(
      'planning.rebuttal.round1.b',
      {
        'planning.position.a': 'complete',
        'planning.position.b': 'complete',
        'planning.rebuttal.round1.a': 'complete'
      },
      undefined
    )
  );
  const roundsOne = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'rounds-one' },
      recordKey: 'planning.rebuttal.round1.b',
      recordValue: 'complete',
      nextStep: 'planning.synthesize'
    })
  );
  assertVersionedStatus(roundsOne.status, 'planning.synthesize', {
    'planning.position.a': 'complete',
    'planning.position.b': 'complete',
    'planning.rebuttal.round1.a': 'complete',
    'planning.rebuttal.round1.b': 'complete'
  });
}
