#!/usr/bin/env bun

/* eslint-disable max-lines -- the shared harness keeps one scheduler cycle's command/state fixture seam together. */

import * as fs from 'fs';
import * as path from 'path';
import type { IssuePhase, IssuesOrchestrator } from '../lifecycle';
import { type MergeQueueSummary } from '../merge-drain';
import type { EndObservation, ReleaseLaunch, WatchControls } from './adoption-lock-policy';
import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import { CommandExecutionError } from './command-boundaries';
import type { HostEffects, OperationalState } from './connector-contract';
import type { CommandResult } from './diagnostics-rendering';
import { emptySessionSnapshotRaw } from './discovery-isolation-self-test';
import type { WatchHostFixtureOptions, WatchHostFixtureResult } from './dispatch-delivery-self-test';
import type { RuntimeKind } from './driver-model';
import { PAIR_ORCHESTRATOR_ENTRY_PATH } from './entry-path';
import type { VersionedParsedRunStatus } from './lifecycle-boundary-model';
import { artifactSourceText, statusReadBoundaryFixture } from './pair-bind-self-test';
import type { StartedDelivery } from './postcondition-policy';
import type { WatchWorkerOptions } from './reconciliation-contract';
import { createOperationalState } from './reconciliation-scheduler';
import { baseArtifactSources, templateConfig, transcriptFixtures } from './self-test-fixtures';
import type { PendingQuestionMarker } from './pending-question-codec';
import {
  closePendingQuestionMarker,
  openPendingQuestionMarker,
  readPendingQuestionMarkers
} from './pending-question-store';
import {
  createManualTriggerSource,
  type SupervisionTrigger,
  type SupervisionTriggerSource
} from './supervision-trigger-source';
import { watchSourceSnapshotFixture } from './test-harness';
import type { TranscriptSource } from './transcript-policy';
import { watchLifecyclePath, watchMergeDrainPath } from './wake-actions';
import { runWatchHost } from './watch-supervisor';

interface PendingQuestionWatchFixtureOptions {
  pendingQuestionInitial?: readonly PendingQuestionMarker[];
  pendingQuestionWakes?: readonly (readonly PendingQuestionMarker[])[];
  snapshotFailure?: Error;
  onCommand?(command: string): void;
  onLog?(message: string): void;
  onWarning?(message: string): void;
}

type WatchHostFixtureRunOptions = WatchHostFixtureOptions & PendingQuestionWatchFixtureOptions;

interface WatchFixtureState {
  sourceReads: string[];
  commands: string[];
  driverIndex: number;
  lifecycleIndex: number;
  mergeDrainIndex: number;
  sleepCalls: number;
}

const nextSnapshot = (snapshots: readonly string[], index: number): string =>
  snapshots[Math.min(index, snapshots.length - 1)];

function supervisionReconcileFixtureResult(request: Parameters<HostEffects['execute']>[0]): CommandResult | undefined {
  const expected =
    path.join(request.cwd, 'issues', '.scripts', 'issue-master-liveness.ts') + '\0reconcile-lanes\0--continuous';
  if (request.command !== process.execPath || request.args.join('\0') !== expected) return undefined;
  return {
    exitStatus: 0,
    stdout: 'Supervision lanes: launched none\nSupervision lanes: next-deadline-at none\n',
    stderr: ''
  };
}

function watchFixtureCommandResult(
  request: Parameters<HostEffects['execute']>[0],
  options: WatchHostFixtureRunOptions
): Promise<CommandResult> {
  return Promise.resolve().then(() => {
    if (request.command === 'bun' && request.args.includes('pair-targets')) {
      return { exitStatus: 0, stdout: '[]', stderr: '' };
    }
    if (request.args.slice(0, 2).join(' ') === 'notification show') {
      return { exitStatus: 0, stdout: '', stderr: '' };
    }
    if (request.args.slice(0, 2).join(' ') === 'api snapshot') {
      options.onSnapshot?.();
      if (options.snapshotFailure !== undefined) throw options.snapshotFailure;
      return { exitStatus: 0, stdout: emptySessionSnapshotRaw(), stderr: '' };
    }
    if (!request.args.includes('status-migrate-all')) {
      throw new Error(`unexpected watch fixture command ${JSON.stringify(request)}`);
    }
    if (options.migrationFailure === true) {
      throw new CommandExecutionError(request, 'nonzero-exit', 1, '', 'status-migrate-all failed', 'Command failed');
    }
    return { exitStatus: 0, stdout: JSON.stringify(options.migrationResults ?? { results: [] }), stderr: '' };
  });
}

