#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  parseCheckpointContextRotationState,
  writeCheckpointContextRotationState,
  type CheckpointContextRotationState,
  type CheckpointScope
} from '../../../checkpoint-context-rotation';
import {
  parseIssueMasterMonitorEpochState,
  writeIssueMasterMonitorEpochState,
  type MonitorEpochState
} from '../../monitor-epochs';
import {
  issueMasterWorkspaceDirectory,
  mergeOwnedExtensions,
  observeBoard,
  readPersistedLivenessState,
  type LivenessState
} from '../../../issue-master-liveness';
import {
  type GitObservationRequest,
  type ObservationResult,
  type PathObservationResult,
  type RotationWarning
} from '../../../issue-master-session-rotation';
import { listPairTargetsResult, reportSeriesInconsistencies, type ActivePairTarget } from '../../../lifecycle';
import { agentRespawnRequest, driverHostArguments, launchLane } from '../../lane-launch';
import { pauseFlagPath } from '../../../lifecycle/repository-discovery';
import { observeSessionRegistryVerdict } from '../../session-registry-process';
import type { SessionRegistryVerdict } from '../../session-registry-model';
import { persistWatchdogLivenessState, withEventSourceState } from '../event-source-observation';
import { captureWatchdogSourceSnapshot, watchdogSourcePaths } from '../watchdog-sources';
import {
  CommandExecutionError as PairCommandExecutionError,
  classifyPromptSurface,
  createSelfWriteFileChangeFilter,
  createSupervisionTriggerSource,
  findTranscriptSource,
  stripFaintGhostText,
  type HostEffects,
  type HerdrEventConnectionState,
  type CommandRequest as PairCommandRequest,
  type CommandResult as PairCommandResult,
  type RuntimeKind,
  type SessionSnapshot
} from '../../../pair-orchestrator';
import type {
  LockDependencies,
  SerializedStateUpdater,
  TransportDependencies,
  WarningRecord,
  WatchdogLaunchScope,
  WatchdogScope
} from '../watchdog-contract';
import { readDefaultContextSidecar } from './context-sidecar';
import { paneReadRequest, readDefaultSurface } from './surface-read';

export { parseContextSidecarMetric } from './context-sidecar';
export { paneReadRequest } from './surface-read';
import {
  deliverEscalationPayload,
  readEscalationConfig,
  readHeldOperatorGates
} from '../escalation/escalation-delivery';
import type { EscalationWarningRecord } from '../escalation/escalation-model';
import {
  CommandExecutionError,
  activePairTargetRef,
  defaultCheckpointHostDependencies,
  observeGitCommand,
  observePathAtRevision,
  processStartedAtRequest,
  readRotationConfig,
  runCommandWithRetry,
  runHerdr,
  structuredWarning
} from '../watchdog-contract';

function currentLocalDate(): string {
  const now = new Date();
  return `${now.getFullYear().toString().padStart(4, '0')}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`;
}

function escalationDependencies(): Pick<
  TransportDependencies,
  'deliverEscalation' | 'escalationConfig' | 'readHeldOperatorGates' | 'warnEscalation'
> {
  return {
    deliverEscalation: deliverEscalationPayload,
    escalationConfig: (scope: WatchdogScope): ReturnType<typeof readEscalationConfig> =>
      readEscalationConfig(scope.controlRoot),
    readHeldOperatorGates: (scope: WatchdogScope): ReturnType<typeof readHeldOperatorGates> =>
      readHeldOperatorGates(scope.controlRoot),
    warnEscalation: (record: EscalationWarningRecord): void => {
      console.warn(JSON.stringify(record));
    }
  };
}

function currentSessionRegistryVerdict(scope: WatchdogLaunchScope): SessionRegistryVerdict {
  return observeSessionRegistryVerdict(scope.controlRoot, { workspaceId: scope.workspaceId, paneId: scope.paneId });
}

