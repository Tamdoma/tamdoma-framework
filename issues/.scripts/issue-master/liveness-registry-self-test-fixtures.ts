import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import type { SessionSnapshot } from '../pair-orchestrator';
import { BoundaryParseError } from './liveness-model';
import { resolveMergerOwnership, type MergerOwnershipVerdict } from './liveness-ownership';
import { nextState, deriveHealth, targetFingerprint } from './liveness-policy';
import { baseObservation } from './liveness-self-test-fixtures';
import type { ClaimantProcess, SessionDeclaration } from './session-registry-model';
import { writeSessionDeclaration } from './session-registry-persistence';
import type { ProcessObservation } from './session-registry-process';

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function assertBoundaryFailure(operation: () => void, message: string): void {
  try {
    operation();
  } catch (error) {
    assert(error instanceof BoundaryParseError, message);
    return;
  }
  throw new Error(message);
}

export function declaration(sessionId: string, declaredAt: string, pid = 9): SessionDeclaration {
  return {
    sessionId,
    workspaceId: 'workspace-a',
    paneId: 'pane-a',
    cwd: 'D:/repo',
    declaredAt,
    claimantPid: pid,
    claimantStartedAt: '2026-08-01T00:00:00.000Z',
    claimantExecutable: 'claude'
  };
}

function singleIssueMasterSnapshot(): SessionSnapshot {
  const snapshot = workspaceSnapshot();
  return {
    ...snapshot,
    agents: snapshot.agents.filter((agent) => agent.workspaceId === 'workspace-a'),
    layouts: snapshot.layouts.filter((layout) => layout.workspaceId === 'workspace-a'),
    paneIds: ['pane-a'],
    tabs: snapshot.tabs.filter((tab) => tab.workspaceId === 'workspace-a')
  };
}

function ownershipDeclaration(sessionId: string, declaredAt: string, pid = 9): SessionDeclaration {
  return { ...declaration(sessionId, declaredAt, pid), claimantStartedAt: `claimant-${pid}` };
}

function claimant(entry: SessionDeclaration): ClaimantProcess {
  return { executable: entry.claimantExecutable, pid: entry.claimantPid, startedAt: entry.claimantStartedAt };
}

interface OwnershipFixture {
  readonly declarations: readonly SessionDeclaration[];
  readonly processes: readonly ClaimantProcess[];
  readonly snapshot?: SessionSnapshot;
}

