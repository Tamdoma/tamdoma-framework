#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import {
  activeIssuesRoot,
  agentLocationIdentity,
  artifactIdentity,
  classifyCommitContainment,
  listPairTargetsResult,
  parseSeriesState,
  reportSeriesInconsistencies,
  resolveSeriesLeafArtifactResult,
  type ArtifactRecord,
  type ArtifactRegistryDocument,
  type ArtifactTarget,
  type IssuesConfig
} from '../lifecycle';
import type { parseWorktrees } from '../create-worktree';
import { parsePairFile, type PairRecord } from '../pair-orchestrator';
import type { ReapHerdrSnapshot } from './reap-effects';
import type { HerdrIdentitySnapshot, ObservedAgentLocation, ReapCandidate } from './reap-model';
import { renderRecoveryCommand } from './reap-report';

export type { HerdrIdentitySnapshot } from './reap-model';

export class ReapGitProofError extends Error {}

function readSeriesProofState(statePath: string): ReturnType<typeof parseSeriesState> {
  try {
    return parseSeriesState(fs.readFileSync(statePath, 'utf8'), statePath);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new ReapGitProofError(`Series state proof failed ${JSON.stringify({ statePath, error: error.message })}`, {
      cause: error
    });
  }
}

export function mergedSeriesLeaves(
  controlRoot: string,
  config: IssuesConfig,
  documents: ArtifactRegistryDocument[]
): Set<string> {
  const targets = new Map(
    documents.flatMap((document) =>
      document.target.target === 'series' ? [[document.targetKey, document.target] as const] : []
    )
  );
  const states = new Map<string, ReturnType<typeof parseSeriesState>>();
  const merged = new Set<string>();
  for (const [targetKey, target] of targets) {
    const statePath = path.join(controlRoot, activeIssuesRoot(config), target.series, 'state.yaml');
    if (!fs.existsSync(statePath)) continue;
    const state = states.get(target.series) ?? readSeriesProofState(statePath);
    states.set(target.series, state);
    const leaf = state.leaves[target.leaf];
    if (leaf?.phase !== 'D-merge' || leaf.merge_candidate?.status !== 'recorded') continue;
    const containment = classifyCommitContainment({
      controlRoot,
      target: targetKey,
      candidate: leaf.merge_candidate.commit,
      descendant: 'HEAD'
    });
    if (containment.outcome === 'command-error')
      throw new ReapGitProofError(`Series merge proof failed ${JSON.stringify(containment)}`);
    if (containment.outcome === 'contained') merged.add(targetKey);
  }
  return merged;
}

export function containedTerminalProofs(controlRoot: string, documents: ArtifactRegistryDocument[]): Set<string> {
  const contained = new Set<string>();
  for (const document of documents) {
    if (document.terminalProof === undefined) continue;
    const containment = classifyCommitContainment({
      controlRoot,
      target: document.targetKey,
      candidate: document.terminalProof.commit,
      descendant: 'HEAD'
    });
    if (containment.outcome === 'command-error')
      throw new ReapGitProofError(`Terminal receipt proof failed ${JSON.stringify(containment)}`);
    if (containment.outcome === 'contained') contained.add(document.targetKey);
  }
  return contained;
}

export function indexHerdrSnapshot(snapshot: ReapHerdrSnapshot, workspaceId: string): HerdrIdentitySnapshot {
  const tabs = snapshot.tabs.filter((tab) => tab.workspaceId === workspaceId);
  const panes = snapshot.panes.filter((pane) => pane.workspaceId === workspaceId);
  const agents = snapshot.agents.filter((agent) => agent.workspaceId === workspaceId);
  return {
    readable: true,
    tabs: new Map(tabs.map((tab) => [tab.tabId, { workspaceId: tab.workspaceId, label: tab.label }])),
    panes: new Map(panes.map((pane) => [pane.paneId, { workspaceId: pane.workspaceId, tabId: pane.tabId }])),
    agents: new Map(
      agents.map((agent) => [agentLocationIdentity(agent.workspaceId, agent.tabId, agent.paneId), agent])
    ),
    workingTabIds: new Set(agents.filter((agent) => agent.status === 'working').map((agent) => agent.tabId)),
    inconclusiveTabIds: new Set(agents.filter((agent) => agent.status === 'unknown').map((agent) => agent.tabId))
  };
}

