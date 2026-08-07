#!/usr/bin/env bun

import { createHash } from 'crypto';
import * as path from 'path';
import { type ClearDeliveryResult, type RotationSession } from '../../../issue-master-session-rotation';
import {
  WORKING_AGENT_PROMPT_TIMEOUT_MS,
  OrchestratorRefusalError,
  decideSessionLock,
  failedDelivery,
  parseLockOwner,
  parseSnapshotEnvelope,
  settledAgentPromptArguments,
  stagedEvidenceFromPromptSurface,
  workingAgentPromptArguments,
  workingAgentPromptResultFailure,
  type AgentStatus,
  type DeliveryOutcome,
  type SessionSnapshot,
  type StagedDeliveryEvidence
} from '../../../pair-orchestrator';
import type { LockDependencies, TransportDependencies, WatchdogLockHandle, WatchdogScope } from '../watchdog-contract';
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
  readLockOwnerRaw
} from './default-host';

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
    const decision = decideSessionLock(claimant, startedAt === claimant.startedAt);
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
  scope: WatchdogScope,
  dependencies: LockDependencies = defaultLockDependencies()
): WatchdogLockHandle {
  ensureRunDirectory(scope);
  const directory = lockDirectory(scope);
  const lockOwnerPath = ownerPath(scope);
  const raw = ownerRaw((pid: number) => dependencies.processStartedAt(pid));
  for (;;) {
    const created = tryCreateLock(directory, lockOwnerPath, raw, dependencies);
    if (created !== null) return created;
    const existingRaw = readLockOwnerRaw(lockOwnerPath, dependencies);
    if (existingRaw === null)
      throw new Error(`Watchdog lock ownership is ambiguous at ${lockOwnerPath}: owner file is missing`);
    const existing = parseExistingLockOwner(existingRaw, lockOwnerPath);
    const startedAt = dependencies.processStartedAt(existing.pid);
    const decision = decideSessionLock(existing, startedAt === existing.startedAt);
    if (decision.kind === 'refuse')
      throw new Error(`Issue-master watchdog already owns ${JSON.stringify(decision.owner)}`);
    claimReclaimOwnership(directory, raw, dependencies);
    dependencies.beforeConfirmReclaim?.();
    const currentRaw = readLockOwnerRaw(lockOwnerPath, dependencies);
    if (currentRaw === null || currentRaw !== existingRaw)
      throw new Error(`Watchdog lock ownership changed during reclaim at ${lockOwnerPath}`);
    dependencies.removeDirectory(directory);
  }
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
    : new CommandExecutionError(herdrRequest(request.scope.controlRoot, args), 0, stdout, '', reason);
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
    throw new CommandExecutionError(herdrRequest(request.scope.controlRoot, args), 0, stdout, '', error.message);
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
      `session replacement was not observed within ${START_TIMEOUT_MS}ms`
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
