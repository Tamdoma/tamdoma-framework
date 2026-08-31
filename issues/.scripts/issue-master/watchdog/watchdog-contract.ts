#!/usr/bin/env bun

import { renameAtomicSync } from '../../atomic-rename';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { ALIGNMENT_FILE_NAME } from '../../lifecycle';
import type { observeBoard } from '../../issue-master-liveness';
import { type LivenessState } from '../../issue-master-liveness';
import {
  type ContextMetric,
  type GitObservationRequest,
  type ObservationResult,
  type PathObservationResult,
  type RotationWarning
} from '../../issue-master-session-rotation';
import {
  listActivePairTargets,
  readActivePairTargetRunStatus,
  readConfig,
  type ActivePairTarget,
  type IssuesConfig,
  type PresentRunStatusRead
} from '../../lifecycle';
import type { createOperationalState, parseArtifactState } from '../../pair-orchestrator';
import {
  findTranscriptSource,
  mergePairSession as mergePairSessionBoundary,
  parsePairFile,
  processStartedAtCommand,
  readPaneTranscriptEvidence,
  targetKey,
  type CurrentLockOwner,
  type DiscoveredPair,
  type DeliveryOutcome,
  type HostEffects,
  type HandoverContender,
  type LockOwner,
  type PairFile,
  type RuntimeKind,
  type SupervisionTriggerSource,
  type LaunchOwnerBinding,
  type TargetRef,
  type TranscriptEvidence,
  type WatchSourceSnapshot
} from '../../pair-orchestrator';
import type {
  EscalationDeliveryRequest,
  EscalationDeliveryResult,
  EscalationKnobs,
  EscalationWarningRecord
} from './escalation/escalation-model';
import type { SessionRegistryVerdict } from '../session-registry-model';
import type { SupervisionLane } from '../lane-reconciliation';
import { runWatchdogCommand } from '../issue-master-effects';

export type JsonPrimitive = boolean | null | number | string;

export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export const HERDR_TIMEOUT_MS = 15_000;

export const START_TIMEOUT_MS = 15_000;

export const START_POLL_MS = 500;

export const FIXTURE_GIT_TIMEOUT_MS = 120_000;

export interface CommandRequest {
  args: readonly string[];
  command: string;
  cwd: string;
  timeoutMs: number;
}

export interface WarningRecord {
  args: readonly string[];
  boundary: 'context-sidecar' | 'git' | 'herdr' | 'process';
  command: string;
  cwd: string;
  spawnErrorCode?: string | null;
  status: number | null;
  stderr: string;
  stdout: string;
  timeoutMs: number;
}

export interface WatchdogHandoverWarningRecord {
  kind: 'handover-waiting' | 'handover-acknowledged' | 'handover-stalled';
  lane: 'watchdog';
  workspaceId: string;
  paneId: string;
  contenderSessionId: string;
  contenderPid: number;
  contenderStartedAt: string;
  incumbentPid: number;
  incumbentStartedAt: string;
  requestAgeMs: number;
  classification: 'unacknowledged' | 'acknowledged-draining';
  latestValidation: 'live-current' | 'request-consumed';
}

export interface WatchdogHandoverRefusalWarningRecord {
  kind: 'handover-refused';
  lane: 'watchdog';
  workspaceId: string;
  paneId: string;
  reason: string;
}

// The named operator-visible blocks supervision self-healing raises: a lane whose relaunches never
// took, and a pane whose agent could not be respawned. Each carries what an operator needs to act —
// which lane or target, and for a dead pane the step its dispatch died on.
export interface SupervisionLaneWarningRecord {
  boundary: 'supervision-lane';
  lane: SupervisionLane;
  reason: string;
  workspaceId: string;
}

export interface DeadPaneWarningRecord {
  boundary: 'dead-pane';
  interruptedStep: string | null;
  reason: string;
  targetKey: string;
  workspaceId: string;
}

export interface PollCycleWarningRecord {
  boundary: 'poll-cycle';
  consecutive: number;
  workspaceId: string;
  message: string;
  stack: string | null;
}

export type WatchdogWarningRecord =
  | WarningRecord
  | Extract<DeliveryOutcome, { kind: 'failed-delivery' }>
  | WatchdogHandoverWarningRecord
  | WatchdogHandoverRefusalWarningRecord
  | SupervisionLaneWarningRecord
  | DeadPaneWarningRecord
  | PollCycleWarningRecord
  | { boundary: 'board-push'; workspaceId: string; message: string };

export interface WatchdogScope {
  controlRoot: string;
  workspaceId: string;
}

export interface WatchdogLaunchScope extends WatchdogScope {
  paneId: string;
  launchOwner: LaunchOwnerBinding;
}

