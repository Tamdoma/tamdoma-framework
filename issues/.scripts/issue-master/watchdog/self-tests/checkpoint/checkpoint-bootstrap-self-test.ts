#!/usr/bin/env bun

import { type PairFile } from '../../../../pair-orchestrator';
import { assert } from '../../watchdog-contract';
import type { CheckpointConsumerSelfTestContext } from './checkpoint-self-test-context';
import { checkpointSnapshotRaw } from './poll-cycle-fixtures';

async function assertUnchangedSession(context: CheckpointConsumerSelfTestContext): Promise<void> {
  const result = await context.runCase({
    records: context.noReadRecords,
    replacementSessionId: 'session-a1',
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: {
      kind: 'usage',
      usage: {
        model: 'claude-test',
        runtime: 'claude',
        sessionId: 'session-a',
        sourcePath: 'transcript.jsonl',
        tokens: 151
      }
    }
  });

  assert(
    result.counts.clear === 1 &&
      result.counts.merge === 0 &&
      result.state.trackers['issue:checkpoint-fixture|a']?.stage?.kind === 'failed-with-evidence',
    'expected unchanged post-clear session evidence to refuse adoption and successor delivery'
  );
}

async function assertBoundBootstrap(context: CheckpointConsumerSelfTestContext): Promise<void> {
  const bootstrapPairFile: Required<PairFile> = {
    ...context.basePairFile,
    a: {
      runtime: 'claude',
      tab_id: 'tab-checkpoint',
      workspace_id: 'ws',
      pane_id: 'pane-a',
      session_id: 'session-a1',
      bootstrap_pending: true,
      role: 'strategist'
    }
  };

  const result = await context.runCase({
    pairFile: bootstrapPairFile,
    records: context.noReadRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: { kind: 'bootstrap-pending' }
  });

  assert(
    result.state.trackers['issue:checkpoint-fixture|a']?.stage?.kind === 'checkpoint-observed' &&
      result.counts.clear === 0,
    'expected authoritative bootstrap evidence to consume as proven fresh'
  );
}

async function assertUnprovenBootstrap(context: CheckpointConsumerSelfTestContext): Promise<void> {
  const result = await context.runCase({
    records: context.noReadRecords,
    snapshot: checkpointSnapshotRaw(context.root, {}),
    transcript: { kind: 'bootstrap-pending' }
  });

  assert(
    result.state.trackers['issue:checkpoint-fixture|a']?.stage?.kind === 'failed-with-evidence' &&
      result.counts.clear === 0,
    'expected unproven bootstrap evidence to refuse without clear'
  );
}

export async function runCheckpointBootstrapSelfTests(context: CheckpointConsumerSelfTestContext): Promise<void> {
  await assertUnchangedSession(context);
  await assertBoundBootstrap(context);
  await assertUnprovenBootstrap(context);
}
