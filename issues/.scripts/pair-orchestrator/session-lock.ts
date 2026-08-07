#!/usr/bin/env bun

import * as path from 'path';
import type { ActivePairTarget } from '../lifecycle';
import type { LockOwner } from './adoption-lock-policy';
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
import type { HostEffects } from './connector-contract';
import { classifyLifecycleFailure } from './diagnostics-boundaries';
import { normalizeFilesystemPath } from './pair-discovery';
import type { CommandResult } from './diagnostics-rendering';
import { commandFailureDetail, targetArguments } from './diagnostics-rendering';
import type { JsonObject, RuntimeKind } from './driver-model';
import { LIFECYCLE_TIMEOUT_MS } from './driver-model';
import { isNonCurrentStatusRead, parseLifecycleStatusJson, targetKey } from './lifecycle-boundary-codec';
import type { StatusRead, TargetRef } from './lifecycle-boundary-model';
import {
  parseLifecyclePairTargetsJson,
  parseLifecyclePhaseJson,
  parseLifecycleResolveJson
} from './lifecycle-boundary-model';
import type { TranscriptUsage } from './prompt-templates';
import type { TranscriptSource } from './transcript-policy';
import { parseClaudeTranscript, parsePiTranscript } from './transcript-policy';

export interface SessionLockHandle {
  directory: string;
  pendingWakeDirectory: string;
  owner: LockOwner;
}

export type SessionLockAcquireResult = { kind: 'acquired'; handle: SessionLockHandle } | { kind: 'contended' };

export function pendingWakeDirectory(lockDirectory: string): string {
  return `${lockDirectory}.pending-wake`;
}

export async function consumePendingWakeToken(lockDirectory: string, effects: HostEffects): Promise<boolean> {
  const tokenDirectory = pendingWakeDirectory(lockDirectory);
  if (!(await effects.fileExists(tokenDirectory))) return false;
  await effects.removeDirectory(tokenDirectory);
  return true;
}

export async function createPendingWakeToken(lockDirectory: string, effects: HostEffects): Promise<void> {
  await effects.makeDirectoryExclusive(pendingWakeDirectory(lockDirectory));
}

export async function ownerIsLive(owner: LockOwner, effects: HostEffects): Promise<boolean> {
  const startedAt = await effects.processStartedAt(owner.pid);
  // A legacy owner's startedAt predates the unified ISO format, so an exact comparison proves nothing
  // about it. Fall back to process existence: reclaiming a still-live driver would break mutual
  // exclusion, while retaining a dead legacy lock only delays reclaim until the pid is gone.
  return owner.execRoot === null ? startedAt !== undefined : startedAt === owner.startedAt;
}

export async function createSessionLockOwner(
  identity: ReturnType<typeof sessionLockIdentity>,
  effects: HostEffects,
  diagnosticsRunId: string | null = null
): Promise<LockOwner> {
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
    diagnosticsRunId
  };
}

export async function acquireSessionLock(
  effects: HostEffects,
  diagnosticsRunId: string | null = null
): Promise<SessionLockHandle> {
  const identity = sessionLockIdentity(effects.socketPath, effects.temporaryDirectory, effects.workspaceId);
  const owner = await createSessionLockOwner(identity, effects, diagnosticsRunId);
  const ownerPath = path.join(identity.directory, 'owner.json');
  if (await effects.makeDirectoryExclusive(identity.directory)) {
    await effects.writeTextAtomic(ownerPath, JSON.stringify(owner) + '\n');
    await consumePendingWakeToken(identity.directory, effects);
    return { directory: identity.directory, pendingWakeDirectory: pendingWakeDirectory(identity.directory), owner };
  }
  const existing = parseLockOwner(await effects.readText(ownerPath), ownerPath);
  const decision = decideSessionLock(existing, await ownerIsLive(existing, effects));
  if (decision.kind === 'refuse') {
    throw new Error(
      `Pair orchestrator already owns Herdr session ${identity.sessionName}: ${JSON.stringify(decision.owner)}`
    );
  }
  await effects.removeDirectory(identity.directory);
  await consumePendingWakeToken(identity.directory, effects);
  if (!(await effects.makeDirectoryExclusive(identity.directory))) {
    throw new Error(`Pair orchestrator lock was reacquired concurrently for Herdr session ${identity.sessionName}`);
  }
  await effects.writeTextAtomic(ownerPath, JSON.stringify(owner) + '\n');
  return { directory: identity.directory, pendingWakeDirectory: pendingWakeDirectory(identity.directory), owner };
}

export async function acquireSessionLockOrRequestWake(effects: HostEffects): Promise<SessionLockAcquireResult> {
  try {
    return { kind: 'acquired', handle: await acquireSessionLock(effects) };
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('already owns Herdr session')) throw error;
    const identity = sessionLockIdentity(effects.socketPath, effects.temporaryDirectory, effects.workspaceId);
    await createPendingWakeToken(identity.directory, effects);
    try {
      return { kind: 'acquired', handle: await acquireSessionLock(effects) };
    } catch (retryError) {
      if (!(retryError instanceof Error) || !retryError.message.includes('already owns Herdr session'))
        throw retryError;
      return { kind: 'contended' };
    }
  }
}

export async function releaseSessionLock(handle: SessionLockHandle, effects: HostEffects): Promise<void> {
  const ownerPath = path.join(handle.directory, 'owner.json');
  const current = parseLockOwner(await effects.readText(ownerPath), ownerPath);
  if (current.pid !== handle.owner.pid || current.startedAt !== handle.owner.startedAt) {
    throw new Error(`Refusing to release a session lock owned by another process: ${JSON.stringify(current)}`);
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
    if (classification === 'no-binding')
      refuse('no-binding', `No lifecycle target matches tab label ${JSON.stringify(label)}`, {}, error);
    if (classification === 'ambiguous-binding')
      refuse('ambiguous-binding', `Multiple lifecycle targets match tab label ${JSON.stringify(label)}`, {}, error);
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
