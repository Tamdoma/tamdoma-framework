#!/usr/bin/env bun

import * as path from 'path';
import type { ActivePairTarget, IssuePhase, IssuesOrchestrator } from '../lifecycle';
import type { BoundPairObservation } from './adoption-evidence';
import { renderPairFile } from './adoption-lock-policy';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import type { CommandRequest, PaneLayoutObservation, PaneListEntry, SessionSnapshot } from './command-boundaries';
import type { HostEffects, OperationalState } from './connector-contract';
import { consumeBootstrapContextSkip } from './delivery-context';
import type { CommandResult } from './diagnostics-rendering';
import {
  HISTORICAL_PAIR_57A5AAA94F5F4ABBC608511A8E89798E83756516,
  baseArtifactByPath,
  completeArtifactByPath,
  historicalBootstrapAdoptedPair,
  piTranscriptFixture
} from './historical-bootstrap-fixtures';
import { refreshPairRecordEvidence } from './pair-adoption';
import type { HistoricalBootstrapTestState } from './pair-bind-self-test';
import { deliveryFixtureEffects } from './pair-bind-self-test';
import {
  boundLayoutFixture,
  boundPairFileFixture,
  claudeTranscriptFixture,
  declaredTargetFixture,
  emptyComposerFixture,
  paneListFixture,
  targetPhaseJson,
  targetStatusJson
} from './pair-binding-self-test';
import { parsePairFile } from './pair-file-codec';
import type { BoundPairRecord, PairFile } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import { baseArtifactSources, statusFixture, templateConfig } from './self-test-fixtures';
import { assert, assertRefusalAsync, dispatchFixtureAttempt, reconcileRepositoryFixtureOnce } from './test-harness';
import type { TranscriptSource } from './transcript-policy';

function historicalBootstrapEffects(
  adopted: ReturnType<typeof historicalBootstrapAdoptedPair>,
  config: IssuesOrchestrator,
  store: MemoryLockStore
): HostEffects {
  const baseEffects = deliveryFixtureEffects(
    { phase: 'I-ready', status: statusFixture('implementation.execute'), artifacts: baseArtifactSources() },
    config
  );
  const memoryEffects = memoryLockEffects('D:\\repo', 1, store);
  return {
    ...baseEffects,
    readText: (filePath): Promise<string> =>
      filePath === adopted.pairPath ? memoryEffects.readText(filePath) : baseEffects.readText(filePath),
    fileExists: (filePath): Promise<boolean> =>
      filePath === adopted.pairPath ? Promise.resolve(true) : baseEffects.fileExists(filePath),
    writeTextAtomic: (filePath, content): Promise<void> =>
      filePath === adopted.pairPath
        ? memoryEffects.writeTextAtomic(filePath, content)
        : baseEffects.writeTextAtomic(filePath, content),
    findTranscript: (runtime, sessionId): Promise<TranscriptSource | undefined> =>
      sessionId === adopted.pair.slots.b.sessionId
        ? Promise.resolve(undefined)
        : baseEffects.findTranscript(runtime, sessionId)
  };
}