function openWatchdogTriggerSource(
  scope: WatchdogScope,
  acceptFileChange: (filePath: string) => boolean,
  connectionState: (state: HerdrEventConnectionState) => void
): ReturnType<typeof createSupervisionTriggerSource> {
  const socketPath = process.env.HERDR_SOCKET_PATH;
  if (socketPath === undefined || socketPath.length === 0)
    throw new Error('HERDR_SOCKET_PATH is required for the issue-master watchdog event subscription');
  const workspaceDirectory = issueMasterWorkspaceDirectory(scope.controlRoot, scope.workspaceId);
  fs.mkdirSync(workspaceDirectory, { recursive: true });
  const discovery = listPairTargetsResult(scope.controlRoot);
  reportSeriesInconsistencies('watchdog-infrastructure', discovery.inconsistencies);
  const lifecycleFiles = discovery.targets.flatMap((target) => [
    path.join(scope.controlRoot, target.stateFilePath),
    path.join(scope.controlRoot, target.pairRoot, 'run-status.yaml')
  ]);
  return createSupervisionTriggerSource({
    socketPath,
    filePaths: [...lifecycleFiles, path.join(workspaceDirectory, 'liveness.json'), watchdogHandoverDirectory(scope)],
    sourcePaths: watchdogSourcePaths(),
    acceptFileChange,
    refresh: (): Promise<void> =>
      Promise.resolve().then(() => {
        runHerdr(scope.controlRoot, ['api', 'snapshot']);
      }),
    warn: (record): void => console.warn(JSON.stringify(record)),
    connectionState
  });
}

function warnRotation(record: RotationWarning): void {
  console.warn(JSON.stringify(record));
}

// The ownerless-lane respawn effect: a detached pair watch host bound to the issue-master pane,
// mirroring the session-owned internal launch (`watch --session-owner`). The spawned CLI resolves
// the current session from the Herdr snapshot itself, and the session lock guarantees a duplicate
// spawn refuses cleanly while a live owner exists.
export function defaultDriverHostArguments(controlRoot: string, pauseDirectory: string): readonly string[] {
  return driverHostArguments(controlRoot, pauseFlagPath(pauseDirectory, controlRoot));
}

function spawnDefaultDriverHost(scope: WatchdogScope, request: { paneId: string }): void {
  const pauseDirectory = runHerdr(scope.controlRoot, ['plugin', 'config-dir', 'tamdoma-issue-lifecycle']).trim();
  launchLane(
    {
      args: defaultDriverHostArguments(scope.controlRoot, pauseDirectory),
      command: process.execPath,
      cwd: scope.controlRoot,
      lane: 'driver'
    },
    { paneId: request.paneId, workspaceId: scope.workspaceId },
    (record): void => {
      structuredWarning({
        boundary: 'process',
        command: process.execPath,
        args: ['pair-orchestrator.ts', 'watch', '--session-owner'],
        cwd: scope.controlRoot,
        status: null,
        stdout: '',
        stderr: record.message,
        timeoutMs: 0
      });
    }
  );
}

function respawnDefaultAgentPane(scope: WatchdogScope, request: { paneId: string; runtime: RuntimeKind }): void {
  launchLane(
    agentRespawnRequest({ controlRoot: scope.controlRoot, paneId: request.paneId, runtime: request.runtime }),
    { paneId: request.paneId, workspaceId: scope.workspaceId },
    (record): void => {
      structuredWarning({
        boundary: 'process',
        command: process.execPath,
        args: ['launch-agent.ts', request.paneId, request.runtime],
        cwd: scope.controlRoot,
        status: null,
        stdout: '',
        stderr: record.message,
        timeoutMs: 0
      });
    }
  );
}

function gitObservationDependencies(): Pick<
  TransportDependencies,
  'addLog' | 'head' | 'mergeBase' | 'pathExistsAtHead'
