#!/usr/bin/env bun

import * as path from 'path';
import { CommandExecutionError } from '../../command-boundaries';
import type { HostEffects } from '../../connector-contract';
import { emitCommandFailureNarration } from '../../connector-contract';
import {
  assertFirstPersistedDiagnosticsRecord,
  runStandaloneDiagnosticsSelfTest
} from '../../diagnostics-degradation-self-test';
import { parseDiagnosticsRecord } from '../../diagnostics-rendering';
import type { CommandFailureNarrationContext, DiagnosticsRun } from '../../driver-model';
import { NARRATION_PREFIX } from '../../driver-model';
import type { DiagnosticsFailureFixture } from '../../merge-release-self-test';
import { emitOperationalNarration } from '../../narration';
import { createOperationalState } from '../../reconciliation-scheduler';
import { assert } from '../../test-harness';
export async function runNarrationDiagnosticsSelfTests(root: string) {
  const diagnosticsPath = path.join(root, 'diagnostics.jsonl');

  const run: DiagnosticsRun = { runId: '20260730T000000000Z', filePath: diagnosticsPath };

  const state = createOperationalState({ kind: 'available', run, nextReferenceNumber: 1 });

  const events: string[] = [];

  let currentTime = '2026-07-30T00:00:00.000Z';

  const effects: Pick<HostEffects, 'appendText' | 'log' | 'warn' | 'now'> = {
    appendText: (_filePath, content): Promise<void> =>
      Promise.resolve().then(() => {
        events.push(`append:${content.trim()}`);
      }),
    log: (message: string): void => {
      events.push(`log:${message}`);
    },
    warn: (message: string): void => {
      events.push(`warn:${message}`);
    },
    now: (): string => currentTime
  };

  const error = new CommandExecutionError(
    { command: 'herdr', args: ['agent', 'prompt', 'pane-a'], cwd: root, timeoutMs: 1 },
    'timeout',
    1,
    '',
    'timeout',
    'Command failed'
  );

  const context: CommandFailureNarrationContext = {
    channel: 'warn',
    kind: 'retry',
    target: 'pair:a',
    pair: 'pair',
    slot: 'a',
    action: 'planning-position-a',
    subject: 'planning-position-a',
    disposition: 'retry scheduled'
  };

  const fixture: DiagnosticsFailureFixture = { root, diagnosticsPath, run, error, context };

  await runStandaloneDiagnosticsSelfTest(fixture);

  await emitCommandFailureNarration(state, effects, error, context);

  assert(
    events[0]?.startsWith('append:{"reference":"d1"'),
    `expected persist-before-narrate append, got ${events.join('|')}`
  );

  assert(events[1]?.includes('diag=d1'), `expected first failure narration with d1, got ${events.join('|')}`);

  const firstPersistedRecord = parseDiagnosticsRecord(events[0].slice('append:'.length), `${diagnosticsPath}:1`);

  assertFirstPersistedDiagnosticsRecord(firstPersistedRecord, fixture, currentTime);

  currentTime = '2026-07-30T00:00:10.000Z';

  await emitCommandFailureNarration(state, effects, error, context);

  assert(
    events.length === 3 && events[2]?.startsWith('append:{"reference":"d2"'),
    `expected second occurrence to persist without narrating, got ${events.join('|')}`
  );

  currentTime = '2026-07-30T00:00:31.000Z';

  await emitCommandFailureNarration(state, effects, error, context);

  assert(
    events[4]?.includes('3 identical failures diag=d1-d3'),
    `expected 30s heartbeat summary, got ${events.join('|')}`
  );

  currentTime = '2026-07-30T00:00:32.000Z';

  await emitCommandFailureNarration(state, effects, error, context);

  emitOperationalNarration(state, effects, 'pair', {
    channel: 'log',
    kind: 'state',
    target: 'pair',
    reason: 'advanced'
  });

  assert(
    events[6]?.includes('retry scheduled diag=d4'),
    `expected same-pair flush of only the unreported tail, got ${events.join('|')}`
  );

  assert(
    events[7] === `log:${NARRATION_PREFIX} state pair - advanced`,
    `expected post-flush narration, got ${events.join('|')}`
  );
  return { context, diagnosticsPath, error, fixture, root, run };
}
export type DiagnosticsSelfTestContext = Awaited<ReturnType<typeof runNarrationDiagnosticsSelfTests>>;
