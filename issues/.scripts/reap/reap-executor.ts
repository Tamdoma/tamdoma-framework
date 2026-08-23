#!/usr/bin/env bun

import { artifactIdentity, artifactTargetKey } from '../lifecycle';
import {
  planReapActions,
  type ReapAction,
  provenAbsentHerdrCandidates,
  recordedHerdrCandidates,
  type TargetedReapCandidate
} from './reap-classifier';
import { artifactLive, type HerdrIdentitySnapshot } from './reap-evidence';
import type { ReapCandidate, ReapExecutionRequest } from './reap-model';

export class ReapCleanupError extends Error {
  constructor(public readonly failures: readonly Error[]) {
    super(`Reap cleanup failed: ${JSON.stringify(failures.map((failure) => failure.message))}`, {
      cause: failures[0]
    });
    this.name = 'ReapCleanupError';
  }
}

function contextualFailure(operation: string, candidate: ReapCandidate, error: unknown): Error {
  const cause = error instanceof Error ? error : new Error(String(error));
  return new Error(
    `Reap cleanup ${operation} failed for ${JSON.stringify({
      target: candidate.target,
      artifact: candidate.artifact
    })}: ${cause.message}`,
    { cause }
  );
}

function actionFailure(operation: string, action: ReapAction, error: unknown): Error {
  return contextualFailure(operation, action.candidate, error);
}

function targetHasLiveHerdr(
  request: ReapExecutionRequest,
  action: TargetedReapCandidate,
  fresh: HerdrIdentitySnapshot | undefined
): boolean {
  const herdrCandidates = recordedHerdrCandidates(request.candidates, action);
  if (fresh === undefined)
    return herdrCandidates.some((candidate) => candidate.classification !== 'RETIRED-RECONCILED');
  return herdrCandidates.some(
    (candidate) =>
      candidate.artifact.kind !== 'agent-location' &&
      candidate.artifact.kind !== 'pair-evidence' &&
      candidate.artifact.kind !== 'run-store' &&
      artifactLive(candidate.artifact, request.worktrees, fresh)
  );
}

function markCompleted(completed: Set<string>, candidate: TargetedReapCandidate): void {
  completed.add(`${artifactTargetKey(candidate.target)}\0${artifactIdentity(candidate.artifact)}`);
}

function isCompleted(completed: Set<string>, candidate: TargetedReapCandidate): boolean {
  return completed.has(`${artifactTargetKey(candidate.target)}\0${artifactIdentity(candidate.artifact)}`);
}

function attempt(failures: Error[], operation: string, candidate: ReapCandidate, action: () => void): boolean {
  try {
    action();
    return true;
  } catch (error) {
    failures.push(contextualFailure(operation, candidate, error));
    return false;
  }
}

function markProvenAbsent(
  request: ReapExecutionRequest,
  completed: Set<string>,
  observed: HerdrIdentitySnapshot
): void {
  for (const absent of provenAbsentHerdrCandidates(request.candidates, (artifact) =>
    artifactLive(artifact, request.worktrees, observed)
  ))
    markCompleted(completed, absent);
}

interface ExecutionProgress {
  completed: Set<string>;
  failures: Error[];
}

function executeCloseAction(
  request: ReapExecutionRequest,
  action: Extract<ReapAction, { operation: 'close-tab' }>,
  fresh: HerdrIdentitySnapshot | undefined,
  progress: ExecutionProgress
): HerdrIdentitySnapshot | undefined {
  const { completed, failures } = progress;
  const candidate = action.candidate;
  if (fresh !== undefined && !artifactLive(candidate.artifact, request.worktrees, fresh)) {
    markProvenAbsent(request, completed, fresh);
    return fresh;
  }
  if (!attempt(failures, 'tab close', candidate, () => request.effects.closeTab(candidate))) return fresh;
  try {
    const observed = request.effects.readHerdr();
    markProvenAbsent(request, completed, observed);
    if (artifactLive(candidate.artifact, request.worktrees, observed))
      failures.push(actionFailure('tab close postcondition', action, new Error('tab remains live after close')));
    return observed;
  } catch (error) {
    failures.push(actionFailure('post-close Herdr read', action, error));
    return fresh;
  }
}

function executeCloseActions(
  request: ReapExecutionRequest,
  actions: readonly ReapAction[],
  completed: Set<string>,
  failures: Error[]
): HerdrIdentitySnapshot | undefined {
  let fresh: HerdrIdentitySnapshot | undefined;
  for (const action of actions) {
    if (action.operation !== 'close-tab') continue;
    fresh = executeCloseAction(request, action, fresh, { completed, failures });
  }
  return fresh;
}