export async function runHistoricalBootstrapConversionSelfTest(): Promise<HistoricalBootstrapTestState> {
  const pairFile = parsePairFile(HISTORICAL_PAIR_57A5AAA94F5F4ABBC608511A8E89798E83756516);
  assert(
    pairFile.a !== undefined && pairFile.b !== undefined,
    'expected the historical pair fixture to contain both slots'
  );
  const adopted = historicalBootstrapAdoptedPair(pairFile);
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map([[adopted.pairPath, HISTORICAL_PAIR_57A5AAA94F5F4ABBC608511A8E89798E83756516]]),
    processStartedAt: new Map([[1, 'start']])
  };
  const config = templateConfig();
  const effects = historicalBootstrapEffects(adopted, config, store);
  const operational = createOperationalState();
  let sends = 0;
  await dispatchFixtureAttempt({
    adopted,
    action: { kind: 'standard', id: 'implementation-execute', slot: 'b', semanticKey: 'implementation_execute' },
    config,
    execRoot: 'D:\\repo',
    connector: {
      snapshot: (): Promise<SessionSnapshot> =>
        Promise.resolve().then(() => {
          throw new Error('unexpected snapshot');
        }),
      listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve().then(() => []),
      layout: (): Promise<PaneLayoutObservation> =>
        Promise.resolve().then(() =>
          boundLayoutFixture({ tabId: 'wC:t1H', aPane: 'wC:p35', bPane: 'wC:p36', workspaceId: 'wC' })
        ),
      readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
      sendText: (): Promise<void> =>
        Promise.resolve().then(() => {
          sends += 1;
        }),
      sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
      notify: (): Promise<void> => Promise.resolve().then(() => undefined)
    },
    effects,
    operational
  });
  assert(sends === 1, `expected the historical completed record to dispatch once, got ${sends}`);
  const converted = parsePairFile(await effects.readText(adopted.pairPath));
  assert(
    converted.a !== undefined &&
      converted.b !== undefined &&
      'pane_id' in converted.a &&
      'bootstrap_pending' in converted.b &&
      'pane_id' in converted.b,
    'expected historical slot b to persist bootstrap shape'
  );
  assert(
    [
      converted.b.runtime === 'pi',
      converted.b.tab_id === 'wC:t1H',
      converted.b.workspace_id === 'wC',
      converted.b.pane_id === 'wC:p36',
      converted.b.session_id === '019fb7af-6961-7efc-b8dc-e9c1cb94bf08',
      converted.b.role === 'implementer',
      converted.b.context_skip_consumed === true,
      !('model' in converted.b),
      converted.b.released === undefined
    ].every(Boolean),
    `unexpected historical bootstrap conversion ${JSON.stringify(converted.b)}`
  );
  return { adopted, effects, operational, pairFile: { a: converted.a, b: converted.b } };
}

export async function runBootstrapRefreshSelfTests(state: HistoricalBootstrapTestState): Promise<void> {
  const observation: BoundPairObservation = {
    pair: state.adopted.pair,
    paneText: { a: '', b: '' },
    observedSessions: { a: state.adopted.pair.slots.a.sessionId, b: state.adopted.pair.slots.b.sessionId }
  };
  const refreshed = await refreshPairRecordEvidence({
    target: declaredTargetFixture('historical-bootstrap'),
    pairPath: state.adopted.pairPath,
    pairFile: state.pairFile,
    observation,
    effects: state.effects,
    operational: state.operational
  });
  assert(
    !('kind' in refreshed) && 'bootstrap_pending' in refreshed.b && refreshed.b.context_skip_consumed === true,
    'expected absent usage refresh to preserve the consumed bootstrap marker'
  );
  assert(
    (await consumeBootstrapContextSkip(state.adopted, 'b', state.effects, state.operational)) === 'already-consumed',
    'expected a second same-session bootstrap skip to refuse'
  );
  const restartOperational = createOperationalState();
  assert(
    (await consumeBootstrapContextSkip(state.adopted, 'b', state.effects, restartOperational)) === 'already-consumed',
    'expected fresh operational memory to preserve the durable bootstrap refusal'
  );
  await restartOperational.pairFileWrites.get(state.adopted.pairPath);
}

export async function runBootstrapBoundarySelfTests(): Promise<void> {
  const original = parsePairFile(HISTORICAL_PAIR_57A5AAA94F5F4ABBC608511A8E89798E83756516);
  assert(original.b !== undefined, 'expected historical slot b');
  const adopted = historicalBootstrapAdoptedPair(original);
  const cases: readonly PairFile[] = [
    { a: original.a },
    {
      a: original.a,
      b: { runtime: 'pi', session_id: 'mismatched-enrollment', bootstrap_pending: true, role: 'implementer' }
    },
    { ...original, b: { ...original.b, session_id: 'mismatched-session' } }
  ];
  for (const pairFile of cases) {
    const store: MemoryLockStore = {
      directories: new Set(),
      files: new Map([[adopted.pairPath, renderPairFile(pairFile)]]),
      processStartedAt: new Map([[1, 'start']])
    };
    const operational = createOperationalState();
    await assertRefusalAsync(async (): Promise<void> => {
      await consumeBootstrapContextSkip(adopted, 'b', memoryLockEffects('D:\\repo', 1, store), operational);
    }, 'context-boundary');
    await operational.pairFileWrites.get(adopted.pairPath);
  }
}

