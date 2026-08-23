#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../../../lifecycle';
import { notifyUtilityPaneComposition } from '../../adoption-evidence';
import type { DeliveredPendingStart, EndObservation, StartObservation } from '../../adoption-lock-policy';
import { renderPairFile } from '../../adoption-lock-policy';
import type { MemoryLockStore } from '../../adoption-self-test';
import { memoryLockEffects } from '../../adoption-self-test';
import type {
  AgentStatus,
  CommandRequest,
  PaneLayoutObservation,
  PaneListEntry,
  SessionSnapshot
} from '../../command-boundaries';
import type { HerdrConnector, HostEffects } from '../../connector-contract';
import type { CommandResult } from '../../diagnostics-rendering';
import type { RuntimeKind } from '../../driver-model';
import { baseArtifactByPath, completeArtifactByPath, piTranscriptFixture } from '../../historical-bootstrap-fixtures';
import {
  boundLayoutFixture,
  boundPairFileFixture,
  boundSnapshotFixture,
  claudeTranscriptFixture,
  declaredTargetFixture,
  emptyComposerFixture,
  paneListFixture,
  targetPhaseJson,
  targetStatusJson
} from '../../pair-binding-self-test';
import type { PairPane } from '../../pair-discovery';
import type { StartedDelivery } from '../../postcondition-policy';
import { normalizedPromptHead } from '../../prompt-templates';
import { createOperationalState } from '../../reconciliation-scheduler';
import { statusFixture, targetFixture, templateConfig } from '../../self-test-fixtures';
import {
  assert,
  assertRefusalAsync,
  createTestConnector,
  dispatchFixtureAttempt,
  reconcileRepositoryFixtureOnce
} from '../../test-harness';
import type { TranscriptSource } from '../../transcript-policy';
import type { RepairChecklistSelfTestContext } from './self-test-context';
export async function runUtilityRepairSelfTests(context: RepairChecklistSelfTestContext): Promise<void> {
  await assertUtilityCompositionNotifications(context);
  await assertUtilityIntegration();
  await assertPlainTextRefusal(context);
}

async function assertUtilityCompositionNotifications(context: RepairChecklistSelfTestContext): Promise<void> {
  const { layout, mergeEffects, records, target } = context;

  const utilityNotifications: string[] = [];
  const utilityOperational = createOperationalState();
  const utilityConnector = utilityNotificationConnector(layout, utilityNotifications);
  const utilityLayouts = (utilityX: number | undefined) =>
    new Map([
      [
        'tab-1',
        utilityX === undefined
          ? layout
          : {
              ...layout,
              panes: [...layout.panes, { paneId: 'utility', rect: { x: utilityX, y: 1, width: 20, height: 38 } }]
            }
      ]
    ]);
  for (const utilityX of [undefined, 147, 147, 148, undefined, undefined]) {
    await notifyUtilityPaneComposition({
      target,
      pairFile: records,
      layouts: utilityLayouts(utilityX),
      connector: utilityConnector,
      effects: mergeEffects,
      operational: utilityOperational
    });
  }
  assert(
    utilityNotifications.length === 3,
    `expected add/change/remove utility-pane notifications once each, got ${utilityNotifications.length}`
  );
}

function utilityNotificationConnector(
  layout: RepairChecklistSelfTestContext['layout'],
  utilityNotifications: string[]
): HerdrConnector {
  return createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected snapshot');
      }),
    listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve().then(() => []),
    layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => layout),
    readPane: (): Promise<string> => Promise.resolve().then(() => ''),
    sendText: (): Promise<void> => Promise.resolve().then(() => undefined),
    sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
    notify: (title: string, body: string): Promise<void> =>
      Promise.resolve().then(() => {
        utilityNotifications.push(`${title}|${body}`);
      })
  });
}

