#!/usr/bin/env bun

import {
  agentLocationIdentity,
  artifactTargetKey,
  readAllArtifactRegistries,
  readArtifactRegistry,
  readConfig,
  type ArtifactRecord,
  type ArtifactRegistryDocument,
  type IssuesConfig
} from './lifecycle';
import type { parseWorktrees } from './create-worktree';
import { classifyReapCandidate, protectedShellWorktrees } from './reap/reap-classifier';
import {
  defaultReapGitEffects,
  HerdrReadError,
  readHerdrSnapshot,
  runShellAdapter,
  type ShellAdapterOptions
} from './reap/reap-effects';
import {
  artifactLive,
  containedTerminalProofs,
  indexHerdrSnapshot,
  mergedSeriesLeaves,
  recordedCandidateReason,
  targetArtifactEvidence,
  unreadableCandidates,
  unrecordedHerdr,
  unreadableHerdr,
  worktreeIdentities,
  type HerdrIdentitySnapshot
} from './reap/reap-evidence';
import type {
  ReapCandidate,
  ReapReport,
  ReapRunRequest,
  ReapRuntimeEffects,
  ShellReport,
  TargetReapEffects,
  TargetReapRequest,
  TargetReapResult
} from './reap/reap-model';
import type { TargetReapRetainedReason } from './reap-contract';
import {
  buildReapReport,
  readInitialGitObservations,
  ReapObservationError,
  throwPostCloseObservationError,
  throwReapObservationError,
  type ReapObservationFailureRequest
} from './reap/reap-report';
import { orphanRunStoreResidue } from './reap/reap-run-stores';
import { unrecordedWorktrees } from './reap/reap-unrecorded-worktrees';
import { isDrillTargetIfPresent } from './lifecycle';
import { clearReapedDrillTargets, isDrillReviewComplete } from './reap/reap-drill';
import { reapExecutionEffects } from './reap/reap-execution';
import { parseReapCliOptions } from './reap/reap-cli-options';
import { executeCandidates, ReapCleanupError } from './reap/reap-executor';
export { executeCandidates, ReapCleanupError, parseReapCliOptions };
export { reapExecutionEffects } from './reap/reap-execution';
export { TARGET_REAP_RETAINED_REASONS } from './reap-contract';
export {
  ReapObservationError,
  throwPostCloseObservationError,
  throwReapObservationError,
  type ReapObservationFailureRequest
};
export {
  targetArtifactEvidence,
  unrecordedHerdr,
  containedTerminalProofs,
  mergedSeriesLeaves,
  ReapGitProofError
} from './reap/reap-evidence';
export type { ReapGitEffects } from './reap/reap-effects';
export type { HerdrIdentitySnapshot, TargetArtifactEvidenceRequest } from './reap/reap-evidence';
export type { ReapExecutionEffects, ReapExecutionRequest, ReapRunRequest, ReapRuntimeEffects } from './reap/reap-model';
export type {
  TargetReapCallerIdentity,
  TargetReapEffects,
  TargetReapRequest,
  TargetReapResult
} from './reap/reap-model';
export type { TargetReapRetainedReason } from './reap-contract';
export interface RecordedCandidateRequest {
  controlRoot: string;
  workspaceId: string;
  config: IssuesConfig;
  documents: ArtifactRegistryDocument[];
  worktrees: Set<string>;
  herdr: HerdrIdentitySnapshot;
  mergedBranches: Set<string>;
  mergedSeriesLeaves: Set<string>;
  containedTerminalProofs: Set<string>;
}

interface ReapClassificationCycle extends RecordedCandidateRequest {
  entries: ReturnType<typeof parseWorktrees>;
}
interface TargetGitProof {
  present: boolean;
  terminal: boolean;
}

function targetGitProof(
  request: RecordedCandidateRequest,
  document: ArtifactRegistryDocument,
  worktree: Extract<ArtifactRecord, { kind: 'worktree' }> | undefined,
  drill: boolean
): TargetGitProof {
  if (drill) return { present: true, terminal: isDrillReviewComplete(request.controlRoot, document.target) };
  if (worktree !== undefined) return { present: true, terminal: request.mergedBranches.has(worktree.branch) };
  return {
    present: document.terminalProof !== undefined,
    terminal: document.terminalProof !== undefined && request.containedTerminalProofs.has(document.targetKey)
  };
}

function targetProofReadable(request: {
  proofPresent: boolean;
  targetEvidence: ReturnType<typeof targetArtifactEvidence>;
  mergedSeriesLeaf: boolean;
  hasHerdrArtifacts: boolean;
  herdrReadable: boolean;
  inconclusive: boolean;
}): boolean {
  return (
    request.proofPresent &&
    (request.targetEvidence.state !== 'unknown' || request.mergedSeriesLeaf) &&
    (!request.hasHerdrArtifacts || (request.herdrReadable && !request.inconclusive))
  );
}

