#!/usr/bin/env bun

import type { HostEffects } from './connector-contract';
import { emitCommandFailureNarration, persistRequiredOutcome } from './connector-contract';
import { DiagnosticsOperationError } from './diagnostics-boundaries';
import { parseDiagnosticsRecord } from './diagnostics-rendering';
import type {
  CommandDiagnosticsRecord,
  CommandFailureNarrationContext,
  DiagnosticsRecord,
  DiagnosticsRun
} from './driver-model';
import type { DiagnosticsFailureFixture } from './merge-release-self-test';
import {
  createOperationalState,
  initializeStandaloneNarration,
  initializeWorkerDiagnosticsState
} from './reconciliation-scheduler';
import { assert, assertRejects } from './test-harness';

export async function runStandaloneDiagnosticsSelfTest(fixture: DiagnosticsFailureFixture): Promise<void> {
  const events: string[] = [];
  const narration = initializeStandaloneNarration(fixture.root, {
    initializeDiagnosticsRun: (): DiagnosticsRun => fixture.run,
    log: (message): void => {
      events.push(`log:${message}`);
    },
    warn: (message): void => {
      events.push(`warn:${message}`);
    }
  });
  await emitCommandFailureNarration(
    createOperationalState(undefined, narration),
    {
      appendText: (_filePath, content): Promise<void> =>
        Promise.resolve().then(() => {
          events.push(`append:${content.trim()}`);
        }),
      log: (message): void => {
        events.push(`log:${message}`);
      },
      warn: (message): void => {
        events.push(`warn:${message}`);
      },
      now: (): string => '2026-07-30T00:00:00.000Z'
    },
    fixture.error,
    fixture.context
  );
  assert(
    events[0]?.includes(`diagnostics at ${fixture.diagnosticsPath}`),
    `expected standalone diagnostics path announcement, got ${events.join('|')}`
  );
  assert(
    events[1]?.startsWith('append:{"reference":"d1"') && events[2]?.endsWith('diag=d1'),
    `expected standalone command failure to persist a resolvable d1 reference, got ${events.join('|')}`
  );
}

export function assertFirstPersistedDiagnosticsRecord(
  record: DiagnosticsRecord,
  fixture: DiagnosticsFailureFixture,
  timestamp: string
): void {
  assert(!('kind' in record), 'expected command diagnostics record');
  const commandRecord: CommandDiagnosticsRecord = record;
  assert(commandRecord.reference === 'd1', `expected d1 reference, got ${commandRecord.reference}`);
  assert(
    commandRecord.timestamp === timestamp,
    `expected occurrence timestamp ${timestamp}, got ${commandRecord.timestamp}`
  );
  assert(
    commandRecord.narrationKind === fixture.context.kind,
    `expected narration kind ${fixture.context.kind}, got ${commandRecord.narrationKind}`
  );
  assert(
    commandRecord.pair === fixture.context.pair,
    `expected pair ${fixture.context.pair}, got ${commandRecord.pair}`
  );
  assert(
    commandRecord.slot === fixture.context.slot,
    `expected slot ${fixture.context.slot}, got ${commandRecord.slot}`
  );
  assert(
    commandRecord.action === fixture.context.action,
    `expected action ${fixture.context.action}, got ${commandRecord.action}`
  );
  assert(
    commandRecord.argv.join('|') === ['herdr', 'agent', 'prompt', 'pane-a'].join('|'),
    `expected complete argv, got ${commandRecord.argv.join('|')}`
  );
  assert(commandRecord.cwd === fixture.root, `expected cwd ${fixture.root}, got ${commandRecord.cwd}`);
  assert(commandRecord.timeoutMs === 1, `expected timeout 1, got ${commandRecord.timeoutMs}`);
  assert(commandRecord.failureClass === 'timeout', `expected timeout failure class, got ${commandRecord.failureClass}`);
  assert(commandRecord.exitStatus === 1, `expected exit status 1, got ${commandRecord.exitStatus}`);
  assert(commandRecord.stdout === '', `expected empty stdout, got ${commandRecord.stdout}`);
  assert(commandRecord.stderr === 'timeout', `expected complete stderr, got ${commandRecord.stderr}`);
}

export async function runDegradedHeartbeatSelfTest(fixture: DiagnosticsFailureFixture): Promise<void> {
  const state = createOperationalState({ kind: 'available', run: fixture.run, nextReferenceNumber: 1 });
  const events: string[] = [];
  let appendAttempts = 0;
  let currentTime = '2026-07-30T00:00:00.000Z';
  const effects: Pick<HostEffects, 'appendText' | 'log' | 'warn' | 'now'> = {
    appendText: (): Promise<void> =>
      Promise.resolve().then(() => {
        appendAttempts += 1;
        if (appendAttempts === 2) throw new Error('disk full');
      }),
    log: (message: string): void => {
      events.push(message);
    },
    warn: (message: string): void => {
      events.push(message);
    },
    now: (): string => currentTime
  };
  await emitCommandFailureNarration(state, effects, fixture.error, fixture.context);
  currentTime = '2026-07-30T00:00:31.000Z';
  await emitCommandFailureNarration(state, effects, fixture.error, fixture.context);
  assert(
    events.some((entry) => entry.includes('2 identical failures diag=unavailable')),
    `expected a degraded heartbeat to use diag=unavailable, got ${events.join('|')}`
  );
  assert(
    !events.some((entry) => entry.includes('d1-unavailable')),
    `expected no mixed diagnostics range, got ${events.join('|')}`
  );
}

