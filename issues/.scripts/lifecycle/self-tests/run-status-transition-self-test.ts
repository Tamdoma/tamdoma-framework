#!/usr/bin/env bun

import * as path from 'path';
import type { MergeCandidateEvidence } from '../lifecycle-model';
import { seriesStateToYamlMap, writeYaml } from '../config-state-codec';
import { createIssueState, writeIssuePhase } from '../repository-discovery';
import { createVersionedRunStatus } from '../run-status-store';
import { asPresentRunStatusRead } from '../merge-status-reconciliation';
import { ABSENT_RUN_STATUS_TOKEN, writeRunStatusRecord } from '../run-status-transitions';
import type { FixtureRepo } from '../self-test-support';
import {
  assertRunStatusRecordSuccessorError,
  assertThrows,
  fixtureConfigYaml,
  writeFixtureFile
} from '../self-test-support';
import { assertVersionedStatus, createSeriesFixture, writeRunStatusFixture } from '../run-status-self-test-support';

export function writeDMergeSeriesFixture(
  ...[root, series, leaf, created, candidate]: [string, string, string, string, MergeCandidateEvidence?]
): void {
  createSeriesFixture({ root, series, leaf, created });
  writeYaml(
    path.join(root, 'issues', 'open', series, 'state.yaml'),
    seriesStateToYamlMap({
      series,
      created,
      leaves: {
        [leaf]: { phase: 'D-merge', created, ...(candidate === undefined ? {} : { merge_candidate: candidate }) }
      }
    })
  );
  writeRunStatusFixture(
    root,
    `issues/open/${series}/01-${leaf}/01p-${leaf}/run-status.yaml`,
    createVersionedRunStatus('merge.execute', {}, { a: 'merge-ready', b: 'merge-ready' })
  );
}

export function runRunStatusOmittedRebuttalRoundSelfTests(fixture: FixtureRepo): void {
  writeFixtureFile(fixture.root, 'issues/config.yaml', fixtureConfigYaml.replace('  rebuttal_rounds: auto\n', ''));

  createIssueState(fixture.root, 'rounds-omitted-planning', fixture.created);
  writeRunStatusFixture(
    fixture.root,
    'issues/open/rounds-omitted-planning/run-status.yaml',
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
  const omittedPlanning = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'rounds-omitted-planning' },
      recordKey: 'planning.rebuttal.round1.b',
      recordValue: 'complete',
      nextStep: 'planning.synthesize'
    })
  );
  assertVersionedStatus(omittedPlanning.status, 'planning.synthesize', {
    'planning.position.a': 'complete',
    'planning.position.b': 'complete',
    'planning.rebuttal.round1.a': 'complete',
    'planning.rebuttal.round1.b': 'complete'
  });

  writeFixtureFile(fixture.root, 'issues/config.yaml', fixtureConfigYaml);
}

export function runRunStatusRecordSuccessorErrorSelfTests(fixture: FixtureRepo): void {
  runParallelSuccessorErrorSelfTest(fixture);
  runClassificationSuccessorErrorSelfTest(fixture);
  runSerialSuccessorErrorSelfTest(fixture);
}

function runParallelSuccessorErrorSelfTest(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'parallel-successor-error', fixture.created);
  assertRunStatusRecordSuccessorError(
    () =>
      writeRunStatusRecord({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'parallel-successor-error' },
        recordKey: 'planning.position.a',
        recordValue: 'complete',
        nextStep: 'planning.synthesize'
      }),
    {
      target: 'issues/open/parallel-successor-error/run-status.yaml',
      phase: 'P-draft',
      current_token: ABSENT_RUN_STATUS_TOKEN,
      record_key: 'planning.position.a',
      record_value: 'complete',
      requested_next_step: 'planning.synthesize',
      slot: 'a',
      allowed_next_steps: ['planning.position.a', 'planning.position.b', 'planning.rebuttal.round1.a']
    }
  );
}

