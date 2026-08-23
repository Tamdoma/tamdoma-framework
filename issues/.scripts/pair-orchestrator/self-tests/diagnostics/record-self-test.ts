#!/usr/bin/env bun

import { asObject, parseJson } from '../../command-boundaries';
import { parseDiagnosticsRecord } from '../../diagnostics-rendering';
import {
  BENCH_COVERAGE_DIAGNOSTICS_KEYS,
  COMMAND_DIAGNOSTICS_KEYS,
  PASS_BOUNDARY_DIAGNOSTICS_KEYS,
  PAIR_INVARIANT_DIAGNOSTICS_KEYS,
  assertDiagnosticsRecordRejected,
  pairInvariantErrorFixture,
  passBoundaryRecordFixture,
  parseBenchCoverageRecord,
  parsePairInvariantRecord
} from '../../diagnostics-self-test-fixtures';
import type {
  BenchCoverageBenchDiagnosticsRecord,
  BenchCoverageResumeDiagnosticsRecord,
  DecisionOutcomeDiagnosticsRecord,
  PairInvariantDiagnosticsRecord
} from '../../driver-model';
import type { PairInvariantBenchContext } from '../../failure-recovery';
import { diagnosticsRecordFromPairInvariant } from '../../failure-recovery';
import { adoptedPairFixture } from '../../historical-bootstrap-fixtures';
import {
  benchCoverageChanged,
  benchResumePolicy,
  diagnosticsRecordFromBenchCoverage,
  emitBenchCoverageDiagnostics,
  emitDispatchStartedOutcome,
  emitSuppressedOutcome,
  MAX_OUTCOME_REPEAT_GAP,
  shouldEmitOutcomeCount
} from '../../iteration-context';
import { emitOperationalNarration } from '../../narration';
import { discoverPairs, parseSnapshotEnvelope } from '../../pair-discovery';
import type { BenchRecord } from '../../postcondition-policy';
import { benchStateKey, fingerprintBenchStateKey } from '../../postcondition-policy';
import { createOperationalState } from '../../reconciliation-scheduler';
import type { DriveAction } from '../../reducer-model';
import { parseArtifactState } from '../../reducer-model';
import { baseArtifactSources, snapshotFixture, statusFixture } from '../../self-test-fixtures';
import { assert } from '../../test-harness';
import type { DiagnosticsSelfTestContext } from './narration-self-test';
export async function runRecordDiagnosticsSelfTests(shared: DiagnosticsSelfTestContext) {
  const parsedRecord = assertCommandDiagnostics(shared.root, shared.diagnosticsPath);
  const invariant = assertInvariantDiagnostics(shared.diagnosticsPath);
  const coverage = assertCoverageDiagnostics(shared.diagnosticsPath);
  assertPassBoundaryDiagnostics(shared.diagnosticsPath);
  assertRejectedDiagnostics(parsedRecord, invariant.invariantRecord, coverage.benchCoverageRecord);
  assertBenchCoveragePolicies(coverage.diagnosticsPair, coverage.benchKey);
  await assertBenchCoverageNarration(shared.run, coverage.diagnosticsPair, coverage.benchKey);
  await assertDecisionOutcomeDiagnostics(shared.run, coverage.diagnosticsPair, shared.diagnosticsPath);
  return { ...coverage, ...invariant, parsedRecord };
}

function assertPassBoundaryDiagnostics(diagnosticsPath: string): void {
  const blocker = {
    pid: 42,
    startedAt: '2026-07-30T00:00:01.000Z',
    sessionName: 'pair-session',
    workspaceId: 'workspace-1',
    execRoot: 'D:\\repo',
    paneId: 'pane-a'
  };
  const wake = passBoundaryRecordFixture('wake', blocker);
  const watch = passBoundaryRecordFixture('watch');
  const parsedWake = parseDiagnosticsRecord(JSON.stringify(wake), diagnosticsPath);
  const parsedWatch = parseDiagnosticsRecord(JSON.stringify(watch), diagnosticsPath);

  assert(
    JSON.stringify(parsedWake) === JSON.stringify(wake),
    `expected wake pass-boundary diagnostics round-trip, got ${JSON.stringify(parsedWake)}`
  );
  assert(
    JSON.stringify(parsedWatch) === JSON.stringify(watch),
    `expected watch pass-boundary diagnostics round-trip, got ${JSON.stringify(parsedWatch)}`
  );

  const wakeKeys = Object.keys(wake);
  assert(
    wakeKeys.join('|') === PASS_BOUNDARY_DIAGNOSTICS_KEYS.join('|'),
    `expected pass-boundary diagnostics exact keys, got ${wakeKeys.join('|')}`
  );

  const missingCounts = Object.fromEntries(Object.entries(wake).filter(([key]) => key !== 'counts'));
  assertDiagnosticsRecordRejected(JSON.stringify(missingCounts), 'missing counts');
  assertDiagnosticsRecordRejected(JSON.stringify({ ...wake, unknown: true }), 'unexpected key(s): unknown');
}

