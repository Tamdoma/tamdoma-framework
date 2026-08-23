#!/usr/bin/env bun

import * as path from 'path';
import type { ActivePairTarget } from '../lifecycle';
import { PRE_SCOPE_AUTHORIZATION_SCOPE } from './authorization-scope';
import type { CurrentLockOwner, LaunchOwnerBinding, LockOwner } from './adoption-lock-policy';
import { decideSessionLock, parseLockOwner, sessionLockIdentity } from './adoption-lock-policy';
import {
  BoundaryParseError,
  CommandExecutionError,
  asArray,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  parseJson,
  refuse,
  required
} from './command-boundaries';
import type { HostEffects, OperationalState } from './connector-contract';
import { classifyLifecycleFailure } from './diagnostics-boundaries';
import { normalizeFilesystemPath } from './pair-discovery';
import type { CommandResult } from './diagnostics-rendering';
import { commandFailureDetail, targetArguments } from './diagnostics-rendering';
import type { JsonObject, RuntimeKind } from './driver-model';
import { LIFECYCLE_TIMEOUT_MS } from './driver-model';
import { isNonCurrentStatusRead, parseLifecycleStatusJson, targetKey } from './lifecycle-boundary-codec';
import type { BootstrapTarget, StatusRead, TargetRef } from './lifecycle-boundary-model';
import {
  parseLifecycleBootstrapJson,
  parseLifecyclePairTargetsJson,
  parseLifecyclePhaseJson,
  parseLifecycleResolveJson
} from './lifecycle-boundary-model';
import type { TranscriptUsage } from './prompt-templates';
import type { TranscriptSource } from './transcript-policy';
import { parseClaudeTranscript, parsePiTranscript } from './transcript-policy';
import { createPendingWakeToken, pendingWakeDirectory } from './session-lock-requests';
import { SessionLockReclaimRaceError } from './session-lock-contract';
import type { PairHostKind } from './session-lock-contract';
import type { PairPendingConsumption, SessionLockAttemptResult, SessionLockHandle } from './session-lock-contract';

export {
  acknowledgePairHandoverRequest,
  cleanupPairHandoverRequest,
  consumePendingWakeToken,
  createPendingWakeToken,
  ordinaryWakeRequested,
  pendingWakeDirectory,
  publishBlockCapReleaseRequest,
  publishBlockCapRevokeRequest,
  publishPairHandoverRequest,
  readPendingPairRequests,
  validateHandoverContender
} from './session-lock-requests';
export { SessionLockProtocolError } from './session-lock-contract';
export type { SessionLockAttemptResult, SessionLockHandle } from './session-lock-contract';

export function recordBlockCapReleases(
  operational: OperationalState,
  consumption: PairPendingConsumption
): PairPendingConsumption {
  consumption.blockCapReleases.forEach((request) =>
    operational.blockCapReleases.set(blockCapReleaseKey(request.controlRoot, request.targetKey), {
      scope: request.scope ?? PRE_SCOPE_AUTHORIZATION_SCOPE,
      ...(request.phase === undefined ? {} : { phase: request.phase })
    })
  );
  consumption.blockCapRevocations.forEach((request) =>
    operational.blockCapRevocations.add(blockCapReleaseKey(request.controlRoot, request.targetKey))
  );
  return consumption;
}

export function blockCapReleaseKey(controlRoot: string, targetKey: string): string {
  return JSON.stringify([normalizeFilesystemPath(controlRoot), targetKey]);
}

export type SessionLockAcquireResult =
  { kind: 'acquired'; handle: SessionLockHandle } | { kind: 'contended'; owner: LockOwner };

export class SessionLockRefusalError extends Error {
  readonly owner: LockOwner;

  constructor(owner: LockOwner) {
    super(`Pair orchestrator already owns Herdr session ${owner.sessionName}: ${JSON.stringify(owner)}`);
    this.name = 'SessionLockRefusalError';
    this.owner = owner;
  }
}