export function unreadableHerdr(): HerdrIdentitySnapshot {
  return {
    readable: false,
    tabs: new Map(),
    panes: new Map(),
    agents: new Map(),
    workingTabIds: new Set(),
    inconclusiveTabIds: new Set()
  };
}

export function unreadableCandidates(documents: ArtifactRegistryDocument[]): ReapCandidate[] {
  return documents.flatMap((document) =>
    document.artifacts.map((artifact): ReapCandidate => ({
      classification: 'UNKNOWN-UNREADABLE',
      target: document.target,
      artifact,
      reason: 'target observation failed; recorded identity was retained'
    }))
  );
}

export function worktreeIdentities(entries: ReturnType<typeof parseWorktrees>): Set<string> {
  return new Set(entries.map((entry) => `${path.resolve(entry.path)}\0${entry.branch.replace('refs/heads/', '')}`));
}

type TargetArtifactEvidence = { state: 'present' | 'absent' } | { state: 'unknown'; reason: string };
type StatPath = (filePath: fs.PathLike) => fs.Stats;

export interface TargetArtifactEvidenceRequest {
  controlRoot: string;
  config: IssuesConfig;
  target: ArtifactTarget;
  statPath?: StatPath;
}

export interface RecordedCandidateReasonRequest {
  hasHerdrArtifacts: boolean;
  herdrReadable: boolean;
  inconclusive: boolean;
  hasTargetGitProof: boolean;
  targetEvidence: TargetArtifactEvidence;
  mergedSeriesLeaf: boolean;
  terminal: boolean;
}

export function recordedCandidateReason(request: RecordedCandidateReasonRequest): string {
  if (request.hasHerdrArtifacts && !request.herdrReadable)
    return 'working-agent evidence is unreadable; every artifact for the target was retained';
  if (request.inconclusive) return 'unknown agent status is inconclusive; every artifact for the target was retained';
  if (!request.hasTargetGitProof)
    return 'target-bound worktree or merged-commit proof is missing; every artifact for the target was retained';
  if (request.targetEvidence.state === 'unknown' && !request.mergedSeriesLeaf)
    return `terminal target proof is unreadable: ${request.targetEvidence.reason}`;
  return request.terminal
    ? 'target is retired or a merged series leaf, no recorded agent is working, and required Git proof is satisfied'
    : 'target remains active, a recorded agent is working, or terminal Git proof is missing';
}

function targetRoot(request: TargetArtifactEvidenceRequest): string {
  return request.target.target === 'issue'
    ? path.join(request.controlRoot, activeIssuesRoot(request.config), request.target.slug)
    : path.join(request.controlRoot, activeIssuesRoot(request.config), request.target.series);
}

