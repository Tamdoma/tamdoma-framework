#!/usr/bin/env bun

import {
  parseLivenessState,
  renderLivenessState,
  withCommittedTransport,
  type BoardObservation,
  type LivenessState
} from '../../../issue-master-liveness';
import { type ContextMetric, type RotationState } from '../../../issue-master-session-rotation';
import { nextState } from '../../liveness-policy';
import type { ObservedWorkspaceIssueMasterLane } from '../../liveness-model';
import type { SessionDeclaration } from '../../session-registry-model';
import { CommandExecutionError, assert, herdrRequest } from '../watchdog-contract';
import { deliverRotationCommand } from '../watchdog-infrastructure';
import { pollWatchdogOnce } from '../poll-cycle-api';
import type { WatchdogSelfTestContext } from './self-test-context';

export function stalledPrompt(context: WatchdogSelfTestContext, args: readonly string[]): CommandExecutionError {
  return new CommandExecutionError(
    herdrRequest(context.root, args),
    1,
    '',
    '{"error":{"code":"agent_prompt_stalled"}}',
    'agent prompt stalled'
  );
}

export async function assertNonStalledClearReplacement(
  context: WatchdogSelfTestContext,
  request: Parameters<typeof deliverRotationCommand>[1]
): Promise<void> {
  const fixture = context.createPollFixture({
    previous: null,
    runHerdr: (args: readonly string[]): string => {
      if (args[0] === 'agent' && args[1] === 'prompt')
        throw new CommandExecutionError(
          herdrRequest(context.root, args),
          1,
          '',
          '{"error":{"code":"transport_failed"}}',
          'agent prompt failed'
        );
      if (args.join(' ') === 'api snapshot')
        return context.snapshotRaw({ cwd: context.root, sessionId: 'session-new', status: 'idle' });
      throw new Error(`unexpected non-stalled changed clear command ${args.join(' ')}`);
    }
  });
  const delivered = await deliverRotationCommand(fixture.dependencies, request);
  assert(
    delivered.kind === 'cleared' &&
      delivered.replacementSessionId === 'session-new' &&
      fixture.agentPromptCount() === 1,
    'expected non-stalled clear failure to observe the replacement session before failing'
  );
}

function withRotation(state: LivenessState, rotation: RotationState): LivenessState {
  return parseLivenessState(
    renderLivenessState({
      ...state,
      lanes: { ...state.lanes, ws: { ...state.lanes.ws, rotation } }
    }),
    'rotation fixture state'
  );
}

export function failedReplacementState(context: WatchdogSelfTestContext): LivenessState {
  return withRotation(context.makeState(), {
    baselineHead: 'base',
    expectedPath: 'HANDOFF-2026-08-01-session2.md',
    failedAt: '2026-08-01T00:00:00.000Z',
    kind: 'failed',
    observedHead: null,
    reason: 'fixture failure',
    sourceSessionId: 'session-old'
  });
}

function workspaceDeclaration(workspaceId: string, paneId: string, sessionId: string): SessionDeclaration {
  return {
    claimantExecutable: 'claude',
    claimantPid: workspaceId === 'workspace-a' ? 41 : 42,
    claimantStartedAt: '2026-08-01T00:00:00.000Z',
    cwd: 'D:/repo',
    declaredAt: '2026-08-01T00:00:00.000Z',
    paneId,
    sessionId,
    workspaceId
  };
}

function observedWorkspaceLane(
  workspaceId: string,
  paneId: string,
  selectedSessionId: string,
  recognizedSessionId: string
): ObservedWorkspaceIssueMasterLane {
  const reasons = selectedSessionId === recognizedSessionId ? [] : ['degraded:session-registry-recognition-mismatch'];
  return {
    degradedReasons: reasons,
    health: reasons.length === 0 ? { kind: 'ok', reasons: [] } : { kind: 'degraded', reasons },
    identity: { kind: 'selected', declaration: workspaceDeclaration(workspaceId, paneId, selectedSessionId) },
    issueMaster: {
      paneId,
      revision: 1,
      rootRefusal: null,
      selection: 'matched',
      sessionId: recognizedSessionId,
      stateChangeSeq: 1,
      status: 'idle',
      tabId: `tab-${workspaceId}`
    }
  };
}

