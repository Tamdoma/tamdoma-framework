#!/usr/bin/env bun

import * as path from 'path';
import type { ActivePairTarget, IssuesOrchestrator } from '../../../lifecycle';
import { renderPairFile } from '../../adoption-lock-policy';
import type { MemoryLockStore } from '../../adoption-self-test';
import { memoryLockEffects } from '../../adoption-self-test';
import type { CommandRequest, PaneLayoutObservation, PaneListEntry, SessionSnapshot } from '../../command-boundaries';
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
import { parsePairFile } from '../../pair-file-codec';
import type { BoundPairRecord, PairFile } from '../../postcondition-policy';
import { pairRecordLocation } from '../../postcondition-policy';
import { validateTemplates } from '../../prompt-templates';
import { createOperationalState } from '../../reconciliation-scheduler';
import { templateConfig } from '../../self-test-fixtures';
import {
  assert,
  createTestConnector,
  observedDeliveryFixtureMethods,
  reconcileRepositoryFixtureOnce
} from '../../test-harness';
import type { TranscriptSource } from '../../transcript-policy';

async function runClearReconciliationScenario(request: {
  name: string;
  target: Extract<ActivePairTarget, { target: 'issue' }>;
  pairFile: { readonly a: BoundPairRecord; readonly b: BoundPairRecord };
  config: IssuesOrchestrator;
  oldSession: string;
  newSession: string;
  clearCommand: string;
  pollSessions: readonly (string | undefined)[];
  expectedDurableSessions: readonly (string | undefined)[];
  expectedResults: readonly string[];
  expectedSendCounts: readonly number[];
}): Promise<void> {
  const scenarioPairPath = path.join(request.target.controlRoot, request.target.pairFilePath);
  const scenarioLayout = boundLayoutFixture({
    tabId: request.pairFile.a.tab_id,
    workspaceId: request.pairFile.a.workspace_id,
    aPane: request.pairFile.a.pane_id,
    bPane: request.pairFile.b.pane_id
  });
  const scenarioStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map([[scenarioPairPath, renderPairFile(request.pairFile)]]),
    processStartedAt: new Map([[1, 'start']])
  };
  const scenarioOperational = createOperationalState();
  const scenarioSendTexts: string[] = [];
  const { pollSessions, expectedDurableSessions, expectedResults, expectedSendCounts } = request;
  const pairLocation = pairRecordLocation(request.pairFile.b);
  const state = { poll: 0, promptCommitted: false };
  const scenarioEffects = clearReconciliationEffects(request, scenarioStore, state);
  const scenarioConnector = clearReconciliationConnector({
    request,
    scenarioLayout,
    pollSessions,
    scenarioSendTexts,
    state
  });
  await assertClearPolls({
    expectedDurableSessions,
    expectedResults,
    expectedSendCounts,
    pairLocation,
    pollSessions,
    request,
    scenarioConnector,
    scenarioEffects,
    scenarioOperational,
    scenarioPairPath,
    scenarioSendTexts,
    scenarioStore,
    state
  });
}

type ClearReconciliationRequest = Parameters<typeof runClearReconciliationScenario>[0];

function clearReconciliationConnector(fixture: {
  request: ClearReconciliationRequest;
  scenarioLayout: PaneLayoutObservation;
  pollSessions: readonly (string | undefined)[];
  scenarioSendTexts: string[];
  state: { poll: number; promptCommitted: boolean };
}): HerdrConnector {
  const { request, scenarioLayout, pollSessions, scenarioSendTexts, state } = fixture;
  return createTestConnector({
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() =>
        boundSnapshotFixture({
          pairFile: request.pairFile,
          execRoot: 'D:\\repo',
          label: request.target.slug,
          layout: scenarioLayout,
          sessions: { a: request.pairFile.a.session_id, b: pollSessions[state.poll] }
        })
      ),
    listPanes: (): Promise<readonly PaneListEntry[]> =>
      Promise.resolve().then(() =>
        paneListFixture({
          pairFile: request.pairFile,
          execRoot: 'D:\\repo',
          sessions: { a: request.pairFile.a.session_id, b: pollSessions[state.poll] }
        })
      ),
    layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => scenarioLayout),
    readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
    sendText: (_paneId: string, text: string): Promise<void> =>
      Promise.resolve().then(() => {
        scenarioSendTexts.push(text);
        state.promptCommitted = text !== request.clearCommand;
      }),
    sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
    ...observedDeliveryFixtureMethods((_pane: PairPane, text: string): Promise<void> =>
      Promise.resolve().then(() => {
        scenarioSendTexts.push(text);
        state.promptCommitted = text !== request.clearCommand;
      })
    ),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  });
}

