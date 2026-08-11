#!/usr/bin/env bun

import { agentLocationIdentity, type ArtifactRecord, type ArtifactTarget } from '../lifecycle';
import type { ReapCandidate, ReapRuntimeEffects } from './reap-model';
import type { HerdrIdentitySnapshot } from './reap-evidence';
import { ReapBoundaryError, type CommandResult } from './reap-effects';

export function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

export function failedCommand(): CommandResult {
  return { command: 'herdr', args: ['api', 'snapshot'], status: 7, signal: null, stdout: 'out', stderr: 'err' };
}

export function herdrSnapshot(request: {
  tabs?: Array<[string, { workspaceId: string; label: string }]>;
  panes?: Array<[string, { workspaceId: string; tabId: string }]>;
  agents?: Array<[string, { workspaceId: string; tabId: string; paneId: string; status: string }]>;
  workingTabIds?: string[];
}): HerdrIdentitySnapshot {
  const agents = request.agents ?? [];
  return {
    readable: true,
    tabs: new Map(request.tabs ?? []),
    panes: new Map(request.panes ?? []),
    agents: new Map(
      agents.map(([runtimeKind, agent]) => [
        agentLocationIdentity(agent.workspaceId, agent.tabId, agent.paneId),
        { ...agent, runtimeKind }
      ])
    ),
    workingTabIds: new Set(request.workingTabIds ?? []),
    inconclusiveTabIds: new Set(agents.flatMap(([, agent]) => (agent.status === 'unknown' ? [agent.tabId] : [])))
  };
}

export function reapRuntime(readHerdr: () => HerdrIdentitySnapshot): ReapRuntimeEffects {
  const unexpectedEffect = (): never => {
    throw new Error('unexpected reap execution effect');
  };
  return {
    readHerdr,
    execution: {
      removeWorktree: unexpectedEffect,
      closeTab: unexpectedEffect,
      readHerdr,
      retire: unexpectedEffect,
      clearRunStore: unexpectedEffect
    }
  };
}

export function candidate(
  classification: ReapCandidate['classification'],
  target: ArtifactTarget,
  artifact: ArtifactRecord
): ReapCandidate {
  return { classification, target, artifact, reason: 'fixture' };
}

export function executionCandidates(): {
  candidates: ReapCandidate[];
  tab: ReapCandidate;
  absentPane: ReapCandidate;
} {
  const target: ArtifactTarget = { target: 'issue', slug: 'sample' };
  const worktree = candidate('RECORDED-AND-PROVEN', target, {
    kind: 'worktree',
    path: 'observed/path',
    branch: 'observed-branch'
  });
  const tab = candidate('RECORDED-AND-PROVEN', target, {
    kind: 'tab',
    workspaceId: 'workspace',
    tabId: 'tab'
  });
  const pane = candidate('RECORDED-AND-PROVEN', target, {
    kind: 'pane',
    workspaceId: 'workspace',
    tabId: 'tab',
    paneId: 'pane-survives'
  });
  const absentPane = candidate('RECORDED-AND-PROVEN', target, {
    kind: 'pane',
    workspaceId: 'workspace',
    tabId: 'tab',
    paneId: 'pane-absent'
  });
  const agent = candidate('RECORDED-AND-PROVEN', target, {
    kind: 'agent',
    workspaceId: 'workspace',
    tabId: 'tab',
    paneId: 'pane-survives',
    agentId: 'agent-a'
  });
  const reconciled = candidate('RETIRED-RECONCILED', target, {
    kind: 'pane',
    workspaceId: 'workspace',
    tabId: 'old-tab',
    paneId: 'old-pane'
  });
  return { candidates: [worktree, tab, pane, absentPane, agent, reconciled], tab, absentPane };
}

export function twoWorkspaceRawSnapshot(): string {
  return JSON.stringify({
    result: {
      type: 'session_snapshot',
      snapshot: {
        tabs: [
          { workspace_id: 'workspace-a', tab_id: 'tab-own', label: 'sample' },
          { workspace_id: 'workspace-b', tab_id: 'tab-foreign', label: 'sample' }
        ],
        panes: [{ pane_id: 'pane-own' }, { pane_id: 'pane-foreign' }],
        layouts: [
          { workspace_id: 'workspace-a', tab_id: 'tab-own', panes: [{ pane_id: 'pane-own' }] },
          { workspace_id: 'workspace-b', tab_id: 'tab-foreign', panes: [{ pane_id: 'pane-foreign' }] }
        ],
        agents: [
          {
            workspace_id: 'workspace-b',
            tab_id: 'tab-foreign',
            pane_id: 'pane-foreign',
            agent: 'claude',
            agent_status: 'working'
          }
        ]
      }
    }
  });
}

export function initialGitFailure(operation: string, args: string[]): ReapBoundaryError {
  return new ReapBoundaryError({
    operation,
    args,
    cwd: 'fixture-root',
    status: 9,
    signal: null,
    stdout: 'partial Git output',
    stderr: 'Git observation failed'
  });
}