function runClassificationSuccessorErrorSelfTest(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'classification-successor-error', fixture.created);
  writeRunStatusFixture(
    fixture.root,
    'issues/open/classification-successor-error/run-status.yaml',
    createVersionedRunStatus(
      'planning.rebuttal.round2.classify',
      {
        'planning.position.a': 'complete',
        'planning.position.b': 'complete',
        'planning.rebuttal.round1.a': 'complete',
        'planning.rebuttal.round1.b': 'complete'
      },
      undefined
    )
  );
  assertRunStatusRecordSuccessorError(
    () =>
      writeRunStatusRecord({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'classification-successor-error' },
        recordKey: 'planning.rebuttal.round2.classify',
        recordValue: 'required',
        nextStep: 'planning.synthesize'
      }),
    {
      target: 'issues/open/classification-successor-error/run-status.yaml',
      phase: 'P-draft',
      current_token: 'planning.rebuttal.round2.classify',
      record_key: 'planning.rebuttal.round2.classify',
      record_value: 'required',
      requested_next_step: 'planning.synthesize',
      canonical_next_step: 'planning.rebuttal.round2.a'
    }
  );
}

function runSerialSuccessorErrorSelfTest(fixture: FixtureRepo): void {
  writeRunStatusFixture(
    fixture.root,
    'issues/open/sample/run-status.yaml',
    createVersionedRunStatus('implementation.execute', {}, undefined)
  );
  assertRunStatusRecordSuccessorError(
    () =>
      writeRunStatusRecord({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'sample' },
        recordKey: 'implementation.execute',
        recordValue: 'complete',
        nextStep: 'implementation.execute'
      }),
    {
      target: 'issues/open/sample/run-status.yaml',
      phase: 'I-ready',
      current_token: 'implementation.execute',
      record_key: 'implementation.execute',
      record_value: 'complete',
      requested_next_step: 'implementation.execute',
      allowed_next_steps: ['check.review']
    }
  );
}

export function runRunStatusRefreshRetrySelfTests(planningFixture: FixtureRepo): void {
  runPlanningRefreshRetrySelfTests(planningFixture);
  runImplementationRefreshRetrySelfTests(planningFixture);
  runSerialRefreshRetrySelfTests(planningFixture);
}

function runPlanningRefreshRetrySelfTests(planningFixture: FixtureRepo): void {
  createIssueState(planningFixture.root, 'planning-refresh', planningFixture.created);
  writeRunStatusFixture(
    planningFixture.root,
    'issues/open/planning-refresh/run-status.yaml',
    createVersionedRunStatus(
      'planning.position.a',
      {
        'planning.position.a': 'complete',
        'planning.position.b': 'complete',
        'planning.rebuttal.round1.a': 'complete',
        'planning.synthesize': 'complete',
        'implementation.position.a': 'complete',
        'fidelity.audit': 'faithful',
        'implementation.execute': 'complete'
      },
      { a: 'merge-ready' }
    )
  );
  const planningRefresh = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: planningFixture.root,
      locator: { target: 'issue', slug: 'planning-refresh' },
      recordKey: 'planning.position.a',
      recordValue: 'complete',
      nextStep: 'planning.rebuttal.round1.a'
    })
  );
  assertVersionedStatus(
    planningRefresh.status,
    'planning.rebuttal.round1.a',
    {
      'planning.position.a': 'complete',
      'planning.position.b': 'complete'
    },
    { a: 'merge-ready' }
  );
  writeRunStatusFixture(
    planningFixture.root,
    'issues/open/planning-refresh/run-status.yaml',
    createVersionedRunStatus('planning.position.b', { 'planning.position.a': 'complete' }, undefined)
  );
  const planningRetry = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: planningFixture.root,
      locator: { target: 'issue', slug: 'planning-refresh' },
      recordKey: 'planning.position.a',
      recordValue: 'complete',
      nextStep: 'planning.position.b'
    })
  );
  assertVersionedStatus(planningRetry.status, 'planning.position.b', { 'planning.position.a': 'complete' });
  writeRunStatusFixture(
    planningFixture.root,
    'issues/open/planning-refresh/run-status.yaml',
    createVersionedRunStatus('planning.rebuttal.round1.a', { 'planning.position.a': 'complete' }, undefined)
  );
  assertThrows(
    () =>
      writeRunStatusRecord({
        execRoot: planningFixture.root,
        locator: { target: 'issue', slug: 'planning-refresh' },
        recordKey: 'planning.position.b',
        recordValue: 'complete',
        nextStep: 'planning.rebuttal.round1.a'
      }),
    'Illegal run-status record write'
  );
}