// Under load the win32 CIM probe transiently answers empty for a live pid, and a single empty read
// here reclaims a held lock out from under its owner — the 11:50Z wake steal whose rightful owner
// then died refusing to release. Declaring an owner dead requires a confirming re-probe.
const PROCESS_PROBE_RECHECK_MS = 500;

export async function ownerIsLive(owner: LockOwner, effects: HostEffects): Promise<boolean> {
  // A legacy owner's startedAt predates the unified ISO format, so an exact comparison proves nothing
  // about it. Fall back to process existence: reclaiming a still-live driver would break mutual
  // exclusion, while retaining a dead legacy lock only delays reclaim until the pid is gone.
  const live = (startedAt: string | undefined): boolean =>
    owner.execRoot === null ? startedAt !== undefined : startedAt === owner.startedAt;
  if (live(await effects.processStartedAt(owner.pid))) return true;
  await effects.sleep(PROCESS_PROBE_RECHECK_MS);
  return live(await effects.processStartedAt(owner.pid));
}

export async function createSessionLockOwner(
  identity: ReturnType<typeof sessionLockIdentity>,
  effects: HostEffects,
  request: {
    diagnosticsRunId: string | null;
    launchOwner: LaunchOwnerBinding;
    pairHostKind: PairHostKind;
    paneId: string;
  }
): Promise<CurrentLockOwner> {
  const startedAt = await effects.processStartedAt(effects.pid);
  if (startedAt === undefined)
    throw new Error(
      `Current process identity is unavailable for session lock owner ${JSON.stringify({ pid: effects.pid })}`
    );
  return {
    pid: effects.pid,
    startedAt,
    sessionName: identity.sessionName,
    socketPath: identity.socketPath,
    workspaceId: identity.workspaceId,
    execRoot: normalizeFilesystemPath(effects.execRoot),
    diagnosticsRunId: request.diagnosticsRunId,
    pairHostKind: request.pairHostKind,
    paneId: request.paneId,
    ownership: request.launchOwner
  };
}

export async function acquireSessionLock(
  effects: HostEffects,
  request: {
    currentSessionId: string | null;
    diagnosticsRunId: string | null;
    launchOwner: LaunchOwnerBinding;
    pairHostKind: PairHostKind;
    paneId: string;
  }
): Promise<SessionLockAttemptResult> {
  const identity = sessionLockIdentity(effects.socketPath, effects.temporaryDirectory, effects.workspaceId);
  const owner = await createSessionLockOwner(identity, effects, request);
  const ownerRaw = JSON.stringify(owner) + '\n';
  const ownerPath = path.join(identity.directory, 'owner.json');
  if (await effects.makeDirectoryExclusive(identity.directory)) {
    await effects.writeTextAtomic(ownerPath, ownerRaw);
    return {
      kind: 'acquired',
      handle: {
        directory: identity.directory,
        pendingWakeDirectory: pendingWakeDirectory(identity.directory),
        owner,
        ownerRaw
      }
    };
  }
  const existingRaw = await effects.readText(ownerPath);
  const existing = parseLockOwner(existingRaw, ownerPath);
  const decision = decideSessionLock(existing, await ownerIsLive(existing, effects), {
    kind: 'lock-owner',
    contender: owner,
    currentSessionId: request.currentSessionId
  });
  if (decision.kind === 'refuse') {
    throw new SessionLockRefusalError(decision.owner);
  }
  if (decision.kind === 'handover') {
    return { kind: 'handover', incumbent: decision.incumbent, incumbentRaw: existingRaw, contender: owner };
  }
  await effects.removeDirectory(identity.directory);
  if (!(await effects.makeDirectoryExclusive(identity.directory))) {
    throw new SessionLockReclaimRaceError(identity.sessionName);
  }
  await effects.writeTextAtomic(ownerPath, ownerRaw);
  return {
    kind: 'acquired',
    handle: {
      directory: identity.directory,
      pendingWakeDirectory: pendingWakeDirectory(identity.directory),
      owner,
      ownerRaw
    }
  };
}

