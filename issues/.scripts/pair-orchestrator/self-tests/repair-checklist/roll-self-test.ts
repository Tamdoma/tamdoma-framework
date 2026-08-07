#!/usr/bin/env bun

import * as path from 'path';
import { activePairTargetRef } from '../../adoption-evidence';
import { renderPairFile } from '../../adoption-lock-policy';
import type { MemoryLockStore } from '../../adoption-self-test';
import { memoryLockEffects } from '../../adoption-self-test';
import type {
  CommandRequest,
  PaneLayoutObservation,
  PaneListEntry,
  RefusalClass,
  SessionSnapshot
} from '../../command-boundaries';
import type { HostEffects } from '../../connector-contract';
import type { CommandResult } from '../../diagnostics-rendering';
import type { RuntimeKind } from '../../driver-model';
import { baseArtifactByPath, piTranscriptFixture } from '../../historical-bootstrap-fixtures';
import { transcriptTurnEvidenceForPane } from '../../pair-adoption';
import {
  boundLayoutFixture,
  boundPairFileFixture,
  claudeTranscriptFixture,
  declaredTargetFixture,
  emptyComposerFixture,
  paneListFixture,
  targetPhaseJson,
  targetStatusJson
} from '../../pair-binding-self-test';
import type { DiscoveredPair } from '../../pair-discovery';
import { parsePairFile } from '../../pair-file-codec';
import type { AdoptedPair, PairFile } from '../../postcondition-policy';
import { validateTemplates } from '../../prompt-templates';
import { pendingDeliveryKey } from '../../reconciliation-contract';
import { createOperationalState } from '../../reconciliation-scheduler';
import type { DriveAction } from '../../reducer-model';
import { parseArtifactState } from '../../reducer-model';
import { baseArtifactSources, statusFixture, templateConfig } from '../../self-test-fixtures';
import { assert, assertRefusalAsync, reconcileRepositoryFixtureOnce } from '../../test-harness';
import { runMalformedTranscriptIsolationSelfTests } from '../../transcript-isolation-self-test';
import type { PostconditionCapture, TranscriptSource } from '../../transcript-policy';
import type { RepairChecklistSelfTestContext } from './self-test-context';
export async function runRollRepairSelfTests(
  context: RepairChecklistSelfTestContext,
  covered: Set<RefusalClass>,
  implementationEffects: HostEffects
): Promise<void> {
  await assertPendingRollPreserved();
  await assertMalformedTranscriptRefusals(context.pair, implementationEffects);
  await runMalformedTranscriptIsolationSelfTests();
  void covered;
}

function createPendingRollFixture() {
  const pendingActionFixture: DriveAction = {
    kind: 'standard',
    id: 'implementation-execute',
    slot: 'b',
    semanticKey: 'implementation_execute'
  };

  const pendingBefore: PostconditionCapture = {
    phase: 'I-ready',
    status: statusFixture('implementation.execute'),
    artifacts: parseArtifactState(baseArtifactSources(), statusFixture('implementation.execute'))
  };

  const pendingRollTarget = declaredTargetFixture('pending-roll');

  const pendingRollPairPath = path.join(pendingRollTarget.controlRoot, pendingRollTarget.pairFilePath);

  const pendingRollRecords = boundPairFileFixture({
    tabId: 'pending-roll-tab',
    aPane: 'pending-roll-a',
    bPane: 'pending-roll-b',
    bSession: 'pending-roll-old'
  });

  const pendingRollPair = pendingRollPairFixture(pendingRollRecords);

  const pendingRollAdopted: AdoptedPair = {
    pair: pendingRollPair,
    target: activePairTargetRef(pendingRollTarget),
    status: {
      slug: 'pending-roll',
      phase: 'I-ready',
      runStatusFilePath: 'issues/open/pending-roll/run-status.yaml',
      statusState: 'present',
      status: statusFixture('implementation.execute'),
      terminalSentence: 'fixture'
    },
    pairPath: pendingRollPairPath,
    released: false,
    identitySource: 'declared'
  };

  const pendingRollOperational = createOperationalState();

  const pendingRollKey = pendingDeliveryKey({
    adopted: pendingRollAdopted,
    action: pendingActionFixture,
    sessionId: pendingRollRecords.b.session_id,
    before: pendingBefore
  });

  pendingRollOperational.pendingDeliveries.set(pendingRollKey, {
    key: pendingRollKey,
    action: pendingActionFixture,
    sessionId: pendingRollRecords.b.session_id,
    beforeTurnSequence: 1,
    before: pendingBefore
  });

  const pendingRollStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map([[pendingRollPairPath, renderPairFile(pendingRollRecords)]]),
    processStartedAt: new Map([[1, 'start']])
  };
  return {
    pendingRollKey,
    pendingRollOperational,
    pendingRollPairPath,
    pendingRollRecords,
    pendingRollStore,
    pendingRollTarget
  };
}

function pendingRollPairFixture(pendingRollRecords: ReturnType<typeof boundPairFileFixture>): DiscoveredPair {
  return {
    tabId: 'pending-roll-tab',
    workspaceId: 'workspace-1',
    label: 'pending-roll',
    repoRoot: 'd:/repo',
    protocol: 0,
    version: 'pair.yaml',
    slots: {
      a: {
        slot: 'a',
        runtime: 'claude',
        sessionId: pendingRollRecords.a.session_id,
        status: 'idle',
        paneId: 'pending-roll-a',
        tabId: 'pending-roll-tab',
        workspaceId: 'workspace-1',
        cwd: 'd:/repo',
        rect: { x: 18, y: 1, width: 65, height: 38 }
      },
      b: {
        slot: 'b',
        runtime: 'pi',
        sessionId: pendingRollRecords.b.session_id,
        status: 'idle',
        paneId: 'pending-roll-b',
        tabId: 'pending-roll-tab',
        workspaceId: 'workspace-1',
        cwd: 'd:/repo',
        rect: { x: 83, y: 1, width: 64, height: 38 }
      }
    }
  };
}

