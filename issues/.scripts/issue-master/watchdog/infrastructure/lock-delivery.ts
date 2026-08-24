#!/usr/bin/env bun

import { createHash } from 'crypto';
import * as path from 'path';
import { type ClearDeliveryResult, type RotationSession } from '../../../issue-master-session-rotation';
import {
  WORKING_AGENT_PROMPT_TIMEOUT_MS,
  BoundaryParseError,
  OrchestratorRefusalError,
  decideSessionLock,
  failedDelivery,
  parseLockOwner,
  parseHandoverContender,
  requireCurrentLockOwner,
  parseSnapshotEnvelope,
  settledAgentPromptArguments,
  stagedEvidenceFromPromptSurface,
  workingAgentPromptArguments,
  workingAgentPromptResultFailure,
  type DeliveryOutcome,
  type HandoverContender,
  type JsonValue,
  type CurrentLockOwner,
  type LockOwner,
  type SessionSnapshot,
  type StagedDeliveryEvidence
} from '../../../pair-orchestrator';
import type {
  LockDependencies,
  StoredWatchdogHandoverRequest,
  TransportDependencies,
  WatchdogHandoverRequest,
  WatchdogLockAcquireResult,
  WatchdogLockHandle,
  WatchdogLaunchScope,
  WatchdogScope
} from '../watchdog-contract';
import {
  CommandExecutionError,
  START_POLL_MS,
  START_TIMEOUT_MS,
  herdrRequest,
  runCommandWithRetry
} from '../watchdog-contract';
import {
  defaultLockDependencies,
  ensureRunDirectory,
  lockDirectory,
  ownerPath,
  ownerRaw,
  readLockOwnerRaw,
  watchdogHandoverDirectory
} from './default-host';

export class WatchdogLockRefusalError extends Error {
  constructor(owner: LockOwner) {
    super(`Issue-master watchdog already owns ${JSON.stringify(owner)}`);
    this.name = 'WatchdogLockRefusalError';
  }
}

export class WatchdogHandoverProtocolError extends Error {
  constructor(message: string, context: Readonly<Record<string, string | number | null>>) {
    super(`${message}: ${JSON.stringify(context)}`);
    this.name = 'WatchdogHandoverProtocolError';
  }
}

