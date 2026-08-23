#!/usr/bin/env bun

import * as path from 'path';
import type { SessionLockEvidence } from '../../adoption-lock-policy';
import { selectDriverEvidence } from '../../adoption-lock-policy';
import { maxDiagnosticsReferenceNumber, parseCurrentDiagnosticsRunEvidence } from '../../diagnostics-boundaries';
import { normalizeFilesystemPath } from '../../pair-discovery';
import { assert } from '../../test-harness';
import type { DiagnosticsSelfTestContext } from './narration-self-test';
import type { DiagnosticsRecordSelfTestContext } from './record-self-test';

export function runCurrentDiagnosticsSelfTests(
  shared: DiagnosticsSelfTestContext,
  records: DiagnosticsRecordSelfTestContext
): void {
  const selections = assertCurrentRunSelections(shared.root);
  assertCurrentRunEvidence(selections, records);
  assertMaximumReferenceRecovery(shared.diagnosticsPath, records);
}

// Lock evidence replaces the pane/tab topology the selection used to key on: an owner is this
// repository's driver only when it is live and its recorded exec root is this control root.
function lockEvidence(
  startedAt = '2026-07-30T00:00:00.000Z',
  execRoot: string | null = null,
  root = '',
  diagnosticsRunId: string | null = null
): Extract<SessionLockEvidence, { kind: 'live' }> {
  return {
    kind: 'live',
    owner: {
      pid: 90964,
      startedAt,
      sessionName: 'fixture',
      socketPath: 'socket',
      workspaceId: 'workspace-1',
      execRoot: execRoot ?? normalizeFilesystemPath(root),
      diagnosticsRunId,
      pairHostKind: 'watch',
      paneId: 'pane-driver',
      ownership: { kind: 'operator-shell-owned' }
    }
  };
}

function assertCurrentRunSelections(root: string) {
  const currentRunSelection = selectDriverEvidence(lockEvidence('2026-07-30T00:00:00.000Z', null, root), root, [
    path.join(root, '20260730T000000000Z-0000090964.jsonl')
  ]);

  assert(
    currentRunSelection.kind === 'matched' && currentRunSelection.match.pid === 90964,
    `expected current-run selection for the live lock owner, got ${JSON.stringify(currentRunSelection)}`
  );

  const completedRetainedSelection = selectDriverEvidence(lockEvidence('2026-07-30T00:00:00.000Z', null, root), root, [
    path.join(root, '20260729T235959999Z-0000090964.jsonl'),
    path.join(root, '20260730T000000000Z-0000090964.jsonl')
  ]);

  assert(
    completedRetainedSelection.kind === 'matched' &&
      completedRetainedSelection.match.runId === '20260730T000000000Z-0000090964' &&
      completedRetainedSelection.match.filePath.endsWith('20260730T000000000Z-0000090964.jsonl'),
    `expected current-run selection to exclude completed retained runs, got ${JSON.stringify(completedRetainedSelection)}`
  );

  const pidReuseSelection = selectDriverEvidence(lockEvidence('2026-07-31T00:00:00.000Z', null, root), root, [
    path.join(root, '20260730T000000000Z-0000090964.jsonl'),
    path.join(root, '20260731T000000000Z-0000090964.jsonl')
  ]);

  assert(
    pidReuseSelection.kind === 'matched' && pidReuseSelection.match.runId === '20260731T000000000Z-0000090964',
    `expected current-run selection to disambiguate PID reuse by run start identity, got ${JSON.stringify(pidReuseSelection)}`
  );

  const missingAfterPidReuse = selectDriverEvidence(lockEvidence('2026-07-31T00:00:00.000Z', null, root), root, [
    path.join(root, '20260730T000000000Z-0000090964.jsonl')
  ]);

  assert(
    missingAfterPidReuse.kind === 'degraded' && missingAfterPidReuse.reason === 'diagnostics-run-missing',
    'expected a missing current diagnostics file after PID reuse to degrade instead of selecting the retained run'
  );

  const workerReloadSelection = selectDriverEvidence(lockEvidence('2026-07-31T00:00:00.000Z', null, root), root, [
    path.join(root, '20260729T235959999Z-0000090964.jsonl'),
    path.join(root, '20260731T000000000Z-0000090964.jsonl')
  ]);

  assert(
    workerReloadSelection.kind === 'matched' && workerReloadSelection.match.runId === '20260731T000000000Z-0000090964',
    `expected worker reload to keep the current diagnostics run selection stable, got ${JSON.stringify(workerReloadSelection)}`
  );

  const pidMismatchSelection = selectDriverEvidence(lockEvidence('2026-07-30T00:00:00.000Z', null, root), root, [
    path.join(root, '20260730T000000000Z-0000090965.jsonl')
  ]);

  assert(
    pidMismatchSelection.kind === 'degraded' && pidMismatchSelection.reason === 'diagnostics-run-pid-mismatch',
    'expected diagnostics PID mismatch to degrade current-run evidence'
  );
  assertDeclaredRunSelections(root);
  assertNonLiveOwnerSelections(root);
  return { completedRetainedSelection, currentRunSelection, pidReuseSelection, workerReloadSelection };
}