function targetTerminal(request: {
  targetEvidence: ReturnType<typeof targetArtifactEvidence>;
  mergedSeriesLeaf: boolean;
  working: boolean;
  terminalGitProof: boolean;
  drill: boolean;
  drillComplete: boolean;
}): boolean {
  return (
    (request.drill ? request.drillComplete : request.targetEvidence.state === 'absent' || request.mergedSeriesLeaf) &&
    !request.working &&
    request.terminalGitProof
  );
}

export function recordedCandidates(request: RecordedCandidateRequest): ReapCandidate[] {
  return request.documents.flatMap((document) => {
    if (document.artifacts.some((item) => item.kind !== 'worktree' && item.workspaceId !== request.workspaceId)) {
      // Every workspace is a world for itself: a target whose recorded Herdr artifacts live in a
      // foreign workspace is unobservable from here, so every artifact (including the shared
      // worktree) is retained and shell-protected.
      return document.artifacts.map((artifact): ReapCandidate => ({
        classification: 'RECORDED-UNPROVEN',
        target: document.target,
        artifact,
        reason: 'recorded Herdr artifacts belong to a foreign workspace; every artifact for the target was retained'
      }));
    }
    const worktree = document.artifacts.find((item) => item.kind === 'worktree');
    const herdrArtifacts = document.artifacts.filter((item) => item.kind !== 'worktree');
    const hasHerdrArtifacts = herdrArtifacts.length !== 0;
    const tabIds = new Set(herdrArtifacts.map((item) => item.tabId));
    const working = [...tabIds].some((tabId) => request.herdr.workingTabIds.has(tabId));
    const inconclusive = [...tabIds].some((tabId) => request.herdr.inconclusiveTabIds.has(tabId));
    const targetEvidence = targetArtifactEvidence({
      controlRoot: request.controlRoot,
      config: request.config,
      target: document.target
    });
    const mergedSeriesLeaf = request.mergedSeriesLeaves.has(artifactTargetKey(document.target));
    const drill = isDrillTargetIfPresent(request.controlRoot, document.target, request.config);
    const gitProof = targetGitProof(request, document, worktree, drill);
    const proofReadable = targetProofReadable({
      proofPresent: gitProof.present,
      targetEvidence,
      mergedSeriesLeaf,
      hasHerdrArtifacts,
      herdrReadable: request.herdr.readable,
      inconclusive
    });
    const terminal = targetTerminal({
      targetEvidence,
      mergedSeriesLeaf,
      working,
      terminalGitProof: gitProof.terminal,
      drill,
      drillComplete: drill && isDrillReviewComplete(request.controlRoot, document.target)
    });
    return document.artifacts.map((artifact): ReapCandidate => {
      const live = artifactLive(artifact, request.worktrees, request.herdr);
      const readable = proofReadable && (artifact.kind === 'worktree' || request.herdr.readable);
      return {
        classification: classifyReapCandidate({ recorded: true, readable, live, terminal }),
        target: document.target,
        artifact,
        reason: recordedCandidateReason({
          hasHerdrArtifacts,
          herdrReadable: request.herdr.readable,
          inconclusive,
          hasTargetGitProof: gitProof.present,
          targetEvidence,
          mergedSeriesLeaf,
          terminal
        })
      };
    });
  });
}

function classifyRun(request: ReapClassificationCycle): ReapCandidate[] {
  return [
    ...recordedCandidates(request),
    ...unrecordedWorktrees(request),
    ...orphanRunStoreResidue(request),
    ...(request.herdr.readable ? unrecordedHerdr(request.controlRoot, request.documents, request.herdr) : [])
  ];
}

interface ReapRuntimeContext extends Omit<ReapClassificationCycle, 'herdr'> {
  mode: 'report' | 'execute';
  execute: boolean;
  runtime: ReapRuntimeEffects;
  shellScript?: string;
}

function failureRequest(
  context: ReapRuntimeContext,
  candidates: ReapCandidate[],
  observationError: Error
): ReapObservationFailureRequest {
  return {
    mode: context.mode,
    documents: context.documents,
    candidates,
    observationError,
    readShellReport: () =>
      context.shellScript === undefined
        ? undefined
        : runShellAdapter(context.controlRoot, context.shellScript, failureShellOptions(candidates))
  };
}

export function failureShellOptions(candidates: ReapCandidate[]): ShellAdapterOptions {
  return { execute: false, protectedWorktrees: protectedShellWorktrees(candidates) };
}

function observeHerdr(context: ReapRuntimeContext): HerdrIdentitySnapshot {
  try {
    return context.runtime.readHerdr();
  } catch (error) {
    if (!(error instanceof HerdrReadError)) throw error;
    const candidates = classifyRun({ ...context, herdr: unreadableHerdr() });
    throwReapObservationError(failureRequest(context, candidates, error));
  }
}