export interface WatchdogLockHandle {
  directory: string;
  ownerPath: string;
  ownerRaw: string;
}

export interface WatchdogHandoverRequest {
  kind: 'session-handover';
  contender: HandoverContender;
  incumbentOwnerRaw: string;
  publishedAt: string;
}

export interface StoredWatchdogHandoverRequest {
  filePath: string;
  raw: string;
  request: WatchdogHandoverRequest;
}

export type WatchdogLockAcquireResult =
  | { kind: 'acquired'; handle: WatchdogLockHandle }
  | { kind: 'handover'; contender: CurrentLockOwner; incumbent: LockOwner; incumbentRaw: string };

export interface LockDependencies {
  beforeConfirmReclaim?(): void;
  claimReclaim(filePath: string, raw: string): boolean;
  createExclusive(filePath: string, raw: string): boolean;
  listDirectory(directory: string): readonly string[];
  mkdir(directory: string): void;
  now(): string;
  processStartedAt(pid: number): string | undefined;
  readText(filePath: string): string;
  removeDirectory(directory: string): void;
  removeFile(filePath: string): void;
  writeText(filePath: string, raw: string): void;
}

export type WatchdogPaneSurface =
  | { kind: 'empty-input' }
  | { body: string; kind: 'occupied-input' }
  | { kind: 'non-input'; reason: 'surface-read-failed' | 'unrecognized-surface' | 'unsettled-pane' };

export interface WatchdogSurfaceReader {
  readSurface(scope: WatchdogScope, paneId: string): WatchdogPaneSurface;
}

export interface TransportDependencies extends WatchdogSurfaceReader {
  addLog(scope: WatchdogScope, request: GitObservationRequest): ObservationResult;
  head(scope: WatchdogScope): ObservationResult;
  listRootFiles(scope: WatchdogScope): readonly string[];
  localDate(): string;
  mergeBase(scope: WatchdogScope, request: GitObservationRequest): ObservationResult;
  checkpointHost: CheckpointHostDependencies;
  deliverEscalation(request: EscalationDeliveryRequest): EscalationDeliveryResult;
  escalationConfig(scope: WatchdogScope): EscalationKnobs;
  now(): string;
  nowMs(): number;
  sessionRegistryVerdict(scope: WatchdogLaunchScope): SessionRegistryVerdict;
  readHeldOperatorGates(scope: WatchdogScope): readonly string[];
  observe(scope: WatchdogScope, previous: LivenessState | null): ReturnType<typeof observeBoard>;
  pathExists(scope: WatchdogScope, relativePath: string): boolean;
  pathExistsAtHead(scope: WatchdogScope, request: GitObservationRequest): PathObservationResult;
  readContextSidecar(sessionId: string): ContextMetric | null;
  readState(scope: WatchdogScope): LivenessState | null;
  rotationConfig(scope: WatchdogScope): { clearCommand: string; threshold: number };
  runHerdr(scope: WatchdogScope, args: readonly string[]): string;
  respawnAgentPane(scope: WatchdogScope, request: { paneId: string; runtime: RuntimeKind }): void;
  spawnDriverHost(scope: WatchdogScope, request: { paneId: string }): void;
  sleep(milliseconds: number): Promise<void>;
  openLoopTriggerSource(scope: WatchdogScope, ownerRaw: string): SupervisionTriggerSource;
  watchdogSourceSnapshot(): WatchSourceSnapshot;
  warn(record: WatchdogWarningRecord): void;
  warnEscalation(record: EscalationWarningRecord): void;
  warnRotation(record: RotationWarning): void;
  writeState(scope: WatchdogScope, state: LivenessState): void;
}

export interface SerializedStateUpdater {
  commitWake(nextState: LivenessState): Promise<LivenessState>;
  mutate(transform: (current: LivenessState) => LivenessState): Promise<LivenessState>;
  readLatest(): Promise<LivenessState>;
}

export interface CheckpointMergePairSessionRequest {
  controlRoot: string;
  pairFile: Required<PairFile>;
  sessionId: string;
  slot: 'a' | 'b';
  target: ActivePairTarget;
  operational: ReturnType<typeof createOperationalState>;
}

export interface CheckpointHostDependencies {
  activeTargets(controlRoot: string): readonly ActivePairTarget[];
  mergePairSession(request: CheckpointMergePairSessionRequest): Promise<Required<PairFile>>;
  readArtifacts(controlRoot: string, target: ActivePairTarget): Parameters<typeof parseArtifactState>[0];
  readConfig(controlRoot: string): IssuesConfig;
  readPairFile(controlRoot: string, target: ActivePairTarget): Required<PairFile>;
  readTargetStatus(controlRoot: string, target: ActivePairTarget): PresentRunStatusRead | null;
  readTranscript(pane: DiscoveredPair['slots']['a']): Promise<TranscriptEvidence>;
}

