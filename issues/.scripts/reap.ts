#!/usr/bin/env bun

import * as path from 'path';
import {
  artifactTargetKey,
  artifactIdentity,
  readAllArtifactRegistries,
  readConfig,
  resolveControlRoot,
  retireArtifact,
  type ArtifactRecord,
  type ArtifactRegistryDocument,
  type IssuesConfig
} from './lifecycle';
import { worktreeTargetIndex } from './create-worktree';
import type { parseWorktrees } from './create-worktree';
import {
  classifyReapCandidate,
  planReapActions,
  protectedShellWorktrees,
  provenAbsentHerdrCandidates,
  recordedHerdrCandidates,
  type TargetedReapCandidate
} from './reap/reap-classifier';
import {
  defaultReapGitEffects,
  HerdrReadError,
  readHerdrSnapshot,
  requireCommand,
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
  unrecordedHerdr,
  unreadableHerdr,
  worktreeIdentities,
  type HerdrIdentitySnapshot
} from './reap/reap-evidence';
import type {
  ReapCandidate,
  ReapExecutionEffects,
  ReapExecutionRequest,
  ReapReport,
  ReapRunRequest,
  ReapRuntimeEffects,
  ShellReport
} from './reap/reap-model';
import {
  buildReapReport,
  readInitialGitObservations,
  ReapObservationError,
  renderReapReport,
  renderRecoveryCommand,
  throwPostCloseObservationError,
  throwReapObservationError,
  type ReapObservationFailureRequest
} from './reap/reap-report';

export {
  ReapObservationError,
  throwPostCloseObservationError,
  throwReapObservationError,
  type ReapObservationFailureRequest
};
export { targetArtifactEvidence } from './reap/reap-evidence';
export { unrecordedHerdr } from './reap/reap-evidence';
export { containedTerminalProofs, mergedSeriesLeaves, ReapGitProofError } from './reap/reap-evidence';
export type { ReapGitEffects } from './reap/reap-effects';
export type { HerdrIdentitySnapshot, TargetArtifactEvidenceRequest } from './reap/reap-evidence';
export type { ReapExecutionEffects, ReapExecutionRequest, ReapRunRequest, ReapRuntimeEffects } from './reap/reap-model';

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
  worktree: Extract<ArtifactRecord, { kind: 'worktree' }> | undefined
): TargetGitProof {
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
}): boolean {
  return (
    (request.targetEvidence.state === 'absent' || request.mergedSeriesLeaf) &&
    !request.working &&
    request.terminalGitProof
  );
}

function candidateProofReadable(proofReadable: boolean, artifact: ArtifactRecord, herdrReadable: boolean): boolean {
  return proofReadable && (artifact.kind === 'worktree' || herdrReadable);
}