export function twoWorkspaceObservation(context: WatchdogSelfTestContext): BoardObservation {
  return {
    currentObservationExtensions: {},
    driver: context.makeState().driver,
    health: { kind: 'degraded', reasons: ['workspace-b:degraded:session-registry-recognition-mismatch'] },
    lanes: {
      'workspace-a': observedWorkspaceLane('workspace-a', 'pane-a', 'session-a', 'session-a'),
      'workspace-b': observedWorkspaceLane('workspace-b', 'pane-b', 'successor-b', 'predecessor-b')
    },
    observedAt: '2026-08-01T00:00:00.000Z',
    targets: []
  };
}

export function twoWorkspaceSnapshot(activeWorkspaceId: string): string {
  const agents = [
    ['workspace-a', 'pane-a', 'tab-workspace-a', 'session-a'],
    ['workspace-b', 'pane-b', 'tab-workspace-b', 'predecessor-b']
  ].map(([workspaceId, paneId, tabId, sessionId]) => ({
    agent: 'claude',
    agent_session: { value: sessionId },
    agent_status: workspaceId === activeWorkspaceId ? 'working' : 'idle',
    cwd: 'D:/repo',
    pane_id: paneId,
    revision: workspaceId === activeWorkspaceId ? 2 : 1,
    state_change_seq: workspaceId === activeWorkspaceId ? 2 : 1,
    tab_id: tabId,
    workspace_id: workspaceId
  }));
  return JSON.stringify({
    id: '1',
    result: {
      snapshot: {
        agents,
        layouts: agents.map((agent) => ({
          panes: [{ pane_id: agent.pane_id, rect: { height: 1, width: 1, x: 0, y: 0 } }],
          tab_id: agent.tab_id,
          workspace_id: agent.workspace_id
        })),
        panes: agents.map((agent) => ({ pane_id: agent.pane_id })),
        protocol: 1,
        tabs: agents.map((agent) => ({
          label: 'ISSUE-MASTER',
          tab_id: agent.tab_id,
          workspace_id: agent.workspace_id
        })),
        version: '1'
      },
      type: 'session_snapshot'
    }
  });
}

export async function assertWorkspaceIsolationCase(
  context: WatchdogSelfTestContext,
  blockedWorkspaceId: 'workspace-a' | 'workspace-b',
  activeWorkspaceId: 'workspace-a' | 'workspace-b'
): Promise<void> {
  const observation = twoWorkspaceObservation(context);
  const initial = nextState(null, observation);
  const previous = withCommittedTransport(initial, {
    actionFingerprint: 'pending-action',
    committedAt: '2026-08-01T00:00:00.000Z',
    prompt: 'pending wake',
    reason: 'run-status',
    workspaceId: blockedWorkspaceId
  });
  const selectedSessions: string[] = [];
  const paneTargets: string[] = [];
  const fixture = context.createPollFixture({
    observe: (): BoardObservation => observation,
    previous,
    readContextSidecar: (sessionId: string): ContextMetric => {
      selectedSessions.push(sessionId);
      return {
        contextWindow: {
          contextWindowSize: 200_000,
          totalInputTokens: 150_000,
          totalOutputTokens: 0,
          usedPercentage: 75
        },
        sessionId,
        updatedAt: '2026-08-01T00:00:00.000Z'
      };
    },
    runHerdr: (args: readonly string[]): string => {
      if (args.join(' ') === 'api snapshot') return twoWorkspaceSnapshot(activeWorkspaceId);
      if (args[0] === 'agent' && args[1] === 'prompt') {
        paneTargets.push(args[2]);
        return context.agentResultRaw('working');
      }
      throw new Error(`unexpected workspace-isolation command ${args.join(' ')}`);
    }
  });
  const result = await pollWatchdogOnce(context.scope, fixture.dependencies);
  const activePane = activeWorkspaceId === 'workspace-a' ? 'pane-a' : 'pane-b';
  const activeSession = activeWorkspaceId === 'workspace-a' ? 'session-a' : 'successor-b';
  assert(
    result.lanes[activeWorkspaceId].rotation.kind === 'handoff-requested' &&
      result.lanes[blockedWorkspaceId].rotation.kind === 'monitoring',
    'expected one workspace rotation without mutating the committed lane'
  );
  assert(
    selectedSessions.join('|') === activeSession && paneTargets.every((paneId) => paneId === activePane),
    'expected registry-selected sidecar and pane delivery to stay workspace-local'
  );
}
