#!/usr/bin/env bun

import type { HostEffects } from '../../connector-contract';
import { emitCommandFailureNarration } from '../../connector-contract';
import {
  runConcurrentDiagnosticsDegradationSelfTest,
  runConcurrentDiagnosticsOrderingSelfTest,
  runDegradedHeartbeatSelfTest,
  runRequiredOutcomePersistenceSelfTest
} from '../../diagnostics-degradation-self-test';
import type { CommandFailureNarrationContext } from '../../driver-model';
import { emitOperationalNarration } from '../../narration';
import { createOperationalState, flushAllFailureNarrationTails } from '../../reconciliation-scheduler';
import { assert } from '../../test-harness';
import type { DiagnosticsSelfTestContext } from './narration-self-test';
async function runCrossPairDiagnosticsSelfTest(shared: DiagnosticsSelfTestContext): Promise<void> {
  const { context, error, run } = shared;

  const crossPairState = createOperationalState({ kind: 'available', run, nextReferenceNumber: 1 });

  const crossPairEvents: string[] = [];

  const crossPairEffects: Pick<HostEffects, 'appendText' | 'log' | 'warn' | 'now'> = {
    appendText: (_filePath, content): Promise<void> =>
      Promise.resolve().then(() => {
        crossPairEvents.push(`append:${content.trim()}`);
      }),
    log: (message: string): void => {
      crossPairEvents.push(`log:${message}`);
    },
    warn: (message: string): void => {
      crossPairEvents.push(`warn:${message}`);
    },
    now: (): string => '2026-07-30T00:00:00.000Z'
  };

  await emitCommandFailureNarration(crossPairState, crossPairEffects, error, context);

  await emitCommandFailureNarration(crossPairState, crossPairEffects, error, context);

  const otherPairContext: CommandFailureNarrationContext = { ...context, pair: 'other', target: 'other:a' };

  await emitCommandFailureNarration(crossPairState, crossPairEffects, error, otherPairContext);

  assert(
    !crossPairEvents.some((entry) => entry.includes('diag=d2')),
    `expected another pair not to flush pair's pending tail, got ${crossPairEvents.join('|')}`
  );

  flushAllFailureNarrationTails(crossPairState, crossPairEffects);

  assert(
    crossPairEvents.filter((entry) => entry.includes('diag=d2')).length === 1,
    `expected orderly-stop flush of pair's unreported tail exactly once, got ${crossPairEvents.join('|')}`
  );
}

async function runDisplayedDiagnosticsSelfTest(shared: DiagnosticsSelfTestContext): Promise<void> {
  const { context, error, run } = shared;
  const displayedState = createOperationalState({ kind: 'available', run, nextReferenceNumber: 1 });

  const displayedEvents: string[] = [];

  let displayedAt = '2026-07-30T00:00:00.000Z';

  const displayedEffects: Pick<HostEffects, 'appendText' | 'log' | 'warn' | 'now'> = {
    appendText: (): Promise<void> => Promise.resolve().then(() => undefined),
    log: (message: string): void => {
      displayedEvents.push(message);
    },
    warn: (message: string): void => {
      displayedEvents.push(message);
    },
    now: (): string => displayedAt
  };

  await emitCommandFailureNarration(displayedState, displayedEffects, error, context);

  displayedAt = '2026-07-30T00:00:31.000Z';

  await emitCommandFailureNarration(displayedState, displayedEffects, error, context);

  const displayedBeforeFlush = displayedEvents.length;

  flushAllFailureNarrationTails(displayedState, displayedEffects);

  assert(
    displayedEvents.length === displayedBeforeFlush,
    `expected stop/reload flush not to duplicate an already displayed heartbeat, got ${displayedEvents.join('|')}`
  );
}

async function runDegradedDiagnosticsSelfTests(shared: DiagnosticsSelfTestContext): Promise<void> {
  const { context, error, fixture, run } = shared;
  const degradedState = createOperationalState({ kind: 'available', run, nextReferenceNumber: 1 });

  const degradedEvents: string[] = [];

  let appendAttempts = 0;

  const degradedEffects: Pick<HostEffects, 'appendText' | 'log' | 'warn' | 'now'> = {
    appendText: (): Promise<void> =>
      Promise.resolve().then(() => {
        appendAttempts += 1;
        if (appendAttempts === 2) throw new Error('disk full');
      }),
    log: (message: string): void => {
      degradedEvents.push(`log:${message}`);
    },
    warn: (message: string): void => {
      degradedEvents.push(`warn:${message}`);
    },
    now: (): string => '2026-07-30T00:00:00.000Z'
  };

  await emitCommandFailureNarration(degradedState, degradedEffects, error, context);

  await emitCommandFailureNarration(degradedState, degradedEffects, error, context);

  await emitCommandFailureNarration(degradedState, degradedEffects, error, context);

  emitOperationalNarration(degradedState, degradedEffects, 'pair', {
    channel: 'log',
    kind: 'state',
    target: 'pair',
    reason: 'advanced'
  });

  assert(
    appendAttempts === 2,
    `expected diagnostics append to stop after the first failed append, got ${appendAttempts}`
  );

  assert(
    degradedEvents.filter((entry) => entry.includes('diagnostics append failed')).length === 1,
    `expected one degradation announcement, got ${degradedEvents.join('|')}`
  );

  assert(
    degradedEvents.filter((entry) => entry.includes('retry scheduled') && entry.includes('diag=unavailable')).length ===
      1,
    `expected diagnostics availability not to break failure identity before the tail flush, got ${degradedEvents.join('|')}`
  );

  await runDegradedHeartbeatSelfTest(fixture);

  await runRequiredOutcomePersistenceSelfTest(fixture);

  await runConcurrentDiagnosticsOrderingSelfTest(fixture);

  await runConcurrentDiagnosticsDegradationSelfTest(fixture);
}

export async function runStateDiagnosticsSelfTests(shared: DiagnosticsSelfTestContext): Promise<void> {
  await runCrossPairDiagnosticsSelfTest(shared);
  await runDisplayedDiagnosticsSelfTest(shared);
  await runDegradedDiagnosticsSelfTests(shared);
}