function clearReconciliationEffects(
  request: ClearReconciliationRequest,
  scenarioStore: MemoryLockStore,
  state: { poll: number; promptCommitted: boolean }
): HostEffects {
  return {
    ...memoryLockEffects('D:\\repo', 1, scenarioStore),
    execute: (command: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => clearReconciliationCommand(request, state, command)),
    readText: (filePath: string): Promise<string> =>
      Promise.resolve().then(
        () =>
          scenarioStore.files.get(filePath) ??
          (state.promptCommitted ? completeArtifactByPath(filePath) : baseArtifactByPath(filePath))
      ),
    fileExists: (filePath: string): Promise<boolean> =>
      Promise.resolve().then(() => scenarioStore.files.has(filePath) || filePath.endsWith('.md')),
    findTranscript: (runtime: RuntimeKind, sessionId: string): Promise<TranscriptSource | undefined> =>
      Promise.resolve().then(() => {
        if (sessionId === request.newSession) {
          if (state.poll < 3) return undefined;
          return {
            sourcePath: `${sessionId}.jsonl`,
            raw:
              runtime === 'claude'
                ? claudeTranscriptFixture(sessionId, {
                    inputTokens: 1_000,
                    cacheCreationInputTokens: 0,
                    cacheReadInputTokens: 0
                  })
                : piTranscriptFixture(sessionId, { totalTokens: 1_000 })
          };
        }
        if (sessionId === request.oldSession) {
          return {
            sourcePath: `${sessionId}.jsonl`,
            raw:
              runtime === 'claude'
                ? claudeTranscriptFixture(sessionId, {
                    inputTokens: 205_000,
                    cacheCreationInputTokens: 0,
                    cacheReadInputTokens: 0
                  })
                : piTranscriptFixture(sessionId, { totalTokens: 205_000 })
          };
        }
        return {
          sourcePath: `${sessionId}.jsonl`,
          raw: runtime === 'claude' ? claudeTranscriptFixture(sessionId) : piTranscriptFixture(sessionId)
        };
      })
  };
}

function clearReconciliationCommand(
  request: ClearReconciliationRequest,
  state: { promptCommitted: boolean },
  command: CommandRequest
): CommandResult {
  if (command.args.includes('pair-targets'))
    return { exitStatus: 0, stdout: JSON.stringify([request.target]), stderr: '' };
  if (command.command === 'git' && command.args.join(' ') === 'worktree list --porcelain')
    return { exitStatus: 0, stdout: `worktree D:\\repo\nHEAD ${'a'.repeat(40)}\n`, stderr: '' };
  if (command.command === 'git' && command.args.join(' ') === 'rev-parse HEAD')
    return { exitStatus: 0, stdout: `${'a'.repeat(40)}\n`, stderr: '' };
  const phase = state.promptCommitted ? 'C-ready' : 'I-ready';
  if (command.args.includes('phase'))
    return { exitStatus: 0, stdout: targetPhaseJson(request.target, phase), stderr: '' };
  if (command.args.includes('status-read')) return clearReconciliationStatus(request.target, phase);
  throw new Error(`unexpected clear reconciliation command ${JSON.stringify(command)}`);
}

function clearReconciliationStatus(
  target: Extract<ActivePairTarget, { target: 'issue' }>,
  phase: 'C-ready' | 'I-ready'
): CommandResult {
  const complete = phase === 'C-ready';
  return {
    exitStatus: 0,
    stdout: targetStatusJson(
      target,
      phase,
      complete ? 'check.review' : 'implementation.execute',
      complete ? { 'implementation.execute': 'complete' } : {}
    ),
    stderr: ''
  };
}

