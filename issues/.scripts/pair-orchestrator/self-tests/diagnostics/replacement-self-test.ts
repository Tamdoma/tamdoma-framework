#!/usr/bin/env bun

import { emitCommandFailureNarration } from '../../connector-contract';
import { runInvalidDiagnosticsReferenceSelfTests } from '../../diagnostics-degradation-self-test';
import { invariantBenchEntries } from '../../diagnostics-self-test-fixtures';
import { benchPairInvariant } from '../../failure-recovery';
import { deliveryFixtureEffects } from '../../pair-bind-self-test';
import { createOperationalState, initializeWorkerDiagnosticsState } from '../../reconciliation-scheduler';
import { baseArtifactSources, statusFixture, templateConfig } from '../../self-test-fixtures';
import { assert, assertRejects } from '../../test-harness';
import type { DiagnosticsSelfTestContext } from './narration-self-test';
import type { DiagnosticsRecordSelfTestContext } from './record-self-test';
async function runReplacementSequenceSelfTest(
  shared: DiagnosticsSelfTestContext,
  records: DiagnosticsRecordSelfTestContext
): Promise<void> {
  const { context, error, run } = shared;
  const { parsedRecord } = records;

  const replacementAppends: string[] = [];

  const replacementDiagnostics = await initializeWorkerDiagnosticsState(
    { run, available: true, firstWorker: false },
    {
      readText: (): Promise<string> =>
        Promise.resolve().then(() => `${JSON.stringify({ ...parsedRecord, reference: 'd1' })}\n`)
    }
  );

  const replacementState = createOperationalState(replacementDiagnostics);

  await emitCommandFailureNarration(
    replacementState,
    {
      appendText: (filePath, content): Promise<void> =>
        Promise.resolve().then(() => {
          replacementAppends.push(`${filePath}|${content}`);
        }),
      log: (): void => undefined,
      warn: (): void => undefined,
      now: (): string => '2026-07-30T00:00:01.000Z'
    },
    error,
    context
  );

  assert(
    replacementAppends.length === 1 && replacementAppends[0].startsWith(`${run.filePath}|{"reference":"d2"`),
    `expected replacement worker to continue the same run at d2, got ${replacementAppends.join('|')}`
  );
}

async function runMixedReplacementSelfTest(
  shared: DiagnosticsSelfTestContext,
  records: DiagnosticsRecordSelfTestContext
): Promise<void> {
  const { root, run } = shared;
  const { invariantContext, invariantError, invariantRecord, parsedRecord } = records;

  const mixedReplacementDiagnostics = await initializeWorkerDiagnosticsState(
    { run, available: true, firstWorker: false },
    {
      readText: (): Promise<string> =>
        Promise.resolve().then(
          () =>
            `${JSON.stringify({ ...invariantRecord, reference: 'd10' })}\n${JSON.stringify({ ...parsedRecord, reference: 'd4' })}\n`
        )
    }
  );

  const mixedReplacementAppends: string[] = [];

  const mixedReplacementState = createOperationalState(mixedReplacementDiagnostics);

  await benchPairInvariant({
    context: invariantContext,
    error: invariantError,
    execRoot: root,
    effects: {
      ...deliveryFixtureEffects(
        { phase: 'I-ready', status: statusFixture('implementation.execute'), artifacts: baseArtifactSources() },
        templateConfig()
      ),
      appendText: (filePath, content): Promise<void> =>
        Promise.resolve().then(() => {
          mixedReplacementAppends.push(`${filePath}|${content}`);
        }),
      log: (): void => undefined,
      warn: (): void => undefined,
      now: (): string => '2026-07-30T00:00:03.000Z'
    },
    operational: mixedReplacementState
  });

  assert(
    mixedReplacementAppends.length === 1 && mixedReplacementAppends[0].startsWith(`${run.filePath}|{"reference":"d11"`),
    `expected mixed replacement worker to continue at d11, got ${mixedReplacementAppends.join('|')}`
  );
}