async function assertDecisionOutcomeDiagnostics(
  run: DiagnosticsSelfTestContext['run'],
  diagnosticsPair: ReturnType<typeof discoverPairs>[number],
  diagnosticsPath: string
): Promise<void> {
  const adopted = adoptedPairFixture(diagnosticsPair, 'I-ready', statusFixture('implementation.execute'));
  const state = createOperationalState({ kind: 'available', run, nextReferenceNumber: 1 });
  const appends: string[] = [];
  const effects = {
    appendText: (_filePath: string, content: string): Promise<void> => {
      appends.push(content.trim());
      return Promise.resolve();
    },
    log: (): void => undefined,
    warn: (): void => undefined,
    now: (): string => '2026-07-30T00:00:07.000Z'
  };
  const returnedCounts: number[] = [];
  for (let count = 1; count <= 65; count += 1) {
    returnedCounts.push(
      await emitSuppressedOutcome(state, effects, {
        adopted,
        phase: 'I-ready',
        nextStep: 'implementation.execute',
        exitClass: 'owned-pending',
        reason: 'owned-pending',
        classification: 'idle'
      })
    );
  }
  assert(returnedCounts.slice(0, 4).join('|') === '1|2|3|4', 'expected returned outcome counts to remain uncompressed');
  const suppressionCounts = appends.map((raw) => {
    const record = parseDiagnosticsRecord(raw, diagnosticsPath);
    assert('kind' in record && record.kind === 'decision-outcome', 'expected decision outcome parsing');
    return record.repeatCount;
  });
  assert(
    suppressionCounts.join('|') === '1|2|4|8|16|32|64',
    `expected bounded outcome cadence, got ${suppressionCounts.join('|')}`
  );
  assert(state.passCounters.suppressions === 65, 'expected suppression totals to ignore repeat compression');
  assert(suppressionCounts.length < 65, 'expected repeat compression to suppress some records');
  assert(MAX_OUTCOME_REPEAT_GAP * 9 < 512, 'expected nine-pair repeat gap to fit the diagnostics window');
  assert(shouldEmitOutcomeCount(64, 32) && !shouldEmitOutcomeCount(63, 32), 'expected fixed repeat gap cadence');

  await emitDispatchStartedOutcome(state, effects, {
    adopted,
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    exitClass: 'dispatch-started',
    action: { kind: 'standard', id: 'implementation-execute', slot: 'b', semanticKey: 'implementation_execute' },
    startEvidence: 'observed-start'
  });
  const started = parseDiagnosticsRecord(appends.at(-1) ?? '', diagnosticsPath);
  assert(
    'kind' in started &&
      started.kind === 'decision-outcome' &&
      started.outcome === 'dispatch-started' &&
      started.repeatCount === 1,
    'expected dispatch and suppression counters to remain separate'
  );

  await emitSuppressedOutcome(state, effects, {
    adopted,
    phase: 'I-ready',
    nextStep: 'implementation.execute',
    exitClass: 'reanchor',
    reason: 'reanchor',
    classification: 'idle'
  });
  const reset = parseDiagnosticsRecord(appends.at(-1) ?? '', diagnosticsPath) as DecisionOutcomeDiagnosticsRecord;
  assert(reset.outcome === 'suppressed' && reset.repeatCount === 1, 'expected identity changes to reset one class');
  assert(state.outcomeCounters.size === 2, 'expected at most two outcome counters for one target');

  assertDiagnosticsRecordRejected(JSON.stringify({ ...reset, extra: true }), 'unexpected key(s): extra');
}