// A supervisor names the journal with its own pid while the worker owns the lock, so the owner's
// declared run id must resolve the journal without any pid agreement.
function assertDeclaredRunSelections(root: string): void {
  const declaredRunSelection = selectDriverEvidence(
    lockEvidence('2026-07-30T00:00:00.000Z', null, root, '20260730T000000000Z-0000090965'),
    root,
    [path.join(root, '20260730T000000000Z-0000090965.jsonl')]
  );

  assert(
    declaredRunSelection.kind === 'matched' &&
      declaredRunSelection.match.runId === '20260730T000000000Z-0000090965' &&
      declaredRunSelection.match.pid === 90964,
    `expected an owner-declared run id to match a supervisor-named journal despite the worker pid, got ${JSON.stringify(declaredRunSelection)}`
  );

  const declaredRunMissingSelection = selectDriverEvidence(
    lockEvidence('2026-07-30T00:00:00.000Z', null, root, '20260730T000000000Z-0000090965'),
    root,
    [path.join(root, '20260730T000000000Z-0000090964.jsonl')]
  );

  assert(
    declaredRunMissingSelection.kind === 'degraded' && declaredRunMissingSelection.reason === 'diagnostics-run-missing',
    'expected a declared run id with no matching journal to degrade as missing instead of falling back to pid matching'
  );
}

// Every owner state that is not a live owner of this control root reads as an absent driver, which
// is what the observer turns into `kind: 'absent'`.
function assertNonLiveOwnerSelections(root: string): void {
  const livePaths = [path.join(root, '20260730T000000000Z-0000090964.jsonl')];
  for (const absentEvidence of [
    { kind: 'absent' },
    { kind: 'unreadable' },
    { kind: 'legacy' },
    { kind: 'stale', owner: lockEvidence('2026-07-30T00:00:00.000Z', null, root).owner }
  ] as const) {
    const absentSelection = selectDriverEvidence(absentEvidence, root, livePaths);
    assert(
      absentSelection.kind === 'degraded' && absentSelection.reason === 'watch-process-missing',
      `expected ${absentEvidence.kind} lock evidence to read as an absent driver, got ${JSON.stringify(absentSelection)}`
    );
  }

  const foreignRootSelection = selectDriverEvidence(
    lockEvidence('2026-07-30T00:00:00.000Z', normalizeFilesystemPath(path.join(root, 'other-repo'))),
    root,
    livePaths
  );

  assert(
    foreignRootSelection.kind === 'degraded' && foreignRootSelection.reason === 'watch-process-missing',
    `expected a live driver owned by another control root to read as absent here, got ${JSON.stringify(foreignRootSelection)}`
  );
}