export class CommandExecutionError extends Error {
  readonly request: CommandRequest;
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly spawnErrorCode: string | null;

  constructor(...args: [CommandRequest, number | null, string, string, string, string | null]) {
    const [request, status, stdout, stderr, message, spawnErrorCode] = args;
    super(
      `${message}: ${JSON.stringify({ command: request.command, args: request.args, cwd: request.cwd, timeoutMs: request.timeoutMs, status, stdout, stderr })}`
    );
    this.name = 'CommandExecutionError';
    this.request = request;
    this.status = status;
    this.stdout = stdout;
    this.stderr = stderr;
    this.spawnErrorCode = spawnErrorCode;
  }
}

export function structuredWarning(record: WatchdogWarningRecord): void {
  console.warn(JSON.stringify(record));
}

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function herdrRequest(controlRoot: string, args: readonly string[]): CommandRequest {
  return { command: process.env.HERDR_BIN_PATH ?? 'herdr', args, cwd: controlRoot, timeoutMs: HERDR_TIMEOUT_MS };
}

// Delegates to the pair-orchestrator platform matrix so the lock writer and every reader
// (the watchdog itself, brief/liveness via processStartedAtCommand) render the same string:
// the win32 branch formerly returned the bare CreationDate, which PowerShell renders in
// locale format while readers render ISO-8601 — same instant, strings never equal, so every
// live Windows watchdog lock classified as stale.
export function processStartedAtRequest(pid: number): CommandRequest {
  return processStartedAtCommand(pid);
}

export function runCommand(request: CommandRequest): string {
  const result = runWatchdogCommand(request);
  if (result.error !== undefined)
    throw new CommandExecutionError(
      request,
      result.status,
      result.stdout ?? '',
      result.stderr ?? '',
      result.error.message,
      (result.error as NodeJS.ErrnoException).code ?? null
    );
  if (result.status !== 0)
    throw new CommandExecutionError(
      request,
      result.status,
      result.stdout ?? '',
      result.stderr ?? '',
      'non-zero exit',
      null
    );
  return result.stdout ?? '';
}

export function runCommandWithRetry(
  request: CommandRequest,
  boundary: WarningRecord['boundary'],
  warn: (record: WarningRecord) => void,
  execute: (request: CommandRequest) => string = runCommand
): string {
  try {
    return execute(request);
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    warn({
      boundary,
      command: request.command,
      args: request.args,
      cwd: request.cwd,
      timeoutMs: request.timeoutMs,
      status: error.status,
      stdout: error.stdout,
      stderr: error.stderr
    });
    return execute(request);
  }
}

export function runFixtureGitCommand(
  request: CommandRequest,
  warn: (record: WarningRecord) => void,
  execute: (request: CommandRequest) => string = runCommand
): string {
  try {
    return execute(request);
  } catch (error) {
    if (!(error instanceof CommandExecutionError) || error.spawnErrorCode !== 'ETIMEDOUT') throw error;
    warn({
      boundary: 'git',
      command: request.command,
      args: request.args,
      cwd: request.cwd,
      timeoutMs: request.timeoutMs,
      status: error.status,
      stdout: error.stdout,
      stderr: error.stderr,
      spawnErrorCode: error.spawnErrorCode
    });
    return execute(request);
  }
}

export function runHerdr(controlRoot: string, args: readonly string[]): string {
  return runCommand(herdrRequest(controlRoot, args));
}

export function observeGitCommand(request: CommandRequest, warn: (record: WarningRecord) => void): ObservationResult {
  try {
    return { kind: 'ok', value: runCommandWithRetry(request, 'git', warn) };
  } catch (error) {
    if (error instanceof CommandExecutionError) return { kind: 'failed', reason: error.message };
    throw error;
  }
}

export function observePathAtRevision(
  request: CommandRequest,
  relativePath: string,
  warn: (record: WarningRecord) => void
): PathObservationResult {
  try {
    return { kind: 'ok', exists: runCommandWithRetry(request, 'git', warn).split(/\r?\n/).includes(relativePath) };
  } catch (error) {
    if (error instanceof CommandExecutionError) return { kind: 'failed', reason: error.message };
    throw error;
  }
}

export function readRotationConfig(controlRoot: string): { clearCommand: string; threshold: number } {
  const orchestrator = readConfig(controlRoot).orchestrator;
  if (orchestrator === undefined) throw new Error('Issue-master watchdog requires orchestrator configuration');
  const threshold = orchestrator.issue_master_context_threshold;
  if (threshold === undefined)
    throw new Error('Issue-master watchdog requires orchestrator.issue_master_context_threshold');
  const grammar = orchestrator.grammar?.claude;
  if (grammar === undefined) throw new Error('Issue-master watchdog requires orchestrator.grammar.claude');
  return { clearCommand: grammar.clear_command, threshold };
}

