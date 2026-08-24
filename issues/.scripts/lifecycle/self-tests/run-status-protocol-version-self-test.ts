#!/usr/bin/env bun

import {
  RUN_STATUS_PROTOCOL_V2,
  RUN_STATUS_PROTOCOL_V4,
  RUN_STATUS_PROTOCOL_V5,
  RUN_STATUS_PROTOCOL_V6
} from '../lifecycle-model';
import type { RunStatusJudgeContext, RunStatusRecords, RunStatusVerdict } from '../run-status-model';
import { formatYaml } from '../config-state-codec';
import { assert } from '../repository-discovery';
import { createVersionedRunStatus, judgeRunStatus } from '../run-status-store';
import { runStatusToYamlMap } from '../merge-status-reconciliation';
import { frozenV5ReaderVerdict } from './run-status-fixtures';

interface VerdictFixture {
  label: string;
  raw: string;
  context: RunStatusJudgeContext;
  verdict: RunStatusVerdict['verdict'];
  remedy: RunStatusVerdict['remedy']['action'];
}

export function runRunStatusProtocolVersionSelfTests(): void {
  runProtocolV4SelfTests();
  runProtocolV5SelfTests();
  runProtocolV6SelfTests();
}

function assertVerdictFixtures(fixtures: readonly VerdictFixture[]): void {
  for (const entry of fixtures) {
    const verdict = judgeRunStatus(entry.raw, 'issues/open/status-standalone/run-status.yaml', entry.context);
    assert(
      verdict.verdict === entry.verdict,
      `expected ${entry.label} to judge ${entry.verdict}, got ${verdict.verdict}`
    );
    assert(
      verdict.remedy.action === entry.remedy,
      `expected ${entry.label} remedy ${entry.remedy}, got ${verdict.remedy.action}`
    );
  }
}

// W7: the version bump that carries the implementation rebuttal gate's classification record.
// The version is a feature marker, not a running counter — a status only reaches v4 once it records
// something the older vocabulary has no word for — and a reader that predates v4 must answer such a
// file with `unsupported-future` (redeploy) rather than `malformed` (halt and escalate).
function runProtocolV4SelfTests(): void {
  const statusContext: RunStatusJudgeContext = {
    phase: 'I-draft',
    stateFilePath: 'issues/open/status-standalone/state.yaml'
  };
  const positions: RunStatusRecords = {
    'implementation.position.a': 'complete',
    'implementation.position.b': 'complete'
  };
  assert(
    createVersionedRunStatus('implementation.rebuttal.round1.classify', positions, undefined).protocol ===
      RUN_STATUS_PROTOCOL_V2,
    'expected a status without a v4-only record to stay on v2'
  );
  const gated = createVersionedRunStatus(
    'implementation.synthesize',
    { ...positions, 'implementation.rebuttal.round1.classify': 'not-required' },
    undefined
  );
  assert(gated.protocol === RUN_STATUS_PROTOCOL_V4, 'expected the rebuttal gate record to raise the status to v4');
  assert(
    judgeRunStatus(
      formatYaml(runStatusToYamlMap(gated)),
      'issues/open/status-standalone/run-status.yaml',
      statusContext
    ).verdict === 'current',
    'expected a v4 status to read as current'
  );
  const v4Fixtures: VerdictFixture[] = [
    {
      label: 'v4-only-key-inside-v2',
      raw: 'protocol: completion-records/v2\nnext_step: implementation.synthesize\nrecords:\n  implementation.rebuttal.round1.classify: not-required\n',
      context: statusContext,
      verdict: 'malformed',
      remedy: 'halt-and-escalate'
    },
    {
      label: 'v5-only-key-inside-v4',
      raw: 'protocol: completion-records/v4\nnext_step: implementation.synthesize\nrecords:\n  unified.position.a: complete\n',
      context: statusContext,
      verdict: 'malformed',
      remedy: 'halt-and-escalate'
    }
  ];
  assertVerdictFixtures(v4Fixtures);
}