function executeWatchFixture(
  request: Parameters<HostEffects['execute']>[0],
  options: WatchHostFixtureRunOptions,
  state: WatchFixtureState
): Promise<CommandResult> {
  const command = [request.command, ...request.args].join(' ');
  state.commands.push(command);
  options.onCommand?.(command);
  const supervisionResult = supervisionReconcileFixtureResult(request);
  if (supervisionResult !== undefined) return Promise.resolve(supervisionResult);
  return watchFixtureCommandResult(request, options);
}

function readWatchFixtureText(
  filePath: string,
  options: WatchHostFixtureRunOptions,
  state: WatchFixtureState,
  base: HostEffects
): Promise<string> {
  const source = [
    { path: PAIR_ORCHESTRATOR_ENTRY_PATH, snapshots: options.driverSnapshots, index: 'driverIndex' as const },
    { path: watchLifecyclePath(), snapshots: options.lifecycleSnapshots, index: 'lifecycleIndex' as const },
    { path: watchMergeDrainPath(), snapshots: options.mergeDrainSnapshots, index: 'mergeDrainIndex' as const }
  ].find((candidate) => candidate.path === filePath);
  if (source === undefined) return base.readText(filePath);
  state.sourceReads.push(filePath);
  state[source.index] += 1;
  return Promise.resolve(nextSnapshot(source.snapshots, state[source.index] - 1));
}

function readWatchFixtureSources(
  options: WatchHostFixtureRunOptions,
  state: WatchFixtureState
): Promise<ReturnType<typeof watchSourceSnapshotFixture>> {
  state.sourceReads.push(PAIR_ORCHESTRATOR_ENTRY_PATH, watchLifecyclePath(), watchMergeDrainPath());
  state.driverIndex += 1;
  state.lifecycleIndex += 1;
  state.mergeDrainIndex += 1;
  return Promise.resolve(
    watchSourceSnapshotFixture({
      driverText: nextSnapshot(options.driverSnapshots, state.driverIndex - 1),
      lifecycleText: nextSnapshot(options.lifecycleSnapshots, state.lifecycleIndex - 1),
      mergeDrainText: nextSnapshot(options.mergeDrainSnapshots, state.mergeDrainIndex - 1)
    })
  );
}

function replacePendingQuestionFixture(root: string, markers: readonly PendingQuestionMarker[]): void {
  const current = readPendingQuestionMarkers(root);
  current.markers.forEach((marker) => closePendingQuestionMarker({ controlRoot: root, paneId: marker.pane_id }));
  current.failures.forEach((failure) => fs.unlinkSync(failure.filePath));
  markers.forEach((marker) => openPendingQuestionMarker({ controlRoot: root, marker }));
}

function createWatchHostFixtureEffects(
  root: string,
  options: WatchHostFixtureRunOptions,
  base: HostEffects,
  state: WatchFixtureState
): HostEffects {
  let configIndex = 0;
  const configs = options.configs ?? [templateConfig(), templateConfig()];
  return {
    ...base,
    execute: (request): Promise<CommandResult> => executeWatchFixture(request, options, state),
    spawnRelease: (): Promise<ReleaseLaunch> => Promise.resolve().then(() => ({ pid: 1001 })),
    readText: (filePath): Promise<string> => readWatchFixtureText(filePath, options, state, base),
    readWatchSources: () => readWatchFixtureSources(options, state),
    readOrchestratorConfig: (): Promise<IssuesOrchestrator | undefined> =>
      Promise.resolve().then(() => {
        const config = configs[Math.min(configIndex, configs.length - 1)];
        configIndex += 1;
        return config;
      }),
    discoverMergeQueueSummary: (): Promise<MergeQueueSummary> =>
      Promise.resolve({ eligibleIdentities: [], eligibleCount: 0, signature: 'empty', heldExclusions: [] }),
    processStartedAt: (): Promise<string | undefined> => Promise.resolve().then(() => 'start-901'),
    log: (message): void => options.onLog?.(message),
    warn: (message): void => options.onWarning?.(message),
    openTriggerSource: (): SupervisionTriggerSource => {
      const source = createManualTriggerSource();
      let wakeIndex = 0;
      return {
        ...source,
        next: async (deadline, signal): Promise<SupervisionTrigger> => {
          const markers = options.pendingQuestionWakes?.[wakeIndex];
          if (markers !== undefined) {
            replacePendingQuestionFixture(root, markers);
            options.onCommand?.('trigger:file-change');
            wakeIndex += 1;
            return { kind: 'file-change' };
          }
          return source.next(deadline, signal);
        }
      };
    },
    sleep: (): Promise<void> =>
      Promise.resolve().then(() => {
        state.sleepCalls += 1;
      }),
    subscribeControls: (controls): (() => void) => {
      options.onSubscribe?.(controls);
      return (): void => undefined;
    }
  };
}

