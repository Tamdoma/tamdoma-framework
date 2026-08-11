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
  replacePersistedLivenessState,
  type LivenessState
} from '../../../issue-master-liveness';
import {
  type ContextMetric,
  type GitObservationRequest,
  type ObservationResult,
  type PathObservationResult,
  type RotationWarning
} from '../../../issue-master-session-rotation';
import { type ActivePairTarget } from '../../../lifecycle';
import { observeSessionRegistryVerdict } from '../../session-registry-process';
import type { SessionRegistryVerdict } from '../../session-registry-model';
import {
  CommandExecutionError as PairCommandExecutionError,
  classifyPromptSurface,
  findTranscriptSource,
  parseSnapshotEnvelope,
  stripFaintGhostText,
  type HostEffects,
  type CommandRequest as PairCommandRequest,
  type CommandResult as PairCommandResult,
  type SessionSnapshot
} from '../../../pair-orchestrator';
import type {
  CommandRequest,
  LockDependencies,
  SerializedStateUpdater,
  TransportDependencies,
  WarningRecord,
  WatchdogLaunchScope,
  WatchdogScope
} from '../watchdog-contract';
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
  herdrRequest,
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

class ContextSidecarParseError extends Error {
  constructor(source: string, message: string) {
    super(`context sidecar boundary error at ${source}: ${message}`);
    this.name = 'ContextSidecarParseError';
  }
}

type SidecarFields =
  | { kind: 'null-usage' }
  | { kind: 'invalid' }
  | { kind: 'valid'; tokens: number; updated: string; used: number; window: number };

function sidecarFields(record: object): SidecarFields {
  const values = record as Record<string, unknown>;
  const used = values.used_percentage;
  const tokens = values.total_input_tokens;
  const window = values.context_window_size;
  const updated = values.updated;
  if (used === null || tokens === null) return { kind: 'null-usage' };
  // Rotation compares absolute tokens; a sidecar without total_input_tokens (pre-retype
  // statusline tee) carries no usable signal and must not fabricate a zero count.
  if (typeof used !== 'number') return { kind: 'invalid' };
  if (typeof tokens !== 'number') return { kind: 'invalid' };
  if (typeof window !== 'number') return { kind: 'invalid' };
  if (window <= 0) return { kind: 'invalid' };
  if (typeof updated !== 'string') return { kind: 'invalid' };
  return { kind: 'valid', tokens, updated, used, window };
}

function parseContextSidecarRecord(raw: string, source: string): object {
  let record: unknown;
  try {
    record = JSON.parse(raw);
  } catch (error) {
    if (error instanceof SyntaxError) throw new ContextSidecarParseError(source, error.message);
    throw error;
  }
  if (typeof record !== 'object' || record === null || Array.isArray(record)) {
    throw new ContextSidecarParseError(source, 'expected an object');
  }
  return record;
}

export function parseContextSidecarMetric(raw: string, source: string, sessionId: string): ContextMetric | null {
  const record = parseContextSidecarRecord(raw, source);
  const fields = sidecarFields(record);
  if (fields.kind === 'null-usage') return null;
  if (fields.kind === 'invalid') {
    throw new ContextSidecarParseError(source, `invalid fields in ${raw.slice(0, 200)}`);
  }
  return {
    sessionId,
    contextWindow: {
      totalInputTokens: fields.tokens,
      totalOutputTokens: 0,
      usedPercentage: fields.used,
      contextWindowSize: fields.window
    },
    updatedAt: fields.updated
  };
}

function readDefaultContextSidecar(sessionId: string): ContextMetric | null {
  const sidecarPath = path.join(os.homedir(), '.claude', 'context-window', `${sessionId}.json`);
  if (!fs.existsSync(sidecarPath)) return null;
  return parseContextSidecarMetric(fs.readFileSync(sidecarPath, 'utf8'), sidecarPath, sessionId);
}

function readDefaultSurface(controlRoot: string, paneId: string): ReturnType<typeof classifyPromptSurface> {
  const snapshot = parseSnapshotEnvelope(
    runCommandWithRetry(herdrRequest(controlRoot, ['api', 'snapshot']), 'herdr', structuredWarning),
    'herdr api snapshot'
  );
  const paneText = runCommandWithRetry(paneReadRequest(controlRoot, paneId), 'herdr', structuredWarning);
  return classifyPromptSurface(snapshot, paneId, stripFaintGhostText(paneText));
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

async function waitForWatchdogLoopGap(
  scope: WatchdogScope,
  _ownerRaw: string,
  milliseconds: number
): Promise<'deadline' | 'handover'> {
  const deadline = Date.now() + milliseconds;
  while (Date.now() < deadline) {
    const directory = watchdogHandoverDirectory(scope);
    if (fs.existsSync(directory) && fs.readdirSync(directory).length > 0) return 'handover';
    await Bun.sleep(Math.min(500, deadline - Date.now()));
  }
  return 'deadline';
}

async function sleepTransport(milliseconds: number): Promise<void> {
  await Bun.sleep(milliseconds);
}

function warnRotation(record: RotationWarning): void {
  console.warn(JSON.stringify(record));
}

function writeLivenessState(scope: WatchdogScope, state: LivenessState): void {
  replacePersistedLivenessState(scope.controlRoot, scope.workspaceId, state);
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
  return {
    ...gitObservationDependencies(),
    checkpointHost: defaultCheckpointHostDependencies(),
    ...escalationDependencies(),
    listRootFiles: (scope: WatchdogScope): readonly string[] => fs.readdirSync(scope.controlRoot),
    localDate: currentLocalDate,
    now: (): string => new Date().toISOString(),
    nowMs: (): number => Date.now(),
    observe: (scope: WatchdogScope, previous: LivenessState | null) =>
      observeBoard(scope.controlRoot, scope.workspaceId, previous),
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
    sessionRegistryVerdict: currentSessionRegistryVerdict,
    sleep: sleepTransport,
    waitForLoopGap: waitForWatchdogLoopGap,
    warn,
    warnRotation,
    writeState: writeLivenessState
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

// ANSI format lets classifiers drop faint autosuggest ghost text (stripFaintGhostText)
// that a plain-text read would misreport as staged composer input.
export function paneReadRequest(controlRoot: string, paneId: string): CommandRequest {
  return herdrRequest(controlRoot, ['pane', 'read', paneId, '--format', 'ansi']);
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