function createUtilityIntegrationFixture() {
  const utilityTarget = declaredTargetFixture('utility-integration');

  const utilityPairPath = path.join(utilityTarget.controlRoot, utilityTarget.pairFilePath);

  const utilityRecords = boundPairFileFixture({ tabId: 'utility-tab', aPane: 'utility-a', bPane: 'utility-b' });

  const utilityStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map([[utilityPairPath, renderPairFile(utilityRecords)]]),
    processStartedAt: new Map([[1, 'start']])
  };

  const utilityLayouts = [
    boundLayoutFixture({ tabId: 'utility-tab', aPane: 'utility-a', bPane: 'utility-b' }),
    boundLayoutFixture({
      tabId: 'utility-tab',
      aPane: 'utility-a',
      bPane: 'utility-b',
      extraPanes: [{ paneId: 'utility-pane', rect: { x: 147, y: 1, width: 20, height: 38 } }]
    }),
    boundLayoutFixture({
      tabId: 'utility-tab',
      aPane: 'utility-a',
      bPane: 'utility-b',
      extraPanes: [{ paneId: 'utility-pane', rect: { x: 147, y: 1, width: 20, height: 38 } }]
    }),
    boundLayoutFixture({
      tabId: 'utility-tab',
      aPane: 'utility-a',
      bPane: 'utility-b',
      extraPanes: [{ paneId: 'utility-pane', rect: { x: 148, y: 1, width: 20, height: 38 } }]
    }),
    boundLayoutFixture({ tabId: 'utility-tab', aPane: 'utility-a', bPane: 'utility-b' }),
    boundLayoutFixture({ tabId: 'utility-tab', aPane: 'utility-a', bPane: 'utility-b' })
  ] as const;

  const reconciliationIntegrationConfig: IssuesOrchestrator = {
    ...templateConfig(),
    context_ceiling: { claude: 1_000_000, pi: 1_000_000 }
  };

  const utilityIntegrationNotifications: string[] = [];

  const utilityDispatches: string[] = [];

  const utilityIntegrationOperational = createOperationalState();

  const state = { poll: 0, prompted: false };

  const utilitySubmitted = (pane: PairPane, text: string): DeliveredPendingStart => ({
    kind: 'delivered-pending-start',
    submission: {
      pane,
      text,
      promptHead: normalizedPromptHead(text),
      transcriptBaseline: undefined,
      channel: 'raw-pane'
    }
  });
  return {
    reconciliationIntegrationConfig,
    state,
    utilityDispatches,
    utilityIntegrationNotifications,
    utilityIntegrationOperational,
    utilityLayouts,
    utilityRecords,
    utilityStore,
    utilitySubmitted,
    utilityTarget
  };
}

async function assertUtilityIntegration(): Promise<void> {
  const fixture = createUtilityIntegrationFixture();
  const utilityEffects = createUtilityEffects(fixture);
  const utilityConnectorFixture = createUtilityIntegrationConnector(fixture);
  await assertUtilityIntegrationPolls(fixture, utilityEffects, utilityConnectorFixture);
}

function createUtilityEffects(fixture: ReturnType<typeof createUtilityIntegrationFixture>): HostEffects {
  const { state, utilityStore, utilityTarget } = fixture;
  return {
    ...memoryLockEffects('D:\\repo', 1, utilityStore),
    execute: (request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => utilityCommandResult(utilityTarget, state.prompted, request)),
    readText: (filePath: string): Promise<string> =>
      Promise.resolve().then(
        () =>
          utilityStore.files.get(filePath) ??
          (state.prompted ? completeArtifactByPath(filePath) : baseArtifactByPath(filePath))
      ),
    fileExists: (filePath: string): Promise<boolean> =>
      Promise.resolve().then(() => utilityStore.files.has(filePath) || filePath.endsWith('.md')),
    findTranscript: (runtime: RuntimeKind, sessionId: string): Promise<TranscriptSource | undefined> =>
      Promise.resolve().then(() => ({
        sourcePath: `${sessionId}.jsonl`,
        raw: runtime === 'claude' ? claudeTranscriptFixture(sessionId) : piTranscriptFixture(sessionId)
      }))
  };
}

function utilityCommandResult(
  utilityTarget: ReturnType<typeof declaredTargetFixture>,
  prompted: boolean,
  request: CommandRequest
): CommandResult {
  if (request.args[1] === 'report-metadata') return { exitStatus: 0, stdout: '', stderr: '' };
  if (request.args.includes('pair-targets'))
    return { exitStatus: 0, stdout: JSON.stringify([utilityTarget]), stderr: '' };
  if (request.command === 'git' && request.args.join(' ') === 'worktree list --porcelain')
    return { exitStatus: 0, stdout: `worktree D:\\repo\nHEAD ${'a'.repeat(40)}\n`, stderr: '' };
  if (request.command === 'git' && request.args.join(' ') === 'rev-parse HEAD')
    return { exitStatus: 0, stdout: `${'a'.repeat(40)}\n`, stderr: '' };
  const phase = prompted ? 'C-ready' : 'I-ready';
  if (request.args.includes('phase'))
    return { exitStatus: 0, stdout: targetPhaseJson(utilityTarget, phase), stderr: '' };
  if (request.args.includes('status-read')) return utilityStatusResult(utilityTarget, phase);
  throw new Error(`unexpected utility fixture command ${JSON.stringify(request)}`);
}

function utilityStatusResult(
  utilityTarget: ReturnType<typeof declaredTargetFixture>,
  phase: 'C-ready' | 'I-ready'
): CommandResult {
  const complete = phase === 'C-ready';
  return {
    exitStatus: 0,
    stdout: targetStatusJson(
      utilityTarget,
      phase,
      complete ? 'check.review' : 'implementation.execute',
      complete ? { 'implementation.execute': 'complete' } : {}
    ),
    stderr: ''
  };
}