export async function runBootstrapReleasedConversionSelfTest(): Promise<void> {
  const original = parsePairFile(HISTORICAL_PAIR_57A5AAA94F5F4ABBC608511A8E89798E83756516);
  assert(original.b !== undefined, 'expected historical slot b');
  const pairFile: PairFile = { ...original, b: { ...original.b, released: true } };
  const adopted = historicalBootstrapAdoptedPair(pairFile);
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map([[adopted.pairPath, renderPairFile(pairFile)]]),
    processStartedAt: new Map([[1, 'start']])
  };
  const effects = memoryLockEffects('D:\\repo', 1, store);
  assert(
    (await consumeBootstrapContextSkip(adopted, 'b', effects, createOperationalState())) === 'consumed',
    'expected released completed record conversion'
  );
  const converted = parsePairFile(await effects.readText(adopted.pairPath));
  assert(
    converted.b !== undefined &&
      'bootstrap_pending' in converted.b &&
      converted.b.released === true &&
      !('model' in converted.b),
    'expected completed conversion to preserve released and omit model'
  );
}

export interface TwoTargetIsolationFixture {
  badTarget: Extract<ActivePairTarget, { target: 'issue' }>;
  healthyTarget: Extract<ActivePairTarget, { target: 'issue' }>;
  badPairFile: { readonly a: BoundPairRecord; readonly b: BoundPairRecord };
  healthyPairFile: { readonly a: BoundPairRecord; readonly b: BoundPairRecord };
  operational: OperationalState;
  findTranscript: HostEffects['findTranscript'];
}

export function executeTwoTargetIsolationCommand(
  request: CommandRequest,
  fixture: TwoTargetIsolationFixture,
  healthySends: number
): Promise<CommandResult> {
  if (request.args[1] === 'report-metadata') return Promise.resolve({ exitStatus: 0, stdout: '', stderr: '' });
  return Promise.resolve().then(() => {
    if (request.args.includes('pair-targets'))
      return { exitStatus: 0, stdout: JSON.stringify([fixture.badTarget, fixture.healthyTarget]), stderr: '' };
    const commandKey = `${request.command}\0${request.args.join(' ')}`;
    if (commandKey === 'git\0worktree list --porcelain')
      return { exitStatus: 0, stdout: `worktree D:\\repo\nHEAD ${'a'.repeat(40)}\n`, stderr: '' };
    if (commandKey === 'git\0rev-parse HEAD') return { exitStatus: 0, stdout: `${'a'.repeat(40)}\n`, stderr: '' };
    const target = request.args.includes(fixture.badTarget.slug) ? fixture.badTarget : fixture.healthyTarget;
    const phase: IssuePhase = target === fixture.healthyTarget && healthySends > 0 ? 'C-ready' : 'I-ready';
    if (request.args.includes('phase')) return { exitStatus: 0, stdout: targetPhaseJson(target, phase), stderr: '' };
    if (request.args.includes('status-read')) {
      if (phase === 'C-ready')
        return {
          exitStatus: 0,
          stdout: targetStatusJson(target, phase, 'check.review', { 'implementation.execute': 'complete' }),
          stderr: ''
        };
      return { exitStatus: 0, stdout: targetStatusJson(target, phase, 'implementation.execute'), stderr: '' };
    }
    throw new Error(`unexpected two-target isolation command ${JSON.stringify(request)}`);
  });
}

function twoTargetIsolationStore(fixture: TwoTargetIsolationFixture): {
  badPairPath: string;
  badPaneIds: ReadonlySet<string>;
  store: MemoryLockStore;
} {
  const badPairPath = path.join(fixture.badTarget.controlRoot, fixture.badTarget.pairFilePath);
  return {
    badPairPath,
    badPaneIds: new Set([fixture.badPairFile.a.pane_id, fixture.badPairFile.b.pane_id]),
    store: {
      directories: new Set(),
      files: new Map([
        [badPairPath, renderPairFile(fixture.badPairFile)],
        [
          path.join(fixture.healthyTarget.controlRoot, fixture.healthyTarget.pairFilePath),
          renderPairFile(fixture.healthyPairFile)
        ]
      ]),
      processStartedAt: new Map([[1, 'start']])
    }
  };
}

function twoTargetClearedSnapshot(fixture: TwoTargetIsolationFixture): SessionSnapshot {
  return {
    id: 'two-target-cleared-snapshot',
    agents: [
      {
        agent: fixture.healthyPairFile.b.runtime,
        sessionId: `${fixture.healthyPairFile.b.session_id}-cleared`,
        status: 'idle' as const,
        cwd: 'D:\\repo',
        paneId: fixture.healthyPairFile.b.pane_id,
        tabId: fixture.healthyPairFile.b.tab_id,
        workspaceId: fixture.healthyPairFile.b.workspace_id,
        revision: 1,
        stateChangeSeq: 1
      }
    ],
    layouts: [],
    tabs: [],
    paneIds: [fixture.healthyPairFile.b.pane_id],
    protocol: 1,
    version: 'two-target-fixture'
  };
}

