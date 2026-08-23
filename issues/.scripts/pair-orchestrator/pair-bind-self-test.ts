#!/usr/bin/env bun

import * as path from 'path';
import type { IssuePhase, IssuesOrchestrator, RunStatusRecords, RunStatusToken } from '../lifecycle';
import { RUN_STATUS_PROTOCOL } from '../lifecycle';
import { sessionLockIdentity } from './adoption-lock-policy';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import type {
  CommandRequest,
  PaneLayoutObservation,
  PaneListEntry,
  RefusalClass,
  SessionSnapshot
} from './command-boundaries';
import type { HostEffects, OperationalState } from './connector-contract';
import type { CommandResult } from './diagnostics-rendering';
import type { DiagnosticsRun, RuntimeKind } from './driver-model';
import { pairBindConnectorStub, piTranscriptFixture } from './historical-bootstrap-fixtures';
import type { BlockEvent, VersionedParsedRunStatus } from './lifecycle-boundary-model';
import { runPairBindWithConnector } from './pair-binding';
import { createManualTriggerSource } from './supervision-trigger-source';
import {
  boundLayoutFixture,
  boundPairFileFixture,
  boundSnapshotFixture,
  claudeTranscriptFixture,
  paneListFixture
} from './pair-binding-self-test';
import { parsePairFile } from './pair-file-codec';
import type { AdoptedPair, BoundPairRecord } from './postcondition-policy';
import { pairRecordLocation } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import type { ArtifactSources } from './reducer-model';
import { healthyMergerFixture, templateConfig, transcriptFixtures } from './self-test-fixtures';
import { assert, assertRefusalAsync, assertThrows } from './test-harness';
import type { TranscriptSource } from './transcript-policy';
import { captureWatchSourceSnapshot } from './watch-sources';

async function runPairBindLockSelfTest(covered: Set<RefusalClass>): Promise<void> {
  const liveStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[7, 'live-start']])
  };
  const liveEffects = memoryLockEffects('D:\\repo', 7, liveStore);
  const liveIdentity = sessionLockIdentity(
    liveEffects.socketPath,
    liveEffects.temporaryDirectory,
    liveEffects.workspaceId
  );
  liveStore.files.set(
    path.join(liveIdentity.directory, 'owner.json'),
    `${JSON.stringify({ pid: 7, startedAt: 'live-start', sessionName: liveIdentity.sessionName, socketPath: liveIdentity.socketPath })}\n`
  );
  await assertRefusalAsync(
    async (): Promise<void> => {
      await runPairBindWithConnector(
        { paneId: 'bind-a' },
        pairBindConnectorStub({}),
        liveEffects,
        createOperationalState()
      );
    },
    'driver-live',
    'it will bind'
  );
  covered.add('driver-live');

  let snapshotReads = 0;
  await assertRefusalAsync(
    async (): Promise<void> => {
      await runPairBindWithConnector(
        { paneId: 'bind-a', allowLiveDriver: true },
        pairBindConnectorStub({
          snapshot: (): Promise<SessionSnapshot> => {
            snapshotReads += 1;
            return Promise.resolve({
              id: 'allow-live-driver-snapshot',
              agents: [],
              layouts: [],
              tabs: [],
              paneIds: [],
              protocol: 17,
              version: 'fixture-version'
            });
          },
          listPanes: (): Promise<readonly PaneListEntry[]> =>
            Promise.resolve([
              {
                paneId: 'bind-a',
                tabId: 'bind-tab',
                workspaceId: 'workspace-1',
                cwd: 'D:\\repo',
                runtime: 'claude',
                status: 'idle'
              },
              {
                paneId: 'bind-b',
                tabId: 'bind-tab',
                workspaceId: 'workspace-1',
                cwd: 'D:\\repo',
                runtime: 'pi',
                sessionId: 'bind-session-b',
                status: 'idle'
              }
            ])
        }),
        liveEffects,
        createOperationalState()
      );
    },
    'bind-evidence-missing',
    'bind-a.agent_session.value'
  );
  assert(snapshotReads === 1, 'expected --allow-live-driver to proceed to snapshot evidence validation');
}

