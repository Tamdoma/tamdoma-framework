#!/usr/bin/env bun

import { renderPairFile } from '../../adoption-lock-policy';
import type { MemoryLockStore } from '../../adoption-self-test';
import { memoryLockEffects } from '../../adoption-self-test';
import type { HostEffects } from '../../connector-contract';
import { refreshPairRecordEvidence } from '../../pair-adoption';
import {
  mergeDriverPairFileUpdate,
  mergeDriverPairRecord,
  pairFileReleased,
  releasePairFile
} from '../../pair-file-codec';
import type { PairFile } from '../../postcondition-policy';
import { pairRecordLocation } from '../../postcondition-policy';
import { createOperationalState } from '../../reconciliation-scheduler';
import { assert, assertRejects } from '../../test-harness';
import type { TranscriptSource } from '../../transcript-policy';
import type { RepairChecklistSelfTestContext } from './self-test-context';
export async function runRefreshRepairSelfTests(context: RepairChecklistSelfTestContext): Promise<void> {
  await assertQueuedRefresh(context);
  assertRecordMerges(context.records);
  await assertCandidateRefresh(context);
}

async function assertQueuedRefresh(context: RepairChecklistSelfTestContext): Promise<void> {
  const { mergeEffects, mergeStore, observation, pairPath, records, target } = context;

  const mergeOperational = createOperationalState();

  let releaseWrite: (() => void) | undefined;

  mergeOperational.pairFileWrites.set(
    pairPath,
    new Promise((resolve) => {
      releaseWrite = resolve;
    })
  );

  const refreshedPromise = refreshPairRecordEvidence({
    target,
    pairPath,
    pairFile: records,
    observation,
    effects: mergeEffects,
    operational: mergeOperational
  });

  mergeStore.files.set(
    pairPath,
    renderPairFile({
      a: { ...records.a, session_id: 'claude-session-3', model: 'claude-newer', released: true },
      b: { ...records.b, model: 'peer-newer' }
    })
  );

  releaseWrite?.();

  const refreshed = await refreshedPromise;

  assert(
    'a' in refreshed &&
      refreshed.a.session_id === 'claude-session-3' &&
      'model' in refreshed.a &&
      refreshed.a.model === 'claude-newer',
    'expected queued refresh merge to preserve newer same-slot driver facts'
  );

  assert(
    'b' in refreshed && 'model' in refreshed.b && refreshed.b.model === 'peer-newer' && refreshed.a.released === true,
    'expected queued refresh merge to preserve peer and release facts'
  );
}

function assertRecordMerges(records: RepairChecklistSelfTestContext['records']): void {
  const concurrentAdoption = mergeDriverPairFileUpdate(
    { a: { ...records.a, model: 'consultant-current', released: true }, b: records.b },
    {},
    records
  );

  assert(
    'model' in concurrentAdoption.a &&
      concurrentAdoption.a.model === 'consultant-current' &&
      pairRecordLocation(concurrentAdoption.a)?.pane_id === 'pane-a' &&
      concurrentAdoption.a.released === true,
    'expected an interleaved adoption merge to preserve the freshest concurrent model and release facts alongside the driver binding'
  );

  const rolledSession = mergeDriverPairRecord({
    base: { ...records.a, session_id: 'claude-session-1', model: 'claude-model-1' },
    current: { ...records.a, session_id: 'claude-session-1', model: 'claude-model-3' },
    next: { ...records.a, session_id: 'claude-session-2', model: 'claude-model-2' },
    slot: 'a'
  });

  assert(
    'model' in rolledSession &&
      rolledSession.session_id === 'claude-session-2' &&
      rolledSession.model === 'claude-model-2',
    'expected a corroborated driver session/model roll to survive an independent stale-session consultant model refresh'
  );

  const completedBootstrap = mergeDriverPairRecord({
    base: {
      runtime: 'pi',
      tab_id: 'tab-1',
      workspace_id: 'workspace-1',
      pane_id: 'pane-b',
      session_id: 'pi-session-2',
      bootstrap_pending: true,
      role: 'implementer'
    },
    current: {
      runtime: 'pi',
      tab_id: 'tab-1',
      workspace_id: 'workspace-1',
      pane_id: 'pane-b',
      session_id: 'pi-session-2',
      bootstrap_pending: true,
      context_skip_consumed: true,
      role: 'implementer'
    },
    next: {
      runtime: 'pi',
      tab_id: 'tab-1',
      workspace_id: 'workspace-1',
      pane_id: 'pane-b',
      session_id: 'pi-session-2',
      model: 'gpt-5.6-roll',
      role: 'implementer'
    },
    slot: 'b'
  });

  assert(
    'model' in completedBootstrap &&
      completedBootstrap.session_id === 'pi-session-2' &&
      completedBootstrap.model === 'gpt-5.6-roll' &&
      !('context_skip_consumed' in completedBootstrap),
    'expected same-session corroborated model evidence to complete bootstrap state without preserving stale bootstrap context markers'
  );

  const releasedRecords = releasePairFile(records) as Required<PairFile>;

  const clearedRelease = mergeDriverPairFileUpdate(releasedRecords, releasedRecords, records);

  assert(
    !pairFileReleased(clearedRelease),
    'expected an explicit readoption update to clear the release marker from a fresh released base'
  );
}

async function assertCandidateRefresh(context: RepairChecklistSelfTestContext): Promise<void> {
  const { observation, pairPath, records, target } = context;
  const candidateOperational = createOperationalState();

  const candidateStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map([[pairPath, renderPairFile(records)]]),
    processStartedAt: new Map([[1, 'start']])
  };

  const candidateEffects: HostEffects = {
    ...memoryLockEffects('D:\\repo', 1, candidateStore),
    findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
  };

  await assertRejects(async (): Promise<void> => {
    await refreshPairRecordEvidence({
      target,
      pairPath,
      pairFile: records,
      observation: { ...observation, observedSessions: { a: 'claude-session-2', b: 'pi-session' } },
      effects: candidateEffects,
      operational: candidateOperational
    });
  }, 'new session without corroborating transcript evidence');

  const oldSession = await refreshPairRecordEvidence({
    target,
    pairPath,
    pairFile: records,
    observation: { ...observation, observedSessions: { a: 'claude-session', b: 'pi-session' } },
    effects: candidateEffects,
    operational: candidateOperational
  });

  assert(
    'a' in oldSession && oldSession.a.session_id === 'claude-session',
    'expected recorded-session observation to leave the durable session unchanged'
  );

  await assertRejects(async (): Promise<void> => {
    await refreshPairRecordEvidence({
      target,
      pairPath,
      pairFile: records,
      observation: { ...observation, observedSessions: { a: 'claude-session-2', b: 'pi-session' } },
      effects: candidateEffects,
      operational: candidateOperational
    });
  }, 'new session without corroborating transcript evidence');
}