function assertCurrentRunEvidence(
  selections: ReturnType<typeof assertCurrentRunSelections>,
  records: DiagnosticsRecordSelfTestContext
): void {
  const { benchCoverageRecord, resumeCoverageRecord } = records;
  const { completedRetainedSelection, currentRunSelection, pidReuseSelection, workerReloadSelection } = selections;
  assert(currentRunSelection.kind === 'matched', 'expected matched current-run selection');
  const validRaw = `${JSON.stringify(benchCoverageRecord)}\n${JSON.stringify(resumeCoverageRecord)}\n`;
  const currentRunEvidence = parseCurrentDiagnosticsRunEvidence(currentRunSelection.match, validRaw);
  assert(
    currentRunEvidence.kind === 'records' &&
      currentRunEvidence.records.length === 2 &&
      'kind' in currentRunEvidence.records[0] &&
      currentRunEvidence.records[0].kind === 'bench' &&
      'kind' in currentRunEvidence.records[1] &&
      currentRunEvidence.records[1].kind === 'resume',
    'expected bounded current-run diagnostics parsing'
  );
  assertDegradedEvidence(currentRunSelection.match, null, 'diagnostics-unavailable');
  assertDegradedEvidence(currentRunSelection.match, validRaw, 'diagnostics-overflow', 1);
  assertDegradedEvidence(
    currentRunSelection.match,
    `${JSON.stringify(benchCoverageRecord)}\n{bad-json\n`,
    'diagnostics-malformed'
  );
  assert(completedRetainedSelection.kind === 'matched', 'expected matched retained selection');
  assertDegradedEvidence(completedRetainedSelection.match, null, 'diagnostics-unavailable');
  assert(pidReuseSelection.kind === 'matched', 'expected matched PID reuse selection');
  assertDegradedEvidence(pidReuseSelection.match, '{bad-json\n', 'diagnostics-malformed');
  assert(workerReloadSelection.kind === 'matched', 'expected matched worker reload selection');
  assertDegradedEvidence(workerReloadSelection.match, validRaw, 'diagnostics-overflow', 1);
}

type DiagnosticsMatch = Extract<ReturnType<typeof selectDriverEvidence>, { kind: 'matched' }>['match'];

function assertDegradedEvidence(
  match: DiagnosticsMatch,
  raw: string | null,
  reason: 'diagnostics-unavailable' | 'diagnostics-overflow' | 'diagnostics-malformed',
  maxRecords?: number
): void {
  const evidence = parseCurrentDiagnosticsRunEvidence(match, raw, maxRecords);
  assert(evidence.kind === 'degraded' && evidence.reason === reason, `expected ${reason} diagnostics degradation`);
}

function assertMaximumReferenceRecovery(diagnosticsPath: string, records: DiagnosticsRecordSelfTestContext): void {
  const { invariantRecord, parsedRecord } = records;
  assert(
    maxDiagnosticsReferenceNumber(
      `${JSON.stringify({ ...parsedRecord, reference: 'd2' })}\n${JSON.stringify({ ...parsedRecord, reference: 'd9' })}\n`,
      diagnosticsPath
    ) === 9,
    'expected maximum diagnostics reference recovery'
  );

  assert(
    maxDiagnosticsReferenceNumber(
      `${JSON.stringify({ ...parsedRecord, reference: 'd2' })}\n${JSON.stringify({ ...invariantRecord, reference: 'd10' })}\n`,
      diagnosticsPath
    ) === 10,
    'expected command-then-invariant diagnostics reference recovery'
  );

  assert(
    maxDiagnosticsReferenceNumber(
      `${JSON.stringify({ ...invariantRecord, reference: 'd11' })}\n${JSON.stringify({ ...parsedRecord, reference: 'd3' })}\n`,
      diagnosticsPath
    ) === 11,
    'expected invariant-then-command diagnostics reference recovery'
  );
}