> {
  const warn = structuredWarning;
  return {
    addLog: (scope: WatchdogScope, request: GitObservationRequest): ObservationResult =>
      observeGitCommand(
        {
          command: 'git',
          args: [
            '-C',
            scope.controlRoot,
            'log',
            '--format=commit:%H',
            '--name-status',
            '--diff-filter=A',
            `${request.baselineHead}..${request.observedHead}`,
            '--',
            request.expectedPath
          ],
          cwd: scope.controlRoot,
          timeoutMs: 10_000
        },
        warn
      ),
    head: (scope: WatchdogScope): ObservationResult =>
      observeGitCommand(
        {
          command: 'git',
          args: ['-C', scope.controlRoot, 'rev-parse', 'HEAD'],
          cwd: scope.controlRoot,
          timeoutMs: 10_000
        },
        warn
      ),
    mergeBase: (scope: WatchdogScope, request: GitObservationRequest): ObservationResult =>
      observeGitCommand(
        {
          command: 'git',
          args: ['-C', scope.controlRoot, 'merge-base', request.baselineHead, request.observedHead],
          cwd: scope.controlRoot,
          timeoutMs: 10_000
        },
        warn
      ),
    pathExistsAtHead: (scope: WatchdogScope, request: GitObservationRequest): PathObservationResult =>
      observePathAtRevision(
        {
          command: 'git',
          args: ['-C', scope.controlRoot, 'ls-tree', '--name-only', request.observedHead, '--', request.expectedPath],
          cwd: scope.controlRoot,
          timeoutMs: 10_000
        },
        request.expectedPath,
        warn
      )
  };
}

export function defaultDependencies(): TransportDependencies {
  const warn = structuredWarning;
  const livenessWrites = createSelfWriteFileChangeFilter((filePath): string | null =>
    fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null
  );
  let eventSourceState: HerdrEventConnectionState = 'reconnecting';
  return {
    ...gitObservationDependencies(),
    checkpointHost: defaultCheckpointHostDependencies(),
    ...escalationDependencies(),
    listRootFiles: (scope: WatchdogScope): readonly string[] => fs.readdirSync(scope.controlRoot),
    localDate: currentLocalDate,
    now: (): string => new Date().toISOString(),
    nowMs: (): number => Date.now(),
    observe: (scope: WatchdogScope, previous: LivenessState | null) =>
      withEventSourceState(observeBoard(scope.controlRoot, scope.workspaceId, previous), eventSourceState),
    pathExists: (scope: WatchdogScope, relativePath: string): boolean =>
      fs.existsSync(path.join(scope.controlRoot, relativePath)),
    // The runtime's own context accounting, teed per session into
    // ~/.claude/context-window/<sessionId>.json. Absent (new or non-claude session) and
    // still-unreported (null percentage) sidecars are legitimate quiet states.
    readContextSidecar: readDefaultContextSidecar,
    readState: (scope: WatchdogScope): LivenessState | null =>
      readPersistedLivenessState(scope.controlRoot, scope.workspaceId),
    readSurface: (scope: WatchdogScope, paneId: string): ReturnType<typeof readDefaultSurface> =>
      readDefaultSurface(scope.controlRoot, paneId),
    rotationConfig: (scope: WatchdogScope): ReturnType<typeof readRotationConfig> =>
      readRotationConfig(scope.controlRoot),
    runHerdr: (scope: WatchdogScope, args: readonly string[]): string => runHerdr(scope.controlRoot, args),
    respawnAgentPane: respawnDefaultAgentPane,
    spawnDriverHost: spawnDefaultDriverHost,
    sessionRegistryVerdict: currentSessionRegistryVerdict,
    sleep: (milliseconds): Promise<void> => Bun.sleep(milliseconds),
    openLoopTriggerSource: (scope) =>
      openWatchdogTriggerSource(
        scope,
        (filePath): boolean => livenessWrites.accept(filePath),
        (state): void => {
          eventSourceState = state;
        }
      ),
    watchdogSourceSnapshot: captureWatchdogSourceSnapshot,
    warn,
    warnRotation,
    writeState: (scope, state): void =>
      persistWatchdogLivenessState({
        scope,
        state,
        record: (filePath, content): void => livenessWrites.record(filePath, content)
      })
  };
}