export async function runWatchHostFixture(
  root: string,
  options: WatchHostFixtureRunOptions
): Promise<WatchHostFixtureResult> {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[901, 'start-901']])
  };
  const base = memoryLockEffects(root, 901, store);
  const diagnosticsPath = path.join(root, 'issues', 'run', 'pair-orchestrator', 'fixture.jsonl');
  store.files.set(diagnosticsPath, '');
  const state: WatchFixtureState = {
    sourceReads: [],
    commands: [],
    driverIndex: 0,
    lifecycleIndex: 0,
    mergeDrainIndex: 0,
    sleepCalls: 0
  };
  const effects = createWatchHostFixtureEffects(root, options, base, state);
  if (options.pendingQuestionInitial !== undefined) replacePendingQuestionFixture(root, options.pendingQuestionInitial);
  return {
    outcome: await runWatchHost(
      {
        execRoot: root,
        workspaceId: 'workspace-1',
        paneId: 'pane-driver',
        launchOwner: { kind: 'operator-shell-owned' },
        once: options.once,
        pauseFilePath: path.join(root, 'pause.flag'),
        diagnostics: {
          run: { runId: '20260730T000000000Z', filePath: diagnosticsPath },
          available: true,
          firstWorker: true
        }
      },
      effects
    ),
    sourceReads: state.sourceReads,
    commands: state.commands,
    sleepCalls: state.sleepCalls
  };
}

export interface WatchHostLifecycleState {
  phase: IssuePhase;
  status: VersionedParsedRunStatus;
}

export interface WatchHostSchedulerHarnessOptions {
  root: string;
  pauseFilePath: string;
  lifecycleStates: Readonly<Record<string, readonly WatchHostLifecycleState[]>>;
  readConfig?: () => IssuesOrchestrator | undefined;
  readDriverText?: () => string;
  readLifecycleText?: () => string;
  readMergeDrainText?: () => string;
  onPauseVisible?: () => void;
  sleep?: () => Promise<void>;
}

export interface WatchHostSchedulerHarness {
  effects: HostEffects;
  operational: OperationalState;
  notifications: string[];
  logs: string[];
  controls(): WatchControls;
  completions: Map<string, number>;
}

function schedulerBunResult(
  request: Parameters<HostEffects['execute']>[0],
  lifecycleStateFor: (label: string) => WatchHostLifecycleState
): CommandResult | undefined {
  if (request.command !== 'bun') return undefined;
  const verb = request.args[1];
  if (verb === 'resolve') {
    const label = request.args[2];
    const state = lifecycleStateFor(label);
    return {
      exitStatus: 0,
      stdout: JSON.stringify({
        target: 'issue',
        slug: label,
        phase: state.phase,
        stateFilePath: `issues/open/${label}/state.yaml`
      }),
      stderr: ''
    };
  }
  if (verb !== 'phase' && verb !== 'status-read') return undefined;
  const slug = request.args[3];
  const state = lifecycleStateFor(slug);
  return {
    exitStatus: 0,
    stdout: JSON.stringify(
      verb === 'phase'
        ? { target: 'issue', slug, phase: state.phase, stateFilePath: `issues/open/${slug}/state.yaml` }
        : {
            slug,
            phase: state.phase,
            runStatusFilePath: `issues/open/${slug}/run-status.yaml`,
            statusState: 'present',
            status: statusReadBoundaryFixture(state.status),
            terminalSentence: 'fixture'
          }
    ),
    stderr: ''
  };
}

