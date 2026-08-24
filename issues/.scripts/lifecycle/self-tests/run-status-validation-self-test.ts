#!/usr/bin/env bun

import type {
  JsonYamlMap,
  RunStatusJudgeContext,
  RunStatusUnsupportedFutureRead,
  RunStatusVerdict
} from '../run-status-model';
import { formatYaml } from '../config-state-codec';
import { assert, createIssueState, writeIssuePhase } from '../repository-discovery';
import { createVersionedRunStatus, judgeRunStatus, readRunStatus } from '../run-status-store';
import { runStatusToYamlMap } from '../merge-status-reconciliation';
import { writeRunStatusNextStep, writeRunStatusRecord } from '../run-status-transitions';
import { writeRunStatusMergeVerdict } from '../run-status-blocks';
import type { FixtureRepo } from '../self-test-support';
import { assertThrows, assertThrowsContaining, writeFixtureFile } from '../self-test-support';
import {
  advanceIssueToReady,
  asNonCurrentRunStatusRead,
  frozenPredecessorReaderVerdict,
  writeRunStatusFixture
} from '../run-status-self-test-support';
import { runCliCore } from '../cli/cli-core';
import { runRunStatusProtocolVersionSelfTests } from './run-status-protocol-version-self-test';

interface VerdictFixture {
  label: string;
  raw: string;
  context: RunStatusJudgeContext;
  verdict: RunStatusVerdict['verdict'];
  remedy: RunStatusVerdict['remedy']['action'];
}

export function runRunStatusValidationSelfTests(fixture: FixtureRepo): void {
  const runStatusFilePath = runInitialRunStatusValidationSelfTests(fixture);
  runAdditionalJudgeVerdictSelfTests(runStatusFilePath);
  runMergeRecordValidationSelfTests(runStatusFilePath);
  runMalformedCurrentStatusSelfTests(fixture, runStatusFilePath);
  runStaleStatusSelfTests(fixture);
  runRecordedNextStepGuardSelfTests(fixture);
  runLegacyStatusFloorSelfTests(fixture);
  runUnsupportedStatusFloorSelfTests(fixture);
  runRunStatusProtocolVersionSelfTests();
}

function runInitialRunStatusValidationSelfTests(fixture: FixtureRepo): string {
  createIssueState(fixture.root, 'status-standalone', fixture.created);
  const standaloneStatus = writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'shorthand', slug: 'status-standalone' },
    nextStep: 'planning.position.a'
  });
  assertThrows(
    () =>
      writeRunStatusNextStep({
        execRoot: fixture.root,
        locator: { target: 'shorthand', slug: 'status-standalone' },
        nextStep: 'merge.execute'
      }),
    'Illegal run-status successor'
  );
  const statusContext: RunStatusJudgeContext = {
    phase: 'P-draft',
    stateFilePath: 'issues/open/status-standalone/state.yaml'
  };
  const verdictFixtures: VerdictFixture[] = [
    {
      label: 'current',
      raw: formatYaml(runStatusToYamlMap(createVersionedRunStatus('planning.position.a', {}, undefined))),
      context: statusContext,
      verdict: 'current',
      remedy: 'continue'
    },
    {
      label: 'main-vintage-scalar-v2',
      raw: 'protocol: completion-records/v2\nnext_step: planning.position.a\nrecords: {}\n',
      context: statusContext,
      verdict: 'current',
      remedy: 'continue'
    },
    {
      label: 'legacy-next-step-only',
      raw: 'next_step: planning.position.a\n',
      context: statusContext,
      verdict: 'legacy',
      remedy: 'status-migrate'
    },
    {
      label: 'legacy-merge-verdicts',
      raw: 'next_step: planning.position.a\nmerge_verdicts:\n  a: merge-ready\n',
      context: statusContext,
      verdict: 'legacy',
      remedy: 'status-migrate'
    },
    {
      label: 'protocol-without-records',
      raw: 'protocol: completion-records/v2\nnext_step: planning.position.a\n',
      context: statusContext,
      verdict: 'malformed',
      remedy: 'halt-and-escalate'
    },
    {
      label: 'known-v1-predecessor',
      raw: 'protocol: completion-records/v1\nnext_step: planning.position.a\nrecords:\n  planning.position.a: complete\nmerge_verdicts:\n  a: merge-ready\n',
      context: statusContext,
      verdict: 'legacy',
      remedy: 'status-migrate'
    }
  ];
  assertJudgeVerdicts(standaloneStatus.runStatusFilePath, verdictFixtures);
  return standaloneStatus.runStatusFilePath;
}