function executeReapCandidates(
  context: ReapRuntimeContext,
  candidates: ReapCandidate[],
  beforeRetire?: () => void
): void {
  try {
    executeCandidates({
      controlRoot: context.controlRoot,
      candidates,
      worktrees: context.worktrees,
      execute: context.execute,
      effects: context.runtime.execution,
      ...(beforeRetire === undefined ? {} : { beforeRetire })
    });
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    const request = failureRequest(context, candidates, error);
    if (error instanceof HerdrReadError) throwPostCloseObservationError(request);
    throwReapObservationError(request);
  }
}

function readShellReport(context: ReapRuntimeContext, candidates: ReapCandidate[]): ShellReport | undefined {
  if (context.shellScript === undefined) return undefined;
  try {
    return runShellAdapter(context.controlRoot, context.shellScript, {
      execute: context.execute,
      protectedWorktrees: protectedShellWorktrees(candidates)
    });
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throwReapObservationError({
      ...failureRequest(context, candidates, error),
      readShellReport: () => undefined
    });
  }
}

function runtimeEffects(controlRoot: string, workspaceId: string): ReapRuntimeEffects {
  const readHerdr = (): HerdrIdentitySnapshot => indexHerdrSnapshot(readHerdrSnapshot(controlRoot), workspaceId);
  return { readHerdr, execution: reapExecutionEffects(controlRoot, readHerdr) };
}

export function targetReapEffects(controlRoot: string, workspaceId: string): TargetReapEffects {
  return {
    controlRoot,
    readRegistry: (target) => readArtifactRegistry(controlRoot, target),
    readWorktrees: () => defaultReapGitEffects.readWorktrees(controlRoot),
    readMergedBranches: () => defaultReapGitEffects.readMergedBranches(controlRoot),
    runtime: runtimeEffects(controlRoot, workspaceId)
  };
}

function callerOverlapsTarget(
  request: TargetReapRequest,
  document: ArtifactRegistryDocument,
  herdr: HerdrIdentitySnapshot
): boolean {
  const { caller } = request;
  const callerLocation = agentLocationIdentity(caller.workspaceId, caller.tabId, caller.paneId);
  return document.artifacts.some((artifact) => {
    if (artifact.kind === 'worktree') return false;
    if (artifact.workspaceId !== caller.workspaceId) return false;
    if (artifact.kind === 'tab') return artifact.tabId === caller.tabId;
    if (artifact.kind === 'pane') return artifact.paneId === caller.paneId;
    return (
      agentLocationIdentity(artifact.workspaceId, artifact.tabId, artifact.paneId) === callerLocation &&
      herdr.agents.has(callerLocation)
    );
  });
}

function retainedCandidateReason(candidates: ReapCandidate[]): TargetReapRetainedReason {
  if (candidates.some((candidate) => candidate.reason.startsWith('working-agent evidence is unreadable')))
    return 'unreadable-herdr-evidence';
  if (candidates.some((candidate) => candidate.reason.startsWith('terminal target proof is unreadable')))
    return 'unreadable-target-evidence';
  if (candidates.some((candidate) => candidate.reason.startsWith('unknown agent status is inconclusive')))
    return 'working-or-inconclusive-agent';
  return 'existing-issue-artifact';
}

interface TargetReapPreparation {
  document: ArtifactRegistryDocument;
  herdr: HerdrIdentitySnapshot;
  config: IssuesConfig;
  drill: boolean;
  entries: ReturnType<typeof parseWorktrees>;
  terminalProofs: Set<string>;
}

type TargetReapPreparationResult = TargetReapPreparation | TargetReapResult;

function prepareTargetReap(request: TargetReapRequest): TargetReapPreparationResult {
  const { effects, target } = request;
  const document = effects.readRegistry(target);
  if (document === undefined) return { outcome: 'retained', target, reason: 'no-registry-record' };
  if (
    document.artifacts.some(
      (artifact) => artifact.kind !== 'worktree' && artifact.workspaceId !== request.caller.workspaceId
    )
  )
    return { outcome: 'retained', target, reason: 'foreign-workspace' };
  const herdr = effects.runtime.readHerdr();
  if (callerOverlapsTarget(request, document, herdr))
    return { outcome: 'retained', target, reason: 'caller-self-reference' };
  const config = readConfig(effects.controlRoot);
  const drill = isDrillTargetIfPresent(effects.controlRoot, target, config);
  if (!drill && document.terminalProof === undefined)
    return { outcome: 'retained', target, reason: 'absent-terminal-proof' };
  if (drill && !isDrillReviewComplete(effects.controlRoot, target))
    return { outcome: 'retained', target, reason: 'drill-review-incomplete' };
  const entries = effects.readWorktrees();
  const terminalProofs = drill
    ? new Set([document.targetKey])
    : containedTerminalProofs(effects.controlRoot, [document]);
  return { document, herdr, config, drill, entries, terminalProofs };
}

