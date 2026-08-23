import { type SessionSnapshot } from '../pair-orchestrator';
import type { HerdrSnapshot } from '../merge-drain/herdr-boundaries';
import type {
  IssueMasterObservation,
  ObservedWorkspaceIssueMasterLane,
  WorkspaceIssueMasterLane
} from './liveness-model';
import {
  claimantMatchesProcess,
  classifySessionDeclarations,
  classifyWithRecognitionFallback,
  readSessionDeclarations,
  type RegistryFileSystem
} from './session-registry-persistence';
import type {
  ClaimantProcess,
  SessionDeclaration,
  SessionRegistryVerdict,
  SessionTuple
} from './session-registry-model';
import { normalizePath } from './path-normalization';
import { type RotationState } from './session-rotation-model';

export type MergerOwnershipVerdict =
  | { readonly kind: 'owner'; readonly workspaceId: string }
  | {
      readonly kind: 'no-owner';
      readonly reason:
        | {
            readonly kind: 'topology';
            readonly selections: readonly IssueMasterObservation['selection'][];
          }
        | {
            readonly kind: 'registry';
            readonly verdict: Exclude<SessionRegistryVerdict['kind'], 'selected'>;
          };
    };

export interface MergerOwnershipRegistry {
  readonly claimantProcesses: readonly ClaimantProcess[];
  readonly filesystem?: RegistryFileSystem;
}

export function workspaceOwnsMerger(ownership: MergerOwnershipVerdict, workspaceId: string): boolean {
  return ownership.kind === 'owner' && ownership.workspaceId === workspaceId;
}

export function mergerOwnershipLossReason(ownership: MergerOwnershipVerdict): string {
  return ownership.kind === 'owner' ? 'owner-moved' : JSON.stringify(ownership.reason);
}

export function mergerOwnershipSnapshot(snapshot: HerdrSnapshot): SessionSnapshot {
  return {
    id: 'merger-ownership',
    protocol: snapshot.protocol,
    version: snapshot.version,
    paneIds: snapshot.panes.map((pane) => pane.paneId),
    tabs: snapshot.tabs,
    layouts: snapshot.layouts.map((layout) => ({
      ...layout,
      panes: layout.panes.map((pane) => ({ ...pane, rect: { x: 0, y: 0, width: 0, height: 0 } }))
    })),
    agents: snapshot.agents.map((agent) => ({
      agent: agent.runtime,
      sessionId: agent.sessionId,
      status: agent.status,
      cwd: agent.cwd,
      paneId: agent.paneId,
      tabId: agent.tabId,
      workspaceId: agent.workspaceId,
      revision: 0,
      stateChangeSeq: 0
    }))
  };
}

function emptyObservation(
  selection: IssueMasterObservation['selection'],
  tabId: string | null
): IssueMasterObservation {
  return {
    selection,
    paneId: null,
    revision: null,
    rootRefusal: null,
    sessionId: null,
    stateChangeSeq: null,
    status: null,
    tabId
  };
}

function observedAgent(
  selection: IssueMasterObservation['selection'],
  agent: SessionSnapshot['agents'][number],
  rootRefusal: IssueMasterObservation['rootRefusal'] = null
): IssueMasterObservation {
  return {
    selection,
    paneId: agent.paneId,
    revision: agent.revision,
    rootRefusal,
    sessionId: agent.sessionId,
    stateChangeSeq: agent.stateChangeSeq,
    status: agent.status,
    tabId: agent.tabId
  };
}

function observedAgentRoot(
  request: {
    controlRoot: string;
    resolveGitRoot: (cwd: string) => string | null;
    resolveProcessCwd: (paneId: string) => string | null;
  },
  agent: SessionSnapshot['agents'][number]
): IssueMasterObservation {
  // Root ownership is decided from the live foreground process's working directory,
  // not the snapshot's per-agent cwd: that field records the directory the pane's
  // shell was opened in and never changes for the life of the pane, so an agent
  // started in the control root from a pane opened elsewhere would classify
  // wrong-root permanently. An unavailable process query is inconclusive, never a
  // confident wrong-root.
  const processCwd = request.resolveProcessCwd(agent.paneId);
  if (processCwd === null)
    return observedAgent('root-inconclusive', agent, { controlRoot: request.controlRoot, processCwd: null });
  // gitRoot lower-cases on win32 while controlRoot arrives raw; comparing without
  // normalizing both sides classifies every Windows lane as wrong-root.
  const resolvedRoot = request.resolveGitRoot(processCwd);
  return resolvedRoot !== null && normalizePath(resolvedRoot) === normalizePath(request.controlRoot)
    ? observedAgent('matched', agent)
    : observedAgent('wrong-root', agent, { controlRoot: request.controlRoot, processCwd });
}

