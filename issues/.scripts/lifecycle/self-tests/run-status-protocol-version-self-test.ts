#!/usr/bin/env bun

import { RUN_STATUS_PROTOCOL_V2, RUN_STATUS_PROTOCOL_V4, RUN_STATUS_PROTOCOL_V5 } from '../lifecycle-model';
import type { RunStatusJudgeContext, RunStatusRecords, RunStatusVerdict } from '../run-status-model';
import { formatYaml } from '../config-state-codec';
import { assert } from '../repository-discovery';
import { createVersionedRunStatus, judgeRunStatus } from '../run-status-store';
import { runStatusToYamlMap } from '../merge-status-reconciliation';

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
  for (const entry of v4Fixtures) {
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
      raw: 'protocol: completion-records/v6\nnext_step: planning.position.a\nrecords: {}\n',
      context: statusContext,
      verdict: 'unsupported-future',
      remedy: 'restart-or-redeploy-stale-reader'
    }
  ];
  for (const entry of v5Fixtures) {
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
