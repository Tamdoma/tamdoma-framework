import type { SessionSnapshot } from '../pair-orchestrator';
import { BoundaryParseError } from './liveness-model';
import type { SessionDeclaration } from './session-registry-model';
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