function executeWorktreeActions(
  request: ReapExecutionRequest,
  actions: readonly ReapAction[],
  fresh: HerdrIdentitySnapshot | undefined,
  progress: ExecutionProgress
): void {
  const { completed, failures } = progress;
  for (const action of actions) {
    if (action.operation !== 'remove-worktree') continue;
    const candidate = action.candidate;
    const herdrLive = targetHasLiveHerdr(request, candidate, fresh);
    if (herdrLive) {
      failures.push(
        actionFailure('worktree absence prerequisite', action, new Error('recorded Herdr artifact remains live'))
      );
    }
    const removed =
      !herdrLive &&
      attempt(failures, 'worktree removal', candidate, () => {
        request.effects.removeWorktree(candidate);
      });
    const branchDeleted =
      request.effects.deleteBranch === undefined
        ? true
        : attempt(failures, 'branch deletion', candidate, () => request.effects.deleteBranch?.(candidate));
    if (removed && branchDeleted && !herdrLive) markCompleted(completed, candidate);
  }
}

function executeRunStoreAction(
  request: ReapExecutionRequest,
  action: Extract<ReapAction, { operation: 'clear-run-store' }>,
  failures: Error[]
): void {
  const candidate = action.candidate;
  attempt(failures, 'run-store clear', candidate, () => request.effects.clearRunStore(candidate));
}

function executeRunStoreActions(
  request: ReapExecutionRequest,
  actions: readonly ReapAction[],
  failures: Error[]
): void {
  for (const action of actions)
    if (action.operation === 'clear-run-store') executeRunStoreAction(request, action, failures);
}

function retireCompleted(
  request: ReapExecutionRequest,
  candidates: readonly ReapCandidate[],
  completed: Set<string>,
  failures: Error[]
): void {
  const retired = new Set<string>();
  for (const candidate of candidates) {
    if (candidate.target === undefined || candidate.artifact.kind === 'run-store') continue;
    const targeted = candidate as TargetedReapCandidate;
    const identity = `${artifactTargetKey(targeted.target)}\0${artifactIdentity(targeted.artifact)}`;
    if (!isCompleted(completed, targeted) || retired.has(identity)) continue;
    retired.add(identity);
    attempt(failures, 'artifact retirement', targeted, () => request.effects.retire(targeted));
  }
}

function beforeRetirementFailure(request: ReapExecutionRequest, error: unknown): Error {
  const cause = error instanceof Error ? error : new Error(String(error));
  const targets = [
    ...new Set(
      request.candidates
        .map((candidate) => (candidate.target === undefined ? undefined : artifactTargetKey(candidate.target)))
        .filter((target): target is string => target !== undefined)
    )
  ];
  return new Error(`Reap cleanup target-state prerequisite failed for ${JSON.stringify(targets)}: ${cause.message}`, {
    cause
  });
}

function executeReportCandidates(
  request: ReapExecutionRequest,
  actions: readonly ReapAction[],
  failures: Error[]
): void {
  for (const action of actions)
    if (action.operation === 'retire-absent')
      attempt(failures, 'absent artifact retirement', action.candidate, () => request.effects.retire(action.candidate));
}

function markAbsentActions(actions: readonly ReapAction[], completed: Set<string>): void {
  for (const action of actions) if (action.operation === 'retire-absent') markCompleted(completed, action.candidate);
}

function executePreparedCandidates(
  request: ReapExecutionRequest,
  actions: readonly ReapAction[],
  failures: Error[]
): void {
  const completed = new Set<string>();
  const fresh = executeCloseActions(request, actions, completed, failures);
  executeWorktreeActions(request, actions, fresh, { completed, failures });
  markAbsentActions(actions, completed);
  executeRunStoreActions(request, actions, failures);
  if (failures.length === 0 && request.beforeRetire !== undefined) {
    try {
      request.beforeRetire();
    } catch (error) {
      failures.push(beforeRetirementFailure(request, error));
    }
  }
  if (failures.length === 0) retireCompleted(request, request.candidates, completed, failures);
}

export function executeCandidates(request: ReapExecutionRequest): void {
  const actions = planReapActions(request.candidates, request.execute);
  const failures: Error[] = [];
  if (!request.execute) executeReportCandidates(request, actions, failures);
  else executePreparedCandidates(request, actions, failures);
  if (failures.length > 0) throw new ReapCleanupError(failures);
}
