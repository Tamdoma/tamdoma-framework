import { type SessionSnapshot } from '../pair-orchestrator';
import type {
  IssueMasterObservation,
  ObservedWorkspaceIssueMasterLane,
  WorkspaceIssueMasterLane
} from './liveness-model';
import { classifySessionDeclarations, claimantMatchesProcess } from './session-registry-persistence';
import type {
  ClaimantProcess,
  SessionDeclaration,
  SessionRegistryVerdict,
  SessionTuple
} from './session-registry-model';
import { normalizePath } from './path-normalization';
import { type RotationState } from './session-rotation-model';

function emptyObservation(
  selection: IssueMasterObservation['selection'],
  tabId: string | null
): IssueMasterObservation {
  return {
    selection,
    paneId: null,
    revision: null,
    sessionId: null,
    stateChangeSeq: null,
    status: null,
    tabId
  };
}

function observedAgent(
  selection: IssueMasterObservation['selection'],
  agent: SessionSnapshot['agents'][number]
): IssueMasterObservation {
  return {
    selection,
    paneId: agent.paneId,
    revision: agent.revision,
    sessionId: agent.sessionId,
    stateChangeSeq: agent.stateChangeSeq,
    status: agent.status,
    tabId: agent.tabId
  };
}

export function classifyIssueMasterTopology(request: {
  snapshot: SessionSnapshot;
  controlRoot: string;
  workspaceId: string;
  resolveGitRoot: (cwd: string) => string | null;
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
  // gitRoot lower-cases on win32 while controlRoot arrives raw; comparing without
  // normalizing both sides classifies every Windows lane as wrong-root.
  const resolvedRoot = request.resolveGitRoot(agent.cwd);
  return resolvedRoot !== null && normalizePath(resolvedRoot) === normalizePath(request.controlRoot)
    ? observedAgent('matched', agent)
    : observedAgent('wrong-root', agent);
}

function selectedIdentity(
  declarations: readonly SessionDeclaration[],
  claimantProcesses: readonly ClaimantProcess[]
): SessionRegistryVerdict {
  const processByPid = new Map(claimantProcesses.map((process) => [process.pid, process]));
  return classifySessionDeclarations(declarations, (declaration): boolean =>
    claimantMatchesProcess(declaration, processByPid.get(declaration.claimantPid))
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
  const topologyAmbiguous = ['duplicate-agents', 'duplicate-panes', 'duplicate-tabs'].includes(issueMaster.selection);
  if (topologyAmbiguous || identity.kind === 'ambiguous-claimant') return { kind: 'ambiguous', reasons };
  if (issueMaster.selection !== 'matched') return { kind: 'dead', reasons };
  return reasons.length === 0 ? { kind: 'ok', reasons: [] } : { kind: 'degraded', reasons };
}

function initialRotation(identity: SessionRegistryVerdict): RotationState {
  return {
    kind: 'monitoring',
    sessionId: identity.kind === 'selected' ? identity.declaration.sessionId : null
  };
}

export function workspaceIssueMasterLane(request: {
  claimantProcesses: readonly ClaimantProcess[];
  controlRoot: string;
  readDeclarations: (tuple: SessionTuple) => readonly SessionDeclaration[];
  resolveGitRoot: (cwd: string) => string | null;
  snapshot: SessionSnapshot;
  workspaceId: string;
}): ObservedWorkspaceIssueMasterLane {
  const topology = classifyIssueMasterTopology(request);
  const identity =
    topology.selection === 'matched' && topology.paneId !== null
      ? selectedIdentity(
          request.readDeclarations({ workspaceId: request.workspaceId, paneId: topology.paneId }),
          request.claimantProcesses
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