export function ensureRunDirectory(scope: WatchdogScope): string {
  const directory = issueMasterWorkspaceDirectory(scope.controlRoot, scope.workspaceId);
  fs.mkdirSync(directory, { recursive: true });
  return directory;
}

export function createSerializedStateUpdater(
  scope: WatchdogScope,
  dependencies: TransportDependencies,
  fallbackState: LivenessState
): SerializedStateUpdater {
  let queue = Promise.resolve<LivenessState>(dependencies.readState(scope) ?? fallbackState);
  const latest = (): LivenessState => dependencies.readState(scope) ?? fallbackState;
  const mutate = (transform: (current: LivenessState) => LivenessState): Promise<LivenessState> => {
    const operation = queue.then((): LivenessState => {
      const nextState = transform(latest());
      dependencies.writeState(scope, nextState);
      return nextState;
    });
    queue = operation.then(
      (state) => state,
      () => latest()
    );
    return operation;
  };
  return {
    commitWake: (nextState: LivenessState): Promise<LivenessState> =>
      mutate((current) => ({
        ...nextState,
        extensions: mergeOwnedExtensions(current.extensions, nextState.extensions)
      })),
    mutate,
    readLatest: async (): Promise<LivenessState> => await queue
  };
}

export function classifyPaneSurface(
  scope: WatchdogScope,
  snapshot: SessionSnapshot,
  paneId: string,
  dependencies: TransportDependencies
): ReturnType<typeof classifyPromptSurface> {
  const paneText = runCommandWithRetry(
    paneReadRequest(scope.controlRoot, paneId),
    'herdr',
    (record) => dependencies.warn(record),
    () => dependencies.runHerdr(scope, paneReadRequest(scope.controlRoot, paneId).args)
  );
  return classifyPromptSurface(snapshot, paneId, stripFaintGhostText(paneText));
}

export function createConnectorEffects(
  scope: WatchdogScope,
  dependencies: TransportDependencies
): Pick<HostEffects, 'appendText' | 'execute' | 'findTranscript' | 'log' | 'now' | 'sleep' | 'warn'> {
  return {
    appendText: (filePath: string, content: string): Promise<void> => {
      fs.appendFileSync(filePath, content, 'utf8');
      return Promise.resolve();
    },
    execute: (request: PairCommandRequest): Promise<PairCommandResult> => {
      try {
        return Promise.resolve({
          exitStatus: 0,
          stdout: dependencies.runHerdr({ controlRoot: request.cwd, workspaceId: scope.workspaceId }, request.args),
          stderr: ''
        });
      } catch (error) {
        if (!(error instanceof CommandExecutionError)) throw error;
        return Promise.reject(
          new PairCommandExecutionError(
            request,
            error.status === null ? 'timeout' : 'nonzero-exit',
            error.status,
            error.stdout,
            error.stderr,
            error.message
          )
        );
      }
    },
    findTranscript: (runtime, sessionId) => Promise.resolve(findTranscriptSource(os.homedir(), runtime, sessionId)),
    log: (message: string): void => console.log(message),
    now: (): string => dependencies.now(),
    sleep: async (milliseconds: number): Promise<void> => {
      await dependencies.sleep(milliseconds);
    },
    warn: (message: string): void => console.warn(message)
  };
}

export function checkpointScope(target: ActivePairTarget, slot: 'a' | 'b'): CheckpointScope {
  return { target: activePairTargetRef(target), slot };
}

export function checkpointTrackerState(livenessState: LivenessState): CheckpointContextRotationState {
  return parseCheckpointContextRotationState(livenessState.extensions);
}