function executeSchedulerFixture(
  request: Parameters<HostEffects['execute']>[0],
  root: string,
  lifecycleStateFor: (label: string) => WatchHostLifecycleState
): Promise<CommandResult> {
  return Promise.resolve().then(() => {
    const supervisionResult = supervisionReconcileFixtureResult(request);
    if (supervisionResult !== undefined) return supervisionResult;
    if (request.args.includes('status-migrate-all')) {
      return { exitStatus: 0, stdout: JSON.stringify({ results: [] }), stderr: '' };
    }
    const gitCommand = request.args.join(' ');
    if (request.command === 'git' && gitCommand === 'worktree list --porcelain') {
      return { exitStatus: 0, stdout: `worktree ${root}\nHEAD ${'a'.repeat(40)}\n`, stderr: '' };
    }
    if (request.command === 'git' && gitCommand === 'rev-parse HEAD') {
      return { exitStatus: 0, stdout: `${'a'.repeat(40)}\n`, stderr: '' };
    }
    if (request.command === 'git' && gitCommand.startsWith('diff --name-only ')) {
      return { exitStatus: 0, stdout: '', stderr: '' };
    }
    const result = schedulerBunResult(request, lifecycleStateFor);
    if (result !== undefined) return result;
    throw new Error(`Unexpected watch-host scheduler command ${request.command} ${gitCommand}`);
  });
}

function readSchedulerFixtureText(
  filePath: string,
  options: WatchHostSchedulerHarnessOptions,
  store: MemoryLockStore
): string {
  const source = new Map<string, () => string>([
    [PAIR_ORCHESTRATOR_ENTRY_PATH, () => options.readDriverText?.() ?? 'driver-a'],
    [watchLifecyclePath(), () => options.readLifecycleText?.() ?? 'lifecycle-a'],
    [watchMergeDrainPath(), () => options.readMergeDrainText?.() ?? 'merge-drain-a']
  ]).get(filePath);
  if (source !== undefined) return source();
  if (filePath.endsWith('slot-default')) return filePath.includes('.claude') ? 'a' : 'b';
  const stored = store.files.get(filePath);
  if (stored !== undefined) return stored;
  if (filePath.endsWith('.md')) return artifactSourceText(filePath, baseArtifactSources());
  throw new Error(`Unexpected watch-host scheduler read ${filePath}`);
}

function schedulerFixtureFileExists(
  filePath: string,
  options: WatchHostSchedulerHarnessOptions,
  store: MemoryLockStore
): boolean {
  if (filePath === options.pauseFilePath && store.files.has(filePath)) {
    queueMicrotask(() => options.onPauseVisible?.());
  }
  return [
    filePath.endsWith('SKILL.md'),
    filePath.endsWith('slot-default'),
    filePath.endsWith('.md'),
    store.files.has(filePath),
    store.directories.has(filePath)
  ].some(Boolean);
}

function schedulerHarnessResult(fixture: {
  root: string;
  effects: HostEffects;
  notifications: string[];
  logs: string[];
  controls: () => WatchControls;
  completions: Map<string, number>;
}): WatchHostSchedulerHarness {
  const { root, effects, notifications, logs, controls, completions } = fixture;
  return {
    effects,
    operational: createOperationalState({
      kind: 'available',
      run: {
        runId: '20260731T120000000Z-fixture',
        filePath: path.join(root, 'issues', 'run', 'pair-orchestrator', 'fixture.jsonl')
      },
      nextReferenceNumber: 1
    }),
    notifications,
    logs,
    controls,
    completions
  };
}

function schedulerLifecycleState(
  options: WatchHostSchedulerHarnessOptions,
  completions: Map<string, number>,
  label: string
): WatchHostLifecycleState {
  const states = options.lifecycleStates[label];
  if (states === undefined) throw new Error(`Missing watch-host lifecycle fixture for ${label}`);
  return states[Math.min(completions.get(label) ?? 0, states.length - 1)];
}

// The host waits on the supervision trigger source between cycles, where production wakes
// arrive as herdr pane events. The fixtures scripted their progress on the former poll sleep,
// so the wrapper replays that pacing per wait and synthesizes the pane wake; a queued stop
// trigger still wins on priority.
function scriptedTriggerSource(sleep: (() => Promise<void>) | undefined): SupervisionTriggerSource {
  const source = createManualTriggerSource();
  return {
    ...source,
    next: async (deadline, signal): Promise<SupervisionTrigger> => {
      await (sleep?.() ?? Promise.resolve());
      source.push({ kind: 'pane-status' });
      return source.next(deadline, signal);
    }
  };
}