// W8: the version bump that carries the unified-lane record vocabulary. Same contract as v4 — a
// feature marker, not a counter — so a split-lane target never leaves the version it was already on.
function runProtocolV5SelfTests(): void {
  const statusContext: RunStatusJudgeContext = {
    phase: 'P-draft',
    stateFilePath: 'issues/open/status-standalone/state.yaml'
  };
  const unified = createVersionedRunStatus(
    'unified.rebuttal.a',
    { 'unified.position.a': 'complete', 'unified.position.b': 'complete' },
    undefined
  );
  assert(unified.protocol === RUN_STATUS_PROTOCOL_V5, 'expected a unified-lane record to raise the status to v5');
  assert(
    judgeRunStatus(
      formatYaml(runStatusToYamlMap(unified)),
      'issues/open/status-standalone/run-status.yaml',
      statusContext
    ).verdict === 'current',
    'expected a v5 status to read as current'
  );
  const v5Fixtures: VerdictFixture[] = [
    {
      label: 'v5-only-key-inside-v2',
      raw: 'protocol: completion-records/v2\nnext_step: unified.rebuttal.a\nrecords:\n  unified.position.a: complete\n',
      context: statusContext,
      verdict: 'malformed',
      remedy: 'halt-and-escalate'
    },
    {
      label: 'successor-protocol-stops-a-stale-reader',
      raw: 'protocol: completion-records/v10\nnext_step: planning.position.a\nrecords: {}\n',
      context: statusContext,
      verdict: 'unsupported-future',
      remedy: 'restart-or-redeploy-stale-reader'
    }
  ];
  assertVerdictFixtures(v5Fixtures);
}

// W2: the version bump that carries the alignment vocabulary. Same contract again — a status reaches
// v6 only by recording an alignment verdict, and the version is what makes a stale reader answer
// `unsupported-future` (redeploy) instead of `malformed` (halt and escalate).
function runProtocolV6SelfTests(): void {
  const statusContext: RunStatusJudgeContext = {
    phase: 'P-draft',
    stateFilePath: 'issues/open/status-standalone/state.yaml'
  };
  const positions: RunStatusRecords = {
    'planning.position.a': 'complete',
    'planning.position.b': 'complete'
  };
  assert(
    createVersionedRunStatus('planning.align', positions, undefined).protocol === RUN_STATUS_PROTOCOL_V2,
    'expected a status without an alignment record to stay on v2'
  );
  const aligned = createVersionedRunStatus(
    'planning.synthesize',
    { ...positions, 'planning.align': 'agree' },
    undefined
  );
  assert(aligned.protocol === RUN_STATUS_PROTOCOL_V6, 'expected the alignment record to raise the status to v6');
  const alignedRaw = formatYaml(runStatusToYamlMap(aligned));
  assert(
    judgeRunStatus(alignedRaw, 'issues/open/status-standalone/run-status.yaml', statusContext).verdict === 'current',
    'expected a v6 status to read as current'
  );
  assert(
    frozenV5ReaderVerdict(alignedRaw, 'issues/open/status-standalone/run-status.yaml') === 'unsupported-future',
    'expected a reader frozen at v5 to refuse a real v6 alignment status as unsupported-future'
  );
  // W5 adds a key to v6 rather than opening v7, on v6's own terms: the estimate raises the file the
  // same way an alignment record does, and a reader frozen at v5 answers `unsupported-future` for it.
  const overlapped = createVersionedRunStatus(
    'planning.synthesize',
    { ...positions, 'check.overlap': 'insufficient' },
    undefined
  );
  assert(
    overlapped.protocol === RUN_STATUS_PROTOCOL_V6,
    'expected the overlap record to raise the status to v6 without opening a new protocol'
  );
  const overlappedRaw = formatYaml(runStatusToYamlMap(overlapped));
  assert(
    judgeRunStatus(overlappedRaw, 'issues/open/status-standalone/run-status.yaml', statusContext).verdict === 'current',
    'expected a v6 status carrying the overlap record to read as current'
  );
  assert(
    frozenV5ReaderVerdict(overlappedRaw, 'issues/open/status-standalone/run-status.yaml') === 'unsupported-future',
    'expected a reader frozen at v5 to answer unsupported-future for the overlap record, never malformed'
  );
  assertVerdictFixtures([
    {
      label: 'v6-only-overlap-key-inside-v5',
      raw: 'protocol: completion-records/v5\nnext_step: repair.execute\nrecords:\n  check.overlap: insufficient\n',
      context: statusContext,
      verdict: 'malformed',
      remedy: 'halt-and-escalate'
    },
    {
      label: 'v6-only-key-inside-v5',
      raw: 'protocol: completion-records/v5\nnext_step: unified.synthesize\nrecords:\n  unified.align: agree\n',
      context: statusContext,
      verdict: 'malformed',
      remedy: 'halt-and-escalate'
    },
    {
      label: 'v6-only-key-inside-v2',
      raw: 'protocol: completion-records/v2\nnext_step: planning.synthesize\nrecords:\n  planning.align: agree\n',
      context: statusContext,
      verdict: 'malformed',
      remedy: 'halt-and-escalate'
    },
    // The current reader also stops at an unknown successor protocol before parsing its records.
    {
      label: 'successor-protocol-outranks-an-unparseable-record-set',
      raw: 'protocol: completion-records/v10\nnext_step: unified.synthesize\nrecords:\n  unified.align: agree\n  unified.v10-only: whatever\n',
      context: statusContext,
      verdict: 'unsupported-future',
      remedy: 'restart-or-redeploy-stale-reader'
    }
  ]);
}