export async function runRequiredOutcomePersistenceSelfTest(fixture: DiagnosticsFailureFixture): Promise<void> {
  const record = {
    reference: 'pending',
    kind: 'decision-outcome' as const,
    timestamp: '2026-07-30T00:00:00.000Z',
    pair: 'fixture',
    tabId: 'tab-1',
    target: 'issue:fixture',
    phase: 'I-ready',
    nextStep: 'implementation.execute' as const,
    exitClass: 'owned-pending',
    outcome: 'suppressed' as const,
    reason: 'owned-pending',
    classification: 'idle',
    repeatCount: 1
  };
  const effects = {
    appendText: (): Promise<void> => Promise.reject(new Error('disk full')),
    log: (): void => undefined,
    warn: (): void => undefined
  };
  const available = createOperationalState({ kind: 'available', run: fixture.run, nextReferenceNumber: 1 });
  try {
    await persistRequiredOutcome(available, effects, record);
    throw new Error('Expected required diagnostics persistence to fail');
  } catch (error) {
    assert(
      error instanceof DiagnosticsOperationError &&
        error.targetPath === fixture.diagnosticsPath &&
        error.cause.message === 'disk full',
      `expected required append context, got ${String(error)}`
    );
  }
  const disabled = createOperationalState({ kind: 'unavailable', run: fixture.run });
  await persistRequiredOutcome(disabled, effects, record);
  assert(disabled.narration.diagnostics.kind === 'unavailable', 'expected a pre-disabled worker to continue');
}

export async function runConcurrentDiagnosticsOrderingSelfTest(fixture: DiagnosticsFailureFixture): Promise<void> {
  const state = createOperationalState({ kind: 'available', run: fixture.run, nextReferenceNumber: 1 });
  const appends: string[] = [];
  const narrations: string[] = [];
  let releaseFirstAppend: (() => void) | undefined;
  let markFirstAppendStarted: (() => void) | undefined;
  const firstAppendStarted = new Promise<void>((resolve) => {
    markFirstAppendStarted = resolve;
  });
  const firstAppendRelease = new Promise<void>((resolve) => {
    releaseFirstAppend = resolve;
  });
  const effects: Pick<HostEffects, 'appendText' | 'log' | 'warn' | 'now'> = {
    appendText: async (_filePath, content): Promise<void> => {
      appends.push(content.trim());
      if (appends.length === 1) {
        markFirstAppendStarted?.();
        await firstAppendRelease;
      }
    },
    log: (message: string): void => {
      narrations.push(message);
    },
    warn: (message: string): void => {
      narrations.push(message);
    },
    now: (): string => '2026-07-30T00:00:00.000Z'
  };
  const firstFailure = emitCommandFailureNarration(state, effects, fixture.error, fixture.context);
  await firstAppendStarted;
  const otherContext: CommandFailureNarrationContext = { ...fixture.context, pair: 'other', target: 'other:a' };
  const secondFailure = emitCommandFailureNarration(state, effects, fixture.error, otherContext);
  await Promise.resolve();
  assert(appends.length === 1, `expected the second append to remain queued, got ${appends.join('|')}`);
  releaseFirstAppend?.();
  await Promise.all([firstFailure, secondFailure]);
  const references = appends.map((entry) => parseDiagnosticsRecord(entry, fixture.diagnosticsPath).reference);
  assert(
    references.join('|') === 'd1|d2',
    `expected unique monotonic concurrent references, got ${references.join('|')}`
  );
  assert(
    narrations.some((entry) => entry.endsWith('diag=d1')) && narrations.some((entry) => entry.endsWith('diag=d2')),
    `expected concurrent narration linkage to d1 and d2, got ${narrations.join('|')}`
  );
}

export async function runConcurrentDiagnosticsDegradationSelfTest(fixture: DiagnosticsFailureFixture): Promise<void> {
  const state = createOperationalState({ kind: 'available', run: fixture.run, nextReferenceNumber: 1 });
  const events: string[] = [];
  let appendAttempts = 0;
  const effects: Pick<HostEffects, 'appendText' | 'log' | 'warn' | 'now'> = {
    appendText: (): Promise<void> =>
      Promise.resolve().then(() => {
        appendAttempts += 1;
        throw new Error('disk full');
      }),
    log: (message: string): void => {
      events.push(message);
    },
    warn: (message: string): void => {
      events.push(message);
    },
    now: (): string => '2026-07-30T00:00:00.000Z'
  };
  const otherContext: CommandFailureNarrationContext = { ...fixture.context, pair: 'other', target: 'other:a' };
  await Promise.all([
    emitCommandFailureNarration(state, effects, fixture.error, fixture.context),
    emitCommandFailureNarration(state, effects, fixture.error, otherContext)
  ]);
  assert(
    appendAttempts === 1,
    `expected a concurrent append failure to latch before later attempts, got ${appendAttempts}`
  );
  assert(
    events.filter((entry) => entry.includes('diagnostics append failed')).length === 1,
    `expected one concurrent degradation announcement, got ${events.join('|')}`
  );
  assert(
    events.filter((entry) => entry.includes('retry ') && entry.endsWith('diag=unavailable')).length === 2,
    `expected both concurrent failures to narrate unavailable diagnostics, got ${events.join('|')}`
  );
}

export async function runInvalidDiagnosticsReferenceSelfTests(
  fixture: DiagnosticsFailureFixture,
  record: DiagnosticsRecord
): Promise<void> {
  for (const invalidReference of ['d0', 'd01', 'd9007199254740992']) {
    await assertRejects(async (): Promise<void> => {
      await initializeWorkerDiagnosticsState(
        { run: fixture.run, available: true, firstWorker: false },
        {
          readText: (): Promise<string> =>
            Promise.resolve().then(() => `${JSON.stringify({ ...record, reference: invalidReference })}\n`)
        }
      );
    }, `Diagnostics parse active diagnostics file failed at ${fixture.diagnosticsPath}`);
  }
}