function runAdditionalJudgeVerdictSelfTests(runStatusFilePath: string): void {
  const statusContext: RunStatusJudgeContext = {
    phase: 'P-draft',
    stateFilePath: 'issues/open/status-standalone/state.yaml'
  };
  const verdictFixtures: VerdictFixture[] = [
    {
      label: 'unknown-v1-key',
      raw: 'protocol: completion-records/v1\nnext_step: planning.position.a\nrecords: {}\nextra: nope\n',
      context: statusContext,
      verdict: 'malformed',
      remedy: 'halt-and-escalate'
    },
    {
      label: 'invalid-v1-value',
      raw: 'protocol: completion-records/v1\nnext_step: planning.position.a\nrecords:\n  planning.position.a: done\n',
      context: statusContext,
      verdict: 'malformed',
      remedy: 'halt-and-escalate'
    },
    {
      label: 'future-only-body',
      raw: 'protocol: completion-records/v10\nfuture_only: yes\nnext_generation:\n  token: queued\n',
      context: statusContext,
      verdict: 'unsupported-future',
      remedy: 'restart-or-redeploy-stale-reader'
    },
    {
      label: 'unparseable-yaml',
      raw: 'protocol: [\n',
      context: statusContext,
      verdict: 'malformed',
      remedy: 'halt-and-escalate'
    },
    {
      label: 'recursive-yaml-alias',
      raw: 'protocol: completion-records/v10\nrecursive: &value [*value]\n',
      context: statusContext,
      verdict: 'malformed',
      remedy: 'halt-and-escalate'
    },
    {
      label: 'illegal-successor',
      raw: formatYaml(runStatusToYamlMap(createVersionedRunStatus('planning.position.a', {}, undefined))),
      context: { phase: 'P-synth', stateFilePath: 'issues/open/status-standalone/state.yaml' },
      verdict: 'malformed',
      remedy: 'halt-and-escalate'
    }
  ];
  assertJudgeVerdicts(runStatusFilePath, verdictFixtures);
}

function assertJudgeVerdicts(runStatusFilePath: string, verdictFixtures: VerdictFixture[]): void {
  for (const fixtureCase of verdictFixtures) {
    const verdict = judgeRunStatus(fixtureCase.raw, runStatusFilePath, fixtureCase.context);
    assert(
      verdict.verdict === fixtureCase.verdict,
      `expected ${fixtureCase.label} to classify as ${fixtureCase.verdict}, got ${verdict.verdict}`
    );
    assert(
      verdict.remedy.action === fixtureCase.remedy,
      `expected ${fixtureCase.label} to carry ${fixtureCase.remedy}`
    );
    assert(
      verdict.drivable === (fixtureCase.verdict === 'current'),
      `expected ${fixtureCase.label} drivability to match the current verdict`
    );
  }
}

function runMergeRecordValidationSelfTests(runStatusFilePath: string): void {
  const mergeContext: RunStatusJudgeContext = {
    phase: 'D-merge',
    stateFilePath: 'issues/open/status-standalone/state.yaml'
  };
  const landedRaw = formatYaml(
    runStatusToYamlMap(
      createVersionedRunStatus('merge.execute', { 'merge.landed': 'detected' }, { a: 'merge-ready', b: 'merge-ready' })
    )
  );
  const landedVerdict = judgeRunStatus(landedRaw, runStatusFilePath, mergeContext);
  assert(
    landedVerdict.verdict === 'current' &&
      landedVerdict.status.records['merge.landed'] === 'detected' &&
      landedVerdict.status.next_step === 'merge.execute',
    'expected v2 landed record to stay current and keep merge.execute'
  );
  assert(
    frozenPredecessorReaderVerdict(landedRaw, runStatusFilePath) === 'unsupported-future',
    'expected frozen v1 reader fixture to reject v2 before record interpretation'
  );
  const invalidLandedVerdict = judgeRunStatus(
    'protocol: completion-records/v2\nnext_step: merge.execute\nrecords:\n  merge.landed: done\nmerge_verdicts:\n  a: merge-ready\n  b: merge-ready\n',
    runStatusFilePath,
    mergeContext
  );
  assert(
    invalidLandedVerdict.verdict === 'malformed' &&
      invalidLandedVerdict.diagnostic.field === `${runStatusFilePath}.records.merge.landed`,
    'expected landed record values to be closed'
  );
}