export function recordedCandidates(request: RecordedCandidateRequest): ReapCandidate[] {
  return request.documents.flatMap((document) => {
    if (
      document.artifacts.some((item) => item.kind !== 'worktree' && item.workspaceId !== request.workspaceId)
    ) {
      // Every workspace is a world for itself: a target whose recorded Herdr artifacts live in a
      // foreign workspace is unobservable from here, so every artifact (including the shared
      // worktree) is retained and shell-protected.
      return document.artifacts.map(
        (artifact): ReapCandidate => ({
          classification: 'RECORDED-UNPROVEN',
          target: document.target,
          artifact,
          reason: 'recorded Herdr artifacts belong to a foreign workspace; every artifact for the target was retained'
        })
      );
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
    const gitProof = targetGitProof(request, document, worktree);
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
      terminalGitProof: gitProof.terminal
    });
    return document.artifacts.map((artifact): ReapCandidate => {
      const live = artifactLive(artifact, request.worktrees, request.herdr);
      const readable = candidateProofReadable(proofReadable, artifact, request.herdr.readable);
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

interface UnrecordedWorktreeRequest {
  controlRoot: string;
  config: IssuesConfig;
  documents: ArtifactRegistryDocument[];
  entries: ReturnType<typeof parseWorktrees>;
}

function unrecordedWorktrees(request: UnrecordedWorktreeRequest): ReapCandidate[] {
  const managedRoot = path.resolve(request.controlRoot, request.config.worktree_root);
  const recorded = new Set(
    request.documents.flatMap((document) =>
      document.artifacts
        .filter((artifact) => artifact.kind === 'worktree')
        .map((artifact) => path.resolve(artifact.path))
    )
  );
  const candidates = request.entries.filter((entry) => {
    const observedPath = path.resolve(entry.path);
    return observedPath.startsWith(`${managedRoot}${path.sep}`) && !recorded.has(observedPath);
  });
  const targetsByName = worktreeTargetIndex(
    request.controlRoot,
    candidates.map((entry) => path.basename(path.resolve(entry.path)))
  );
  return candidates.flatMap((entry): ReapCandidate[] => {
    const observedPath = path.resolve(entry.path);
    const name = path.basename(observedPath);
    const artifact: ArtifactRecord = {
      kind: 'worktree',
      path: observedPath.replace(/\\/g, '/'),
      branch: entry.branch.replace('refs/heads/', '')
    };
    const targets = targetsByName.get(name) ?? [];
    if (targets.length !== 1)
      return [
        {
          classification: 'UNKNOWN-UNREADABLE',
          artifact,
          reason: `fresh Git proof found an unrecorded managed worktree but target resolution returned ${targets.length} candidates`
        }
      ];
    const target = targets[0];
    return [
      {
        classification: 'LIVE-UNRECORDED',
        target,
        artifact,
        reason: 'fresh Git proof found an unrecorded managed worktree',
        recoveryCommand: renderRecoveryCommand(target, artifact)
      }
    ];
  });
}

function classifyRun(request: ReapClassificationCycle): ReapCandidate[] {
  return [
    ...recordedCandidates(request),
    ...unrecordedWorktrees(request),
    ...(request.herdr.readable ? unrecordedHerdr(request.controlRoot, request.documents, request.herdr) : [])
  ];
}

interface CloseActionRequest {
  action: TargetedReapCandidate;
  candidates: ReapCandidate[];
  worktrees: Set<string>;
  fresh?: HerdrIdentitySnapshot;
  effects: ReapExecutionEffects;
  retire(candidate: TargetedReapCandidate): void;
}

function executeCloseAction(request: CloseActionRequest): HerdrIdentitySnapshot {
  if (request.fresh !== undefined && !artifactLive(request.action.artifact, request.worktrees, request.fresh)) {
    request.retire(request.action);
    return request.fresh;
  }
  request.effects.closeTab(request.action);
  const observed = request.effects.readHerdr();
  for (const candidate of provenAbsentHerdrCandidates(request.candidates, (artifact) =>
    artifactLive(artifact, request.worktrees, observed)
  ))
    request.retire(candidate);
  return observed;
}

export function executeCandidates(request: ReapExecutionRequest): void {
  const actions = planReapActions(request.candidates, request.execute);
  const closeActions = actions.filter((action) => action.operation === 'close-tab');
  const retired = new Set<string>();
  let fresh: HerdrIdentitySnapshot | undefined;
  const retire = (candidate: TargetedReapCandidate): void => {
    const key = `${artifactTargetKey(candidate.target)}\0${artifactIdentity(candidate.artifact)}`;
    if (retired.has(key)) return;
    request.effects.retire(candidate);
    retired.add(key);
  };
  if (!request.execute) {
    for (const action of actions.filter((action) => action.operation === 'retire-absent')) retire(action.candidate);
    return;
  }
  for (const action of closeActions) {
    fresh = executeCloseAction({
      action: action.candidate,
      candidates: request.candidates,
      worktrees: request.worktrees,
      ...(fresh === undefined ? {} : { fresh }),
      effects: request.effects,
      retire
    });
  }
  for (const action of actions.filter((action) => action.operation === 'retire-absent')) retire(action.candidate);
  for (const action of actions.filter((candidate) => candidate.operation === 'remove-worktree')) {
    const herdrCandidates = recordedHerdrCandidates(request.candidates, action.candidate);
    const allHerdrAbsent =
      fresh === undefined
        ? herdrCandidates.every((candidate) => candidate.classification === 'RETIRED-RECONCILED')
        : herdrCandidates.every(
            (candidate) =>
              candidate.artifact.kind !== 'agent-location' &&
              candidate.artifact.kind !== 'pair-evidence' &&
              !artifactLive(candidate.artifact, request.worktrees, fresh)
          );
    if (!allHerdrAbsent) continue;
    request.effects.removeWorktree(action.candidate);
    retire(action.candidate);
  }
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

function executeReapCandidates(context: ReapRuntimeContext, candidates: ReapCandidate[]): void {
  try {
    executeCandidates({
      candidates,
      worktrees: context.worktrees,
      execute: context.execute,
      effects: context.runtime.execution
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

function executionEffects(controlRoot: string, readHerdr: () => HerdrIdentitySnapshot): ReapExecutionEffects {
  return {
    removeWorktree: (candidate) => {
      if (candidate.artifact.kind !== 'worktree') throw new Error('Expected worktree reap candidate');
      requireCommand('git', ['-C', controlRoot, 'worktree', 'remove', candidate.artifact.path], controlRoot);
    },
    closeTab: (candidate) => {
      if (candidate.artifact.kind !== 'tab') throw new Error('Expected tab reap candidate');
      requireCommand('herdr', ['tab', 'close', candidate.artifact.tabId], controlRoot);
    },
    readHerdr,
    retire: (candidate) =>
      retireArtifact({ execRoot: controlRoot, target: candidate.target, artifact: candidate.artifact })
  };
}

function runtimeEffects(controlRoot: string, workspaceId: string): ReapRuntimeEffects {
  const readHerdr = (): HerdrIdentitySnapshot => indexHerdrSnapshot(readHerdrSnapshot(controlRoot), workspaceId);
  return { readHerdr, execution: executionEffects(controlRoot, readHerdr) };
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
    const candidates = recordedCandidates({ ...baseContext, herdr: unreadableHerdr() });
    throwReapObservationError(failureRequest(baseContext, candidates, error));
  }
  const candidates = classifyRun({ ...context, herdr: observeHerdr(context) });
  executeReapCandidates(context, candidates);
  const shellReport = readShellReport(context, candidates);
  return buildReapReport({
    mode: context.mode,
    observation: 'complete',
    documents,
    candidates,
    ...(shellReport === undefined ? {} : { shellReport })
  });
}

export function runReap(
  controlRoot: string,
  workspaceId: string,
  execute: boolean,
  shellScript?: string
): ReapReport {
  return runReapWithGitEffects({
    controlRoot,
    workspaceId,
    execute,
    ...(shellScript === undefined ? {} : { shellScript }),
    git: defaultReapGitEffects,
    runtime: runtimeEffects(controlRoot, workspaceId)
  });
}

export function parseReapCliOptions(args: string[]): { execute: boolean; shellScript?: string } {
  let execute = false;
  let shellScript: string | undefined;
  for (let index = 0; index < args.length; index++) {
    const argument = args[index];
    if (argument === '--execute' && !execute) {
      execute = true;
      continue;
    }
    if (argument === '--shell-script' && shellScript === undefined) {
      const value = args[index + 1];
      if (value !== undefined && !value.startsWith('--')) {
        shellScript = value;
        index++;
        continue;
      }
    }
    throw new Error('Usage: reap.ts [--execute] [--shell-script <path>]');
  }
  return { execute, ...(shellScript === undefined ? {} : { shellScript }) };
}

function requireWorkspaceId(env: NodeJS.ProcessEnv): string {
  const workspaceId = (env.HERDR_WORKSPACE_ID ?? '').trim();
  if (workspaceId.length === 0) throw new Error('reap requires HERDR_WORKSPACE_ID; launch it from inside a Herdr pane');
  return workspaceId;
}

function runCli(): void {
  const { execute, shellScript } = parseReapCliOptions(process.argv.slice(2));
  const workspaceId = requireWorkspaceId(process.env);
  const execRoot = requireCommand('git', ['rev-parse', '--show-toplevel'], process.cwd()).stdout.trim();
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const defaultShellScript = path.join(controlRoot, 'issues', '.scripts', 'reap', 'reap-stale-worktree-shells.ps1');
  try {
    process.stdout.write(
      renderReapReport(runReap(controlRoot, workspaceId, execute, shellScript ?? defaultShellScript))
    );
  } catch (error) {
    if (!(error instanceof ReapObservationError)) throw error;
    process.stdout.write(renderReapReport(error.report));
    throw error.observationError;
  }
}

if (import.meta.main) {
  if (process.argv[2] === '--self-test' && process.argv.length === 3) {
    import('./reap/reap-self-test')
      .then(({ runReapSelfTest }) => {
        runReapSelfTest();
        console.log('reap: self-test ok');
      })
      .catch((error: Error) => {
        process.stderr.write(`${error.message}\n`);
        process.exitCode = 1;
      });
  } else runCli();
}