export function classifyIssueMasterTopology(request: {
  snapshot: SessionSnapshot;
  controlRoot: string;
  workspaceId: string;
  resolveGitRoot: (cwd: string) => string | null;
  resolveProcessCwd: (paneId: string) => string | null;
}): IssueMasterObservation {
  const tabs = request.snapshot.tabs.filter(
    (tab) => tab.workspaceId === request.workspaceId && tab.label === 'ISSUE-MASTER'
  );
  if (tabs.length === 0) return emptyObservation('absent', null);
  if (tabs.length !== 1) return emptyObservation('duplicate-tabs', null);
  const tab = tabs[0];
  const layouts = request.snapshot.layouts.filter(
    (layout) => layout.workspaceId === request.workspaceId && layout.tabId === tab.tabId
  );
  if (layouts.length !== 1 || layouts[0].panes.length !== 1) return emptyObservation('duplicate-panes', tab.tabId);
  const agents = request.snapshot.agents.filter(
    (agent) => agent.workspaceId === request.workspaceId && agent.tabId === tab.tabId
  );
  if (agents.length === 0) return emptyObservation('absent', tab.tabId);
  if (agents.length > 1) return emptyObservation('duplicate-agents', tab.tabId);
  const agent = agents[0];
  if (agent.paneId !== layouts[0].panes[0].paneId) return emptyObservation('duplicate-panes', tab.tabId);
  if (agent.agent !== 'claude') return observedAgent('wrong-runtime', agent);
  return observedAgentRoot(request, agent);
}

interface WorkspaceIssueMasterObservation {
  readonly observation: IssueMasterObservation;
  readonly workspaceId: string;
}

function issueMasterCandidates(
  controlRoot: string,
  snapshot: SessionSnapshot
): readonly WorkspaceIssueMasterObservation[] {
  const workspaceIds = [
    ...new Set(snapshot.tabs.filter((tab) => tab.label === 'ISSUE-MASTER').map((tab) => tab.workspaceId))
  ];
  return workspaceIds.map((workspaceId) => ({
    workspaceId,
    observation: classifyIssueMasterTopology({
      controlRoot,
      snapshot,
      workspaceId,
      resolveGitRoot: (): string => controlRoot,
      resolveProcessCwd: (): string => controlRoot
    })
  }));
}

interface MergerCandidateVerdict {
  readonly candidate: WorkspaceIssueMasterObservation & {
    observation: IssueMasterObservation & { paneId: string; sessionId: string };
  };
  readonly verdict: SessionRegistryVerdict;
}

// Topology alone cannot tell a sibling issue-master serving another repo from a competing
// claimant on this one: issueMasterCandidates classifies every ISSUE-MASTER tab against this
// control root. The session registry is scoped by control root and (workspace, pane) tuple, so
// only candidates that declared a session under this control root can own its merger; exactly
// one selected declaration wins, while zero or several stay fail-closed.
export function resolveMergerOwnership(
  controlRoot: string,
  snapshot: SessionSnapshot,
  registry: MergerOwnershipRegistry
): MergerOwnershipVerdict {
  const observations = issueMasterCandidates(controlRoot, snapshot);
  const candidates = observations.filter(
    (
      candidate
    ): candidate is WorkspaceIssueMasterObservation & {
      observation: IssueMasterObservation & { paneId: string; sessionId: string };
    } =>
      candidate.observation.selection === 'matched' &&
      candidate.observation.paneId !== null &&
      candidate.observation.sessionId !== null
  );
  const topologyNoOwner: MergerOwnershipVerdict = {
    kind: 'no-owner',
    reason: {
      kind: 'topology',
      selections:
        observations.length === 0 ? ['absent'] : observations.map((candidate) => candidate.observation.selection)
    }
  };
  if (candidates.length === 0) return topologyNoOwner;
  const processByPid = new Map(registry.claimantProcesses.map((process) => [process.pid, process]));
  const verdicts: readonly MergerCandidateVerdict[] = candidates.map((candidate) => ({
    candidate,
    verdict: classifySessionDeclarations(
      readSessionDeclarations(
        controlRoot,
        { workspaceId: candidate.workspaceId, paneId: candidate.observation.paneId },
        registry.filesystem
      ),
      (declaration): boolean => claimantMatchesProcess(declaration, processByPid.get(declaration.claimantPid))
    )
  }));
  const selected = verdicts.filter(
    (entry): entry is MergerCandidateVerdict & { verdict: Extract<SessionRegistryVerdict, { kind: 'selected' }> } =>
      entry.verdict.kind === 'selected'
  );
  if (selected.length === 1) return { kind: 'owner', workspaceId: selected[0].verdict.declaration.workspaceId };
  return verdicts.length === 1 && verdicts[0].verdict.kind !== 'selected'
    ? { kind: 'no-owner', reason: { kind: 'registry', verdict: verdicts[0].verdict.kind } }
    : topologyNoOwner;
}

