#!/usr/bin/env bun

import * as path from 'path';
import type { ActivePairTarget, IssuesOrchestrator } from '../../../lifecycle';
import type { DeliveredPendingStart } from '../../adoption-lock-policy';
import { renderPairFile } from '../../adoption-lock-policy';
import type { MemoryLockStore } from '../../adoption-self-test';
import { memoryLockEffects } from '../../adoption-self-test';
import type { CommandRequest, PaneLayoutObservation, PaneListEntry, SessionSnapshot } from '../../command-boundaries';
import type { HerdrConnector, HostEffects } from '../../connector-contract';
import type { ClearSlotSessionRequest } from '../../delivery-context';
import { clearSlotSession } from '../../delivery-context';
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
import { completeRecords, statusFixture, targetFixture, templateConfig } from '../../self-test-fixtures';
import {
  assert,
  createTestConnector,
  dispatchFixtureAttempt,
  observedDeliveryFixtureMethods,
  reconcileRepositoryFixtureOnce
} from '../../test-harness';
import type { TranscriptSource } from '../../transcript-policy';
import { assertMalformedClearTranscripts } from './clear-malformed-self-test';
import type { RepairChecklistSelfTestContext } from './self-test-context';
import { createClearEffects, createImplementationEffects } from './clear-effects-self-test';
export async function runClearRepairSelfTests(context: RepairChecklistSelfTestContext): Promise<HostEffects> {
  const implementationEffects = await assertDirectClearCommands(context);
  await assertStaleSnapshotClearResolution(context);
  await assertWorkingPiRenderHoldsDispatch(context);
  await assertClearReconciliationFlows();
  await assertMalformedClearTranscripts(context, implementationEffects);
  return implementationEffects;
}

// Regression: pi's registered agent_status is always idle, so only the pane render shows a live
// pi turn. A dispatch (and its preceding clear) against a rendering-working pi pane must cancel
// without sending anything — a delivered clear or prompt would destroy the active run.
async function assertWorkingPiRenderHoldsDispatch(context: RepairChecklistSelfTestContext): Promise<void> {
  const { layout, mergeEffects, pair, pairPath } = context;
  const sends: string[] = [];
  const held = await dispatchFixtureAttempt({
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
      readPane: (): Promise<string> => Promise.resolve().then(() => ' ⠧ Working...\n\n─────\n PI │ 12.3% │ $4.258\n'),
      sendText: (_paneId: string, text: string): Promise<void> =>
        Promise.resolve().then(() => {
          sends.push(text);
        }),
      sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
      notify: (): Promise<void> => Promise.resolve().then(() => undefined)
    },
    effects: createClearEffects(mergeEffects),
    operational: createOperationalState()
  });
  assert(
    held.kind === 'cancelled' && sends.length === 0,
    `expected a rendering-working pi pane to hold dispatch without sends, got ${held.kind} with ${sends.length} sends`
  );
}

// Regression: pi /clear resets context in place — the session file and id survive the clear.
// The clear must resolve immediately with the pair unchanged and must never consult the Herdr
// snapshot: a stale registry entry (pi self-registration can fail) would otherwise replace the
// live transcript-owned session id and route all later observation onto a dead session.
async function assertStaleSnapshotClearResolution(context: RepairChecklistSelfTestContext): Promise<void> {
  const pane = context.pair.slots.b;
  const connector: ClearSlotSessionRequest['connector'] = {
    submitPrompt: (submittedPane: PairPane, text: string): Promise<DeliveredPendingStart> =>
      Promise.resolve().then(() => ({
        kind: 'delivered-pending-start' as const,
        submission: {
          pane: submittedPane,
          text,
          promptHead: text,
          transcriptBaseline: undefined,
          channel: 'raw-pane' as const
        }
      })),
    snapshot: (): Promise<never> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected snapshot observation during an in-place pi clear');
      }),
    observeStart: (): Promise<never> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected observeStart during clear observation');
      }),
    observeEnd: (): Promise<never> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected observeEnd during clear observation');
      })
  };
  const cleared = await clearSlotSession({
    clearCommand: '/clear',
    connector,
    pair: context.pair,
    slot: 'b',
    sleep: (): Promise<void> => Promise.resolve()
  });
  assert(
    cleared.kind === 'cleared' &&
      cleared.pair.slots.b.sessionId === pane.sessionId &&
      cleared.pair === context.pair,
    'expected an in-place pi clear to resolve immediately with the pair and session id unchanged'
  );
}