function assertCommandDiagnostics(root: string, diagnosticsPath: string) {
  const parsedRecord = parseDiagnosticsRecord(
    JSON.stringify({
      reference: 'd7',
      timestamp: '2026-07-30T00:00:00.000Z',
      narrationKind: 'retry',
      pair: 'pair',
      slot: 'a',
      action: 'planning-position-a',
      argv: ['herdr', 'agent', 'prompt'],
      cwd: root,
      timeoutMs: 1,
      failureClass: 'timeout',
      exitStatus: 1,
      stdout: '',
      stderr: 'timeout'
    }),
    diagnosticsPath
  );

  assert(
    parsedRecord.reference === 'd7' && 'failureClass' in parsedRecord && parsedRecord.failureClass === 'timeout',
    'expected diagnostics record round-trip'
  );

  const commandDiagnosticKeys = Object.keys(
    asObject(
      parseJson(JSON.stringify(parsedRecord), 'command diagnostics exact keys'),
      'command diagnostics exact keys'
    )
  );

  assert(
    commandDiagnosticKeys.join('|') === COMMAND_DIAGNOSTICS_KEYS.join('|'),
    `expected command diagnostics keys to remain unchanged, got ${commandDiagnosticKeys.join('|')}`
  );
  return parsedRecord;
}

function assertInvariantDiagnostics(diagnosticsPath: string) {
  const invariantContext: PairInvariantBenchContext = {
    tabId: 'tab-diag',
    label: 'diag-pair',
    target: 'issue:diag-pair',
    boundary: 'runAutomaticAdoption',
    resume: { kind: 'pair-context', value: 'diagnostics-fixture' }
  };

  const invariantError = pairInvariantErrorFixture('diagnostic invariant exploded');

  const invariantRecord: PairInvariantDiagnosticsRecord = {
    ...diagnosticsRecordFromPairInvariant('2026-07-30T00:00:02.000Z', invariantError, invariantContext),
    reference: 'd8'
  };

  const invariantRaw = JSON.stringify(invariantRecord);

  const invariantKeys = Object.keys(
    asObject(parseJson(invariantRaw, 'invariant diagnostics exact keys'), 'invariant diagnostics exact keys')
  );

  assert(
    invariantKeys.join('|') === PAIR_INVARIANT_DIAGNOSTICS_KEYS.join('|'),
    `expected invariant diagnostics exact keys, got ${invariantKeys.join('|')}`
  );

  const parsedInvariantRecord = parsePairInvariantRecord(invariantRaw, diagnosticsPath);

  assert(
    parsedInvariantRecord.errorName === 'TypeError' &&
      parsedInvariantRecord.errorMessage === invariantError.message &&
      parsedInvariantRecord.errorStack !== null &&
      parsedInvariantRecord.errorStack.includes('pair-invariant-fixture'),
    `expected invariant diagnostics to preserve original error details, got ${JSON.stringify(parsedInvariantRecord)}`
  );
  return { invariantContext, invariantError, invariantRecord };
}