function selectedIdentity(
  declarations: readonly SessionDeclaration[],
  claimantProcesses: readonly ClaimantProcess[],
  recognizedSessionId: string | null
): SessionRegistryVerdict {
  const processByPid = new Map(claimantProcesses.map((process) => [process.pid, process]));
  return classifyWithRecognitionFallback(
    declarations,
    (declaration): boolean => claimantMatchesProcess(declaration, processByPid.get(declaration.claimantPid)),
    recognizedSessionId
  );
}

function topologyReasons(issueMaster: IssueMasterObservation): readonly string[] {
  return issueMaster.selection === 'matched' ? [] : [issueMaster.selection];
}

function identityReasons(identity: SessionRegistryVerdict, issueMaster: IssueMasterObservation): readonly string[] {
  if (issueMaster.selection !== 'matched') return [];
  if (identity.kind === 'absent') return ['degraded:session-registry-absent'];
  if (identity.kind === 'claimant-mismatch') return ['degraded:session-claimant-mismatch'];
  if (identity.kind === 'ambiguous-claimant') return ['degraded:session-registry-ambiguous-claimant'];
  return identity.declaration.sessionId === issueMaster.sessionId
    ? []
    : ['degraded:session-registry-recognition-mismatch'];
}

export function deriveLaneHealth(
  issueMaster: IssueMasterObservation,
  identity: SessionRegistryVerdict,
  reasons: readonly string[]
): WorkspaceIssueMasterLane['health'] {
  // 'root-inconclusive' is ambiguous rather than dead: it invites a retry instead of
  // permanently withholding supervision on missing evidence.
  const topologyAmbiguous = ['duplicate-agents', 'duplicate-panes', 'duplicate-tabs', 'root-inconclusive'].includes(
    issueMaster.selection
  );
  if (topologyAmbiguous || identity.kind === 'ambiguous-claimant') return { kind: 'ambiguous', reasons };
  if (issueMaster.selection !== 'matched') return { kind: 'dead', reasons };
  return reasons.length === 0 ? { kind: 'ok', reasons: [] } : { kind: 'degraded', reasons };
}

function initialRotation(identity: SessionRegistryVerdict): RotationState {
  return {
    kind: 'monitoring',
    sessionId: identity.kind === 'selected' ? identity.declaration.sessionId : null,
    heldEvaluations: 0
  };
}

export function workspaceIssueMasterLane(request: {
  claimantProcesses: readonly ClaimantProcess[];
  controlRoot: string;
  readDeclarations: (tuple: SessionTuple) => readonly SessionDeclaration[];
  resolveGitRoot: (cwd: string) => string | null;
  resolveProcessCwd: (paneId: string) => string | null;
  snapshot: SessionSnapshot;
  workspaceId: string;
}): ObservedWorkspaceIssueMasterLane {
  const topology = classifyIssueMasterTopology(request);
  const identity =
    topology.selection === 'matched' && topology.paneId !== null
      ? selectedIdentity(
          request.readDeclarations({ workspaceId: request.workspaceId, paneId: topology.paneId }),
          request.claimantProcesses,
          topology.sessionId
        )
      : ({ kind: 'absent' } satisfies SessionRegistryVerdict);
  const degradedReasons = [...topologyReasons(topology), ...identityReasons(identity, topology)];
  return {
    issueMaster: topology,
    identity,
    degradedReasons,
    health: deriveLaneHealth(topology, identity, degradedReasons)
  };
}

export function selectedLaneSession(lane: WorkspaceIssueMasterLane): string | null {
  return lane.identity.kind === 'selected' ? lane.identity.declaration.sessionId : null;
}

export function initialWorkspaceLane(observed: ObservedWorkspaceIssueMasterLane): WorkspaceIssueMasterLane {
  return {
    ...observed,
    activityFingerprint: null,
    lastActivityAt: null,
    lastSuccessfullyDeliveredActionFingerprint: null,
    lastWake: null,
    rotation: initialRotation(observed.identity),
    transport: { kind: 'idle' }
  };
}