export function currentSessionLockDirectory(
  effects: Pick<HostEffects, 'socketPath' | 'temporaryDirectory' | 'workspaceId'>
): string {
  return sessionLockIdentity(effects.socketPath, effects.temporaryDirectory, effects.workspaceId).directory;
}

export async function liveSessionLockDirectory(effects: HostEffects): Promise<string | null> {
  const directory = currentSessionLockDirectory(effects);
  const ownerPath = path.join(directory, 'owner.json');
  if (!(await effects.fileExists(ownerPath))) return null;
  const owner = parseLockOwner(await effects.readText(ownerPath), ownerPath);
  return (await ownerIsLive(owner, effects)) ? directory : null;
}

export async function acquireSessionLockOrRequestWake(effects: HostEffects): Promise<SessionLockAcquireResult> {
  try {
    const result = await acquireSessionLock(effects, {
      currentSessionId: null,
      diagnosticsRunId: null,
      launchOwner: { kind: 'operator-shell-owned' },
      pairHostKind: 'wake',
      paneId: effects.paneId
    });
    if (result.kind === 'handover') throw new Error('Operator-owned wake host cannot request session handover');
    return result;
  } catch (error) {
    if (!(error instanceof SessionLockRefusalError)) throw error;
    const identity = sessionLockIdentity(effects.socketPath, effects.temporaryDirectory, effects.workspaceId);
    await createPendingWakeToken(identity.directory, effects);
    try {
      const result = await acquireSessionLock(effects, {
        currentSessionId: null,
        diagnosticsRunId: null,
        launchOwner: { kind: 'operator-shell-owned' },
        pairHostKind: 'wake',
        paneId: effects.paneId
      });
      if (result.kind === 'handover')
        throw new Error('Operator-owned wake host cannot request session handover', { cause: error });
      return result;
    } catch (retryError) {
      if (!(retryError instanceof SessionLockRefusalError)) throw retryError;
      return { kind: 'contended', owner: retryError.owner };
    }
  }
}

export async function releaseSessionLock(handle: SessionLockHandle, effects: HostEffects): Promise<void> {
  const ownerPath = path.join(handle.directory, 'owner.json');
  const currentRaw = await effects.readText(ownerPath);
  if (currentRaw !== handle.ownerRaw) {
    throw new Error(`Refusing to release a session lock owned by another process: ${currentRaw.trim()}`);
  }
  await effects.removeDirectory(handle.directory);
}

export interface LifecycleReadEffects {
  execute: HostEffects['execute'];
}

export function runLifecycleCommand(
  execRoot: string,
  args: readonly string[],
  effects: LifecycleReadEffects
): Promise<CommandResult> {
  return Promise.resolve().then(() => {
    return effects.execute({
      command: 'bun',
      args: [path.join(execRoot, 'issues', '.scripts', 'lifecycle.ts'), ...args],
      cwd: execRoot,
      timeoutMs: LIFECYCLE_TIMEOUT_MS
    });
  });
}

export async function bindTarget(execRoot: string, label: string, effects: LifecycleReadEffects): Promise<TargetRef> {
  try {
    const result = await runLifecycleCommand(execRoot, ['resolve', label], effects);
    return parseLifecycleResolveJson(result.stdout);
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    const classification = classifyLifecycleFailure(error);
    if (classification === 'series-root')
      refuse('series-root-tab', `Tab label ${JSON.stringify(label)} names a series root consult container`, {}, error);
    if (classification === 'no-binding')
      refuse('no-binding', `No lifecycle target matches tab label ${JSON.stringify(label)}`, {}, error);
    if (classification === 'ambiguous-binding')
      refuse('ambiguous-binding', `Multiple lifecycle targets match tab label ${JSON.stringify(label)}`, {}, error);
    throw error;
  }
}