function parseWatchdogHandoverRequest(raw: string, source: string): WatchdogHandoverRequest {
  let value: unknown;
  try {
    value = JSON.parse(raw) as unknown;
  } catch (error) {
    if (error instanceof SyntaxError) throw new BoundaryParseError('watchdog-handover', source, error.message);
    throw error;
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new BoundaryParseError('watchdog-handover', source, 'expected an object');
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort().join('|');
  if (keys !== ['contender', 'incumbentOwnerRaw', 'kind', 'publishedAt'].sort().join('|'))
    throw new BoundaryParseError('watchdog-handover', source, 'expected exact request fields');
  if (
    record.kind !== 'session-handover' ||
    typeof record.incumbentOwnerRaw !== 'string' ||
    typeof record.publishedAt !== 'string'
  )
    throw new BoundaryParseError('watchdog-handover', source, 'expected exact request fields');
  return {
    kind: record.kind,
    contender: parseHandoverContender(record.contender as JsonValue, `${source}.contender`),
    incumbentOwnerRaw: record.incumbentOwnerRaw,
    publishedAt: record.publishedAt
  };
}

export function readWatchdogHandoverRequests(
  scope: WatchdogScope,
  dependencies: LockDependencies
): readonly StoredWatchdogHandoverRequest[] {
  const directory = watchdogHandoverDirectory(scope);
  return [...dependencies.listDirectory(directory)].sort().map((entry) => {
    const filePath = path.join(directory, entry);
    const raw = dependencies.readText(filePath);
    return { filePath, raw, request: parseWatchdogHandoverRequest(raw, filePath) };
  });
}

function watchdogContender(owner: CurrentLockOwner): HandoverContender {
  if (owner.ownership.kind !== 'session-owned') {
    throw new WatchdogHandoverProtocolError('Watchdog handover requires a session-owned contender', {
      owner: JSON.stringify(owner)
    });
  }
  return {
    sessionId: owner.ownership.sessionId,
    pid: owner.pid,
    startedAt: owner.startedAt,
    workspaceId: owner.workspaceId,
    paneId: owner.paneId
  };
}

function validateWatchdogContender(
  contender: HandoverContender,
  currentSessionId: string,
  dependencies: LockDependencies
): void {
  const startedAt = dependencies.processStartedAt(contender.pid);
  if (startedAt !== contender.startedAt || currentSessionId !== contender.sessionId) {
    throw new WatchdogHandoverProtocolError('Watchdog handover contender validation failed', {
      contender: JSON.stringify(contender),
      observedStartedAt: startedAt ?? null,
      currentSessionId
    });
  }
}

function publishWatchdogHandoverRequest(
  scope: WatchdogScope,
  request: { contender: CurrentLockOwner; incumbentOwnerRaw: string },
  dependencies: LockDependencies
): StoredWatchdogHandoverRequest {
  const contender = watchdogContender(request.contender);
  validateWatchdogContender(contender, contender.sessionId, dependencies);
  const existing = readWatchdogHandoverRequests(scope, dependencies);
  if (existing.length > 0)
    throw new WatchdogHandoverProtocolError('Conflicting watchdog handover request', {
      requestCount: existing.length,
      contender: JSON.stringify(contender)
    });
  const pending: WatchdogHandoverRequest = {
    kind: 'session-handover',
    contender,
    incumbentOwnerRaw: request.incumbentOwnerRaw,
    publishedAt: dependencies.now()
  };
  const raw = JSON.stringify(pending) + '\n';
  const filePath = path.join(
    watchdogHandoverDirectory(scope),
    `handover-${createHash('sha256').update(JSON.stringify(contender)).digest('hex')}.json`
  );
  if (!dependencies.createExclusive(filePath, raw))
    throw new WatchdogHandoverProtocolError('Watchdog handover request already exists', { filePath });
  const claims = readWatchdogHandoverRequests(scope, dependencies);
  if (claims.length !== 1 || claims[0].filePath !== filePath || claims[0].raw !== raw) {
    dependencies.removeFile(filePath);
    throw new WatchdogHandoverProtocolError('Conflicting watchdog handover claims', {
      filePath,
      requestCount: claims.length
    });
  }
  return { filePath, raw, request: pending };
}

export function parseExistingLockOwner(raw: string, filePath: string): ReturnType<typeof parseLockOwner> {
  try {
    return parseLockOwner(raw, filePath);
  } catch (error) {
    throw new Error(`Watchdog lock ownership is ambiguous at ${filePath}`, { cause: error });
  }
}

export function claimReclaimOwnership(directory: string, raw: string, dependencies: LockDependencies): void {
  let candidatePath = path.join(directory, 'reclaim.json');
  for (;;) {
    if (dependencies.claimReclaim(candidatePath, raw)) return;
    const claimantRaw = readLockOwnerRaw(candidatePath, dependencies);
    if (claimantRaw === null) throw new Error(`Watchdog lock reclamation changed at ${candidatePath}`);
    const claimant = parseExistingLockOwner(claimantRaw, candidatePath);
    const startedAt = dependencies.processStartedAt(claimant.pid);
    const decision = decideSessionLock(claimant, startedAt === claimant.startedAt, { kind: 'reclaim-claimant' });
    if (decision.kind === 'refuse')
      throw new Error(
        `Watchdog lock reclamation is ambiguous at ${candidatePath}: another reclaimer already claimed it`
      );
    candidatePath = path.join(directory, `reclaim-${createHash('sha256').update(claimantRaw).digest('hex')}.json`);
  }
}

function tryCreateLock(
  directory: string,
  lockOwnerPath: string,
  raw: string,
  dependencies: LockDependencies
): WatchdogLockHandle | null {
  try {
    dependencies.mkdir(directory);
    try {
      dependencies.writeText(lockOwnerPath, raw);
    } catch (error) {
      dependencies.removeDirectory(directory);
      throw error;
    }
    return { directory, ownerPath: lockOwnerPath, ownerRaw: raw };
  } catch (error) {
    if (!(error instanceof Error) || !('code' in error) || error.code !== 'EEXIST') throw error;
    return null;
  }
}

export function acquireLock(
  scope: WatchdogLaunchScope,
  currentSessionId: string | null,
  dependencies: LockDependencies = defaultLockDependencies()
): WatchdogLockAcquireResult {
  ensureRunDirectory(scope);
  const directory = lockDirectory(scope);
  const lockOwnerPath = ownerPath(scope);
  const raw = ownerRaw(scope, (pid: number) => dependencies.processStartedAt(pid));
  const contender = requireCurrentLockOwner(parseExistingLockOwner(raw, lockOwnerPath), lockOwnerPath);
  for (;;) {
    const created = tryCreateLock(directory, lockOwnerPath, raw, dependencies);
    if (created !== null) return { kind: 'acquired', handle: created };
    const existingRaw = readLockOwnerRaw(lockOwnerPath, dependencies);
    if (existingRaw === null)
      throw new Error(`Watchdog lock ownership is ambiguous at ${lockOwnerPath}: owner file is missing`);
    const existing = parseExistingLockOwner(existingRaw, lockOwnerPath);
    const startedAt = dependencies.processStartedAt(existing.pid);
    const decision = decideSessionLock(existing, startedAt === existing.startedAt, {
      kind: 'lock-owner',
      contender,
      currentSessionId
    });
    if (decision.kind === 'refuse') throw new WatchdogLockRefusalError(decision.owner);
    if (decision.kind === 'handover') {
      publishWatchdogHandoverRequest(scope, { contender, incumbentOwnerRaw: existingRaw }, dependencies);
      return { kind: 'handover', contender, incumbent: decision.incumbent, incumbentRaw: existingRaw };
    }
    claimReclaimOwnership(directory, raw, dependencies);
    dependencies.beforeConfirmReclaim?.();
    const currentRaw = readLockOwnerRaw(lockOwnerPath, dependencies);
    if (currentRaw === null || currentRaw !== existingRaw)
      throw new Error(`Watchdog lock ownership changed during reclaim at ${lockOwnerPath}`);
    dependencies.removeDirectory(directory);
  }
}

export function acknowledgeWatchdogHandoverRequest(
  scope: WatchdogScope,
  request: { handle: WatchdogLockHandle; currentSessionId: string },
  dependencies: LockDependencies = defaultLockDependencies()
): StoredWatchdogHandoverRequest | null {
  const { handle, currentSessionId } = request;
  const currentRaw = dependencies.readText(handle.ownerPath);
  if (currentRaw !== handle.ownerRaw) {
    throw new WatchdogHandoverProtocolError('Watchdog owner drifted before handover acknowledgement', {
      ownerPath: handle.ownerPath,
      expectedOwnerRaw: handle.ownerRaw,
      observedOwnerRaw: currentRaw
    });
  }
  const requests = readWatchdogHandoverRequests(scope, dependencies);
  if (requests.length === 0) return null;
  if (requests.length !== 1)
    throw new WatchdogHandoverProtocolError('Conflicting watchdog handover claims', {
      requestCount: requests.length
    });
  const stored = requests[0];
  const incumbent = parseExistingLockOwner(handle.ownerRaw, handle.ownerPath);
  if (
    stored.request.incumbentOwnerRaw !== handle.ownerRaw ||
    incumbent.ownership.kind !== 'session-owned' ||
    stored.request.contender.workspaceId !== incumbent.workspaceId ||
    stored.request.contender.paneId !== incumbent.paneId ||
    stored.request.contender.sessionId === incumbent.ownership.sessionId
  ) {
    throw new WatchdogHandoverProtocolError('Watchdog handover identity does not succeed incumbent', {
      filePath: stored.filePath,
      contender: JSON.stringify(stored.request.contender),
      incumbent: JSON.stringify(incumbent)
    });
  }
  validateWatchdogContender(stored.request.contender, currentSessionId, dependencies);
  dependencies.removeFile(stored.filePath);
  return stored;
}

export function cleanupWatchdogHandoverRequest(
  scope: WatchdogScope,
  contender: CurrentLockOwner,
  dependencies: LockDependencies = defaultLockDependencies()
): void {
  const identity = watchdogContender(contender);
  const expected = `handover-${createHash('sha256').update(JSON.stringify(identity)).digest('hex')}.json`;
  const stored = readWatchdogHandoverRequests(scope, dependencies).find(
    (request) => path.basename(request.filePath) === expected
  );
  if (stored !== undefined) dependencies.removeFile(stored.filePath);
}

export function releaseLock(
  handle: WatchdogLockHandle,
  dependencies: LockDependencies = defaultLockDependencies()
): void {
  const current = dependencies.readText(handle.ownerPath);
  if (current !== handle.ownerRaw)
    throw new Error(`Refusing to release a watchdog lock owned by another process: ${current.trim()}`);
  dependencies.removeDirectory(handle.directory);
}

export function retryHerdrCommand(
  dependencies: TransportDependencies,
  scope: WatchdogScope,
  args: readonly string[]
): string {
  return runCommandWithRetry(
    herdrRequest(scope.controlRoot, args),
    'herdr',
    (record) => dependencies.warn(record),
    () => dependencies.runHerdr(scope, args)
  );
}

export interface RotationDeliveryRequest {
  scope: WatchdogScope;
  session: RotationSession;
  text: string;
}

function deliveryFailure(
  error: CommandExecutionError,
  request: RotationDeliveryRequest,
  evidence: { readonly action: string; readonly staged: StagedDeliveryEvidence }
): Extract<DeliveryOutcome, { kind: 'failed-delivery' }> {
  return failedDelivery({
    paneId: request.session.paneId,
    ...evidence,
    command: {
      operation: error.request.command,
      args: error.request.args,
      cwd: error.request.cwd,
      status: error.status,
      stdout: error.stdout,
      stderr: error.stderr
    }
  });
}

function postFailureStagedEvidence(
  dependencies: TransportDependencies,
  request: RotationDeliveryRequest
): StagedDeliveryEvidence {
  try {
    return stagedEvidenceFromPromptSurface(
      dependencies.readSurface(request.scope, request.session.paneId),
      request.text
    );
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { kind: 'surface-read-failure', reason: error.message };
  }
}

function agentPromptResultFailure(
  request: RotationDeliveryRequest,
  args: readonly string[],
  stdout: string
): CommandExecutionError | null {
  const reason = workingAgentPromptResultFailure(stdout, `herdr agent prompt ${request.session.paneId}`);
  return reason === null
    ? null
    : new CommandExecutionError(herdrRequest(request.scope.controlRoot, args), 0, stdout, '', reason, null);
}

export function deliverRotationPrompt(
  dependencies: TransportDependencies,
  request: RotationDeliveryRequest
): Promise<DeliveryOutcome> {
  return Promise.resolve().then(() => {
    const args = workingAgentPromptArguments(request.session.paneId, request.text, WORKING_AGENT_PROMPT_TIMEOUT_MS);
    try {
      const stdout = dependencies.runHerdr(request.scope, args);
      const resultFailure = agentPromptResultFailure(request, args, stdout);
      return resultFailure === null
        ? { kind: 'delivered' }
        : deliveryFailure(resultFailure, request, {
            action: 'rotation-prompt',
            staged: postFailureStagedEvidence(dependencies, request)
          });
    } catch (error) {
      if (error instanceof CommandExecutionError)
        return deliveryFailure(error, request, {
          action: 'rotation-prompt',
          staged: postFailureStagedEvidence(dependencies, request)
        });
      throw error;
    }
  });
}

function readClearObservationSnapshot(
  dependencies: TransportDependencies,
  request: RotationDeliveryRequest
): SessionSnapshot {
  const args = ['api', 'snapshot'] as const;
  const stdout = retryHerdrCommand(dependencies, request.scope, args);
  try {
    return parseSnapshotEnvelope(stdout, 'herdr api snapshot');
  } catch (error) {
    if (!(error instanceof OrchestratorRefusalError) || error.reason !== 'snapshot-envelope') throw error;
    throw new CommandExecutionError(herdrRequest(request.scope.controlRoot, args), 0, stdout, '', error.message, null);
  }
}

async function observeClearReplacement(
  dependencies: TransportDependencies,
  request: RotationDeliveryRequest,
  boundary: CommandExecutionError
): Promise<ClearDeliveryResult> {
  const deadline = dependencies.nowMs() + START_TIMEOUT_MS;
  for (;;) {
    const snapshot = readClearObservationSnapshot(dependencies, request);
    const paneAgent = snapshot.agents.find((agent) => agent.paneId === request.session.paneId);
    if (paneAgent !== undefined && paneAgent.sessionId !== request.session.sessionId)
      return { kind: 'cleared', replacementSessionId: paneAgent.sessionId };
    if (paneAgent?.status === 'blocked') return { kind: 'blocked' };
    if (dependencies.nowMs() >= deadline)
      return deliveryFailure(boundary, request, {
        action: 'rotation-command',
        staged: postFailureStagedEvidence(dependencies, request)
      });
    await dependencies.sleep(START_POLL_MS);
  }
}

export async function deliverRotationCommand(
  dependencies: TransportDependencies,
  request: RotationDeliveryRequest
): Promise<ClearDeliveryResult> {
  const args = settledAgentPromptArguments(request.session.paneId, request.text, WORKING_AGENT_PROMPT_TIMEOUT_MS);
  let boundary: CommandExecutionError;
  try {
    const stdout = dependencies.runHerdr(request.scope, args);
    boundary = new CommandExecutionError(
      herdrRequest(request.scope.controlRoot, args),
      0,
      stdout,
      '',
      `session replacement was not observed within ${START_TIMEOUT_MS}ms`,
      null
    );
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    boundary = error;
  }
  try {
    return await observeClearReplacement(dependencies, request, boundary);
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    return deliveryFailure(error, request, {
      action: 'rotation-command',
      staged: postFailureStagedEvidence(dependencies, request)
    });
  }
}