async function runPairBindCliSelfTests(): Promise<void> {
  const { parsePairBindArgs } = await import('./cli');
  const withFlag = parsePairBindArgs(['--pane', 'bind-a', '--allow-live-driver']);
  assert(
    withFlag.paneId === 'bind-a' && withFlag.allowLiveDriver === true && withFlag.expectedTarget === undefined,
    'expected pair-bind CLI parsing with the live-driver override'
  );
  const withoutFlag = parsePairBindArgs(['--pane', 'bind-a']);
  assert(
    withoutFlag.paneId === 'bind-a' && withoutFlag.allowLiveDriver === undefined,
    'expected pair-bind CLI parsing without the live-driver override'
  );
  const withTarget = parsePairBindArgs(['--pane', 'bind-a', 'bind-sample', '--allow-live-driver']);
  assert(
    withTarget.paneId === 'bind-a' &&
      withTarget.expectedTarget === 'bind-sample' &&
      withTarget.allowLiveDriver === true,
    'expected pair-bind CLI parsing with a target and the live-driver override'
  );
  assertThrows(
    () => parsePairBindArgs(['--pane', 'bind-a', '--allow-live-driver', '--allow-live-driver']),
    '--allow-live-driver'
  );
}

interface PairBindSelfTestFixture {
  bindConfig: ReturnType<typeof templateConfig>;
  bindEffects: (store: MemoryLockStore) => HostEffects;
  bindLayout: ReturnType<typeof boundLayoutFixture>;
  bindPairFile: ReturnType<typeof boundPairFileFixture>;
  invisibleSnapshot: SessionSnapshot;
  seededStore: () => MemoryLockStore;
}

function createPairBindSelfTestFixture(): PairBindSelfTestFixture {
  const bindPairFile = boundPairFileFixture({ tabId: 'bind-tab', aPane: 'bind-a', bPane: 'bind-b' });
  const bindLayout = boundLayoutFixture({ tabId: 'bind-tab', aPane: 'bind-a', bPane: 'bind-b' });
  const invisibleSnapshot: SessionSnapshot = {
    id: 'bind-snapshot',
    agents: [],
    tabs: [{ tabId: 'bind-tab', workspaceId: 'workspace-1', label: 'bind-sample' }],
    layouts: [bindLayout],
    paneIds: ['bind-a', 'bind-b'],
    protocol: 17,
    version: 'fixture-version'
  };
  const bindConfig = templateConfig();
  const bindEffects = (store: MemoryLockStore): HostEffects => ({
    ...memoryLockEffects('D:\\repo', 8, store),
    execute: (request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        if (request.args.includes('resolve')) {
          return {
            exitStatus: 0,
            stdout: JSON.stringify({
              target: 'issue',
              slug: 'bind-sample',
              phase: 'I-ready',
              stateFilePath: 'issues/open/bind-sample/state.yaml'
            }),
            stderr: ''
          };
        }
        if (request.args.includes('status-read')) {
          return {
            exitStatus: 0,
            stdout: JSON.stringify({
              slug: 'bind-sample',
              phase: 'I-ready',
              runStatusFilePath: 'issues/open/bind-sample/run-status.yaml',
              statusState: 'present',
              status: { protocol: RUN_STATUS_PROTOCOL, next_step: 'implementation.execute', records: {} },
              terminalSentence: 'fixture'
            }),
            stderr: ''
          };
        }
        throw new Error(`unexpected pair-bind fixture command ${JSON.stringify(request.args)}`);
      }),
    readOrchestratorConfig: (): Promise<IssuesOrchestrator | undefined> => Promise.resolve().then(() => bindConfig),
    findTranscript: (runtime: RuntimeKind, sessionId: string): Promise<TranscriptSource | undefined> =>
      Promise.resolve().then(() =>
        runtime === 'claude'
          ? { sourcePath: 'claude.jsonl', raw: claudeTranscriptFixture(sessionId) }
          : { sourcePath: 'pi.jsonl', raw: piTranscriptFixture(sessionId) }
      )
  });
  const skillFiles: readonly string[] = [
    ...['consult-issue', 'check-issue'].map((skill) => path.join('D:\\repo', '.claude', 'skills', skill, 'SKILL.md')),
    ...['consult-issue', 'implement-issue', 'check-issue'].map((skill) =>
      path.join('D:\\repo', '.pi', 'agent', 'skills', skill, 'SKILL.md')
    )
  ];
  const seededStore = (): MemoryLockStore => ({
    directories: new Set(),
    files: new Map([
      ...skillFiles.map((filePath): readonly [string, string] => [filePath, '# skill']),
      [path.join('D:\\repo', '.claude', 'slot-default'), 'a\n'],
      [path.join('D:\\repo', '.pi', 'slot-default'), 'b\n']
    ]),
    processStartedAt: new Map()
  });
  return { bindConfig, bindEffects, bindLayout, bindPairFile, invisibleSnapshot, seededStore };
}