export async function resolveBootstrapTarget(
  execRoot: string,
  label: string,
  effects: LifecycleReadEffects
): Promise<BootstrapTarget> {
  try {
    const result = await runLifecycleCommand(execRoot, ['resolve-bootstrap', label], effects);
    return parseLifecycleBootstrapJson(result.stdout);
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    const classification = classifyLifecycleFailure(error);
    if (classification === 'series-root')
      refuse('series-root-tab', `Tab label ${JSON.stringify(label)} names a series root consult container`, {}, error);
    if (classification === 'no-binding')
      refuse('no-binding', `No bootstrap identity matches tab label ${JSON.stringify(label)}`, {}, error);
    if (classification === 'ambiguous-binding')
      refuse('ambiguous-binding', `Multiple bootstrap identities match tab label ${JSON.stringify(label)}`, {}, error);
    throw error;
  }
}

export async function readTargetPhase(
  execRoot: string,
  target: TargetRef,
  effects: LifecycleReadEffects
): Promise<TargetRef> {
  const result = await runLifecycleCommand(execRoot, ['phase', ...targetArguments(target)], effects);
  const phase = parseLifecyclePhaseJson(result.stdout);
  if (targetKey(phase) !== targetKey(target)) {
    throw new BoundaryParseError('lifecycle', 'phase', `target drift from ${targetKey(target)} to ${targetKey(phase)}`);
  }
  return phase;
}

export type StatusBoundaryRead =
  { kind: 'present'; value: StatusRead } | { kind: 'malformed'; error: CommandExecutionError | BoundaryParseError };

export type StatusReadExitMode = 'current-or-absent' | 'non-current';

export function parseStatusReadBoundary(raw: string, source: string, mode: StatusReadExitMode): StatusBoundaryRead {
  try {
    const value = parseLifecycleStatusJson(raw, source);
    if (mode === 'current-or-absent' && isNonCurrentStatusRead(value)) {
      throw new BoundaryParseError('lifecycle', source, 'zero-exit status-read must carry current or absent status');
    }
    if (mode === 'non-current' && !isNonCurrentStatusRead(value)) {
      throw new BoundaryParseError('lifecycle', source, 'nonzero status-read must carry a non-current verdict');
    }
    return { kind: 'present', value };
  } catch (error) {
    if (error instanceof BoundaryParseError) return { kind: 'malformed', error };
    throw error;
  }
}

export async function readTargetStatus(
  execRoot: string,
  target: TargetRef,
  effects: LifecycleReadEffects
): Promise<StatusBoundaryRead> {
  try {
    const result = await runLifecycleCommand(execRoot, ['status-read', ...targetArguments(target)], effects);
    return parseStatusReadBoundary(result.stdout, 'lifecycle status-read', 'current-or-absent');
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    if (error.request.args.includes('status-read') && error.exitStatus === 1) {
      return parseStatusReadBoundary(error.stdout, 'lifecycle status-read', 'non-current');
    }
    throw error;
  }
}

export async function readActivePairTargets(
  execRoot: string,
  effects: LifecycleReadEffects
): Promise<readonly ActivePairTarget[]> {
  const result = await runLifecycleCommand(execRoot, ['pair-targets'], effects);
  return parseLifecyclePairTargetsJson(result.stdout);
}

export function refuseMalformedStatus(error: CommandExecutionError | BoundaryParseError, target: TargetRef): never {
  refuse(
    'run-status-malformed',
    error instanceof CommandExecutionError ? `Lifecycle status ${commandFailureDetail(error)}` : error.message,
    { target: targetKey(target) },
    error instanceof CommandExecutionError ? error : null
  );
}

export function parseStatusMigrateAllJson(raw: string, source = 'lifecycle status-migrate-all'): readonly JsonObject[] {
  const record = asObject(parseJson(raw, source), source);
  assertExactKeys(record, ['results'], source);
  return asArray(required(record, 'results', source), `${source}.results`).map((entry, index) => {
    const result = asObject(entry, `${source}.results[${index}]`);
    assertExactKeys(result, ['target', 'result'], `${source}.results[${index}]`);
    asObject(required(result, 'target', `${source}.results[${index}]`), `${source}.results[${index}].target`);
    asObject(required(result, 'result', `${source}.results[${index}]`), `${source}.results[${index}].result`);
    return result;
  });
}