export function activePairTargetRef(target: ActivePairTarget): TargetRef {
  return target.target === 'issue'
    ? { target: 'issue', slug: target.slug, phase: target.phase, stateFilePath: target.stateFilePath }
    : {
        target: 'series',
        series: target.series,
        leaf: target.leaf,
        phase: target.phase,
        stateFilePath: target.stateFilePath
      };
}

function optionalArtifactSource(filePath: string): string {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
}

export function artifactSources(
  controlRoot: string,
  target: ActivePairTarget
): Parameters<typeof parseArtifactState>[0] {
  const root = path.join(controlRoot, target.artifactRoot);
  return {
    planningA: fs.readFileSync(path.join(root, 'planning', 'a.md'), 'utf8'),
    planningB: fs.readFileSync(path.join(root, 'planning', 'b.md'), 'utf8'),
    planningPlan: fs.readFileSync(path.join(root, 'planning', 'plan.md'), 'utf8'),
    // Written only once the matcher has run, so absence is a normal mid-debate state.
    planningAlignment: optionalArtifactSource(path.join(root, 'planning', ALIGNMENT_FILE_NAME)),
    implementationA: fs.readFileSync(path.join(root, 'implementation', 'a.md'), 'utf8'),
    implementationB: fs.readFileSync(path.join(root, 'implementation', 'b.md'), 'utf8'),
    implementationPlan: fs.readFileSync(path.join(root, 'implementation', 'plan.md'), 'utf8')
  };
}

export function pairFileRecords(pairFile: PairFile, pairPath: string): Required<PairFile> {
  if (pairFile.a === undefined || pairFile.b === undefined) {
    throw new Error(`Expected bound pair records for checkpoint rotation at ${pairPath}`);
  }
  if (!('tab_id' in pairFile.a) || !('tab_id' in pairFile.b)) {
    throw new Error(`Expected bound pair records for checkpoint rotation at ${pairPath}`);
  }
  return { a: pairFile.a, b: pairFile.b };
}

export function defaultPairEffects(): Pick<HostEffects, 'fileExists' | 'readText' | 'writeTextAtomic'> {
  return {
    fileExists: (filePath: string): Promise<boolean> => Promise.resolve(fs.existsSync(filePath)),
    readText: (filePath: string): Promise<string> => Promise.resolve(fs.readFileSync(filePath, 'utf8')),
    writeTextAtomic: (filePath: string, content: string): Promise<void> => {
      const tempPath = `${filePath}.watchdog-${process.pid}`;
      fs.writeFileSync(tempPath, content, 'utf8');
      renameAtomicSync(tempPath, filePath);
      return Promise.resolve();
    }
  };
}

export function readCheckpointPairFile(controlRoot: string, target: ActivePairTarget): Required<PairFile> {
  const pairPath = path.join(controlRoot, target.pairFilePath);
  return pairFileRecords(parsePairFile(fs.readFileSync(pairPath, 'utf8'), target.pairFilePath), target.pairFilePath);
}

export function readCheckpointTargetStatus(controlRoot: string, target: ActivePairTarget): PresentRunStatusRead | null {
  const statusRead = readActivePairTargetRunStatus(controlRoot, target);
  if (!('statusState' in statusRead)) {
    throw new Error(
      `Expected current checkpoint run status for ${targetKey(activePairTargetRef(target))}: ${JSON.stringify(statusRead)}`
    );
  }
  return statusRead.statusState === 'absent' ? null : statusRead;
}

export function defaultCheckpointHostDependencies(): CheckpointHostDependencies {
  return {
    activeTargets: (controlRoot): ActivePairTarget[] => {
      return listActivePairTargets(controlRoot, 'watchdog-checkpoint');
    },
    mergePairSession: async (request: CheckpointMergePairSessionRequest): Promise<Required<PairFile>> =>
      await mergePairSessionBoundary({
        pairPath: path.join(request.controlRoot, request.target.pairFilePath),
        effects: defaultPairEffects(),
        operational: request.operational,
        pairFile: request.pairFile,
        sessionId: request.sessionId,
        slot: request.slot
      }),
    readArtifacts: artifactSources,
    readConfig,
    readPairFile: readCheckpointPairFile,
    readTargetStatus: readCheckpointTargetStatus,
    readTranscript: (pane: DiscoveredPair['slots']['a']): Promise<TranscriptEvidence> =>
      readPaneTranscriptEvidence(pane, {
        findTranscript: (runtime, sessionId) => Promise.resolve(findTranscriptSource(os.homedir(), runtime, sessionId))
      })
  };
}