function assertCoverageDiagnostics(diagnosticsPath: string) {
  const diagnosticsPair = discoverPairs(
    parseSnapshotEnvelope(JSON.stringify(snapshotFixture())),
    'D:\\repo',
    'workspace-1'
  )[0];

  const diagnosticsArtifacts = parseArtifactState(baseArtifactSources(), statusFixture('implementation.execute'));

  const benchKey = benchStateKey({
    phase: 'I-ready',
    status: statusFixture('implementation.execute'),
    artifacts: diagnosticsArtifacts,
    pair: diagnosticsPair
  });

  const benchCoverageRecord: BenchCoverageBenchDiagnosticsRecord = {
    reference: 'd9',
    kind: 'bench',
    timestamp: '2026-07-30T00:00:05.000Z',
    pair: 'diag-pair',
    tabId: 'tab-diag',
    target: 'issue:diag-pair',
    benchStateKeyFingerprint: fingerprintBenchStateKey(benchKey),
    resumePolicy: 'cooldown-retry'
  };

  const resumeCoverageRecord: BenchCoverageResumeDiagnosticsRecord = {
    ...benchCoverageRecord,
    reference: 'd10',
    kind: 'resume',
    resumePolicy: 'state-change-only'
  };

  const benchCoverageKeys = Object.keys(
    asObject(parseJson(JSON.stringify(benchCoverageRecord), 'bench coverage exact keys'), 'bench coverage exact keys')
  );

  assert(
    benchCoverageKeys.join('|') === BENCH_COVERAGE_DIAGNOSTICS_KEYS.join('|'),
    `expected bench coverage diagnostics exact keys, got ${benchCoverageKeys.join('|')}`
  );

  const parsedBenchCoverage = parseBenchCoverageRecord(JSON.stringify(benchCoverageRecord), diagnosticsPath);

  assert(
    parsedBenchCoverage.kind === 'bench' &&
      parsedBenchCoverage.resumePolicy === 'cooldown-retry' &&
      parsedBenchCoverage.benchStateKeyFingerprint === fingerprintBenchStateKey(benchKey),
    'expected bench coverage diagnostics round-trip'
  );

  const parsedResumeCoverage = parseBenchCoverageRecord(JSON.stringify(resumeCoverageRecord), diagnosticsPath);

  assert(
    parsedResumeCoverage.kind === 'resume' && parsedResumeCoverage.resumePolicy === 'state-change-only',
    'expected resume coverage diagnostics round-trip'
  );
  return { benchCoverageRecord, benchKey, diagnosticsPair, resumeCoverageRecord };
}

function assertRejectedDiagnostics(
  parsedRecord: ReturnType<typeof parseDiagnosticsRecord>,
  invariantRecord: PairInvariantDiagnosticsRecord,
  benchCoverageRecord: BenchCoverageBenchDiagnosticsRecord
): void {
  assertDiagnosticsRecordRejected(
    JSON.stringify({ ...benchCoverageRecord, narrationKind: 'bench' }),
    'unexpected key(s): narrationKind'
  );

  assertDiagnosticsRecordRejected(
    JSON.stringify({ ...benchCoverageRecord, resumePolicy: 'driver-owned' }),
    'expected one of cooldown-retry, pending-owner, postcondition-surface, state-change-only'
  );

  assertDiagnosticsRecordRejected(
    JSON.stringify({ ...invariantRecord, kind: 'command' }),
    'expected one of pair-invariant, bench, resume, handover-waiting, handover-acknowledged, handover-stalled, decision-outcome'
  );

  assertDiagnosticsRecordRejected(JSON.stringify({ ...invariantRecord, argv: ['herdr'] }), 'unexpected key(s): argv');

  const invariantWithoutKind = Object.fromEntries(Object.entries(invariantRecord).filter(([key]) => key !== 'kind'));

  assertDiagnosticsRecordRejected(
    JSON.stringify(invariantWithoutKind),
    'unexpected key(s): tabId, target, boundary, errorName, errorMessage, errorStack'
  );

  assertDiagnosticsRecordRejected(
    JSON.stringify({ ...parsedRecord, kind: 'pair-invariant' }),
    'unexpected key(s): slot, action, argv, cwd, timeoutMs, failureClass, exitStatus, stdout, stderr'
  );
}

function assertBenchCoveragePolicies(
  diagnosticsPair: ReturnType<typeof discoverPairs>[number],
  benchKey: string
): void {
  const cooldownBench: BenchRecord = {
    key: benchKey,
    recordReason: 'cooldown bench',
    resume: { kind: 'adopted-state', value: benchKey },
    kind: 'state',
    headAtBench: 'a'.repeat(40),
    retryable: true,
    benchedAt: 0,
    retries: 0
  };

  assert(
    benchResumePolicy(cooldownBench) === 'cooldown-retry',
    'expected retryable state benches to emit cooldown-retry coverage'
  );

  const pendingOwnerAction: DriveAction = {
    kind: 'standard',
    id: 'implementation-execute',
    slot: 'b',
    semanticKey: 'implementation_execute'
  };

  assert(
    benchResumePolicy({ ...cooldownBench, owner: pendingOwnerAction }) === 'pending-owner',
    'expected pending-owner coverage classification'
  );

  assert(
    benchResumePolicy({ ...cooldownBench, retries: 1 }) === 'state-change-only',
    'expected exhausted retry coverage classification'
  );
  assertErrorBenchCoveragePolicies(cooldownBench, pendingOwnerAction);
  assert(benchCoverageChanged(undefined, cooldownBench), 'expected the first bench coverage event to emit');

  assert(!benchCoverageChanged(cooldownBench, { ...cooldownBench }), 'expected unchanged bench coverage not to emit');

  assert(
    benchCoverageChanged(cooldownBench, { ...cooldownBench, retries: 1 }),
    'expected cooldown exhaustion to emit a state-change-only coverage transition'
  );

  const stateChangeOnlyBench = { ...cooldownBench, retries: 1 };

  const changedBenchKey = `${benchKey}-changed`;

  assert(
    benchCoverageChanged(stateChangeOnlyBench, { ...stateChangeOnlyBench, key: changedBenchKey }),
    'expected a same-policy bench-key change to emit updated coverage'
  );

  const changedBenchCoverage = diagnosticsRecordFromBenchCoverage(
    '2026-07-30T00:00:05.000Z',
    adoptedPairFixture(diagnosticsPair, 'I-ready', statusFixture('implementation.execute')),
    'bench',
    changedBenchKey,
    'state-change-only'
  );

  assert(
    changedBenchCoverage.benchStateKeyFingerprint === fingerprintBenchStateKey(changedBenchKey),
    'expected changed bench coverage to carry the current key fingerprint'
  );
}