function runMalformedCurrentStatusSelfTests(fixture: FixtureRepo, runStatusFilePath: string): void {
  writeFixtureFile(fixture.root, runStatusFilePath, 'protocol: completion-records/v2\nnext_step: 7\nrecords: {}\n');
  assert(
    asNonCurrentRunStatusRead(readRunStatus(fixture.root, 'status-standalone'), 'malformed').diagnostic.field ===
      `${runStatusFilePath}.next_step`,
    'expected invalid current next_step to become malformed'
  );
  writeFixtureFile(
    fixture.root,
    runStatusFilePath,
    'protocol: completion-records/v2\nnext_step: planning.position.a\n'
  );
  assert(
    asNonCurrentRunStatusRead(readRunStatus(fixture.root, 'status-standalone'), 'malformed').diagnostic.field ===
      `${runStatusFilePath}.records`,
    'expected missing records to become malformed'
  );
  writeFixtureFile(fixture.root, runStatusFilePath, 'next_step: planning.position.a\nrecords: {}\n');
  assert(
    asNonCurrentRunStatusRead(readRunStatus(fixture.root, 'status-standalone'), 'malformed').diagnostic.field ===
      `${runStatusFilePath}.protocol`,
    'expected protocol-less partial upgrade to become malformed'
  );
  writeFixtureFile(
    fixture.root,
    runStatusFilePath,
    'protocol: completion-records/v2\nnext_step: planning.position.a\nrecords:\n  planning.position.a: done\n'
  );
  assert(
    asNonCurrentRunStatusRead(readRunStatus(fixture.root, 'status-standalone'), 'malformed').diagnostic.field ===
      `${runStatusFilePath}.records.planning.position.a`,
    'expected invalid record value to become malformed'
  );
  writeFixtureFile(
    fixture.root,
    runStatusFilePath,
    'protocol: completion-records/v2\nnext_step: planning.position.a\nrecords:\n  planning.position.a: complete\nextra: nope\n'
  );
  assert(
    asNonCurrentRunStatusRead(readRunStatus(fixture.root, 'status-standalone'), 'malformed').diagnostic.field ===
      `${runStatusFilePath}.extra`,
    'expected unknown current key to become malformed'
  );
}

function runStaleStatusSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'stale-status', fixture.created);
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'shorthand', slug: 'stale-status' },
    nextStep: 'planning.position.a'
  });
  writeIssuePhase(fixture.root, 'stale-status', 'P-synth');
  const staleStatus = asNonCurrentRunStatusRead(readRunStatus(fixture.root, 'stale-status'), 'malformed');
  assert(
    staleStatus.diagnostic.message === 'Illegal run-status successor' &&
      staleStatus.diagnostic.stateFilePath === 'issues/open/stale-status/state.yaml',
    'expected stale status successor to become malformed with cross-file context'
  );
  assertThrows(
    () =>
      writeRunStatusNextStep({
        execRoot: fixture.root,
        locator: { target: 'shorthand', slug: 'stale-status' },
        nextStep: 'planning.approve'
      }),
    'Illegal run-status successor'
  );
}

function runRecordedNextStepGuardSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'recorded-guard', fixture.created);
  writeRunStatusFixture(
    fixture.root,
    'issues/open/recorded-guard/run-status.yaml',
    createVersionedRunStatus(
      'operator.answers.wait',
      {
        'planning.position.a': 'complete',
        'planning.position.b': 'complete',
        'planning.rebuttal.round1.a': 'complete'
      },
      undefined
    )
  );
  assertThrows(
    () =>
      writeRunStatusNextStep({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'recorded-guard' },
        nextStep: 'planning.position.a'
      }),
    'Run-status next-step already recorded'
  );
  const restored = writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'recorded-guard' },
    nextStep: 'planning.rebuttal.round1.b'
  });
  assert(
    restored.status.next_step === 'planning.rebuttal.round1.b' &&
      restored.status.records['planning.rebuttal.round1.a'] === 'complete',
    'expected an unrecorded next-step restore to stay writable with records preserved'
  );

  createIssueState(fixture.root, 'recorded-guard-retry', fixture.created);
  advanceIssueToReady(fixture.root, 'recorded-guard-retry');
  writeRunStatusFixture(
    fixture.root,
    'issues/open/recorded-guard-retry/run-status.yaml',
    createVersionedRunStatus('operator.answers.wait', { 'implementation.execute': 'incomplete' }, undefined)
  );
  const retryResume = writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'recorded-guard-retry' },
    nextStep: 'implementation.execute'
  });
  assert(
    retryResume.status.next_step === 'implementation.execute' &&
      retryResume.status.records['implementation.execute'] === 'incomplete',
    'expected an incomplete execution record to stay resumable at its own step'
  );
}

function runLegacyStatusFloorSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'legacy-floor', fixture.created);
  writeRunStatusFixture(fixture.root, 'issues/open/legacy-floor/run-status.yaml', { next_step: 'planning.position.a' });
  assertThrowsContaining(
    () =>
      writeRunStatusNextStep({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'legacy-floor' },
        nextStep: 'planning.position.b'
      }),
    ['current run status', 'status-migrate issue legacy-floor']
  );
  assertThrowsContaining(
    () =>
      writeRunStatusRecord({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'legacy-floor' },
        recordKey: 'planning.position.a',
        recordValue: 'complete',
        nextStep: 'planning.position.b'
      }),
    ['current run status', 'status-migrate issue legacy-floor']
  );
  advanceIssueToReady(fixture.root, 'legacy-floor');
  writeIssuePhase(fixture.root, 'legacy-floor', 'C-ready');
  assertThrowsContaining(
    () =>
      writeRunStatusMergeVerdict({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'legacy-floor' },
        slot: 'a',
        verdict: 'merge-ready'
      }),
    ['current run status', 'halt-and-escalate', 'Illegal run-status successor']
  );
}

function runUnsupportedStatusFloorSelfTests(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'unsupported-floor', fixture.created);
  const unsupportedContent: JsonYamlMap = {
    protocol: 'completion-records/v10',
    next_step: 'planning.position.a',
    'v10.experimental': {
      status: 'queued',
      attempts: 2
    }
  };
  writeFixtureFile(
    fixture.root,
    'issues/open/unsupported-floor/run-status.yaml',
    'protocol: completion-records/v10\nnext_step: planning.position.a\nv10.experimental:\n  status: queued\n  attempts: 2\n'
  );
  const unsupportedRead = asNonCurrentRunStatusRead(
    readRunStatus(fixture.root, 'unsupported-floor'),
    'unsupported-future'
  );
  assert(
    unsupportedRead.status.protocol === 'completion-records/v10' &&
      JSON.stringify(unsupportedRead.status.content) === JSON.stringify(unsupportedContent),
    'expected unsupported protocol read to preserve protocol-first content'
  );
  let unsupportedCliOutput = '';
  assert(
    runCliCore(['status-read', 'issue', 'unsupported-floor'], fixture.root, (message) => {
      unsupportedCliOutput = message;
    }) === 1,
    'expected unsupported status-read to return a non-zero exit'
  );
  assert(
    (JSON.parse(unsupportedCliOutput) as RunStatusUnsupportedFutureRead).status.protocol === 'completion-records/v10',
    'expected status-read CLI to emit unsupported protocol diagnostics as JSON'
  );
  assert(
    JSON.stringify((JSON.parse(unsupportedCliOutput) as RunStatusUnsupportedFutureRead).status.content) ===
      JSON.stringify(unsupportedContent),
    'expected status-read CLI to preserve unsupported protocol content as JSON'
  );
  assertThrowsContaining(
    () =>
      writeRunStatusNextStep({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'unsupported-floor' },
        nextStep: 'planning.position.b'
      }),
    ['current run status', 'restart-or-redeploy-stale-reader', '"observedProtocol":"completion-records/v10"']
  );
  assertThrowsContaining(
    () =>
      writeRunStatusRecord({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'unsupported-floor' },
        recordKey: 'planning.position.a',
        recordValue: 'complete',
        nextStep: 'planning.position.b'
      }),
    ['current run status', '"observedProtocol":"completion-records/v10"']
  );
  assertThrowsContaining(
    () =>
      writeRunStatusMergeVerdict({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'unsupported-floor' },
        slot: 'a',
        verdict: 'merge-ready'
      }),
    ['current run status', '"observedProtocol":"completion-records/v10"']
  );
}