export async function runTwoTargetIsolationFixture(fixture: TwoTargetIsolationFixture): Promise<readonly string[]> {
  const { badPaneIds, badPairPath, store } = twoTargetIsolationStore(fixture);
  const notifications: string[] = [];
  let badSends = 0;
  let healthySends = 0;
  const result = await reconcileRepositoryFixtureOnce({
    config: templateConfig(),
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector: {
      // The healthy target's slot-b clear (before implementation-execute) observes adoption through
      // this snapshot; no other path in this fixture reads it.
      snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => twoTargetClearedSnapshot(fixture)),
      listPanes: (): Promise<readonly PaneListEntry[]> =>
        Promise.resolve().then(() => [
          ...paneListFixture({ pairFile: fixture.badPairFile, execRoot: 'D:\\repo' }),
          ...paneListFixture({ pairFile: fixture.healthyPairFile, execRoot: 'D:\\repo' })
        ]),
      layout: (paneId): Promise<PaneLayoutObservation> =>
        Promise.resolve().then(() => {
          const pairFile = badPaneIds.has(paneId) ? fixture.badPairFile : fixture.healthyPairFile;
          return boundLayoutFixture({
            tabId: pairFile.a.tab_id,
            aPane: pairFile.a.pane_id,
            bPane: pairFile.b.pane_id,
            workspaceId: pairFile.a.workspace_id
          });
        }),
      readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
      sendText: (paneId, text): Promise<void> =>
        Promise.resolve().then(() => {
          if (text === '/clear' || text === '/new') return;
          if (paneId === fixture.badPairFile.b.pane_id) badSends += 1;
          else healthySends += 1;
        }),
      sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
      notify: (title, body): Promise<void> =>
        Promise.resolve().then(() => {
          notifications.push(`${title}|${body}`);
        })
    },
    effects: {
      ...memoryLockEffects('D:\\repo', 1, store),
      execute: (request): Promise<CommandResult> =>
        Promise.resolve().then(() => executeTwoTargetIsolationCommand(request, fixture, healthySends)),
      readText: (filePath): Promise<string> =>
        Promise.resolve().then(
          () =>
            store.files.get(filePath) ??
            (filePath.includes(fixture.healthyTarget.slug) && healthySends > 0
              ? completeArtifactByPath(filePath)
              : baseArtifactByPath(filePath))
        ),
      fileExists: (filePath): Promise<boolean> =>
        Promise.resolve().then(() => store.files.has(filePath) || filePath.endsWith('.md')),
      findTranscript: fixture.findTranscript
    },
    operational: fixture.operational
  });
  await fixture.operational.pairFileWrites.get(badPairPath);
  assert(
    result === 'progress' && badSends === 0 && healthySends === 1,
    `expected two-target refusal isolation, got result=${result} bad=${badSends} healthy=${healthySends}`
  );
  assert(
    fixture.operational.benched.has(fixture.badTarget.pairFilePath) &&
      !fixture.operational.benched.has(fixture.healthyTarget.pairFilePath),
    'expected only the failing target to bench'
  );
  return notifications;
}

export async function runBootstrapRefusalIsolationSelfTest(converted: {
  readonly a: BoundPairRecord;
  readonly b: BoundPairRecord;
}): Promise<void> {
  const badTarget = declaredTargetFixture('bootstrap-refusal-bad');
  const healthyTarget = declaredTargetFixture('bootstrap-refusal-healthy');
  const healthyPairFile = boundPairFileFixture({ tabId: 'healthy-tab', aPane: 'healthy-a', bPane: 'healthy-b' });
  const operational = createOperationalState();
  const notifications = await runTwoTargetIsolationFixture({
    badTarget,
    healthyTarget,
    badPairFile: converted,
    healthyPairFile,
    operational,
    findTranscript: (runtime, sessionId): Promise<TranscriptSource | undefined> =>
      Promise.resolve().then(() =>
        sessionId === converted.b.session_id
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
  });
  assert(
    notifications.some((entry) => entry.includes('context-boundary')),
    `expected the bench to retain context-boundary class, got ${notifications.join('|')}`
  );
}