async function runUnavailableInvariantDiagnosticsSelfTest(
  shared: DiagnosticsSelfTestContext,
  records: DiagnosticsRecordSelfTestContext
): Promise<void> {
  const { root, run } = shared;
  const { invariantContext, invariantError } = records;

  const unavailableInvariantState = createOperationalState({ kind: 'available', run, nextReferenceNumber: 1 });

  const unavailableInvariantEvents: string[] = [];

  await benchPairInvariant({
    context: invariantContext,
    error: invariantError,
    execRoot: root,
    effects: {
      ...deliveryFixtureEffects(
        { phase: 'I-ready', status: statusFixture('implementation.execute'), artifacts: baseArtifactSources() },
        templateConfig()
      ),
      appendText: (): Promise<void> =>
        Promise.resolve().then(() => {
          throw new Error('append unavailable');
        }),
      log: (message): void => {
        unavailableInvariantEvents.push(message);
      },
      warn: (message): void => {
        unavailableInvariantEvents.push(message);
      },
      now: (): string => '2026-07-30T00:00:04.000Z'
    },
    operational: unavailableInvariantState
  });

  assert(
    invariantBenchEntries(unavailableInvariantState).length === 1,
    'expected invariant append failure still to install one bench'
  );

  assert(
    unavailableInvariantEvents.some((entry) => entry.includes('diagnostics append failed')) &&
      unavailableInvariantEvents.some(
        (entry) => entry.includes('pair-invariant') && entry.includes('diag=unavailable')
      ),
    `expected invariant append failure to narrate unavailable diagnostics, got ${unavailableInvariantEvents.join('|')}`
  );
}

async function runUnavailableReplacementSelfTests(
  shared: DiagnosticsSelfTestContext,
  records: DiagnosticsRecordSelfTestContext
): Promise<void> {
  const { context, diagnosticsPath, error, fixture, run } = shared;
  const { parsedRecord } = records;

  let unavailableReads = 0;

  let unavailableAppends = 0;

  const unavailableDiagnostics = await initializeWorkerDiagnosticsState(
    { run, available: false, firstWorker: false },
    {
      readText: (): Promise<string> =>
        Promise.resolve().then(() => {
          unavailableReads += 1;
          throw new Error('must not read');
        })
    }
  );

  const unavailableState = createOperationalState(unavailableDiagnostics);

  const unavailableEvents: string[] = [];

  await emitCommandFailureNarration(
    unavailableState,
    {
      appendText: (): Promise<void> =>
        Promise.resolve().then(() => {
          unavailableAppends += 1;
          throw new Error('must not append');
        }),
      log: (message: string): void => {
        unavailableEvents.push(message);
      },
      warn: (message: string): void => {
        unavailableEvents.push(message);
      },
      now: (): string => '2026-07-30T00:00:01.000Z'
    },
    error,
    context
  );

  assert(
    unavailableReads === 0 && unavailableAppends === 0,
    `expected unavailable replacement to skip read and append, got reads=${unavailableReads} appends=${unavailableAppends}`
  );

  assert(
    unavailableEvents.length === 1 && unavailableEvents[0].endsWith('diag=unavailable'),
    `expected unavailable replacement narration, got ${unavailableEvents.join('|')}`
  );

  await assertRejects(async (): Promise<void> => {
    await initializeWorkerDiagnosticsState(
      { run, available: true, firstWorker: false },
      { readText: (): Promise<string> => Promise.resolve().then(() => '{bad-json') }
    );
  }, `Diagnostics parse active diagnostics file failed at ${diagnosticsPath}`);

  await runInvalidDiagnosticsReferenceSelfTests(fixture, parsedRecord);
}

export async function runReplacementDiagnosticsSelfTests(
  shared: DiagnosticsSelfTestContext,
  records: DiagnosticsRecordSelfTestContext
): Promise<void> {
  await runReplacementSequenceSelfTest(shared, records);
  await runMixedReplacementSelfTest(shared, records);
  await runUnavailableInvariantDiagnosticsSelfTest(shared, records);
  await runUnavailableReplacementSelfTests(shared, records);
}