export function createWatchHostSchedulerHarness(options: WatchHostSchedulerHarnessOptions): WatchHostSchedulerHarness {
  const store: MemoryLockStore = {
    directories: new Set(),
    files: new Map(),
    processStartedAt: new Map([[903, 'start-903']])
  };
  const base = memoryLockEffects(options.root, 903, store);
  const notifications: string[] = [];
  const logs: string[] = [];
  const completions = new Map<string, number>();
  const transcripts = transcriptFixtures();
  let subscribedControls: WatchControls | undefined;
  const lifecycleStateFor = (label: string): WatchHostLifecycleState =>
    schedulerLifecycleState(options, completions, label);
  const effects: HostEffects = {
    ...base,
    execute: (request): Promise<CommandResult> => executeSchedulerFixture(request, options.root, lifecycleStateFor),
    readText: (filePath): Promise<string> => Promise.resolve(readSchedulerFixtureText(filePath, options, store)),
    readWatchSources: () =>
      Promise.resolve().then(() =>
        watchSourceSnapshotFixture({
          driverText: options.readDriverText?.() ?? 'driver-a',
          lifecycleText: options.readLifecycleText?.() ?? 'lifecycle-a',
          mergeDrainText: options.readMergeDrainText?.() ?? 'merge-drain-a'
        })
      ),
    fileExists: (filePath): Promise<boolean> => Promise.resolve(schedulerFixtureFileExists(filePath, options, store)),
    createTextExclusive: (filePath, content): Promise<boolean> =>
      Promise.resolve().then(() => {
        if (store.files.has(filePath)) return false;
        store.files.set(filePath, content);
        return true;
      }),
    writeTextAtomic: (filePath, content): Promise<void> =>
      Promise.resolve().then(() => {
        store.files.set(filePath, content);
      }),
    removeFile: (filePath): Promise<void> =>
      Promise.resolve().then(() => {
        store.files.delete(filePath);
      }),
    findTranscript: (runtime: RuntimeKind): Promise<TranscriptSource> =>
      Promise.resolve().then(() =>
        runtime === 'claude'
          ? { sourcePath: 'claude.jsonl', raw: transcripts.claude }
          : { sourcePath: 'pi.jsonl', raw: transcripts.pi }
      ),
    resolveContextWindow: (): Promise<number> => Promise.resolve().then(() => 1_000_000),
    readOrchestratorConfig: (): Promise<IssuesOrchestrator | undefined> =>
      Promise.resolve().then(() => options.readConfig?.() ?? templateConfig()),
    processStartedAt: (pid): Promise<string | undefined> =>
      Promise.resolve().then(() => (pid === 903 ? 'start-903' : undefined)),
    sleep: options.sleep ?? ((): Promise<void> => Promise.resolve().then(() => undefined)),
    openTriggerSource: (): SupervisionTriggerSource => scriptedTriggerSource(options.sleep),
    now: (): string => '2026-07-28T12:00:00.000Z',
    subscribeControls: (controls): (() => void) => {
      subscribedControls = controls;
      return (): void => undefined;
    },
    log: (message): void => {
      logs.push(message);
    },
    warn: (message): void => {
      logs.push(message);
    }
  };
  return schedulerHarnessResult({
    root: options.root,
    effects,
    notifications,
    logs,
    controls: (): WatchControls => {
      if (subscribedControls === undefined) throw new Error('Watch controls were not subscribed');
      return subscribedControls;
    },
    completions
  });
}

export function detachedOnAbort(started: StartedDelivery, signal: AbortSignal | undefined): Promise<EndObservation> {
  if (signal?.aborted) return Promise.resolve({ kind: 'detached', started });
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error('watch-host fixture timed out waiting for abort-driven detachment')),
      3_000
    );
    const finish = (): void => {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', finish);
      resolve({ kind: 'detached', started });
    };
    signal?.addEventListener('abort', finish, { once: true });
  });
}

export function watchWorkerFixtureOptions(execRoot: string, pauseFilePath: string, once: boolean): WatchWorkerOptions {
  return {
    execRoot,
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'operator-shell-owned' },
    once,
    pauseFilePath,
    diagnostics: {
      run: {
        runId: '20260731T120000000Z-fixture',
        filePath: path.join(execRoot, 'issues', 'run', 'pair-orchestrator', 'fixture.jsonl')
      },
      available: true,
      firstWorker: false
    }
  };
}