function runImplementationRefreshRetrySelfTests(implementationFixture: FixtureRepo): void {
  createIssueState(implementationFixture.root, 'implementation-refresh', implementationFixture.created);
  writeIssuePhase(implementationFixture.root, 'implementation-refresh', 'P-synth');
  writeIssuePhase(implementationFixture.root, 'implementation-refresh', 'I-draft');
  writeRunStatusFixture(
    implementationFixture.root,
    'issues/open/implementation-refresh/run-status.yaml',
    createVersionedRunStatus(
      'implementation.position.a',
      {
        'implementation.position.a': 'complete',
        'implementation.position.b': 'complete',
        'implementation.rebuttal.round1.a': 'complete',
        'implementation.synthesize': 'complete',
        'implementation.execute': 'complete'
      },
      { a: 'not-yet-merge-ready' }
    )
  );
  const implementationRefresh = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: implementationFixture.root,
      locator: { target: 'issue', slug: 'implementation-refresh' },
      recordKey: 'implementation.position.a',
      recordValue: 'complete',
      nextStep: 'implementation.rebuttal.round1.a'
    })
  );
  assertVersionedStatus(
    implementationRefresh.status,
    'implementation.rebuttal.round1.a',
    {
      'implementation.position.a': 'complete',
      'implementation.position.b': 'complete'
    },
    { a: 'not-yet-merge-ready' }
  );
  writeRunStatusFixture(
    implementationFixture.root,
    'issues/open/implementation-refresh/run-status.yaml',
    createVersionedRunStatus('implementation.position.b', { 'implementation.position.a': 'complete' }, undefined)
  );
  const implementationRetry = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: implementationFixture.root,
      locator: { target: 'issue', slug: 'implementation-refresh' },
      recordKey: 'implementation.position.a',
      recordValue: 'complete',
      nextStep: 'implementation.position.b'
    })
  );
  assertVersionedStatus(implementationRetry.status, 'implementation.position.b', {
    'implementation.position.a': 'complete'
  });
  writeRunStatusFixture(
    implementationFixture.root,
    'issues/open/implementation-refresh/run-status.yaml',
    createVersionedRunStatus('implementation.rebuttal.round1.a', { 'implementation.position.a': 'complete' }, undefined)
  );
  assertThrows(
    () =>
      writeRunStatusRecord({
        execRoot: implementationFixture.root,
        locator: { target: 'issue', slug: 'implementation-refresh' },
        recordKey: 'implementation.position.b',
        recordValue: 'complete',
        nextStep: 'implementation.rebuttal.round1.a'
      }),
    'Illegal run-status record write'
  );
}

function runSerialRefreshRetrySelfTests(serialFixture: FixtureRepo): void {
  writeRunStatusFixture(
    serialFixture.root,
    'issues/open/sample/run-status.yaml',
    createVersionedRunStatus('implementation.execute', { 'implementation.execute': 'complete' }, undefined)
  );
  const serialActive = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: serialFixture.root,
      locator: { target: 'issue', slug: 'sample' },
      recordKey: 'implementation.execute',
      recordValue: 'complete',
      nextStep: 'check.review'
    })
  );
  assertVersionedStatus(serialActive.status, 'check.review', { 'implementation.execute': 'complete' });
  const serialRetry = asPresentRunStatusRead(
    writeRunStatusRecord({
      execRoot: serialFixture.root,
      locator: { target: 'issue', slug: 'sample' },
      recordKey: 'implementation.execute',
      recordValue: 'complete',
      nextStep: 'check.review'
    })
  );
  assertVersionedStatus(serialRetry.status, 'check.review', { 'implementation.execute': 'complete' });
  assertThrows(
    () =>
      writeRunStatusRecord({
        execRoot: serialFixture.root,
        locator: { target: 'issue', slug: 'sample' },
        recordKey: 'implementation.execute',
        recordValue: 'incomplete',
        nextStep: 'implementation.execute'
      }),
    'Illegal run-status record write'
  );
}