function pathEvidence(filePath: string, statPath: StatPath): TargetArtifactEvidence {
  try {
    statPath(filePath);
    return { state: 'present' };
  } catch (error) {
    if (error instanceof Error && (error as NodeJS.ErrnoException).code === 'ENOENT') return { state: 'absent' };
    return {
      state: 'unknown',
      reason: `${filePath} is unreadable: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}

export function targetArtifactEvidence(request: TargetArtifactEvidenceRequest): TargetArtifactEvidence {
  const statPath = request.statPath ?? fs.statSync;
  const root = targetRoot(request);
  const rootEvidence = pathEvidence(root, statPath);
  if (request.target.target === 'issue' || rootEvidence.state !== 'present') return rootEvidence;
  const artifactResult = resolveSeriesLeafArtifactResult(
    request.controlRoot,
    request.config,
    request.target.series,
    request.target.leaf
  );
  if (artifactResult.outcome === 'inconsistent')
    return {
      state: 'unknown',
      reason: `${artifactResult.reason} ${artifactResult.seriesRoot}: ${artifactResult.message}`
    };
  return pathEvidence(path.join(request.controlRoot, artifactResult.artifact.repoPath), statPath);
}

export function artifactLive(artifact: ArtifactRecord, worktrees: Set<string>, herdr: HerdrIdentitySnapshot): boolean {
  if (artifact.kind === 'worktree') return worktrees.has(`${path.resolve(artifact.path)}\0${artifact.branch}`);
  if (artifact.kind === 'tab') return herdr.tabs.get(artifact.tabId)?.workspaceId === artifact.workspaceId;
  if (artifact.kind === 'pane') {
    const pane = herdr.panes.get(artifact.paneId);
    return pane?.workspaceId === artifact.workspaceId && pane.tabId === artifact.tabId;
  }
  return herdr.agents.has(agentLocationIdentity(artifact.workspaceId, artifact.tabId, artifact.paneId));
}

function pairLocation(record: PairRecord): { workspaceId: string; tabId: string; paneId: string } | undefined {
  return 'workspace_id' in record && 'tab_id' in record && 'pane_id' in record
    ? { workspaceId: record.workspace_id, tabId: record.tab_id, paneId: record.pane_id }
    : undefined;
}

export function unrecordedHerdr(
  controlRoot: string,
  documents: ArtifactRegistryDocument[],
  herdr: HerdrIdentitySnapshot
): ReapCandidate[] {
  const recorded = new Set(documents.flatMap((document) => document.artifacts.map(artifactIdentity)));
  const discovery = listPairTargetsResult(controlRoot);
  reportSeriesInconsistencies('reap-discovery', discovery.inconsistencies);
  return discovery.targets.flatMap((active): ReapCandidate[] => {
    const target: ArtifactTarget =
      active.target === 'issue'
        ? { target: 'issue', slug: active.slug }
        : { target: 'series', series: active.series, leaf: active.leaf };
    let pair: ReturnType<typeof parsePairFile>;
    try {
      pair = parsePairFile(fs.readFileSync(path.join(controlRoot, active.pairFilePath), 'utf8'), active.pairFilePath);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      return [
        {
          classification: 'UNKNOWN-UNREADABLE',
          target,
          artifact: { kind: 'pair-evidence', path: active.pairFilePath },
          reason: `active pair evidence is unreadable: ${active.pairFilePath}: ${error.message}`
        }
      ];
    }
    const locations = [pair.a, pair.b].flatMap((record) => (record === undefined ? [] : (pairLocation(record) ?? [])));
    const artifacts = locations.flatMap((location, index): Array<ArtifactRecord | ObservedAgentLocation> => {
      const base: ArtifactRecord[] = [
        ...(index === 0 ? [{ kind: 'tab' as const, workspaceId: location.workspaceId, tabId: location.tabId }] : []),
        { kind: 'pane', workspaceId: location.workspaceId, tabId: location.tabId, paneId: location.paneId }
      ];
      const agent = herdr.agents.get(agentLocationIdentity(location.workspaceId, location.tabId, location.paneId));
      return agent === undefined
        ? base
        : [...base, { kind: 'agent-location', ...location, runtimeKind: agent.runtimeKind }];
    });
    return artifacts.flatMap((artifact): ReapCandidate[] => {
      const identity =
        artifact.kind === 'agent-location'
          ? agentLocationIdentity(artifact.workspaceId, artifact.tabId, artifact.paneId)
          : artifactIdentity(artifact);
      const live = artifact.kind === 'agent-location' || artifactLive(artifact, new Set(), herdr);
      if (recorded.has(identity) || !live) return [];
      return [
        {
          classification: 'LIVE-UNRECORDED',
          target,
          artifact,
          reason:
            artifact.kind === 'agent-location'
              ? 'fresh Herdr proof found a supported agent at this pair.yaml location; creator-returned technical name is unavailable, so no recovery command can be rendered'
              : 'pair.yaml identity is confirmed by a fresh Herdr snapshot',
          ...(artifact.kind === 'agent-location' ? {} : { recoveryCommand: renderRecoveryCommand(target, artifact) })
        }
      ];
    });
  });
}