async function assertClearPolls(fixture: {
  expectedDurableSessions: readonly (string | undefined)[];
  expectedResults: readonly string[];
  expectedSendCounts: readonly number[];
  pairLocation: ReturnType<typeof pairRecordLocation>;
  pollSessions: readonly (string | undefined)[];
  request: ClearReconciliationRequest;
  scenarioConnector: HerdrConnector;
  scenarioEffects: HostEffects;
  scenarioOperational: ReturnType<typeof createOperationalState>;
  scenarioPairPath: string;
  scenarioSendTexts: string[];
  scenarioStore: MemoryLockStore;
  state: { poll: number; promptCommitted: boolean };
}): Promise<void> {
  const {
    expectedDurableSessions,
    expectedResults,
    expectedSendCounts,
    pairLocation,
    pollSessions,
    request,
    scenarioConnector,
    scenarioEffects,
    scenarioOperational,
    scenarioPairPath,
    scenarioSendTexts,
    scenarioStore,
    state
  } = fixture;
  for (let index = 0; index < pollSessions.length; index += 1) {
    state.promptCommitted = false;
    const result = await reconcileRepositoryFixtureOnce({
      config: request.config,
      validation: validateTemplates(request.config),
      options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
      connector: scenarioConnector,
      effects: scenarioEffects,
      operational: scenarioOperational
    });
    const currentPair = parsePairFile(
      scenarioStore.files.get(scenarioPairPath) ?? '',
      scenarioPairPath
    ) as Required<PairFile>;
    assert(
      result === expectedResults[index],
      `expected ${request.name} clear flow poll ${index + 1} to return ${expectedResults[index]}, got ${result}`
    );
    assert(
      currentPair.b.session_id === expectedDurableSessions[index],
      `expected ${request.name} durable session ${expectedDurableSessions[index]} after poll ${index + 1}, got ${currentPair.b.session_id}`
    );
    assert(
      pairRecordLocation(currentPair.b)?.pane_id === pairLocation?.pane_id &&
        pairRecordLocation(currentPair.b)?.tab_id === pairLocation?.tab_id,
      `expected ${request.name} pair membership to remain unchanged after poll ${index + 1}`
    );
    assert(
      scenarioSendTexts.length === expectedSendCounts[index],
      `expected ${request.name} send-text count ${expectedSendCounts[index]} after poll ${index + 1}, got ${scenarioSendTexts.length}`
    );
    assert(
      scenarioSendTexts[0] === request.clearCommand,
      `expected ${request.name} first send-text call to remain ${request.clearCommand}`
    );
    state.poll += 1;
  }
  assert(
    scenarioSendTexts.length === expectedSendCounts[3] &&
      scenarioSendTexts[0] === request.clearCommand &&
      scenarioSendTexts[scenarioSendTexts.length - 1] !== request.clearCommand,
    `expected ${request.name} observed-delivery flow to clear before old-session dispatch and advance after accepted new-session evidence`
  );
}

export async function assertClearReconciliationFlows(): Promise<void> {
  const claudeClearTarget = declaredTargetFixture('claude-clear-reconcile');

  const claudeClearRecords = {
    ...boundPairFileFixture({
      tabId: 'claude-clear-tab',
      aPane: 'claude-clear-a',
      bPane: 'claude-clear-b',
      bSession: 'claude-clear-old'
    }),
    b: {
      ...boundPairFileFixture({
        tabId: 'claude-clear-tab',
        aPane: 'claude-clear-a',
        bPane: 'claude-clear-b',
        bSession: 'claude-clear-old'
      }).b,
      runtime: 'claude' as const,
      session_id: 'claude-clear-old',
      model: 'claude-opus-4-1'
    }
  };

  await runClearReconciliationScenario({
    name: 'Claude',
    target: claudeClearTarget,
    pairFile: claudeClearRecords,
    config: templateConfig(),
    oldSession: 'claude-clear-old',
    newSession: 'claude-clear-new',
    clearCommand: '/clear',
    pollSessions: ['claude-clear-old', 'claude-clear-old', 'claude-clear-new', 'claude-clear-new'],
    expectedDurableSessions: ['claude-clear-old', 'claude-clear-old', 'claude-clear-old', 'claude-clear-new'],
    expectedResults: ['progress', 'progress', 'idle', 'progress'],
    // Poll 4 sends a clear before the prompt even on the fresh under-ceiling session: every
    // slot-b implementation-execute dispatch is preceded by a clear (slot-b-before-implement).
    expectedSendCounts: [2, 4, 4, 6]
  });

  const piClearTarget = declaredTargetFixture('pi-clear-reconcile');

  const piClearRecords = boundPairFileFixture({
    tabId: 'pi-clear-tab',
    aPane: 'pi-clear-a',
    bPane: 'pi-clear-b',
    bSession: 'pi-clear-old'
  });

  // Pi /clear resets context in place: the snapshot keeps reporting the same session id on
  // every poll, the durable pair record never changes, and each slot-b implement dispatch is
  // still preceded by a clear.
  await runClearReconciliationScenario({
    name: 'Pi',
    target: piClearTarget,
    pairFile: piClearRecords,
    config: templateConfig(),
    oldSession: 'pi-clear-old',
    newSession: 'pi-clear-new',
    clearCommand: '/clear',
    pollSessions: ['pi-clear-old', 'pi-clear-old', 'pi-clear-old', 'pi-clear-old'],
    expectedDurableSessions: ['pi-clear-old', 'pi-clear-old', 'pi-clear-old', 'pi-clear-old'],
    expectedResults: ['progress', 'progress', 'progress', 'progress'],
    expectedSendCounts: [2, 4, 6, 8]
  });
}