async function runPairBindEvidenceRefusalSelfTests(
  covered: Set<RefusalClass>,
  fixture: PairBindSelfTestFixture
): Promise<void> {
  const { bindEffects, bindLayout, bindPairFile, invisibleSnapshot, seededStore } = fixture;
  const missingEvidenceStore = seededStore();
  await assertRefusalAsync(
    async (): Promise<void> => {
      await runPairBindWithConnector(
        { paneId: 'bind-a' },
        pairBindConnectorStub({
          snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => invisibleSnapshot),
          listPanes: (): Promise<readonly PaneListEntry[]> =>
            Promise.resolve().then(() =>
              paneListFixture({
                pairFile: bindPairFile,
                execRoot: 'D:\\repo',
                sessions: { a: undefined, b: undefined }
              })
            )
        }),
        bindEffects(missingEvidenceStore),
        createOperationalState()
      );
    },
    'bind-evidence-missing',
    'bind-a.agent_session.value'
  );
  assert(
    ![...missingEvidenceStore.files.keys()].some((filePath) => filePath.endsWith('pair.yaml')),
    'expected the bind-evidence refusal to write no pair file'
  );
  covered.add('bind-evidence-missing');

  const mismatchStore = seededStore();
  await assertRefusalAsync(
    async (): Promise<void> => {
      await runPairBindWithConnector(
        { paneId: 'bind-a', expectedTarget: 'other-issue' },
        pairBindConnectorStub({
          snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => invisibleSnapshot),
          listPanes: (): Promise<readonly PaneListEntry[]> =>
            Promise.resolve().then(() => paneListFixture({ pairFile: bindPairFile, execRoot: 'D:\\repo' })),
          layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => bindLayout)
        }),
        bindEffects(mismatchStore),
        createOperationalState()
      );
    },
    'focused-pane',
    'not the requested other-issue'
  );
  assert(
    ![...mismatchStore.files.keys()].some((filePath) => filePath.endsWith('pair.yaml')),
    'expected the target-mismatch refusal to write no pair file'
  );
}

async function runPairBindSuccessSelfTest(fixture: PairBindSelfTestFixture): Promise<void> {
  const { bindEffects, bindLayout, bindPairFile, invisibleSnapshot, seededStore } = fixture;
  const boundStore = seededStore();
  const bound = await runPairBindWithConnector(
    { paneId: 'bind-a', expectedTarget: 'bind-sample' },
    pairBindConnectorStub({
      snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => invisibleSnapshot),
      listPanes: (): Promise<readonly PaneListEntry[]> =>
        Promise.resolve().then(() => paneListFixture({ pairFile: bindPairFile, execRoot: 'D:\\repo' })),
      layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => bindLayout)
    }),
    bindEffects(boundStore),
    createOperationalState()
  );
  assert(bound.target === 'issue:bind-sample', 'expected pair-bind to bind the resolved lifecycle target');
  assert(
    'model' in bound.pair.a &&
      bound.pair.a.model === 'claude-opus-4-1' &&
      pairRecordLocation(bound.pair.a)?.pane_id === 'bind-a',
    'expected slot a to bind with transcript-verified provenance'
  );
  assert(
    'model' in bound.pair.b &&
      bound.pair.b.model === 'gpt-5.6-sol' &&
      pairRecordLocation(bound.pair.b)?.pane_id === 'bind-b',
    'expected slot b to bind with transcript-verified provenance'
  );
  const boundRaw = boundStore.files.get(bound.pairPath);
  assert(
    boundRaw !== undefined && JSON.stringify(parsePairFile(boundRaw)) === JSON.stringify(bound.pair),
    'expected the written pair file to round-trip through parsePairFile'
  );
}