export async function runStatusMigrateAll(execRoot: string, effects: LifecycleReadEffects): Promise<void> {
  const result = await runLifecycleCommand(execRoot, ['status-migrate-all'], effects);
  parseStatusMigrateAllJson(result.stdout);
}

export type MergeReconcileRead =
  | { outcome: 'recorded' | 'already-recorded' | 'not-contained' | 'unverifiable'; raw: JsonObject }
  | { outcome: 'command-error'; raw: JsonObject };

export function parseLifecycleReconcileMergeJson(
  raw: string,
  source = 'lifecycle reconcile-merge'
): MergeReconcileRead {
  const record = asObject(parseJson(raw, source), source);
  const outcome = assertOneOf(
    asString(required(record, 'outcome', source), `${source}.outcome`),
    ['recorded', 'already-recorded', 'not-contained', 'unverifiable', 'command-error'] as const,
    `${source}.outcome`
  );
  return { outcome, raw: record };
}

export async function reconcileMergeTarget(
  execRoot: string,
  target: TargetRef,
  effects: LifecycleReadEffects
): Promise<MergeReconcileRead> {
  const result = await runLifecycleCommand(execRoot, ['reconcile-merge', ...targetArguments(target)], effects);
  return parseLifecycleReconcileMergeJson(result.stdout);
}

export function parseControlWorktreePath(raw: string): string {
  const first = raw.split(/\r?\n/).find((line) => line.startsWith('worktree '));
  if (first === undefined || first.slice('worktree '.length).trim().length === 0) {
    throw new BoundaryParseError('git', 'worktree list', 'missing primary worktree entry');
  }
  return first.slice('worktree '.length).trim();
}

export async function readControlHead(
  execRoot: string,
  effects: Pick<HostEffects, 'execute'>
): Promise<{ root: string; head: string }> {
  const worktrees = await effects.execute({
    command: 'git',
    args: ['worktree', 'list', '--porcelain'],
    cwd: execRoot,
    timeoutMs: LIFECYCLE_TIMEOUT_MS
  });
  const root = parseControlWorktreePath(worktrees.stdout);
  const result = await effects.execute({
    command: 'git',
    args: ['rev-parse', 'HEAD'],
    cwd: root,
    timeoutMs: LIFECYCLE_TIMEOUT_MS
  });
  const head = result.stdout.trim();
  if (!/^[0-9a-f]{40}$/i.test(head))
    throw new BoundaryParseError('git', 'rev-parse HEAD', `invalid HEAD ${JSON.stringify(head)}`);
  return { root, head };
}

export async function changedPathsBetweenHeads(
  root: string,
  before: string,
  after: string,
  effects: Pick<HostEffects, 'execute'>
): Promise<readonly string[]> {
  const result = await effects.execute({
    command: 'git',
    args: ['diff', '--name-only', before, after, '--'],
    cwd: root,
    timeoutMs: LIFECYCLE_TIMEOUT_MS
  });
  return result.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function runtimeInstallRoot(homeDirectory: string, runtime: RuntimeKind): string {
  return runtime === 'claude' ? path.join(homeDirectory, '.claude') : path.join(homeDirectory, '.pi');
}

export function runtimeSkillsRoot(homeDirectory: string, runtime: RuntimeKind): string {
  return runtime === 'claude'
    ? path.join(homeDirectory, '.claude', 'skills')
    : path.join(homeDirectory, '.pi', 'agent', 'skills');
}

export function parseTranscript(runtime: RuntimeKind, source: TranscriptSource, sessionId: string): TranscriptUsage {
  return runtime === 'claude'
    ? parseClaudeTranscript(source.raw, sessionId, source.sourcePath)
    : parsePiTranscript(source.raw, sessionId, source.sourcePath);
}

export function requireTranscriptUsage(
  runtime: RuntimeKind,
  source: TranscriptSource | undefined,
  sessionId: string
): TranscriptUsage {
  if (source === undefined) {
    throw new BoundaryParseError('transcript', sessionId, `missing ${runtime} transcript for session ${sessionId}`);
  }
  return parseTranscript(runtime, source, sessionId);
}