function createUtilityIntegrationConnector(
  fixture: ReturnType<typeof createUtilityIntegrationFixture>
): HerdrConnector {
  const {
    state,
    utilityDispatches,
    utilityIntegrationNotifications,
    utilityLayouts,
    utilityRecords,
    utilitySubmitted
  } = fixture;
  return createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() =>
        boundSnapshotFixture({
          pairFile: utilityRecords,
          execRoot: 'D:\\repo',
          label: 'utility-integration',
          layout: utilityLayouts[state.poll]
        })
      ),
    listPanes: (): Promise<readonly PaneListEntry[]> =>
      Promise.resolve().then(() => paneListFixture({ pairFile: utilityRecords, execRoot: 'D:\\repo' })),
    layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => utilityLayouts[state.poll]),
    readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
    sendText: (_paneId: string, text: string): Promise<void> =>
      Promise.resolve().then(() => {
        if (text === '/clear' || text === '/new') return;
        utilityDispatches.push(text);
        state.prompted = true;
      }),
    sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve().then(() => 'idle'),
    submitPrompt: (pane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => {
        if (text !== '/clear' && text !== '/new') {
          utilityDispatches.push(text);
          state.prompted = true;
        }
        return utilitySubmitted(pane, text);
      }),
    observeStart: (pending: DeliveredPendingStart): Promise<StartObservation> =>
      Promise.resolve().then(() => ({
        kind: 'started',
        started: { kind: 'started', submission: pending.submission, startEvidence: { kind: 'pane-working' } }
      })),
    observeEnd: (started: StartedDelivery): Promise<EndObservation> =>
      Promise.resolve().then(() => ({
        kind: 'ended',
        ended: { started, settledStatus: 'idle', endEvidence: { kind: 'working-settled' } }
      })),
    notify: (title: string, body: string): Promise<void> =>
      Promise.resolve().then(() => {
        utilityIntegrationNotifications.push(`${title}|${body}`);
      })
  });
}

async function assertUtilityIntegrationPolls(
  fixture: ReturnType<typeof createUtilityIntegrationFixture>,
  utilityEffects: HostEffects,
  utilityConnectorFixture: HerdrConnector
): Promise<void> {
  const {
    reconciliationIntegrationConfig,
    state,
    utilityDispatches,
    utilityIntegrationNotifications,
    utilityIntegrationOperational,
    utilityLayouts
  } = fixture;
  for (const expectedNotifications of [0, 1, 1, 2, 3, 3]) {
    state.prompted = false;
    const result = await reconcileRepositoryFixtureOnce({
      config: reconciliationIntegrationConfig,
      options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
      connector: utilityConnectorFixture,
      effects: utilityEffects,
      operational: utilityIntegrationOperational
    });
    assert(
      result === 'progress',
      `expected utility-pane reconciliation poll ${state.poll + 1} to continue healthy dispatch, got ${result}: ${JSON.stringify(utilityIntegrationNotifications)}`
    );
    assert(
      utilityIntegrationNotifications.length === expectedNotifications,
      `expected utility-pane notification count ${expectedNotifications} after poll ${state.poll + 1}, got ${utilityIntegrationNotifications.length}`
    );
    state.poll += 1;
  }

  assert(
    utilityDispatches.length === utilityLayouts.length && new Set(utilityIntegrationNotifications).size === 3,
    'expected utility-pane add/change/remove notifications to dedupe while raw dispatch continued each poll'
  );
}

async function assertPlainTextRefusal(context: RepairChecklistSelfTestContext): Promise<void> {
  const { layout, mergeEffects, pair, pairPath } = context;
  const plainTextConnectorCalls: string[] = [];

  await assertRefusalAsync(async (): Promise<void> => {
    await dispatchFixtureAttempt({
      adopted: {
        pair,
        target: targetFixture('I-ready'),
        status: {
          slug: 'sample',
          phase: 'I-ready',
          runStatusFilePath: 'issues/open/sample/run-status.yaml',
          statusState: 'present',
          status: statusFixture('implementation.execute'),
          terminalSentence: 'fixture'
        },
        pairPath,
        released: false,
        identitySource: 'snapshot'
      },
      action: { kind: 'standard', id: 'implementation-execute', slot: 'b', semanticKey: 'implementation_execute' },
      config: templateConfig(),
      execRoot: 'D:\\repo',
      connector: {
        snapshot: (): Promise<SessionSnapshot> =>
          Promise.resolve().then(() => {
            throw new Error('unexpected snapshot');
          }),
        listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve().then(() => []),
        layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => layout),
        readPane: (): Promise<string> => Promise.resolve().then(() => 'plain terminal output'),
        sendText: (): Promise<void> =>
          Promise.resolve().then(() => {
            plainTextConnectorCalls.push('send-text');
          }),
        sendKeys: (): Promise<void> =>
          Promise.resolve().then(() => {
            plainTextConnectorCalls.push('send-keys');
          }),
        notify: (): Promise<void> => Promise.resolve().then(() => undefined)
      },
      effects: {
        ...mergeEffects,
        findTranscript: (): Promise<TranscriptSource | undefined> =>
          Promise.resolve().then(() => ({
            sourcePath: 'plain.jsonl',
            raw: '{malformed'
          }))
      },
      operational: createOperationalState()
    });
  }, 'context-boundary');

  assert(
    plainTextConnectorCalls.length === 0,
    'expected absent-transcript plain text readiness to hold before sendText'
  );
}