function resolveOwnershipFixture(fixture: OwnershipFixture): MergerOwnershipVerdict {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'merger-ownership-'));
  try {
    fixture.declarations.forEach((entry) => writeSessionDeclaration(root, entry, 2_000));
    return resolveMergerOwnership(root, fixture.snapshot ?? singleIssueMasterSnapshot(), {
      claimantProcesses: fixture.processes
    });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function assertRegistryNonOwner(fixture: OwnershipFixture, verdict: string): void {
  const ownership = resolveOwnershipFixture(fixture);
  assert(
    ownership.kind === 'no-owner' && ownership.reason.kind === 'registry' && ownership.reason.verdict === verdict,
    `expected ${verdict} registry verdict to own no merger`
  );
}

export function assertOwnershipResolver(): void {
  const stale = ownershipDeclaration('stale', '2026-08-01T00:00:00.000Z');
  const selected = ownershipDeclaration('recognized-a', '2026-08-01T00:00:01.000Z');
  const competing = ownershipDeclaration('recognized-a', '2026-08-01T00:00:02.000Z', 10);
  assertRegistryNonOwner({ declarations: [], processes: [] }, 'absent');
  assertRegistryNonOwner({ declarations: [stale], processes: [] }, 'claimant-mismatch');
  const owner = resolveOwnershipFixture({ declarations: [selected], processes: [claimant(selected)] });
  assert(owner.kind === 'owner' && owner.workspaceId === 'workspace-a', 'expected selected workspace owner');
  assertRegistryNonOwner(
    { declarations: [selected, competing], processes: [claimant(selected), claimant(competing)] },
    'ambiguous-claimant'
  );
  const rotation = resolveOwnershipFixture({ declarations: [stale, selected], processes: [claimant(selected)] });
  assert(rotation.kind === 'owner' && rotation.workspaceId === 'workspace-a', 'expected same-claimant rotation');
  const foreignSibling = resolveOwnershipFixture({
    declarations: [selected],
    processes: [claimant(selected)],
    snapshot: workspaceSnapshot()
  });
  assert(
    foreignSibling.kind === 'owner' && foreignSibling.workspaceId === 'workspace-a',
    'expected the sole registry-declared candidate to own the merger past a foreign-repo sibling tab'
  );
  const selectedB: SessionDeclaration = {
    ...ownershipDeclaration('recognized-b', '2026-08-01T00:00:01.000Z', 11),
    workspaceId: 'workspace-b',
    paneId: 'pane-b'
  };
  const contested = resolveOwnershipFixture({
    declarations: [selected, selectedB],
    processes: [claimant(selected), claimant(selectedB)],
    snapshot: workspaceSnapshot()
  });
  assert(
    contested.kind === 'no-owner' && contested.reason.kind === 'topology',
    'expected two registry-declared candidates to stay fail-closed'
  );
}

export function assertObservationHealthPersistence(): void {
  const base = baseObservation([]);
  const targetReason = 'degraded:existing-target-reason';
  const markerReason = 'degraded:pending-question-marker path=marker.json field=marker';
  const target = { ...base.targets[0], quietReason: targetReason };
  const targets = [{ ...target, targetFingerprint: targetFingerprint(target) }];
  const observation = {
    ...base,
    health: { kind: 'degraded' as const, reasons: [markerReason, targetReason] },
    targets
  };
  const state = nextState(null, observation);
  assert(
    state.health.kind === 'degraded' &&
      state.health.reasons.includes(markerReason) &&
      state.health.reasons.includes(targetReason),
    `expected persisted health to retain marker and existing target reasons, got ${JSON.stringify(state.health)}`
  );
  const recomputed = deriveHealth({
    additionalReasons: observation.health.reasons,
    driver: observation.driver,
    lanes: observation.lanes,
    targets: observation.targets
  });
  assert(
    JSON.stringify(recomputed) === JSON.stringify(state.health),
    'expected watchdog health recomputation to preserve observation-only marker reasons'
  );
}

export function processFixture(): ProcessObservation {
  return {
    rows: [
      { pid: 30, parentPid: 20, startedAt: 'hook-start', executable: 'bun' },
      { pid: 20, parentPid: 10, startedAt: 'shell-start', executable: 'bash' },
      { pid: 10, parentPid: 1, startedAt: 'claimant-start', executable: '/usr/bin/claude' }
    ]
  };
}

export function workspaceSnapshot(): SessionSnapshot {
  const workspaces = [
    { workspaceId: 'workspace-a', paneId: 'pane-a', tabId: 'tab-a', sessionId: 'recognized-a' },
    { workspaceId: 'workspace-b', paneId: 'pane-b', tabId: 'tab-b', sessionId: 'recognized-b' }
  ];
  return {
    id: 'fixture',
    agents: workspaces.map((workspace) => ({
      agent: 'claude',
      cwd: 'D:/repo',
      paneId: workspace.paneId,
      revision: 1,
      sessionId: workspace.sessionId,
      stateChangeSeq: 1,
      status: 'idle',
      tabId: workspace.tabId,
      workspaceId: workspace.workspaceId
    })),
    layouts: workspaces.map((workspace) => ({
      panes: [{ paneId: workspace.paneId, rect: { height: 1, width: 1, x: 0, y: 0 } }],
      tabId: workspace.tabId,
      workspaceId: workspace.workspaceId
    })),
    paneIds: workspaces.map((workspace) => workspace.paneId),
    protocol: 1,
    tabs: workspaces.map((workspace) => ({
      label: 'ISSUE-MASTER',
      tabId: workspace.tabId,
      workspaceId: workspace.workspaceId
    })),
    version: '1'
  };
}

export function twoWorkspaceSnapshotRaw(cwd: string): string {
  const workspaces = [
    { workspaceId: 'workspace-a', paneId: 'pane-a', tabId: 'tab-a', sessionId: 'session-a' },
    { workspaceId: 'workspace-b', paneId: 'pane-b', tabId: 'tab-b', sessionId: 'session-b' }
  ];
  return JSON.stringify({
    id: '1',
    result: {
      snapshot: {
        agents: workspaces.map((workspace) => ({
          agent: 'claude',
          agent_session: { value: workspace.sessionId },
          agent_status: 'idle',
          cwd,
          pane_id: workspace.paneId,
          revision: 1,
          state_change_seq: 1,
          tab_id: workspace.tabId,
          workspace_id: workspace.workspaceId
        })),
        layouts: workspaces.map((workspace) => ({
          panes: [{ pane_id: workspace.paneId, rect: { height: 1, width: 1, x: 0, y: 0 } }],
          tab_id: workspace.tabId,
          workspace_id: workspace.workspaceId
        })),
        panes: workspaces.map((workspace) => ({ pane_id: workspace.paneId })),
        protocol: 1,
        tabs: workspaces.map((workspace) => ({
          label: 'ISSUE-MASTER',
          tab_id: workspace.tabId,
          workspace_id: workspace.workspaceId
        })),
        version: '1'
      },
      type: 'session_snapshot'
    }
  });
}