async function assertDirectClearCommands(context: RepairChecklistSelfTestContext): Promise<HostEffects> {
  const { layout, mergeEffects, pair, pairPath } = context;
  const clearConnectorCalls: string[] = [];
  const clearEffects = createClearEffects(mergeEffects);
  const implementationEffects = createImplementationEffects(mergeEffects);
  await assertClaudeClear({ clearConnectorCalls, clearEffects, layout, pair, pairPath });
  await assertPiClear({ clearConnectorCalls, implementationEffects, layout, pair, pairPath });
  return implementationEffects;
}

type DirectClearFixture = Pick<RepairChecklistSelfTestContext, 'layout' | 'pair' | 'pairPath'> & {
  clearConnectorCalls: string[];
};

async function assertClaudeClear(request: DirectClearFixture & { clearEffects: HostEffects }): Promise<void> {
  const { clearConnectorCalls, clearEffects, layout, pair, pairPath } = request;
  const claudeClearOperational = createOperationalState();

  const claudeClear = await dispatchFixtureAttempt({
    adopted: {
      pair,
      target: targetFixture('C-ready'),
      status: {
        slug: 'sample',
        phase: 'C-ready',
        runStatusFilePath: 'issues/open/sample/run-status.yaml',
        statusState: 'present',
        status: statusFixture('check.review', undefined, completeRecords()),
        terminalSentence: 'fixture'
      },
      pairPath,
      released: false,
      identitySource: 'snapshot'
    },
    action: { kind: 'standard', id: 'check-review-a', slot: 'a', semanticKey: 'check_review' },
    config: templateConfig(),
    execRoot: 'D:\\repo',
    connector: {
      snapshot: (): Promise<SessionSnapshot> =>
        Promise.resolve().then(() => {
          throw new Error('unexpected snapshot');
        }),
      listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve().then(() => []),
      layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => layout),
      readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
      sendText: (_paneId: string, text: string): Promise<void> =>
        Promise.resolve().then(() => {
          clearConnectorCalls.push(`text:${text}`);
        }),
      sendKeys: (_paneId: string, keys: string): Promise<void> =>
        Promise.resolve().then(() => {
          clearConnectorCalls.push(`keys:${keys}`);
        }),
      notify: (): Promise<void> => Promise.resolve().then(() => undefined)
    },
    effects: clearEffects,
    operational: claudeClearOperational
  });

  assert(
    claudeClear.kind === 'decision' &&
      clearConnectorCalls[0] === 'text:/clear' &&
      clearConnectorCalls[1] === 'keys:enter' &&
      clearConnectorCalls.length === 4,
    `expected Claude clear to complete before one observed action delivery, got ${clearConnectorCalls.join('|')}`
  );
}

async function assertPiClear(request: DirectClearFixture & { implementationEffects: HostEffects }): Promise<void> {
  const { clearConnectorCalls, implementationEffects, layout, pair, pairPath } = request;
  const piClearOperational = createOperationalState();

  const piClear = await dispatchFixtureAttempt({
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
    config: { ...templateConfig(), context_ceiling: { claude: 200_000, pi: 1 } },
    execRoot: 'D:\\repo',
    connector: {
      snapshot: (): Promise<SessionSnapshot> =>
        Promise.resolve().then(() => {
          throw new Error('unexpected snapshot');
        }),
      listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve().then(() => []),
      layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => layout),
      readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
      sendText: (_paneId: string, text: string): Promise<void> =>
        Promise.resolve().then(() => {
          clearConnectorCalls.push(`text:${text}`);
        }),
      sendKeys: (_paneId: string, keys: string): Promise<void> =>
        Promise.resolve().then(() => {
          clearConnectorCalls.push(`keys:${keys}`);
        }),
      notify: (): Promise<void> => Promise.resolve().then(() => undefined)
    },
    effects: implementationEffects,
    operational: piClearOperational
  });

  assert(
    piClear.kind === 'decision' &&
      clearConnectorCalls[4] === 'text:/clear' &&
      clearConnectorCalls[5] === 'keys:enter' &&
      Number(clearConnectorCalls.length) === 8,
    'expected Pi clear to complete before one observed action delivery'
  );
}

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

async function assertClearReconciliationFlows(): Promise<void> {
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