async function runPairBindMixedDiscoverySelfTest(fixture: PairBindSelfTestFixture): Promise<void> {
  const { bindEffects, bindLayout, bindPairFile, invisibleSnapshot, seededStore } = fixture;
  const mixedSnapshot: SessionSnapshot = {
    ...invisibleSnapshot,
    id: 'bind-snapshot-mixed',
    agents: boundSnapshotFixture({
      pairFile: bindPairFile,
      execRoot: 'D:\\repo',
      label: 'bind-sample',
      layout: bindLayout
    }).agents.filter((agent) => agent.paneId === 'bind-a')
  };
  const mixedStore = seededStore();
  let mixedPaneListReads = 0;
  const mixedBound = await runPairBindWithConnector(
    { paneId: 'bind-a', expectedTarget: 'bind-sample' },
    pairBindConnectorStub({
      snapshot: (): Promise<SessionSnapshot> => Promise.resolve().then(() => mixedSnapshot),
      listPanes: (): Promise<readonly PaneListEntry[]> =>
        Promise.resolve().then(() => {
          mixedPaneListReads += 1;
          return paneListFixture({ pairFile: bindPairFile, execRoot: 'D:\\repo' });
        }),
      layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(() => bindLayout)
    }),
    bindEffects(mixedStore),
    createOperationalState()
  );
  assert(
    mixedPaneListReads === 1,
    'expected a registry-visible focused pane with an invisible tab peer to descend to the pane-list rung'
  );
  assert(
    mixedBound.target === 'issue:bind-sample' &&
      pairRecordLocation(mixedBound.pair.a)?.pane_id === 'bind-a' &&
      pairRecordLocation(mixedBound.pair.b)?.pane_id === 'bind-b',
    'expected the mixed-visibility bind to write both slots bound'
  );
  const mixedRaw = mixedStore.files.get(mixedBound.pairPath);
  assert(
    mixedRaw !== undefined && JSON.stringify(parsePairFile(mixedRaw)) === JSON.stringify(mixedBound.pair),
    'expected the mixed-visibility pair file to round-trip through parsePairFile'
  );
}

export async function runPairBindSelfTests(covered: Set<RefusalClass>): Promise<void> {
  await runPairBindCliSelfTests();
  await runPairBindLockSelfTest(covered);
  const fixture = createPairBindSelfTestFixture();
  await runPairBindEvidenceRefusalSelfTests(covered, fixture);
  await runPairBindSuccessSelfTest(fixture);
  await runPairBindMixedDiscoverySelfTest(fixture);
}

export interface HistoricalBootstrapTestState {
  adopted: AdoptedPair;
  effects: HostEffects;
  operational: OperationalState;
  pairFile: { readonly a: BoundPairRecord; readonly b: BoundPairRecord };
}

export function statusReadBoundaryFixture(status: VersionedParsedRunStatus): {
  protocol: string;
  next_step: RunStatusToken;
  records: RunStatusRecords | (RunStatusRecords & { blocked: { events: readonly BlockEvent[] } });
  merge_verdicts?: VersionedParsedRunStatus['merge_verdicts'];
} {
  return {
    protocol: status.protocol,
    next_step: status.next_step,
    records:
      status.kind === 'versioned-v3'
        ? { ...status.records, blocked: { events: status.blocked.events } }
        : status.records,
    ...(status.merge_verdicts === undefined ? {} : { merge_verdicts: status.merge_verdicts })
  };
}

export function artifactSourceText(filePath: string, sources: ArtifactSources): string {
  if (filePath.endsWith(path.join('planning', 'a.md'))) return sources.planningA;
  if (filePath.endsWith(path.join('planning', 'b.md'))) return sources.planningB;
  if (filePath.endsWith(path.join('planning', 'plan.md'))) return sources.planningPlan;
  if (filePath.endsWith(path.join('implementation', 'a.md'))) return sources.implementationA;
  if (filePath.endsWith(path.join('implementation', 'b.md'))) return sources.implementationB;
  if (filePath.endsWith(path.join('implementation', 'plan.md'))) return sources.implementationPlan;
  throw new Error(`Unexpected artifact path ${filePath}`);
}

export interface DeliveryFixtureState {
  phase: IssuePhase;
  status: VersionedParsedRunStatus;
  artifacts: ArtifactSources;
}