export function updateCheckpointState(
  livenessState: LivenessState,
  checkpointState: CheckpointContextRotationState
): LivenessState {
  return {
    ...livenessState,
    extensions: writeCheckpointContextRotationState(livenessState.extensions, checkpointState)
  };
}

export function monitorEpochState(livenessState: LivenessState): MonitorEpochState {
  return parseIssueMasterMonitorEpochState(livenessState.extensions);
}

export function updateMonitorEpochState(livenessState: LivenessState, epochState: MonitorEpochState): LivenessState {
  return {
    ...livenessState,
    extensions: writeIssueMasterMonitorEpochState(livenessState.extensions, epochState)
  };
}

export function lockDirectory(scope: WatchdogScope): string {
  return path.join(issueMasterWorkspaceDirectory(scope.controlRoot, scope.workspaceId), 'watchdog.lock');
}

export function ownerPath(scope: WatchdogScope): string {
  return path.join(lockDirectory(scope), 'owner.json');
}

export function watchdogHandoverDirectory(scope: WatchdogScope): string {
  return `${lockDirectory(scope)}.handover`;
}

export function processStartedAt(
  pid: number,
  warn: (record: WarningRecord) => void = structuredWarning
): string | undefined {
  const output = runCommandWithRetry(processStartedAtRequest(pid), 'process', warn).trim();
  return output.length === 0 ? undefined : output;
}

export function ownerRaw(scope: WatchdogLaunchScope, resolveStartedAt: (pid: number) => string | undefined): string {
  const startedAt = resolveStartedAt(process.pid);
  if (startedAt === undefined)
    throw new Error(
      `Current process identity is unavailable for watchdog lock ${JSON.stringify({ pid: process.pid })}`
    );
  return `${JSON.stringify({
    pid: process.pid,
    startedAt,
    sessionName: 'issue-master-watchdog',
    socketPath: 'issue-master-watchdog',
    workspaceId: scope.workspaceId,
    execRoot: scope.controlRoot,
    diagnosticsRunId: null,
    paneId: scope.paneId,
    ownership: scope.launchOwner
  })}\n`;
}

export function defaultLockDependencies(): LockDependencies {
  return {
    claimReclaim: (filePath: string, raw: string): boolean => {
      try {
        fs.writeFileSync(filePath, raw, { encoding: 'utf8', flag: 'wx' });
        return true;
      } catch (error) {
        if (error instanceof Error && 'code' in error && (error as NodeJS.ErrnoException).code === 'EEXIST')
          return false;
        throw error;
      }
    },
    createExclusive: (filePath: string, raw: string): boolean => {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      try {
        fs.writeFileSync(filePath, raw, { encoding: 'utf8', flag: 'wx' });
        return true;
      } catch (error) {
        if (error instanceof Error && 'code' in error && (error as NodeJS.ErrnoException).code === 'EEXIST')
          return false;
        throw error;
      }
    },
    listDirectory: (directory: string): readonly string[] =>
      fs.existsSync(directory) ? fs.readdirSync(directory) : [],
    mkdir: (directory: string): void => {
      fs.mkdirSync(directory);
    },
    now: (): string => new Date().toISOString(),
    processStartedAt,
    readText: (filePath: string): string => fs.readFileSync(filePath, 'utf8'),
    removeDirectory: (directory: string): void => {
      fs.rmSync(directory, { recursive: true, force: true });
    },
    removeFile: (filePath: string): void => {
      fs.rmSync(filePath);
    },
    writeText: (filePath: string, raw: string): void => {
      fs.writeFileSync(filePath, raw, 'utf8');
    }
  };
}

export function readLockOwnerRaw(filePath: string, dependencies: LockDependencies): string | null {
  try {
    return dependencies.readText(filePath);
  } catch (error) {
    if (!(error instanceof Error) || !('code' in error) || (error as NodeJS.ErrnoException).code !== 'ENOENT')
      throw error;
    return null;
  }
}