export function runTargetReap(request: TargetReapRequest): TargetReapResult {
  const preparation = prepareTargetReap(request);
  if ('outcome' in preparation) return preparation;
  const { effects, target } = request;
  const { document, herdr, config, entries, terminalProofs } = preparation;
  const candidates = recordedCandidates({
    controlRoot: effects.controlRoot,
    workspaceId: request.caller.workspaceId,
    config,
    documents: [document],
    worktrees: worktreeIdentities(entries),
    herdr,
    mergedBranches: effects.readMergedBranches(),
    mergedSeriesLeaves: new Set(),
    containedTerminalProofs: terminalProofs
  });
  if (!terminalProofs.has(document.targetKey)) return { outcome: 'retained', target, reason: 'non-contained-receipt' };
  const tabIds = new Set(
    document.artifacts.flatMap((artifact) => (artifact.kind === 'worktree' ? [] : [artifact.tabId]))
  );
  if ([...tabIds].some((tabId) => herdr.workingTabIds.has(tabId) || herdr.inconclusiveTabIds.has(tabId)))
    return { outcome: 'retained', target, reason: 'working-or-inconclusive-agent' };
  const retainedCandidates = candidates.filter(
    (candidate) => !['RECORDED-AND-PROVEN', 'RETIRED-RECONCILED'].includes(candidate.classification)
  );
  if (retainedCandidates.length !== 0)
    return { outcome: 'retained', target, reason: retainedCandidateReason(retainedCandidates) };
  executeCandidates({
    controlRoot: effects.controlRoot,
    candidates,
    worktrees: worktreeIdentities(entries),
    execute: true,
    effects: effects.runtime.execution,
    beforeRetire: () => clearReapedDrillTargets(effects.controlRoot, candidates, true, config)
  });
  return { outcome: 'closed', target };
}

export function runReapWithGitEffects(request: ReapRunRequest): ReapReport {
  const { controlRoot, workspaceId, execute, shellScript } = request;
  const config = readConfig(controlRoot);
  const documents = readAllArtifactRegistries(controlRoot);
  const { entries, branches } = readInitialGitObservations({
    mode: execute ? 'execute' : 'report',
    documents,
    read: () => ({
      entries: request.git.readWorktrees(controlRoot),
      branches: request.git.readMergedBranches(controlRoot)
    }),
    readShellReport: (candidates) =>
      shellScript === undefined ? undefined : runShellAdapter(controlRoot, shellScript, failureShellOptions(candidates))
  });
  const worktrees = worktreeIdentities(entries);
  const baseContext: ReapRuntimeContext = {
    mode: execute ? 'execute' : 'report',
    execute,
    runtime: request.runtime,
    ...(shellScript === undefined ? {} : { shellScript }),
    controlRoot,
    workspaceId,
    config,
    documents,
    entries,
    worktrees,
    mergedBranches: branches,
    mergedSeriesLeaves: new Set(),
    containedTerminalProofs: new Set()
  };
  let context: ReapRuntimeContext;
  try {
    context = {
      ...baseContext,
      mergedSeriesLeaves: mergedSeriesLeaves(controlRoot, config, documents),
      containedTerminalProofs: containedTerminalProofs(controlRoot, documents)
    };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throwReapObservationError(failureRequest(baseContext, unreadableCandidates(documents), error));
  }
  let candidates: ReapCandidate[];
  try {
    candidates = classifyRun({ ...context, herdr: observeHerdr(context) });
  } catch (error) {
    if (error instanceof ReapObservationError) throw error;
    if (!(error instanceof Error)) throw error;
    throwReapObservationError(failureRequest(context, unreadableCandidates(documents), error));
  }
  executeReapCandidates(context, candidates, () =>
    clearReapedDrillTargets(controlRoot, candidates, execute, context.config)
  );
  const shellReport = readShellReport(context, candidates);
  return buildReapReport({
    mode: context.mode,
    observation: 'complete',
    documents,
    candidates,
    ...(shellReport === undefined ? {} : { shellReport })
  });
}

export function runReap(controlRoot: string, workspaceId: string, execute: boolean, shellScript?: string): ReapReport {
  return runReapWithGitEffects({
    controlRoot,
    workspaceId,
    execute,
    ...(shellScript === undefined ? {} : { shellScript }),
    git: defaultReapGitEffects,
    runtime: runtimeEffects(controlRoot, workspaceId)
  });
}

if (import.meta.main) {
  const { runReapEntrypoint } = await import('./reap/reap-entrypoint');
  runReapEntrypoint();
}
