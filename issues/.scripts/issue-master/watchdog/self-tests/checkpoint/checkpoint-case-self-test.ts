#!/usr/bin/env bun

import {
  benchStateKey,
  fingerprintBenchStateKey,
  parseLifecycleStatusJson,
  targetKey,
  type TranscriptEvidence,
  type VersionedParsedRunStatus
} from '../../../../pair-orchestrator';
import { assert } from '../../watchdog-contract';
import type { CheckpointConsumerSelfTestContext } from './checkpoint-self-test-context';
import { checkpointSnapshotRaw, checkpointStatus } from './poll-cycle-fixtures';

function transcript(tokens: number): TranscriptEvidence {
  return {
    kind: 'usage',
    usage: { model: 'claude-test', runtime: 'claude', sessionId: 'session-a', sourcePath: 'transcript.jsonl', tokens }
  };
}

function parsedStatus(context: CheckpointConsumerSelfTestContext): VersionedParsedRunStatus {
  const parsed = parseLifecycleStatusJson(
    JSON.stringify(checkpointStatus(context.noReadRecords, 'operator.answers.wait')),
    'checkpoint case status'
  );
  if (!('statusState' in parsed) || parsed.statusState !== 'present')
    throw new Error('Expected present checkpoint status');
  return parsed.status;
}

async function assertRuntimeAndStatusGates(context: CheckpointConsumerSelfTestContext): Promise<void> {
  const piCase = await context.runCase({
    records: context.noReadRecords,
    snapshot: checkpointSnapshotRaw(context.root, { runtime: 'pi' }),
    transcript: transcript(200)
  });
  assert(
    piCase.counts.config === 0 &&
      piCase.counts.transcript === 0 &&
      piCase.counts.clear === 0 &&
      piCase.counts.paneRead === 0,
    'expected Pi checkpoint candidate to avoid config, transcript, and transport reads'
  );
  const working = await context.runCase({
    records: context.noReadRecords,
    snapshot: checkpointSnapshotRaw(context.root, { status: 'working' }),
    transcript: transcript(200)
  });
  assert(
    working.counts.config === 0 &&
      working.counts.transcript === 0 &&
      working.counts.clear === 0 &&
      working.counts.paneRead === 0,
    'expected unsettled checkpoint candidate to avoid config, transcript, and transport reads'
  );
}

async function assertPendingDeliveryGate(context: CheckpointConsumerSelfTestContext): Promise<void> {
  const result = await context.runCase({
    records: context.noReadRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: transcript(200),
    transport: {
      actionFingerprint: 'pending',
      committedAt: '2026-08-01T00:00:00.000Z',
      kind: 'committed',
      prompt: '/pending',
      reason: 'run-status'
    }
  });
  assert(
    result.counts.config === 0 &&
      result.counts.transcript === 0 &&
      result.counts.clear === 0 &&
      result.counts.paneRead === 0,
    'expected pending delivery to gate before config, transcript, and transport reads'
  );
}

async function assertDriverGates(context: CheckpointConsumerSelfTestContext): Promise<void> {
  const degraded = await context.runCase({
    driver: {
      coverage: [],
      outcomes: [],
      cursor: null,
      kind: 'degraded',
      pid: null,
      reason: 'diagnostics-malformed',
      runId: null
    },
    records: context.noReadRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: transcript(200)
  });
  assert(
    degraded.counts.config === 0 &&
      degraded.counts.transcript === 0 &&
      degraded.counts.clear === 0 &&
      degraded.state.trackers['issue:checkpoint-fixture|a']?.observedRecords.length === 0,
    'expected degraded driver to defer without consuming the fingerprint'
  );
  const benchFingerprint = fingerprintBenchStateKey(
    benchStateKey({
      artifacts: context.liveCoverageArtifacts,
      pair: context.pair,
      phase: context.target.phase,
      status: parsedStatus(context)
    })
  );
  const live = await context.runCase({
    driver: {
      coverage: [
        {
          benchStateKeyFingerprint: benchFingerprint,
          reference: 'd1',
          resumePolicy: 'pending-owner',
          targetKey: targetKey(context.targetRef)
        }
      ],
      outcomes: [],
      cursor: null,
      kind: 'live',
      pid: 1,
      runId: 'run'
    },
    records: context.noReadRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: transcript(200)
  });
  assert(
    live.counts.config === 0 &&
      live.counts.transcript === 0 &&
      live.counts.clear === 0 &&
      live.state.trackers['issue:checkpoint-fixture|a']?.observedRecords.length === 0,
    'expected live driver coverage to defer without consuming the fingerprint'
  );
}

async function assertDefaultThreshold(context: CheckpointConsumerSelfTestContext): Promise<void> {
  const below = await context.runCase({
    records: context.noReadRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: transcript(149)
  });
  assert(below.counts.config === 1, 'expected below-threshold config read');
  assert(below.counts.transcript === 1, 'expected below-threshold transcript read');
  assert(below.counts.clear === 0, 'expected below-threshold clear no-op');
  assert(
    below.state.trackers['issue:checkpoint-fixture|a']?.stage?.kind === 'checkpoint-observed',
    'expected below-threshold checkpoint observation'
  );
  const equal = await context.runCase({
    records: context.noReadRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: transcript(150)
  });
  assert(equal.counts.clear === 1, 'expected threshold equality clear');
  assert(equal.counts.merge === 1, 'expected threshold equality merge');
  assert(
    equal.state.trackers['issue:checkpoint-fixture|a']?.stage?.kind === 'no-successor',
    `expected threshold equality to reconcile once: ${JSON.stringify({ counts: equal.counts, stage: equal.state.trackers['issue:checkpoint-fixture|a']?.stage })}`
  );
  const above = await context.runCase({
    records: context.noReadRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: transcript(151)
  });
  assert(above.counts.clear === 1 && above.counts.merge === 1, 'expected above-threshold checkpoint to clear once');
}

export async function runCheckpointConsumerCaseSelfTests(context: CheckpointConsumerSelfTestContext): Promise<void> {
  await assertRuntimeAndStatusGates(context);
  await assertPendingDeliveryGate(context);
  await assertDriverGates(context);
  await assertDefaultThreshold(context);
}