async function assertPendingRollPreserved(): Promise<void> {
  const fixture = createPendingRollFixture();
  const { pendingRollOperational, pendingRollRecords, pendingRollStore, pendingRollTarget } = fixture;
  let pendingRollCommittedSends = 1;

  const pendingRollResult = await reconcileRepositoryFixtureOnce({
    config: templateConfig(),
    validation: validateTemplates(templateConfig()),
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector: {
      snapshot: (): Promise<SessionSnapshot> =>
        Promise.resolve().then(() => {
          throw new Error('unexpected snapshot');
        }),
      listPanes: (): Promise<readonly PaneListEntry[]> =>
        Promise.resolve().then(() =>
          paneListFixture({
            pairFile: pendingRollRecords,
            execRoot: 'D:\\repo',
            sessions: { a: pendingRollRecords.a.session_id, b: 'pending-roll-new' }
          })
        ),
      layout: (): Promise<PaneLayoutObservation> =>
        Promise.resolve().then(() =>
          boundLayoutFixture({ tabId: 'pending-roll-tab', aPane: 'pending-roll-a', bPane: 'pending-roll-b' })
        ),
      readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
      sendText: (): Promise<void> =>
        Promise.resolve().then(() => {
          pendingRollCommittedSends += 1;
        }),
      sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
      notify: (): Promise<void> => Promise.resolve().then(() => undefined)
    },
    effects: {
      ...memoryLockEffects('D:\\repo', 1, pendingRollStore),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          if (request.args.includes('pair-targets'))
            return { exitStatus: 0, stdout: JSON.stringify([pendingRollTarget]), stderr: '' };
          if (request.args.includes('phase'))
            return { exitStatus: 0, stdout: targetPhaseJson(pendingRollTarget, 'I-ready'), stderr: '' };
          if (request.args.includes('status-read'))
            return {
              exitStatus: 0,
              stdout: targetStatusJson(pendingRollTarget, 'I-ready', 'implementation.execute'),
              stderr: ''
            };
          throw new Error(`unexpected pending-roll command ${JSON.stringify(request)}`);
        }),
      readText: (filePath: string): Promise<string> =>
        Promise.resolve().then(() => pendingRollStore.files.get(filePath) ?? baseArtifactByPath(filePath)),
      fileExists: (filePath: string): Promise<boolean> =>
        Promise.resolve().then(() => pendingRollStore.files.has(filePath) || filePath.endsWith('.md')),
      findTranscript: (runtime: RuntimeKind, sessionId: string): Promise<TranscriptSource | undefined> =>
        Promise.resolve().then(() =>
          sessionId === 'pending-roll-new'
            ? undefined
            : {
                sourcePath: `${sessionId}.jsonl`,
                raw:
                  runtime === 'claude'
                    ? claudeTranscriptFixture(sessionId, {
                        inputTokens: 1_000,
                        cacheCreationInputTokens: 0,
                        cacheReadInputTokens: 0
                      })
                    : piTranscriptFixture(sessionId, { totalTokens: 1_000 })
              }
        )
    },
    operational: pendingRollOperational
  });
  assertPendingRollResult(fixture, pendingRollResult, pendingRollCommittedSends);
}

function assertPendingRollResult(
  fixture: ReturnType<typeof createPendingRollFixture>,
  pendingRollResult: string,
  pendingRollCommittedSends: number
): void {
  const { pendingRollKey, pendingRollOperational, pendingRollPairPath, pendingRollStore } = fixture;
  const pendingRollWritten = parsePairFile(
    pendingRollStore.files.get(pendingRollPairPath) ?? '',
    pendingRollPairPath
  ) as Required<PairFile>;

  assert(
    pendingRollResult === 'idle' && pendingRollCommittedSends === 1,
    'expected an already-committed pending delivery to remain exact-once during an uncorroborated raw session roll'
  );

  assert(
    pendingRollWritten.b.session_id === 'pending-roll-old' &&
      pendingRollOperational.pendingDeliveries.has(pendingRollKey),
    'expected the last trusted session and pending delivery to survive the evidence-pending roll'
  );
}

async function assertMalformedTranscriptRefusals(
  pair: DiscoveredPair,
  implementationEffects: HostEffects
): Promise<void> {
  for (const runtime of ['claude', 'pi'] as const) {
    await assertRefusalAsync(
      async (): Promise<void> => {
        await transcriptTurnEvidenceForPane(
          { ...pair.slots.b, runtime, sessionId: `${runtime}-session`, paneId: `pending-${runtime}` },
          {
            ...implementationEffects,
            findTranscript: (): Promise<TranscriptSource | undefined> =>
              Promise.resolve().then(() => ({
                sourcePath: `${runtime}.jsonl`,
                raw:
                  runtime === 'claude'
                    ? '{malformed'
                    : `${JSON.stringify({ type: 'session', id: `${runtime}-session` })}\n{malformed`
              }))
          }
        );
      },
      'malformed-boundary',
      `${runtime}.jsonl`
    );
  }
}