function assertErrorBenchCoveragePolicies(cooldownBench: BenchRecord, pendingOwnerAction: DriveAction): void {
  const errorBench = { ...cooldownBench, kind: 'error' as const };
  assert(
    benchResumePolicy(errorBench) === 'cooldown-retry',
    'expected unspent retryable error benches to emit cooldown-retry coverage'
  );
  assert(
    benchResumePolicy({ ...errorBench, retries: 1 }) === 'state-change-only',
    'expected spent retryable error benches to emit state-change-only coverage'
  );
  assert(
    benchResumePolicy({ ...errorBench, owner: pendingOwnerAction }) === 'pending-owner',
    'expected owner precedence for retryable error bench coverage'
  );
}

async function assertBenchCoverageNarration(
  run: DiagnosticsSelfTestContext['run'],
  diagnosticsPair: ReturnType<typeof discoverPairs>[number],
  benchKey: string
): Promise<void> {
  const benchCoverageEvents = async (appendFails: boolean): Promise<readonly string[]> => {
    const adopted = adoptedPairFixture(diagnosticsPair, 'I-ready', statusFixture('implementation.execute'));
    const benchState = createOperationalState({ kind: 'available', run, nextReferenceNumber: 1 });
    const lines: string[] = [];
    emitOperationalNarration(
      benchState,
      {
        log: (message): void => {
          lines.push(message);
        },
        warn: (message): void => {
          lines.push(message);
        }
      },
      adopted.pair.label,
      {
        channel: 'log',
        kind: 'bench',
        target: adopted.pair.label,
        reason: 'fixture bench narration'
      }
    );
    await emitBenchCoverageDiagnostics(
      benchState,
      {
        appendText: (): Promise<void> =>
          Promise.resolve().then(() => {
            if (appendFails) throw new Error('append failed');
          }),
        log: (message): void => {
          lines.push(message);
        },
        warn: (message): void => {
          lines.push(message);
        },
        now: (): string => '2026-07-30T00:00:06.000Z'
      },
      adopted,
      'bench',
      benchKey,
      'state-change-only'
    );
    return lines;
  };

  const successfulBenchCoverageEvents = await benchCoverageEvents(false);

  const failedBenchCoverageEvents = await benchCoverageEvents(true);

  assert(
    successfulBenchCoverageEvents[0] === failedBenchCoverageEvents[0] &&
      successfulBenchCoverageEvents[0]?.includes('fixture bench narration'),
    `expected bench narration to remain byte-identical across diagnostics append outcomes, got ${successfulBenchCoverageEvents.join('|')} / ${failedBenchCoverageEvents.join('|')}`
  );

  assert(
    failedBenchCoverageEvents[1]?.includes('diagnostics append failed') &&
      failedBenchCoverageEvents[1]?.includes('diag=unavailable'),
    `expected coverage append failure to degrade through the existing unavailable path, got ${failedBenchCoverageEvents.join('|')}`
  );
}
export type DiagnosticsRecordSelfTestContext = Awaited<ReturnType<typeof runRecordDiagnosticsSelfTests>>;