function deliveryFixtureCommand(request: CommandRequest, state: DeliveryFixtureState): CommandResult {
  if (request.command === 'git') {
    return request.args.includes('worktree')
      ? { exitStatus: 0, stdout: 'worktree D:\\repo\n', stderr: '' }
      : { exitStatus: 0, stdout: `${'ab'.repeat(20)}\n`, stderr: '' };
  }
  const verb = request.args[1];
  if (request.command === 'bun' && verb === 'phase') {
    return {
      exitStatus: 0,
      stdout: JSON.stringify({
        target: 'series',
        series: 'series',
        leaf: 'sample',
        phase: state.phase,
        stateFilePath: 'issues/open/series/state.yaml'
      }),
      stderr: ''
    };
  }
  if (request.command === 'bun' && verb === 'status-read') {
    return {
      exitStatus: 0,
      stdout: JSON.stringify({
        slug: 'sample',
        phase: state.phase,
        runStatusFilePath: 'issues/open/series/run-status.yaml',
        statusState: 'present',
        status: statusReadBoundaryFixture(state.status),
        terminalSentence: 'fixture'
      }),
      stderr: ''
    };
  }
  if (request.args[1] === 'report-metadata') return { exitStatus: 0, stdout: '', stderr: '' };
  throw new Error(`Unexpected delivery fixture command ${request.command} ${request.args.join(' ')}`);
}

export function deliveryFixtureEffects(state: DeliveryFixtureState, config: IssuesOrchestrator): HostEffects {
  return {
    spawnRelease: (): Promise<{ pid: number }> => Promise.resolve().then(() => ({ pid: 1 })),
    execute: (request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => deliveryFixtureCommand(request, state)),
    readText: (filePath: string): Promise<string> =>
      Promise.resolve().then(() => artifactSourceText(filePath, state.artifacts)),
    listDirectory: (): Promise<readonly string[]> => Promise.resolve([]),
    readWatchSources: captureWatchSourceSnapshot,
    readUncommittedSourcePaths: (): Promise<readonly string[]> => Promise.resolve([]),
    appendText: (): Promise<void> => Promise.resolve().then(() => undefined),
    fileExists: (filePath: string): Promise<boolean> => Promise.resolve().then(() => filePath.endsWith('.md')),
    createTextExclusive: (): Promise<boolean> => Promise.resolve().then(() => true),
    writeTextAtomic: (): Promise<void> => Promise.resolve().then(() => undefined),
    removeFile: (): Promise<void> => Promise.resolve().then(() => undefined),
    findTranscript: (runtime: RuntimeKind): Promise<TranscriptSource> =>
      Promise.resolve().then(() =>
        runtime === 'claude'
          ? { sourcePath: 'claude.jsonl', raw: transcriptFixtures().claude }
          : { sourcePath: 'pi.jsonl', raw: transcriptFixtures().pi }
      ),
    resolveContextWindow: (): Promise<number> => Promise.resolve().then(() => 1_000_000),
    readOrchestratorConfig: (): Promise<IssuesOrchestrator | undefined> => Promise.resolve().then(() => config),
    discoverMergeQueueSummary: () =>
      Promise.resolve().then(() => ({
        eligibleIdentities: [],
        eligibleCount: 0,
        signature: 'fixture',
        heldExclusions: []
      })),
    reconcileDedicatedMergerOwnership: () => Promise.resolve(healthyMergerFixture()),
    initializeDiagnosticsRun: (): DiagnosticsRun => ({ runId: 'fixture', filePath: 'fixture.jsonl' }),
    makeDirectoryExclusive: (): Promise<boolean> => Promise.resolve().then(() => true),
    removeDirectory: (): Promise<void> => Promise.resolve().then(() => undefined),
    processStartedAt: (): Promise<string | undefined> => Promise.resolve().then(() => 'fixture-start'),
    sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
    now: (): string => '2026-07-28T12:00:00.000Z',
    pid: 1,
    herdrBinPath: 'herdr-fixture',
    homeDirectory: 'D:\\home',
    temporaryDirectory: 'D:\\temp',
    socketPath: 'fixture.sock',
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    execRoot: 'D:\\repo',
    subscribeControls: (): (() => void) => (): void => undefined,
    openTriggerSource: (): ReturnType<typeof createManualTriggerSource> => createManualTriggerSource(),
    log: (): void => undefined,
    warn: (): void => undefined
  };
}
